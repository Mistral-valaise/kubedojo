import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const allowed = /^(?:feat|fix|perf|revert|docs|style|refactor|test|build|ci|chore)(?:\([a-z0-9][a-z0-9._/-]*\))?!?: \S[^\r\n]*$/;
export const isConventional = (subject) => typeof subject === 'string' && allowed.test(subject);

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { pull_request: pr } = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  const base = pr?.base?.sha;
  const head = pr?.head?.sha;
  if (![base, head].every((sha) => typeof sha === 'string' && /^[a-f0-9]{40}$/.test(sha))) {
    throw new Error('Invalid pull request refs.');
  }
  const commits = execFileSync('git', ['log', '--no-merges', '--format=%H%x09%s', `${base}..${head}`],
    { encoding: 'utf8' }).trimEnd().split('\n').filter(Boolean);
  const violations = commits.filter((line) => !isConventional(line.slice(line.indexOf('\t') + 1)))
    .map((line) => line.slice(0, 7));
  if (!isConventional(pr.title)) console.error('Use a Conventional Commit PR title, e.g. fix(ci): keep the release gate.');
  if (violations.length) console.error(`Non-conventional commit subjects: ${violations.join(', ')}.`);
  if (!isConventional(pr.title) || violations.length) process.exitCode = 1;
}
