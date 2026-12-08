Target: dev
Milestone: -
Batch-branch: batch/dev
Urgent: no
Fix-pack: 2026-12-09-self-install

F1 Fix: The repo's own module `improvement-review` is on, but the repo root lacks the files the module needs (`scripts/improvement-review-due.mjs`, its test, `scripts/ux-check.mjs`, `docs/routines/improvement-review.md`, `docs/ux-rules.md`, `docs/ux-check.md`). The routine prompt's step 0 runs `node scripts/improvement-review-due.mjs` and ends in ERROR.
Expected: the root holds byte-identical copies of the template files, like `scripts/check-config.sh` already does.
Board: no interface
Acceptance: `node scripts/improvement-review-due.mjs` runs in the repo root and prints SKIP/DUE, not a missing-file error.

F2 Fix: No test keeps root copies and `template/` equal (review item V20).
Expected: a test fails when a listed root copy is missing or differs from its template source; it runs in `scripts/test-all.sh`.
Board: no interface
Acceptance: test red before F1 (copies missing), green after; changing one copy makes it red.
