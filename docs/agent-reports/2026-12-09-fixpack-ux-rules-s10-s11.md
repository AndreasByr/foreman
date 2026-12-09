# Fix pack 2026-12-09-ux-rules-s10-s11

Summary: 2 of 2 points done, 0 analyses, 0 blocked. Review verdict: pass.

| # | Title | Type | Result | Cause | Commit | Test |
|---|---|---|---|---|---|---|
| F1 | Rules S10 and S11 in the rule file | fix | done | Failed optimistic updates and loading timing had no rule. | 5280cd2, 649eda4 | `node template/scripts/ux-check.mjs rules --root template`: exit 1 at 5280cd2 (unknown parameter key), exit 0 at 3137452 |
| F2 | `ux-check.mjs` knows the new parameters and rules | fix | done | The guard rejects unknown parameters. | 3137452 | `node template/scripts/test-ux-check.mjs`: 60/67 at 5280cd2 (exit 1), 68/68 at 3137452 (exit 0) |

Status of the rules: S10 `confirmed`, S11 `proposed`. The owner ordered both rules into the release without naming a status; the statuses are the recommendation shown to the owner before the order. Flipping one is a one-line change plus a decision-log row.

Roles: session (rule text, docs, acceptance), `execution_simple` for script and tests, `validation` once. Wrapper exit 5, tasks handed to subagents of the session.

Review: F1 pass, F2 pass, 2 low. Fixed: S10 named the action "Retry" while S3 says "Try again" (K10), now the same. Open: the review-only list of the script names S10 and S11 also in projects whose rule file lacks them, as it already did for older ids.

Final run: `bash scripts/test-all.sh`, exit 0, at 649eda4. No build exists in this repo.

Changelog: New, "Two more UX rules: failed optimistic updates and loading timing"; upgrade note for project-owned rule files.

Re-test by the human: none that a local run cannot prove.

Learned: nothing new.
