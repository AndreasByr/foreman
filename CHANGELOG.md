# Changelog

## Unreleased

### New

- **Warning when the gateway login expires.** New `dispatcher/gateway-check.sh` (hourly, cron line in `crontab.example`) sends one 1-token request per `task-*` alias and writes the heartbeat `gateway`. The existing watcher alarms on `error` (alias, HTTP status, short reason) or when the check stops running (`heartbeat.limits_minutes.gateway`). Before, an expired upstream login such as the ChatGPT route was hidden by the Claude fallback. Optional `gateway` block in the dispatcher `config.json`; nothing changes without the cron line.
- **Worker usage is measured, and workers start lean with a turn limit.** The delegation wrapper now writes one `Usage:` line per attempt (tokens, cache, estimated cost at list price, turns) into the result and report file, and `node scripts/measure.mjs` sums them per role and model in `docs/metrics.md`; attempts without data are counted separately, never as zero. Workers start without skills, without MCP servers outside `[mcp.*]` and with only the built-in tools named in `allowed_tools` (`[claude] lean`, default on); the first request of a worker shrank from about 102 KB to 25 KB (measured in this repo with Claude Code 2.1.355 and an empty user profile; a full profile saves more). New optional settings in `[defaults]` and per role: `max_turns` (shipped with 100), `max_budget_usd` and `effort`; a reached limit is named as the cause. Bare mode of Claude Code does not use the subscription login, so `CLAUDE_CODE_SIMPLE` (and an inherited `CLAUDE_CODE_MAX_TURNS`) never reaches a worker and exit code 5 names it as a possible cause.

### Upgrade
- Files: dispatcher update required: `dispatcher/gateway-check.sh`, `dispatcher/gateway-check.mjs`, updated `dispatcher/README.md`, `config.example.json`, `crontab.example`. The gateway check changes no project files.
- Steps: pull the foreman checkout on the dispatcher machine, add the cron line from `crontab.example` and `heartbeat.limits_minutes.gateway` in `config.json`. Only for projects with a LiteLLM gateway.
- Files: `./install.sh <project> --update` replaces `tools/delegate/run_task.py`, its test and README, and `scripts/lib/measure.mjs`; read the dry-run list first.
- Steps: if your workers used servers from `.mcp.json`, skills, or tools allowed only in the project settings, move the servers to `[mcp.*]` and the tools to `allowed_tools` in `tools/delegate/config.toml`, or set `[claude] lean = false`. Add `max_turns = 100` to `[defaults]` if your `config.toml` is kept.
- Optional: the `gateway` block in `config.json` (`aliases`, `timeout_seconds`, variable names). `pass_env`, `webhook_format` and `mainAutoMerge` stay as before.

## 0.2.13 (2026-12-14)

### New

- **Boards need evidence, and a script checks them.** Boards are no longer drawn from memory. `foreman-brief` (`references/design-first.md`, steps 2 to 4) and `foreman-fix` now build a board only from approved boards and base components, write one evidence row per new element (element, source, script result, skill check, one-sentence reason) in `docs/design-reference/belege/<YYYY-MM-DD>-<topic>.md`, run the board check before the board is shown, name the result and the evidence file in the question to the human, and commit the evidence with the board. Without evidence there is no approval question. The template gets `scripts/design-board-check.mjs` plus `scripts/test-design-board-check.mjs`. The rules come from `design.boardRules` in `.foreman.json` (`roundAllowed`, `maxRadius`, `surfaceSelectors` with `surfaceBorder`, `accentToken` with `accentAllowed`, `badgeSelectors` with `badgeDot`, `since`, and the paths `boardsDir`, `evidenceDir`, `baselineFile`); a rule without a key is off, and without the block the script checks nothing; selector parts are whole class or tag names of the element itself. Old boards and their findings go into `docs/design-reference/board-check-bestand.json` (`--write-baseline`), every new finding is an error. The CI template runs the test and the check. `foreman-ux-ui` has a "Board check" section; project rules in `docs/design.md` win. `foreman-milestone`, `foreman-fixpack` and `foreman-dispatch-run` stop at planning with `needs-input` ("Evidence missing for <board>") when a named board has no evidence file. Rule 9 of the `CLAUDE.md` template names the evidence file.

### Upgrade
- Files: `./install.sh <project> --update` adds `scripts/design-board-check.mjs` and its test and replaces the skills `foreman-milestone`, `foreman-fixpack`, `foreman-dispatch-run`, the CI workflow and `AGENTS.md`/`CLAUDE.md` rule 9 where they are template-owned; read the dry-run list first.
- Steps: update the plugin, add `design.boardRules` to `.foreman.json` (only the rules your `docs/design.md` has), run `node scripts/design-board-check.mjs --write-baseline` once to record old boards, then `node scripts/design-board-check.mjs` (exit 0). This version does not change the dispatcher, so no pull of the foreman checkout on the dispatcher machine is needed (dispatcher update not required).
- Optional: change `evidenceDir` or `baselineFile` in `design.boardRules` if you want other names. `pass_env`, `webhook_format` and `mainAutoMerge` stay as before.

## 0.2.12 (2026-12-09)

### New

