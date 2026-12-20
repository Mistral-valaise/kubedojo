import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import type { Track, Question } from "../catalog";
import { labs, type Lab, type SimState } from "../sim";
import { Exam, Practice, examStatus } from "./index";
import { begin, readAttempt, score } from "./session";

const lab: Lab = {
  id: "sort",
  title: "Sort a file",
  track: "linux",
  minutes: 3,
  task: "Sort the file into a report.",
  commands: ["sort", "ls"],
  hints: ["Read the input first."],
  solution: ["sort file > report"],
  initial: () => ({ cwd: "/tmp", files: {} }) as SimState,
  run: (s, line) =>
    line === "sort file > report"
      ? { state: { ...s, files: { report: "sorted" } }, output: "done" }
      : { state: s, output: "file" },
  checks: (s) => [{ label: "Report", passed: !!s.files.report, explain: "Check the output." }],
  diagram: (s) => [{ label: "Folder", detail: s.files.report || "empty", ok: !!s.files.report }],
};
const quiz = {
  question: "Choose the best answer.",
  options: [
    { text: "One", correct: true, explain: "" },
    { text: "Two", correct: false, explain: "Too many." },
  ],
  explanation: "One is enough.",
};
function course(n: number, theory = false) {
  const domains = ["First", "Second", "Third"].map((id) => ({ id, title: id, weight: 1, summary: "" }));
  return {
    id: theory ? "kcna" : "linux",
    title: "Course",
    passPercent: 70,
    domains,
    exam: { durationMinutes: theory ? 45 : 30, questions: theory ? 30 : 5, passPercent: 70 },
    questions: Array.from(
      { length: n },
      (_, i) =>
        ({
          id: "q" + i,
          title: "Task " + i,
          domain: domains[i % 3].id,
          difficulty: "easy",
          minutes: 3,
          ...(theory ? { quiz } : { lab }),
        }) as Question,
    ),
  } as Track;
}
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
function terminal(line: string) {
  const command = screen.getByLabelText("Terminal command") as HTMLTextAreaElement;
  fireEvent.change(command, { target: { value: line } });
  fireEvent.submit(command.form!);
  return command;
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
});

