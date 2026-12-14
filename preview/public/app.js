"use strict";

(function () {
  const DATA = window.KUBEDOJO_ACADEMY;
  if (!DATA || !Array.isArray(DATA.lessons)) return;

  const STORAGE_KEY = "kubedojo_academy_v1";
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

  const saved = loadProgress();
  const state = {
    trackFilter: "all",
    currentLessonId: DATA.lessons.some((l) => l.id === saved.lastLesson)
      ? saved.lastLesson
      : DATA.lessons[0].id,
    diagramStep: 0,
    quizIndex: 0,
    quizAnswered: false,
    completed: saved.completed,
    playTimer: null,
  };

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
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
    if (state.trackFilter === "all") return DATA.lessons;
    return DATA.lessons.filter((l) => l.trackId === state.trackFilter);
  }

  function currentLesson() {
    return DATA.lessons.find((l) => l.id === state.currentLessonId) || DATA.lessons[0];
  }

  function updateProgressBar() {
    const done = state.completed.size;
    const total = DATA.lessons.length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    el("progress-label").textContent = `${done} / ${total} completed`;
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
        const list = filteredLessons();
        if (list.length && !list.some((l) => l.id === state.currentLessonId)) {
          selectLesson(list[0].id);
        } else {
          renderTrackTabs();
          renderLessonList();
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
    const activeTrack = DATA.tracks.find((t) => t.id === state.trackFilter);
    el("sidebar-title").textContent = activeTrack ? activeTrack.title : "All Pareto Lessons";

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
      title.textContent = lesson.title;
      left.append(tag, title);

      const right = document.createElement("span");
      right.className = "done-check";
      right.textContent = state.completed.has(lesson.id) ? "✓" : "";
      right.setAttribute("aria-label", state.completed.has(lesson.id) ? "Completed" : "");

      btn.append(left, right);
      btn.onclick = () => selectLesson(lesson.id);
      li.append(btn);
      ul.append(li);
    }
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
    const nodeW = 148;
    const gap = 26;
    const padX = 16;
    const width = padX * 2 + cols * nodeW + (cols - 1) * gap;
    const height = 104;

    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", `${diag.title} — step ${activeIdx + 1} of ${cols}`);

    steps.forEach((step, idx) => {
      const x = padX + idx * (nodeW + gap);
      const y = 18;

      if (idx > 0) {
        const line = document.createElementNS(NS, "line");
        line.setAttribute("x1", String(x - gap));
        line.setAttribute("y1", String(y + 34));
        line.setAttribute("x2", String(x));
        line.setAttribute("y2", String(y + 34));
        line.setAttribute("class", `diag-arrow${idx <= activeIdx ? " active" : ""}`);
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
      rect.setAttribute("height", "68");
      rect.setAttribute("rx", "10");

      const num = document.createElementNS(NS, "text");
      num.setAttribute("x", String(x + 12));
      num.setAttribute("y", String(y + 24));
      num.setAttribute("fill", idx === activeIdx ? "#38bdf8" : "#9fb0db");
      num.setAttribute("font-size", "11");
      num.setAttribute("font-family", "monospace");
      num.textContent = `STEP ${idx + 1}/${cols}`;

      const label = document.createElementNS(NS, "text");
      label.setAttribute("x", String(x + 12));
      label.setAttribute("y", String(y + 46));
      label.setAttribute("fill", "#edf2ff");
      label.setAttribute("font-size", "12.5");
      label.setAttribute("font-weight", "700");
      label.textContent = step.label.replace(/^\d+\.\s*/, "");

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

    wrap.replaceChildren(svg);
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
    el("quiz-stem").textContent = q.stem;
    el("quiz-feedback").hidden = true;
    el("quiz-next").hidden = true;

    const optsBox = el("quiz-options");
    optsBox.replaceChildren();
    q.options.forEach((opt, optIdx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-opt";
      btn.dataset.optionIndex = String(optIdx);
      btn.textContent = `${optIdx + 1}. ${opt.text}`;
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
        el("quiz-explanation").textContent = [opt.explain, q.explanation].filter(Boolean).join(" ");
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
          p.textContent = blk.text;
          box.append(p);
        } else if (blk.type === "code") {
          const pre = document.createElement("pre");
          const code = document.createElement("code");
          code.textContent = blk.code;
          pre.append(code);
          box.append(pre);
        } else if (blk.type === "ul") {
          const ul = document.createElement("ul");
          for (const item of blk.items) {
            const li = document.createElement("li");
            li.textContent = item;
            ul.append(li);
          }
          box.append(ul);
        } else if (blk.type === "table") {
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
          box.append(table);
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

  el("reset-progress").onclick = () => {
    state.completed.clear();
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
    renderLesson();
  };

  el("open-scheduling").onclick = () => {
    state.trackFilter = "all";
    selectLesson("cka/workloads-scheduling");
    el("lesson-stage").focus();
  };

  el("prev-lesson").onclick = () => {
    const list = filteredLessons();
    const idx = list.findIndex((l) => l.id === state.currentLessonId);
    const prev = list[(idx - 1 + list.length) % list.length];
    if (prev) selectLesson(prev.id);
  };
  el("next-lesson").onclick = () => {
    const list = filteredLessons();
    const idx = list.findIndex((l) => l.id === state.currentLessonId);
    const next = list[(idx + 1) % list.length];
    if (next) selectLesson(next.id);
  };

  // Global keyboard shortcuts (AC-02)
  document.addEventListener("keydown", (ev) => {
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
