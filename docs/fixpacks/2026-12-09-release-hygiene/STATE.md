Status: uat-ready · since 2026-12-08T13:15Z · PR #61 merged to dev, waiting for UAT
Target: dev
Branch: claude/project-thread-jrdo99
PR: #61 (merged to dev)
Next: UAT by the human, then release 0.2.12 on Monday 2026-12-14 only on go
Batch-branch: batch/dev
Lock: free
Tracker: -
Pretest-round: 0

# Fix pack 2026-12-09-release-hygiene

Start commit: d4ac636

## Points

| # | Type (fix / analysis) | Title | Status (open / in progress / done / blocked) | Check (test file or command) | Red → green (SHA) | Commit |
|---|---|---|---|---|---|---|
| F1 | fix | CHANGELOG Unreleased cleaned, test guards it | done | bash scripts/test-changelog.sh | red on d4ac636 CHANGELOG (exit 1, "### New appears more than once") → green | 84cb976 |
| F2 | fix | STATE.md files set to true state | done | node scripts/state-lint.mjs | red (3 FAIL) → green (30 units, 0 warnings) | 84cb976 |
| F3 | fix | STATE lint | done | node scripts/test-state-lint.mjs | new script, 8 tests | 84cb976 |
| F4 | fix | Link check for main paths, Pages gate | done | node scripts/test-check-main-links.mjs | red on origin/main (3 FAIL) → green on tree | 84cb976 |
| F5 | fix | releaseDay Monday | done | grep releaseDay .foreman.json | - | 84cb976 |

Same commit: F1 to F5 are one concern (release hygiene); one commit per point is not needed, see Log.

## Review

Verdict needs-attention (1 medium: wrong version in local-overlay STATE, 0.2.5 instead of 0.2.6). Fixed in R1, verified against CHANGELOG line of the 0.2.6 section. Low findings left open: link scan covers README and site only; --ref with a flag as value. Review ran as a subagent (wrapper exit 5 in cloud).

## Inherited red

None.

## Log

- 2026-12-08T13:20Z · full run `bash scripts/test-all.sh` exit 0 on d4ac636 plus working tree
