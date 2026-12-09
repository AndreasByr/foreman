# foreman

You describe what you want. Claude plans it, cheaper models write the code, scripts check it, and you test the result before it ships. foreman sets this up in your repo and in your Claude chat, and it adapts to what you already have.

foreman is built for working in a Claude project: the project chat (the coordinator) sorts your requests, and each work package runs in its own thread that owns the repo. The rules are written into the project instructions, so every thread follows them. Without a project it also works in a single Claude Code session, with less hand-off.

## Start with a prompt

You do not install anything by hand. Open your Claude project, paste one of the prompts into the project chat and answer the questions. The agent follows [docs/agent-install.md](docs/agent-install.md).

**New project, foreman not installed yet:**

```text
I want to start a new project with foreman (https://github.com/AndreasByr/foreman).
foreman is not installed yet. Read
https://github.com/AndreasByr/foreman/blob/main/docs/agent-install.md
and follow path A (new project). Install the plugin if needed. If you cannot install
it yourself, tell me so and give me the steps to install it myself. Then run the setup
interview, set up the repo and write the foreman rules into the project instructions.
Ask me only what I must decide, one round at a time, with a recommendation and a
one-sentence reason each. Answer in my language.
```

**Existing project, switch it to foreman:**

```text
This project already has a repo and I want to switch it to foreman
(https://github.com/AndreasByr/foreman). Read
https://github.com/AndreasByr/foreman/blob/main/docs/agent-install.md
and follow path B (existing project). First inventory the repo and show me the result.
Install the plugin if needed. If you cannot install it yourself, tell me so and give me
the steps to install it myself. Install foreman without overwriting my files, keep my
CLAUDE.md, and write the foreman rules into the project instructions. Ask me only what
I must decide, one round at a time, with a recommendation and a one-sentence reason
each. Answer in my language.
```

## What you get

- **Projects that keep moving without you.** A small script on your server checks every 10 minutes what is due and starts a Claude Code run for it: build the next slice, merge a batch, run the browser pretest, take over your answer. No model is involved in that check, so it costs no tokens.
- **Less to test yourself.** Each change goes through tests, a scope check, a review and an automated browser pretest (screenshots, accessibility, five review roles). You only get what needs a second real account or a product decision, as a checklist in your ticket.
- **Lower cost.** The session model plans and accepts. The coding runs on cheaper workers (Ollama Cloud, your ChatGPT plan through a gateway, or Claude itself as fallback). Subscriptions only, no API billing needed.
- **One place to look.** Every unit of work has a ticket. When the agent needs you, the ticket moves to "Action Required" with the question, the options and a recommendation.
- **A fast lane for demos.** For a prototype, foreman writes one prompt that a single Claude Code session runs from idea to working app, without servers, tickets or schedules.

## What you need

