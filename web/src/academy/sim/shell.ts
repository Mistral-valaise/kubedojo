import { fail, pathAt, type Seed, type SimState } from "./model";
import { kube, saveResource } from "./kube";
import { edit, vimHelp } from "./vim";

export const goodHash =
  "0ade28d82b852761540209bde58b2884ba017d4aac839e8a1cd60801aa9535124539fc34f5554e70c7dab7cb8c02ea09d2c29e7536d52b6e55863b546f6704d0";
const badHash =
  "620f3a3f1c16593a2061978a941837a8b2f5364bd63beffd30c4d26920b01982f393052db75ece0d1fcdd36fb10b1627a2c310b4c5c30d0dcec854137006f847";

// Only split the small teaching grammar. No command execution or expression evaluation.
function parse(line: string) {
  const stages: string[][] = [[]];
  let word = "",
    quote = "",
    target = "",
    op = "";
  const push = () => {
    if (!word) return;
    if (op) {
      if (target) fail("Specify a single output file.");
      target = word;
    } else stages.at(-1)!.push(word);
    word = "";
  };
  for (const c of line) {
    if (quote) {
      if (c === quote) quote = "";
      else word += c;
    } else if (c === "'" || c === '"') quote = c;
    else if (/\s/.test(c)) push();
    else if (c === "|") {
      push();
      stages.push([]);
    } else if (c === ">") {
      push();
      op += c;
    } else if (";&<`".includes(c)) fail("Use one pipeline at a time.");
    else word += c;
  }
  push();
  if (quote || (op && !target) || op.length > 2 || stages.some((a) => !a.length))
    fail("Check quotes, pipes and redirection.");
  return { stages, target, op };
}

