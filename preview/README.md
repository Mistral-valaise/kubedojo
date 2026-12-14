# Static browser preview

1. From the repository root run `python3 -m http.server 8800 --bind 127.0.0.1 --directory preview/public`. Open http://localhost:8800 and answer three questions. Check keyboard navigation, explanations, score and retry on mobile and desktop. Stop with Ctrl-C.
2. To refresh after a question changes, create a Python virtual environment, install PyYAML with `python -m pip install PyYAML==6.0.3`, run `python preview/build.py` and review `git diff -- preview/public/questions.js`. The answer key is intentionally public.
3. Publish **only** preview/public at the root of a static HTTPS site. No API, cookies, analytics, credentials, Docker socket or Kubernetes privileges are needed. Check that /api and /terminal return 404. Gateway request metrics are sufficient. The optional GitHub issue is public. Do not include personal data or credentials. Roll back by restoring the previous static directory.