- **Optional module `improvement-review`: a regular look at the whole project.** A routine that analyses the project on a fixed rhythm, proposes an exact number of improvements, sorted by benefit, with problem, evidence, proposal and effort, and plans them to the next release. It is read-only: no commit, branch, pull request or tracker change, and implementation starts only on the human's go. Off by default; switch it on at setup (question D7, `foreman-setup`) or with `./install.sh <project> --project <slug> --modules improvement-review`. Everything project-specific is in the `improvementReview` block of `.foreman.json`: `firstRun`, `intervalDays` (default 14), `items` (25), `model`, extra `branches` whose `STATE.md` files are read, `stateDirs`, `codeSearch`, `releaseRules`, `report` target, `fullSweepEvery` and `memoryKey`. The prompt in `docs/routines/improvement-review.md` has no placeholders. Token cost: `scripts/improvement-review-due.mjs` decides in one line whether today is a run day (`DUE` or `SKIP`), so off weeks read nothing; a real run reads `STATE.md` files first, skips items the last report already closed, and scans only what changed since the last run except every third run. `scripts/check-config.sh` validates the block. Different from the check-in routine (D6): that one lists what is open now, this one looks for what should be better.

- **Design work always runs on the strong model.** New thread category `design` (design boards, `foreman-design-file`, design canvas, UI board work) with the fixed class `strong`, next to `brief`, `roadmap`, `architecture` and `bugRetry`. Project block v10 names it in the Models paragraph (still under 3300 bytes), `.foreman.json` `models.threads.design` is `strong`, and `scripts/check-config.sh` accepts the category. `docs/CONVENTIONS.md`, `docs/WORKFLOW.md` and `foreman-project-mode` list it.

- **Prompt builder page.** `site/` holds a static page that explains foreman and builds one prompt from eleven click questions (language, new or existing repo, profile, experience, agent, GitHub, tracker, workers, UI, release, project name and goal). The prompt links the repo and `docs/agent-install.md`, so the agent in the project chat starts without setup questions and asks only for what was left open. The release question lets you pick one or more weekdays. Nothing is sent or stored. `.github/workflows/pages.yml` publishes `site/` to GitHub Pages, started by hand only; Pages stays off until the maintainer enables it.

