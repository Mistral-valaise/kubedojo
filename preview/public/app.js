"use strict";
const el = selector => document.querySelector(selector);
const next = el("#next");
let index = 0;
let score = 0;

function show() {
  const item = questions[index];
  el("#step").textContent = item.track + "   /   " + (index + 1) + " of " + questions.length;
  el("h1").textContent = item.title;
  el("#stem").textContent = item.stem;
  el("#options").replaceChildren();
  el("ol").replaceChildren();
  el("ol").hidden = next.hidden = true;
  el("#result").textContent = el("#explanation").textContent = "";
  for (const option of item.options) {
    const button = document.createElement("button");
    button.textContent = option.text;
    button.onclick = () => {
      for (const [i, choice] of Array.from(el("#options").children).entries()) {
        choice.disabled = true;
        if (item.options[i].correct) {
          choice.className = "right";
          choice.prepend("✓ ");
        }
      }
      if (option.correct) score++;
      else button.prepend("✕ ");
      el("#result").textContent = option.correct ? "Correct" : "Review the sequence";
      for (const label of item.flow) {
        const node = document.createElement("li");
        node.textContent = label;
        el("ol").append(node);
      }
      el("#explanation").textContent = [option.explain, item.explanation].filter(Boolean).join(" ");
      next.textContent = index + 1 === questions.length
        ? score + " of " + questions.length + " correct · Try again ↻" : "Continue →";
      el("ol").hidden = next.hidden = false;
      next.focus({preventScroll: true});
      el("#result").scrollIntoView({block: "nearest"});
    };
    el("#options").append(button);
  }
}
next.onclick = () => {
  index = (index + 1) % questions.length;
  if (!index) score = 0;
  show();
  el("h1").focus();
};
show();