function execute(s: SimState, args: string[], input: string | undefined, seed: Seed, commands: string[]): string {
  if (args[0] === "sudo") args.shift();
  const [cmd, ...a] = args;
  const path = (n: string) => pathAt(s.cwd, n || ".");
  const exists = (n: string) => Object.hasOwn(s.files, path(n));
  const read = (n: string) => s.files[path(n)] ?? fail(n + ": no such file");
  const source = (files: string[]) =>
    files.length ? files.map(read).join("\n") : (input ?? fail("Specify a file or pipe input."));
  const pos = a.filter((n) => !n.startsWith("-"));
  switch (cmd) {
    case "help":
      return [
        commands.join(" · "),
        "cd DIR, ls -la, cat FILE, grep [-i] TEXT FILE, echo TEXT > FILE, >> to append. Use | to pipe lines.",
        vimHelp,
        seed.ns
          ? "kubectl (k): get / describe TYPE [NAME] [-o json|wide], edit TYPE NAME -o json, patch TYPE NAME --type merge -p 'JSON', set image / resources / selector / env, scale, label, logs. Use the current namespace or -n NAME."
          : "",
        "Simulation only. Commands outside the exercise are limited. Reset restores the scenario.",
      ]
        .filter(Boolean)
        .join("\n");
    case "k":
    case "kubectl":
      if (!seed.ns) fail("No cluster in this exercise.");
      return kube(s, a, seed);
    case "pwd":
      return s.cwd;
    case "cd":
      if (!s.dirs.includes(path(a[0]))) fail("Directory not found.");
      s.cwd = path(a[0]);
      return "";
    case "ls": {
      const dir = path(pos[0]);
      const flags = a.filter((n) => n.startsWith("-")).join("");
      const prefix = dir === "/" ? "/" : dir + "/";
      const children = [...s.dirs, ...Object.keys(s.files)].filter(
        (n) =>
          n.startsWith(prefix) &&
          n.length > prefix.length &&
          !n.slice(prefix.length).includes("/") &&
          (flags.includes("a") || !n.slice(prefix.length).startsWith(".")),
      );
      if (!s.dirs.includes(dir) && !exists(dir)) fail("Path not found.");
      return (flags.includes("d") || exists(dir) ? [dir] : children.sort())
        .map(
          (n) =>
            (flags.includes("l") ? (s.modes[n] ?? (s.dirs.includes(n) ? "755" : "644")) + "  " : "") +
            n.split("/").pop() +
            (s.dirs.includes(n) ? "/" : ""),
        )
        .join("\n");
    }
    case "cat":
      return source(pos);
    case "echo":
      return a.filter((v, i) => i || v !== "-n").join(" ");
    case "grep": {
      if (!pos[0]) fail("grep TEXT FILE");
      const insensitive = a.includes("-i");
      return source(pos.slice(1))
        .split("\n")
        .filter((l) => (insensitive ? l.toLowerCase().includes(pos[0].toLowerCase()) : l.includes(pos[0])))
        .join("\n");
    }
    case "cut": {
      const field = Number(a.join(" ").match(/-f\s*(\d+)/)?.[1]);
      const delim = a.find((v) => v.startsWith("-d"))?.slice(2) || (a.includes("-d") ? a[a.indexOf("-d") + 1] : "\t");
      if (!field) fail("cut -d' ' -fN");
      const files = a.filter((v, i) => !v.startsWith("-") && !["-d", "-f"].includes(a[i - 1]));
      return source(files)
        .split("\n")
        .map((l) => l.split(delim)[field - 1] ?? "")
        .join("\n");
    }
    case "sort": {
      const lines = source(pos).split("\n");
      const options = a.filter((v) => v.startsWith("-")).join("");
      if (options.includes("n")) lines.sort((x, y) => parseFloat(x) - parseFloat(y));
      else lines.sort();
      return (options.includes("r") ? lines.reverse() : lines).join("\n");
    }
    case "uniq": {
      const lines: { line: string; count: number }[] = [];
      for (const line of source(pos).split("\n")) {
        if (lines.at(-1)?.line === line) lines.at(-1)!.count++;
        else lines.push({ line, count: 1 });
      }
      return lines.map((l) => (a.includes("-c") ? l.count + " " : "") + l.line).join("\n");
    }
    case "tail":
      return source(pos.filter((n) => !/^\d+$/.test(n)))
        .split("\n")
        .slice(-Number(a.join(" ").match(/\d+/)?.[0] ?? 10))
        .join("\n");
    case "vi":
    case "vim": {
      if (!a[0] || !s.dirs.includes(path(a[0] + "/..")) || s.dirs.includes(path(a[0])))
        fail("Provide a file in an existing directory.");
      s.vim = { path: path(a[0]), lines: exists(a[0]) ? read(a[0]).split("\n") : [] };
      return edit(s, ":p");
    }
    case "mkdir":
      for (const n of pos) {
        if (exists(n)) fail(n + " exists");
        const parts = path(n).split("/");
        while (parts.length > 1) {
          const dir = parts.join("/");
          if (!s.dirs.includes(dir)) s.dirs.push(dir);
          parts.pop();
        }
      }
      return "";
    case "mv":
    case "cp": {
      const to = path(a[1]);
      const dest = s.dirs.includes(to) ? pathAt(to, path(a[0]).split("/").pop()!) : to;
      if (!a[1] || !s.dirs.includes(pathAt(dest, "..")) || dest === path(a[0])) fail(cmd + " SOURCE DESTINATION");
      s.files[dest] = read(a[0]);
      if (cmd === "mv") delete s.files[path(a[0])];
      return "";
    }
    case "rm":
      for (const n of pos) {
        read(n);
        delete s.files[path(n)];
      }
      return "";
    case "chmod":
      if (!/^0?[0-7]{3}$/.test(a[0]) || !a[1]) fail("chmod MODE PATH (octal)");
      for (const n of a.slice(1)) {
        if (!exists(n) && !s.dirs.includes(path(n))) fail(n + " not found");
        s.modes[path(n)] = a[0].slice(-3);
      }
      return "";
    case ".":
    case "source":
      if (seed.id !== "command-lookup" || read(a[0]) !== seed.files?.["team-env.sh"])
        fail("Only the supplied team-env.sh can be loaded.");
      s.sourced = true;
      return "";
    case "command":
    case "which":
    case "type": {
      const n = pos[0];
      const choices = s.sourced ? ["legacy", "tools"] : ["tools"];
      const paths = choices.map((d) => "/opt/course/command-lookup/" + d + "/bin/deployctl").filter(exists);
      const kind =
        n === "kill"
          ? "builtin"
          : s.sourced && n === "rollout"
            ? "alias"
            : s.sourced && n === "stage"
              ? "function"
              : n === "deployctl" && paths.length
                ? "file"
                : "";
      if (!kind) fail(n + ": not found");
      if (a.includes("-t")) return kind;
      if (kind !== "file") return n + " is a " + kind;
      return (a.join("").includes("-a") ? paths : paths.slice(0, 1))
        .map((p) => (cmd !== "type" || a.join("").includes("P") ? p : n + " is " + p))
        .join("\n");
    }
    case "ps":
      return (
        "PID   COMMAND\n" +
        s.processes
          .filter((p) => p.active)
          .map((p) => p.pid + "   " + p.name + " " + p.args)
          .join("\n")
      );
    case "kill": {
      const p = s.processes.find((p) => p.pid === Number(pos[0]) && p.active) ?? fail("No such process.");
      if (["-HUP", "-1", "-SIGHUP"].includes(a[0])) {
        if (p.args === "hourly") p.args = "hourly level=debug";
      } else if (p.args !== "nightly" || ["-9", "-KILL", "-SIGKILL"].includes(a[0])) p.active = false;
      return "";
    }
    case "ss":
      return s.processes
        .filter((p) => p.active && p.args.includes(":"))
        .map((p) => "LISTEN  " + p.args + "  " + p.name + " pid=" + p.pid)
        .join("\n");
    case "systemctl": {
      const p = s.processes.find((p) => p.name === pos[1]?.replace(/\.service$/, "")) ?? fail("Unknown service.");
      if (pos[0] === "disable") p.enabled = false;
      else if (pos[0] === "restart" && p.name === "exporter") {
        p.args = read("/opt/course/bind-address-fix/exporter.conf").replace(/^bind=/, "");
        p.active = true;
      } else if (!["stop", "status"].includes(pos[0])) fail("Use status, disable or stop.");
      if (pos[0] === "stop" || (pos[0] === "disable" && a.includes("--now"))) p.active = false;
      return (
        p.name +
        " " +
        (p.active ? "active" : "inactive") +
        " " +
        (p.enabled ? "enabled" : "disabled") +
        " " +
        p.args +
        (p.name === "telemetry-relay" ? "\nExecStart=/usr/local/sbin/telemetry-relay" : "")
      );
    }
    case "sha512sum":
      return pos
        .map((n) => {
          const data = read(n);
          if (data !== "trusted" && data !== "untrusted") fail("Only fixture binaries support checksums.");
          return (data === "trusted" ? goodHash : badHash) + "  " + n;
        })
        .join("\n");
    default:
      return fail("Unsupported command. Type help to see the simulator subset.");
  }
}

export function run(state: SimState, line: string, seed: Seed, commands: string[]) {
  try {
    if (line.length > 2048) fail("Command too long.");
    const s = structuredClone(state);
    let output: string | undefined;
    if (s.vim) {
      const buffer = s.vim;
      output = edit(s, line);
      if (buffer.resource && [":w", ":wq", ":x"].includes(line.trim())) {
        saveResource(s, buffer.path, buffer.lines.join("\n"));
      }
    } else {
      const { stages, target, op } = parse(line);
      for (const args of stages) {
        output = execute(s, args, output, seed, commands);
        if (output.length > 32768) fail("Output too large.");
      }
      if (target) {
        const dest = pathAt(s.cwd, target);
        if (s.dirs.includes(dest) || !s.dirs.includes(pathAt(dest, "..")))
          fail("Choose a file in an existing directory.");
        const prev = s.files[dest];
        s.files[dest] = (op === ">>" && prev ? prev + "\n" : "") + (output ?? "");
        output = "";
      }
    }
    if (JSON.stringify(s).length > 65536) fail("Simulation storage full. Reset to start again.");
    return { state: s, output: output ?? "" };
  } catch (e) {
    return { state, output: "Error: " + (e instanceof Error ? e.message : "Invalid command") };
  }
}
