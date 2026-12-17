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
