Status: awaiting-merge · since 2026-12-26T20:37Z · PR #73, waiting for the owner's go
Target: dev
Branch: claude/project-thread-rdkcup
PR: #73
Next: owner merges; set FOREMAN_GATEWAY_HEADERS where the gateway check runs
Batch-branch: claude/project-thread-rdkcup
Lock: free
Tracker: -
Pretest-round: 0

# Fix pack 2026-12-26-gateway-access

Start commit: 585669e

## Points

| # | Type | Title | Status | Check | Red → green (SHA) | Commit |
|---|---|---|---|---|---|---|
| F1 | fix | /v1/messages and secret gateway header | done | `scripts/test-all.sh`, `node --test dispatcher/tests/test-gateway-check.mjs` | red before the change in the worker run, green 19c57e5 (no separate red commit) | 19c57e5 |

## Review

Two validation rounds (opus class): round 1 needs-attention, fixed; round 2 found nothing open in foreman above low. Low and open: header names and values are not checked for valid characters in the gateway check; very short header values over-redact.

## Inherited red

None known.

## Open question

None.

## Log

- 2026-12-26T20:37Z · F1 done by gateway workers (task-complex); `check-state-touched` was red on the first push because this folder was missing
