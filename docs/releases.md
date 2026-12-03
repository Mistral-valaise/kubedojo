# kubedojo releases

Semantic Release determines the next stable version from the Conventional
Commits on `main` since the most recent reachable stable `vX.Y.Z` tag.
GoReleaser and the existing GitHub Actions publisher still own the release
notes, signed binaries and checksums, SBOMs, GHCR images and OCI Helm chart.
No npm package is published and no cluster is deployed.

## Commit and pull request rules

| Example | Release effect |
| --- | --- |
| `fix(ci): preserve the isolation gate` | patch |
| `perf(api): reduce startup latency` | patch |
| `feat: add a practice track` | minor |
| `feat(api)!: change the session contract` or a `BREAKING CHANGE:` footer | major |
| `docs: explain the setup` or `chore(deps): update tooling` | none by itself |

Use one of `feat`, `fix`, `perf`, `revert`, `docs`, `style`, `refactor`,
`test`, `build`, `ci` or `chore`, an optional scope, then `: ` and a summary.
The **Conventional Commits** check validates both the PR title and each
non-merge commit subject. For a squash merge, keep the Conventional Commit
PR title as the final commit subject. For a breaking change, preserve either
the `!` in the subject or the breaking-change footer in the merged message.
Dependabot is configured to create `chore(deps):` messages; explicitly use
`fix(deps):` if a maintainer wants an update to trigger a patch.

Once the check appears on a PR, a repository administrator can make
**Conventional Commits** a required status check in the `main` ruleset.
Keep existing review requirements and security checks; this workflow does
not change repository settings. PR approval alone cannot publish anything.

## Approve a release

1. Merge the reviewed PR into `main`. On each push to `main`, open the
   latest **Semantic Release → Preview release** job summary. It shows a
   candidate SHA and a proposed tag, or that no release is needed. The
   preview runs against a disposable local remote with read-only GitHub
   permission, so it cannot change the repository.
2. Review the candidate and the normal `main` checks (including any security
   or hosted checks triggered by the change). Under **Actions → Semantic
   Release → Run workflow**, select `main`, paste the candidate's full SHA
   and tag, and click **Run workflow**. The workflow re-calculates the
   version, runs CI, requires green CI, Trivy and CodeQL runs for that SHA
   on `main`, and rejects stale candidates before creating the tag.
3. Semantic Release pushes the tag, then explicitly dispatches `release.yaml`
   on that tag. A push by the built-in GitHub token does not start workflows;
   explicit workflow dispatch does. No extra PAT is required. Running the
   publisher on the tag keeps the existing Sigstore certificate identity
   used in [SECURITY.md](../SECURITY.md).
4. Confirm the publisher's binary, image, and chart jobs are green. Verify
   the GitHub release artifacts and signatures using SECURITY.md. If deploying
   hosted mode, check the target cluster independently before rollout.

The first version uses the real tag history, not the version in the web
package. A merged release-triggering commit already on `main` may cause a
version proposal immediately after migration, but no tag is created until
the manual step. Direct tag pushes no longer start the publisher.

## Recovery

If a tag was created but the publisher failed to start, verify that the tag
resolves to the approved SHA and that no release run is already active. Then
dispatch the publisher on that exact tag:

```sh
gh workflow run release.yaml --ref vX.Y.Z -f expected_sha=APPROVED_SHA
```

If the publisher ran and only some jobs failed, prefer **Re-run failed jobs**
on that run so successful assets are not uploaded again. Do not move an
existing release tag. Address artifact inconsistencies before declaring the
release complete.
