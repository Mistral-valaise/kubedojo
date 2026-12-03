// Runs before Semantic Release can create or push any tag.
export function verifyRelease({ expectedTag, expectedSha }, { nextRelease }) {
  if (nextRelease.gitTag !== expectedTag || nextRelease.gitHead !== expectedSha) {
    throw new Error('The computed release does not match the explicitly approved tag and commit.');
  }
}
