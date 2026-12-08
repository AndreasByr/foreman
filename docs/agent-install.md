# Agent guide: install foreman into a project

This file is for the coding agent, not for the human. The human pasted a short prompt from the README; you do the rest. Ask the human only what they must decide, one round at a time, with a recommendation and a one-sentence reason for each. Answer in the human's language. Never ask for secrets and never print one.

foreman is built for a Claude project: a project chat (the coordinator) plus one thread per work package. The thread owns the repo, the coordinator sorts requests and opens threads. Everything below assumes this setup. Without a project, the same steps work in a single Claude Code session; skip the project instructions step.

## 0. Pick the path

- **New project:** no repo yet, or an empty one. Path A.
- **Existing project:** a repo with code, history, maybe a `CLAUDE.md` and CI. Path B.

Both paths end with the same checks (step 5).

## 1. Get foreman

1. Check whether the foreman skills exist (`foreman-setup`, `foreman-project`, `foreman-project-mode`). If yes, skip to step 2.
2. Otherwise install the plugin:
   - claude.ai or the desktop app: Plugins page, **Add marketplace**, `AndreasByr/foreman`, install **foreman**. The plugin is saved to the account, so its skills also work in Claude Code.
   - Claude Code: `/plugin marketplace add AndreasByr/foreman`, then `/plugin install foreman@foreman`.
   - Team or Enterprise: an owner adds the repository under Organization settings, Plugins & skills, Sync from GitHub.
3. If you cannot install the plugin yourself (cloud thread, no plugin UI, no permission), say so plainly in one message and give the human the steps above for their case, in their language. Do not work around it by copying skills into the project. Continue once the human confirms the plugin is installed.

Updates arrive through the marketplace. An installed project is updated with `./install.sh --update <project>` (dry run with `--dry-run`), guided by `foreman-update`.

## 2. Interview (about 10 minutes)

Run `foreman-setup` for the interview. It asks language, what the human knows and needs, what they have, and how they work, then recommends a profile (Quick, Repo or Autopilot) and returns the exact `install.sh` command plus a checklist. Take its answers; do not invent a second question list.

- New project: run `foreman-project` instead. It asks Quick or full first, with a recommendation. Full covers roast, requirements, roadmap, design, repo setup and the first milestone.
- Existing project: do not run the roast. First write a short inventory (stack, branches, test, typecheck, lint and build commands, CI, existing `CLAUDE.md`, existing docs) and show it to the human in one message. Ask only what the inventory cannot answer.

## 3. Install into the repo

1. Clone `https://github.com/AndreasByr/foreman` once, outside the project.
2. Run the command from the interview, dry run first:

   ```bash
   ./install.sh ../my-app --project my-app --name "My App" --agent claude-code \
     --modules delegate --scope repo --recommended-skills none --dry-run
   ```

   Then without `--dry-run`. Add modules only if the interview asked for them (`tracker-itsaplan`, `gateway`, `autopilot`, `pretest`). `--recommended-skills all` only after the human said yes.
3. Existing project: the installer never overwrites. An existing `CLAUDE.md` stays, the foreman rules land in `CLAUDE.foreman.md`; merge them by hand and keep the result under 2 KB. An existing `.claude/settings.json` is merged with a backup next to it. Read the dry-run list with the human before the real run.
4. Branches: foreman uses `main` and `dev`. If `dev` is missing, create it from `main` and push it. Never push to `main`.
5. Finish the checklist the interview gave you. Typical items: tracker project, environment variable names (no values), the dispatcher on a server ([dispatcher/README.md](../dispatcher/README.md)), the work-run routine. Without a tracker, questions and UAT lists live as files in the repo; without a server, runs start by hand.

Local worker models: `tools/delegate/config.toml` holds the model IDs. Check that they are real IDs before the first delegated task.

## 4. Project instructions

In a Claude project, run `foreman-project-mode`. It writes the foreman rules into the project instructions so the coordinator and every thread follow them.

- Coordinator with a settings tool: write the block yourself, between the marker lines, keeping the human's own text.
- Thread: you cannot edit project settings. Ask the coordinator with `message_coordinator` to apply the block, or give the human the block in one code fence and say where to paste it (project settings, field "Project instructions"). Keep working meanwhile.

Without a project, skip this step.

## 5. Check and report

1. `STATE.md` exists and names the status, branch and next step.
2. The repo's own gates run once and the result is recorded: tests, typecheck, lint, build. Failures that existed before foreman go in as "inherited red", not as foreman defects.
3. Nothing was pushed to `main` or `prod`, no force push, no PR or merge without the human's order.
4. Commit the install on a branch (`dev` or `agent/*`), not on `main`.
5. Report to the human in their language: what is installed, what is left on their side (numbered, with time estimates), and the first thing to say to start work, for example "Run milestone M001" or "Fix: <bug>".

## Public repos

If the human's repo is public, keep real project names, person names and hosts out of everything you write into it. Use placeholders.
