# Static Academy Pending Pod Incident Exercise Spec

Proposed · Refs #101 · reviewed baseline `1eb5b6e`. Estimates and thresholds below are proposed test targets. No runtime change or measured result is claimed.

## Scope, Baseline & Guardrails

- **Goal**: Extend the static browser-only Academy Pending Pod incident (`pending-pod-unschedulable`) with realistic Kubernetes scheduling events, stepwise diagnosis/remediation, and an accessible reset—with **no live cluster** and **no privileged labs**.
- **Tracked `main` layout & pre-coding recheck**: Target the tracked `main` layout under `web/src/academy/`. Before writing code, recheck recent `main` changes in `web/src/academy/`, `docs/iterations/academy-parity.md`, and `.github/workflows/academy-release.yaml` to avoid clobbering in-flight Academy updates.
- **Extend, do not duplicate**: Build directly on the existing `pending-pod-unschedulable` lab in `web/src/academy/sim/cka.ts` and shared `sim/` + `work/` modules. Do not add a second Pending Pod lab or duplicate `web/src/academy/game/shift.ts` / `OnCall.tsx`.
- **Issue `#16` boundary**: Keep `#16` strictly separate for real x86 k3s cluster evidence. This spec covers only deterministic static Academy assets built by `web/vite.academy.config.ts`.

## Repository Anchors

- `web/src/academy/sim/cka.ts`: `labs` entry `pending-pod-unschedulable` (`ns: "team-finch"`, `node/worker2`, `deploy/indexer`, `indexer-0`), helpers `disk`, `cpu`, `kept`, `placement`, and `status`, `hints`, `solution`, `criteria`.
- `web/src/academy/sim/kube.ts`: resource helpers `deploy`, `container`, `get`, `patch`, `service` and resource/event formatting.
- `web/src/academy/sim/model.ts`: `Seed` and `SimState` contracts shared across `cka.ts`, `ckad.ts`, `cks.ts`, and `index.ts`.
- `web/src/academy/sim/shell.ts`: simulated `kubectl` command dispatch (`describe pod`, `get pods`, `get deploy`, `label node`, `set resources`, plus `get events`).
- `web/src/academy/work/session.ts`, `Exercise.tsx`, `Terminal.tsx`, `index.tsx`: session lifecycle, reset handling, criteria/hints display, and keyboard/screen-reader accessibility.
- `web/src/academy/catalog.ts`, `web/src/academy/progress.ts`: exercise registry and completion persistence.
- Tests, smoke & release: `web/src/academy/sim/sim.test.ts`, `web/src/academy/work/work.test.tsx`, `web/src/academy/game/shift.test.ts`, `web/academy-smoke.mjs`, `preview/test_academy.py`, `tools/academy-release/academy-release.mjs`, `tools/academy-release/academy-release.test.mjs`, `.github/workflows/academy-release.yaml`, `deploy/helm/kubedojo-academy/{Chart.yaml,values.yaml,templates/academy.yaml}`.

## Implementation Tasks

- [ ] Audit tracked `main` baseline before coding
  - [ ] Recheck recent `main` diffs in `web/src/academy/`, `docs/iterations/academy-parity.md`, and `web/academy-smoke.mjs`.
  - [ ] Verify `pending-pod-unschedulable` in `web/src/academy/sim/cka.ts` remains the single Pending Pod lab in `web/src/academy/catalog.ts`.
