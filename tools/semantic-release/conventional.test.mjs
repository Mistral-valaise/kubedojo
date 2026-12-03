import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { isConventional } from './conventional.mjs';

test('accepts release and non-release Conventional Commits', () => {
  for (const subject of ['feat: add a track', 'fix(ci): validate the build', 'docs: explain releases',
    'perf(api)!: change the cache contract', 'chore(deps): bump an action', 'revert: undo a change']) {
    assert.equal(isConventional(subject), true, subject);
  }
});

test('rejects missing types, delimiters, and summaries', () => {
  for (const subject of ['Update workflow', 'feat:add a track', 'feat: ', 'fix(): repair',
    'merge: code', 'feat: valid\nfix: extra']) {
    assert.equal(isConventional(subject), false, subject);
  }
});
