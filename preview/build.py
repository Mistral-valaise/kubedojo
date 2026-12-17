"""Compile the shared course files into the static Academy entry point."""
from pathlib import Path
import json
import subprocess

import yaml


ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "content"


def read(path):
    return yaml.safe_load(path.read_text(encoding="utf-8"))


def questions(folder, track, theory):
    paths = folder.glob("*.yaml" if theory else "*/question.yaml")
    for path in sorted(paths):
        source = read(path)
        # Explicit allowlist. Never ship provisioning, grader or solution scripts.
        item = {
            "id": path.stem if theory else path.parent.name,
            "track": track,
            "title": source["title"],
            "difficulty": source.get("difficulty", "medium"),
            "domain": source["domain"],
            "minutes": source.get("minutes", 0),
            "type": "choice" if theory else "task",
            "tags": source.get("tags", []),
            "environment": "", "driver": "", "points": 1, "hints": 0,
        }
        if theory:
            options = [
                dict(text=o["text"], correct=bool(o.get("correct")), explain=o.get("explain", ""))
                for o in source["options"]
            ]
            if sum(o["correct"] for o in options) != 1:
                raise ValueError(f"{path} requires exactly one correct option")
            item["quiz"] = dict(question=source["stem"], options=options, explanation=source["explanation"])
        yield item


def catalog():
    path = read(CONTENT / "path.yaml")
    tracks = []
    for step in path["steps"]:
        track = step["track"]
        folder = CONTENT / track
        source = read(folder / "track.yaml")
        theory = source.get("kind") == "theory"
        domains = source["domains"]
        lessons = {d["id"]: (folder / "lessons" / (d["id"] + ".md")).read_text(encoding="utf-8")
                   for d in domains}
        pool = list(questions(folder / "questions", track, theory))
        if {q["domain"] for q in pool} != set(lessons):
            raise ValueError(f"{track} has mismatched lessons and tasks")
        tracks.append({
            "id": track, "title": source["title"], "short": source["short"],
            "kind": source.get("kind", "certification"), "docs": source.get("docs", []),
            "exam": dict(durationMinutes=45 if theory else 30 if track == "linux" else 40,
                         questions=30 if theory else 5, passPercent=source["exam"]["passPercent"]),
            "domains": domains, "lessons": lessons, "questions": pool, "environments": None,
        })
    return dict(path=path, tracks=tracks)


if __name__ == "__main__":
    web = ROOT / "web"
    generated = web / "src/academy/catalog.generated.json"
    generated.write_text(json.dumps(catalog(), ensure_ascii=False), encoding="utf-8")
    subprocess.run(["npm", "run", "build:academy"], cwd=web, check=True)
    (ROOT / "preview/public/.gitkeep").touch()
