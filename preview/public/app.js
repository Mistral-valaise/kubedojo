"use strict";

(function () {
  const DATA = window.KUBEDOJO_ACADEMY;
  if (!DATA || !Array.isArray(DATA.lessons)) return;

  const STORAGE_KEY = "kubedojo_academy_v1";
  const THEME_KEY = "kubedojo_academy_theme_v1";
  const el = (id) => document.getElementById(id);

  function loadProgress() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (raw && typeof raw === "object" && Array.isArray(raw.completed)) {
        return {
          completed: new Set(raw.completed.filter((id) => typeof id === "string")),
          lastLesson: typeof raw.lastLesson === "string" ? raw.lastLesson : "cka/workloads-scheduling",
        };
      }
    } catch {}
    return { completed: new Set(), lastLesson: "cka/workloads-scheduling" };
  }

  function saveProgress(state) {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          completed: Array.from(state.completed),
          lastLesson: state.currentLessonId,
        }),
      );
    } catch {}
  }

  function loadTheme() {
    try {
      const stored = localStorage.getItem(THEME_KEY);
      if (stored === "light" || stored === "dark") return stored;
    } catch {}
    return "dark";
  }

  function renderRichText(target, text) {
    target.replaceChildren();
    const parts = String(text || "").split(/(`[^`]+`)/g);
    for (const part of parts) {
      if (!part) continue;
      if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
        const code = document.createElement("code");
        code.className = "inline-code";
        code.textContent = part.slice(1, -1);
        target.append(code);
      } else {
        target.append(document.createTextNode(part));
      }
    }
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const icon = el("theme-icon");
    if (icon) icon.textContent = theme === "light" ? "☾" : "☀";
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", theme === "light" ? "#f4f6fb" : "#0b1019");
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {}
  }

  const saved = loadProgress();
  const state = {
    trackFilter: "all",
    searchQuery: "",
    currentLessonId: DATA.lessons.some((l) => l.id === saved.lastLesson)
      ? saved.lastLesson
      : DATA.lessons[0].id,
    diagramStep: 0,
    quizIndex: 0,
    quizAnswered: false,
    completed: saved.completed,
    playTimer: null,
    drawerOpen: false,
    theme: loadTheme(),
  };

  applyTheme(state.theme);

  const drawerMedia = window.matchMedia("(max-width: 960px)");
  function isCompactDiagram() {
    return el("diagram-svg").clientWidth < 710;
  }

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function setDrawerOpen(open) {
    state.drawerOpen = open;
    const sidebar = el("lesson-sidebar");
    const backdrop = el("drawer-backdrop");
    const toggleBtn = el("mobile-menu-btn");
    if (sidebar) sidebar.classList.toggle("is-open", open);
    if (backdrop) backdrop.hidden = !open;
    if (toggleBtn) toggleBtn.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("drawer-open", open);
    for (const node of document.querySelectorAll(".topbar, .track-nav, .stage, .hosted-labs, .footer, .skip-link")) {
      node.inert = open;
    }
    if (!open && drawerMedia.matches) toggleBtn.focus();
    if (open) {
      const closeBtn = el("drawer-close");
      if (closeBtn) closeBtn.focus();
    }
  }

  function stopDiagramPlayback() {
    if (state.playTimer) {
      clearInterval(state.playTimer);
      state.playTimer = null;
    }
    const playBtn = el("diag-play");
    if (playBtn) playBtn.textContent = "Play";
  }

  function filteredLessons() {
    const q = state.searchQuery.trim().toLowerCase();
    return DATA.lessons.filter((l) => {
      if (state.trackFilter !== "all" && l.trackId !== state.trackFilter) return false;
      if (!q) return true;
      return (
        l.title.toLowerCase().includes(q) ||
        l.track.toLowerCase().includes(q) ||
        (l.objective && l.objective.toLowerCase().includes(q))
      );
    });
  }

  function currentLesson() {
    return DATA.lessons.find((l) => l.id === state.currentLessonId) || DATA.lessons[0];
  }

  function updateProgressBar() {
    const done = state.completed.size;
    const total = DATA.lessons.length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    const fullText = `${done} / ${total} completed`;
    el("progress-label").textContent = fullText;
    const shortEl = el("progress-label-short");
    if (shortEl) shortEl.textContent = `${done}/${total}`;
    const drawerProg = el("drawer-progress-label");
    if (drawerProg) drawerProg.textContent = fullText;
    const bar = el("progress-bar");
    bar.setAttribute("aria-valuemax", String(total));
    bar.setAttribute("aria-valuenow", String(done));
    el("progress-fill").style.width = `${pct}%`;
  }

  function renderTrackTabs() {
    const container = el("track-tabs");
    container.replaceChildren();
    const tabs = [
      { id: "all", label: `All (${DATA.lessons.length})` },
      ...DATA.tracks.map((t) => ({ id: t.id, label: `${t.short} (${t.lessonCount})` })),
    ];
    for (const tab of tabs) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.role = "tab";
      btn.className = "track-tab";
      btn.dataset.track = tab.id;
      btn.setAttribute("aria-selected", String(state.trackFilter === tab.id));
      btn.textContent = tab.label;
      btn.onclick = () => {
        state.trackFilter = tab.id;
        state.searchQuery = "";
        el("lesson-search").value = "";
        const list = filteredLessons();
        if (list.length && !list.some((l) => l.id === state.currentLessonId)) {
          selectLesson(list[0].id);
        } else {
          renderTrackTabs();
          renderLessonList();
          updatePagerLabels();
        }
      };
      container.append(btn);
    }
  }

  function renderLessonList() {
    const list = filteredLessons();
    const ul = el("lesson-list");
    ul.replaceChildren();
    el("lesson-count-pill").textContent = String(list.length);
    const mobileCount = el("mobile-lesson-count");
    if (mobileCount) mobileCount.textContent = String(list.length);

    const activeTrack = DATA.tracks.find((t) => t.id === state.trackFilter);
    el("sidebar-title").textContent = activeTrack ? activeTrack.title : "All lessons";
    const emptyEl = el("empty-search");
    if (emptyEl) emptyEl.hidden = list.length > 0;

    for (const lesson of list) {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lesson-item-btn";
      btn.dataset.lessonId = lesson.id;
      if (lesson.id === state.currentLessonId) btn.setAttribute("aria-current", "true");

      const left = document.createElement("span");
      left.className = "lesson-item-meta";
      const tag = document.createElement("span");
      tag.className = "track-tag";
      tag.textContent = lesson.track;
      const title = document.createElement("span");
      title.className = "lesson-item-title";
      title.textContent = lesson.title;
      left.append(tag, title);

      const right = document.createElement("span");
      right.className = "done-check";
      right.textContent = state.completed.has(lesson.id) ? "✓" : "";
      right.setAttribute("aria-label", state.completed.has(lesson.id) ? "Completed" : "");

      btn.append(left, right);
      btn.onclick = () => {
        selectLesson(lesson.id);
        if (state.drawerOpen) setDrawerOpen(false);
        el("lesson-stage").focus({ preventScroll: true });
        el("lesson-stage").scrollIntoView({ block: "start" });
      };
      li.append(btn);
      ul.append(li);
    }
  }

  function splitLabelLines(text, maxChars) {
    const clean = text.replace(/^\d+\.\s*/, "").trim();
    if (clean.length <= maxChars) return [clean];
    const words = clean.split(/\s+/);
    const lines = [];
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (candidate.length <= maxChars || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
    if (lines.length > 2) {
      const merged = `${lines[1]} ${lines.slice(2).join(" ")}`;
      return [lines[0], merged.length > maxChars ? `${merged.slice(0, maxChars - 1)}…` : merged];
    }
    return lines;
  }

  function renderDiagram(lesson) {
    const diag = lesson.diagram;
    const steps = diag.steps;
    const activeIdx = Math.max(0, Math.min(state.diagramStep, steps.length - 1));
    state.diagramStep = activeIdx;

    el("diagram-heading").textContent = diag.title;
    const wrap = el("diagram-svg");
    const NS = "http://www.w3.org/2000/svg";
    const cols = steps.length;
    const vertical = isCompactDiagram();
    const styles = getComputedStyle(document.documentElement);
    const accentColor = styles.getPropertyValue("--accent").trim() || "#38bdf8";
    const okColor = styles.getPropertyValue("--ok").trim() || "#34d399";
    const textColor = styles.getPropertyValue("--svg-text").trim() || "#f1f5f9";
    const subColor = styles.getPropertyValue("--svg-sub").trim() || "#9eb0d6";

    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", vertical ? "diag-vertical" : "diag-horizontal");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", `${diag.title} — step ${activeIdx + 1} of ${cols}`);

    const defs = document.createElementNS(NS, "defs");
    const makeMarker = (id, stroke) => {
      const m = document.createElementNS(NS, "marker");
      m.setAttribute("id", id);
      m.setAttribute("markerWidth", "8");
      m.setAttribute("markerHeight", "8");
      m.setAttribute("refX", "7");
      m.setAttribute("refY", "4");
      m.setAttribute("orient", "auto");
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", "M0,1 L7,4 L0,7");
      p.setAttribute("fill", "none");
      p.setAttribute("stroke", stroke);
      p.setAttribute("stroke-width", "1.8");
      m.append(p);
      return m;
    };
    defs.append(
      makeMarker("diag-ah-idle", styles.getPropertyValue("--svg-arrow").trim() || "#384c7e"),
      makeMarker("diag-ah-active", accentColor),
    );
    svg.append(defs);

    if (vertical) {
      const padX = 12;
      const padY = 10;
      const nodeW = 296;
      const nodeH = 56;
      const gapY = 20;
      const width = padX * 2 + nodeW;
      const height = padY * 2 + cols * nodeH + (cols - 1) * gapY;
      svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

      steps.forEach((step, idx) => {
        const x = padX;
        const y = padY + idx * (nodeH + gapY);

        if (idx > 0) {
          const activeArrow = idx <= activeIdx;
          const line = document.createElementNS(NS, "line");
          line.setAttribute("x1", String(x + nodeW / 2));
          line.setAttribute("y1", String(y - gapY));
          line.setAttribute("x2", String(x + nodeW / 2));
          line.setAttribute("y2", String(y - 2));
          line.setAttribute("class", `diag-arrow${activeArrow ? " active" : ""}`);
          line.setAttribute("marker-end", `url(#${activeArrow ? "diag-ah-active" : "diag-ah-idle"})`);
          svg.append(line);
        }

        const g = document.createElementNS(NS, "g");
        const cls = ["diag-node"];
        if (idx === activeIdx) cls.push("active");
        else if (idx < activeIdx) cls.push("visited");
        g.setAttribute("class", cls.join(" "));
        g.setAttribute("tabindex", "0");
        g.setAttribute("role", "button");
        g.setAttribute("aria-pressed", String(idx === activeIdx));
        g.setAttribute("aria-label", step.label);

        const rect = document.createElementNS(NS, "rect");
        rect.setAttribute("x", String(x));
        rect.setAttribute("y", String(y));
        rect.setAttribute("width", String(nodeW));
        rect.setAttribute("height", String(nodeH));
        rect.setAttribute("rx", "11");

        const num = document.createElementNS(NS, "text");
        num.setAttribute("x", String(x + 14));
        num.setAttribute("y", String(y + 21));
        num.setAttribute("fill", idx === activeIdx ? accentColor : idx < activeIdx ? okColor : subColor);
        num.setAttribute("font-size", "11");
        num.setAttribute("font-family", "monospace");
        num.setAttribute("font-weight", "700");
        num.textContent = idx < activeIdx ? `✓ STEP ${idx + 1}/${cols}` : `STEP ${idx + 1}/${cols}`;

        const label = document.createElementNS(NS, "text");
        label.setAttribute("x", String(x + 14));
        label.setAttribute("y", String(y + 42));
        label.setAttribute("fill", textColor);
        label.setAttribute("font-size", "14");
        label.setAttribute("font-weight", "700");
        const cleanLabel = step.label.replace(/^\d+\.\s*/, "");
        label.textContent = cleanLabel.length > 32 ? `${cleanLabel.slice(0, 31)}…` : cleanLabel;

        g.append(rect, num, label);
        const choose = () => {
          stopDiagramPlayback();
          state.diagramStep = idx;
          renderDiagram(lesson);
        };
        g.addEventListener("click", choose);
        g.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            choose();
          }
        });
        svg.append(g);
      });
    } else {
      const nodeW = 176;
      const nodeH = 78;
      const gap = 28;
      const padX = 16;
      const padY = 16;
      const width = padX * 2 + cols * nodeW + (cols - 1) * gap;
      const height = padY * 2 + nodeH;
      svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

      steps.forEach((step, idx) => {
        const x = padX + idx * (nodeW + gap);
        const y = padY;

        if (idx > 0) {
          const activeArrow = idx <= activeIdx;
          const line = document.createElementNS(NS, "line");
          line.setAttribute("x1", String(x - gap));
          line.setAttribute("y1", String(y + nodeH / 2));
          line.setAttribute("x2", String(x - 2));
          line.setAttribute("y2", String(y + nodeH / 2));
          line.setAttribute("class", `diag-arrow${activeArrow ? " active" : ""}`);
          line.setAttribute("marker-end", `url(#${activeArrow ? "diag-ah-active" : "diag-ah-idle"})`);
          svg.append(line);
        }

        const g = document.createElementNS(NS, "g");
        const cls = ["diag-node"];
        if (idx === activeIdx) cls.push("active");
        else if (idx < activeIdx) cls.push("visited");
        g.setAttribute("class", cls.join(" "));
        g.setAttribute("tabindex", "0");
        g.setAttribute("role", "button");
        g.setAttribute("aria-pressed", String(idx === activeIdx));
        g.setAttribute("aria-label", step.label);

        const rect = document.createElementNS(NS, "rect");
        rect.setAttribute("x", String(x));
        rect.setAttribute("y", String(y));
        rect.setAttribute("width", String(nodeW));
        rect.setAttribute("height", String(nodeH));
        rect.setAttribute("rx", "11");

        const num = document.createElementNS(NS, "text");
        num.setAttribute("x", String(x + 12));
        num.setAttribute("y", String(y + 23));
        num.setAttribute("fill", idx === activeIdx ? accentColor : idx < activeIdx ? okColor : subColor);
        num.setAttribute("font-size", "11");
        num.setAttribute("font-family", "monospace");
        num.setAttribute("font-weight", "700");
        num.textContent = idx < activeIdx ? `✓ STEP ${idx + 1}/${cols}` : `STEP ${idx + 1}/${cols}`;

        const lines = splitLabelLines(step.label, 19);
        const label = document.createElementNS(NS, "text");
        label.setAttribute("x", String(x + 12));
        label.setAttribute("y", String(lines.length > 1 ? y + 43 : y + 50));
        label.setAttribute("fill", textColor);
        label.setAttribute("font-size", "13");
        label.setAttribute("font-weight", "700");
        lines.forEach((ln, lIdx) => {
          const tspan = document.createElementNS(NS, "tspan");
          tspan.setAttribute("x", String(x + 12));
          if (lIdx > 0) tspan.setAttribute("dy", "16");
          tspan.textContent = ln;
          label.append(tspan);
        });

        g.append(rect, num, label);
        const choose = () => {
          stopDiagramPlayback();
          state.diagramStep = idx;
          renderDiagram(lesson);
        };
        g.addEventListener("click", choose);
        g.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            choose();
          }
        });
        svg.append(g);
      });
    }

    wrap.replaceChildren(svg);

    // Interactive step dots
    const dotsBox = el("diagram-dots");
    if (dotsBox) {
      dotsBox.replaceChildren();
      steps.forEach((step, idx) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.role = "tab";
        dot.className = `diagram-dot${idx < activeIdx ? " visited" : ""}`;
        dot.setAttribute("aria-selected", String(idx === activeIdx));
        dot.setAttribute("aria-label", `Go to step ${idx + 1}: ${step.label}`);
        dot.textContent = String(idx + 1);
        dot.onclick = () => {
          stopDiagramPlayback();
          state.diagramStep = idx;
          renderDiagram(lesson);
        };
        dotsBox.append(dot);
      });
    }

    el("diagram-step-label").textContent = `${steps[activeIdx].label} (${activeIdx + 1} of ${cols})`;
    el("diagram-step-detail").textContent = steps[activeIdx].detail;
  }

  function renderQuiz(lesson) {
    const quizzes = lesson.quizzes || [];
    const idx = Math.max(0, Math.min(state.quizIndex, quizzes.length - 1));
    state.quizIndex = idx;
    state.quizAnswered = false;
    const q = quizzes[idx];

    el("quiz-heading").textContent = q.title;
    el("quiz-counter").textContent = `${idx + 1} / ${quizzes.length}`;
    renderRichText(el("quiz-stem"), q.stem);
    el("quiz-feedback").hidden = true;
    el("quiz-next").hidden = true;

    const optsBox = el("quiz-options");
    optsBox.replaceChildren();
    q.options.forEach((opt, optIdx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-opt";
      btn.dataset.optionIndex = String(optIdx);

      const key = document.createElement("span");
      key.className = "quiz-opt-key";
      key.textContent = String(optIdx + 1);
      const txt = document.createElement("span");
      txt.className = "quiz-opt-text";
      renderRichText(txt, opt.text);
      btn.append(key, txt);

      btn.onclick = () => {
        if (state.quizAnswered) return;
        state.quizAnswered = true;
        const buttons = Array.from(optsBox.children);
        buttons.forEach((b, i) => {
          b.disabled = true;
          if (q.options[i].correct) b.classList.add("is-right");
        });
        const resEl = el("quiz-result");
        if (opt.correct) {
          resEl.textContent = "✓ Correct";
          resEl.className = "ok";
        } else {
          btn.classList.add("is-wrong");
          resEl.textContent = "Review the explanation";
          resEl.className = "err";
        }
        renderRichText(el("quiz-explanation"), [opt.explain, q.explanation].filter(Boolean).join(" "));
        el("quiz-feedback").hidden = false;
        el("quiz-next").hidden = quizzes.length <= 1;
        el("quiz-next").textContent = idx + 1 < quizzes.length ? "Next question →" : "Restart quiz ↻";
      };
      optsBox.append(btn);
    });
  }

  function renderSections(lesson) {
    const box = el("lesson-sections");
    box.replaceChildren();
    for (const sec of lesson.sections || []) {
      const h = document.createElement("h4");
      h.textContent = sec.heading;
      box.append(h);
      for (const blk of sec.blocks || []) {
        if (blk.type === "p") {
          const p = document.createElement("p");
          renderRichText(p, blk.text);
          box.append(p);
        } else if (blk.type === "code") {
          const shell = document.createElement("div");
          shell.className = "code-block";

          const bar = document.createElement("div");
          bar.className = "code-block-bar";
          const lang = document.createElement("span");
          lang.textContent = blk.lang || "shell";
          const copyBtn = document.createElement("button");
          copyBtn.type = "button";
          copyBtn.className = "code-copy-btn";
          copyBtn.textContent = "Copy";
          copyBtn.onclick = () => {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(blk.code).then(
                () => {
                  copyBtn.textContent = "Copied ✓";
                  setTimeout(() => {
                    copyBtn.textContent = "Copy";
                  }, 1500);
                },
                () => {
                  copyBtn.textContent = "Select & copy";
                },
              );
            }
          };
          bar.append(lang, copyBtn);

          const pre = document.createElement("pre");
          const code = document.createElement("code");
          code.textContent = blk.code;
          pre.append(code);
          shell.append(bar, pre);
          box.append(shell);
        } else if (blk.type === "ul") {
          const ul = document.createElement("ul");
          for (const item of blk.items) {
            const li = document.createElement("li");
            renderRichText(li, item);
            ul.append(li);
          }
          box.append(ul);
        } else if (blk.type === "table") {
          const wrap = document.createElement("div");
          wrap.className = "table-wrap";
          const table = document.createElement("table");
          const thead = document.createElement("thead");
          const tr = document.createElement("tr");
          for (const hCell of blk.headers) {
            const th = document.createElement("th");
            th.textContent = hCell;
            tr.append(th);
          }
          thead.append(tr);
          table.append(thead);
          const tbody = document.createElement("tbody");
          for (const row of blk.rows) {
            const rtr = document.createElement("tr");
            for (const cell of row) {
              const td = document.createElement("td");
              td.textContent = cell;
              rtr.append(td);
            }
            tbody.append(rtr);
          }
          table.append(tbody);
          wrap.append(table);
          box.append(wrap);
        }
      }
    }
  }

  function renderLocalLabs(lesson) {
    const box = el("local-labs-box");
    const list = el("local-labs-list");
    list.replaceChildren();
    if (!lesson.localLabs || !lesson.localLabs.length) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    for (const lab of lesson.localLabs) {
      const li = document.createElement("li");
      li.textContent = lab.title;
      const meta = document.createElement("small");
      meta.textContent = `kubedojo start ${lesson.trackId} · ${lab.difficulty} · ~${lab.minutes}m`;
      li.append(meta);
      list.append(li);
    }
  }

  function updatePagerLabels() {
    const list = filteredLessons();
    const activeList = list.length ? list : DATA.lessons;
    const idx = Math.max(0, activeList.findIndex((l) => l.id === state.currentLessonId));
    const prev = activeList[(idx - 1 + activeList.length) % activeList.length];
    const next = activeList[(idx + 1) % activeList.length];
    const prevName = el("prev-lesson-name");
    const nextName = el("next-lesson-name");
    if (prevName && prev) prevName.textContent = prev.title;
    if (nextName && next) nextName.textContent = next.title;
  }

  function renderLesson() {
    const lesson = currentLesson();
    const isDone = state.completed.has(lesson.id);
    el("lesson-track-badge").textContent = lesson.track;
    const weightBadge = el("lesson-weight-badge");
    if (lesson.weight) {
      weightBadge.textContent = `${lesson.weight}% exam weight`;
      weightBadge.hidden = false;
    } else {
      weightBadge.hidden = true;
    }
    el("lesson-done-badge").hidden = !isDone;
    el("lesson-title").textContent = lesson.title;
    el("lesson-objective").textContent = lesson.objective;
    el("mark-complete").textContent = isDone ? "✓ Completed (toggle)" : "Mark lesson completed";

    renderDiagram(lesson);
    renderQuiz(lesson);
    renderSections(lesson);
    renderLocalLabs(lesson);
    renderTrackTabs();
    renderLessonList();
    updatePagerLabels();
    updateProgressBar();
    saveProgress(state);
  }

  function selectLesson(id) {
    stopDiagramPlayback();
    state.currentLessonId = id;
    state.diagramStep = 0;
    state.quizIndex = 0;
    renderLesson();
  }

  function resetAllProgress() {
    state.completed.clear();
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
    renderLesson();
  }

  // Controls
  el("diag-prev").onclick = () => {
    stopDiagramPlayback();
    const lesson = currentLesson();
    const total = lesson.diagram.steps.length;
    state.diagramStep = (state.diagramStep - 1 + total) % total;
    renderDiagram(lesson);
  };
  el("diag-next").onclick = () => {
    stopDiagramPlayback();
    const lesson = currentLesson();
    const total = lesson.diagram.steps.length;
    state.diagramStep = (state.diagramStep + 1) % total;
    renderDiagram(lesson);
  };
  el("diag-play").onclick = () => {
    if (state.playTimer) {
      stopDiagramPlayback();
      return;
    }
    const lesson = currentLesson();
    if (prefersReducedMotion()) {
      state.diagramStep = (state.diagramStep + 1) % lesson.diagram.steps.length;
      renderDiagram(lesson);
      return;
    }
    el("diag-play").textContent = "Pause";
    state.playTimer = setInterval(() => {
      const cur = currentLesson();
      state.diagramStep = (state.diagramStep + 1) % cur.diagram.steps.length;
      renderDiagram(cur);
    }, 2200);
  };

  el("quiz-next").onclick = () => {
    const lesson = currentLesson();
    state.quizIndex = (state.quizIndex + 1) % lesson.quizzes.length;
    renderQuiz(lesson);
  };

  el("mark-complete").onclick = () => {
    const id = currentLesson().id;
    if (state.completed.has(id)) state.completed.delete(id);
    else state.completed.add(id);
    renderLesson();
  };

  el("reset-progress").onclick = resetAllProgress;
  const drawerReset = el("drawer-reset-progress");
  if (drawerReset) drawerReset.onclick = resetAllProgress;

  const themeToggle = el("theme-toggle");
  if (themeToggle) {
    themeToggle.onclick = () => {
      state.theme = state.theme === "light" ? "dark" : "light";
      applyTheme(state.theme);
      renderDiagram(currentLesson());
    };
  }

  const mobileMenuBtn = el("mobile-menu-btn");
  if (mobileMenuBtn) {
    mobileMenuBtn.onclick = () => setDrawerOpen(!state.drawerOpen);
  }
  const drawerClose = el("drawer-close");
  if (drawerClose) {
    drawerClose.onclick = () => setDrawerOpen(false);
  }
  const backdrop = el("drawer-backdrop");
  if (backdrop) {
    backdrop.onclick = () => setDrawerOpen(false);
  }

  const searchInput = el("lesson-search");
  if (searchInput) {
    searchInput.addEventListener("input", (ev) => {
      state.searchQuery = ev.target.value || "";
      renderLessonList();
      updatePagerLabels();
    });
  }

  el("prev-lesson").onclick = () => {
    const list = filteredLessons();
    const activeList = list.length ? list : DATA.lessons;
    const idx = activeList.findIndex((l) => l.id === state.currentLessonId);
    const prev = activeList[(idx - 1 + activeList.length) % activeList.length];
    if (prev) {
      selectLesson(prev.id);
      el("lesson-stage").scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    }
  };
  el("next-lesson").onclick = () => {
    const list = filteredLessons();
    const activeList = list.length ? list : DATA.lessons;
    const idx = activeList.findIndex((l) => l.id === state.currentLessonId);
    const next = activeList[(idx + 1) % activeList.length];
    if (next) {
      selectLesson(next.id);
      el("lesson-stage").scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    }
  };

  drawerMedia.addEventListener("change", () => {
    if (!drawerMedia.matches && state.drawerOpen) setDrawerOpen(false);
  });
  new ResizeObserver(() => {
    const vertical = el("diagram-svg").querySelector(".diag-vertical");
    if (Boolean(vertical) !== isCompactDiagram()) renderDiagram(currentLesson());
  }).observe(el("diagram-svg"));

  // Global keyboard shortcuts (AC-02)
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && state.drawerOpen) {
      setDrawerOpen(false);
      return;
    }
    if (state.drawerOpen || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.target && ["INPUT", "TEXTAREA", "SELECT"].includes(ev.target.tagName)) return;
    if (ev.key === "ArrowRight") {
      ev.preventDefault();
      el("diag-next").click();
    } else if (ev.key === "ArrowLeft") {
      ev.preventDefault();
      el("diag-prev").click();
    } else if (ev.key === " " && ev.target === document.body) {
      ev.preventDefault();
      el("diag-play").click();
    } else if (["1", "2", "3", "4"].includes(ev.key)) {
      const btn = el("quiz-options").querySelector(`[data-option-index="${Number(ev.key) - 1}"]`);
      if (btn && !btn.disabled) btn.click();
    }
  });

  // Configurable external links (AC-04 — zero API keys in browser)
  if (DATA.config?.repoUrl) el("repo-link").href = DATA.config.repoUrl;
  if (DATA.config?.hostedLabsIssueUrl) el("issue-link").href = DATA.config.hostedLabsIssueUrl;
  if (DATA.config?.brevoFormUrl) {
    const brevo = el("brevo-link");
    brevo.href = DATA.config.brevoFormUrl;
    brevo.hidden = false;
  }

  renderLesson();
})();
