Status: fixpack · since 2026-12-26T20:00Z · F1 coded, PR open
Target: dev
Branch: claude/project-thread-wor3hd
PR: -
Next: human sets the gateway variables for the session, then a live test of one short request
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

Not reviewed yet. Live test against the gateway is not done: the header and key were not readable in the session.

## Log

- 2026-12-26T20:00Z · F1 coded in tools/delegate and template copy · tests green
