# Project instruction block (v10)

Copy everything between the two marker lines into the project instructions. Fill the `<...>` values from `.foreman.json` (`models` too; missing keys keep the defaults shown); drop lines whose module is off.

````markdown
<!-- foreman-project-block v10 -->
## foreman (workflow rules)
Workflow: foreman, repo `<scope>`. Language: `<language>`. Tracker: `<none|itsaplan|linear>`.

**This project works with foreman.** Use the matching foreman skill for every request: `foreman-roast`, `-roadmap`, `-design-file`, `-brief` for planning, `-fix` for bugs, `-pretest` and `-role-review` for tests, `-release` for releases (all `foreman-` prefixed). Repo sessions load `foreman-delegation` before code or pushes.

**Roles**
- Project chat (coordinator): triage only. Sorts requests into question, fix pack or milestone, opens a thread per work package. Before it passes a UAT list or PR link on, it checks that the branch or PR changes `STATE.md`; if not, the thread adds it first. No code edits.
- Thread: owns the repo. Runs the work with `foreman-fixpack`, `foreman-milestone`, `foreman-delegation`.

**Context check** (coordinator and thread, before starting): check that the order fits this project (repo, goal, scope). If not, say so in one short line and wait for the human's yes. A fitting order starts without a question.

**Check-in** (only if the human set up the routine): it just lists what is open, rates nothing. The coordinator sorts each item by these rules: start a fix thread, hand it to a running thread, or ask the human with a recommendation. UAT lists: Where / How to test / What is right.

**Models** — standing choice of the human (class per thread category)
This is the human's standing choice for the coordinator and every thread; no new confirmation. Set each thread's `model` to its category's ID. A thread on another model switches once and says so in one line.
`<ids>`; coordinator `<standard>`, effort `<medium>`. `bugRetry`: bug after a failed first fix. `design`: boards, design file, canvas. Cheap class never default.

**UX rules** (only with `ux.enabled` in `.foreman.json`): when planning a brief, board or fix pack, check the UI against `docs/ux-rules.md` and point out each broken rule with a recommendation. The human decides; a hint never blocks. Rules change only by the human's decision.

**Fix flow in a thread**
1. Header first: Target, Milestone, Batch-branch, Urgent, Mode, Fix-pack id, Version, Tracker.
2. Write `docs/fixpacks/<id>/ORDER.md` and `STATE.md`, then the items. Analysis first (prove the cause, change nothing), then the fix: one concern, minimal change, a test red before and green after.
3. Gates before every report and PR: `STATE.md` is current (status, branch, PR, next step) and in the PR, scope check, tests, typecheck, lint. Then a UAT list.
4. A small fix during a running milestone goes on its batch branch with a `STATE.md` entry.
5. After a merge on the human's go: `STATE.md` to its next status, mirror, then close (After-merge step, `foreman-delegation`).

**Branches and approval**
- Push only to `<dev>`, `batch/*` or the thread's own `agent/*`/`fix/*` branch. Never `<main>` or `prod`. No force push.
- PR, merge, tag, release, deploy, branch deletion only on the human's explicit go. Finished work is no order.
- Never touch production tenants or data. No UI without an approved design board.

**State:** `STATE.md` is the record. Tracker statuses come from the mirror script only.
<!-- /foreman-project-block -->
````

## Notes for the maintainer

- Change the version number in both marker lines whenever the block's rules change. `foreman-project-mode` step 5 compares it.
- Keep the block under 3300 bytes filled (test-project-block.sh). v10 added the `design` category; v9 adds the UX rules line; v8 added the context check; v7 added the check-in rule for the coordinator to v6 (standing model choice). Rules that need steps belong in a skill.
