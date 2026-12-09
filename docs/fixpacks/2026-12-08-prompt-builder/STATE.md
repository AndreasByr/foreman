Status: done · since 2026-12-08 · merged to dev (c8154da)
Target: dev
Branch: claude/project-thread-qj48ki
PR: #57 (merged)
Next: UAT by the human; Pages stays off until the human's go
Batch-branch: claude/project-thread-qj48ki
Lock: free
Tracker: -
Pretest-round: 0

# Fix pack 2026-12-08-prompt-builder

Start commit: 785061d

## Points

| # | Type | Title | Status | Check | Red → green (SHA) | Commit |
|---|---|---|---|---|---|---|
| F1 | fix | Prompt logic module with tests | done | `node scripts/test-prompt-builder.mjs` | bb341a2 → 5ba5e5a | 5ba5e5a |
| F2 | fix | The page | done | same test plus rendered check (axe, 4 widths) | bb341a2 → 5ba5e5a, review fixes 67452d4 + round 2 | 5ba5e5a |
| F3 | fix | Pages workflow, manual only | done | same test | bb341a2 → 5ba5e5a | 5ba5e5a |

## Review

- Round 1 (validation): needs-attention, 7 findings (region name on pre, Google Fonts, status spoke on load, focus marker, mono scope, unpinned actions, trigger check). All fixed in 67452d4, 4 checks red on the parent tree.
- Round 2 (validation): needs-attention, 1 medium (status test could not go red), 2 low (OFL text and copyright lines missing, hint did not return after a copy). Fixed in the round-2 commit; the status test was mutation-checked (goes red when the note defaults to the hint text).
- Gates after round 2: test-prompt-builder 94/94, test-all exit 0, axe clean at 320/390/1024/1280 with no overflow, sloplint 0 FAIL (1 WARN measure, 1 rejected waiver wording, both unchanged since round 1), privacy scan clean.

## Inherited red

## Log

- 2026-12-08 · board approved by the human (palette 60/30/10 with onyx only as black, no borders, Inter and Space Grotesk, prompt links GitHub and agent-install.md)
- 2026-12-08 · F1 test red on stub (bb341a2, exit 1)
- 2026-12-08 · wrapper exit 5 (workers not logged in), tasks handed to a sonnet subagent per foreman-delegation
- 2026-12-08 · F1–F3 green (5ba5e5a); session made text-only edits to copy (README wording, explanation section)
- 2026-12-08 · review round 1 fixed (67452d4), round 2 fixed (test, OFL.txt, hint)
- 2026-12-08 · PR #57 merged to dev (c8154da) after green CI
