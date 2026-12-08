Status: uat-ready · since 2026-12-08T12:40Z · PR #59 merged to dev (4db24f5), scheduled task created
Target: dev
Branch: claude/project-thread-mn9tad
PR: #59 (merged to dev 4db24f5)
Next: human checks the first run; follow-ups 2026-12-22 and 2027-01-05
Batch-branch: batch/dev
Lock: free
Tracker: -
Pretest-round: 0

# Fix pack 2026-12-08-improvement-review-foreman

Start commit: c182c2d

## Points

| # | Type | Title | Status | Check | Red → green (SHA) | Commit |
|---|---|---|---|---|---|---|
| F1 | fix | Improvement review configured for this repo | done | bash scripts/check-config.sh; bash scripts/test-all.sh | config only, no code | - |

## Log

- 2026-12-08: first run date set to today on the human's request; follow-ups every 14 days (2026-12-22, 2027-01-05).
- 2026-12-08: scheduled task "foreman improvement review" created (Tuesdays 08:33 Europe/Berlin, new thread per run). The repo keeps the sources under template/, so the task prompt uses template/scripts/improvement-review-due.mjs and template/docs/routines/improvement-review.md; no copy in the repo root.