- [ ] Add realistic, deterministic scheduling events for diagnosis
  - [ ] Extend `Seed` / `SimState` (`web/src/academy/sim/model.ts`) and `web/src/academy/sim/kube.ts` to derive Pod scheduling events from live simulated resource state while preserving `ckad.ts` and `cks.ts` compatibility.
  - [ ] Bind `pending-pod-unschedulable` in `web/src/academy/sim/cka.ts` to emit scheduler events driven by `disk`, `cpu`, and `kept` (against `node/worker2` `status.allocatable.cpu: "2"` and `deploy/indexer` `resources.requests.cpu: "64"`):
    - [ ] `!disk(s)` -> `Warning FailedScheduling` (`0/1 nodes are available: 1 node(s) didn't match Pod's node affinity/selector`).
    - [ ] `disk(s) && !cpu(s)` -> `Warning FailedScheduling` (`0/1 nodes are available: 1 Insufficient cpu`).
    - [ ] `disk(s) && cpu(s) && kept(s)` -> `Normal Scheduled` (`Successfully assigned team-finch/indexer-0 to worker2`).
  - [ ] Extend the existing event fallback in `kube()` in `web/src/academy/sim/kube.ts` around line 205, reached through `shell.ts`, so `kubectl describe pod indexer-0` includes an `Events:` section and `kubectl get events` outputs namespace events in `team-finch`.
- [ ] Preserve and tighten remediation behavior
  - [ ] Retain existing `pending-pod-unschedulable` `criteria` (`Node label`, `CPU request`, `Placement`), `hints`, `solution`, and `placement` outputs in `web/src/academy/sim/cka.ts`.
  - [ ] Confirm altering or deleting `spec.template.spec.nodeSelector.disk` surfaces `nodeSelector changed` in `placement` and prevents completion even if CPU is lowered to `100m`.
- [ ] Implement accessible exercise reset
  - [ ] Add or extend deterministic reset in `web/src/academy/work/session.ts` (and `web/src/academy/progress.ts` if lab progress is persisted) to restore initial `Seed` resources, clear terminal transcript/events, and reset criteria state without a full page reload.
  - [ ] Add an accessible Reset `<button>` in `web/src/academy/work/Exercise.tsx` / `Terminal.tsx` with clear `aria-label`, full keyboard operation (`Tab`, `Enter`, `Space`), visible focus styling, `aria-live="polite"` reset confirmation, and focus restoration to the terminal input.
- [ ] Expand automated test coverage
  - [ ] Add unit tests in `web/src/academy/sim/sim.test.ts` for initial selector failure, intermediate CPU failure, `kept` regression, full remediation, and `describe pod` / `get events` output.
  - [ ] Add keyboard/a11y reset tests in `web/src/academy/work/work.test.tsx`; verify end-to-end static flow in `web/academy-smoke.mjs` and `preview/test_academy.py`.

## Acceptance Test Cases & Verification

1. **AC-LAB-01 · Initial diagnosis**: Starting `pending-pod-unschedulable` in `team-finch`, `kubectl get pods` reports `Pending: no matching node`, and `kubectl describe pod indexer-0` / `kubectl get events` report `Warning FailedScheduling` for the `disk=ssd` node selector mismatch.
2. **AC-LAB-02 · Stepwise remediation (label only)**: Running `kubectl label node worker2 disk=ssd` satisfies `Node label`, keeps `indexer-0` in `Pending: check CPU request`, and transitions the scheduling event to `Warning FailedScheduling` (`Insufficient cpu`).
3. **AC-LAB-03 · NodeSelector guard**: Removing or modifying `spec.template.spec.nodeSelector.disk` fails `Placement` (`nodeSelector changed`) and keeps the exercise incomplete.
4. **AC-LAB-04 · Full remediation**: Running `kubectl set resources deploy/indexer --requests=cpu=100m` after labeling `worker2` transitions `indexer-0` to `Running on worker2`, emits `Normal Scheduled`, and passes all 3 criteria (`Node label`, `CPU request`, `Placement`).
5. **AC-LAB-05 · Accessible keyboard reset**: Focusing Reset via `Tab` and activating with `Enter` or `Space` restores `node/worker2` (unlabelled) and `deploy/indexer` (`cpu: "64"`, `nodeSelector.disk: "ssd"`), clears history/events, announces reset via an `aria-live="polite"` region, and returns focus to the terminal input.
6. **AC-LAB-06 · Static isolation & non-regression**: The static bundle (`web/vite.academy.config.ts`) passes cases 1–5 offline with zero cluster calls or privileged labs; `web/src/academy/game/shift.ts` (`start`, `podReplicas`, `shiftGrade`) and `#16` remain unaffected.

