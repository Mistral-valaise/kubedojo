import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { ArrowLeft, ChevronLeft, ChevronRight, Lightbulb, Timer } from "lucide-react";
import {
  Badge,
  Bar,
  Brand,
  Button,
  ButtonLink,
  IconButton,
  MAIN_ID,
  Modal,
  Ring,
  SkipLink,
  ThemeToggle,
  cx,
} from "../../components/ui";
import { Choice } from "../../components/Choice";
import { Markdown } from "../../components/Markdown";
import { fmtDuration, useInterval } from "../../hooks";
import type { Track, Question } from "../catalog";
import { Exercise, Checks, Solution } from "./Exercise";
import {
  begin,
  blank,
  choice,
  examKey,
  examPlan,
  practiceKey,
  read,
  readAttempt,
  save,
  score,
  validAnswer,
  type Attempt,
  type Answer,
} from "./session";

export { examStatus } from "./session";

type Props = { track: Track; done: (id: string) => void };

function Header({ track, title, children }: { track: Track; title: string; children?: ReactNode }) {
  return (
    <>
      <SkipLink />
      <header className="flex shrink-0 flex-wrap items-center gap-1 border-b bg-panel px-2 py-1.5 sm:px-4">
        <span className="mr-2 hidden items-center gap-3 md:flex">
          <Brand />
          <span aria-hidden className="text-line">
            /
          </span>
        </span>
        <Link
          to={"/t/" + track.id}
          className="mr-auto flex h-10 items-center gap-1.5 px-1 text-sm text-muted hover:text-text"
        >
          <ArrowLeft className="size-4" />
          {track.id.toUpperCase()}
          <span className="hidden sm:inline"> · {title}</span>
        </Link>
        {children}
        <ThemeToggle />
      </header>
    </>
  );
}

function Pager({ index, total, go }: { index: number; total: number; go: (i: number) => void }) {
  return (
    <>
      <IconButton variant="outline" aria-label="Previous question" onClick={() => go(index - 1)} disabled={!index}>
        <ChevronLeft className="size-4" />
      </IconButton>
      <span className="px-1 text-label whitespace-nowrap text-muted tabular-nums">
        {index + 1} / {total}
      </span>
      <IconButton
        variant="outline"
        aria-label="Next question"
        onClick={() => go(index + 1)}
        disabled={index >= total - 1}
      >
        <ChevronRight className="size-4" />
      </IconButton>
    </>
  );
}

function StorageWarning() {
  return (
    <p role="alert" className="bg-warn-soft px-4 py-1 text-sm text-warn">
      Storage unavailable. Leave this page open to keep your work.
    </p>
  );
}

export function Practice({ id, ...props }: Props & { id: string }) {
  const q = props.track.questions.find((item) => item.id === id);
  return q ? (
    <PracticeSession key={practiceKey(props.track, q)} {...props} q={q} />
  ) : (
    <Navigate replace to={"/t/" + props.track.id} />
  );
}

function PracticeSession({ track, q, done }: Props & { q: Question }) {
  const nav = useNavigate();
  const key = practiceKey(track, q);
  const [answer, setAnswer] = useState(() => read<Answer>(key, (a) => validAnswer(q, a)) ?? blank(q));
  const [help, setHelp] = useState(false);
  const [saved, setSaved] = useState(true);
  return (
    <>
      <Header track={track} title="Practice">
        <Pager
          index={track.questions.indexOf(q)}
          total={track.questions.length}
          go={(i) => nav("/t/" + track.id + "/q/" + track.questions[i].id)}
        />
        {track.docs?.[0] && (
          <a
            className="hidden px-2 text-sm text-muted hover:text-text sm:block"
            target="_blank"
            href={track.docs[0].url}
            rel="noreferrer"
          >
            Docs
          </a>
        )}
        {q.lab && (
          <button
            aria-pressed={help}
            aria-label="Assistant"
            onClick={() => setHelp(!help)}
            className={cx(
              "flex h-9 min-w-9 items-center justify-center gap-2 rounded-lg text-sm font-medium sm:px-3",
              help ? "bg-accent-soft text-accent" : "text-muted hover:bg-panel2",
            )}
          >
            <Lightbulb className="size-4" />
            <span className="hidden sm:inline">Assistant</span>
          </button>
        )}
      </Header>
      {!saved && <StorageWarning />}
      <Exercise
        track={track}
        q={q}
        answer={answer}
        update={(a) => {
          setAnswer(a);
          setSaved(save(key, a));
        }}
        practice={{ done, help, close: () => setHelp(false) }}
      />
    </>
  );
}

