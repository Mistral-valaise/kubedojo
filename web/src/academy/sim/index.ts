import { initial, type Lab, type Seed } from "./model";
import { run } from "./shell";
import { linux } from "./linux";
import { cka } from "./cka";
import { ckad } from "./ckad";
import { cks } from "./cks";
export type { Lab, SimState } from "./model";

function createLab(seed: Seed): Lab {
  const { id, track, title, minutes, hints, solution } = seed;
  const commands = [
    "help",
    "pwd",
    "cd",
    "ls",
    "cat",
    "echo",
    "grep",
    "vim",
    ...(seed.ns ? ["kubectl", "k"] : []),
    ...(seed.commands ?? []),
  ];
  const task = [
    seed.task,
    seed.ns ? "Current namespace: " + seed.ns + "." : "",
    "Working directory: /opt/course/" + id + ". Type help for supported commands.",
  ]
    .filter(Boolean)
    .join(" ");
  return {
    id,
    track,
    title,
    task,
    minutes,
    hints,
    solution,
    commands,
    initial: () => initial(seed),
    run: (s, line) => run(s, line, seed, commands),
    checks: (s) =>
      seed.criteria.map(([label, explain, test]) => ({
        label,
        explain: typeof explain === "function" ? explain(s) : explain,
        passed: test(s),
      })),
    diagram: (s) =>
      seed.criteria.map(([label, explain, test, detail]) => {
        const ok = test(s);
        const note = typeof explain === "function" ? explain(s) : explain;
        return { label, ok, detail: (detail?.(s) ?? (ok ? "Verified · " : "Pending · ") + note).slice(0, 256) };
      }),
  };
}

export const labs: Lab[] = [...linux, ...cka, ...ckad, ...cks].map(createLab);
