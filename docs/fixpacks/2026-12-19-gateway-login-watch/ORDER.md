Target: dev
Milestone: -
Batch-branch: claude/project-thread-9p5jxr
Urgent: no
Mode: thread
Fix-pack: 2026-12-19-gateway-login-watch
Version: Unreleased (patch)
Tracker: none

Order of the owner (2026-12-19): nothing watches the LLM gateway. The ChatGPT login behind it expired, the work runs kept going on the Claude fallback (correct), but nobody was warned.

## F1 Analysis: why an expired gateway login stays silent

Problem: `run_task.py` falls back to `claude -p` after a provider outage (401 and similar match `INFRA_ERROR`) and prints one line in the worker log. The heartbeat modules (`dispatcher`, `project:*`, `tracker-sync`) say nothing about the gateway, so the watcher has nothing to judge.
Expected: proven cause (code path with line) and a fix proposal with acceptance.
Board: no interface
Acceptance: written in STATE.md Log; no code change.

## F2 Fix: gateway check with heartbeat `gateway`

Problem: no module probes the gateway, so an expired upstream login (for example the ChatGPT route) raises no alarm.
Expected: `dispatcher/gateway-check.mjs` sends one 1-token request per `task-*` alias with the virtual key, writes the beat `gateway` (`ok`, or `error` with alias, HTTP status and a short reason; also `error` when the check itself cannot run), exit 0 / 1 / 2. The existing watcher then alarms through webhook, push or tracker. Docs: `dispatcher/README.md`, `gateway/README.md`, `config.example.json` (`gateway` block, `limits_minutes.gateway`), `crontab.example`, `CHANGELOG.md` Unreleased.
Hints: reuse `heartbeat.mjs` (`writeBeat`, `statusDir`). Keys never appear in the note.
Board: no interface
Acceptance: `node dispatcher/tests/test-gateway-check.mjs` red before, green after; `bash scripts/test-all.sh` green.
