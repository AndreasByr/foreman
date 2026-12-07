# Fix pack 2026-12-07-context-check

Summary: 1 of 1 done, 0 analyses, 0 blocked. Review: pass (round 2).

| # | Title | Type | Result | Cause | Commit | Test |
|---|---|---|---|---|---|---|
| F1 | Context check before work starts | fix | done | No rule made coordinator or thread check whether an order fits the project | 3514478, 9b8f23d | `scripts/test-project-block.sh` section 14, rc=1 on 46bf819, rc=0 on 3514478 |

Where the rule lives: project block v8 (`Context check`, read by coordinator and thread) and step 0 in `foreman-delegation` (details: what is compared, what is no mismatch, message in the project language). Block limit 2900 to 3300 bytes.

Evidence: `bash scripts/test-all.sh` rc=0 on 9b8f23d. Read amount stays under the 0.2.1 baseline (milestone -26 B, fix pack -138 B, batch -21 B); other lines of `foreman-delegation` were shortened to fit.

Review: wrapper exit 5 (workers not logged in), so the review ran in a subagent (opus). Round 1 needs-attention (two medium, fixed in 9b8f23d), round 2 pass. Low findings left open: two trimmed phrases in `foreman-delegation`, slightly different terms in compare and mismatch list, block does not say "no branch meanwhile".

Re-test by the human: refresh the project instructions to block v8 and hand an order for another project into this project's chat; expect one short line and no work.

Learned: the read-amount rule (never above 0.2.1) leaves only a few bytes of room in `foreman-delegation`; new text there has to be paid for by shortening other lines.
