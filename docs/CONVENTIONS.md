# Conventions

Every file in foreman follows these. Skills, templates and prompts use the same words for the same things.

## Language and voice

- English. Short sentences. No marketing words.
- Prompts for agents describe what to achieve, not how. They say "the Agent", never a product or model name.
- Model names appear in exactly one place: `tools/delegate/config.toml`. Skills and prompts name a role, never a model.

## Names

| Thing | Name |
|---|---|
| Repo skills (installed into a project) | `.claude/skills/foreman-<name>/SKILL.md` |
| Chat skills (plugin `foreman`) | `plugins/foreman/skills/foreman-<name>/SKILL.md` |
| Placeholders in templates | `{{PROJECT}}` (slug, lowercase), `{{PROJECT_NAME}}` (display name) |
| Milestone | `M001`, folder `docs/milestones/M001/` |
| Fix pack | `<YYYY-MM-DD>-<slug>`, folder `docs/fixpacks/<id>/` |
| Agent report | `docs/agent-reports/<YYYY-MM-DD>-<slug>.md` |

## Branches

| Branch | Environment | Rule |
|---|---|---|
| `prod` | production | only `main → prod`, on release day(s), after human approval |
| `main` | staging | only via batch PR or release order, never a direct push |
| `dev` | dev / next version | work branches merge here |
| `batch/main`, `batch/dev`, `batch/mNNN` | collection branches | agents push finished work here, one batch PR per window |
| `agent/<slug>` | work branch | one per run, deleted after its commits are in the target |

A project without staging uses only `main` and `dev`; the installer asks.

## Unit status (field `Status:` in `STATE.md`)

`planning` · `slice` · `rework` · `validation` · `batch-pr` · `fixpack` · `awaiting-merge` · `pretest-waiting` · `pretest-running` · `needs-input` · `uat-ready` · `release-ready` · `done`

A unit is a milestone or a fix pack. `STATE.md` is the only source of truth for its status. Trackers (itsaplan, Linear) are mirrors written by `scripts/state-mirror.mjs`, never by a model.

Task kinds of the dispatcher check (`TASK|<kind>|<unit>|<info>`): `pretest-run` · `pretest-result` · `input-received` · `uat-approved` · `batch` (unit `batch:dev` or `batch:main`) · `release-reminder` · `coding`.

Pretest verdict (last line of `docs/pretest/<unit>-round-N.md`): `Verdict: fix-round | uat-ready | intervention`. The status for an intervention is `needs-input`; its question is the section `## Open question` of `STATE.md`. Answers start with `Answer <unit>:`, approvals read `UAT <unit> approved`.

Modules in `.foreman.json`: `tracker-itsaplan` or `tracker-linear` (exclusive, none = no tracker), `delegate`, `gateway`, `autopilot`, `pretest`. Agent: `claude-code`, `opencode` or `other`. The chat skills read the project data from the `context` block (`stagingUrl`, `devUrl`, `testTenant`, `offLimits`, `language`, `timeZone`, `releaseDay` (one weekday name or a list of names), `workRun`). Thread models: `models.threads` maps a thread category (`question`, `fixpack`, `milestone`, `brief`, `roadmap`, `architecture`, `design`, `bugRetry`, `release`, `docs`) to a class (`strong`, `standard`, `cheap`); `models.coordinator` and `models.effort` (`low`, `medium`, `high`) are single values. `models.ids` (optional; keys `strong`, `standard`, `cheap`; values the model ID per class) fills the `<ids>` placeholder of the block. `scripts/check-config.sh` rejects unknown categories, classes and malformed IDs. The block of `foreman-project-mode` carries the table. The merge window uses `context.timeZone` with `autopilot.batchHours`, `autopilot.waitHours` and `autopilot.mainAutoMerge`.

Environment variable names are exact and contain no spaces: `ITSAPLAN_URL`, `ITSAPLAN_API_KEY`, `ITSAPLAN_WEB_URL`, `LINEAR_API_KEY`, `GITHUB_TOKEN`, `OLLAMA_API_KEY`, `GATEWAY_AUTH_TOKEN`, `GATEWAY_BASE_URL`, `GATEWAY_HEADERS`, `CLAUDE_CODE_OAUTH_TOKEN`, `TEST_LOGIN_SECRET_DEV`, `TEST_LOGIN_SECRET_STAGING`. Documents name variables, never print values.

The gateway key, URL and extra header are `GATEWAY_AUTH_TOKEN`, `GATEWAY_BASE_URL` and `GATEWAY_HEADERS`. Never export them as `ANTHROPIC_*` globally: the wrapper sets `ANTHROPIC_BASE_URL`, `ANTHROPIC_AUTH_TOKEN` and `ANTHROPIC_CUSTOM_HEADERS` for the one gateway worker process only, and passes none of the `GATEWAY_*` names (nor the old `FOREMAN_GATEWAY_*` and `LLM_GATEWAY_*` names) to a Claude worker. Existing installations that still use `FOREMAN_GATEWAY_URL`, `FOREMAN_GATEWAY_KEY` or `FOREMAN_GATEWAY_HEADERS` keep working: the wrapper reads the old name when the new one is not set. `[gateway] base_url` in `config.toml` wins over `GATEWAY_BASE_URL`.

Other `STATE.md` header fields: `Target: dev | main`, `Batch-branch:`, `Lock: free | <ISO time> <run id>`, `Tracker: <id> | -`, `Pretest-round: <N>`. The status line reads `Status: <status> · since <UTC YYYY-MM-DDTHH:MMZ> · <note>`.

## Delegation roles

| Role | Writes code | Purpose |
|---|---|---|
| `discuss`, `uat` | – | the session itself: talk to the human, accept results |
| `research` | no | read the codebase, answer a question |
| `planning` | no | draft a plan for a large or unclear order |
| `validation` | no | review a diff after mechanical checks are green |
| `execution` | yes | complex change |
| `execution_simple` | yes | small, well-defined change |
| `completion`, `subagent` | no | short follow-up work, never code |

## Size limits (token budget)

| File | Limit |
|---|---|
| `CLAUDE.md` | about 2 KB, rules only |
| Text a hook injects at session start | about 1.5 KB |
| A `SKILL.md` | about 8 KB; details go into `references/*.md` next to it and are read on demand |
| History, reasons, incidents | `docs/learnings.md`, never in a skill |

A rule in a skill states what to do. Why it exists, and which incident caused it, goes into `docs/learnings.md` with a one-line pointer if needed.

## Project documents

Which documents a project has, where they live, who writes them and when a large one is split is set out in `docs/docs-rules.md`. Read it before you create or split a document.
