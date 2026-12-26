Target: dev
Milestone: -
Batch-branch: claude/project-thread-rdkcup
Urgent: yes
Mode: thread
Fix-pack: 2026-12-26-gateway-access
Version: Unreleased (patch)
Tracker: none

Order of the owner (2026-12-26): the LLM gateway was rebuilt. From outside only `/v1/messages` and `/v1/messages/count_tokens` answer, and every request needs a key and a secret header. Switch the project to the new access, open a PR, do not merge.

## F1 Fix: gateway check uses a blocked path and nothing sends the header

Problem: `dispatcher/gateway-check.mjs` posts to `/v1/chat/completions` (403 from outside); `tools/delegate` cannot send an extra header.
Expected: check uses `/v1/messages`; header from an environment variable, only for gateway workers, never in logs or result files.
Board: no interface
Acceptance: `scripts/test-all.sh` green.
