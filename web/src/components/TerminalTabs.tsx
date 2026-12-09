import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Plus, Search, SquareTerminal, X } from "lucide-react";
import { useConfig } from "../config";
import { t } from "../i18n";
import {
  DEFAULT_FONT_SIZE, FONT_SIZE_STEP, MAX_FONT_SIZE, MIN_FONT_SIZE, Terminal,
  clampFontSize, loadTerminalFontSize, saveTerminalFontSize, searchShortcutLabel, shortcutModifiers,
  type TerminalHandle, type TerminalShortcut,
} from "./Terminal";
import { cx } from "./ui";

/** Used until the server's limit is known, and when it cannot be fetched. */
export const DEFAULT_MAX_TERMINALS = 4;

interface Tab { id: number; label: string }

const first: Tab = { id: 1, label: "Terminal 1" };

/**
 * Terminal area with tabs. Every tab is an independent shell in the same
 * sandbox, so one can run `watch` or follow logs while another one works.
 *
 * All tabs stay mounted: a background tab keeps its WebSocket, its shell and
 * its scrollback, and keeps receiving output. It is hidden with `visibility`,
 * not `display`, so that it keeps its size and is resized together with the
 * visible one. Closing a tab unmounts its Terminal, which closes the WebSocket
 * and ends the shell; unmounting this component (navigation, exam finished)
 * does that for all of them.
 */
export function TerminalTabs(props: { sessionId: string; max?: number }) {
  // A different sandbox starts over with a single terminal.
  return <Tabs key={props.sessionId} {...props} />;
}

