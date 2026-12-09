Target: dev
Milestone: -
Batch-branch: claude/project-thread-w5odm1
Urgent: no
Fix-pack: 2026-12-08-design-opus

F1 Fix: Design work always runs on the strong model.
Problem: the model rule has no category for design work (design boards, `foreman-design-file`, design canvas, UI board work). It falls under fixpack or milestone and runs on the standard class.
Expected: new thread category `design`, fixed class `strong`, in the project block (v10, under 3300 bytes), `.foreman.json` defaults, `check-config.sh` (repo and template), `foreman-project-mode` SKILL.md, `docs/CONVENTIONS.md`, `docs/WORKFLOW.md`, CHANGELOG.
Board: no interface.
Acceptance: `test-project-block.sh` and `test-check-config.sh` red before, green after; block under 3300 bytes.
