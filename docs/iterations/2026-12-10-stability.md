# Stability iteration — 2026-12-10

## Starting point and scope

Started from `71d85c9` (released as v1.0.0), with a clean checkout. The owner selected stability and existing issues first, one bounded package per project. Read `CONTRIBUTING.md`, architecture, deployment and security documentation before continuing. There is no tracked root `AGENTS.md` or separate Antigravity handoff in this checkout.

There were no open pull requests. The remote `feat/v0.6.0-upgrade` branch has the same tree as main after the squash merge; its apparently unmerged historical commits should not be merged again.

## Changes and evidence

- Added a failing regression test for public IPv6 nodes in the Kubernetes preflight. Previously, a public IPv6 node produced no `extraExceptCIDRs` advice; on a dual-stack node only its IPv4 address was reported.
- The preflight now emits canonical host CIDRs for both families (`/32` and `/128`), normalizes mapped IPv4 addresses and removes duplicate addresses. Tests also cover dual-stack nodes, alternative spellings of the same IPv6 address, private/link-local/loopback IPv6 and hostnames.
- Corrected the deployment reference: mTLS/2376, multi-architecture images, Secret permissions, IPv6 egress rules and public node CIDRs. Documented certificate ownership/lifetimes and maintenance, and the requirement to end old unauthenticated sandbox sessions before upgrading.
- Corrected the security table: the CA and client certificate belong to the installation; server certificates are per sandbox. These are descriptions of existing code, not a new TLS implementation.

## Issue #16 audit

[Issue #16](https://github.com/Mistral-valaise/kubedojo/issues/16) remains open. Its old description mentions unauthenticated Docker/2375; current source uses mTLS/2376. Its latest comment explicitly requests a measured run on a real k3s host before closure.

| Area | Source present | Evidence still needed |
|---|---|---|
| Support matrix and install guide | `docs/deployment-k3s.md`, private/public Helm examples | Fresh bare-metal/VM Linux k3s run; other distributions remain unvalidated |
| Preflight and bounded resources | `doctor --kubernetes --deep`, resource validation and chart schema | Real-host admission, nested-cluster and capacity measurements |
| mTLS and network isolation | Provider TLS tests, sandbox image, RBAC and dual-stack policies | Actual host/CNI proof; public IPv6 preflight advice fixed here |
| Observability and operations | OTLP profiles, LGTM, backup/restore and hosted test runner | Durable production telemetry configuration and measured resource budget |
| Complete learner flow | `test/e2e/run.sh`, Go API tests and browser harnesses | Real ingress HTTPS/OIDC/admin role, long exam soak and real resource peaks |

The local Docker VM is arm64 with about 12 GiB RAM. It is not the real Linux/k3s host requested by #16. No existing Kubernetes context or host was modified, and no new hosted deployment evidence is claimed.

## Verification

- `go test -race ./...`: passed, including the TLS handshake/provider tests and new IPv6 cases. `test/e2e` skips live-host checks without its URL environment variable.
- `go vet ./...`: passed.
- Web: `npm run typecheck`, `npm test` (557 tests), `npm run build`: passed.
- Web: `npm run test:e2e -- --workers=4`: 18 passed. These use the existing browser harness with mocked APIs/WebSocket, not real nested clusters.
- `helm lint` and `helm template`: passed for defaults and both `examples/*.yaml` profiles.
- Before implementation, main's CI, CodeQL, Trivy and release workflows were successful. Those remote runs predate this branch and are not validation of these changes.

## Handoff

Work is on `codex/stability-iteration-2026-12-10`. Check status and remote main before continuing, especially when using Antigravity or another agent. No application deployment or release was performed.

Next priority is the measured real-host run in #16. Automatic certificate renewal is a separate follow-up; this iteration documents the current manual lifecycle without claiming it is implemented.
