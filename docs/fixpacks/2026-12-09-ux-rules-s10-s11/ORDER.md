Target: dev
Milestone: -
Batch-branch: claude/project-thread-an8bjh
Urgent: no
Mode: thread
Fix-pack: 2026-12-09-ux-rules-s10-s11
Version: Unreleased (patch), goes into 0.2.12
Tracker: none

Order of the owner (2026-12-09): add the two candidate UX rules from the report of fix pack 2026-12-09-ux-ui-skill to the release. Status as recommended and shown to the owner before the order: S10 confirmed, S11 proposed.

## F1 Fix: rules S10 and S11 in the rule file

Problem: optimistic updates and the timing of loading indicators have no rule; the loading values exist only as a default in the skill `foreman-ux-ui` (D25).
Expected: `template/docs/ux-rules.md` and the repo's `docs/ux-rules.md` get S10 (confirmed): "An optimistic update that fails rolls back and says so; where rolling back would lose input, the view offers Undo or Retry instead." and S11 (proposed): "A spinner or skeleton appears only after `loading_delay_ms` and then stays at least `loading_min_ms`." Parameters `loading_delay_ms` = 200 and `loading_min_ms` = 400 (used by S11). Decision log rows, pattern catalogue rows, review-only list in `docs/ux-check.md` and role 1 of `foreman-role-review`. The bundled copy in the skill stays byte-identical; the skill names S1–S11 and points D25 to S11.
Board: no interface
Acceptance: `node template/scripts/ux-check.mjs rules --root template` exits 0 with the new rules and parameters; `node template/scripts/test-ux-check.mjs` has a case that is red before the script knows the parameters and green after.

## F2 Fix: `ux-check.mjs` knows the new parameters and rules

Problem: the guard rejects unknown parameters and lists S10, S11 nowhere.
Expected: `loading_delay_ms` and `loading_min_ms` are known numeric parameters with the defaults above; S10 and S11 are review-only rules. Root copies of script and test equal the template.
Board: no interface
Acceptance: `node template/scripts/test-ux-check.mjs` green, `bash scripts/test-all.sh` green.
