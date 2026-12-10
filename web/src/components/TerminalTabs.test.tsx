import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { TerminalShortcut } from "./Terminal";

// A stand-in for the xterm terminal: it records how often each shell was
// started and ended, which is what tab handling must get right.
const shells = {
  started: 0,
  ended: 0,
  shortcut: null as null | ((s: TerminalShortcut) => void),
  fontSize: 13.5,
  searchCalls: [] as [string, ...unknown[]][],
  searchResult: true,
};

vi.mock("./Terminal", async () => {
  const { useEffect, useImperativeHandle, useState } = await import("react");
  const clamp = (n: number) => Math.round(Math.min(20, Math.max(11, n)) * 10) / 10;
  return {
    DEFAULT_FONT_SIZE: 13.5,
    MIN_FONT_SIZE: 11,
    MAX_FONT_SIZE: 20,
    FONT_SIZE_STEP: 1,
    TERMINAL_FONT_SIZE_KEY: "kubedojo.terminal.fontSize",
    clampFontSize: clamp,
    loadTerminalFontSize: () => {
      const raw = localStorage.getItem("kubedojo.terminal.fontSize");
      return raw ? clamp(Number(raw)) : 13.5;
    },
    saveTerminalFontSize: (n: number) => localStorage.setItem("kubedojo.terminal.fontSize", String(clamp(n))),
    searchShortcutLabel: () => "Ctrl+Shift+F",
    Terminal: ({ sessionId, active, fontSize = 13.5, onShortcut, ref }: {
      sessionId: string; active: boolean; fontSize?: number; onShortcut: (s: TerminalShortcut) => void;
      ref?: React.Ref<{ findNext: (q: string, o?: unknown) => boolean; findPrevious: (q: string) => boolean; clearSearch: () => void; focus: () => void }>;
    }) => {
      const [id] = useState(() => ++shells.started);
      useEffect(() => () => { shells.ended++; }, []);
      useImperativeHandle(ref, () => ({
        findNext: (q, o) => { shells.searchCalls.push(["findNext", q, o]); return shells.searchResult; },
        findPrevious: (q) => { shells.searchCalls.push(["findPrevious", q]); return shells.searchResult; },
        clearSearch: () => { shells.searchCalls.push(["clearSearch"]); },
        focus: () => { shells.searchCalls.push(["focus"]); },
      }), []);
      if (active) {
        shells.shortcut = onShortcut;
        shells.fontSize = fontSize;
      }
      return <div data-testid="shell" data-shell={id} data-session={sessionId} data-active={String(active)} data-fontsize={String(fontSize)} />;
    },
    shortcutModifiers: () => "Alt+Shift",
  };
});

const config = vi.fn();
vi.mock("../api", () => ({ api: { config: () => config() } }));

import { resetConfigCache } from "../config";
import { TerminalTabs } from "./TerminalTabs";

const tabs = () => screen.getAllByRole("tab");
const names = () => tabs().map((x) => x.textContent);
const selected = () => tabs().find((x) => x.getAttribute("aria-selected") === "true")?.textContent;
const add = () => screen.getByRole("button", { name: "New terminal" });
const activeShell = () => screen.getAllByTestId("shell").find((x) => x.dataset.active === "true")?.dataset.shell;
const shortcut = (s: TerminalShortcut) => act(() => shells.shortcut?.(s));

beforeEach(() => {
  shells.started = 0;
  shells.ended = 0;
  shells.shortcut = null;
  shells.fontSize = 13.5;
  shells.searchCalls = [];
  shells.searchResult = true;
  localStorage.clear();
  config.mockReset().mockResolvedValue({ maxTerminals: 4 });
  resetConfigCache(); // the configuration is fetched once per page, here once per test
});
afterEach(cleanup);

