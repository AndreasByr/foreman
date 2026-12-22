Status: done · since 2026-12-22T09:15Z · PR #70 merged to dev; UAT passed; release with the next version
Target: dev
Branch: claude/project-thread-9p5jxr
PR: #70 (merged to dev, f47cd6e)
Next: release (human sets version and go)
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
| F2 | fix | gateway check with heartbeat `gateway` | done | `node dispatcher/tests/test-gateway-check.mjs` | red f723ac0 (9 failed, stub) → green f2625e6 (9 passed) | f2625e6, R1 below |

## Review

Round 1 (validation, subagent after wrapper exit 5): F2 needs-attention. Medium: CLI ignored `FOREMAN_DISPATCHER_CONFIG` and `config.json`, so the `gateway` block and a custom workdir were lost. Reworked as R1 (test red → green, 10 tests). Low: key redaction below 6 characters is skipped (accepted, virtual keys are longer); beat max age 120 vs config 150 (config wins, documented). Round 2 not run: the fix is one function with its own test.

## Inherited red

None known.

## Open question

None. Answered 2026-12-19 ("wie empfohlen"): no warning line in the worker wrapper (`run_task.py`) for now; UAT steps 2 to 5 as proposed, including `gateway.aliases` limited to the subscription-backed aliases.

## Log

- 10:20Z · F1 cause proven: `tools/delegate/run_task.py` `INFRA_ERROR` matches 401/unauthorized, `run_attempt` sets `infra`, the main loop then locks the provider and calls `claude_attempt(..., fb)` ("provider ... unusable -> fallback"); the only trace is one stdout line and `fallback after provider outage` in the result file. Heartbeat writers (`dispatcher/README.md` "Heartbeats") are `dispatcher`, `project:<name>`, `tracker-sync`: no gateway module, so `watch.mjs` has nothing to judge. Fix proposal: F2 (active probe per alias plus heartbeat). Wrapper warning is a separate concern, not in this pack.
- 11:00Z · F2 done · wrapper exit 5, handed to subagent (haiku); review R1 rework; `bash scripts/test-all.sh` exit 0 at f2625e6, rerun after R1
- 11:05Z · owner answered "wie empfohlen": wrapper warning not built; UAT as proposed
- 09:15Z · UAT passed by the human ("wie empfehlung uat bestanden")
