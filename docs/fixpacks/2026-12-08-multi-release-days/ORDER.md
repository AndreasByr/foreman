Target: dev
Milestone: -
Batch-branch: claude/project-thread-q0d3x8 (own thread branch; batch/dev is used by the parallel release-hygiene pack)
Urgent: no
Fix-pack: 2026-12-08-multi-release-days
Mode: manual
Version: 0.2.12 (Unreleased)
Tracker: none

## F1 Fix: autopilot-check accepts several release days

Problem: `context.releaseDay` holds one weekday. The release reminder in `template/scripts/lib/autopilot-check.mjs` compares one number.
Expected: `context.releaseDay` is one weekday name or a list of names (`["Monday","Thursday"]`). Names are case-insensitive, unknown names are ignored, nothing valid falls back to Friday. `autopilot.releaseWeekday` and `FOREMAN_RELEASE_WEEKDAY` accept one number or a list (env: comma or space separated). The reminder fires on every listed day at `releaseHour`. `settings.releaseWeekday` stays (first day) for old callers, new `settings.releaseWeekdays` is the list.
Board: no interface
Acceptance: `node template/scripts/test-autopilot-check.mjs` is green; new tests are red before.

## F2 Fix: check-config validates releaseDay

Problem: `scripts/check-config.sh` does not check `context.releaseDay` at all.
Expected: valid are "", a weekday name, or a non-empty list of weekday names (no duplicates needed). Anything else fails with a clear message. Root and template copy stay identical.
Board: no interface
Acceptance: `bash scripts/test-check-config.sh` green; new cases red before.

## F3 Fix: installer, docs and skills describe the list; foreman releases Monday and Thursday

Problem: install.sh, skills (`foreman-release`, setup question catalog, `foreman-project`), `docs/CONVENTIONS.md`, `batch-run.md`, `payload.md` talk about one day. The repo root `.foreman.json` says Friday.
Expected: wording says "one day or a list"; default for new projects stays Friday; repo root `.foreman.json` `context.releaseDay` is `["Monday","Thursday"]`. CHANGELOG entry (Improved) with Upgrade line.
Board: no interface
Acceptance: `bash scripts/test-all.sh` green (installer default test keeps Friday).
