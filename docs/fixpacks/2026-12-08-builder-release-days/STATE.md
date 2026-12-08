Status: review · since 2026-12-08 · F1 green, preview for the human
Target: dev
Branch: claude/builder-release-days
PR: -
Next: the human checks the preview; on OK PR to dev and merge on green CI
Batch-branch: claude/builder-release-days
Lock: free
Tracker: -
Pretest-round: 0

# Fix pack 2026-12-08-builder-release-days

Start commit: 92016fa

## Points

| # | Type | Title | Status | Check | Red → green (SHA) | Commit |
|---|---|---|---|---|---|---|
| F1 | fix | Release days as a multiple choice | done | `node scripts/test-prompt-builder.mjs` | 9ded4d5 → this commit | this commit |

## Review

- Gates: test-prompt-builder 102/102, test-all exit 0, axe clean at 320/390/1024/1280 incl. the open day picker, no overflow, sloplint 0 FAIL, privacy scan clean.
- One red check was wrong (it serialised the whole question, so the weekday list itself failed it); narrowed to options and hint.

## Inherited red

## Log

- 2026-12-08 · the human asked for free choice of one or more release days instead of Friday
- 2026-12-08 · wrapper exit 5 (workers not logged in), F1 built by a sonnet subagent
- 2026-12-08 · privacy scan found the human's name in docs/fixpacks/2026-12-08-multi-release-days/STATE.md (lines 1 and 5, from dev); replaced with the placeholder in this branch so CI stays green
