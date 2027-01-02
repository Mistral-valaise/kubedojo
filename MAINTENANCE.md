# Maintenance policy

KubeDojo is the primary technical project. Kritzel and Brain Fitness are in maintenance mode. Prioritize security, reliability and truthful operational documentation over feature expansion.

## Weekly review

Review on Mondays at 12:00 Europe/Berlin, after the scheduled Dependabot checks.

1. Refresh the actual default-branch SHA, open PRs, CI and security signals. Avoid duplicate work. Review each PR's complete diff and upstream release notes; classify it as a verified patch, awaiting checks or requiring a decision. A bot label or group name is not proof of compatibility.
2. Check CI, CodeQL, Trivy and other applicable required checks on the exact current head. Review failed jobs, dependency alerts and any regressions. Do not waive security gates or repeatedly rerun failed jobs.
3. Review open issues, unmerged branches and maintenance/documentation drift: release notes, README, Helm charts, supported runtime versions and deployment guide. Report stale branches; do not delete them.
4. Work on at most one new, small maintenance PR per week across the three projects, and only on an already agreed task when there is no active PR covering it. Follow the project contribution process and add targeted regression tests. No feature expansion as part of routine maintenance.
5. Report briefly: **Merged**, **Waiting**, **Escalated** (decision and recommendation), **Observations**. Include PR/run links, actual test evidence and limits of verification. If nothing meaningful changed, omit the repetitive report.

## Approval boundary

Only a verified Dependabot or Renovate PR containing exclusively safe patch updates (including independently verified security patches or same-version image/action digest refreshes) may be merged without another maintainer decision. Check all changes, including transitive dependencies and pinned workflow updates. Confirm that there are no new defaults, significant behavior changes or unrelated edits. Verify current base and head SHAs, all necessary checks successful on the current head, and no skipped security checks. Merge through the normal protected PR process with the expected head SHA; never bypass checks. A digest or patch designation alone is insufficient.

For an already reviewed pure Dependabot patch whose head is stale, one top-level comment of exactly `@dependabot rebase` per stale head is permitted. Verify the bot identity and existing rebase requests first. Wait for the new head, re-read its diff, recheck current base and confirm new CI/security results before any merge. No other unsolicited PR comments.

Stop and ask the maintainer before merging any minor, major, mixed/unclassified update, suspicious change, or change with failed/missing checks. Provide a diagnosis for failed pipelines, not a blind fix. All non-patch changes require approval to merge, including documentation and configuration. Security or architecture changes require an agreed plan before implementation. Do not modify secrets, weaken tests, change repository settings, delete branches or issues, rewrite history, push to main, tag, dispatch a release, or deploy without an explicit separate decision. Follow [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md) and [docs/releases.md](docs/releases.md).

## Dependency batching

Version updates use separate semantic patch and minor groups where supported; major or unclassified updates are not grouped with them. A modest limit of three open version-update PRs per ecosystem/directory reduces the chance that one unresolved minor blocks patches, but the limit still applies to all version-update PRs and cannot guarantee a reserved patch slot. Review stalled queues rather than automatically closing PRs. Dependabot security updates have a separate limit; existing cooldowns and security settings are not changed. Review the [GitHub configuration reference](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference).

## Enforce PR CI on the default branch

The existing `ci` workflow runs on every pull request. The **KubeDojo PR merge gate** job waits for build (including `go vet`, race tests, browser tests and chart checks), observability, cross-compilation, and proof planning. Content proof jobs must pass whenever the planner selected work; they may be skipped only when that work is not required. The gate rejects failures, cancellations, unexpected skips, and malformed or missing planning outputs. Existing sampling and nightly full-proof schedules are unchanged.

A successful workflow alone does not enforce merge protection. A repository administrator must activate required status checks in the existing default-branch ruleset in **Settings → Rules → Rulesets**:

1. First merge the gate implementation only after its full PR CI is green. Confirm that the gate appeared as a successful GitHub Actions check on the PR.
2. Edit the active `protect main` ruleset targeting the default branch. Keep its existing deletion and non-fast-forward restrictions. Enable **Require a pull request before merging** (zero mandatory reviewers for a solo maintainer; existing maintainer approval policy still applies).
3. Enable **Require status checks to pass** and select the exact check names shown by GitHub Actions: `KubeDojo PR merge gate` and `Conventional Commits`. Use GitHub Actions as their expected source; enable **Require branches to be up to date before merging** and leave bypass access empty. Save with enforcement Active. Do not remove any existing restrictions.
4. Verify a new or updated PR cannot merge while the gate is pending or failed. Rebase stale dependency PRs only under the approval boundary above. Do not bypass the rules for urgent fixes.

CodeQL, Trivy, hosted integration, Academy, and release-tooling workflows have path-filtered PR triggers. Requiring their raw job names unconditionally can leave unrelated PRs waiting forever. Continue to require every *applicable* check during review; give conditional workflows their own always-reported gates in a separate reviewed change before making those checks mandatory. Do not make nightly-only or release-only jobs required on every PR.

If a newly configured rule blocks an unrelated PR, inspect the exact check name, source, trigger and latest head/base before adjusting it. Do not disable tests or force a merge. See [GitHub ruleset configuration](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository) and [required status check troubleshooting](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks).