- **Verification**: Run `web/src/academy/sim/sim.test.ts`, `web/src/academy/work/work.test.tsx`, `web/src/academy/game/shift.test.ts`, `web/academy-smoke.mjs`, `preview/test_academy.py`, and `tools/academy-release/academy-release.test.mjs`; confirm `.github/workflows/academy-release.yaml` (`verify`), `conventional-commits.yaml`, `codeql.yaml`, and `trivy.yaml` pass.

## SLIs, Security & Rollback

- **SLIs**:
  - 100% pass rate on `web/academy-smoke.mjs`, `sim.test.ts`, and `work.test.tsx` in CI.
  - `< 50 ms` p95 client-side command and reset latency on in-memory `SimState`; `0` cluster or backend requests during exercise play.
  - 100% keyboard-operable diagnosis, remediation, and reset flow with polite screen-reader status announcements.
- **Security**:
  - Static client-only execution: no kubeconfig, no cluster API socket, no privileged containers/labs.
  - Treat all terminal inputs in `web/src/academy/sim/shell.ts` as inert data (no dynamic code execution or raw HTML injection).
  - Keep `.github/workflows/codeql.yaml` (`analyze`) and `.github/workflows/trivy.yaml` (`filesystem`, `image`) required.
- **Rollback**:
  - Revert the PR on `main`, or pin `deploy/helm/kubedojo-academy/values.yaml` to the previous verified `academy-v*` image digest and redeploy via `deploy/helm/kubedojo-academy/`. Zero backend state migration; `#16` is untouched.

## Guided investigation and release

- [ ] **AC-LAB-07.** In `web/src/academy/sim/cka.ts` change the initial task copy to give only the SSD placement requirement, the approved CPU budget and the symptom. Move the exact repair commands to progressive hints and the existing solution. Ask for the cause before revealing each fix.
  - [ ] Explain why restarting the pod changes neither constraint. After the label is fixed compare the 64-core request to 2 available cores. Distinguish the exercise's 100m target from general Kubernetes scheduling. A feasible but off-target request gets a policy explanation, never a fabricated insufficient-CPU event. Reset only this attempt, preserving unrelated progress.
- [ ] **AC-LAB-08.** In `.github/workflows/academy-release.yaml` the verify and publish jobs both install, typecheck, test and build. Preserve the existing automatic main and academy-v tag paths. Keep CLI release approval independent.
  - [ ] Move the verified static bundle across jobs as a same-run artifact on trusted pushes only. Recompute the sorted file digest before packaging. Reject missing, tampered or cross-run artifacts. Retain image smoke, provenance, scans, signing, anonymous pull and chart verification. Keep independent reproducibility testing scheduled if removing the duplicate build.
  - [ ] Compare one build versus two on the same revision. Exercise a docs-only change and a corrupted bundle. Neither may publish. Verify no CLI tag was created.
  - [ ] Run `npm ci --prefix web`, `npm run typecheck --prefix web`, `npm test --prefix web`, `python3 preview/build.py`, `python3 -m unittest preview/test_academy.py -v` and `node --test tools/academy-release/academy-release.test.mjs`. Exercise the built site via `npm run test:academy --prefix web` with its documented browser prerequisites.

## Agent execution contract

1. Read repository guidance and the linked issue. Confirm the current base, existing user edits and dependencies. Treat paths as anchors and check symbols again after rebasing.
2. Pick the first unblocked task. Cite its acceptance ID in a failing test, implement the smallest change and rerun that test plus the repository gates. Separate runtime and release changes. Leave unrelated edits intact.
3. For each change record the command, expected and actual output, revision, limitations and rollback. Use synthetic fixtures. Never include player content, credentials, personal identifiers or operational endpoints in published evidence.
4. For runtime telemetry use bounded outcome categories, service name, version and environment. Keep high-cardinality correlation in private traces. Test that unavailable telemetry leaves the primary user journey usable. Static-only clients use synthetic checks without a new tracking SDK.
5. Hand off the remaining task IDs and unresolved decisions to the next agent. Keep the issue open until implementation and acceptance evidence have been reviewed.
