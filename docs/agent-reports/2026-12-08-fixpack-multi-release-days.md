# Fix pack 2026-12-08-multi-release-days

Summary: 3 of 3 fixes done, 0 analyses, 0 blocked. Review round 1: needs-attention (one medium, fixed in R1; lows noted). Evidence: `bash scripts/test-all.sh` exit 0 on fd8a50a.

| # | Title | Result | Cause (one sentence) | Commit | Test |
|---|---|---|---|---|---|
| F1 | autopilot-check: several release days | done | the reminder compared one weekday number | 63e6108, R1 | template/scripts/test-autopilot-check.mjs |
| F2 | check-config validates releaseDay | done | the key was never validated | 26c6163 | scripts/test-check-config.sh |
| F3 | docs, skills, repo config | done | wording and repo config said one day | a6943c7 | scripts/test-all.sh |

Changes in behaviour: `context.releaseDay` is a name or a list; `autopilot.releaseWeekday` and `FOREMAN_RELEASE_WEEKDAY` take a number or a list; invalid values fall back to Friday instead of disabling the reminder. Repo root `.foreman.json`: `["Monday","Thursday"]`. `scripts/test-itsaplan-skills.py` `CHANGELOG_LINES` 120 to 150 (the changelog grew past the old window).

Open (low): padded names pass autopilot but fail check-config; empty `releaseDay` means Friday in the dispatcher check although the question catalog offers "no fixed day".

Only the human can prove: the first real reminder on a Monday or Thursday at `releaseHour` with a `release-ready` unit (needs a running dispatcher).

Learned: the README size table caps each work run at the 0.2.1 baseline, so a wording change in `batch-run.md` or `payload.md` must be byte-neutral. The wrapper returns exit 5 in cloud sessions; the subagent route works.
