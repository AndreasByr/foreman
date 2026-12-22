Target: dev
Milestone: -
Batch-branch: claude/project-thread-o5saz1
Urgent: no
Mode: thread
Fix-pack: 2026-12-22-worker-usage-limits
Version: Unreleased (minor)
Tracker: none

Order of the owner (2026-12-22): measure and limit the workers ("Worker messen und begrenzen"): record tokens per worker, start workers lean, set upper limits, guard against `--bare`.

## F1 Fix: worker usage is thrown away

Problem: `claude -p --output-format json` returns `modelUsage`, `usage`, `total_cost_usd` and `num_turns`; `run_attempt` in `tools/delegate/run_task.py` reads only `result`, `is_error` and `permission_denials`. `docs/metrics.md` has no token or cost figures.
Expected: every attempt (also a failed one) has a usage line in the result and report file and on stdout. `measure.mjs` sums it per role and model. An attempt without data is counted as a gap, never as zero.
Hints: `modelUsage` includes subagents, `usage` does not. The cost is an estimate at list price, not a bill.
Board: no interface
Acceptance: `python3 tools/delegate/test_run_task.py` and `node scripts/test-measure.mjs` red before, green after. A usage line faked inside a worker answer is not counted.

## F2 Fix: workers start with the whole environment and without an upper limit

Problem: the command has no `--strict-mcp-config`, `--disable-slash-commands` or `--tools`, so a worker loads skills, MCP servers and tools it does not need. There is no turn or budget limit, and no effort per role.
Expected: lean start by default, `[claude] lean = false` switches it off. Optional `max_turns`, `max_budget_usd` and `effort` in `[defaults]` and per role, validated. A reached limit is named as the cause. The shipped config sets a generous turn limit; budget and effort stay commented out until there are measurements.
Hints: MCP servers from `[mcp.*]` keep working. Project settings (guard hook) keep loading.
Board: no interface
Acceptance: `python3 tools/delegate/test_run_task.py` red before, green after.

## F3 Fix: bare mode would lock out subscription workers

Problem: `--bare` ignores the claude.ai login and `CLAUDE_CODE_OAUTH_TOKEN`, and the Claude Code docs announce it as the future default of `-p`. `CLAUDE_CODE_SIMPLE` in the session environment already switches it on for an inheriting worker.
Expected: `CLAUDE_CODE_SIMPLE` never reaches a worker, the wrapper never passes `--bare`, and the exit 5 message plus the README name bare mode as a possible cause together with the Claude Code version.
Board: no interface
Acceptance: `python3 tools/delegate/test_run_task.py` red before, green after.
