Target: dev
Milestone: -
Batch-branch: claude/project-thread-6mwom8
Urgent: no
Mode: thread
Fix-pack: 2026-12-11-skill-pair-guard
Version: Unreleased (patch)
Tracker: none

Order of the owner (2026-12-11), from a read-only security and structure review of the foreman skills.

## F1 Fix: `disable-model-invocation` for release, deploy, update

Problem: no skill sets `disable-model-invocation`; the rule "no PR, merge, release, deploy without an order" exists only as text.
Expected: `foreman-release`, `foreman-deploy`, `foreman-update` carry `disable-model-invocation: true`.
Board: no interface
Acceptance: frontmatter test per skill. Open question to the owner before work: the flag also stops threads from loading these skills through the Skill tool (decision card).

## F2 Fix: guard for the duplicated skill pairs

Problem: `.claude/skills/<name>` and `template/.claude/skills/<name>` exist as copies (delegation, fixpack, batch, milestone, deploy). Nothing checks that they stay equal; `foreman-delegation` differs today only by `{{PROJECT_NAME}}` in the description.
Expected: a test that fails when a pair drifts, with `{{PROJECT_NAME}}` replaced by `foreman`; part of `scripts/test-all.sh`.
Board: no interface
Acceptance: `bash scripts/test-skill-pairs.sh` exits 0 on the tree and exits 1 on a drifted copy (negative case inside the test); `bash scripts/test-all.sh` green.
