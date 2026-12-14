# Kube Dojo Academy (Static Browser Practice)

30 Pareto lessons across **KCNA (4)**, **KCSA (6)**, **CKA (5)**, **CKAD (5)**, **CKS (6)**, and **Linux/Vim fundamentals (4)**, compiled directly from `content/`.

## Run locally

```bash
python3 preview/build.py
python3 -m http.server 8800 --bind 127.0.0.1 --directory preview/public
```

Open `http://127.0.0.1:8800` and verify:
- Featured **Kubernetes Scheduling** lesson (`cka/workloads-scheduling`) interactive 6-step architecture diagram (`←`/`→`, `Space`, `prefers-reduced-motion`)
- Explained single-choice quiz (`1`–`4` keys)
- Local `localStorage` progress persistence and one-click Reset (zero sign-in, zero cookies, zero PII)
- Clear distinction between static browser practice and local CLI cluster labs (`kubedojo start <track>`)

## Optional Brevo signup link (`AC-04`)

Set `BREVO_FORM_URL=https://...` at build time only after verifying sender, terms, privacy, confirmation, and unsubscribe flows. Never embed any Brevo API key in browser code.

## Verify

```bash
python3 -m unittest preview/test_academy.py -v
node --test tools/academy-release/academy-release.test.mjs
helm lint deploy/helm/kubedojo-academy --strict
```

## Security & rollback (`AC-05`)

Serves strictly static embedded assets from `preview/Dockerfile` (`FROM scratch`, non-root `USER 65532:65532`, zero OS packages, zero shell, `readOnlyRootFilesystem`, `/api` and `/terminal` return `404`, `egress: []` `NetworkPolicy`, `automountServiceAccountToken: false`). Roll back by restoring the previous pinned digest in GitOps.
