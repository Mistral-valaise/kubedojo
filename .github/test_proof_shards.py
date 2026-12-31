import unittest
from collections import Counter
from proof_shards import NIGHTLY_TRACKS, ROOT, partition, plan, verify_report


class ProofShardsTest(unittest.TestCase):
    def test_partition_covers_every_question_once_and_is_deterministic(self):
        ids = [f"q{i}" for i in range(20)]
        weights = {"q2": 899, "q4": 902}
        groups = partition(ids, weights)
        self.assertEqual(groups, partition(list(reversed(ids)), weights))
        self.assertEqual(Counter(q for group in groups for q in group), Counter(ids))
        self.assertEqual(len(groups), 4)

    def test_duplicate_and_empty_selection_rejected(self):
        for ids in ([], ["q", "q"]):
            with self.assertRaises(ValueError):
                partition(ids, {})

    def test_current_full_tracks_and_selected_subset(self):
        for track in NIGHTLY_TRACKS:
            rows = plan([{"track": track, "questions": ""}])
            ids = [q for row in rows for q in row["questions"].split(",")]
            expected = [p.parent.name for p in (ROOT / 'content' / track / 'questions').glob('*/question.yaml')]
            self.assertCountEqual(ids, expected)
            self.assertEqual(len(ids), len(set(ids)))
            selected = ids[:2]
            subset = plan([{"track": track, "questions": ",".join(selected)}])
            self.assertCountEqual([q for row in subset for q in row["questions"].split(",")], selected)
            with self.assertRaises(ValueError):
                plan([{"track": track, "questions": "not-a-real-question"}])

    def test_report_rejects_missing_duplicate_and_wrong_track(self):
        q = {"id": "q", "track": "cka", "status": "ok"}
        verify_report("cka", "q", {"questions": [q]})
        for rows in ([], [q, q], [{**q, "track": "cks"}]):
            with self.assertRaises(ValueError):
                verify_report("cka", "q", {"questions": rows})
