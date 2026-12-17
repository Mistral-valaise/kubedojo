import { useEffect, useState } from "react";
import { Activity, Check, CloudOff, Copy, Flame, History, Layers, RefreshCw, ShieldCheck, Siren } from "lucide-react";
import { Page, Button, Card, Input, Bar, Badge } from "../../components/ui";
import { fmtDuration, useMediaQuery } from "../../hooks";
import {
  act,
  actions,
  advance,
  degradedEdges,
  finished,
  healthyRoutes,
  podReplicas,
  reasons,
  routes,
  services,
  shiftGrade,
  start,
  type Shift,
} from "./shift";
import "./game.css";

const bestKey = "kubedojo.academy.oncall.best";
const icons = [RefreshCw, Layers, History, CloudOff];
const coords = [
  [8, 50],
  [28, 50],
  [49, 16],
  [49, 50],
  [49, 84],
  [72, 16],
  [92, 50],
  [72, 84],
];
const edges = [...new Set(routes.flatMap((path) => path.slice(1).map((b, i) => path[i] * 10 + b)))];

function Network({ s, select }: { s: Shift; select: (i: number) => void }) {
  const mobile = useMediaQuery("(max-width: 600px)");
  const pos = coords.map(([x, y]) => (mobile ? [y, x] : [x, y]));
  const down = (i: number) => s.faults.some((f) => f.node === i);
  const degraded = degradedEdges(s);
  return (
    <div className={"network " + (s.paused ? "paused" : "")} aria-label="Live service map">
      <svg aria-hidden className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        {edges.map((edge) => {
          const a = Math.floor(edge / 10),
            b = edge % 10;
          const directFault = down(a) || down(b);
          const routeDegraded = !directFault && degraded.has(edge);
          const edgeClass = directFault ? "faulted" : routeDegraded ? "degraded" : "healthy";
          return (
            <line
              key={edge}
              className={edgeClass}
              x1={pos[a][0]}
              y1={pos[a][1]}
              x2={pos[b][0]}
              y2={pos[b][1]}
              vectorEffect="non-scaling-stroke"
              stroke={directFault ? "var(--bad)" : routeDegraded ? "var(--warn)" : "var(--ok)"}
              strokeWidth={directFault ? "2.4" : "2"}
            />
          );
        })}
      </svg>
      {services.map((name, i) => {
        const pods = podReplicas(s, i);
        const isDown = down(i);
        const nodeClass =
          "node" +
          (isDown ? " fault" : "") +
          (pods.state === "saturated" ? " saturated" : "") +
          (pods.state === "recovered" ? " recovered" : "");
        return (
          <button
            type="button"
            className={nodeClass}
            key={name}
            style={{ left: pos[i][0] + "%", top: pos[i][1] + "%" }}
            aria-pressed={i === s.selected}
            aria-label={name + (isDown ? " incident" : " healthy")}
            disabled={!isDown || s.paused}
            onClick={() => select(i)}
          >
            <span className="node-box">
              <em>{isDown ? "!" : "✓"}</em>
              <i className="pods" aria-hidden>
                {Array.from({ length: pods.total }, (_, p) => (
                  <u
                    key={p}
                    className={
                      "pod-dot " +
                      (pods.state === "saturated"
                        ? "warn"
                        : p < pods.ready
                          ? "ok"
                          : "bad")
                    }
                  />
                ))}
              </i>
            </span>
            <b>{name}</b>
          </button>
        );
      })}
    </div>
  );
}

