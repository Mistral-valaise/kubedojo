"""Generate an offline, read-only sample from the reviewed question bank."""
import json
from pathlib import Path

import yaml

root = Path(__file__).resolve().parent
items = []
lessons = [
    ("kcna", "deleted-pod-of-a-deployment", ["3 desired", "2 present", "1 replacement"]),
    ("kcna", "failing-liveness-probe", ["Deadlock", "Threshold reached", "Container restart"]),
    ("kcsa", "pod-security-admission-workload-objects", ["Deployment stored", "Pod evaluated", "Pod refused"]),
]
for track, slug, flow in lessons:
    source = root.parent / "content" / track / "questions" / (slug + ".yaml")
    data = yaml.safe_load(source.read_text())
    if sum(bool(o.get("correct")) for o in data["options"]) != 1:
        raise ValueError(f"{slug} must be single choice")
    items.append(dict(track=track.upper(), flow=flow, **{
        key: data[key] for key in ("title", "stem", "options", "explanation")
    }))
(root / "public" / "questions.js").write_text(
    "const questions = " + json.dumps(items, indent=2, ensure_ascii=False) + ";\n"
)
