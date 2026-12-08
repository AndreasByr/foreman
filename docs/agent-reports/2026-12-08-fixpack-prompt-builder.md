# Fix pack 2026-12-08-prompt-builder

Summary: 3 of 3 done, 0 analyses, 0 blocked. Review: needs-attention in rounds 1 and 2, all findings fixed; no third review round run.

| # | Title | Type | Result | Commit | Test |
|---|---|---|---|---|---|
| F1 | Prompt logic module with tests | fix | done | 5ba5e5a | `node scripts/test-prompt-builder.mjs`, red on stub bb341a2, green on 5ba5e5a |
| F2 | The page | fix | done | 5ba5e5a, 67452d4, round 2 | same test (94 checks) plus axe at 320/390/1024/1280 px |
| F3 | Pages workflow, manual only | fix | done | 5ba5e5a, 67452d4 | same test: `workflow_dispatch` is the only trigger, actions pinned to SHAs |

Board: `docs/design-reference/prompt-builder/`, approved by the human on 2026-12-08.

Review: wrapper exit 5 (workers not logged in), so coding and review ran in subagents. Round 1: seven findings (region name, Google Fonts, status spoke on load, focus marker, mono scope, unpinned actions, trigger check). Round 2: status test could not go red, OFL text and copyright lines missing, hint did not return after a copy.

Re-test by the human: open `site/index.html` locally (`python3 -m http.server -d site`), click through, copy the prompt, paste it into a fresh project chat. GitHub Pages stays off until the human enables it in the repo settings and runs the workflow by hand.

Learned: a regex check on source text can pass for the wrong reason (it matched a variable name that the code never uses). Mutation-check every static test once by breaking the code on purpose.
