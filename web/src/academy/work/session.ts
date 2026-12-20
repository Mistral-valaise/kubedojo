import type { ChoiceView } from "../../api";
import type { Question, Track } from "../catalog";
import type { SimState } from "../sim";

export type Entry = { command: string; output: string; prompt: string };
export type Answer = {
  state?: SimState;
  entries: Entry[];
  history?: string[];
  selected: string[];
};

export const blank = (question: Question): Answer => ({
  state: question.lab?.initial(),
  entries: [],
  history: [],
  selected: [],
});

export function choice(q: Question, answer: Answer, review: boolean): ChoiceView {
  const { options, explanation } = q.quiz!;
  const rows = options.map((o, i) => ({ ...o, id: String(i) }));
  const correct = rows.filter((o) => o.correct).map((o) => o.id);
  return {
    options: rows.map(({ text, id }) => ({ text, id })),
    multiple: correct.length > 1,
    answer: answer.selected,
    review: review
      ? {
          correct,
          explanation,
          references: null,
          options: Object.fromEntries(rows.map((o) => [o.id, o.explain])),
        }
      : undefined,
  };
}

export function solved(q: Question, answer: Answer) {
  if (q.quiz) return q.quiz.options.every((o, i) => !!o.correct === answer.selected.includes(String(i)));
  if (!q.lab || !answer.state) return false;
  const checks = q.lab.checks(answer.state);
  return checks.length > 0 && checks.every((c) => c.passed);
}

export function read<T>(key: string, valid: (x: T) => boolean): T | null {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "null");
    return data && valid(data) ? data : null;
  } catch {
    return null;
  }
}

export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function validAnswer(q: Question, answer: Answer): boolean {
  if (!Array.isArray(answer.selected) || !Array.isArray(answer.entries)) return false;
  if (q.lab) {
    if (!answer.state) return false;
    // Reject obsolete states if a lab definition changed since the last visit.
    q.lab.diagram(answer.state);
    q.lab.checks(answer.state);
  }
  return true;
}

export type Attempt = {
  ids: string[];
  answers: Answer[];
  index: number;
  started: number;
  deadline: number;
  finished?: number;
};

export const examKey = (track: Track) => "kubedojo.academy.exam.v1." + track.id;
export const practiceKey = (track: Track, q: Question) => "kubedojo.academy.practice.v1." + track.id + "." + q.id;

export function examPlan(track: Track) {
  return { minutes: track.exam.durationMinutes, count: Math.min(track.exam.questions, track.questions.length) };
}

function shuffled<T>(values: T[]) {
  const copy = values.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Sample across domains before drawing a second question on any one topic.
export function begin(track: Track, now: number): Attempt {
  const { count, minutes } = examPlan(track);
  const groups = shuffled(track.domains).map((d) => shuffled(track.questions.filter((q) => q.domain === d.id)));
  const drawn: Question[] = [];
  while (drawn.length < count) {
    const round = groups.flatMap((group) => group.splice(0, 1));
    if (!round.length) break;
    drawn.push(...round);
  }
  const questions = shuffled(drawn.slice(0, count));
  return {
    ids: questions.map((q) => q.id),
    answers: questions.map(blank),
    index: 0,
    started: now,
    deadline: now + minutes * 60_000,
  };
}

export function readAttempt(track: Track) {
  return read<Attempt>(
    examKey(track),
    (a) =>
      Number.isFinite(a.started) &&
      Number.isFinite(a.deadline) &&
      Array.isArray(a.ids) &&
      !!a.ids[a.index] &&
      new Set(a.ids).size === a.ids.length &&
      a.ids.length === a.answers.length &&
      a.ids.every((id, i) => {
        const q = track.questions.find((item) => item.id === id);
        return !!q && validAnswer(q, a.answers[i]);
      }),
  );
}

export function examStatus(track: Track): "start" | "resume" | "report" {
  const a = readAttempt(track);
  if (!a) return "start";
  return a.finished || a.deadline <= Date.now() ? "report" : "resume";
}

export function score(track: Track, attempt: Attempt) {
  const results = attempt.ids.map((id, i) => {
    const q = track.questions.find((item) => item.id === id)!;
    const answer = attempt.answers[i];
    return { q, answer, passed: solved(q, answer) };
  });
  const correct = results.filter((r) => r.passed).length;
  const percent = (100 * correct) / results.length;
  const topics = track.domains
    .map((domain) => {
      const items = results.filter((r) => r.q.domain === domain.id);
      return { ...domain, count: items.length, correct: items.filter((r) => r.passed).length };
    })
    .filter((d) => d.count > 0)
    .sort((a, b) => a.correct / a.count - b.correct / b.count);
  return { results, correct, topics, percent, passed: percent >= track.passPercent };
}
