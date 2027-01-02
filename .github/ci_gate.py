"""Fail closed when an obligatory PR CI job is not successful."""

import json
import os
import sys


def errors_for(needs):
    errors = []

    def result(job, expected):
        item = needs.get(job)
        actual = item.get("result") if isinstance(item, dict) else None
        if actual != expected:
            errors.append(f"{job}: expected {expected}, got {actual or 'missing'}")

    for job in ("build", "observability", "cross-compile", "changes"):
        result(job, "success")

    try:
        outputs = needs["changes"]["outputs"]
        matrix = json.loads(outputs["matrix"])
        nightly_matrix = json.loads(outputs["nightly_matrix"])
        proof_infra = outputs["proof_infra"]
        if not isinstance(matrix, list) or not isinstance(nightly_matrix, list):
            raise ValueError("matrix outputs must be arrays")
        if proof_infra not in ("true", "false"):
            raise ValueError("proof_infra must be true or false")
        if proof_infra == "true" and not nightly_matrix:
            raise ValueError("full proofs were requested but no shards were planned")
    except (KeyError, TypeError, ValueError):
        errors.append("changes: missing or invalid proof planning outputs")
        return errors

    result("content", "success" if matrix else "skipped")
    full_proofs = "success" if proof_infra == "true" else "skipped"
    result("content-nightly", full_proofs)
    result("content-exam-nightly", full_proofs)
    return errors


def main():
    try:
        needs = json.loads(os.environ["CI_NEEDS"])
        if not isinstance(needs, dict):
            raise ValueError("needs context must be an object")
        errors = errors_for(needs)
    except (KeyError, TypeError, ValueError):
        errors = ["missing or malformed CI needs context"]
    for error in errors:
        print(f"CI gate: {error}", file=sys.stderr)
    if errors:
        return 1
    print("CI gate: all required jobs and selected proof shards passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
