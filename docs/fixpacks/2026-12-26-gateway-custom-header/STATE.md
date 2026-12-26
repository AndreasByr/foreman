Status: fixpack · since 2026-12-26T20:00Z · F1 coded, PR open
Target: dev
Branch: claude/project-thread-wor3hd
PR: -
Next: the human reviews PR #72 (not merged by the session)
Batch-branch: claude/project-thread-wor3hd
Lock: free
Tracker: -
Pretest-round: 0

# Fix pack 2026-12-26-gateway-custom-header

Start commit: main

## Points

| # | Type (fix / analysis) | Title | Status (open / in progress / done / blocked) | Check (test file or command) | Red → green (SHA) | Commit |
|---|---|---|---|---|---|---|
| F1 | fix | Gateway workers send the extra header | done | tools/delegate/test_run_task.py | - | - |

## Review

Live test done in a fresh session: curl to /v1/messages with model task-normal returned 200 and `OK`; `claude -p --model task-normal` with the three values set for that one call returned `OK` (exit 0). Python tests: 45 passed.

## Log

- 2026-12-26T20:00Z · F1 coded in tools/delegate and template copy · tests green
- 2026-12-26T20:30Z · Correction: header default renamed to `FOREMAN_GATEWAY_HEADERS` (never an `ANTHROPIC_*` name, so the main session stays on its normal login); `GATEWAY_*` names are blocked from Claude workers and work through `base_url_env`, `api_key_env`, `headers_env`. Live test green, tests green
- 2026-12-26T21:00Z · Defaults are now `GATEWAY_BASE_URL`, `GATEWAY_AUTH_TOKEN`, `GATEWAY_HEADERS` (wrapper, installer, template, docs); old `FOREMAN_GATEWAY_*` names are read when the new one is unset. Real run through run_task.py (role research on gateway/task-normal): exit 0, one call, no fallback. Python tests 45, install/setup tests green
