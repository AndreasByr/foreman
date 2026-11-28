Target: dev
Milestone: -
Batch-branch: batch/dev (work branch of this thread: claude/project-thread-x9a97d, PR to dev)
Urgent: no
Mode: project thread
Fix-pack: 2026-11-28-check-in-routine
Version: -
Tracker: none

## F1 Setup offers an optional check-in routine

Problem: Unattended runs give the human no regular overview of what is open.
Expected: `foreman-setup` question D6 (off by default; for Autopilot or when a tracker is set) asks only times (suggestion 9, 13, 18 local) and model (suggestion Sonnet). No end date. A reference holds the prompt: collects tracker status (STATE.md without tracker), autopilot/dispatcher state, open PRs with red CI or conflicts; sends the list to the project coordinator; rates, recommends and fixes nothing; sends nothing when empty.
Board: no interface
Acceptance: `python3 scripts/test-setup-catalog.py` red before, green after.

## F2 Block v7: coordinator rule for check-in findings

Problem: Nobody sorts the routine's list.
Expected: block v7 has a `Check-in` paragraph: fix thread, running thread, or ask the human with a recommendation; UAT format Where / How to test / What is right. Limit 2600 to 2900 bytes. Hard limits stay in the block.
Board: no interface
Acceptance: `bash scripts/test-project-block.sh` red before, green after; `bash scripts/test-all.sh` green.