describe("Browser labs", () => {
  it("completes commands, recalls them, updates the diagram and saves the task across a reload", () => {
    const track = course(1);
    const done = vi.fn();
    const open = () =>
      render(
        <MemoryRouter>
          <Practice track={track} done={done} id="q0" />
        </MemoryRouter>,
      );
    open();
    click("Assistant");
    expect(screen.getByText("Check the output.")).toBeTruthy();
    const input = screen.getByLabelText("Terminal command") as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: "so" } });
    fireEvent.keyDown(input, { key: "Tab" });
    expect(input.value).toBe("sort ");
    fireEvent.change(input, { target: { value: "ls\nsort file > report" } });
    expect(screen.getByText("empty")).toBeTruthy();
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.getByText("file")).toBeTruthy();
    expect(screen.queryByText("Check the output.")).toBeNull();
    expect(screen.getByText("sorted")).toBeTruthy();
    terminal("clear");
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(input.value).toBe("sort file > report");
    cleanup();
    open();
    click("Check my solution");
    expect(done).toHaveBeenCalledWith("q0");
    click("Reset exercise");
    click("Reset");
    expect(screen.getByText("empty")).toBeTruthy();
    click("Check my solution");
    expect(screen.getByText("Check your work")).toBeTruthy();
    expect(done).toHaveBeenCalledTimes(1);
  });

  it.each(labs)("accepts the reference commands for $track/$id via the terminal", (lab) => {
    const track = course(1);
    track.id = lab.track;
    track.questions[0].lab = lab;
    const done = vi.fn();
    render(
      <MemoryRouter>
        <Practice track={track} done={done} id="q0" />
      </MemoryRouter>,
    );
    const input = screen.getByLabelText("Terminal command");
    fireEvent.change(input, { target: { value: lab.solution.join("\n") } });
    fireEvent.keyDown(input, { key: "Enter" });
    click("Check my solution");
    expect(done).toHaveBeenCalledWith("q0");
  });

  it("shows a quiz explanation, keeps an incorrect question open for a retry", () => {
    const done = vi.fn();
    render(
      <MemoryRouter>
        <Practice track={course(1, true)} done={done} id="q0" />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText("Two"));
    click("Check answer");
    expect(screen.getByText("Too many.")).toBeTruthy();
    expect(done).not.toHaveBeenCalled();
    click("Reset exercise");
    click("Reset");
    fireEvent.click(screen.getByText("One"));
    click("Check answer");
    expect(done).toHaveBeenCalledWith("q0");
  });

  it("resets only the active Pending Pod attempt accessibly, announces via aria-live, restores terminal focus and preserves unrelated progress (AC-LAB-05, AC-LAB-07)", () => {
    const pendingLab = labs.find((l) => l.id === "pending-pod-unschedulable")!;
    const track = course(2);
    track.id = "cka";
    track.questions[0].id = pendingLab.id;
    track.questions[0].lab = pendingLab;
    track.questions[1].id = "other-lab";

    // Seed unrelated Academy completion record and another exercise's saved attempt.
    localStorage.setItem(
      "kubedojo_academy_v1",
      JSON.stringify({ completed: ["cka/workloads-scheduling", "linux/q/find-large"], lastLesson: "cka/workloads-scheduling" }),
    );
    localStorage.setItem("kubedojo.academy.practice.v1.cka.other-lab", JSON.stringify({ entries: [{ command: "ls", output: "ok", prompt: "$" }], selected: [] }));

    const done = vi.fn();
    render(
      <MemoryRouter>
        <Practice track={track} done={done} id={pendingLab.id} />
      </MemoryRouter>,
    );

    // Mutate cluster state, accumulate history, and reveal a hint.
    terminal("kubectl label node worker2 disk=ssd");
    terminal("kubectl set resources deploy/indexer --requests=cpu=100m");
    terminal("kubectl get events");
    expect(screen.getByText(/Successfully assigned team-finch\/indexer-0 to worker2/)).toBeTruthy();
    click("Show a hint");

    // Verify Reset button has an explicit aria-label, is a keyboard-operable button, and has visible focus styling.
    const resetTrigger = screen.getByRole("button", { name: "Reset exercise" });
    expect(resetTrigger.tagName).toBe("BUTTON");
    expect(resetTrigger.getAttribute("aria-label")).toBe("Reset exercise");
    expect(resetTrigger.className).toContain("focus-visible:");
    resetTrigger.focus();
    expect(document.activeElement).toBe(resetTrigger);
    fireEvent.click(resetTrigger);

    // Confirm reset inside the modal.
    const confirmBtn = screen.getByRole("button", { name: "Reset" });
    expect(confirmBtn.getAttribute("aria-label")).toBe("Reset");
    fireEvent.click(confirmBtn);

    // Verify polite aria-live announcement and restored focus on #command.
    const liveRegions = document.querySelectorAll('[aria-live="polite"]');
    const resetAnnouncement = Array.from(liveRegions).find((el) => /reset/i.test(el.textContent ?? ""));
    expect(resetAnnouncement).toBeTruthy();
    const cmdInput = document.getElementById("command") as HTMLTextAreaElement;
    expect(cmdInput).toBeTruthy();
    expect(document.activeElement).toBe(cmdInput);

    // Verify terminal transcript and history were cleared (ArrowUp recalls nothing).
    expect(screen.queryByText(/Successfully assigned team-finch\/indexer-0 to worker2/)).toBeNull();
    fireEvent.keyDown(cmdInput, { key: "ArrowUp" });
    expect(cmdInput.value).toBe("");

    // Verify Seed resources were restored (unlabelled worker2, cpu=64, disk=ssd selector).
    terminal("kubectl get events");
    expect(screen.getByText(/node\(s\) didn't match Pod's node affinity\/selector/)).toBeTruthy();
    expect(screen.getByText("Unlabelled")).toBeTruthy();
    expect(screen.getByText("64")).toBeTruthy();

    // Verify unrelated progress & other exercise attempts were preserved.
    expect(JSON.parse(localStorage.getItem("kubedojo_academy_v1")!)).toEqual({
      completed: ["cka/workloads-scheduling", "linux/q/find-large"],
      lastLesson: "cka/workloads-scheduling",
    });
    expect(JSON.parse(localStorage.getItem("kubedojo.academy.practice.v1.cka.other-lab")!)).toEqual({
      entries: [{ command: "ls", output: "ok", prompt: "$" }],
      selected: [],
    });
  });

  it("switches to the terminal tab and restores focus on narrow viewports after reset (AC-LAB-05)", () => {
    const originalWidth = window.innerWidth;
    Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: 375 });
    try {
      const pendingLab = labs.find((l) => l.id === "pending-pod-unschedulable")!;
      const track = course(1);
      track.id = "cka";
      track.questions[0].id = pendingLab.id;
      track.questions[0].lab = pendingLab;

      render(
        <MemoryRouter>
          <Practice track={track} done={vi.fn()} id={pendingLab.id} />
        </MemoryRouter>,
      );

      expect(screen.getByRole("tab", { name: "Task" }).getAttribute("aria-selected")).toBe("true");
      click("Reset exercise");
      click("Reset");
      expect(screen.getByRole("tab", { name: "Terminal" }).getAttribute("aria-selected")).toBe("true");
      expect(document.activeElement).toBe(document.getElementById("command"));
    } finally {
      Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: originalWidth });
    }
  });
});

