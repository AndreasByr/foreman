Status: fixpack · since 2026-12-07T13:10Z · planned
Target: dev
Branch: claude/fixpack-brief-check-canvas
PR: -
Next: F1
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
| F1 | fix | Find `.dc.html` boards | open | node scripts/test-brief-check.mjs | - | - |
| F2 | fix | Read approval from `canvas.json` | open | node scripts/test-brief-check.mjs | - | - |
| F3 | fix | Backticks and `no surface (<note>)` in sources | open | node scripts/test-brief-check.mjs | - | - |

All three points touch `scripts/brief-check.mjs` and its test; done one after another. Board: no interface (script only).

## Review

-

## Inherited red

-
