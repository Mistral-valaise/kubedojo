# kubedojo and Academy · [#99](https://github.com/Mistral-valaise/kubedojo/issues/99)

Make the six tracks consistent between the local app and the static Academy. Keep real clusters and the optional AI assistant local. Browser commands must only affect simulated state.

### P0 · Foundation
- [ ] Share the brand, header, footer (Created by Mistral N), course navigation and themes.
- [ ] Prove state-based grading in Pod stays Pending including alternate order, reset and selector guard.
- [ ] Keep hosting static and verify release and rollback procedures.

### P1 · Course experience
- [ ] Cover all 36 domains with explanations, interactive diagrams and checks for understanding.
- [ ] Offer 36 browser labs and 84 theory questions, with additional local labs in a collapsible section.
- [ ] Provide terminal history, completion, dynamic feedback, and an offline assistant.
- [ ] Preserve browser progress, run six timed short exams and explain results by topic.

### P2 · Verification and delivery
- [ ] Test solution paths, regression cases, accessibility, mobile and desktop, both themes, and server isolation.
- [ ] Verify image build, chart, CLI and Academy release workflows.
- [ ] Publish releases and check the public Academy, project page and local app.

## Acceptance criteria

Reuse the local visual language and navigation in both builds. A learner can move from a diagram to practice, take a short exam with assistance disabled, then review the result and retry weak topics. Retain the previous browser's completed lessons. Opening the additional local exercise list must never change the browser completion denominator.

| Track | Browser pool | Short exam | Minutes |
| --- | --- | --- | --- |
| Linux & Vim | 10 labs | 5 | 30 |
| KCNA | 43 questions | 30 | 45 |
| CKAD | 8 labs | 5 | 40 |
| CKA | 10 labs | 5 | 40 |
| KCSA | 41 questions | 30 | 45 |
| CKS | 8 labs | 5 | 40 |

Every lab starts unsolved. A supported command updates one serializable state, which drives the diagram, feedback and checks. Test alternate solutions, invalid input and reset. The browser never runs external commands. Each exam keeps its deadline on reload and grades the final state exactly once. No accounts, model requests or server-side learner data.

Verify the static image in isolation, record the previous deployed digest for rollback, release Academy independently of the local CLI, then check the public site over HTTPS. Record live evidence separately from CI results.

### Parallel ownership and handoff
- [x] Coordinator · create issue #99 and publish feat/academy-parity with plan.
- [ ] UI · web/src/academy/main.tsx + shared pages. Confirm shared course navigation and progress migration.
- [ ] Curriculum · web/src/learning. Check diagrams, text alternatives and concept quizzes for 36 topics.
- [ ] Simulation · web/src/academy/sim. Verify 10 Linux, 10 CKA, 8 CKAD and 8 CKS scenarios.
- [ ] Workspace · web/src/academy/work. Check practice, timer, reload, report and reset.
- [ ] Game · web/src/academy/game. Add anonymous On Call shift with optional nickname and local best score.
- [ ] Game · animate service dependencies, incident logs, restart, scale, rollback and failover.
- [ ] Game · verify budget depletion, recovery, postmortem, replay, keyboard and touch layouts.
- [ ] Release · preview and CI. Check static bundle and publish after integration checks.
