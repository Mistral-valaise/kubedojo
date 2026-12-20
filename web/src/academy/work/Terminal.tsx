import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowUp, ArrowDown, CornerDownLeft, SquareTerminal } from "lucide-react";
import type { Lab, SimState } from "../sim";
import type { Answer } from "./session";

const toolbar =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-term-text hover:bg-term-line disabled:opacity-40";

// Complete verbs, existing resource names and files from this isolated lab.
function completions(line: string, commands: string[], state: SimState) {
  const start = line.lastIndexOf(" ") + 1;
  const prefix = line.slice(0, start);
  const suffix = line.slice(start);
  let choices = commands;
  if (prefix && !state.vim) {
    if (/^(k|kubectl) $/.test(prefix)) {
      choices = ["get", "describe", "create", "delete", "scale", "patch", "label", "set", "logs", "rollout", "apply"];
    } else if (/^(k|kubectl) /.test(prefix)) {
      const keys = Object.keys(state.resources);
      const kind = prefix.trim().split(" ").at(-1);
      const names = keys.filter((k) => k.startsWith(kind + "/")).map((k) => k.split("/")[1]);
      choices = names.length ? names : keys;
    } else {
      const cwd = state.cwd === "/" ? "/" : state.cwd + "/";
      choices = [...Object.keys(state.files), ...state.dirs.map((d) => d + "/")]
        .filter((f) => f.startsWith(cwd) && f !== cwd)
        .map((f) => f.slice(cwd.length));
    }
  }
  return choices.filter((c) => c.startsWith(suffix) && c !== suffix).map((c) => prefix + c);
}

function promptFor(state: SimState) {
  return state.vim
    ? "vim " + state.vim.path + " ›"
    : "candidate@terminal:" + (state.cwd || "~").replace(/^\/home\/candidate(?=\/|$)/, "~") + "$";
}

