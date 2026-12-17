export const services = ["Ingress", "Frontend", "Auth", "Catalog", "Checkout", "Redis", "Postgres", "Queue"];
export const routes = [
  [0, 1, 2, 5],
  [0, 1, 3, 6],
  [0, 1, 3, 5],
  [0, 1, 4, 7, 6],
  [0, 1, 4, 6],
];
export const actions = ["Restart pods", "Scale out", "Roll back", "Fail over"];
export const reasons = [
  "Replace the stuck instance to restore service. Investigate the deadlock afterwards.",
  "Spread excess traffic across additional replicas. Check the autoscaling limits.",
  "Restore the last healthy revision and test the change before redeploying.",
  "Route traffic to the healthy standby. Verify the failed zone before returning traffic.",
];
const logs = [
  [
    "Worker threads deadlocked · health probe timed out",
    "One pod is stuck after a transient mount error · volume healthy again",
  ],
  ["Traffic up 4× · CPU saturated · spare nodes available", "Queue depth climbing · all workers busy · HPA at maximum"],
  [
    "5xx spike immediately after release v2.9 · v2.8 healthy",
    "New configuration rejected · previous revision passed readiness",
  ],
  ["Zone A unreachable · standby in zone B ready", "Primary disk offline · standby caught up and healthy"],
];
export type Fault = { node: number; fix: number; log: string; at: number };
export function start() {
  return {
    elapsed: 0,
    next: 1,
    budget: 100,
    points: 0,
    streak: 0,
    good: 0,
    locked: 0,
    selected: -1,
    faults: [] as Fault[],
    history: [] as (Fault & { seconds: number })[],
    recovered: null as { node: number; at: number } | null,
    message: "Watching incoming requests…",
    paused: false,
  };
}
export type Shift = ReturnType<typeof start>;
export const finished = (s: Shift) => s.elapsed >= 180 || s.budget <= 0;

export function healthyRoutes(s: Shift): number {
  return routes.filter((path) => !s.faults.some((f) => path.includes(f.node))).length;
}

export function degradedEdges(s: Shift): Set<number> {
  const affected = new Set<number>();
  for (const path of routes) {
    if (!s.faults.some((f) => path.includes(f.node))) continue;
    for (let i = 0; i < path.length - 1; i++) {
      affected.add(path[i] * 10 + path[i + 1]);
    }
  }
  return affected;
}

export function podReplicas(
  s: Shift,
  node: number,
): { ready: number; total: number; state: "ok" | "fault" | "saturated" | "recovered" } {
  const fault = s.faults.find((f) => f.node === node);
  if (fault) {
    if (fault.fix === 0) return { ready: 1, total: 3, state: "fault" };
    if (fault.fix === 1) return { ready: 3, total: 3, state: "saturated" };
    if (fault.fix === 2) return { ready: 0, total: 3, state: "fault" };
    return { ready: 1, total: 2, state: "fault" };
  }
  if (s.recovered && s.recovered.node === node && s.elapsed - s.recovered.at <= 1.8) {
    return { ready: 3, total: 3, state: "recovered" };
  }
  return { ready: 3, total: 3, state: "ok" };
}

export function shiftGrade(s: Shift): { grade: "S" | "A" | "B" | "C" | "F"; label: string } {
  if (s.budget <= 0) return { grade: "F", label: "Error budget exhausted" };
  const avail = s.elapsed > 0 ? (100 * s.good) / s.elapsed : 100;
  if (avail >= 92 && s.budget >= 75 && s.faults.length === 0) return { grade: "S", label: "Principal SRE" };
  if (avail >= 82 && s.budget >= 50) return { grade: "A", label: "Calm under fire" };
  if (avail >= 68 && s.budget >= 25) return { grade: "B", label: "Steady responder" };
  return { grade: "C", label: "Scraped through" };
}

export function advance(s: Shift, dt: number, random = Math.random): Shift {
  if (s.paused || finished(s)) return s;
  const burn = s.faults.reduce((n, f) => n + 0.9 + Math.min(20, s.elapsed - f.at) * 0.05, 0);
  dt = Math.min(dt, 180 - s.elapsed, burn ? s.budget / burn : Infinity);
  const elapsed = s.elapsed + dt;
  const healthy = healthyRoutes(s);
  const next: Shift = {
    ...s,
    elapsed,
    good: s.good + (dt * healthy) / routes.length,
    budget: Math.max(0, s.budget - burn * dt),
    recovered: s.recovered && elapsed - s.recovered.at <= 1.8 ? s.recovered : null,
  };
  if (elapsed < s.next || finished(next)) return next;
  const pick = <T>(a: T[]) => a[Math.floor(random() * a.length)];
  const free = services.map((_, i) => i).filter((i) => i && !s.faults.some((f) => f.node === i));
  if (free.length) {
    const node = pick(free);
    const fix = pick(node === 5 || node === 6 ? [2, 3] : [0, 1, 2, 3]);
    next.faults = [...s.faults, { node, fix, log: pick(logs[fix]), at: elapsed }];
    if (!s.faults.length) {
      next.selected = node;
      next.message = "";
    }
  }
  next.next = elapsed + 10 - elapsed / 30;
  return next;
}

export function act(s: Shift, action: number): Shift {
  const fault = s.faults.find((f) => f.node === s.selected);
  if (!fault || finished(s) || s.paused || s.locked > s.elapsed) return s;
  if (action !== fault.fix)
    return {
      ...s,
      streak: 0,
      locked: s.elapsed + 2.5,
      message: actions[action] + " had no effect. Check the log again.",
    };
  const faults = s.faults.filter((f) => f !== fault),
    seconds = s.elapsed - fault.at;
  const reward = Math.max(25, 100 - Math.round(seconds * 4)) + Math.min(s.streak, 5) * 10;
  return {
    ...s,
    faults,
    selected: faults[0]?.node ?? -1,
    streak: s.streak + 1,
    points: s.points + reward,
    recovered: { node: fault.node, at: s.elapsed },
    history: [...s.history, { ...fault, seconds }],
    message: services[fault.node] + " recovered · +" + reward + " points",
  };
}
