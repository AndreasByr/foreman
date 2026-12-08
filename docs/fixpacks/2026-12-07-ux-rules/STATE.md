Status: awaiting-uat · since 2026-12-08T08:20Z · PRs #51 and #52 merged to dev, UAT with the human
Target: dev
Branch: claude/project-thread-5tjq1l
PR: 51, 52 (merged)
Next: UAT; decisions of 2026-12-08 built (N1–N3 confirmed, N1 reasons, 0.2.11)
Batch-branch: claude/project-thread-5tjq1l
Lock: free
Tracker: -
Pretest-round: 0

# Fix pack 2026-12-07-ux-rules

Start commit: 7ffea77

## Points

| # | Type | Title | Status | Check | Red → green (SHA) | Commit |
|---|---|---|---|---|---|---|
| F1 | fix | Rule file, pattern catalogue, check doc | done | `node template/scripts/ux-check.mjs rules` on the template file | see F2 | see log |
| F2 | fix | `ux-check.mjs` with tests | done | `node template/scripts/test-ux-check.mjs` | red (exit 1, stub) → green (64/64) | see log |
| F3 | fix | Skill hooks, block v9, report line | done | `bash scripts/test-project-block.sh`, `python3 scripts/test-rules.py`, `node scripts/measure-reads.mjs` | measure-reads +374 B over baseline → 0 B / -117 B after trimming | see log |
| F4 | fix | Changelog, learnings, classes, test-all | done | `bash scripts/test-changelog.sh`, `bash scripts/test-update-classes.sh`, `bash scripts/test-install.sh` | n/a | see log |

## Review

Round 1 (validation, needs-attention): setup hook not possible (size cap of that skill, `foreman-project` asks instead), folder-boundary scope fixed, K2 not-measured count, wording and maintenance notes fixed. No blocking wording found. Rework commit R1.

## Inherited red

None known.

## Log

- 2026-12-07 · F2 worker run: wrapper exit 5 (not logged in), handed to a subagent per `foreman-delegation`; diff read, 64/64 green, scope only the two files.
- 2026-12-07 · Read budget: first wording was +348/+236/+353 B over baseline; text moved to `docs/ux-check.md`, delegation trimmed.
- 2026-12-08 · Round 2 after the human's answers: N1–N3 confirmed (N4 and S stay proposed), N1 allowed reasons in `measure`, design-first default aligned, version 0.2.11 prepared on dev (tag and main only after the human's go).
