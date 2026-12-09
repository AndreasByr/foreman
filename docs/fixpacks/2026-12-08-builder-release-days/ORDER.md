Target: dev
Milestone: -
Batch-branch: claude/builder-release-days
Urgent: no
Fix-pack: 2026-12-08-builder-release-days
Mode: manual (project thread)

The human's feedback on the prompt builder: the release question hard-codes Friday. The user picks the release day and may pick several days. `context.releaseDay` takes one weekday name or a list (since PR #62).

## F1 Fix: release days as a multiple choice

Problem: option "Fixed day with staging" writes "release day Friday" into the prompt; no other day is possible.
Expected: the option reads "Fixed days with staging". Picking it shows the seven weekdays as checkboxes (none preselected). The prompt line is `Release: staging before production, releaseDay: ["Monday","Thursday"]` in the order of the week; with no day picked it ends in `releaseDay: open`. "Whenever it is ready" stays the recommended option. No borders, tokens only, focus visible, native checkboxes in a group with a name.
Board: prompt-builder, approved on 2026-12-08; the day picker reuses the option surface and radio styling. Preview as artifact for the human before the merge.
Acceptance: `node scripts/test-prompt-builder.mjs` red before, green after; axe clean at 4 widths.
