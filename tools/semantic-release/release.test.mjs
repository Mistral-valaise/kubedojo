import { strict as assert } from 'node:assert';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { verifyRelease } from './verify-candidate.mjs';

const script = fileURLToPath(new URL('./run.mjs', import.meta.url));
const githubURL = 'https://github.com/example/kubedojo.git';

function fixture(t) {
  const temp = mkdtempSync(join(tmpdir(), 'kubedojo-release-test-'));
  t.after(() => rmSync(temp, { force: true, recursive: true }));
  const bare = join(temp, 'remote.git');
  const cwd = join(temp, 'checkout');
  execFileSync('git', ['init', '--quiet', '--bare', '--initial-branch=main', bare]);
  execFileSync('git', ['init', '--quiet', '--initial-branch=main', cwd]);
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  git('config', 'user.name', 'Release Test');
  git('config', 'user.email', 'release-test@example.invalid');
  git('config', `url.${pathToFileURL(bare).href}.insteadOf`, githubURL);
  git('remote', 'add', 'origin', githubURL);
  git('commit', '--quiet', '--allow-empty', '-m', 'chore: base');
  git('tag', 'v0.5.0');
  git('push', '--quiet', 'origin', 'main', '--tags');
  const output = join(temp, 'output');
  const env = {
    PATH: process.env.PATH,
    HOME: temp,
    GIT_CONFIG_NOSYSTEM: '1',
    CI: 'true',
    GITHUB_ACTIONS: 'true',
    GITHUB_REF: 'refs/heads/main',
    GITHUB_REPOSITORY: 'example/kubedojo',
    GITHUB_OUTPUT: output,
  };
  const run = (mode, extra = {}) => spawnSync(process.execPath, [script, mode], {
    cwd, env: { ...env, GITHUB_EVENT_NAME: 'push', ...extra }, encoding: 'utf8',
  });
  const result = () => readFileSync(output, 'utf8').trimEnd().split('\n').at(-2);
  return { git, run, result };
}

for (const [subject, expected] of [
  ['docs: explain releases', ''],
  ['fix(ci): repair workflow', 'v0.5.1'],
  ['feat: add a track', 'v0.6.0'],
  ['feat(api)!: change the session contract', 'v1.0.0'],
]) {
  test(`preview: ${subject}`, (t) => {
    const { git, run, result } = fixture(t);
    git('commit', '--quiet', '--allow-empty', '-m', subject);
    const r = run('preview');
    assert.equal(r.status, 0, r.stderr);
    assert.equal(result(), `tag=${expected}`);
    assert.equal(git('tag', '--list'), 'v0.5.0');
    assert.equal(git('ls-remote', '--tags', 'origin').split('\n').length, 1);
  });
}

test('rejects stale inputs and creates the exact approved tag only in manual mode', (t) => {
  const { git, run } = fixture(t);
  git('commit', '--quiet', '--allow-empty', '-m', 'fix(ci): retain signing');
  git('push', '--quiet', 'origin', 'main');
  const sha = git('rev-parse', 'HEAD');
  const inputs = { EXPECTED_TAG: 'v0.5.1', EXPECTED_SHA: sha };
  assert.notEqual(run('tag', inputs).status, 0);
  assert.notEqual(run('tag', {
    ...inputs, GITHUB_EVENT_NAME: 'workflow_dispatch', EXPECTED_TAG: 'v0.6.0',
  }).status, 0);
  assert.equal(git('ls-remote', '--tags', 'origin', 'refs/tags/v0.5.1'), '');
  const r = run('tag', { ...inputs, GITHUB_EVENT_NAME: 'workflow_dispatch' });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  assert.equal(git('ls-remote', '--tags', 'origin', 'refs/tags/v0.5.1'), `${sha}\trefs/tags/v0.5.1`);
});

test('rejects a changed version at Semantic Release pre-tag verification', () => {
  const expected = { expectedTag: 'v0.5.1', expectedSha: 'approved' };
  assert.doesNotThrow(() => verifyRelease(expected, { nextRelease: { gitTag: 'v0.5.1', gitHead: 'approved' } }));
  assert.throws(() => verifyRelease(expected, { nextRelease: { gitTag: 'v0.6.0', gitHead: 'approved' } }));
  assert.throws(() => verifyRelease(expected, { nextRelease: { gitTag: 'v0.5.1', gitHead: 'changed' } }));
});
