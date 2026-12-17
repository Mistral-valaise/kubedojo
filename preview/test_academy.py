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
    def test_courses(self):
        data = json.loads((REPO / "web/src/academy/catalog.generated.json").read_text())
        self.assertEqual([t["id"] for t in data["tracks"]], [s["track"] for s in data["path"]["steps"]])
        self.assertEqual(sum(len(t["lessons"]) for t in data["tracks"]), 36)
        questions = [q for t in data["tracks"] for q in t["questions"]]
        self.assertEqual(len(questions), 212)
        self.assertEqual(sum("quiz" in q for q in questions), 84)
        for q in questions:
            self.assertTrue({"checks", "setup", "solution"}.isdisjoint(q))
            if "quiz" in q:
                self.assertTrue(q["quiz"]["explanation"])
                self.assertEqual(sum(o["correct"] for o in q["quiz"]["options"]), 1)

    def test_bundle(self):
        html = (ROOT / "public/index.html").read_text()
        self.assertIn("default-src 'none'", html)
        self.assertIn("font-src 'self'", html)
        self.assertNotIn(" style=", html)
        js = "".join(p.read_text() for p in (ROOT / "public/assets").glob("*.js"))
        for token in ("kubedojo_academy_v1", "Reset progress", "Start shift", "More labs with kubedojo"):
            self.assertIn(token, js)
        self.assertNotIn("xkeysib-", js)
        self.assertTrue(any((ROOT / "public/assets").glob("*.woff2")))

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

if __name__ == "__main__":
    unittest.main()