| You have | You can use |
|---|---|
| A coding agent (Claude Code recommended, OpenCode or similar works) | Quick projects and the repo workflow |
| + a GitHub account | Branch model, batch PRs, CI guards |
| + a server, VPS or always-on machine | The autopilot (central dispatcher) |
| + [itsaplan](https://github.com/croffasia/itsaplan) (self-hosted, recommended) or Linear | Tickets, dashboard, answers and UAT approvals by comment |
| + Ollama Cloud key and/or ChatGPT plan | Cheap workers through the delegation wrapper or a LiteLLM gateway |

None of the extras is required. Without a tracker, questions, answers and UAT checklists live as files in the repo. Without a server, you start runs yourself or use a scheduled Claude Code routine as a fallback. Claude Code is the recommendation because its routines can be started by API, which is what the dispatcher calls.

## Install

The prompts above are the way in. The agent installs the plugin, runs the setup interview (about 10 minutes), runs `install.sh` and writes the project instructions. The steps it follows, including the manual plugin install, the `install.sh` options and the update path, are in [docs/agent-install.md](docs/agent-install.md).

An installed project is updated with `./install.sh --update <project>` (dry run with `--dry-run`), guided by `foreman-update`.

Later in a chat: "new project" starts `foreman-project`, "update foreman" starts `foreman-update`.

## How it works

```
you ──► chat ──► work run (Claude Code) ──► workers ──► checks ──► batch PR ──► pretest ──► you (UAT) ──► release
        idea,    slices, task files,         write code  tests,     every 4 h     browser,     checklist     Friday
        roadmap, acceptance                  (no git)    scope,                   axe, 5 roles in ticket
        briefs                                           review
                     ▲
                     └── central dispatcher (cron, every 10 min, no LLM)
```

- `STATE.md` is the single source of truth for each unit. A script mirrors it to the tracker; models never write tickets directly.
- Hand-off happens through files in the repo: briefs, task files, pretest results with a `Verdict:` line, reports.
- Checks are mechanical first: scope, tests, a test that was red before the fix, then a review. Guard rails are code: hooks and git hooks block pushes to `main`/`prod`, force pushes and remote deletions.
- The fixed context stays small: `CLAUDE.md` under 2 KB, details load as skills on demand.

Principles: [docs/PRINCIPLES.md](docs/PRINCIPLES.md). Lifecycle: [docs/WORKFLOW.md](docs/WORKFLOW.md). Lessons from real use: [docs/learnings.md](docs/learnings.md).

## Chat skills

| Skill | Use it to |
|---|---|
| `foreman-setup` | set up foreman for your situation, step by step |
| `foreman-project` | start a new project, full or quick |
| `foreman-project-mode` | write the foreman rules into a Claude Code project's instructions; also the refresh after an update |
| `foreman-update` | bring an installed project to the current version; writes the order and the checklist |
| `foreman-quick` | write the one-shot prompt for a demo or prototype |
| `foreman-roast` | challenge an idea and end with `docs/requirements.md` |
| `foreman-roadmap` | versions, milestones, slices, human test flows |
| `foreman-design-file` | token-based `docs/design.md` and design boards |
| `foreman-brief` | milestone briefs and the situation report |
| `foreman-fix` | bugs and fix packs (one run for many findings) |
| `foreman-pretest` | a manual browser test from the chat |
| `foreman-role-review` | UX, UI, bugs, pentest and accessibility review |
| `foreman-ux-ui` | one base rule set for UX and UI details, as hints at planning, building and review |
| `foreman-release` | release with monitoring until the deploy is green |
| `foreman-orchestrator` | save tokens in chat by delegating big mechanical work |

## Modules

| Module | Adds |
|---|---|
| `tracker-itsaplan` | ticket mirror, "Action Required" column, answers and UAT approvals by comment (recommended) |
| `tracker-linear` | the same for Linear, one ticket per unit |
| `delegate` | worker roles (research, execution, testing …) mapped to models in one file |
| `gateway` | LiteLLM example config: Ollama plus ChatGPT plan, Claude subscription as fallback |
| `autopilot` | check script for the central dispatcher, work-run routine, batch windows |
| `pretest` | browser pretest inside the work run: Playwright, test login, axe, verdict file |

For itsaplan, new projects are created from the template file `itsaplan-project-template.json` (imported into itsaplan under the name `foreman`); the one manual step is adding the bot account as a member.

With module `autopilot`, the check starts the batch PR in the merge window: the local hours in `context.timeZone` listed in `autopilot.batchHours` (default 3, 7, 11, 15, 19, 23). Outside the window it starts the batch after the wait time in `autopilot.waitHours` (default 4 hours). `main` merges by itself only with `autopilot.mainAutoMerge: true`, which defaults to `false`; otherwise `main` waits for your "Batch PR main". `foreman-project` asks these values per project. The installer takes them as `--tz`, `--batch-hours`, `--wait-hours` and `--main-auto-merge yes|no`. Without these options the installer writes `UTC` and no `autopilot` block, so the defaults apply.

Details: [docs/MODULES.md](docs/MODULES.md). Agents other than Claude Code: `--agent opencode` or `--agent other` writes an `AGENTS.md`; see [docs/MODULES.md](docs/MODULES.md).

## Recommended skills

The setup offers to install these, globally or only for one project, and asks first. foreman works without them.

| Skill | What it does | Install |
|---|---|---|
| [`/no-ai-slop`](https://github.com/petergyang/no-ai-slop) | Edits or audits prose so it keeps your voice and loses AI phrasing. | `npx skills add petergyang/no-ai-slop --skill no-ai-slop --global --yes` |
| [`/humanizer`](https://github.com/blader/humanizer) | Rewrites AI-sounding text using Wikipedia's "Signs of AI writing". | `git clone https://github.com/blader/humanizer.git ~/.claude/skills/humanizer` |
| [`/hallmark`](https://github.com/nutlope/hallmark) | Design rules and page structure for new pages and landing pages. Your `docs/design.md` takes precedence. | `npx skills add nutlope/hallmark -g` |
| [`/better-*`](https://github.com/jakubkrehel/skills) | Interface skills: writing, interface, UI, layout, typography, colors, accessibility. | `npx skills add jakubkrehel/skills` |

For one project only, drop the global flag and run the command inside the repo. The list lives in [skills.recommended.json](skills.recommended.json). All four are MIT licensed.

## License

MIT, see [LICENSE](LICENSE).
