import type { Seed, SimState } from "./model";

export function filesFor(id: string) {
  const root = "/opt/course/" + id + "/";
  return (s: SimState, name: string) => s.files[root + name];
}
const lookup = filesFor("command-lookup");
const sort = filesFor("sort-project-files");
const triage = filesFor("error-log-triage");
const trace = filesFor("trace-request-id");
const vim = filesFor("vim-replace-level");
const env =
  "export PATH=/opt/course/command-lookup/legacy/bin:$PATH\nalias rollout=deployctl\nstage() { deployctl staging; }";
const old = "/opt/course/command-lookup/legacy/bin/deployctl";
const latest = "/opt/course/command-lookup/tools/bin/deployctl";
const auth = "09:03 auth ERROR timeout";
const orders = "09:06 orders ERROR database";
const traceLines = [
  "10:15 gateway r42 ORD-7731 502",
  "10:15 orders r42 payment failed",
  "10:15 payments r42 bank timeout",
];
const perms = "/opt/course/ssh-key-permissions/deploy/.ssh";
const configs = "level=warn\n# warn is deprecated\nworker=warn\nwarn_limit=10\napi=warning";
const rows = (s?: string) => s?.trim().split("\n").sort().join("\n");
const labs: Omit<Seed, "track">[] = [
  {
    id: "command-lookup",
    title: "Which deployctl wins?",
    minutes: 5,
    task: "Load team-env.sh in this shell. Record the absolute path Bash uses for deployctl in winner.txt. List both executable paths in PATH order in candidates.txt. Leave the environment file intact.",
    files: { "team-env.sh": env, [old]: "v1", [latest]: "v2" },
    commands: ["source", "type", "which", "command"],
    hints: ["source loads a file into this shell.", "type -P finds the first executable. Add -a to see all matches."],
    solution: ["source team-env.sh", "type -P deployctl > winner.txt", "type -aP deployctl > candidates.txt"],
    criteria: [
      [
        "Team environment",
        "Load the original team-env.sh with source.",
        (s) => !!s.sourced && lookup(s, "team-env.sh") === env,
        (s) => (s.sourced ? "Loaded" : "Default PATH"),
      ],
      [
        "First match",
        "The first executable directory in PATH wins.",
        (s) => lookup(s, "winner.txt") === old,
        (s) => lookup(s, "winner.txt") ?? "Unknown",
      ],
      [
        "Search order",
        "A later executable can be present without being selected.",
        (s) => lookup(s, "candidates.txt") === old + "\n" + latest,
      ],
    ],
  },
  {
    id: "sort-project-files",
    title: "Restore the build layout",
    minutes: 4,
    task: "Move app.py to src/, test_app.py to tests/ and usage.md to docs/. Create those directories and leave README.md at the top. Preserve file contents and remove the originals from the top level.",
    files: { "app.py": "main()", "test_app.py": "test()", "usage.md": "Usage", "README.md": "Project" },
    commands: ["mkdir", "mv", "cp", "rm"],
    hints: ["ls shows the flat layout.", "mkdir accepts several names. mv accepts a directory as its destination."],
    solution: ["mkdir src tests docs", "mv app.py src/", "mv test_app.py tests/", "mv usage.md docs/"],
    criteria: [
      ["Source", "The build reads src/app.py.", (s) => sort(s, "src/app.py") === "main()" && sort(s, "app.py") == null],
      [
        "Tests",
        "Move the test out of the source tree.",
        (s) => sort(s, "tests/test_app.py") === "test()" && sort(s, "test_app.py") == null,
      ],
      [
        "Documentation",
        "Keep only the README at the top.",
        (s) =>
          sort(s, "docs/usage.md") === "Usage" && sort(s, "usage.md") == null && sort(s, "README.md") === "Project",
      ],
    ],
  },
  {
    id: "ssh-key-permissions",
    title: "Protect a release key",
    minutes: 4,
    task: "Inspect deploy/.ssh with ls -la. Give its owner full directory access, read/write access to id_ed25519 and config, and grant nobody else access. Use octal modes.",
    files: { "deploy/.ssh/id_ed25519": "simulated-key", "deploy/.ssh/config": "Host deploy" },
    modes: { [perms]: "777", [perms + "/id_ed25519"]: "666", [perms + "/config"]: "666" },
    commands: ["chmod"],
    hints: [
      "Directory traversal requires execute permission.",
      "For the owner, read is 4, write is 2 and execute is 1.",
    ],
    solution: ["chmod 700 deploy/.ssh", "chmod 600 deploy/.ssh/id_ed25519 deploy/.ssh/config"],
    criteria: [
      [
        "Directory",
        "Only the owner should be able to traverse .ssh.",
        (s) => s.modes[perms] === "700",
        (s) => s.modes[perms],
      ],
      [
        "Private key",
        "A private key needs no execute permission.",
        (s) => s.modes[perms + "/id_ed25519"] === "600" && s.files[perms + "/id_ed25519"] === "simulated-key",
        (s) => s.modes[perms + "/id_ed25519"],
      ],
      [
        "SSH config",
        "Keep the configuration private too.",
        (s) => s.modes[perms + "/config"] === "600" && s.files[perms + "/config"] === "Host deploy",
        (s) => s.modes[perms + "/config"],
      ],
    ],
  },
  {
    id: "error-log-triage",
    title: "Isolate the error window",
    minutes: 3,
    task: "Read app.log. Save only ERROR lines in errors.txt in original order. Put the final complete error line in latest.txt.",
    files: {
      "app.log": ["09:01 api INFO ready", auth, "09:05 cache WARN slow", orders, "09:07 api INFO healthy"].join("\n"),
    },
    commands: ["tail"],
    hints: ["grep keeps matching lines.", "tail -n 1 reads just the last line of a file or pipe."],
    solution: ["grep ERROR app.log > errors.txt", "tail -n 1 errors.txt > latest.txt"],
    criteria: [
      ["Filter", "Exclude WARN and INFO lines.", (s) => triage(s, "errors.txt") === auth + "\n" + orders],
      [
        "Last error",
        "Use the final error, even if a later log entry reports recovery.",
        (s) => triage(s, "latest.txt") === orders,
        (s) => triage(s, "latest.txt") ?? "No report",
      ],
    ],
  },
  {
    id: "access-log-report",
    title: "Rank failing routes",
    minutes: 5,
    task: "The compact access.log contains time, path and HTTP status separated by spaces. Rank paths with status 500 by descending count. Write COUNT PATH lines to errors.txt and the busiest failing path alone to top.txt.",
    files: { "access.log": "10:00 /pay 500\n10:01 /cart 200\n10:03 /pay 500\n10:04 /login 500\n10:05 /login 200" },
    commands: ["cut", "sort", "uniq"],
    hints: [
      "Filter the status before extracting field 2 with cut -d' ' -f2.",
      "sort puts identical paths together. uniq -c counts consecutive matches, then sort -nr ranks them.",
    ],
    solution: ["grep 500 access.log | cut -d' ' -f2 | sort | uniq -c | sort -nr > errors.txt", "echo /pay > top.txt"],
    criteria: [
      [
        "Failure counts",
        "Count only responses with status 500.",
        (s) => filesFor("access-log-report")(s, "errors.txt")?.trim().replace(/ +/g, " ") === "2 /pay\n1 /login",
      ],
      ["Top path", "Report the path without a count.", (s) => filesFor("access-log-report")(s, "top.txt") === "/pay"],
    ],
  },
  {
    id: "stuck-exporter",
    title: "Recover two exporters",
    minutes: 4,
    task: "Use ps to distinguish the nightly and hourly jobs. The nightly job ignores TERM. Stop it and remove nightly.lock. Send HUP to reload the hourly job at debug level without stopping it.",
    processes: [
      { pid: 231, name: "exporter", args: "nightly", active: true, enabled: false },
      { pid: 238, name: "exporter", args: "hourly", active: true, enabled: false },
    ],
    files: { "nightly.lock": "231" },
    commands: ["ps", "kill", "rm"],
    hints: [
      "ps shows each job and its PID.",
      "kill -KILL PID is a last resort for an unresponsive process. kill -HUP PID asks this exporter to reload.",
    ],
    solution: ["ps", "kill -KILL 231", "rm nightly.lock", "kill -HUP 238"],
    criteria: [
      ["Nightly", "TERM is ignored by this stuck job.", (s) => !s.processes[0].active],
      [
        "Lock",
        "A forced stop leaves a stale lock behind.",
        (s) => filesFor("stuck-exporter")(s, "nightly.lock") == null,
      ],
      [
        "Hourly",
        "HUP lets the healthy exporter reload in place.",
        (s) => s.processes[1].active && s.processes[1].args.includes("debug"),
        (s) => s.processes[1].args,
      ],
    ],
  },
  {
    id: "bind-address-fix",
    title: "Reach the metrics exporter",
    minutes: 4,
    task: "The exporter should listen on all IPv4 interfaces on port 23080 in this isolated lab. Inspect ss -ltn, update exporter.conf and restart the exporter service to load the new bind address.",
    files: { "exporter.conf": "bind=127.0.0.1:23080" },
    commands: ["ss", "systemctl"],
    processes: [{ pid: 88, name: "exporter", args: "127.0.0.1:23080", enabled: true, active: true }],
    hints: [
      "Loopback accepts only local clients.",
      "0.0.0.0 binds all IPv4 interfaces. Use systemctl restart exporter.",
    ],
    solution: ["ss -ltn", "echo bind=0.0.0.0:23080 > exporter.conf", "systemctl restart exporter"],
    criteria: [
      [
        "Configuration",
        "Change only the address. Preserve the port.",
        (s) => filesFor("bind-address-fix")(s, "exporter.conf") === "bind=0.0.0.0:23080",
      ],
      [
        "Listener",
        "The running process reads the file at startup.",
        (s) => s.processes[0].active && s.processes[0].args === "0.0.0.0:23080",
        (s) => s.processes[0].args,
      ],
    ],
  },
  {
    id: "fix-deploy-script",
    title: "Repair the release script",
    minutes: 5,
    task: "Inspect deploy.sh. A target path may contain spaces and a failed health check must stop the script before the success message. Quote both uses of $1 with double quotes and enable Bash errexit on line 2. Preserve all other lines.",
    files: { "deploy.sh": "#!/bin/bash\nset -u\nmkdir -p $1\nhealthcheck $1\necho deployed" },
    hints: [
      "Vim accepts :2s/old/new/ to change one line.",
      "set -eu enables both errexit and nounset. :%s applies to the whole file.",
    ],
    solution: ["vim deploy.sh", ":2s/-u/-eu/", ':%s/$1/"$1"/g', ":wq"],
    criteria: [
      [
        "Shell options",
        "Keep -u and add -e to stop on a failed health check.",
        (s) => /^#!\/bin\/bash\nset -(eu|ue)\n/.test(filesFor("fix-deploy-script")(s, "deploy.sh")),
      ],
      [
        "Arguments",
        "Double quotes preserve spaces in each argument.",
        (s) =>
          filesFor("fix-deploy-script")(s, "deploy.sh")?.split("\n").slice(2).join("\n") ===
          'mkdir -p "$1"\nhealthcheck "$1"\necho deployed',
      ],
    ],
  },
  {
    id: "trace-request-id",
    title: "Follow a failed order",
    minutes: 5,
    task: "Order ORD-7731 failed before a successful retry. Find the failed gateway request ID in gateway.log and write it to request-id.txt. Save the matching lines from gateway.log, orders.log and payments.log in trace.txt in any order.",
    files: {
      "gateway.log": traceLines[0] + "\n10:16 gateway r43 ORD-7731 200",
      "orders.log": traceLines[1] + "\n10:16 orders r43 paid",
      "payments.log": "10:14 payments r41 ok\n" + traceLines[2],
    },
    hints: ["Look for the HTTP 502 response.", "Filter each log by request ID. >> appends to a file."],
    solution: [
      "grep ORD-7731 gateway.log",
      "echo r42 > request-id.txt",
      "grep r42 gateway.log > trace.txt",
      "grep r42 orders.log >> trace.txt",
      "grep r42 payments.log >> trace.txt",
    ],
    criteria: [
      ["Request ID", "The retry belongs to a different request.", (s) => trace(s, "request-id.txt") === "r42"],
      [
        "Trace",
        "Correlate the failure across all three services.",
        (s) => rows(trace(s, "trace.txt")) === rows(traceLines.join("\n")),
      ],
    ],
  },
  {
    id: "vim-replace-level",
    title: "Update the logging level",
    minutes: 4,
    task: "Edit logging.conf. Replace the exact value warn with warning on every setting. Keep comments, keys and existing warning values intact.",
    files: { "logging.conf": configs },
    hints: [
      "Start vim logging.conf and inspect the numbered lines.",
      "In :%s/old/new/, $ anchors the search to the line end. Save using :wq.",
    ],
    solution: ["vim logging.conf", ":%s/=warn$/=warning/", ":wq"],
    criteria: [
      [
        "Settings",
        "Change both exact values and write the buffer.",
        (s) => [0, 2].every((i) => vim(s, "logging.conf")?.split("\n")[i] === configs.split("\n")[i] + "ing"),
      ],
      [
        "Other lines",
        "Avoid changing the comment, the key and the existing valid level.",
        (s) =>
          [1, 3, 4].every((i) => vim(s, "logging.conf")?.split("\n")[i] === configs.split("\n")[i]) &&
          vim(s, "logging.conf")?.split("\n").length === 5,
      ],
    ],
  },
];
export const linux: Seed[] = labs.map((l) => ({ ...l, track: "linux" }));