describe("Short exam", () => {
  it("draws distinct tasks across topics and grades multiple answers by the exact set", () => {
    const track = course(42, true);
    for (const q of track.questions)
      q.quiz = { ...quiz, options: [...quiz.options, { text: "Also correct", correct: true, explain: "" }] };
    const attempt = begin(track, 10);
    expect(new Set(attempt.ids).size).toBe(30);
    expect(attempt.deadline).toBe(10 + 45 * 60_000);
    attempt.answers[0].selected = ["0"];
    attempt.answers[1].selected = ["2", "0"];
    attempt.answers[2].selected = ["0", "1", "2"];
    expect(score(track, attempt).correct).toBe(1);
    expect(score(track, attempt).topics.map((t) => t.count)).toEqual([10, 10, 10]);
    expect(begin(course(10), 10).ids.length).toBe(5);
  });

  it("persists the deadline and state, grades once on expiration and locks the submitted report", () => {
    vi.useFakeTimers();
    const track = course(1);
    const done = vi.fn();
    const open = () =>
      render(
        <MemoryRouter>
          <Exam track={track} done={done} />
        </MemoryRouter>,
      );
    open();
    click("Start exam");
    const deadline = readAttempt(track)!.deadline;
    expect(screen.queryByText("Live state")).toBeNull();
    expect(screen.queryByText("Show a hint")).toBeNull();
    expect(screen.queryByText("Check my solution")).toBeNull();
    expect(screen.queryByLabelText("Assistant")).toBeNull();
    terminal("sort file > report");
    cleanup();
    vi.advanceTimersByTime(60_000);
    expect(examStatus(track)).toBe("resume");
    open();
    expect(readAttempt(track)!.deadline).toBe(deadline);
    act(() => vi.advanceTimersByTime(30 * 60_000));
    expect(screen.getByText("100%")).toBeTruthy();
    expect(screen.getByText(/Time expired/)).toBeTruthy();
    expect(examStatus(track)).toBe("report");
    expect(readAttempt(track)!.finished).toBe(deadline);
    cleanup();
    open();
    expect(done.mock.calls).toEqual([["q0"], ["exam"]]);
    expect(screen.queryByLabelText("Terminal command")).toBeNull();
  });

  it("keeps answers isolated, allows cancellation and recommends a lesson for each missed topic", () => {
    const track = course(2, true);
    const done = vi.fn();
    render(
      <MemoryRouter>
        <Exam track={track} done={done} />
      </MemoryRouter>,
    );
    click("Start exam");
    fireEvent.click(screen.getByText("One"));
    click("Next question");
    expect(screen.queryByRole("radio", { checked: true })).toBeNull();
    fireEvent.click(screen.getByText("Two"));
    expect(screen.queryByText("Too many.")).toBeNull();
    click("Submit exam");
    click("Keep working");
    click("Submit exam");
    expect(within(screen.getByRole("dialog")).getByText(/started 2/)).toBeTruthy();
    click("Submit now");
    expect(screen.getByText("50%")).toBeTruthy();
    expect(screen.getAllByText("Too many.")).toHaveLength(2);
    const review = screen.getByRole("link", { name: /Review lesson/ });
    expect(review.getAttribute("href")).toContain("/t/kcna/lesson/");
    expect(done).toHaveBeenCalledTimes(1);
    expect(done).not.toHaveBeenCalledWith("exam");
  });
});