describe("TerminalTabs", () => {
  it("starts with a single terminal that cannot be closed", () => {
    render(<TerminalTabs sessionId="s1" max={4} />);
    expect(names()).toEqual(["Terminal 1"]);
    expect(selected()).toBe("Terminal 1");
    expect(screen.queryByRole("button", { name: /^Close/ })).toBeNull();
    expect(shells.started).toBe(1);
  });

  it("opens another shell with + and shows it", () => {
    render(<TerminalTabs sessionId="s1" max={4} />);
    fireEvent.click(add());
    expect(names()).toEqual(["Terminal 1", "Terminal 2"]);
    expect(selected()).toBe("Terminal 2");
    expect(shells.started).toBe(2);
    expect(shells.ended).toBe(0);
  });

  it("keeps every shell alive when switching tabs", () => {
    render(<TerminalTabs sessionId="s1" max={4} />);
    fireEvent.click(add());
    const second = activeShell();
    fireEvent.click(screen.getByRole("tab", { name: "Terminal 1" }));
    expect(selected()).toBe("Terminal 1");
    fireEvent.click(screen.getByRole("tab", { name: "Terminal 2" }));
    // Same shell as before: it was hidden, not restarted.
    expect(activeShell()).toBe(second);
    expect(shells.started).toBe(2);
    expect(shells.ended).toBe(0);
    // The hidden one keeps its layout box so it can be resized while hidden.
    const hidden = screen.getAllByRole("tabpanel", { hidden: true }).find((p) => p.getAttribute("aria-hidden") === "true");
    expect(hidden?.className).toContain("invisible");
    expect(hidden?.className).not.toContain("hidden ");
  });

  it("only one terminal is active at a time", () => {
    render(<TerminalTabs sessionId="s1" max={4} />);
    fireEvent.click(add());
    fireEvent.click(add());
    expect(screen.getAllByTestId("shell").filter((x) => x.dataset.active === "true")).toHaveLength(1);
  });

  it("closing a tab ends exactly its shell", () => {
    render(<TerminalTabs sessionId="s1" max={4} />);
    fireEvent.click(add());
    fireEvent.click(add());
    fireEvent.click(screen.getByRole("button", { name: "Close Terminal 2" }));
    expect(names()).toEqual(["Terminal 1", "Terminal 3"]);
    expect(shells.ended).toBe(1);
    // A background tab was closed: the visible one stays.
    expect(selected()).toBe("Terminal 3");
  });

  it("closing the visible tab shows its neighbour", () => {
    render(<TerminalTabs sessionId="s1" max={4} />);
    fireEvent.click(add());
    fireEvent.click(add());
    fireEvent.click(screen.getByRole("button", { name: "Close Terminal 3" }));
    expect(selected()).toBe("Terminal 2");
    fireEvent.click(screen.getByRole("tab", { name: "Terminal 1" }));
    fireEvent.click(screen.getByRole("button", { name: "Close Terminal 1" }));
    expect(names()).toEqual(["Terminal 2"]);
    expect(selected()).toBe("Terminal 2");
    expect(screen.queryByRole("button", { name: /^Close/ })).toBeNull();
  });

  it("does not reuse the name of a closed terminal", () => {
    render(<TerminalTabs sessionId="s1" max={4} />);
    fireEvent.click(add());
    fireEvent.click(screen.getByRole("button", { name: "Close Terminal 2" }));
    fireEvent.click(add());
    expect(names()).toEqual(["Terminal 1", "Terminal 3"]);
  });

  it("enforces the limit and frees it when a tab is closed", () => {
    render(<TerminalTabs sessionId="s1" max={2} />);
    fireEvent.click(add());
    expect(add()).toHaveProperty("disabled", true);
    expect(add().getAttribute("title")).toContain("At most 2 terminals");
    fireEvent.click(add());
    expect(shells.started).toBe(2);
    fireEvent.click(screen.getByRole("button", { name: "Close Terminal 1" }));
    expect(add()).toHaveProperty("disabled", false);
  });

  it("takes the limit from the server configuration", async () => {
    config.mockResolvedValue({ maxTerminals: 1 });
    render(<TerminalTabs sessionId="s1" />);
    await act(async () => { await Promise.resolve(); });
    expect(add()).toHaveProperty("disabled", true);
  });

  it("keeps the default limit when the configuration cannot be loaded", async () => {
    config.mockRejectedValue(new Error("offline"));
    render(<TerminalTabs sessionId="s1" />);
    await act(async () => { await Promise.resolve(); });
    for (let i = 0; i < 5; i++) fireEvent.click(add());
    expect(tabs()).toHaveLength(4);
  });

  it("ends every shell when it is unmounted (navigation, exam finished)", () => {
    const view = render(<TerminalTabs sessionId="s1" max={4} />);
    fireEvent.click(add());
    fireEvent.click(add());
    view.unmount();
    expect(shells.started).toBe(3);
    expect(shells.ended).toBe(3);
  });

  it("starts over with one terminal for another sandbox", () => {
    const view = render(<TerminalTabs sessionId="s1" max={4} />);
    fireEvent.click(add());
    view.rerender(<TerminalTabs sessionId="s2" max={4} />);
    expect(names()).toEqual(["Terminal 1"]);
    expect(shells.ended).toBe(2);
    expect(screen.getByTestId("shell").dataset.session).toBe("s2");
  });

  it("handles the keyboard shortcuts of the focused terminal", () => {
    render(<TerminalTabs sessionId="s1" max={3} />);
    shortcut("new");
    shortcut("new");
    expect(names()).toEqual(["Terminal 1", "Terminal 2", "Terminal 3"]);
    shortcut("new"); // at the limit
    expect(tabs()).toHaveLength(3);
    shortcut("next"); // wraps around
    expect(selected()).toBe("Terminal 1");
    shortcut("previous");
    expect(selected()).toBe("Terminal 3");
    shortcut({ select: 2 });
    expect(selected()).toBe("Terminal 2");
    shortcut({ select: 9 }); // no such tab
    expect(selected()).toBe("Terminal 2");
    shortcut("close");
    expect(names()).toEqual(["Terminal 1", "Terminal 3"]);
    shortcut("close");
    shortcut("close"); // the last one stays
    expect(tabs()).toHaveLength(1);
  });

  it("moves between tabs with the arrow keys in the tab bar", () => {
    render(<TerminalTabs sessionId="s1" max={4} />);
    fireEvent.click(add());
    fireEvent.click(add());
    const bar = screen.getByRole("tablist", { name: "Terminals" });
    fireEvent.keyDown(within(bar).getByRole("tab", { name: "Terminal 3" }), { key: "ArrowRight" });
    expect(selected()).toBe("Terminal 1");
    expect(document.activeElement?.textContent).toBe("Terminal 1");
    fireEvent.keyDown(within(bar).getByRole("tab", { name: "Terminal 1" }), { key: "End" });
    expect(selected()).toBe("Terminal 3");
    // Only the selected tab is in the tab order.
    expect(tabs().map((x) => x.tabIndex)).toEqual([-1, -1, 0]);
  });

  it("zooms terminal font size with A-, A+, reset and persists it in localStorage", () => {
    render(<TerminalTabs sessionId="s1" max={4} />);
    const dec = screen.getByRole("button", { name: "Decrease terminal font size" }) as HTMLButtonElement;
    const reset = screen.getByRole("button", { name: "Reset terminal font size" }) as HTMLButtonElement;
    const inc = screen.getByRole("button", { name: "Increase terminal font size" }) as HTMLButtonElement;

    expect(reset.disabled).toBe(true);
    expect(shells.fontSize).toBe(13.5);

    fireEvent.click(inc);
    expect(shells.fontSize).toBe(14.5);
    expect(localStorage.getItem("kubedojo.terminal.fontSize")).toBe("14.5");
    expect(reset.disabled).toBe(false);

    fireEvent.click(dec);
    fireEvent.click(dec);
    expect(shells.fontSize).toBe(12.5);
    expect(localStorage.getItem("kubedojo.terminal.fontSize")).toBe("12.5");

    fireEvent.click(reset);
    expect(shells.fontSize).toBe(13.5);
    expect(reset.disabled).toBe(true);
  });

  it("toggles scrollback search via button or shortcut, steps matches, announces misses, and closes cleanly", () => {
    render(<TerminalTabs sessionId="s1" max={4} />);
    expect(screen.queryByRole("search", { name: "Search terminal" })).toBeNull();

    shortcut("find");
    const searchRegion = screen.getByRole("search", { name: "Search terminal" });
    const input = within(searchRegion).getByRole("searchbox", { name: "Find in terminal" });

    fireEvent.change(input, { target: { value: "CrashLoop" } });
    expect(shells.searchCalls).toContainEqual(["findNext", "CrashLoop", { incremental: true }]);

    fireEvent.click(within(searchRegion).getByRole("button", { name: "Next match" }));
    expect(shells.searchCalls).toContainEqual(["findNext", "CrashLoop", undefined]);

    fireEvent.click(within(searchRegion).getByRole("button", { name: "Previous match" }));
    expect(shells.searchCalls).toContainEqual(["findPrevious", "CrashLoop"]);

    shells.searchResult = false;
    fireEvent.keyDown(input, { key: "Enter" });
    expect(within(searchRegion).getByRole("status").textContent).toBe("No matches");

    fireEvent.keyDown(input, { key: "Escape" });
    expect(screen.queryByRole("search", { name: "Search terminal" })).toBeNull();
    expect(shells.searchCalls).toContainEqual(["clearSearch"]);
    expect(shells.searchCalls).toContainEqual(["focus"]);
  });
});
