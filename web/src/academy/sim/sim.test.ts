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
