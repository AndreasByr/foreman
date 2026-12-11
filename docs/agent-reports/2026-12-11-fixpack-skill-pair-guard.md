# Fix pack 2026-12-11-skill-pair-guard

Summary: 1 of 2 points done, 1 waiting for the owner (F1). Review verdict F2: pass, 3 low.

| # | Title | Type | Result | Cause | Commit | Test |
|---|---|---|---|---|---|---|
| F1 | `disable-model-invocation` for release, deploy, update | fix | blocked (decision card) | The flag also stops threads and chat from loading these skills through the Skill tool, which the project rules require. | - | - |
| F2 | Guard for duplicated skill pairs | fix | done | Five skill pairs (`.claude/skills` and `template/.claude/skills`) had no equality check. | dc63acd | `bash scripts/test-skill-pairs.sh`, red 4172f1c (exit 1, stub) → green dc63acd (exit 0, 5 pairs) |

## Blocked point

F1: question to the owner, options: leave F1 out (recommended: the push guard already protects `main`), apply it, or apply it only to `foreman-update`.

## Evidence

- Final run: `bash scripts/test-all.sh`, exit 0, commit dc63acd.
- Drift check by hand: appending a line to `.claude/skills/foreman-batch/SKILL.md` made the test exit 1; reverted.
- Wrapper exit 5 (workers not logged in), task handed to a subagent per `foreman-delegation`.

## Open low findings (review)

- A file present on only one side of a pair is not flagged.
- A skill present on only one side is not flagged (matches the wording "pairs").
- The built-in negative case covers drift in `SKILL.md` only.

## What only the human can prove

Nothing for F2. F1 needs the owner's decision.

## Learned

Nothing new.
