Target: dev
Milestone: -
Batch-branch: batch/dev (work branch of this thread: claude/project-thread-bmanf5, PR to dev)
Urgent: no
Mode: project thread
Fix-pack: 2026-12-07-context-check
Version: -
Tracker: none

## F1 Fix: context check before work starts

Problem: An order meant for one project was handed in to another project's chat. The agent there did the work without asking whether the order fits that project.
Expected: Coordinator and thread check, before they start, that an order fits the project (repo, goal, scope). On a mismatch they say so in one short line and wait for the human's confirmation. Fitting orders start without a question.
Where: Rule in the project block (`instruction-block.md`, v8), because the block is the one text both coordinator and thread always read. Details (what to compare, message wording, what is no mismatch) in `foreman-delegation` (`.claude/` and `template/.claude/`), which every repo thread loads before code or pushes.
Hints: `plugins/foreman/skills/foreman-project-mode/{SKILL.md,references/instruction-block.md}`, `scripts/test-project-block.sh`, `CHANGELOG.md` (Unreleased). The block limit may rise a little; the rule stays short.
Board: no interface
Acceptance: new assertions in `scripts/test-project-block.sh` red before, green after; `bash scripts/test-all.sh` green.
