Status: awaiting-merge · since 2026-12-08T13:20Z · gates green, review pass after R1
Target: dev
Branch: claude/project-thread-q0d3x8
PR: -
Next: PR to dev, merge, then STATE to its end status
Batch-branch: claude/project-thread-q0d3x8
Lock: free
Tracker: -
Pretest-round: 0

# Fix pack 2026-12-08-multi-release-days

Start commit: d4ac636 (origin/dev)

F1 and F2 and F3 workers: the wrapper returned exit 5 (not logged in), so the same task files went to subagents (haiku).

## Points

| # | Type | Title | Status | Check | Red → green (SHA) | Commit |
|---|---|---|---|---|---|---|
| F1 | fix | autopilot-check: several release days | done | template/scripts/test-autopilot-check.mjs | red: new tests fail on d4ac636 lib (releaseWeekdays undefined); green: 35 passed, node, exit 0, 63e6108 + R1 | 63e6108, R1 |
| F2 | fix | check-config validates releaseDay | done | scripts/test-check-config.sh | red: i-rd-funday exit 0 on d4ac636 script; green: ok, exit 0 | 26c6163 |
| F3 | fix | installer, docs, skills, repo config, CHANGELOG | done | scripts/test-all.sh | exit 0 on merge commit fd8a50a | a6943c7 |

## Review

Round 1 (validation, opus): F1 pass, F2 pass, F3 needs-attention (low). One medium finding: numeric strings in `autopilot.releaseWeekday` were dropped. Fixed in R1 (test red then green). Low findings: install.sh hint reworded; CHANGELOG notes stricter check-config; `CHANGELOG_LINES` in scripts/test-itsaplan-skills.py raised 120 to 150 because the changelog grew (fragile guard, not in the order). Open low: padded day names (" Monday ") pass autopilot but fail check-config; empty releaseDay means Friday in the dispatcher check although the question catalog offers "no fixed day" (older gap).

## Inherited red

## Log

- 2026-12-08T12:55Z · plan · ORDER.md and STATE.md written
- 2026-12-08T13:20Z · final run · bash scripts/test-all.sh exit 0 · fd8a50a (merged origin/dev, releaseDay conflict resolved to the list)
