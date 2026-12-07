Status: awaiting-merge · since 2026-12-07T13:40Z · all points done, review pass
Target: dev
Branch: claude/fixpack-brief-check-canvas
PR: see branch
Next: human reviews and merges the PR to dev; release on go
Batch-branch: batch/dev
Lock: free
Tracker: -
Pretest-round: 0

# Fix pack 2026-12-07-brief-check-canvas

Start commit: 46bf819

Order given in a project thread without the batch header; the reference project name is replaced in ORDER.md (privacy denylist); target `dev` taken from the last fix packs of this repository. Workers could not run (the `claude` CLI is not signed in inside the cloud container), so the session coded after that failure.

## Points

| # | Type (fix / analysis) | Title | Status (open / in progress / done / blocked) | Check (test file or command) | Red → green (SHA) | Commit |
|---|---|---|---|---|---|---|
| F1 | fix | Find `.dc.html` boards | done | node scripts/test-brief-check.mjs | red on c30dd40 (6 failed) → green on 896eb65 | 896eb65 |
| F2 | fix | Read approval from `canvas.json` | done | node scripts/test-brief-check.mjs | red on c30dd40 (6 failed) → green on d19595e | d19595e |
| F3 | fix | Backticks and `no surface (<note>)` in sources | done | node scripts/test-brief-check.mjs | red on c30dd40 (6 failed) → green on 476a141 | 476a141 |

All three points touch `scripts/brief-check.mjs` and its test; done one after another. Board: no interface (script only).

## Review

Validation review (independent subagent, worker CLI not signed in): F1, F2, F3, changelog `pass`. Low findings, no action: canvas key matched by base name at any depth; keys with a path prefix do not match; backticks are dropped in the whole cell.

Final run: `bash scripts/test-all.sh` green after the ORDER.md privacy fix (privacy scan and the steps after it re-run). No production build in this repository (scripts only).

## Inherited red

-
