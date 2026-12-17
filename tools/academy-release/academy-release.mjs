#!/usr/bin/env node
// Isolated Kube Dojo Academy release planner & SemVer calculator (AC-06).
// Uses tag namespace `academy-vX.Y.Z`, completely separate from CLI `vX.Y.Z` tags.
// Treats lesson Markdown (`content/**/*.md`) and questions (`content/**/*.yaml`) as Academy product content.
import { spawnSync } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const ACADEMY_TAG_RE = /^academy-v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const SEMVER_RE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

const ACADEMY_PREFIXES = [
  "preview/",
  "web/",
  "content/",
  "deploy/helm/kubedojo-academy/",
  "tools/academy-release/",
];
const ACADEMY_FILES = new Set([".github/workflows/academy-release.yaml"]);

const CLI_PREFIXES = ["cmd/", "internal/", "deploy/helm/kubedojo/", "tools/semantic-release/"];
const CLI_FILES = new Set(["go.mod", "go.sum", "Dockerfile", ".github/workflows/semantic-release.yaml", ".github/workflows/release.yaml"]);

export function isAcademyPath(filePath) {
  const norm = String(filePath || "").replace(/^\.\//, "");
  if (ACADEMY_FILES.has(norm)) return true;
  return ACADEMY_PREFIXES.some((prefix) => norm.startsWith(prefix));
}

export function isCliPath(filePath) {
  const norm = String(filePath || "").replace(/^\.\//, "");
  if (CLI_FILES.has(norm)) return true;
  return CLI_PREFIXES.some((prefix) => norm.startsWith(prefix));
}

export function isLessonContentPath(filePath) {
  const norm = String(filePath || "").replace(/^\.\//, "");
  return norm.startsWith("content/") && (norm.endsWith(".md") || norm.endsWith(".yaml"));
}

/**
 * Determine whether a set of commits (each `{ subject, body, files }`) triggers
 * an isolated Academy release (`academy-vX.Y.Z`) without colliding with CLI `v*` tags.
 */
export function calculateAcademyRelease(commits, { currentVersion = "1.0.0", hasPreviousTag = true } = {}) {
  const list = Array.isArray(commits) ? commits : [];
  let rank = 0; // 0 = none, 1 = patch, 2 = minor, 3 = major
  const relevantCommits = [];

  for (const commit of list) {
    const files = Array.isArray(commit.files) ? commit.files : [];
    const touchesAcademy = files.some(isAcademyPath);
    if (!touchesAcademy) continue;

    const subject = String(commit.subject || "").trim();
    const body = String(commit.body || "");
    const breakingBody = /^BREAKING[- ]CHANGE:\s*/im.test(body);
    const match = /^([a-z][a-z0-9_-]*)(?:\(([^)]+)\))?(!)?:\s*(.+)$/i.exec(subject);
    const type = match ? match[1].toLowerCase() : "other";
    const breaking = Boolean(match?.[3]) || breakingBody;
    const touchesLessonContent = files.some(isLessonContentPath);

    let commitRank = 0;
    if (breaking) {
      commitRank = 3;
    } else if (type === "feat") {
      commitRank = 2;
    } else if (["fix", "perf", "refactor", "revert", "security"].includes(type)) {
      commitRank = 1;
    } else if (touchesLessonContent && !["ci", "test", "style"].includes(type)) {
      // Lesson Markdown and question YAML are product content, even when prefixed with `docs:` or `chore:`.
      commitRank = 1;
    }

    if (commitRank > 0) {
      rank = Math.max(rank, commitRank);
      relevantCommits.push({ subject, rank: commitRank });
    }
  }

  if (rank === 0) {
    return {
      release: false,
      bump: "none",
      version: currentVersion,
      tag: "",
      commits: [],
    };
  }

  if (!hasPreviousTag) {
    const target = SEMVER_RE.test(currentVersion) ? currentVersion : "1.0.0";
    return {
      release: true,
      bump: "bootstrap",
      version: target,
      tag: `academy-v${target}`,
      commits: relevantCommits,
    };
  }

  const [, maj, min, pat] = SEMVER_RE.exec(currentVersion);
  const nextVersion =
    rank === 3
      ? `${Number(maj) + 1}.0.0`
      : rank === 2
        ? `${Number(maj)}.${Number(min) + 1}.0`
        : `${Number(maj)}.${Number(min)}.${Number(pat) + 1}`;
  const bump = rank === 3 ? "major" : rank === 2 ? "minor" : "patch";

  return {
    release: true,
    bump,
    version: nextVersion,
    tag: `academy-v${nextVersion}`,
    commits: relevantCommits,
  };
}

export function classifyScope(files) {
  const list = Array.isArray(files) ? files : [];
  return {
    academy: list.some(isAcademyPath),
    cli: list.some(isCliPath),
    lessonContent: list.some(isLessonContentPath),
  };
}

export function pinAcademyChart(valuesYaml, image, digest) {
  if (!/^sha256:[0-9a-f]{64}$/.test(digest)) {
    throw new Error(`Invalid digest '${digest}'`);
  }
  const eol = valuesYaml.includes("\r\n") ? "\r\n" : "\n";
  const lines = valuesYaml.split(/\r?\n/).map((line) => {
    if (/^image:\s*/.test(line)) return `image: ${image}@${digest}`;
    if (/^requireDigest:\s*/.test(line)) return "requireDigest: true";
    return line;
  });
  return lines.join(eol);
}

function readGitCommitsSinceAcademyTag(cwd) {
  const latest = spawnSync("git", ["describe", "--tags", "--abbrev=0", "--match", "academy-v*"], {
    cwd,
    encoding: "utf8",
  });
  const hasPreviousTag = latest.status === 0;
  const previousTag = hasPreviousTag ? latest.stdout.trim() : "";
  const range = hasPreviousTag ? `${previousTag}..HEAD` : "HEAD";
  const log = spawnSync("git", ["log", range, "--name-only", "--format=COMMIT%x1f%s%x1f%b%x1e"], {
    cwd,
    encoding: "utf8",
  });
  if (log.status !== 0) throw new Error(`git log failed: ${log.stderr}`);

  const commits = [];
  for (const chunk of log.stdout.split("COMMIT\x1f").slice(1)) {
    const [head, filesPart = ""] = chunk.split("\x1e");
    const [subject = "", body = ""] = head.split("\x1f");
    const files = filesPart
      .split(/\r?\n/)
      .map((f) => f.trim())
      .filter(Boolean);
    commits.push({ subject, body, files });
  }
  return {
    hasPreviousTag,
    currentVersion: hasPreviousTag ? previousTag.replace(/^academy-v/, "") : "1.0.0",
    commits,
  };
}

function cli(args) {
  const cmd = args[0];
  if (cmd === "plan") {
    const { hasPreviousTag, currentVersion, commits } = readGitCommitsSinceAcademyTag(process.cwd());
    const result = calculateAcademyRelease(commits, { currentVersion, hasPreviousTag });
    const lines = [
      `release=${result.release}`,
      `bump=${result.bump}`,
      `version=${result.version}`,
      `tag=${result.tag}`,
    ];
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${lines.join("\n")}\n`);
    console.log(lines.join("\n"));
    return;
  }
  if (cmd === "pin-chart") {
    const digest = args[args.indexOf("--digest") + 1];
    const image = args[args.indexOf("--image") + 1];
    const file = args.at(-1);
    writeFileSync(file, pinAcademyChart(readFileSync(file, "utf8"), image, digest));
    return;
  }
  throw new Error(`Unknown command '${cmd}'. Use plan or pin-chart.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    cli(process.argv.slice(2));
  } catch (err) {
    console.error(`::error::${err.message}`);
    process.exit(1);
  }
}
