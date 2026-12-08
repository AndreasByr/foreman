Target: dev
Milestone: -
Batch-branch: batch/dev (work branch of this thread: claude/project-thread-mn9tad, PR to dev)
Urgent: no
Mode: project thread
Fix-pack: 2026-12-08-improvement-review
Version: -
Tracker: none

## F1 Fix: Optional module `improvement-review`

Problem: A project has no regular, read-only look at the whole project that ends in a ranked list of improvements and a plan to the next release. A user built such a routine by hand as a scheduled prompt; it is tied to one project and re-reads everything on every run.
Expected: module `improvement-review` (off by default, switched on at setup, question D7):
- config block `improvementReview` in `.foreman.json` (interval, first run date, item count, model class, extra branch patterns, state folders, code search tool, release rules, report target, full-sweep period, memory key), written by the installer with `enabled: false`;
- `scripts/improvement-review-due.mjs`: cheap deterministic skip check (no reading, no model reasoning on days without a run);
- `docs/routines/improvement-review.md`: generic routine prompt that reads its values from `.foreman.json`; read-only; reads STATE.md first; uses the previous report so done items are not proposed again; limits the code scan to changes since the last run except every N-th run;
- setup question D7 and reference, `check-config.sh` validation, docs (MODULES, WORKFLOW), changelog.
Hints: builds on the check-in routine (D6, `check-in-routine.md`): same idea (optional routine, prompt in a reference, no end date), different job (analysis and plan, not a list of what is open). No real project names, person names or hosts anywhere.
Board: no interface
Acceptance: `bash scripts/test-all.sh` green; new tests red before, green after.
