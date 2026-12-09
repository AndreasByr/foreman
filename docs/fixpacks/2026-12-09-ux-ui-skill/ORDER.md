Target: dev
Milestone: -
Batch-branch: claude/project-thread-an8bjh
Urgent: no
Mode: thread
Fix-pack: 2026-12-09-ux-ui-skill
Version: Unreleased (patch)
Tracker: none

Source: a UI polish skill handed in by the human for a critical review, and the UX rules that already ship in `template/docs/ux-rules.md`. Order: review the handed-in skill, then merge its usable parts with the UX rules into one skill. One skill, no duplicated rules, project rules and `docs/design.md` win.

## F1 Analysis: review of the handed-in UI polish skill

Problem: the text claims exact values but contains ranges, sets an input border that fails the contrast it demands, repeats most of the recommended third-party skill `better-ui`, and ends with a blocking verdict although foreman's UX rules are hints.
Expected: list of contradictions, false precision and overlaps; a decision what stays and what goes.
Board: no interface
Acceptance: the findings are in the report under `docs/agent-reports/`.

## F2 Fix: plugin skill `foreman-ux-ui`

Problem: UX rules live in `docs/ux-rules.md`, UI details in no foreman file; a project without `ux.enabled` has neither.
Expected: `plugins/foreman/skills/foreman-ux-ui/` with Part A (UX rules: the project's `docs/ux-rules.md`, else a bundled copy of the template file) and Part B (UI details not covered by the `better-*` skills, written as defaults). Precedence stated, hints only, no blocking verdict, no brand values, no ranges presented as exact.
Hints: the bundled rule copy must stay byte-identical to `template/docs/ux-rules.md`.
Board: no interface
Acceptance: `bash scripts/test-ux-ui-skill.sh` is red before the skill exists and green after; `bash scripts/test-plugin.sh` green.

## F3 Fix: wire the skill in

Problem: nobody finds a skill that no list names.
Expected: README skill table row, one line each in roles 1 and 2 of `foreman-role-review`, changelog entry, test in `scripts/test-all.sh`.
Board: no interface
Acceptance: `bash scripts/test-all.sh` green.
