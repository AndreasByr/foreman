Status: uat-ready · since 2026-12-22T10:15Z · PR #71 merged to dev; UAT with the human
Target: dev
Branch: claude/project-thread-o5saz1
PR: #71 (merged to dev, 4407431)
Next: UAT by the human (docs/uat/2026-12-22-worker-usage-limits.md), release later
Batch-branch: claude/project-thread-o5saz1
Lock: free
Tracker: -
Pretest-round: 0

# Fix pack 2026-12-22-worker-usage-limits

Start commit: 0b89cfa

## Points

| # | Type | Title | Status | Check | Red → green (SHA) | Commit |
|---|---|---|---|---|---|---|
| F1 | fix | worker usage recorded and summed | done | `python3 tools/delegate/test_run_task.py`, `node scripts/test-measure.mjs` | red e934588 → green f8eba4f | f8eba4f, R1 ff04e34 |
| F2 | fix | lean start, limits and effort per role | done | `python3 tools/delegate/test_run_task.py` | red e934588 → green f8eba4f | f8eba4f, R1 ff04e34 |
| F3 | fix | bare mode guard | done | `python3 tools/delegate/test_run_task.py` | red e934588 → green f8eba4f | f8eba4f, R1 ff04e34 |

## Review

Round 1 (validation, opus class, subagent after wrapper exit 5): F1 needs-remediation (2 medium: login failure recorded as a measured zero; a fully faked attempt heading in an answer was counted), F2 and F3 pass with 3 low. All fixed in R1 ff04e34: 4 new tests, red on f8eba4f, green after.
Round 2: F1, F2, F3 pass. 1 medium outside the code: `scripts/test-itsaplan-skills.py` searched only the first 150 changelog lines (raised by hand from 60 to 120 to 150 before) and turned red with the new entry. The check now looks for the template entry in the whole file (R2). No third round: one check and doc wording.

## Inherited red

None known.

## Open question

None.

## Log

- 09:17Z · plan · order stored; owner chose this pack on the decision card
- 10:05Z · F1 to F3 done by subagents after wrapper exit 5 (execution class, sonnet); R2 by the session (one test line, wording)
- 10:05Z · lean start measured by the session with a local fake API: first request 102,261 bytes full, 25,031 bytes lean, empty user profile
- 10:15Z · CI green, PR #71 merged to dev (4407431)
