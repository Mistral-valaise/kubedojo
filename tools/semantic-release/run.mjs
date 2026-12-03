import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import semanticReleaseCore, { getLogger, resolveConfig, resolveEnvCi } from '@semantic-release/core';

const mode = process.argv[2];
if (!['preview', 'tag'].includes(mode)) throw new Error('Use preview or tag');
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const cwd = git('rev-parse', '--show-toplevel');
const sha = git('rev-parse', 'HEAD');
const slug = process.env.GITHUB_REPOSITORY;
const expectedSha = process.env.EXPECTED_SHA ?? '';
const expectedTag = process.env.EXPECTED_TAG ?? '';
const tagPattern = /^v(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/;
const manual = mode === 'tag' || process.env.GITHUB_EVENT_NAME === 'workflow_dispatch';

if (manual && (sha !== expectedSha || !tagPattern.test(expectedTag))) {
  throw new Error('Expected the full candidate SHA and a stable vMAJOR.MINOR.PATCH tag from the preview.');
}
const options = {
  branches: ['main'],
  plugins: [['@semantic-release/commit-analyzer', { preset: 'conventionalcommits' }]],
};

async function semanticRelease(cliOptions) {
  // Use the official engine without the npm/GitHub publishing plugins:
  // kubedojo publishes binaries, images and a Helm chart, not an npm package.
  const env = { ...process.env };
  const envCi = resolveEnvCi({ env, cwd });
  if (envCi.isPr || envCi.branch !== 'main' || (!cliOptions.dryRun && !envCi.isCi)) {
    throw new Error('Release planning and tagging require the main branch; tagging requires CI.');
  }
  const context = { cwd, env, envCi, stdout: process.stdout, stderr: process.stderr };
  context.logger = getLogger(context);
  const { options: resolved, plugins } = await resolveConfig(context, cliOptions, { buildPlugins: true });
  context.options = resolved;
  return semanticReleaseCore({ context, plugins });
}

async function preview() {
  // Semantic Release dry runs verify Git push permission. Use a disposable
  // local remote so the preview cannot write to GitHub and needs no write token.
  const sandbox = mkdtempSync(join(tmpdir(), 'kubedojo-release-'));
  try {
    const remote = join(sandbox, 'origin.git');
    git('init', '--bare', '--initial-branch=main', remote);
    git('push', '--quiet', remote, 'HEAD:refs/heads/main', '--tags');
    return await semanticRelease({
      ...options,
      repositoryUrl: pathToFileURL(remote).href,
      dryRun: true,
    });
  } finally {
    rmSync(sandbox, { force: true, recursive: true });
  }
}

const planned = await preview();
const tag = planned?.nextRelease?.gitTag ?? '';
if (tag && !tagPattern.test(tag)) throw new Error('Unexpected non-stable release tag.');
if (manual && tag !== expectedTag) {
  throw new Error(`The preview now proposes ${tag || 'no release'}, not ${expectedTag}. Review the latest preview.`);
}
if (mode === 'tag') {
  if (process.env.GITHUB_EVENT_NAME !== 'workflow_dispatch' || process.env.GITHUB_REF !== 'refs/heads/main' ||
      !slug || !/^[\w.-]+\/[\w.-]+$/.test(slug)) {
    throw new Error('Only manual dispatch on main can create a release tag.');
  }
  const main = git('ls-remote', '--exit-code', 'origin', 'refs/heads/main').split(/\s+/)[0];
  if (main !== sha) throw new Error('main changed. Review the new release preview.');
  const result = await semanticRelease({
    ...options,
    repositoryUrl: `https://github.com/${slug}.git`,
    plugins: [...options.plugins, [
      fileURLToPath(new URL('./verify-candidate.mjs', import.meta.url)),
      { expectedTag, expectedSha },
    ]],
  });
  if (result?.nextRelease?.gitTag !== expectedTag || result?.nextRelease?.gitHead !== sha) {
    throw new Error('Semantic Release did not tag the approved commit as expected.');
  }
}

if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `tag=${tag}\nsha=${sha}\n`);
if (process.env.GITHUB_STEP_SUMMARY) {
  const title = mode === 'tag' ? 'Release tag created' : 'Semantic Release preview';
  appendFileSync(process.env.GITHUB_STEP_SUMMARY,
    `## ${title}\n\n- Candidate SHA: \`${sha}\`\n- Version: ${tag ? `\`${tag}\`` : 'No release needed'}\n`);
}