export function Exam(props: Props) {
  return <ExamSession key={props.track.id} {...props} />;
}

function ExamSession({ track, done }: Props) {
  const key = examKey(track);
  const [attempt, setAttempt] = useState(() => readAttempt(track));
  const [saved, setSaved] = useState(true);
  const [confirm, setConfirm] = useState(false);
  const [now, setNow] = useState(Date.now);
  const closed = useRef(!!attempt?.finished);
  const plan = examPlan(track);

  function store(next: Attempt) {
    setAttempt(next);
    setSaved(save(key, next));
  }
  function start() {
    const time = Date.now();
    closed.current = false;
    setNow(time);
    store(begin(track, time));
  }
  function finish() {
    if (!attempt || closed.current) return;
    closed.current = true;
    setConfirm(false);
    const report = { ...attempt, finished: Math.min(Date.now(), attempt.deadline) };
    store(report);
    const { results, passed } = score(track, report);
    results.filter((r) => r.passed).forEach((r) => done(r.q.id));
    if (passed) done("exam");
  }
  function change(next: Attempt) {
    if (closed.current) return;
    if (Date.now() >= next.deadline) finish();
    else store(next);
  }
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key !== key) return;
      const updated = readAttempt(track);
      closed.current = !!updated?.finished;
      setConfirm(false);
      setAttempt(updated);
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key, track]);
  useInterval(() => setNow(Date.now()), 500, !!attempt && !attempt.finished);
  useEffect(() => {
    if (attempt && !attempt.finished && now >= attempt.deadline) finish();
  }, [attempt, now]);

  if (!attempt)
    return (
      <>
        <Header track={track} title="Exam" />
        <main id={MAIN_ID} tabIndex={-1} className="flex-1 overflow-y-auto p-5">
          <div className="mx-auto mt-8 max-w-xl space-y-5 rounded-2xl border bg-panel p-6 shadow-card sm:mt-16 sm:p-8">
            <Badge tone="accent">{track.id.toUpperCase()} · Academy</Badge>
            <h1 className="text-3xl font-semibold tracking-tight">Short exam</h1>
            <p className="text-lg font-medium">
              {plan.count} {track.questions[0]?.lab ? "browser labs" : "questions"} · {plan.minutes} minutes
            </p>
            <p className="leading-relaxed text-muted">
              Each fully correct answer earns one point. Aim for {track.passPercent}%. You can revisit questions until
              you submit or the timer runs out.
            </p>
            <p className="leading-relaxed text-muted">
              The timer keeps running if you leave. Return in this browser to continue. Hints and explanations are
              available after submission.
            </p>
            <Button size="lg" variant="primary" icon={<Timer className="size-4" />} onClick={start}>
              Start exam
            </Button>
            <p className="text-label text-muted">
              Independent practice only. This score does not grant a certification.
            </p>
          </div>
        </main>
      </>
    );
  if (attempt.finished)
    return (
      <>
        <Header track={track} title="Report" />
        {!saved && <StorageWarning />}
        <Report track={track} attempt={attempt} start={start} />
      </>
    );

  const { ids, index, answers } = attempt;
  const q = track.questions.find((item) => item.id === ids[index])!;
  const remaining = Math.ceil((attempt.deadline - now) / 1000);
  const go = (i: number) => change({ ...attempt, index: i });
  const touched = (a: Answer) => (a.history ?? a.entries).length > 0 || a.selected.length > 0;

  return (
    <>
      <Header track={track} title="Exam">
        <span
          role="timer"
          aria-label="Time remaining"
          className={cx("px-2 font-mono font-semibold", remaining <= 60 && "text-bad")}
        >
          {fmtDuration(remaining)}
        </span>
        <Button variant="primary" size="sm" onClick={() => setConfirm(true)}>
          Submit exam
        </Button>
      </Header>
      {!saved && <StorageWarning />}
      <nav aria-label="Exam questions" className="flex shrink-0 items-center gap-2 border-b bg-panel px-3 py-1.5">
        <Pager index={index} total={ids.length} go={go} />
        <select
          aria-label="Jump to question"
          value={index}
          onChange={(e) => go(Number(e.target.value))}
          className="min-w-0 flex-1 truncate rounded-lg border bg-panel p-2 text-label sm:max-w-sm"
        >
          {ids.map((id, i) => (
            <option key={id} value={i}>
              {i + 1}. {track.questions.find((item) => item.id === id)?.title}
              {touched(answers[i]) ? " · Started" : ""}
            </option>
          ))}
        </select>
      </nav>
      <Exercise
        key={q.id}
        track={track}
        q={q}
        answer={answers[index]}
        update={(answer) => {
          if (!confirm) change({ ...attempt, answers: answers.map((a, i) => (i === index ? answer : a)) });
        }}
      />
      {confirm && (
        <Modal
          title="Finish this exam?"
          onClose={() => setConfirm(false)}
          footer={
            <>
              <Button onClick={() => setConfirm(false)}>Keep working</Button>
              <Button variant="primary" onClick={finish}>
                Submit now
              </Button>
            </>
          }
        >
          You started {answers.filter(touched).length} of {ids.length} questions. You cannot change answers after
          submission.
        </Modal>
      )}
    </>
  );
}

