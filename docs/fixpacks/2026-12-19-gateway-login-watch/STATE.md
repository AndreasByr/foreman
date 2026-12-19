Status: fixpack · since 2026-12-19T10:20Z · analysis done, F2 in progress
Target: dev
Branch: claude/project-thread-9p5jxr
PR: -
Next: F2 implement gateway-check.mjs, docs, test-all
Batch-branch: claude/project-thread-9p5jxr
Lock: free
Tracker: -
Pretest-round: 0

# Fix pack 2026-12-19-gateway-login-watch

Start commit: 5fe1f57

## Points

| # | Type | Title | Status | Check | Red → green (SHA) | Commit |
|---|---|---|---|---|---|---|
| F1 | analysis | why an expired gateway login stays silent | done | see Log | - | - |
| F2 | fix | gateway check with heartbeat `gateway` | in progress | `node dispatcher/tests/test-gateway-check.mjs` | - | - |

## Review

Not yet.

## Inherited red

None known.

## Open question

None.

## Log

- 10:20Z · F1 cause proven: `tools/delegate/run_task.py` `INFRA_ERROR` matches 401/unauthorized, `run_attempt` sets `infra`, the main loop then locks the provider and calls `claude_attempt(..., fb)` ("provider ... unusable -> fallback"); the only trace is one stdout line and `fallback after provider outage` in the result file. Heartbeat writers (`dispatcher/README.md` "Heartbeats") are `dispatcher`, `project:<name>`, `tracker-sync`: no gateway module, so `watch.mjs` has nothing to judge. Fix proposal: F2 (active probe per alias plus heartbeat). Wrapper warning is a separate concern, not in this pack.
