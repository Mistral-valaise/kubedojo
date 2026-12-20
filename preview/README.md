# Kube Dojo Academy (Static Browser Practice)

Unified static-only Academy across all 6 tracks (**Linux & Vim**, **KCNA**, **CKAD**, **CKA**, **KCSA**, and **CKS**), compiled directly from `content/` and shared React components in `web/`:

- **36 interactive lessons** with domain architecture diagrams and comprehension checks
- **36 state-based browser labs** (`10 Linux, 10 CKA, 8 CKAD, 8 CKS`) with an offline assistant and collapsible *"More labs with kubedojo"* catalog for the remaining 92 real-cluster exercises
- **84 theory questions** (`43 KCNA, 41 KCSA`) with per-option explanations
- **6 timed short exams** with browser reload persistence and topic breakdown reports
- **On Call shift game** (`/on-call`) with animated service dependency topology, live pod status, incident queue, optional nickname, and postmortem grading

## Run locally

```bash
python3 preview/build.py
(cd preview && PORT=8800 go run ./server.go)
```

Open `http://127.0.0.1:8800` and verify:
- Shared kubedojo branding, dark/light themes, and `Created by Mistral N` footer
- Interactive concept diagrams and browser terminal labs (with zero external API calls)
- On Call shift (`/on-call`) and timed short exams (`/t/<track>/exam`)
- Local `localStorage` progress persistence and one-click Reset in `/settings` (zero sign-in, zero cookies, zero PII)

## Verify

```bash
python3 preview/build.py
cd web && npm run typecheck && npm test
cd .. && python3 -m unittest preview/test_academy.py -v
node --test tools/academy-release/academy-release.test.mjs
helm lint deploy/helm/kubedojo-academy --strict
```

To run the desktop (`1280px`) and mobile (`375px`) Playwright smoke suite against the static Go server:

```bash
(cd preview && PORT=18891 go run ./server.go) &
cd web && ACADEMY_URL=http://127.0.0.1:18891 npm run test:academy
```

## Security & rollback (`AC-05`)

Serves strictly static embedded assets from `preview/Dockerfile` (`FROM scratch`, non-root `USER 65532:65532`, zero OS packages, zero shell, `readOnlyRootFilesystem`, `/api` and `/terminal` return `404`, `egress: []` `NetworkPolicy`, `automountServiceAccountToken: false`). Roll back by restoring the previous pinned digest in GitOps or Helm.

### AC-LAB-08 · Release bundle

For a trusted push, the verify job seals the tested static tree once. The publisher downloads its exact same-run artifact and checks the archive digest before extraction. It never runs a second web build. PRs cannot publish. Run `bash tools/academy-release/bundle.test.sh` for the local corruption and missing-artifact checks. If an artifact expired, repeat the complete workflow. Roll back using the prior signed Academy image digest. CLI releases are independent.
