import { useEffect, useState } from "react";
import { Link } from "react-router";
import { BookOpen, CheckCircle2, CircleDashed, Clock3, Eye, Lightbulb, PlayCircle, RotateCcw, X } from "lucide-react";
import { Choice } from "../../components/Choice";
import { Markdown } from "../../components/Markdown";
import { Workspace } from "../../components/Workspace";
import { Badge, Button, Difficulty, IconButton, MAIN_ID, Modal, cx } from "../../components/ui";
import type { Question, Track } from "../catalog";
import { blank, choice, solved, type Answer } from "./session";
import { Terminal } from "./Terminal";

export function Solution({ q }: { q: Question }) {
  return (
    <div className="space-y-2">
      <h3 className="font-semibold">One way to solve it</h3>
      <Markdown>{"```shell\n" + q.lab!.solution.join("\n") + "\n```"}</Markdown>
    </div>
  );
}

export function Checks({ q, answer }: { q: Question; answer: Answer }) {
  return (
    <ul className="space-y-3">
      {q.lab!.checks(answer.state!).map(({ label, passed, explain }, i) => (
        <li key={i} className="flex items-start gap-2 text-sm">
          {passed ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok" aria-label="Passed" />
          ) : (
            <CircleDashed className="mt-0.5 size-4 shrink-0 text-warn" aria-label="Incomplete" />
          )}
          <div className="min-w-0">
            <span className="font-medium">{label}</span>
            {!passed && <Markdown className="md-sm mt-1 text-muted">{explain}</Markdown>}
          </div>
        </li>
      ))}
    </ul>
  );
}

function Diagram({ q, answer }: { q: Question; answer: Answer }) {
  const [detail, setDetail] = useState<number | null>(null);
  const nodes = q.lab!.diagram(answer.state!);
  return (
    <figure className="rounded-xl border bg-panel p-4">
      <figcaption className="mb-3 flex items-center justify-between gap-2 text-sm font-semibold">
        Live state
        <span className="text-xs font-normal text-muted">Select a node for details</span>
      </figcaption>
      <div className="flex flex-wrap items-stretch justify-center gap-y-2">
        {nodes.map(({ label, detail: value, ok }, i) => (
          <div key={i} className="flex min-w-20 flex-1 items-center">
            {i > 0 && <span className="h-px w-3 shrink-0 bg-line" aria-hidden />}
            <button
              aria-pressed={i === detail}
              onClick={() => setDetail(i === detail ? null : i)}
              className={cx(
                "flex h-full w-full min-w-0 flex-col items-center gap-1 rounded-lg border px-2 py-3 text-xs wrap-anywhere hover:border-accent",
                ok ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn",
                i === detail && "ring-2 ring-accent",
              )}
            >
              {ok ? (
                <CheckCircle2 className="size-4" aria-label="Ready" />
              ) : (
                <CircleDashed className="size-4" aria-label="Needs attention" />
              )}
              <span className="font-semibold">{label}</span>
              <span className="line-clamp-2 font-mono">{value}</span>
            </button>
          </div>
        ))}
      </div>
      {detail != null && nodes[detail] && (
        <p className="mt-3 text-sm wrap-anywhere" role="status">
          <strong>{nodes[detail].label}</strong> · {nodes[detail].detail}
        </p>
      )}
    </figure>
  );
}

type Props = {
  track: Track;
  q: Question;
  answer: Answer;
  update: (a: Answer) => void;
  // Only practice supplies these callbacks. Exam mode never exposes feedback.
  practice?: { done: (id: string) => void; help: boolean; close: () => void };
};

