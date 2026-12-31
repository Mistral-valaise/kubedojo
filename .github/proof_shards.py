#!/usr/bin/env python3
"""Partition content proof selections; keep the track-wide exam unsharded."""
import argparse
from collections import Counter
import json
import math
import re
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
TARGET_SECONDS = 20 * 60
MAX_SHARDS = 4
DEFAULT_SECONDS = 300  # conservative estimate for new or unmeasured questions
NIGHTLY_TRACKS = ("cka", "ckad", "cks", "linux")


def partition(ids, weights):
    if not ids or len(ids) != len(set(ids)):
        raise ValueError("question selection must be nonempty and unique")
    cost = {q: max(1, weights.get(q, DEFAULT_SECONDS)) for q in ids}
    count = min(MAX_SHARDS, len(ids), math.ceil(sum(cost.values()) / TARGET_SECONDS))
    groups = [[] for _ in range(count)]
    totals = [0] * count
    for q in sorted(ids, key=lambda q: (-cost[q], q)):
        shard = min(range(count), key=lambda i: (totals[i], i))
        groups[shard].append(q)
        totals[shard] += cost[q]
    if Counter(q for group in groups for q in group) != Counter(ids):
        raise ValueError("partition changed question coverage")
    return [sorted(group) for group in groups]


def plan(rows, root=ROOT):
    weights = json.loads((root / ".github/proof-timings.json").read_text())
    output = []
    seen = set()
    for row in rows:
        track = row["track"]
        if track in seen or not re.fullmatch(r"[a-z0-9-]+", track):
            raise ValueError(f"unknown or duplicate track {track}")
        seen.add(track)
        actual = sorted(p.parent.name for p in (root / "content" / track / "questions").glob("*/question.yaml"))
        selected = row["questions"].split(",") if row["questions"] else actual
        if not set(selected).issubset(actual):
            raise ValueError(f"unknown question in {track}: {set(selected) - set(actual)}")
        for i, group in enumerate(partition(selected, weights.get(track, {})), 1):
            output.append({"track": track, "questions": ",".join(group), "shard": i})
    return output


def verify_report(track, questions, report):
    expected = Counter(questions.split(","))
    rows = report["questions"]
    actual = Counter(q["id"] for q in rows)
    if actual != expected or any(q["track"] != track for q in rows):
        raise ValueError(f"proof report coverage mismatch for {track}: missing {expected - actual}, extra {actual - expected}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("plan", "nightly", "verify"))
    parser.add_argument("--track")
    parser.add_argument("--questions")
    parser.add_argument("--report", type=Path)
    args = parser.parse_args()
    if args.mode == "verify":
        verify_report(args.track, args.questions, json.loads(args.report.read_text()))
        return
    rows = json.load(sys.stdin) if args.mode == "plan" else [
        {"track": track, "questions": ""} for track in NIGHTLY_TRACKS
    ]
    print(json.dumps(plan(rows), separators=(",", ":")))


if __name__ == "__main__":
    main()
