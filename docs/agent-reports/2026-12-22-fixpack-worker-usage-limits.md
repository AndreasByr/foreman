# Fix pack 2026-12-22-worker-usage-limits

3 of 3 points done, 0 blocked. Review: round 1 needs-remediation (F1), round 2 pass on the code.

| # | Title | Cause | Commit | Test |
|---|---|---|---|---|
| F1 | worker usage recorded and summed | the wrapper read only the answer from the JSON result | f8eba4f, ff04e34 | `tools/delegate/test_run_task.py`, `scripts/test-measure.mjs` |
| F2 | lean start, limits and effort per role | the worker command had no flags for it | f8eba4f, ff04e34 | `tools/delegate/test_run_task.py` |
| F3 | bare mode guard | `CLAUDE_CODE_SIMPLE` was inherited | f8eba4f | `tools/delegate/test_run_task.py` |

Red before: 11 Python and 6 Node tests at e934588. Rework: 4 tests red on f8eba4f.

Roles: execution (sonnet class) and validation (opus class), each as a subagent after wrapper exit 5.

## Only the human can prove

A successful worker run on a real subscription login, because workers cannot log in inside the cloud container. Steps: [docs/uat/2026-12-22-worker-usage-limits.md](../uat/2026-12-22-worker-usage-limits.md).

## Learned

See `docs/learnings.md`: measure where the amount is. A test with a fixed line window on a growing file breaks with every entry.
