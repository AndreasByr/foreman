# Fix pack 2026-12-07-brief-check-canvas

Result: 3 of 3 points done, 0 analyses, 0 blocked. Review: pass (three low findings, no action). PR #48 → `dev`.

| # | Title | Cause | Commit | Test |
|---|---|---|---|---|
| F1 | Find `.dc.html` boards | `findBoard()` kept `.dc` in the base name | 896eb65 | test-brief-check: `.dc.html` board found |
| F2 | Approval from `canvas.json` | approval was read from the board file only | d19595e | approval only in canvas.json passes; none gives `board-approval` |
| F3 | Backticks and `no surface (<note>)` | `classify()` rejected both forms | 476a141 | source-form tests |

Red on c30dd40 (6 failed), green on the final commit (38 tests ok). `scripts/` and `template/scripts/` copies are identical. CI on the branch: test and guards success.

Roles: no worker ran (the worker CLI was not signed in in the cloud container); the session coded, an independent subagent reviewed. Second look in this thread: diff read, tests re-run, privacy grep clean, missing report and PR link in `STATE.md` added.

Low, no action: canvas key matched by base name at any depth; keys with a path prefix do not match; backticks are dropped in the whole cell.

For the human: one real brief run against a project with design canvas boards (the fix was proven on fixtures only).

## Learned

- Nothing new.