- **One skill for UX and UI basics: `foreman-ux-ui`.** A lean plugin skill with two parts. Part A applies the UX rules (the project's `docs/ux-rules.md`, or a bundled copy of the default set when the project has none). Part B adds 26 one-line UI details (D1 to D26) for surfaces, borders, dark mode, color, icons, motion, viewport, images and loading feedback, with recipes in a reference file. Every number is a default that the project fixes in `docs/design.md`; project rules win. The skill gives hints with a recommendation and never blocks, like the UX rules. It works without other skills; the recommended `better-*` skills are named as an optional addition for more depth. `foreman-role-review` roles 1 and 2 use it.

- **Two more UX rules: failed optimistic updates and loading timing.** `docs/ux-rules.md` of the template gets S10 (confirmed): an optimistic update that fails rolls back and says so, or offers Undo or "Try again" where rolling back would lose input. S11 (proposed): a spinner or skeleton appears only after `loading_delay_ms` (200) and then stays at least `loading_min_ms` (400); both values are new rows of the Parameters table. `scripts/ux-check.mjs` knows the two parameters and lists S10 and S11 as review-only rules, the pattern catalogue has the rows "Optimistic update" and "Loading indicator", and the skill `foreman-ux-ui` carries the same rule file.

### Improved

- **README starts with two prompts.** The README says foreman is built for a Claude project (project chat plus one thread per work package) and gives two copy-paste prompts: start a new project, or switch an existing one. Both point to the GitHub repo, so they work before the plugin is installed. The install steps for the agent moved to `docs/agent-install.md`; the README keeps only the way in. The measurements section is gone from the README (it stays in `docs/learnings.md`).

- **Several release days per week.** `context.releaseDay` takes one weekday name or a list, for example `["Monday","Thursday"]`; a single name keeps working and new projects still get `Friday`. The release reminder of the dispatcher check fires on every listed day at `releaseHour`. `autopilot.releaseWeekday` and `FOREMAN_RELEASE_WEEKDAY` accept a list too. `scripts/check-config.sh` rejects unknown day names, empty lists and non-string entries. The skills `foreman-release`, `foreman-setup` (question catalog) and `foreman-project` and `docs/CONVENTIONS.md` describe the list. foreman itself releases on Monday and Thursday.

### Upgrade
- Files: `./install.sh <project> --update` replaces `scripts/check-config.sh`; local edits there are lost, read the dry-run list first. Projects with the module `improvement-review` also get `scripts/improvement-review-due.mjs`, its test and `docs/routines/improvement-review.md`. `docs/agent-install.md`, the README and `site/` live in the foreman repo only.
- Steps: run `./install.sh <project> --update`, update the plugin, then refresh the project instructions with `foreman-project-mode` (block v10). This version does not change the dispatcher, so no pull of the foreman checkout on the dispatcher machine is needed (dispatcher update not required).
- Optional: add `"design": "strong"` to `models.threads` in `.foreman.json`; without it the block default applies. To use the module `improvement-review`: `./install.sh <project> --project <slug> --modules <your existing modules>,improvement-review` (existing values stay), set `firstRun` and `enabled` in `improvementReview`, run `bash scripts/check-config.sh` and `node scripts/improvement-review-due.mjs --today <firstRun>`, then create the routine as in `foreman-setup` `references/improvement-review.md`. The routine can fire weekly (when `intervalDays` is a multiple of 7, otherwise daily); the due check skips the other days. `pass_env`, `webhook_format` and `mainAutoMerge` stay as before.
- UX rules: `docs/ux-rules.md` and `docs/ux-patterns.md` are project files and are not overwritten. To use S10 and S11, add the two rule rows, the two Parameters rows (`loading_delay_ms`, `loading_min_ms`) and a decision-log row by hand; `./install.sh <project> --update` brings the `scripts/ux-check.mjs` that accepts them. Without these rows nothing changes.
- Release days: nothing to do for an existing valid single day; `bash scripts/check-config.sh` now fails on an unknown or non-string `context.releaseDay` (for example `Fri`), fix the name once. To release on two days, set `context.releaseDay` to a list in `.foreman.json` and run `bash scripts/check-config.sh`; `./install.sh <project> --update` replaces `scripts/lib/autopilot-check.mjs` and `scripts/check-config.sh` (local edits there are lost, read the dry-run list first). The dispatcher machine reads the check script from the project, so no pull of the foreman checkout is needed.

## 0.2.11 (2026-12-08)

### New

- **UX rules as hints at planning.** Projects with a UI (`ux.enabled` in `.foreman.json`, asked by `foreman-project`) get `docs/ux-rules.md`: rules for information amount (U1–U9) and consistency (K1–K11), rules for modals, popovers and inactive buttons (N1–N3, confirmed), proposed rules for input edges and states (N4, S), a Parameters table with adjustable values, a Decided deviations table and a decision log. `foreman-brief`, `foreman-fix`, the board step, `foreman-role-review` and `foreman-pretest` read plans and screens against it and point out each broken rule with a recommendation; the human decides to change the plan or keep the deviation, and a kept deviation is recorded so it is not raised again. Nothing blocks: hints never turn a unit into `needs-input`. `scripts/ux-check.mjs` has `rules` (guard for the rule file), `measure` (checks a measurements file written by the browser pass), `scan` (finds buttons that can be inactive in source) and `gate`. `docs/ux-patterns.md` is the pattern catalogue with deviation ids, `docs/ux-check.md` holds the measurement format and an optional 0 to 100 scoring. Off by default; without `ux.enabled` nothing changes.

- **Context check before work starts.** Project block v8 has a `Context check` rule: coordinator and thread first check that an order fits this project (repo, goal, scope). On a mismatch they say so in one short line and wait for the human's yes before they start (no branch, worker or PR meanwhile). Fitting orders start without a question. `foreman-delegation` gets the matching step 0: what is compared, that only a clearly other repo, product or goal is a mismatch (new files, new milestones and follow-ups are not), and the message in the project language. The block limit rises from 2900 to 3300 bytes.

### Upgrade
- Files: `./install.sh <project> --update` replaces the skill `foreman-delegation` and adds `scripts/ux-check.mjs`, `scripts/test-ux-check.mjs` and `docs/ux-check.md`; local edits there are lost, read the dry-run list first. `docs/ux-rules.md` and `docs/ux-patterns.md` are project files: they are added once and never replaced.
- Steps: run `./install.sh <project> --update`, update the plugin, then refresh the project instructions with `foreman-project-mode` (block v9). To use the UX hints: set `"ux": {"enabled": true}` in `.foreman.json`, adjust the Parameters table in `docs/ux-rules.md`, run `node scripts/test-ux-check.mjs`. This version does not change the dispatcher, so no pull of the foreman checkout on the dispatcher machine is needed.
- Optional: projects with an own skill that replaces `foreman-delegation`: add the same check as the first step. `pass_env`, `webhook_format` and `mainAutoMerge` stay as before.

## 0.2.10 (2026-12-07)

### Fixed

- **`brief-check` finds design canvas boards.** A board file `<name>.dc.html` now matches the board `<name>`; before, the base name kept `.dc` and every coverage row gave `board-file`.
- **`brief-check` reads approval from `canvas.json`.** Projects using the design canvas record approval in `canvas.json` next to the boards (`"<file>.dc.html": { "title": "... · freigegeben am 06.12.2026" }`). That title now counts as approval, with the same phrases as in the board file ("approved on" / "freigegeben am"). No approval in either place still gives `board-approval`; a broken `canvas.json` counts as no approval.
- **`brief-check` accepts two more source forms.** Backticks around board or frame names are dropped, and `no surface (<note>)` / `keine Oberfläche (<note>)` with a note in brackets is valid. Both were rejected as `source-invalid`.

### Upgrade
- Files: `./install.sh <project> --update` replaces `scripts/brief-check.mjs` and `scripts/test-brief-check.mjs`; local edits there are lost, read the dry-run list first.
- Steps: run `./install.sh <project> --update`, then `node scripts/test-brief-check.mjs`. This version does not change the dispatcher, so no pull of the foreman checkout on the dispatcher machine is needed (dispatcher update not required).
- Optional: re-run `node scripts/brief-check.mjs <brief>` on briefs that failed with `board-file`, `board-approval` or `source-invalid` because of `.dc.html` boards. `pass_env`, `webhook_format` and `mainAutoMerge` stay as before.

## 0.2.9 (2026-12-07)

### New

- **Gap check before every brief handoff.** `foreman-brief` gets a mandatory step 4b, also after "go" and per brief when several are written at once. The brief carries a `## Coverage` table: one row per entry (per role), screen, step, tab, dialog, confirmation, state (empty, loading, error, no permission, not found) and width (1280, 1024, 390, 320 px), each with a source (`<board> › <frame>`, `existing: <route> @ <commit>`, `no surface`, or `missing`, which stops the handoff). Every clickable element of a board needs a drawn target or "not in this milestone: <reason>". Entries are checked against the code of the target branch and the open batch branches. Fixed decisions hold no open assumption. All gaps go to the human in one round of questions with a recommendation each.
- **`scripts/brief-check.mjs`** checks a brief mechanically (coverage section, an entry row per capability, no `missing` source, boards exist, carry an approval line and draw every named frame, click targets, the four widths, no open assumption in the fixed decisions, "no UI" briefs say what the user sees). Exit 0 ok, 1 findings, 2 usage. `--patterns <file>` adds forbidden phrases for other languages. Tests: `scripts/test-brief-check.mjs`.
- **Planning and acceptance in `foreman-milestone` and `foreman-fixpack`.** `brief-check` is the first planning step; the board check reads the coverage table row by row against the board files; all gaps go out in one `needs-input` question during planning. A built element, tab, dialog or state without a frame on an approved board is a strong deviation, "missing data" covers content only.

### Improved

- **Design-first and brief template.** A board draws every step, tab and dialog its title names, and the title says what it draws. Empty, error, no-permission frames and 390 and 320 px are frames of their own. The template has the sections Coverage, Click targets and Visibility, a mandatory screenshot criterion for the four widths, and "open assumptions" under "Never include".

### Upgrade
- Files: `./install.sh <project> --update` adds `scripts/brief-check.mjs` and `scripts/test-brief-check.mjs` and replaces the skills `foreman-milestone` and `foreman-fixpack`; local edits there are lost, read the dry-run list first.
- Steps: run `./install.sh <project> --update`, then update the plugin (skill `foreman-brief`). Existing briefs stay valid until their next handoff; `node scripts/brief-check.mjs <brief>` shows what a new brief would need. This version does not change the dispatcher, so no pull of the foreman checkout on the dispatcher machine is needed (dispatcher update not required).
- Optional: projects with own skills that take precedence over the foreman skills (for example a milestone, fix pack or dispatcher-run skill with a "board check" section): add the same three rules there. (1) Planning: run `node scripts/brief-check.mjs <brief>` first, check the coverage table against the board files row by row, and ask all gaps in one `needs-input` question in the same planning. (2) Acceptance: a built element, tab, dialog or state without a frame on an approved board is a strong deviation, not "missing data". (3) Before a brief is handed over: the gap check 4b of `foreman-brief`. `pass_env`, `webhook_format` and `mainAutoMerge` stay as before.

## 0.2.8 (2026-11-28)

### New

- **Optional check-in routine in the setup.** `foreman-setup` (question D6) offers a small routine, off by default, for the Autopilot profile or when a tracker is set up. It asks only for the times (suggestion 9, 13 and 18 o'clock local time) and the model (suggestion Sonnet). At those times the routine lists what is open: tracker items that need intervention or are UAT-ready, items that stay long in one status, autopilot and dispatcher state, open PRs with red CI or conflicts (also the sync of `main` into `dev`). It sends the list to the project coordinator and sends nothing when nothing is open. It rates nothing, recommends nothing and fixes nothing. No end date: pause the routine when it is no longer needed. Prompt and steps: `references/check-in-routine.md` of the setup skill.
- **Project block v7: check-in rule for the coordinator.** The coordinator sorts each finding: start a fix thread, hand it to a running thread, or ask the human with a recommendation. UAT lists use the format Where / How to test / What is right. The block limit rises from 2600 to 2900 bytes.

### Upgrade
- Files: nothing in the project changes; the plugin carries the new reference.
- Steps: this version does not change the dispatcher, so no pull of the foreman checkout on the dispatcher machine is needed. Update the plugin, then refresh the project instructions with `foreman-project-mode` (block v7). Keep the `Check-in` paragraph only if you create the routine.
- Optional: run `foreman-setup` question D6 to create the routine. `pass_env`, `webhook_format` and `mainAutoMerge` stay as before.

## 0.2.7 (2026-11-28)

### New

- **Links between wiki pages.** Relative `.md` links in `docs/wiki` (also across audiences) become Notion links at publish. A link to a folder (`./` or `../<slug>/`) points to the audience overview page. A link to a missing page stops the run with `broken link` and a line number (exit 4, before any request, also with `--dry-run`). Links to pages that do not exist yet are written in a second pass; links that stay open give `unresolved link` and exit 1. Anchors and link titles are dropped, code spans and code blocks are not touched. The comparison reads Notion's internal link form, so the next run reports `unchanged`. Projects that used a fixed Notion address for the overview can switch to the folder link.
- **A failed wiki run archives nothing.** If a page fails to create or update, no page is archived in that run and the run exits 1 (`archive skipped`). The next run archives as usual.

### Fixed

- **Wiki root that is a Notion wiki (database).** Creating pages under such a root answered 404, the sync archived the old pages first and ended with an empty wiki. The sync now tries a page parent first, and on 400/404 asks once whether the root is a database and creates the pages with its title property. Page roots cost no extra request.

### Upgrade
- Files: `./install.sh <project> --update` replaces `scripts/docs-notion.mjs`, `scripts/lib/docs-notion*.mjs`, `scripts/lib/docs-wiki*.mjs`, `scripts/test-docs-notion.mjs`, `scripts/test-docs-wiki.mjs` and the skill `foreman-wiki`; local edits there are lost, read the dry-run list first.
- Steps: run `./install.sh <project> --update`, then `node scripts/docs-notion.mjs --wiki --dry-run`. A wiki that links to missing pages now exits 4 until the link is fixed. This version does not change the dispatcher, so no pull of the foreman checkout on the dispatcher machine is needed (dispatcher update not required).
- Optional: replace fixed Notion addresses of the overview page with `[Overview](./)`. `pass_env`, `webhook_format` and `mainAutoMerge` stay as before.

## 0.2.6 (2026-11-27)

### New

- **Local overlay `.foreman.local.json` for the pretest runner.** The runner merges an optional, git-ignored `.foreman.local.json` over `.foreman.json` (objects merge, arrays and values of the local file replace). Addresses and production hosts can stay out of the repository; the guards check the merged result. The installer adds the file to the project's `.gitignore`. A broken local file stops the run with exit code 2 and does not echo its content.

- **`base_url_env` for the gateway address.** `[gateway]` in `tools/delegate/config.toml` accepts `base_url_env`, the name of the variable that holds the gateway address (default `FOREMAN_GATEWAY_URL`). An installation whose environment already uses another name sets it once; `base_url` still wins.

### Fixed

- **Model rule did not take effect (block v6).** The project instructions held the model table without an action, without model IDs and without the human's explicit request, so threads kept the project default. The block (v6) states the table as the human's standing choice and carries the IDs from `models.ids`; `foreman-project-mode` and `docs/WORKFLOW.md` name the platform limit and the fallback. `check-config.sh` validates `models.ids`. Upgrade steps: refresh the project instructions with `foreman-project-mode`; set `models.ids` in `.foreman.json` (keys `strong`, `standard`, `cheap`, values the exact model IDs).

### Upgrade
- Files: `./install.sh <project> --update` replaces `tools/delegate/run_task.py`, `scripts/pretest-run.mjs`, `scripts/lib/pretest-run.mjs` and `scripts/test-pretest.mjs`; local edits there are lost, read the dry-run list first. `docs/test-login.md` and `tools/delegate/config.toml` stay yours.
- Steps: run `./install.sh <project> --update`. This version does not change the dispatcher, so no pull of the foreman checkout on the dispatcher machine is needed. To use the overlay, move the values out of `.foreman.json` into `.foreman.local.json`, add that file to `.gitignore` (new installs get the line) and make sure the file exists where the work run starts.
- Optional: the overlay and `base_url_env` (merge it into your `[gateway]` table by hand); without them nothing changes. `pass_env`, `webhook_format` and `mainAutoMerge` stay as before.

## 0.2.5 (2026-11-23)

### New

- **Alarm when a module stops.** Every module now writes a heartbeat: one JSON file per module in `<workdir>/status/` or `FOREMAN_STATUS_DIR`. The dispatcher writes its own beat and one per project, `state-mirror.mjs` writes `tracker-sync`, and any script can use `node dispatcher/heartbeat.mjs beat`. A new watcher (`dispatcher/watch.sh`, every 15 minutes, own timer) judges the beats as error, stale or never reported. Alarms go to the webhook, a push URL or a tracker ticket (`alarm.channels`), once per problem, again after `alarm.repeat_hours`, with one recovery message. `dispatcher/status.sh` shows all modules and exits 1 when one is not ok. A failing step now ends in an error beat.
- **STATE.md is a gate (block v4).** Without autopilot, project threads let `STATE.md` drift. Now the update is a gate before every report and PR in `foreman-delegation`, `foreman-fixpack` and `foreman-milestone`, and the block (v4) says so. The project chat checks that the branch or PR changes `STATE.md` before it passes a UAT list or PR link on. New `scripts/check-state-touched.mjs` runs in the `foreman-guards` workflow: a PR that changes code or fix pack and milestone files without a unit `STATE.md` goes red (PRs from `main`, `dev`, `sync/*`, `dependabot/*`, `renovate/*` and `foreman-update*` and `agent/foreman-update*` are skipped; a deleted `STATE.md` does not count).
- **Slimmer STATE template.** The header gets `Branch:`, `PR:` and `Next:`. The fix pack table drops the Areas and Board columns and shows red and green runs in one column. The mirror script reads the same fields as before.
- **After-merge step also for manual threads (block v5).** The step "`STATE.md` to its next status, run the mirror, only then close the thread" lived only in the autopilot run. A project thread that merged on the human's "go" and closed skipped it, so the tracker kept the old status. Now `foreman-delegation` defines the After-merge step, `foreman-batch`, `foreman-fixpack` and `foreman-milestone` point to it, and the block (v5) carries one line.
- **Mirror and tracker client are tested together.** `state-mirror.mjs` names the client methods it needs. A test compares them with the real itsaplan and Linear clients and with the test fake, and scans the mirror source so the list cannot go stale. A client that lacks a method now stops the mirror at once with the file to check, not with `client.project is not a function`.
- **`install.sh --update` warns about files it does not ship.** The update report (also with `--dry-run`) lists scripts in `scripts/` and `scripts/lib/` that this foreman version does not ship, and the old folder `docs/fixpakete/`. Nothing is deleted or changed because of it; if such a file replaced a foreman script, remove or rename it by hand.
- **Dispatcher limits are asked for, not defaulted.** The cap of 3 starts per run is now `max_tasks_cap` in `dispatcher/config.json` (default 3, at most 10). Each project has `max_tasks`, and `cooldown_minutes` is set at top level (default 45) or per project. The dry run prints a `limits` line per project and an `Ask the human for this value` line for every value that is not set. Setup, project start and update ask for these values instead of keeping the defaults. `max_tasks: 0` is no longer a pause: it is invalid (warning, the cap is used); to pause a project, set `"enabled": false`. `cooldown_minutes` is capped at 24 h (1440 min); an invalid project value falls back to the top-level value, then to 45.

### Upgrade
- Files: `./install.sh <project> --update` replaces the three skills, the two `_TEMPLATE/STATE.md` files, `.github/workflows/foreman-guards.yml` and adds `scripts/check-state-touched.mjs` with its test. It also replaces `scripts/state-mirror.mjs` (client check). The update warning lives in the foreman checkout, not in your project. Nothing else changes.
- Steps: update the foreman plugin in claude.ai or with `/plugin update`, then run `foreman-project-mode` (refresh) in the project; it replaces the block (v3 or v4) with v5 (2 min). The dispatcher code changes in this version, so pull the foreman checkout on the dispatcher machine (see the alarm and limits entries below). Open PRs without a `STATE.md` change turn red after the update; add the state file to them. Put the update itself on a branch named `foreman-update-<version>`.
- Optional: nothing new to set. `pass_env`, `webhook_format` and `mainAutoMerge` stay as before. Existing `STATE.md` files keep working; the new header lines are optional there.
- Alarm files: new `dispatcher/heartbeat.mjs`, `dispatcher/watch.mjs`, `dispatcher/watch.sh`, `dispatcher/status.sh` and the systemd units `dispatcher/systemd/foreman-watcher.service` and `.timer`; `scripts/state-mirror.mjs` and `scripts/lib/heartbeat.mjs` via `./install.sh <project> --update`.
- Alarm steps: pull the foreman checkout on the dispatcher machine, install the watcher timer (or the cron line in `crontab.example`), set `alarm` in `config.json`, and set `FOREMAN_STATUS_DIR` for the tracker sync if you want its beat.
- Alarm optional: nothing changes without `alarm` in `config.json`; the watcher then uses the webhook only.
- Files (dispatcher limits): the dispatcher code changed, so pull the foreman checkout on the dispatcher machine.
- Steps/Optional (dispatcher limits): Before the pull: a project that uses `max_tasks: 0` as a pause must be set to `"enabled": false`, because 0 is now invalid and the cap applies. Answer the questions. Run `./dispatch.sh --dry-run`, set `max_tasks` and `cooldown_minutes` per project in `config.json`, and optionally `max_tasks_cap`. Otherwise nothing changes if you set nothing: the defaults stay 3 starts per run and 45 min cooldown.

## 0.2.4 (2026-11-22)

### New

- **Model rule per thread category (block v3).** `.foreman.json` gets an optional `models` block: `threads` maps categories (`question`, `fixpack`, `milestone`, `brief`, `roadmap`, `architecture`, `bugRetry`, `release`, `docs`) to a class (`strong`, `standard`, `cheap`), plus `coordinator` and `effort`. Defaults: standard everywhere, strong for brief, roadmap, architecture and a bug after a failed first fix. The block carries the table and the project chat sets the class when it opens a thread. Classes, no version numbers. `scripts/check-config.sh` validates the block.

### Upgrade
- Files: `scripts/check-config.sh` is replaced by `./install.sh <project> --update` (validates the new `models` block). Nothing else changes.
- Steps: update the foreman plugin in claude.ai or with `/plugin update`, then run `foreman-project-mode` (refresh) in the project; it replaces the block v2 with v3 (2 min). Edit `models` in `.foreman.json` first if you want other classes. The dispatcher code does not change in this version, so no pull of the foreman checkout on the dispatcher machine is needed.
- Optional: `models` in `.foreman.json`; without it the defaults apply. `pass_env`, `webhook_format` and `mainAutoMerge` stay as in 0.2.2.

## 0.2.3 (2026-11-22)

### Fixed

- **`foreman-update` in chat finds the changelog itself.** The skill used to read `VERSION` and `CHANGELOG.md` only from a checkout the human names, and asked for it. It now fetches `VERSION`, `CHANGELOG.md`, `update-classes.json` and `docs/MODULES.md` from the public raw URLs of `AndreasByr/foreman`. The tag comes from the latest release (no `v` prefix), fallback `main`. It asks only when both lookups fail. The module list comes from the fetched `docs/MODULES.md`, so modules such as `docs-notion` are known in chat.

### Upgrade
- Files: none replaced by `--update` in this version; `./install.sh <project> --update` only sets the version number. The fix is in the plugin skill `foreman-update`.
- Steps: update the foreman plugin in claude.ai or with `/plugin update` (2 min). The dispatcher code does not change in this version, so no pull of the foreman checkout on the dispatcher machine is needed.
- Optional: nothing new. `pass_env`, `webhook_format` and `mainAutoMerge` stay as in 0.2.2.

## 0.2.2 (2026-11-22)

### New

- **One owner per rule, smaller work run.** Review gate, "hand nothing on", evidence rule and version number rule now have one owner each; the others point to them (the board check lives in the milestone skill and, because a fix pack run does not load that skill, in a guarded copy in the fix pack skill), and `scripts/test-rules.py` fails when one is repeated. `docs/PRINCIPLES.md` now says two review rounds, as the skills do. A work run reads no more than in 0.2.1 (`node scripts/measure-reads.mjs`, part of `scripts/test-all.sh`): milestone 42,714 B (was 43,065 B), fix pack 40,766 B (41,475 B), batch 32,276 B (32,320 B). The README shows these numbers and lists the setups that are not tested regularly.

- **Module `docs-notion`**: one-way mirror of the repo docs to Notion, one page per file, the overview as parent page of its parts. The repo wins: edits made in Notion are overwritten on the next run. Run with `node scripts/docs-notion.mjs [--dry-run]`; the batch run calls it after each merge through `scripts/post-merge.d/`. Needs `NOTION_API_KEY` and `docsNotion.rootPageId` in `.foreman.json`. No model writes to Notion; the script respects Notion's rate and size limits. The old name `notion` is refused with a hint to `docs-notion`.
- **`wiki` block in `.foreman.json`** (module `docs-notion`, default off): `enabled`, `language`, `audiences`, `rootPageId`, `forbidden`. The installer adds it without overwriting an existing block.
- **Skill `foreman-wiki`**: how to write and maintain the wiki pages in `docs/wiki/` (only from internal docs, one folder per audience, checked text, published by hand at release time).
- **Milestone wiki todo**: with `wiki.enabled`, milestones carry a "Check whether the wiki needs an update" todo and a `Wiki:` line in the STATE.md header. `state-mirror.mjs --unit <id>` requires that line in every status except `done`; without `--unit` a missing line is only a warning for closing statuses.

- **Wiki publishing** (`node scripts/docs-notion.mjs --wiki`): pages from `docs/wiki/` go to Notion under their audience page. A scan for internal terms, hosts, secrets and forbidden terms runs first; a hit stops the run before anything is sent, also in the dry run. The docs mirror never includes `docs/wiki/`.

- **Gateway preset in the installer**: `--gateway-url`, `--fallback-model` and `--chatgpt-via-gateway accepted-risk` write the active gateway preset (`scripts/gateway-preset.py`), with a reachability check and a dry run; ChatGPT routing only after explicit acceptance.

- **Project mode for Claude Code projects.** New chat skill `foreman-project-mode` writes the foreman rules into the project instructions (project chat triages, the thread executes, same header, gates and branch rules, push and merge only on the human's go). Applied by the coordinator's settings tool or pasted by the human; the block is versioned, so a refresh after an update compares it. `foreman-fix`, `foreman-brief`, `foreman-setup` and `foreman-project` point to it; a thread runs a fix pack itself instead of handing it to a second session.
- **itsaplan project template** the template file `itsaplan-project-template.json` (imported into itsaplan under the name `foreman`) (`plugins/foreman/skills/foreman-setup/references/itsaplan-project-template.json`): columns and labels in English. `foreman-setup` imports it once per workspace, `foreman-project` creates new projects from it. `scripts/check-config.sh` reports names that are not English.

- **Update notice from the dispatcher.** Once per project and version, the dispatcher sends a `foreman update available` webhook message when the project runs an older foreman version. With `tracker-itsaplan` it also creates a ticket in "Action Required". Config keys `foreman_version_source`, `foreman_repo` and `update_notice`; see `dispatcher/README.md`.

### Upgrade
- Files replaced by `--update` (this change): the repo skills `foreman-delegation`, `foreman-milestone`, `foreman-fixpack`, `foreman-batch`, `foreman-deploy`, `foreman-dispatch-run` (with `references/batch-run.md`). Local edits there are lost; read the dry-run list first. Rollout orders for installed projects: `docs/rollout/`.
- An existing docs-notion project gets the wiki files from `--update`, but the `wiki` block in `.foreman.json` only from `install.sh <project> --modules docs-notion` (the update never edits that file); the state-mirror, milestone template and skill files are replaced by `--update`.
- A template does not change projects that already exist; rename their columns and labels by hand to the English names (list in `docs/trackers.md`) or run `scripts/check-config.sh` to see which.
- Files replaced by `--update`: `scripts/autopilot-check.*`, `scripts/check-config.sh`, `.claude/skills/foreman-dispatch-run/references/batch-run.md` and `.claude/skills/foreman-batch/`. `dispatcher/dispatch.mjs` is not in the project; it is updated on the dispatcher machine (see Steps). Project-owned files stay; `CLAUDE.md`, `AGENTS.md`, `.claude/settings.json` and `tools/delegate/config.toml` are never overwritten, the update prints a diff for them: merge by hand. The classes are in `update-classes.json`. New in `scripts/` and it comes with the update: `scripts/measure.mjs` and its test `scripts/test-measure.mjs`.
- Steps: run `./install.sh <project> --update --dry-run`, read the list, then `./install.sh <project> --update` (new). Update the dispatcher code on the dispatcher machine (pull the foreman checkout there), then reload the config. Check scripts and `fire_command` now see only `PATH`, `HOME`, `LANG` and the names in `pass_env`; if your check script needs `GITHUB_TOKEN`, `ITSAPLAN_*`, `FOREMAN_*` or proxy variables, list them in `pass_env`. A webhook whose host is neither Discord nor Slack needs `webhook_format` in `config.json`; otherwise nothing is sent. `main` in the merge window starts only with `autopilot.mainAutoMerge: true` in `.foreman.json` (default `false`); set it to keep the old behavior. Claude Code projects: refresh the project instructions with `foreman-project-mode` (block v2). Installations that use `LLM_GATEWAY_KEY` or `LLM_GATEWAY_URL` rename them to `FOREMAN_GATEWAY_KEY` and `FOREMAN_GATEWAY_URL` (names only; the values stay with you).
- Optional: run `bash scripts/check-config.sh`; it now warns when your check script does not support `--no-fetch`. A `timeout` per role in `tools/delegate/config.toml` (merge by hand from the template), and `node scripts/measure.mjs` for `docs/metrics.md`.
- Update notice: the dispatcher machine needs the new dispatcher code (pull the foreman checkout there). For tickets, list `ITSAPLAN_URL` and `ITSAPLAN_API_KEY` in the project's `pass_env`. Optional keys in `dispatcher/config.json`, names only: `foreman_version_source`, `foreman_repo`, `update_notice`.

## 0.2.1 (2026-11-20)

- **Fix: Claude workers in cloud sessions.** `claude_login = "inherit"` is the default, so workers use the session's subscription login; other providers' keys, tracker keys and tokens are stripped. `ANTHROPIC_API_KEY` is no longer accepted. A login failure skips further Claude attempts and exits 5; the session hands the task to its own subagent.

### Upgrade
- Files: `tools/delegate/run_task.py` (replace).
- Steps: in `tools/delegate/config.toml` set `claude_login = "inherit"` under `[defaults]`; remove any `ANTHROPIC_API_KEY` from the environment of workers.
- Optional: none.

## 0.2.0 (2026-11-20)

- **Central dispatcher** (`dispatcher/`): a cron or systemd job checks every project every 10 minutes with `scripts/autopilot-check.sh` and starts work runs by API. No model in the loop, no tokens. The hourly delegation routine is now Plan B for people without a server.
- **Pretest inside the work run**: headless Playwright with a test login, screenshots against the approved boards, axe (WCAG 2.2 AA), five review roles, result file with a `Verdict:` line. No computer-bound routine any more.
- **Tracker modules**: `tracker-itsaplan` (recommended), `tracker-linear`, or none. Without a tracker, answers and UAT approvals live in `docs/answers/` and `docs/uat/`.
- **Intervention made visible**: tracker column "Action Required" plus a mandatory comment with question, options, recommendation and how to answer.
- **UAT checklists** in the ticket for every unit that is ready for UAT.
- **Gateway module**: LiteLLM example for Ollama plus a ChatGPT plan, Claude subscription as fallback.
- **Agent-neutral**: `--agent opencode|other` writes `AGENTS.md`; a git pre-push guard works without Claude hooks.
- **Recommended skills** (`skills.recommended.json`): installed only after confirmation, globally or per project.
- **Claude plugin and marketplace**: install with `/plugin marketplace add AndreasByr/foreman` or "Add marketplace" in claude.ai; no zip uploads.
- **New chat skills**: `foreman-setup` (guided interview with time estimates), `foreman-project` (full or quick), `foreman-quick` (one-shot prompt for demos).
- **Removed**: Notion module.

### Upgrade
- Files: the dispatcher (`dispatcher/`), `scripts/autopilot-check.*`, `scripts/pretest*`, `.claude/skills/foreman-dispatch-run/`, `docs/routines/` (all new or replaced).
- Steps: replace the module name `notion` by a tracker module or none; `--update` needs `"foreman"` (your installed version) in `.foreman.json`, so set it first if the file has none.
- Optional: modules `tracker-itsaplan`, `tracker-linear`, `gateway`, `autopilot`, `pretest`.

## 0.1.0 (2026-11-17)

First release.

### Upgrade
- None. First release.
