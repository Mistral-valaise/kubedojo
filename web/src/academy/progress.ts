import type { Progress } from "../api";
import type { Track } from "./catalog";

export const key = "kubedojo_academy_v1";
export function restore() {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "{}");
    if (Array.isArray(data.completed))
      return {
        completed: data.completed.filter((x: unknown) => typeof x === "string") as string[],
        lastLesson: typeof data.lastLesson === "string" ? (data.lastLesson as string) : "",
      };
  } catch {
    /* Storage may be disabled. */
  }
  return { completed: [] as string[], lastLesson: "" };
}

export function progress(track: Track, completed: string[]): Progress {
  const has = (id: string) => completed.includes(track.id + "/" + id);
  const done = track.questions.filter((q) => has("q/" + q.id));
  const read = track.domains.filter((d) => has(d.id)).length;
  return {
    track: track.id,
    readiness: (100 * (done.length + read)) / (track.questions.length + track.domains.length),
    attempts: done.length,
    passPercent: track.passPercent,
    recommendations: null,
    exams: [],
    questions: Object.fromEntries(done.map((q) => [q.id, { best: 1, latest: 1, attempts: 1, last: "" }])),
    domains: track.domains.map((d) => {
      const questions = track.questions.filter((q) => q.domain === d.id).length;
      const solved = done.filter((q) => q.domain === d.id).length;
      return { ...d, questions, attempted: solved, solved, mastery: questions ? (100 * solved) / questions : 0 };
    }),
  };
}
