# Improvement review routine (module `improvement-review`, off by default)

A Claude Code routine that looks at the whole project every few weeks and ends in a ranked list of improvements plus a plan to the next release. It analyses and plans only. It changes nothing.

All project values live in `.foreman.json`, block `improvementReview`. The prompt below has no placeholders: edit the block, not the prompt.

| Key | Meaning | Default |
|---|---|---|
| `enabled` | master switch | `false` |
| `firstRun` | date of the first run, `YYYY-MM-DD` | empty |
| `intervalDays` | days between runs; the routine may fire more often, the due check skips the other days | `14` |
| `items` | exact number of improvements | `25` |
| `model` | model class for the run (`strong`, `standard`, `cheap`; ids in `models.ids`) | `strong` |
| `branches` | extra branch patterns whose `STATE.md` files are read, besides `branches.dev` and `branches.production` | `[]` |
| `stateDirs` | folders with fix packs and milestones (list every folder name your project uses) | `docs/fixpacks`, `docs/milestones` |
| `codeSearch` | name of a code search tool to try first; grep and read are the fallback | empty |
| `releaseRules` | extra release rules as short sentences, for example "no patch releases on line 0.1.x" | `[]` |
| `report` | `host-doc`: full report in the host's document or page tool, short message with the link; `chat`: everything in the message | `host-doc` |
| `fullSweepEvery` | every N-th run scans the whole code; the runs in between scan what changed since the last run | `3` |
| `memoryKey` | name of the project memory note that holds date, link, key points and open decisions of the last run | `improvement-review` |

Release day comes from `context.releaseDay`, the time zone from `context.timeZone`, the target branch from `branches.dev`. Read-only means: no commit, no branch, no pull request, no tracker change, no deploy; the only writes are the report and the memory note. Production tenants and data are never touched.

## Prompt

```
You are the improvement review run of this project. You analyse and plan only. You change nothing: no commit, no push, no branch, no pull request, no tracker change, no release, no deploy. Follow the rules in CLAUDE.md and the project instructions.

Step 0, cost gate. Run `node scripts/improvement-review-due.mjs`. If the line starts with SKIP, answer with that one line and stop: read nothing else, write nothing. If it starts with ERROR, report the line to the project coordinator and stop. If it starts with DUE, note `run=<n>` and `full-sweep=yes|no` and continue.

Step 1, memory and last run. Read the project memory note named by `improvementReview.memoryKey` (release dates, decisions of the human, preferences) and the report of the last run (link in that note; with `report` = `chat` the note itself holds the item list). For each item of the last run decide: done, still open, dropped. Never propose done or dropped items again. Open items may return with the note "still open since <date>". No memory or no last report: this is the first run, say so.

Step 2, state first. Read every `STATE.md` below `improvementReview.stateDirs` on the branches `branches.dev`, `branches.production` and every branch matching `improvementReview.branches`; then open pull requests with CI state, and the CI and deploy state of the dev and production branches. Only after that read code and docs. Record in one line what is running and what is blocked.

Step 3, analysis in two parts.
(a) The product: code, UX, security, accessibility, performance, tests, data and migrations, docs. With `full-sweep=yes` scan the whole code; with `full-sweep=no` start from `git log` and `git diff --stat` since the date of the last run and widen only where a finding needs it. If `improvementReview.codeSearch` names a tool, try it first; if it is not reachable, use grep and read and say so in one line.
(b) The way of working: the foreman flow itself, fix pack and milestone quality, CI and deploy, tracker, design references, recurring rework in `docs/learnings.md` and `docs/agent-reports/`.

Step 4, the list. Exactly `improvementReview.items` items, sorted by benefit. Each item: problem, evidence (file and line, PR, date), proposal, effort in concrete time. No invented evidence: mark what you did not check as an assumption. Do not pad: if fewer real items exist, fill with the strongest assumptions, marked as such.

Step 5, plan to the next release. Which items, as which fix packs (with pack id) or milestones, on which day, with a recommendation and a one-sentence reason each. Releases only on `context.releaseDay`; dates are targets, quality comes first. Apply every sentence of `improvementReview.releaseRules`. Target branch for the work: `branches.dev`. Never propose work that needs a production tenant or data.

Step 6, report. With `report` = `host-doc`: publish the full result as a private page or document in the host's tool (title with the date, in the project language `context.language`) and send a short message with the link; with `chat`: put it all in the message. The message to the project coordinator (the host's message tool, else your final reply): first line what the human must do now, then the top 5, the recommended plan, and the one question: go for the plan? Every recommendation carries one sentence "Reason: ...". Implementation starts only on the human's explicit go.

Step 7, memory. Write or update the note named by `improvementReview.memoryKey`: date, link, key points, open decisions, the item ids still open. Keep it under 4 KB; with `report` = `chat` include the item list.

Style: project language, short, first line = what to do now, concrete times, no filler.
```

## Schedule and cost

- Fire the routine weekly on the weekday of `firstRun` when `intervalDays` is a multiple of 7, otherwise daily. The due check makes every other day a one-line run that reads nothing. A schedule of "every 14 days" does not exist in cron; the due check replaces it.
- Cost per run: a skip run is one command and one line. A real run reads STATE files first, then only what changed (except every `fullSweepEvery`-th run), and skips items the last report already closed.
- Nothing is created without the human's go: the routine itself is set up in the routines UI or from a cloud session, never from chat (see `references/improvement-review.md` of the `foreman-setup` skill).