function Report({ track, attempt, start }: { track: Track; attempt: Attempt; start: () => void }) {
  const { correct, passed, percent, topics, results } = score(track, attempt);
  const base = "/t/" + track.id;
  return (
    <main id={MAIN_ID} tabIndex={-1} className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-3xl space-y-6 px-5 py-8">
        <div className="flex flex-wrap items-center gap-5">
          <Ring value={percent} tone={passed ? "ok" : "accent"}>
            <strong className="text-2xl">{Number(percent.toFixed(1))}%</strong>
          </Ring>
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight">{track.id.toUpperCase()} exam report</h1>
            <Badge tone={passed ? "ok" : "warn"}>{passed ? "Passed" : "Keep practising"}</Badge>
            <p className="text-sm text-muted">
              {correct} / {results.length} correct · Target {track.passPercent}% ·{" "}
              {attempt.finished === attempt.deadline
                ? "Time expired"
                : fmtDuration((attempt.finished! - attempt.started) / 1000) + " used"}
            </p>
          </div>
        </div>
        <section className="space-y-4 rounded-xl border bg-panel p-5">
          <h2 className="text-lg font-semibold">Your next steps</h2>
          {topics.map((topic) => (
            <div key={topic.id} className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-medium">{topic.title}</span>
                <span className="mr-auto text-muted">
                  {topic.correct} / {topic.count}
                </span>
                <Link className="text-accent hover:underline" to={base + "/lesson/" + topic.id}>
                  {topic.correct === topic.count ? "Strength · Revisit" : "Review lesson"} →
                </Link>
              </div>
              <Bar value={(100 * topic.correct) / topic.count} tone={topic.correct === topic.count ? "ok" : "accent"} />
            </div>
          ))}
        </section>
        <h2 className="text-lg font-semibold">Question review</h2>
        <div className="divide-y rounded-xl border bg-panel">
          {results.map(({ q, answer, passed }, i) => (
            <details key={q.id} className="p-4">
              <summary className="cursor-pointer text-sm font-medium">
                <span className={passed ? "text-ok" : "text-warn"}>{passed ? "Correct" : "Review"}</span> · {i + 1}.{" "}
                {q.title}
              </summary>
              <div className="mt-4 space-y-4">
                <Markdown>{q.lab?.task ?? q.quiz!.question}</Markdown>
                {q.lab ? (
                  <>
                    <Checks q={q} answer={answer} />
                    <Solution q={q} />
                  </>
                ) : (
                  <Choice choice={choice(q, answer, true)} value={answer.selected} passed={passed} />
                )}
                <ButtonLink size="sm" to={base + "/q/" + q.id}>
                  Practise again
                </ButtonLink>
              </div>
            </details>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink variant="primary" to={base}>
            Back to course
          </ButtonLink>
          <Button onClick={start}>Start another exam</Button>
        </div>
      </div>
    </main>
  );
}
