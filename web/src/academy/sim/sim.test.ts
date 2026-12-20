import { describe, expect, it } from "vitest";
import { labs } from "./index";

describe("Academy simulation", () => {
  it("ships 36 distinct labs across four practical tracks", () => {
    expect(new Set(labs.map((l) => l.id)).size).toBe(36);
    expect(["linux", "cka", "ckad", "cks"].map((t) => labs.filter((l) => l.track === t).length)).toEqual([
      10, 10, 8, 8,
    ]);
  });
  for (const lab of labs) {
    it(lab.id + " starts unsolved and accepts its walkthrough after JSON round trips", () => {
      const start = lab.initial();
      expect(lab.checks(start).some((c) => !c.passed)).toBe(true);
      let state = start;
      for (const command of lab.solution) {
        const result = lab.run(state, command);
        expect(result.output, command).not.toContain("Error:");
        state = JSON.parse(JSON.stringify(result.state));
      }
      expect(lab.checks(state).filter((c) => !c.passed)).toEqual([]);
      expect(lab.diagram(state).every((n) => n.ok)).toBe(true);
      expect(start).toEqual(lab.initial());
      expect(state.vim).toBeUndefined();
    });
  }
  it("accepts alternate repairs in either order and regresses when configuration changes", () => {
    const lab = labs.find((l) => l.id === "pending-pod-unschedulable")!;
    let s = lab.run(lab.initial(), "k -n team-finch set resources deployment indexer --requests=cpu=100m").state;
    expect(lab.run(s, "k get pods").output).toContain("Pending");
    s = lab.run(s, `k patch node worker2 -p '{"metadata":{"labels":{"disk":"ssd"}}}'`).state;
    expect(lab.run(s, "k get pods").output).toContain("Running");
    expect(lab.checks(s).every((c) => c.passed)).toBe(true);
    s = lab.run(s, "k label node/worker2 disk=hdd --overwrite").state;
    expect(lab.checks(s).every((c) => c.passed)).toBe(false);
  });

  it("emits realistic scheduling events across initial diagnosis, stepwise fixes, policy budget, selector guard and remediation (AC-LAB-01..04, AC-LAB-07)", () => {
    const lab = labs.find((l) => l.id === "pending-pod-unschedulable")!;
    const start = lab.initial();

    // AC-LAB-07: Initial task gives only symptom, SSD requirement and 100m budget (not repair commands).
    expect(lab.task).toContain("Pending");
    expect(lab.task).toContain("worker2");
    expect(lab.task).toContain("100m");
    expect(lab.task).not.toContain("kubectl label");
    expect(lab.task).not.toContain("kubectl set resources");
    const allHints = lab.hints.join("\n");
    expect(allHints).toContain("kubectl describe pod indexer-0");
    expect(allHints).toContain("kubectl get events");
    expect(allHints.toLowerCase()).toContain("restart");
    expect(allHints).toContain("64");
    expect(allHints).toContain("kubectl label node worker2 disk=ssd");
    expect(allHints).toContain("kubectl set resources deploy/indexer --requests=cpu=100m");

    // AC-LAB-01: Initial diagnosis reports selector mismatch in get pods, describe pod, and get events.
    expect(lab.run(start, "kubectl get pods").output).toContain("Pending: no matching node");
    const descInitial = lab.run(start, "kubectl describe pod indexer-0").output;
    expect(descInitial).toContain("Events:");
    expect(descInitial).toContain("Warning");
    expect(descInitial).toContain("FailedScheduling");
    expect(descInitial).toContain("0/1 nodes are available: 1 node(s) didn't match Pod's node affinity/selector");
    const eventsInitial = lab.run(start, "kubectl get events").output;
    expect(eventsInitial).toMatch(/TYPE\s+REASON\s+OBJECT\s+MESSAGE/);
    expect(eventsInitial).toContain("Warning");
    expect(eventsInitial).toContain("FailedScheduling");
    expect(eventsInitial).toContain("pod/indexer-0");
    expect(eventsInitial).toContain("0/1 nodes are available: 1 node(s) didn't match Pod's node affinity/selector");
    expect(lab.run(start, "kubectl get event").output).toEqual(eventsInitial);

    // AC-LAB-02: Labeling worker2 satisfies Node label and transitions event to Insufficient cpu.
    const labeled = lab.run(start, "kubectl label node worker2 disk=ssd").state;
    expect(lab.checks(labeled)[0].passed).toBe(true);
    expect(lab.checks(labeled)[1].passed).toBe(false);
    expect(lab.checks(labeled)[2].passed).toBe(false);
    expect(lab.run(labeled, "kubectl get pods").output).toContain("Pending: check CPU request");
    const descCpu = lab.run(labeled, "kubectl describe pod indexer-0").output;
    expect(descCpu).toContain("Events:");
    expect(descCpu).toContain("Warning");
    expect(descCpu).toContain("FailedScheduling");
    expect(descCpu).toContain("0/1 nodes are available: 1 Insufficient cpu");
    expect(lab.run(labeled, "kubectl get events").output).toContain("0/1 nodes are available: 1 Insufficient cpu");

    // Fractional core request above 2 allocatable cores still reports Insufficient cpu.
    const overTwo = lab.run(labeled, "kubectl set resources deploy/indexer --requests=cpu=2.5").state;
    expect(lab.run(overTwo, "kubectl get events").output).toContain("0/1 nodes are available: 1 Insufficient cpu");
    expect(lab.checks(overTwo)[1].passed).toBe(false);

    // AC-LAB-07: Feasible but off-target CPU request (500m <= 2 cores) emits Normal Scheduled (never Insufficient cpu)
    // while failing the 100m budget policy check with an explicit policy explanation.
    const feasibleOffTarget = lab.run(labeled, "kubectl set resources deploy/indexer --requests=cpu=500m").state;
    const eventsFeasible = lab.run(feasibleOffTarget, "kubectl get events").output;
    expect(eventsFeasible).toContain("Normal");
    expect(eventsFeasible).toContain("Scheduled");
    expect(eventsFeasible).toContain("Successfully assigned team-finch/indexer-0 to worker2");
    expect(eventsFeasible).not.toContain("Insufficient cpu");
    expect(lab.run(feasibleOffTarget, "kubectl describe pod indexer-0").output).not.toContain("Insufficient cpu");
    const feasibleCpuCheck = lab.checks(feasibleOffTarget)[1];
    expect(feasibleCpuCheck.passed).toBe(false);
    expect(feasibleCpuCheck.explain).toContain("100m");
    expect(feasibleCpuCheck.explain).toContain("worker2");

    // AC-LAB-04: Full remediation with 100m CPU transitions to Running on worker2, Normal Scheduled, all 3 checks pass.
    const solved = lab.run(labeled, "kubectl set resources deploy/indexer --requests=cpu=100m").state;
    expect(lab.run(solved, "kubectl get pods").output).toContain("Running on worker2");
    const eventsSolved = lab.run(solved, "kubectl get events").output;
    expect(eventsSolved).toContain("Normal");
    expect(eventsSolved).toContain("Scheduled");
    expect(eventsSolved).toContain("Successfully assigned team-finch/indexer-0 to worker2");
    expect(lab.run(solved, "kubectl describe pod indexer-0").output).toContain(
      "Successfully assigned team-finch/indexer-0 to worker2",
    );
    expect(lab.checks(solved).map((c) => [c.label, c.passed])).toEqual([
      ["Node label", true],
      ["CPU request", true],
      ["Placement", true],
    ]);

    // AC-LAB-03: Altering or removing nodeSelector.disk surfaces nodeSelector changed and prevents completion even at 100m.
    const removedSelector = lab.run(
      solved,
      `kubectl patch deploy/indexer --type=merge -p '{"spec":{"template":{"spec":{"nodeSelector":{"disk":null}}}}}'`,
    ).state;
    expect(lab.checks(removedSelector)[1].passed).toBe(true);
    expect(lab.checks(removedSelector)[2].passed).toBe(false);
    expect(lab.diagram(removedSelector)[2].detail).toContain("nodeSelector changed");

    const alteredSelector = lab.run(
      solved,
      `kubectl patch deploy/indexer --type=merge -p '{"spec":{"template":{"spec":{"nodeSelector":{"disk":"hdd"}}}}}'`,
    ).state;
    expect(lab.checks(alteredSelector)[2].passed).toBe(false);
    expect(lab.diagram(alteredSelector)[2].detail).toContain("nodeSelector changed");
  });
  it("rejects unrecognized instructions and wrong namespaces without committing partial state", () => {
    const lab = labs.find((l) => l.id === "pending-pod-unschedulable")!;
    const start = lab.initial();
    for (const command of [
      "k -n elsewhere label node worker2 disk=ssd",
      "k label node worker2 disk=ssd | unknown",
      "eval something",
      "k patch node worker2 -p '{\"__proto__\":{}}'",
      "cat /etc/passwd",
      "k patch node worker2 -p 'malformed'",
    ]) {
      expect(lab.run(start, command)).toEqual({ state: start, output: expect.stringMatching(/^Error:/) });
    }
  });
  it("allows abandoning an edit without changing the saved file", () => {
    const lab = labs.find((l) => l.id === "vim-replace-level")!;
    let s = lab.initial();
    for (const command of ["vi logging.conf", ":1d", ":q!"]) s = lab.run(s, command).state;
    expect(s).toEqual(lab.initial());
  });
});

it("commits edits only after a valid Vim write and retains the buffer on invalid JSON", () => {
  const lab = labs.find((l) => l.id === "pending-pod-unschedulable")!;
  let s = lab.run(lab.initial(), "k edit deployment/indexer -o json").state;
  s = lab.run(s, ":%s/64/100m/").state;
  expect(lab.checks(s)[1].passed).toBe(false);
  s = lab.run(s, ":wq").state;
  expect(lab.checks(s)[1].passed).toBe(true);
  s = lab.run(s, "k edit deploy indexer").state;
  s = lab.run(s, ":1d").state;
  const failed = lab.run(s, ":wq");
  expect(failed.output).toMatch(/^Error:/);
  expect(failed.state.vim).toBeDefined();
  expect(lab.checks(failed.state)[1].passed).toBe(true);
});
