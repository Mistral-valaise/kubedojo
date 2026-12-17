import type { Path, QuestionMeta, Track as Course } from "../api";
import type { Lab } from "./sim";

export type Question = QuestionMeta & {
  lab?: Lab;
  quiz?: {
    question: string;
    options: { text: string; correct: boolean; explain: string }[];
    explanation: string;
  };
};
type Source = Omit<Course, "questions" | "description"> & { questions: Question[]; lessons: Record<string, string> };
export type Track = Source & {
  description: string;
  passPercent: number;
  local: Question[];
};
export type Catalog = { path: Path; tracks: Source[] };

const summaries: Record<string, string> = {
  linux: "Follow a request through logs, fix file permissions and edit configuration in a simulated Linux shell.",
  kcna: "Trace a workload through Kubernetes and explore orchestration, delivery and observability with practice questions.",
  ckad: "Configure an application, test its health and switch traffic between releases in a simulated cluster.",
  cka: "Diagnose scheduling failures, recover workloads and connect services using a simulated kubectl terminal.",
  kcsa: "Learn how identity, isolation and policy protect cloud native workloads. Test your decisions with practice questions.",
  cks: "Review workload permissions, harden containers and investigate audit events in a simulated environment.",
};

export function assemble(data: Catalog, labs: Lab[]): Track[] {
  return data.tracks.map((source) => {
    const pool = labs.filter((l) => l.track === source.id);
    const questions: Question[] = [],
      local: Question[] = [];
    for (const q of source.questions) {
      const lab = pool.find((l) => l.id === q.id);
      if (lab) questions.push({ ...q, lab, title: lab.title, minutes: lab.minutes });
      else if (q.quiz) questions.push(q);
      else local.push(q);
    }
    const missing = pool.filter((l) => !questions.some((q) => q.lab === l));
    if (missing.length) throw new Error("Unmapped labs: " + missing.map((l) => l.id).join(", "));
    return { ...source, description: summaries[source.id], passPercent: source.exam.passPercent, questions, local };
  });
}
