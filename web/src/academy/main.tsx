import { useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from "react-router";
import { BookOpen, Check, Gamepad2, Laptop, Timer } from "lucide-react";
import "../styles.css";
import { Button, ButtonLink, Card, ErrorBoundary, Modal, Page } from "../components/ui";
import { PathSection } from "../components/PathSection";
import { Footer } from "../components/Footer";
import { Headline, TrackCard } from "../pages/Home";
import { TrackView } from "../pages/Track";
import { LessonView } from "../pages/Lesson";
import { project } from "../project";
import { assemble, type Catalog, type Track } from "./catalog";
import { labs } from "./sim";
import { Practice, Exam, examStatus } from "./work";
import { progress, restore, key } from "./progress";
import OnCall from "./game/OnCall";

const [data] = Object.values(import.meta.glob<Catalog>("./catalog.generated.json", { eager: true, import: "default" }));
const tracks = assemble(data, labs);

function LocalLabs({ track }: { track: Track }) {
  if (!track.local.length) return null;
  return (
    <details className="mt-8 rounded-2xl border bg-panel p-5">
      <summary className="cursor-pointer font-semibold">
        More labs with kubedojo · {track.local.length} local exercises
      </summary>
      <p className="my-4 text-sm text-muted">
        These extra exercises use real environments and do not affect your Academy progress. Install Docker and kind,
        then{" "}
        <a className="text-accent underline" href={project.repository + "#quick-start"}>
          download kubedojo
        </a>
        . Run <code>kubedojo up</code> on your computer before opening a lab.
      </p>
      {track.local.map((q) => (
        <a
          target="_blank"
          rel="noopener noreferrer"
          key={q.id}
          href={"http://127.0.0.1:4400/t/" + track.id + "/q/" + q.id}
          className="flex items-center gap-3 border-t py-3 text-sm hover:text-accent"
        >
          <Laptop className="size-4 shrink-0" />
          {q.title}
          <span className="ml-auto whitespace-nowrap text-muted">{q.minutes} min</span>
        </a>
      ))}
    </details>
  );
}

function Course({ saved, mark }: { saved: ReturnType<typeof restore>; mark: (id: string) => void }) {
  const { track: id, domain, qid } = useParams();
  const tr = tracks.find((t) => t.id === id);
  const done = useCallback((q: string) => mark(id + "/q/" + q), [mark, id]);
  const { pathname } = useLocation();
  if (!tr) return <Navigate to="/" replace />;
  const base = "/t/" + tr.id;
  const pr = progress(tr, saved.completed);
  if (domain) {
    if (!tr.domains.some((d) => d.id === domain)) return <Navigate to={base} replace />;
    const slug = tr.id + "/" + domain,
      complete = saved.completed.includes(slug);
    return (
      <LessonView key={slug} tr={tr} domain={domain} markdown={tr.lessons[domain]} progress={pr}>
        <div className="p-3">
          <Button
            className="w-full"
            variant={complete ? "ok" : "primary"}
            disabled={complete}
            onClick={() => mark(slug)}
          >
            <Check className="size-4" />
            {complete ? "Lesson complete" : "Mark lesson complete"}
          </Button>
        </div>
      </LessonView>
    );
  }
  if (qid || pathname.endsWith("/exam"))
    return (
      <div key={pathname} className="flex h-dvh flex-col">
        {qid ? <Practice id={qid} track={tr} done={done} /> : <Exam track={tr} done={done} />}
        <Footer compact />
      </div>
    );
  const next = tr.domains.find((d) => !saved.completed.includes(tr.id + "/" + d.id)) ?? tr.domains[0];
  const q = tr.questions.find((q) => !pr.questions[q.id]) ?? tr.questions[0];
  return (
    <TrackView
      tr={tr}
      pr={pr}
      actions={
        <>
          <Card padded className="flex flex-col justify-between gap-4">
            <h2 className="flex items-center gap-2 font-semibold">
              <BookOpen className="size-5 text-accent" />
              Learn &amp; practice
            </h2>
            <p className="text-muted">
              {next.title} · {next.summary}
            </p>
            <div className="flex flex-wrap gap-2">
              <ButtonLink to={base + "/lesson/" + next.id} variant="primary">
                Open lesson
              </ButtonLink>
              <ButtonLink to={base + "/q/" + q.id}>Practice</ButtonLink>
            </div>
          </Card>
          <Card padded className="space-y-4">
            <h2 className="flex items-center gap-2 font-semibold">
              <Timer className="size-5 text-accent" />
              Short exam
            </h2>
            <p className="text-sm text-muted">
              {tr.exam.questions} {q.quiz ? "questions" : "labs"} · {tr.exam.durationMinutes} min · Pass at{" "}
              {tr.passPercent}%
            </p>
            <ButtonLink className="w-full" to={base + "/exam"}>
              {{ start: "Start short exam", resume: "Resume exam", report: "Review report" }[examStatus(tr)]}
            </ButtonLink>
          </Card>
        </>
      }
    >
      <LocalLabs track={tr} />
    </TrackView>
  );
}

function Academy() {
  const [saved, set] = useState(restore);
  const [reset, confirmReset] = useState(false);
  const [temporary, warn] = useState(false);
  const { pathname } = useLocation();
  const mark = useCallback(
    (id: string) => set((old) => (old.completed.includes(id) ? old : { ...old, completed: [...old.completed, id] })),
    [],
  );
  useEffect(() => {
    window.scrollTo(0, 0);
    const lesson = pathname.match(/^\/t\/([\w-]+)\/lesson\/([\w-]+)$/);
    if (lesson) set((old) => ({ ...old, lastLesson: lesson[1] + "/" + lesson[2] }));
  }, [pathname]);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(saved));
    } catch {
      warn(true);
    }
  }, [saved]);
  const results = Object.fromEntries(tracks.map((tr) => [tr.id, progress(tr, saved.completed)]));
  const [last, domain] = saved.lastLesson.split("/");
  const resume = tracks.find((t) => t.id === last && t.domains.some((d) => d.id === domain));
  const course = <Course saved={saved} mark={mark} />;
  return (
    <>
      {temporary && (
        <div role="status" className="bg-warn-soft p-2 text-center text-warn">
          Storage unavailable. Progress is temporary.
        </div>
      )}
      <Routes>
        <Route
          path="/"
          element={
            <Page>
              <section className="grid items-center gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-10">
                <div className="flex min-w-0 flex-col gap-5">
                  <Headline />
                  <p className="max-w-[56ch] text-lg leading-relaxed text-muted">
                    Explore a diagram, fix a broken deployment and test yourself against the clock. Practice runs in a
                    simulated terminal in your browser.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {resume ? (
                      <ButtonLink size="lg" variant="primary" to={"/t/" + last + "/lesson/" + domain}>
                        Continue with {resume.short}
                      </ButtonLink>
                    ) : (
                      <Button
                        size="lg"
                        variant="primary"
                        onClick={() => document.getElementById("tracks")?.scrollIntoView()}
                      >
                        Browse all tracks
                      </Button>
                    )}
                    <ButtonLink size="lg" to="/on-call">
                      <Gamepad2 className="size-5 text-accent" />
                      Play On Call
                    </ButtonLink>
                  </div>
                </div>
                <PathSection
                  path={data.path}
                  tracks={tracks}
                  progress={results}
                  shortPassed={saved.completed.filter((x) => x.endsWith("/q/exam")).map((x) => x.split("/")[0])}
                />
              </section>
              <h2 className="mb-5 mt-10 scroll-mt-20 text-title font-semibold" id="tracks">
                Tracks <span className="ml-2 text-sm font-normal text-muted">6 tracks</span>
              </h2>
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {tracks.map((t) => (
                  <TrackCard key={t.id} track={t} progress={results[t.id]} />
                ))}
              </div>
            </Page>
          }
        />
        <Route
          path="/settings"
          element={
            <Page crumbs={[{ label: "Settings" }]}>
              <div className="mx-auto max-w-2xl space-y-5">
                <h1 className="text-3xl font-semibold">Settings</h1>
                <Card padded>Use the theme button in the header to switch between light and dark.</Card>
                <Card padded className="space-y-4">
                  <h2 className="font-semibold">Browser progress</h2>
                  <p>
                    Lessons, exercises and exams are saved on this device. The practice assistant uses built-in
                    explanations. No account or API key is needed.
                  </p>
                  <Button onClick={() => confirmReset(true)}>Reset progress</Button>
                  {reset && (
                    <Modal title="Reset Academy progress?" onClose={() => confirmReset(false)}>
                      <p className="mb-5">This erases your lessons, lab sessions and exam reports on this device.</p>
                      <Button
                        variant="danger"
                        onClick={() => {
                          try {
                            for (const k of Object.keys(localStorage))
                              if (/^kubedojo\.academy\.(exam|practice)\.v1\./.test(k)) localStorage.removeItem(k);
                          } catch {
                            warn(true);
                          }
                          set({ lastLesson: "", completed: [] });
                          confirmReset(false);
                        }}
                      >
                        Erase progress
                      </Button>
                    </Modal>
                  )}
                </Card>
              </div>
            </Page>
          }
        />
        <Route path="/on-call" element={<OnCall />} />
        {["/t/:track", "/t/:track/lesson/:domain", "/t/:track/q/:qid", "/t/:track/exam"].map((path) => (
          <Route key={path} path={path} element={course} />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
let theme = "dark";
try {
  theme = localStorage.getItem("kubedojo.theme") || localStorage.getItem("kubedojo_academy_theme_v1") || theme;
} catch {
  /* private session */
}
document.documentElement.dataset.theme = theme;
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <ErrorBoundary>
      <Academy />
    </ErrorBoundary>
  </BrowserRouter>,
);