export function Terminal({
  lab,
  answer,
  update,
  focusOnMount = false,
}: {
  lab: Lab;
  answer: Answer;
  update: (a: Answer) => void;
  focusOnMount?: boolean;
}) {
  const [line, setLine] = useState("");
  const [draft, setDraft] = useState("");
  const [back, setBack] = useState(0);
  const [size, setSize] = useState(14);
  const [matches, setMatches] = useState<string[]>([]);
  const input = useRef<HTMLTextAreaElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const { entries } = answer;
  const state = answer.state!;
  const prompt = promptFor(state);
  const history = answer.history ?? entries.map((e) => e.command);
  const commands = state.vim
    ? [":p", ":w", ":wq", ":q!", "i", "Esc"]
    : Array.from(new Set([...lab.commands, "help", "history", "clear"]));

  useEffect(() => {
    if (focusOnMount) input.current?.focus();
  }, [focusOnMount]);
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [entries, matches, line]);
  useEffect(() => {
    const el = input.current;
    if (!el || !el.scrollHeight) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, size * 10) + "px";
  }, [line, size]);

  function recall(delta: number) {
    if (!back) setDraft(line);
    const at = Math.max(0, Math.min(history.length, back + delta));
    setLine(at ? history[history.length - at] : draft);
    setBack(at);
    setMatches([]);
    input.current?.focus();
  }

  function edit(value: string) {
    setLine(value);
    setBack(0);
    setMatches([]);
  }

  function run(raw = line) {
    if (!raw.trim() && state.vim?.insert === undefined) return;
    // A pasted script stays editable until Enter. Apply its lines in order to
    // the same copy of the lab, then publish one coherent state to the UI.
    const next = { ...answer, state, entries: entries.slice(), history: history.slice() };
    for (const text of raw.split(/\r?\n/)) {
      const command = text.trim();
      if (!command && next.state.vim?.insert === undefined) continue;
      if (!next.state.vim && command === "clear") {
        next.entries = [];
        continue;
      }
      const result =
        command === "history" && !next.state.vim
          ? { state: next.state, output: next.history.map((cmd, i) => i + 1 + "  " + cmd).join("\n") }
          : lab.run(next.state, text);
      const output =
        result.output.length > 8192 ? result.output.slice(0, 8192) + "\n… output truncated" : result.output;
      next.entries = [...next.entries.slice(-49), { command: text, output, prompt: promptFor(next.state) }];
      next.history = [...next.history.slice(-49), text];
      next.state = result.state;
    }
    update(next);
    edit("");
    input.current?.focus();
  }

  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter" && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      run();
    } else if (e.key === "Escape" && state.vim?.insert !== undefined) {
      e.preventDefault();
      run("Esc");
    } else if (!line.includes("\n") && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      recall(e.key === "ArrowUp" ? 1 : -1);
    } else if (e.key === "Tab" && !e.shiftKey && line && !line.includes("\n") && !matches.length) {
      const possible = completions(line, commands, state);
      if (!possible.length) return;
      e.preventDefault();
      if (possible.length === 1) edit(possible[0] + (possible[0].endsWith("/") ? "" : " "));
      else {
        let prefix = possible[0];
        while (!possible.every((p) => p.startsWith(prefix))) prefix = prefix.slice(0, -1);
        setLine(prefix);
        setMatches(possible);
      }
    } else if (e.key === "Escape" || (e.ctrlKey && e.key === "c" && !window.getSelection()?.toString())) {
      edit("");
    } else if (e.ctrlKey && e.key === "l") {
      e.preventDefault();
      update({ ...answer, entries: [], history });
    }
  }

  return (
    <section aria-label="Simulated terminal" className="term-surface flex h-full flex-col bg-term text-term-text">
      <div className="flex shrink-0 items-center gap-1 border-b border-term-line px-2 py-1 text-label">
        <span className="flex items-center gap-1.5 rounded-lg bg-term-line px-2.5 py-2 font-medium">
          <SquareTerminal className="size-4" aria-hidden />
          Terminal
        </span>
        <span className="mr-auto px-1 text-xs text-term-accent">Simulation</span>
        <button
          className={toolbar}
          aria-label="Decrease font size"
          disabled={size <= 12}
          onClick={() => setSize(size - 1)}
        >
          A−
        </button>
        <span className="hidden text-xs tabular-nums text-term-text sm:block">{size}px</span>
        <button
          className={toolbar}
          aria-label="Increase font size"
          disabled={size >= 22}
          onClick={() => setSize(size + 1)}
        >
          A+
        </button>
      </div>
      <div
        ref={scroller}
        className="min-h-0 flex-1 overflow-y-auto p-3 font-mono leading-relaxed wrap-anywhere"
        style={{ fontSize: size }}
        onClick={(e) => {
          if (!window.getSelection()?.toString() && !(e.target as Element).closest("button")) input.current?.focus();
        }}
      >
        <div role="log" aria-label="Terminal output" className="whitespace-pre-wrap">
          {entries.map((entry, i) => (
            <div key={i}>
              <span className="font-semibold text-term-ok">{entry.prompt}</span> {entry.command}
              {entry.output && <div>{entry.output}</div>}
            </div>
          ))}
        </div>
        <form
          className="flex flex-wrap items-center gap-x-2"
          onSubmit={(e) => {
            e.preventDefault();
            run();
          }}
        >
          <label className="font-semibold text-term-ok" htmlFor="command">
            {prompt}
          </label>
          <textarea
            rows={Math.min(6, line.split("\n").length)}
            id="command"
            aria-label="Terminal command"
            ref={input}
            value={line}
            onChange={(e) => edit(e.target.value)}
            onKeyDown={onKey}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="go"
            maxLength={2048}
            className="min-w-36 flex-1 resize-none bg-transparent text-term-text caret-term-ok focus:outline-none focus-visible:border-b focus-visible:border-term-accent"
          />
        </form>
        {matches.map((c) => (
          <button
            key={c}
            className={toolbar}
            onClick={() => {
              edit(c + " ");
              input.current?.focus();
            }}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="shrink-0 border-t border-term-line px-3 py-1 text-xs">
        <details className="max-h-36 overflow-y-auto">
          <summary className="cursor-pointer py-2 text-term-accent">Supported commands</summary>
          <div className="flex flex-wrap gap-1 pb-1">
            {commands.map((command) => (
              <button
                key={command}
                className="rounded bg-term-line px-2 py-1.5 font-mono hover:text-term-ok"
                onClick={() => {
                  edit(command + " ");
                  input.current?.focus();
                }}
              >
                {command}
              </button>
            ))}
          </div>
        </details>
        <div className="flex items-center justify-between gap-1">
          <span>Tab to complete · ↑ ↓ history</span>
          <div className="flex">
            <button
              className={toolbar}
              aria-label="Older command"
              disabled={back >= history.length}
              onClick={() => recall(1)}
            >
              <ArrowUp className="size-4" />
            </button>
            <button className={toolbar} aria-label="Newer command" disabled={!back} onClick={() => recall(-1)}>
              <ArrowDown className="size-4" />
            </button>
            <button
              className={toolbar}
              aria-label="Run command"
              disabled={!line.trim() && state.vim?.insert === undefined}
              onClick={() => run()}
            >
              <CornerDownLeft className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
