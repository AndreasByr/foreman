Target: dev
Milestone: -
Batch-branch: batch/dev (work branch of this thread: claude/project-thread-mn9tad, PR to dev)
Urgent: no
Mode: project thread
Fix-pack: 2026-12-08-improvement-review-foreman
Version: -
Tracker: none

## F1 Fix: Switch on the improvement review for this repo

Problem: The module `improvement-review` exists but is not configured for this repo.
Expected: `.foreman.json` lists the module and has an enabled `improvementReview` block (defaults, first run 2026-12-08, strong model, report to the project chat). A weekly scheduled task fires; the due check decides.
Board: no interface
Acceptance: `bash scripts/check-config.sh` ok; `node template/scripts/improvement-review-due.mjs --today 2026-12-22` prints `DUE run=2 full-sweep=no`; `bash scripts/test-all.sh` green.
