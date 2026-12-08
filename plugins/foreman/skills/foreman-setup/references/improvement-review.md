# Improvement review routine (optional module, about 10 min)

Off by default. Module name `improvement-review`. Offered in question D7.

## What it is

A routine that runs on a schedule, checks by a script whether this is a run day (default: every 14 days), and if so analyses the whole project, proposes exactly the chosen number of improvements and plans them to the next release. It changes nothing and starts nothing; implementation begins only on the human's go. The prompt and the meaning of every setting are in `docs/routines/improvement-review.md` of the installed project.

Different from the check-in routine (D6): the check-in lists what is open now; this one looks for what should be better.

## Setup

1. Install the module: `./install.sh <project> --project <slug> --modules <existing modules>,improvement-review` (an existing project: repeat its modules and add this one; the installer keeps existing values).
2. Edit `.foreman.json`, block `improvementReview`: set `firstRun` (a day on which the routine fires), `intervalDays`, `items`, `model`, and any of `branches`, `stateDirs`, `codeSearch`, `releaseRules`, `report`, `fullSweepEvery`, `memoryKey`. Then set `enabled` to `true`. `bash scripts/check-config.sh` must pass.
3. Test the gate: `node scripts/improvement-review-due.mjs --today <firstRun>` prints `DUE run=1 full-sweep=yes`; a day in between prints `SKIP`.
4. Create a **Claude Code routine** in the routines UI or from a cloud session, never from chat. Name: `<project> improvement review`. Repo: the project repo, branch `branches.dev`. Model: the class from `improvementReview.model`. Schedule: on the weekday of `firstRun`, at the hour the human chose, in `context.timeZone`. Environment: read access to the repo and GitHub; with a tracker its read variables (names only, never values in chat).
5. Prompt: the block between the fences in `docs/routines/improvement-review.md`. No placeholders to replace.
6. Run it once with "Run now". Success: either `SKIP ...` or a first report.

No end date. The human switches `enabled` to `false` or pauses the routine when it is no longer needed.