function Tabs({ sessionId, max: maxProp }: { sessionId: string; max?: number }) {
  const [tabs, setTabs] = useState<Tab[]>([first]);
  const [active, setActive] = useState(first.id);
  const [fontSize, setFontSize] = useState<number>(loadTerminalFontSize);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<boolean | null>(null);
  const nextId = useRef(first.id + 1);
  const tabRefs = useRef(new Map<number, HTMLButtonElement>());
  const termRefs = useRef(new Map<number, TerminalHandle>());
  const searchInput = useRef<HTMLInputElement>(null);

  // The limit of the server counts unless the caller sets one.
  const config = useConfig(maxProp === undefined);
  const limit = maxProp ?? (config && config.maxTerminals > 0 ? config.maxTerminals : DEFAULT_MAX_TERMINALS);

  const full = tabs.length >= limit;

  const updateFontSize = useCallback((next: number) => {
    const clamped = clampFontSize(next);
    setFontSize(clamped);
    saveTerminalFontSize(clamped);
  }, []);

  const activeHandle = useCallback(() => termRefs.current.get(active), [active]);

  const openSearch = useCallback(() => {
    setSearchOpen(true);
    requestAnimationFrame(() => {
      searchInput.current?.focus();
      searchInput.current?.select();
    });
  }, []);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    setFound(null);
    activeHandle()?.clearSearch();
    activeHandle()?.focus();
  }, [activeHandle]);

  useEffect(() => {
    if (searchOpen) searchInput.current?.focus();
  }, [searchOpen]);

  const runSearch = useCallback((term: string, direction: "next" | "prev", incremental = false) => {
    if (!term) {
      activeHandle()?.clearSearch();
      setFound(null);
      return;
    }
    const ok = direction === "next"
      ? (activeHandle()?.findNext(term, incremental ? { incremental: true } : undefined) ?? false)
      : (activeHandle()?.findPrevious(term) ?? false);
    setFound(ok);
  }, [activeHandle]);

  const add = useCallback(() => {
    if (tabs.length >= limit) return;
    const id = nextId.current++;
    setTabs([...tabs, { id, label: `Terminal ${id}` }]);
    setActive(id);
  }, [tabs, limit]);

  const close = useCallback((id: number) => {
    const i = tabs.findIndex((x) => x.id === id);
    if (i < 0 || tabs.length <= 1) return; // there is always one terminal
    const next = tabs.filter((x) => x.id !== id);
    setTabs(next);
    // Closing the visible tab shows its neighbour; closing another one changes nothing.
    if (active === id) setActive(next[Math.min(i, next.length - 1)].id);
  }, [tabs, active]);

  const step = useCallback((delta: number) => {
    const i = tabs.findIndex((x) => x.id === active);
    setActive(tabs[(i + delta + tabs.length) % tabs.length].id);
  }, [tabs, active]);

  const onShortcut = useCallback((s: TerminalShortcut) => {
    if (s === "new") add();
    else if (s === "close") close(active);
    else if (s === "next") step(1);
    else if (s === "previous") step(-1);
    else if (s === "find") openSearch();
    else if (tabs[s.select - 1]) setActive(tabs[s.select - 1].id);
  }, [add, close, step, openSearch, active, tabs]);

  // Arrow keys move between tabs when the tab bar has the focus (WAI-ARIA tabs).
  const onTabKey = (ev: React.KeyboardEvent, i: number) => {
    const to = ev.key === "ArrowRight" ? i + 1 : ev.key === "ArrowLeft" ? i - 1 : ev.key === "Home" ? 0 : ev.key === "End" ? tabs.length - 1 : null;
    if (to === null) return;
    ev.preventDefault();
    const tab = tabs[(to + tabs.length) % tabs.length];
    setActive(tab.id);
    tabRefs.current.get(tab.id)?.focus();
  };

  const toolBtn = "flex h-8 shrink-0 items-center justify-center rounded-lg px-2 text-xs font-medium text-term-muted hover:bg-term-line hover:text-term-text disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-term-muted";

  return (
    <div className="term-surface flex h-full w-full flex-col bg-term">
      <div className="flex h-11 shrink-0 items-center gap-1 border-b border-term-line px-1.5 text-label font-medium text-term-muted">
        <div role="tablist" aria-label={t("Terminals")} className="flex min-w-0 items-center gap-1 overflow-x-auto p-0.5">
          {tabs.map((tab, i) => {
            const selected = tab.id === active;
            return (
              // The tab and its close button are one pill; the selected one is filled.
              <div key={tab.id} className={cx("flex h-9 shrink-0 items-stretch rounded-lg transition-colors",
                selected ? "bg-term-line text-term-text" : "hover:bg-term-line/60 hover:text-term-text")}>
                <button
                  ref={(el) => { if (el) tabRefs.current.set(tab.id, el); else tabRefs.current.delete(tab.id); }}
                  role="tab" id={`terminal-tab-${tab.id}`} aria-selected={selected} aria-controls={`terminal-panel-${tab.id}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActive(tab.id)} onKeyDown={(ev) => onTabKey(ev, i)}
                  className={cx("flex items-center gap-1.5 rounded-lg pl-3", tabs.length > 1 ? "pr-1.5" : "pr-3")}
                >
                  <SquareTerminal className="size-3.5" aria-hidden />
                  <span className="whitespace-nowrap">{tab.label}</span>
                </button>
                {tabs.length > 1 && (
                  <button
                    onClick={() => close(tab.id)}
                    aria-label={t("Close {name}", { name: tab.label })} title={t("Close {name}", { name: tab.label })}
                    className="mr-1 flex size-7 items-center justify-center self-center rounded-md text-term-muted hover:bg-term hover:text-term-text"
                  >
                    <X className="size-3.5" aria-hidden />
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <button
          onClick={add} disabled={full}
          aria-label={t("New terminal")}
          title={full
            ? t("At most {n} terminals can be open. Close one to open another.", { n: limit })
            : t("New terminal ({keys}+T)", { keys: shortcutModifiers() })}
          className="flex size-9 shrink-0 items-center justify-center rounded-lg hover:bg-term-line hover:text-term-text disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-term-muted"
        >
          <Plus className="size-4" aria-hidden />
        </button>
        <div className="ml-auto flex shrink-0 items-center gap-1">
          <div role="group" aria-label={t("Terminal font size")} className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => updateFontSize(fontSize - FONT_SIZE_STEP)}
              disabled={fontSize <= MIN_FONT_SIZE}
              aria-label={t("Decrease terminal font size")}
              title={t("Decrease terminal font size")}
              className={toolBtn}
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => updateFontSize(DEFAULT_FONT_SIZE)}
              disabled={fontSize === DEFAULT_FONT_SIZE}
              aria-label={t("Reset terminal font size")}
              title={t("Reset font size to default ({size}px)", { size: DEFAULT_FONT_SIZE })}
              className={cx(toolBtn, "tabular-nums")}
            >
              {fontSize}px
            </button>
            <button
              type="button"
              onClick={() => updateFontSize(fontSize + FONT_SIZE_STEP)}
              disabled={fontSize >= MAX_FONT_SIZE}
              aria-label={t("Increase terminal font size")}
              title={t("Increase terminal font size")}
              className={toolBtn}
            >
              A+
            </button>
          </div>
          <button
            type="button"
            onClick={() => (searchOpen ? closeSearch() : openSearch())}
            aria-label={t("Search terminal")}
            aria-expanded={searchOpen}
            title={t("Search terminal ({keys})", { keys: searchShortcutLabel() })}
            className={cx("flex size-9 shrink-0 items-center justify-center rounded-lg hover:bg-term-line hover:text-term-text",
              searchOpen && "bg-term-line text-term-accent")}
          >
            <Search className="size-4" aria-hidden />
          </button>
        </div>
      </div>
      {searchOpen && (
        <div role="search" aria-label={t("Search terminal")} className="flex shrink-0 items-center gap-1.5 border-b border-term-line bg-term px-2 py-1.5 text-label text-term-text">
          <input
            ref={searchInput}
            type="search"
            value={query}
            onChange={(e) => {
              const v = e.target.value;
              setQuery(v);
              runSearch(v, "next", true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") { e.preventDefault(); closeSearch(); }
              else if (e.key === "Enter") { e.preventDefault(); runSearch(query, e.shiftKey ? "prev" : "next"); }
            }}
            aria-label={t("Find in terminal")}
            placeholder={t("Find in terminal…")}
            className="h-8 min-w-0 flex-1 rounded-md border border-term-line bg-term px-2.5 text-label text-term-text placeholder:text-term-muted focus-visible:border-term-accent"
          />
          <span role="status" aria-live="polite" className="shrink-0 text-xs text-term-muted">
            {query !== "" && found === false ? t("No matches") : ""}
          </span>
          <button
            type="button"
            disabled={!query}
            onClick={() => runSearch(query, "prev")}
            aria-label={t("Previous match")}
            title={t("Previous match (Shift+Enter)")}
            className="flex size-8 shrink-0 items-center justify-center rounded-md text-term-muted hover:bg-term-line hover:text-term-text disabled:opacity-40"
          >
            <ChevronUp className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            disabled={!query}
            onClick={() => runSearch(query, "next")}
            aria-label={t("Next match")}
            title={t("Next match (Enter)")}
            className="flex size-8 shrink-0 items-center justify-center rounded-md text-term-muted hover:bg-term-line hover:text-term-text disabled:opacity-40"
          >
            <ChevronDown className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={closeSearch}
            aria-label={t("Close search")}
            title={t("Close search (Escape)")}
            className="flex size-8 shrink-0 items-center justify-center rounded-md text-term-muted hover:bg-term-line hover:text-term-text"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}
      <div className="relative min-h-0 flex-1">
        {tabs.map((tab) => {
          const selected = tab.id === active;
          return (
            <div key={tab.id} role="tabpanel" id={`terminal-panel-${tab.id}`} aria-labelledby={`terminal-tab-${tab.id}`}
              aria-hidden={!selected}
              className={cx("absolute inset-0", !selected && "invisible")}>
              <Terminal
                ref={(h) => { if (h) termRefs.current.set(tab.id, h); else termRefs.current.delete(tab.id); }}
                sessionId={sessionId}
                active={selected}
                fontSize={fontSize}
                onShortcut={onShortcut}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
