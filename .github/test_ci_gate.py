import json
import os
import subprocess
import sys
import unittest
from pathlib import Path

from ci_gate import errors_for


def needs_for(content=False, proof_infra=False):
    needs = {
        job: {"result": "success"}
        for job in ("build", "observability", "cross-compile", "changes")
    }
    needs["changes"]["outputs"] = {
        "matrix": json.dumps([{"track": "cka"}] if content else []),
        "nightly_matrix": '[{"track":"cka"}]',
        "proof_infra": "true" if proof_infra else "false",
    }
    needs["content"] = {"result": "success" if content else "skipped"}
    for job in ("content-nightly", "content-exam-nightly"):
        needs[job] = {"result": "success" if proof_infra else "skipped"}
    return needs


class GateTests(unittest.TestCase):
    def test_normal_pr(self):
        self.assertEqual(errors_for(needs_for()), [])

    def test_sample_proofs(self):
        self.assertEqual(errors_for(needs_for(content=True)), [])

    def test_full_proofs(self):
        self.assertEqual(errors_for(needs_for(content=True, proof_infra=True)), [])

    def test_unconditional_job_failures(self):
        for job in ("build", "observability", "cross-compile", "changes"):
            for status in ("failure", "cancelled", "skipped"):
                with self.subTest(job=job, status=status):
                    needs = needs_for()
                    needs[job]["result"] = status
                    self.assertTrue(errors_for(needs))

    def test_required_proofs_fail_closed(self):
        for job in ("content", "content-nightly", "content-exam-nightly"):
            for status in ("failure", "cancelled", "skipped"):
                with self.subTest(job=job, status=status):
                    needs = needs_for(content=True, proof_infra=True)
                    needs[job]["result"] = status
                    self.assertTrue(errors_for(needs))

    def test_unexpected_proof_failure(self):
        needs = needs_for()
        needs["content"]["result"] = "failure"
        self.assertTrue(errors_for(needs))

    def test_missing_job(self):
        needs = needs_for()
        del needs["content"]
        self.assertTrue(errors_for(needs))

    def test_missing_planner_output(self):
        needs = needs_for()
        del needs["changes"]["outputs"]["matrix"]
        self.assertTrue(errors_for(needs))

    def test_invalid_planner_output(self):
        for key, value in (("matrix", ""), ("matrix", "{}"),
                           ("nightly_matrix", "null"), ("proof_infra", "unknown")):
            with self.subTest(key=key, value=value):
                needs = needs_for()
                needs["changes"]["outputs"][key] = value
                self.assertTrue(errors_for(needs))

    def test_empty_full_proof_plan(self):
        needs = needs_for(proof_infra=True)
        needs["changes"]["outputs"]["nightly_matrix"] = "[]"
        self.assertTrue(errors_for(needs))

    def test_cli_exit_codes(self):
        script = Path(__file__).with_name("ci_gate.py")
        for payload, expected in ((json.dumps(needs_for()), 0),
                                  (json.dumps({}), 1), ("not JSON", 1)):
            with self.subTest(expected=expected, payload=payload[:20]):
                completed = subprocess.run(
                    [sys.executable, str(script)],
                    env={**os.environ, "CI_NEEDS": payload},
                    capture_output=True, text=True, check=False,
                )
                self.assertEqual(completed.returncode, expected, completed.stderr)


if __name__ == "__main__":
    unittest.main()
