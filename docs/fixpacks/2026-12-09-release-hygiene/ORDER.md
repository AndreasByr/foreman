Target: dev
Milestone: -
Batch-branch: batch/dev
Urgent: no
Fix-pack: 2026-12-09-release-hygiene

Source: improvement review run 1 (V04, V01, V21, V06), plan approved by the human on 2026-12-08.

F1 Fix: CHANGELOG `Unreleased` has two `### New` headings and doubled upgrade sentences (V04). Clean it up and make `scripts/test-changelog.sh` fail on a repeated heading or sentence. Board: no interface.
F2 Fix: nine fix pack `STATE.md` files still say uat-ready or awaiting-* although released, two use statuses outside the list (V01). Set them to the true state. Board: no interface.
F3 Fix: no check keeps `STATE.md` from drifting (V21). `scripts/state-lint.mjs`: status in the status list; merged unit with `PR: -` is an error; uat-ready older than 14 days is a warning. Board: no interface.
F4 Fix: README prompt and prompt builder link `blob/main/docs/agent-install.md`, which exists on main only after the release (V06). Check that linked main paths exist, and block the Pages deploy while they are missing on main. Board: no interface.
F5 Fix: release day for foreman itself is Monday, not Friday (human, 2026-12-08). `.foreman.json` `context.releaseDay`; the setup default stays Friday. Board: no interface.
Out of scope: several release days per week (own thread).
