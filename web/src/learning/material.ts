import type { LucideIcon } from "lucide-react";

type Node = [icon: LucideIcon, label: string, value: string, detail: string];

export type Material = {
  title: string;
  summary: string;
  layout: "flow" | "split" | "join";
  rightBlocked?: boolean;
  nodes: [Node, Node, Node];
  example: string;
  question: string;
  options: [string, string];
  correct: 0 | 1;
  why: string;
  source: [label: string, url: string];
};

export type Lessons = Record<string, Material>;

export function docs(label: string, path: string): Material["source"] {
  return [label, "https://kubernetes.io/docs/" + path + "/"];
}
