import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as bus from "../terminalBus";
import { Markdown } from "./Markdown";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Markdown shell blocks", () => {
  it("offers one-click Run for trusted markdown and sends a trailing newline", () => {
    const typed: string[] = [];
    const unregister = bus.registerTerminal((text) => typed.push(text));
    const runSpy = vi.spyOn(bus, "runInTerminal");
    const pasteSpy = vi.spyOn(bus, "pasteToTerminal");

    render(<Markdown>{"```bash\nkubectl get pods\n```"}</Markdown>);
    const runBtn = screen.getByRole("button", { name: "Run in terminal" });
    expect(runBtn.textContent).toBe("Run");
    expect(screen.queryByRole("button", { name: "Insert into terminal without running" })).toBeNull();

    fireEvent.click(runBtn);
    expect(runSpy).toHaveBeenCalledWith("kubectl get pods");
    expect(pasteSpy).not.toHaveBeenCalled();
    expect(typed).toEqual(["kubectl get pods\n"]);
    unregister();
  });

  it("disarms auto-execute for untrusted markdown by using Insert (pasteToTerminal without newline)", () => {
    const typed: string[] = [];
    const unregister = bus.registerTerminal((text) => typed.push(text));
    const runSpy = vi.spyOn(bus, "runInTerminal");
    const pasteSpy = vi.spyOn(bus, "pasteToTerminal");

    render(<Markdown untrusted>{"```sh\nrm -rf /tmp/demo\n```"}</Markdown>);
    expect(screen.queryByRole("button", { name: "Run in terminal" })).toBeNull();
    const insertBtn = screen.getByRole("button", { name: "Insert into terminal without running" });
    expect(insertBtn.textContent).toBe("Insert");
    expect(screen.getByRole("button", { name: "Copy" })).toBeTruthy();

    fireEvent.click(insertBtn);
    expect(pasteSpy).toHaveBeenCalledWith("rm -rf /tmp/demo");
    expect(runSpy).not.toHaveBeenCalled();
    expect(typed).toEqual(["rm -rf /tmp/demo"]);
    expect(typed[0]).not.toMatch(/[\r\n]$/);
    unregister();
  });

  it("hides Run/Insert on non-shell blocks even when a terminal is mounted", () => {
    const unregister = bus.registerTerminal(() => undefined);
    render(<Markdown untrusted>{"```yaml\napiVersion: v1\n```"}</Markdown>);
    expect(screen.queryByRole("button", { name: "Insert into terminal without running" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Run in terminal" })).toBeNull();
    expect(screen.getByRole("button", { name: "Copy" })).toBeTruthy();
    unregister();
  });
});