export function Exercise({ track, q, answer, update, practice }: Props) {
  const [checked, setChecked] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [hints, setHints] = useState(0);
  const [pane, setPane] = useState("task");
  useEffect(() => {
    setPane(practice?.help ? "assistant" : "task");
  }, [practice?.help]);
  const [reset, setReset] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const domain = track.domains.find((d) => d.id === q.domain)!;
  const lab = q.lab;
  const review = checked || revealed;
  const passed = checked && solved(q, answer);

  function change(next: Answer) {
    setChecked(false);
    setAnnouncement("");
    update(next);
  }
  function performReset() {
    setChecked(false);
    setRevealed(false);
    setConfirm(false);
    setHints(0);
    update(blank(q));
    setAnnouncement("Exercise reset. Initial cluster state restored and terminal cleared.");
    if (lab) setPane("terminal");
    setReset((n) => n + 1);
  }
  function check() {
    if (!practice || (q.quiz && !answer.selected.length)) return;
    if (solved(q, answer)) practice.done(q.id);
    setChecked(true);
  }
  const task = (
    <div className="space-y-5 wrap-anywhere">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="rounded-md bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">{domain.title}</span>
        <Difficulty level={q.difficulty} />
        {q.minutes > 0 && (
          <Badge>
            <Clock3 className="size-3" />
            {q.minutes} min
          </Badge>
        )}
        {lab && <Badge>Browser lab</Badge>}
      </div>
      <h1 className="text-title font-semibold tracking-tight">{q.title}</h1>
      <Markdown>{lab ? lab.task : q.quiz!.question}</Markdown>
      {q.quiz && (
        <Choice
          key={reset}
          choice={choice(q, answer, review)}
          value={answer.selected}
          passed={checked ? passed : undefined}
          hotkeys={!confirm}
          onChange={(selected) => change({ ...answer, selected })}
          onSubmit={practice ? check : undefined}
        />
      )}
      {practice && (
        <>
          <div className="flex flex-wrap gap-2">
            {(!review || lab) && (
              <Button
                variant="primary"
                icon={<PlayCircle className="size-4" />}
                onClick={check}
                disabled={!!q.quiz && !answer.selected.length}
              >
                {lab ? "Check my solution" : "Check answer"}
              </Button>
            )}
            <Button
              type="button"
              aria-label="Reset exercise"
              icon={<RotateCcw className="size-4" />}
              onClick={() => setConfirm(true)}
            >
              Reset exercise
            </Button>
            {!review && !lab && (
              <Button variant="ghost" onClick={() => setRevealed(true)}>
                Show answer
              </Button>
            )}
          </div>
          {lab && (
            <>
              {checked && (
                <section className="space-y-3 rounded-xl border bg-panel p-4" role="status">
                  <h2 className={cx("font-semibold", passed ? "text-ok" : "text-warn")}>
                    {passed ? "All checks passed" : "Check your work"}
                  </h2>
                  <Checks q={q} answer={answer} />
                </section>
              )}
              <Diagram key={reset} q={q} answer={answer} />
              <div className="space-y-3 rounded-xl border bg-panel p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-auto text-sm font-medium">
                    Hints · {hints} / {lab.hints.length}
                  </span>
                  <Button
                    size="sm"
                    icon={<Lightbulb className="size-4" />}
                    disabled={hints === lab.hints.length}
                    onClick={() => setHints(hints + 1)}
                  >
                    Show a hint
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Eye className="size-4" />}
                    onClick={() => setRevealed(!revealed)}
                  >
                    {revealed ? "Hide solution" : "Show solution"}
                  </Button>
                </div>
                {lab.hints.slice(0, hints).map((text, i) => (
                  <Markdown key={i}>{text}</Markdown>
                ))}
                {revealed && <Solution q={q} />}
              </div>
            </>
          )}
          <Link
            to={"/t/" + track.id + "/lesson/" + domain.id}
            className="inline-flex items-center gap-2 text-sm text-accent hover:underline"
          >
            <BookOpen className="size-4 shrink-0" />
            Review {domain.title}
          </Link>
          {confirm && (
            <Modal
              title="Reset exercise?"
              onClose={() => setConfirm(false)}
              footer={
                <>
                  <Button type="button" onClick={() => setConfirm(false)}>
                    Cancel
                  </Button>
                  <Button type="button" variant="danger" aria-label="Reset" onClick={performReset}>
                    Reset
                  </Button>
                </>
              }
            >
              This clears your work on this question. Your completion record stays saved.
            </Modal>
          )}
        </>
      )}
    </div>
  );

  const pending = practice?.help && lab ? lab.checks(answer.state!).filter((c) => !c.passed) : [];
  const assistant = practice?.help && lab && (
    <aside className="h-full overflow-y-auto bg-panel">
      <div className="flex items-center gap-2 border-b px-4 py-2">
        <Lightbulb className="size-4 text-accent" />
        <h2 className="mr-auto font-semibold">Assistant</h2>
        <IconButton aria-label="Close assistant" onClick={practice.close}>
          <X className="size-4" />
        </IconButton>
      </div>
      <div className="space-y-4 p-5 text-sm wrap-anywhere" aria-live="polite">
        <p className="text-muted">These notes follow your simulated environment. Everything stays in this browser.</p>
        {pending.length ? (
          <>
            <h3 className="font-semibold">{pending[0].label}</h3>
            <Markdown>{pending[0].explain}</Markdown>
            <div className="rounded-xl bg-panel2 p-4">
              <h3 className="mb-3 text-xs font-semibold tracking-wide text-accent uppercase">Still to check</h3>
              <ul className="space-y-2">
                {pending.map((c, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CircleDashed className="mt-0.5 size-4 shrink-0 text-muted" />
                    {c.label}
                  </li>
                ))}
              </ul>
            </div>
          </>
        ) : (
          <p className="text-ok">
            {passed ? "All checks passed." : "Everything looks ready. Check your solution to record progress."}
          </p>
        )}
      </div>
    </aside>
  );

  return (
    <main
      id={MAIN_ID}
      tabIndex={-1}
      className="flex min-h-0 flex-1 flex-col"
      onKeyDown={(e) => {
        if (practice && !confirm && !review && (e.ctrlKey || e.metaKey) && e.key === "Enter") {
          e.preventDefault();
          check();
          setPane("task");
        }
      }}
    >
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>
      {lab ? (
        <Workspace
          active={pane}
          onActiveChange={setPane}
          panes={[
            { id: "task", label: "Task", content: <div className="h-full overflow-y-auto p-5 lg:p-6">{task}</div> },
            {
              id: "terminal",
              label: "Terminal",
              content: <Terminal key={reset} lab={lab} answer={answer} update={change} focusOnMount={reset > 0} />,
            },
            { id: "assistant", label: "Assistant", content: assistant, open: !!practice?.help },
          ]}
        />
      ) : (
        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-3xl px-5 py-8">{task}</div>
        </div>
      )}
    </main>
  );
}