export default function OnCall() {
  const [name, setName] = useState("");
  const [s, set] = useState(start);
  const [playing, play] = useState(false);
  const [copied, setCopied] = useState(false);
  const [best, record] = useState(() => {
    try {
      return Number(localStorage.getItem(bestKey)) || 0;
    } catch {
      return 0;
    }
  });
  const end = finished(s),
    active = playing && !end;
  const fault = s.faults.find((f) => f.node === s.selected);
  const healthy = healthyRoutes(s);
  const rank = shiftGrade(s);
  const availability = s.elapsed > 0 ? ((100 * s.good) / s.elapsed).toFixed(1) : "100.0";
  const mttr = s.history.length
    ? (s.history.reduce((a, f) => a + f.seconds, 0) / s.history.length).toFixed(1) + "s"
    : "—";
  const pause = () => set((x) => ({ ...x, paused: !x.paused }));
  useEffect(() => {
    if (!active) return;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now(),
        dt = (now - last) / 1000;
      last = now;
      const entropy = [Math.random(), Math.random(), Math.random()];
      set((x) => {
        let i = 0;
        return advance(x, dt, () => entropy[i++]);
      });
    }, 150);
    function key(e: KeyboardEvent) {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key === " ") {
        e.preventDefault();
        pause();
      }
      if (/^[1-4]$/.test(e.key)) set((x) => act(x, Number(e.key) - 1));
      if (e.key.toLowerCase() === "n")
        set((x) => ({
          ...x,
          selected: x.faults[(x.faults.findIndex((f) => f.node === x.selected) + 1) % x.faults.length]?.node ?? -1,
        }));
    }
    function hide() {
      if (document.hidden) set((x) => ({ ...x, paused: true }));
    }
    window.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", hide);
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [active]);
  useEffect(() => {
    if (end && s.points > best) {
      record(s.points);
      try {
        localStorage.setItem(bestKey, String(s.points));
      } catch {
        /* session only */
      }
    }
  }, [end, s.points, best]);
  const launch = () => {
    set(start());
    setCopied(false);
    play(true);
  };
  const copySummary = async () => {
    const player = name.trim() || "Anonymous";
    const summary = [
      `kubedojo Academy · On Call Shift (${player})`,
      `Grade ${rank.grade} (${rank.label}) · Score ${s.points}`,
      `${s.history.length} recovered · ${s.faults.length} unresolved · ${availability}% availability · MTTR ${mttr}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <Page crumbs={[{ label: "On Call" }]}>
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="flex items-center gap-3 text-title font-bold">
            <Siren className="text-accent" />
            On Call
          </h1>
          {active ? (
            <Button onClick={pause}>{s.paused ? "Resume" : "Pause"}</Button>
          ) : (
            <Badge>Personal best · {best}</Badge>
          )}
        </div>
        {!playing ? (
          <div className="grid items-center gap-6 lg:grid-cols-[2fr_3fr]">
            <div className="space-y-4">
              <h2 className="text-3xl font-semibold">Keep the cluster alive</h2>
              <p className="text-muted">
                Three minutes on duty. Select an alert, read the log and recover the service before your error budget
                runs out. More incidents arrive as the shift goes on.
              </p>
              <ul className="space-y-1 text-sm">
                {["Stuck pod", "Traffic surge", "Bad release", "Zone outage"].map((x, i) => (
                  <li key={x}>
                    {x} → <strong>{actions[i]}</strong>
                  </li>
                ))}
              </ul>
              <label className="block text-sm">
                Nickname (optional)
                <Input
                  className="mt-1"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Anonymous"
                  maxLength={24}
                />
              </label>
              <Button size="lg" variant="primary" onClick={launch}>
                Start shift
              </Button>
              <p className="text-xs text-muted">No account. Only your best score is saved on this device.</p>
            </div>
            <Network s={s} select={() => {}} />
          </div>
        ) : (
          <>
            <div className="hud-grid">
              <div className="hud-item">
                <span className="hud-label">On duty</span>
                <b className="truncate">{name.trim() || "Anonymous"}</b>
              </div>
              <div className="hud-item">
                <span className="hud-label">Remaining</span>
                <b className="font-mono tabular-nums">{fmtDuration(Math.ceil(180 - s.elapsed))}</b>
              </div>
              <div className="hud-item">
                <span className="hud-label">Routes</span>
                <b className={"font-mono tabular-nums " + (healthy === routes.length ? "text-ok" : healthy <= 2 ? "text-bad" : "text-warn")}>
                  {healthy}/{routes.length} healthy
                </b>
              </div>
              <div className="hud-item">
                <span className="hud-label">Budget</span>
                <b className={"font-mono tabular-nums " + (s.budget < 25 ? "text-bad" : s.budget < 55 ? "text-warn" : "text-ok")}>
                  {Math.ceil(s.budget)}%
                </b>
              </div>
              <div className="hud-item">
                <span className="hud-label">Score</span>
                <b className="font-mono tabular-nums">{s.points}</b>
              </div>
              <div className="hud-item">
                <span className="hud-label">Streak</span>
                <b className="inline-flex items-center gap-1 font-mono tabular-nums">
                  {s.streak >= 3 && <Flame className="size-3.5 text-warn" aria-hidden />}
                  {s.streak}
                </b>
              </div>
            </div>
            <Bar value={s.budget} tone={s.budget < 25 ? "bad" : "ok"} />
            {end ? (
              <Card padded className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-2xl font-bold">{s.budget > 0 ? "Shift survived" : "Error budget exhausted"}</h2>
                    <p className="text-sm text-muted">
                      {name.trim() || "Anonymous"} · Final score {s.points}
                    </p>
                  </div>
                  <Badge tone={rank.grade === "F" ? "bad" : rank.grade === "C" ? "warn" : "ok"}>
                    Grade {rank.grade} · {rank.label}
                  </Badge>
                </div>
                <p>
                  {s.history.length} recovered · {s.faults.length} unresolved · {availability}% route availability ·
                  Mean recovery {mttr}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={launch} variant="primary">
                    Start another shift
                  </Button>
                  <Button onClick={() => play(false)}>Change player</Button>
                  <Button onClick={() => void copySummary()}>
                    {copied ? <Check className="size-4 text-ok" /> : <Copy className="size-4" />}
                    {copied ? "Copied summary" : "Copy summary"}
                  </Button>
                </div>
                <h3 className="font-semibold">Postmortem timeline</h3>
                {[...s.history, ...s.faults]
                  .sort((a, b) => a.at - b.at)
                  .map((f) => (
                    <details key={f.node + "-" + f.at} className="border-t py-2 text-sm">
                      <summary className="cursor-pointer">
                        {fmtDuration(f.at)} · {services[f.node]} · {actions[f.fix]} ·{" "}
                        {"seconds" in f ? Number(f.seconds).toFixed(1) + "s" : "Unresolved"}
                      </summary>
                      <p className="mt-2 text-muted">
                        {f.log}. {reasons[f.fix]}
                      </p>
                    </details>
                  ))}
              </Card>
            ) : (
              <>
                <Network s={s} select={(i) => set((x) => ({ ...x, selected: i }))} />
                <div className="incident-queue" aria-label="Active incidents">
                  {s.faults.length === 0 ? (
                    <span className="queue-calm">
                      <ShieldCheck className="size-4 text-ok" aria-hidden />
                      All 8 services healthy · monitoring live traffic
                    </span>
                  ) : (
                    s.faults.map((f) => (
                      <button
                        type="button"
                        key={f.node + "-" + f.at}
                        className="queue-chip"
                        aria-pressed={f.node === s.selected}
                        disabled={s.paused}
                        onClick={() => set((x) => ({ ...x, selected: f.node }))}
                      >
                        <Siren className="size-3.5 shrink-0" aria-hidden />
                        <span>{services[f.node]}</span>
                        <small className="font-mono">{Math.max(0, Math.floor(s.elapsed - f.at))}s</small>
                      </button>
                    ))
                  )}
                </div>
                <Card className="space-y-1 p-4">
                  <div aria-live="polite">
                    <b className="flex items-center gap-2">
                      <Activity className="size-4" />
                      {s.paused ? "Paused" : fault ? services[fault.node] + " · incident" : "All systems healthy"}
                    </b>
                    {!s.paused && (
                      <>
                        <p className="font-mono text-sm">{fault?.log}</p>
                        <p className="text-sm text-muted">{s.message}</p>
                      </>
                    )}
                  </div>
                  {s.locked > s.elapsed && (
                    <p className="text-sm font-medium text-warn">
                      Controls locked for {(s.locked - s.elapsed).toFixed(1)}s
                    </p>
                  )}
                </Card>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {actions.map((label, i) => {
                    const Icon = icons[i];
                    return (
                      <Button
                        size="lg"
                        key={label}
                        disabled={!fault || s.paused || s.locked > s.elapsed}
                        onClick={() => set((x) => act(x, i))}
                      >
                        <Icon className="size-4" />
                        {i + 1}. {label}
                      </Button>
                    );
                  })}
                </div>
                <p className="text-sm text-muted">
                  1–4 to act · N for next incident · Space to pause. A wrong action locks controls for 2.5 seconds.
                </p>
              </>
            )}
          </>
        )}
      </div>
    </Page>
  );
}
