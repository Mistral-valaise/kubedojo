import { useId, useState } from "react";
import { ArrowDown, ArrowRight, Check, CircleCheck, CircleX, ExternalLink, Waypoints } from "lucide-react";
import { t } from "../i18n";
import type { Lessons, Material } from "./material";
import { linux } from "./linux";
import { cka } from "./cka";
import { ckad } from "./ckad";
import { kcna } from "./kcna";
import { kcsa } from "./kcsa";
import { cks } from "./cks";

export const concepts: Record<string, Lessons> = { linux, kcna, ckad, cka, kcsa, cks };

export function Concept({ track, domain }: { track: string; domain: string }) {
  const item = Object.hasOwn(concepts, track) && Object.hasOwn(concepts[track], domain)
    ? concepts[track][domain] : null;
  return item && <Walkthrough key={track + "/" + domain} item={item} />;
}

function Walkthrough({ item }: { item: Material }) {
  const title = useId();
  const [selected, select] = useState(0);
  const [answer, choose] = useState<number>();
  const right = answer === item.correct;

  function node(index: number) {
    const [Icon, label, value] = item.nodes[index];
    const active = selected === index;
    return (
      <button type="button" aria-pressed={active} onClick={() => select(index)}
        className={"relative flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl border p-2.5 shadow-sm motion-safe:transition-colors " +
          (item.layout === "flow" ? "@md:flex-col @md:text-center " : "flex-col @md:flex-row ") +
          (active ? "border-accent bg-accent-soft text-accent" : "bg-panel hover:border-accent")}>
        <Icon className={"size-5 shrink-0 " + (active ? "text-accent" : "text-muted")} aria-hidden />
        <span className="min-w-0 text-center wrap-anywhere">
          <span className="block text-sm font-semibold">{label}</span>
          <code className="block text-label text-muted">{value}</code>
        </span>
        {active && <Check className="absolute top-1 right-1 size-3.5" aria-hidden />}
      </button>
    );
  }

  return (
    <section aria-labelledby={title} className="@container mt-5 min-w-0 rounded-2xl border bg-panel shadow-card wrap-anywhere">
      <div className="px-4 pt-4 @md:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-label text-accent">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Waypoints className="size-4" aria-hidden />{t("Interactive example")}
          </span>
          <a className="inline-flex items-center gap-1 underline-offset-2 hover:underline"
            href={item.source[1]} target="_blank" rel="noopener noreferrer">
            {item.source[0]} <ExternalLink className="size-3.5 shrink-0" aria-hidden />
          </a>
        </div>
        <h2 id={title} className="mt-2 text-lg font-semibold tracking-tight">{item.title}</h2>
        <p className="mt-1 text-body text-muted">{item.summary}</p>
      </div>
      <figure className="m-4 overflow-hidden rounded-xl border bg-bg @md:mx-5">
        <figcaption className="pt-3 text-center text-label text-muted">
          {t("Select a part to explore it.")}
          <span className="sr-only">
            {item.layout === "flow" && t("The three steps run in order.")}
            {item.layout === "split" && t("The first item branches into the next two.")}
            {item.layout === "join" && t("The first two items lead to the third.")}
            {item.rightBlocked && t(" The second branch is blocked.")}
          </span>
        </figcaption>
        <div className="px-3 py-4 @md:px-5"
          style={{ backgroundImage: "radial-gradient(var(--line) 1px, transparent 1px)", backgroundSize: "16px 16px" }}>
          {item.layout === "flow" ? (
            <div className="flex flex-col gap-1 @md:flex-row @md:gap-2">
              {node(0)}<Arrow />{node(1)}<Arrow />{node(2)}
            </div>
          ) : item.layout === "split" ? (
            <>
              <div className="mx-auto flex w-1/2">{node(0)}</div>
              <Fork rightBlocked={item.rightBlocked} />
              <div className="flex gap-3">{node(1)}{node(2)}</div>
            </>
          ) : (
            <>
              <div className="flex gap-3">{node(0)}{node(1)}</div>
              <Fork join rightBlocked={item.rightBlocked} />
              <div className="mx-auto flex w-1/2">{node(2)}</div>
            </>
          )}
        </div>
        <div className="border-t bg-panel px-3 py-3 @md:px-4">
          <p aria-live="polite" aria-atomic="true" className="text-sm leading-relaxed">
            <strong className="mr-2 font-semibold text-accent">{item.nodes[selected][1]}</strong>
            {item.nodes[selected][3]}
          </p>
          <pre className="mt-2 rounded-lg bg-code px-3 py-2 text-label leading-relaxed whitespace-pre-wrap"><code>{item.example}</code></pre>
        </div>
      </figure>
      <fieldset className="min-w-0 px-4 pb-4 @md:px-5">
        <legend className="text-sm font-semibold">{item.question}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {item.options.map((option, i) => (
            <button type="button" key={option} onClick={() => choose(i)} aria-pressed={answer === i}
              className={"min-h-10 rounded-lg border px-3 py-2 text-sm font-medium " +
                (answer !== i ? "hover:border-accent" : right ? "border-ok bg-ok-soft text-ok" : "border-bad bg-bad-soft text-bad")}>
              {option}
            </button>
          ))}
        </div>
        <div role="status">
          {answer !== undefined && (
            <p className="mt-2 flex gap-1.5 text-sm leading-relaxed">
              {right ? <CircleCheck className="mt-1 size-4 shrink-0 text-ok" aria-hidden />
                : <CircleX className="mt-1 size-4 shrink-0 text-bad" aria-hidden />}
              <span><strong>{right ? t("Correct.") : t("Try again.")}</strong> {item.why}</span>
            </p>
          )}
        </div>
      </fieldset>
    </section>
  );
}

function Arrow() {
  return (
    <span className="self-center text-muted" aria-hidden>
      <ArrowRight className="hidden size-5 @md:block" />
      <ArrowDown className="size-5 @md:hidden" />
    </span>
  );
}

function Fork({ join = false, rightBlocked }: { join?: boolean; rightBlocked?: boolean }) {
  return (
    <div className="relative h-8 text-muted" aria-hidden>
      <svg className={"size-full " + (join ? "rotate-180" : "")} viewBox="0 0 100 32" preserveAspectRatio="none">
        <path d="M50 0V14 M25 32V20Q25 14 27 14H73Q75 14 75 20V32" fill="none" stroke="currentColor"
          strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>
      {(join ? ["left-1/2"] : rightBlocked ? ["left-1/4"] : ["left-1/4", "left-3/4"]).map((offset) => (
        <ArrowDown key={offset} className={"absolute bottom-0 size-4 -translate-x-1/2 " + offset} />
      ))}
      {rightBlocked && <CircleX className={"absolute left-3/4 size-4 -translate-x-1/2 rounded-full bg-bg text-bad " +
        (join ? "top-0" : "bottom-0")} />}
    </div>
  );
}
