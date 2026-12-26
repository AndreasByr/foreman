Target: dev
Milestone: -
Batch-branch: claude/project-thread-wor3hd
Urgent: no
Fix-pack: 2026-12-26-gateway-custom-header
Mode: autopilot

## F1 Fix: gateway workers send the gateway's extra header

Problem: the gateway was set up again and now needs an extra request header besides the key. The wrapper starts gateway workers with base URL and key only, so every request would be refused.
Expected: a gateway worker gets `ANTHROPIC_CUSTOM_HEADERS` (name configurable with `[gateway] headers_env`) when that variable is set; the value is masked in logs.
Hints: tools/delegate/run_task.py (endpoint_cfg, secret_values, worker env), copy in template/tools/delegate.
Board: no interface
Acceptance: test_gateway_provider in tools/delegate/test_run_task.py checks the default name and the log masking.
