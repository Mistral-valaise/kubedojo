export type Resource = Record<string, unknown>;
export type SimState = {
  cwd: string;
  files: Record<string, string>;
  dirs: string[];
  modes: Record<string, string>;
  processes: { pid: number; name: string; args: string; enabled: boolean; active: boolean }[];
  namespace: string;
  resources: Record<string, Resource>;
  vim?: { path: string; lines: string[]; insert?: number; resource?: boolean };
  sourced?: boolean;
};

export type SimEvent = {
  type: "Normal" | "Warning";
  reason: string;
  object: string;
  message: string;
  from?: string;
};

export type Check = { label: string; passed: boolean; explain: string };
export type Lab = {
  id: string;
  track: string;
  title: string;
  task: string;
  minutes: number;
  hints: string[];
  solution: string[];
  commands: string[];
  initial: () => SimState;
  run: (state: SimState, line: string) => { state: SimState; output: string };
  checks: (state: SimState) => Check[];
  diagram: (state: SimState) => { label: string; detail: string; ok: boolean }[];
};

export type Seed = Pick<Lab, "id" | "track" | "title" | "task" | "minutes" | "hints" | "solution"> & {
  commands?: string[];
  files?: SimState["files"];
  modes?: SimState["modes"];
  processes?: SimState["processes"];
  ns?: string;
  resources?: SimState["resources"];
  criteria: [
    label: string,
    explain: string | ((s: SimState) => string),
    test: (s: SimState) => boolean,
    detail?: (s: SimState) => string,
  ][];
  status?: (s: SimState) => string;
  events?: (s: SimState) => SimEvent[];
};

export function fail(message: string): never {
  throw new Error(message);
}

export function pathAt(cwd: string, name: string) {
  const segments: string[] = [];
  for (const part of (name.startsWith("/") ? name : cwd + "/" + name).split("/")) {
    if (part === "..") segments.pop();
    else if (part && part !== ".") segments.push(part);
  }
  return "/" + segments.join("/");
}

export function initial(seed: Seed): SimState {
  const cwd = "/opt/course/" + seed.id;
  const dirs = new Set(["/"]);
  const absolute = (name: string) => {
    const path = pathAt(cwd, name);
    let parent = path;
    while ((parent = parent.slice(0, parent.lastIndexOf("/")))) dirs.add(parent);
    return path;
  };
  absolute(".");
  dirs.add(cwd);
  const files = Object.fromEntries(Object.entries(seed.files ?? {}).map(([n, v]) => [absolute(n), v]));
  const modes = Object.fromEntries(Object.entries(seed.modes ?? {}).map(([n, v]) => [absolute(n), v]));
  return structuredClone({
    cwd,
    files,
    modes,
    dirs: [...dirs],
    processes: seed.processes ?? [],
    namespace: seed.ns ?? "default",
    resources: seed.resources ?? {},
  });
}
