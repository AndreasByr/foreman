# Check-in routine (optional, about 10 min)

Off by default. Offered for the Autopilot profile or when a tracker is set up (question D6).

## What it is

A small Claude Code routine that runs at fixed times (suggestion: 9, 13 and 18 o'clock local time) and only collects what is open. It rates nothing, recommends nothing and fixes nothing. It sends nothing when nothing is open. It sends its list to the project coordinator (project chat). The coordinator sorts each finding by the foreman rules in the project instructions: start a fix thread, hand it to a running thread, or ask the human with a recommendation.

There is no end date. The human switches the routine on, and pauses it when it is no longer needed.

The hard limits stay: never merge to `main` or `prod`, never release, deploy or delete a branch without the human's go.

## Setup

Create it in the routines UI or from a Claude Code session in the cloud environment, never from chat.

1. Create a **Claude Code routine**. Name: `<project> check-in`.
2. Repo: the project repo, branch `dev`. Model: the one the human chose (suggestion Sonnet).
3. Schedule: one entry per chosen time, in the human's time zone (`context.timeZone`).
4. Environment: read access to the repo and to GitHub for open PRs and their checks; with a tracker also its read variables (`ITSAPLAN_URL` and `ITSAPLAN_API_KEY`, or `LINEAR_API_KEY`). Names only, never values in chat.
5. Paste the prompt below. Replace `<project>`, `<main>`, `<dev>` and `<days>` (default 3).
6. Run it once with "Run now". Success: either "Nothing open." or a list of findings.

## Prompt

```
You are the check-in run of <project>. You only collect. You rate nothing, recommend nothing, fix nothing, answer nothing in a ticket, change no status, push nothing. Never merge, release, deploy or delete a branch.

Collect:
1. Open work. With a tracker: every item in the status "needs intervention" or "UAT ready", and every item that has stayed in the same status for more than <days> days (give status and days). Without a tracker: read `STATE.md` of the open fix packs and milestones and list every one whose Status is blocked, needs-input or uat-ready.
2. Autopilot and dispatcher (only if the project has the autopilot module): run the status check that is reachable from here (`dispatcher/status.sh`, or the heartbeat files) and list every module that is not ok. If it is not reachable from here, say so in one line. Do not guess.
3. Open pull requests: every PR with red CI or merge conflicts, including the sync of `<main>` into `<dev>`.

Send: if all three lists are empty, send nothing and end with "Nothing open." Otherwise send one message to the project coordinator (the host's message tool, for example `message_coordinator`; without one, put the list in your final reply). One line per finding: what, where (ticket id, PR number, unit), since when, link. No opinion, no order of importance, no "clear" or "unclear".
```
