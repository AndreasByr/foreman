Target: dev
Milestone: -
Batch-branch: thread branch `claude/project-thread-5tjq1l` (project without batch automation)
Urgent: no
Fix-pack: 2026-12-07-ux-rules

# Order: UX rules in foreman

Source: project chat, 2026-12-07. A set of UX rules from a reference project, generalized for every project with a UI.

Corrected reading (the human, same day): no rigid rules and no blocking acceptance. While planning (brief, board, fix pack) the Agent notices a broken UX rule, points it out with a recommendation, and the human decides.

## Points

- F1 Fix: rule file template `docs/ux-rules.md` with Parameters table, Decided deviations, decision log, maintenance; pattern catalogue `docs/ux-patterns.md`; `docs/ux-check.md` (measurement format, optional scoring).
- F2 Fix: `scripts/ux-check.mjs` (`rules` guard, `measure`, `scan`, `gate`) with tests. Hints never fail the run; only a broken rule file does.
- F3 Fix: hook into `foreman-brief` (gap check), `foreman-fix`, design-first, `foreman-role-review` (roles 1, 2, briefing), `foreman-pretest`, `foreman-design-file`, `foreman-project`, `foreman-setup`, project block v9, `foreman-delegation` (report line). Read budget stays at or below the 0.2.1 baseline.
- F4 Fix: changelog (Unreleased), learnings, update classes, test-all.

Constraints: public repo, no real project or person names; the project-specific part of the source stays out.
