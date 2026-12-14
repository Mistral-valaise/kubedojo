import test from "node:test";
import assert from "node:assert/strict";
import {
  ACADEMY_TAG_RE,
  calculateAcademyRelease,
  classifyScope,
  pinAcademyChart,
} from "./academy-release.mjs";

test("AC-06: CLI-only changes skip Academy release completely", () => {
  const res = calculateAcademyRelease(
    [
      { subject: "feat(cli): add new k8s doctor check", body: "", files: ["cmd/kubedojo/doctor.go", "internal/lab/run.go"] },
      { subject: "fix(cli): repair mTLS cert check", body: "", files: ["internal/observability/stack.go"] },
    ],
    { currentVersion: "1.0.0", hasPreviousTag: true },
  );
  assert.equal(res.release, false);
  assert.equal(res.tag, "");
  assert.deepEqual(classifyScope(["cmd/kubedojo/main.go"]), { academy: false, cli: true, lessonContent: false });
});

test("AC-06: Academy web-only changes trigger academy-v* without touching CLI scope", () => {
  const scope = classifyScope(["preview/public/app.js", "deploy/helm/kubedojo-academy/values.yaml"]);
  assert.deepEqual(scope, { academy: true, cli: false, lessonContent: false });

  const minor = calculateAcademyRelease(
    [{ subject: "feat(academy): interactive scheduling diagram", body: "", files: ["preview/public/app.js"] }],
    { currentVersion: "1.0.0", hasPreviousTag: true },
  );
  assert.equal(minor.release, true);
  assert.equal(minor.bump, "minor");
  assert.equal(minor.tag, "academy-v1.1.0");
  assert.match(minor.tag, ACADEMY_TAG_RE);
});

test("AC-06: Lesson Markdown edits under content/ are treated as Academy product content", () => {
  const res = calculateAcademyRelease(
    [{ subject: "docs(cka): refine workloads-scheduling lesson", body: "", files: ["content/cka/lessons/workloads-scheduling.md"] }],
    { currentVersion: "1.1.0", hasPreviousTag: true },
  );
  assert.equal(res.release, true);
  assert.equal(res.bump, "patch");
  assert.equal(res.tag, "academy-v1.1.1");
});

test("AC-06: Shared changes and breaking changes stay isolated in academy-v* namespace", () => {
  const shared = classifyScope(["content/kcna/questions/q1.yaml", "cmd/kubedojo/test.go"]);
  assert.deepEqual(shared, { academy: true, cli: true, lessonContent: true });

  const major = calculateAcademyRelease(
    [{ subject: "feat(academy)!: new static bundle schema", body: "", files: ["preview/build.py"] }],
    { currentVersion: "1.1.1", hasPreviousTag: true },
  );
  assert.equal(major.tag, "academy-v2.0.0");
  assert.equal(/^v\d/.test(major.tag), false, "Academy tags must never collide with CLI v* tags");

  const bootstrap = calculateAcademyRelease(
    [{ subject: "feat(academy): initial 30 Pareto lessons", body: "", files: ["preview/public/index.html"] }],
    { currentVersion: "1.0.0", hasPreviousTag: false },
  );
  assert.equal(bootstrap.tag, "academy-v1.0.0");
  assert.equal(bootstrap.bump, "bootstrap");
});

test("AC-06: Pure non-content docs/test/ci edits in preview skip Academy release", () => {
  const skipped = calculateAcademyRelease(
    [{ subject: "docs(preview): typo in README", body: "", files: ["preview/README.md"] }],
    { currentVersion: "1.0.0", hasPreviousTag: true },
  );
  assert.equal(skipped.release, false);
});

test("AC-05/AC-06: pinAcademyChart enforces sha256 digest", () => {
  const digest = `sha256:${"b".repeat(64)}`;
  const pinned = pinAcademyChart(
    "host: kubedojo.home.arpa\nimage: ghcr.io/mistral-valaise/kubedojo-academy:1.0.0\nrequireDigest: false\n",
    "ghcr.io/mistral-valaise/kubedojo-academy",
    digest,
  );
  assert.match(pinned, new RegExp(`image: ghcr\\.io/mistral-valaise/kubedojo-academy@${digest}`));
  assert.match(pinned, /requireDigest: true/);
  assert.throws(() => pinAcademyChart("image: latest\n", "ghcr.io/x/y", "latest"));
});
