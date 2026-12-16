"""Automated verification for Kube Dojo Academy static build, content, security, and Helm chart (AC-01..AC-05)."""
from __future__ import annotations

import json
import subprocess
import unittest
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parent


class AcademyTest(unittest.TestCase):
    def test_ac01_thirty_pareto_lessons_all_tracks(self) -> None:
        raw = (ROOT / "public" / "academy-data.js").read_text(encoding="utf-8")
        self.assertTrue(raw.startswith("window.KUBEDOJO_ACADEMY = "))
        data = json.loads(raw.split("window.KUBEDOJO_ACADEMY = ", 1)[1].rstrip(";\n"))
        self.assertEqual(data["lessonCount"], 30)
        self.assertEqual(len(data["lessons"]), 30)

        counts = {t["id"]: t["lessonCount"] for t in data["tracks"]}
        self.assertEqual(counts, {"kcna": 4, "kcsa": 6, "cka": 5, "ckad": 5, "cks": 6, "linux": 4})

        for lesson in data["lessons"]:
            self.assertGreaterEqual(len(lesson["quizzes"]), 1, lesson["id"])
            self.assertGreaterEqual(len(lesson["diagram"]["steps"]), 4, lesson["id"])
            for q in lesson["quizzes"]:
                self.assertEqual(sum(1 for o in q["options"] if o["correct"]), 1, q["title"])
                self.assertTrue(q["explanation"].strip(), q["title"])

    def test_ac02_scheduling_featured_and_reduced_motion(self) -> None:
        raw = (ROOT / "public" / "academy-data.js").read_text(encoding="utf-8")
        data = json.loads(raw.split("window.KUBEDOJO_ACADEMY = ", 1)[1].rstrip(";\n"))
        sched = next(l for l in data["lessons"] if l["id"] == "cka/workloads-scheduling")
        self.assertTrue(sched["featured"])
        self.assertEqual(len(sched["diagram"]["steps"]), 6)

        css = (ROOT / "public" / "style.css").read_text(encoding="utf-8")
        self.assertIn("prefers-reduced-motion: reduce", css)
        js = (ROOT / "public" / "app.js").read_text(encoding="utf-8")
        self.assertIn("ArrowRight", js)
        self.assertIn("ArrowLeft", js)

    def test_ac03_ac04_no_pii_no_api_key_local_progress_and_reset(self) -> None:
        html = (ROOT / "public" / "index.html").read_text(encoding="utf-8")
        js = (ROOT / "public" / "app.js").read_text(encoding="utf-8")
        self.assertIn("kubedojo_academy_v1", js)
        self.assertIn("reset-progress", html)
        self.assertIn("no promised launch date", html)
        self.assertNotIn("xkeysib-", html + js)
        self.assertNotIn("api-key", js.lower())
        self.assertIn("default-src 'none'", html)

    def test_ac05_static_only_scratch_server_and_hardened_helm_chart(self) -> None:
        dockerfile = (ROOT / "Dockerfile").read_text(encoding="utf-8")
        self.assertIn("FROM scratch", dockerfile)
        self.assertIn("USER 65532:65532", dockerfile)

        server_go = (ROOT / "server.go").read_text(encoding="utf-8")
        self.assertIn('"/api"', server_go)
        self.assertIn('"/terminal"', server_go)
        self.assertIn("http.NotFound(w, r)", server_go)
        self.assertIn("default-src 'none'", server_go)

        chart = REPO / "deploy" / "helm" / "kubedojo-academy"
        lint = subprocess.run(["helm", "lint", str(chart), "--strict"], capture_output=True, text=True)
        self.assertEqual(lint.returncode, 0, lint.stdout + lint.stderr)

        fail_unpinned = subprocess.run(
            ["helm", "template", "academy", str(chart), "--set", "requireDigest=true"],
            capture_output=True,
            text=True,
        )
        self.assertNotEqual(fail_unpinned.returncode, 0)

        digest = "ghcr.io/mistral-valaise/kubedojo-academy@sha256:" + ("a" * 64)
        ok = subprocess.run(
            ["helm", "template", "academy", str(chart), "--set", "requireDigest=true", "--set", f"image={digest}"],
            capture_output=True,
            text=True,
            check=True,
        )
        docs = [d for d in yaml.safe_load_all(ok.stdout) if d]
        kinds = {d["kind"] for d in docs}
        self.assertEqual(kinds, {"Deployment", "Service", "NetworkPolicy", "Ingress"})
        dep = next(d for d in docs if d["kind"] == "Deployment")
        pod = dep["spec"]["template"]["spec"]
        self.assertFalse(pod["automountServiceAccountToken"])
        self.assertTrue(pod["securityContext"]["runAsNonRoot"])
        c = pod["containers"][0]
        self.assertTrue(c["securityContext"]["readOnlyRootFilesystem"])
        self.assertFalse(c["securityContext"]["allowPrivilegeEscalation"])
        self.assertEqual(c["securityContext"]["capabilities"]["drop"], ["ALL"])
        netpol = next(d for d in docs if d["kind"] == "NetworkPolicy")
        self.assertEqual(netpol["spec"]["egress"], [])

    def test_ac07_responsive_mobile_drawer_vertical_diagram_and_csp_clean(self) -> None:
        html = (ROOT / "public" / "index.html").read_text(encoding="utf-8")
        css = (ROOT / "public" / "style.css").read_text(encoding="utf-8")
        js = (ROOT / "public" / "app.js").read_text(encoding="utf-8")

        # Strict CSP: zero inline style attributes in HTML
        self.assertNotIn(" style=", html)
        for required_id in ("mobile-menu-btn", "lesson-sidebar", "drawer-close", "lesson-search", "theme-toggle"):
            self.assertIn(required_id, html)
        # Responsive mobile patterns: slide-over drawer, swipeable track tabs, scrollable table wrapper, vertical SVG
        for css_token in (".table-wrap", ".sidebar.is-open", "diag-vertical", "diag-horizontal", "data-theme=\"light\""):
            self.assertIn(css_token, css)
        for js_token in ("diag-vertical", "table-wrap", "renderRichText", "setDrawerOpen"):
            self.assertIn(js_token, js)


if __name__ == "__main__":
    unittest.main()
