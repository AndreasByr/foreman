# UAT 2026-12-22-worker-usage-limits

On a machine where Claude Code is logged in, in a project with the updated wrapper:

- [ ] Run one small real task with `python3 tools/delegate/run_task.py <task>`. Expected: exit 0 and a line `Usage: input=... cost_usd=...` with numbers above 0.
- [ ] Run `node scripts/measure.mjs`. Expected: `docs/metrics.md` has the section "Verbrauch je Rolle" with that role and model.
- [ ] Only if your workers use MCP servers or skills: run one such task. Expected: it works, or the server is moved to `[mcp.*]`, or `lean = false` is set.
