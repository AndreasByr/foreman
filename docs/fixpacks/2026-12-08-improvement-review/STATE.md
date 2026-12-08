Status: uat-ready · since 2026-12-08T11:30Z · PR #58 merged to dev (c182c2d), waiting for UAT
Target: dev
Branch: claude/project-thread-mn9tad
PR: #58 (merged to dev c182c2d)
Next: UAT by the human
Batch-branch: batch/dev
Lock: free
Tracker: -
Pretest-round: 0

# Fix pack 2026-12-08-improvement-review

Start commit: 7028e27

## Points

| # | Type | Title | Status | Check | Red → green (SHA) | Commit |
|---|---|---|---|---|---|---|
| F1 | fix | Optional module improvement-review | done | bash scripts/test-all.sh (rc=0); node template/scripts/test-improvement-review-due.mjs | setup catalog test rc=1 on 7028e27 → rc=0 on branch; update test 2 red → green after scripts/update.py fix | see git log |

## Review

validation (opus, subagent because wrapper exit 5): needs-attention, 1 high (install command in changelog), 1 medium (missing --project), 5 low. All fixed in rework round 1; docs only plus first-run full sweep and rename SKIP not-today.

## Inherited red

-

## Log

- 2026-12-08: design: module (default off), config block in `.foreman.json`, due-check script, generic prompt in `docs/routines/`, setup question D7.
