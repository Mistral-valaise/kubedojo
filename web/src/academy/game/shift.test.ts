import { expect, it } from "vitest";
import { start, advance, act, finished, healthyRoutes, degradedEdges, podReplicas, shiftGrade } from "./shift";

it("penalizes guessing and records the recovery time", () => {
  const incident = advance(start(), 1, () => 0);
  const penalty = act(incident, 2);
  expect(act(penalty, 0)).toEqual(penalty);
  const recovered = act(advance(penalty, 3), 0);
  expect(recovered.history[0].seconds).toBe(3);
  expect(recovered.faults).toHaveLength(0);
  expect(recovered.points).toBeGreaterThan(0);
  expect(recovered.recovered?.node).toBe(incident.faults[0].node);
  expect(podReplicas(recovered, incident.faults[0].node).state).toBe("recovered");
});
it("ends a neglected shift and leaves the postmortem frozen", () => {
  let s = start();
  for (let i = 0; i < 180; i++) s = advance(s, 1, () => 0);
  expect(s.budget).toBe(0);
  expect(finished(s)).toBe(true);
  expect(act(s, 0)).toBe(s);
  expect(shiftGrade(s).grade).toBe("F");
});
it("can survive three minutes, pause and replay", () => {
  let s = start();
  for (let i = 0; i < 180; i++)
    s = act(
      advance(s, 1, () => 0),
      0,
    );
  expect(finished(s)).toBe(true);
  expect(s.budget).toBeGreaterThan(0);
  expect(["S", "A", "B", "C"]).toContain(shiftGrade(s).grade);
  expect(advance({ ...start(), paused: true }, 5).elapsed).toBe(0);
});
it("tracks cascading route impact and per-fault pod replica states", () => {
  const base = start();
  expect(healthyRoutes(base)).toBe(5);
  expect(degradedEdges(base).size).toBe(0);
  const withPostgresFault = {
    ...base,
    elapsed: 10,
    faults: [{ node: 6, fix: 3, log: "Zone A unreachable", at: 10 }],
    selected: 6,
  };
  // Postgres (6) serves 3 of the 5 routes (Catalog->Postgres, Checkout->Queue->Postgres, Checkout->Postgres).
  expect(healthyRoutes(withPostgresFault)).toBe(2);
  expect(degradedEdges(withPostgresFault).has(47)).toBe(true);
  expect(podReplicas(withPostgresFault, 6)).toEqual({ ready: 1, total: 2, state: "fault" });
  expect(podReplicas(withPostgresFault, 2)).toEqual({ ready: 3, total: 3, state: "ok" });
});
