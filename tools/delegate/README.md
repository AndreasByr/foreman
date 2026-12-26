# tools/delegate

Wrapper that runs one task file with a worker model. The session plans and accepts; workers read and code.

## Flow

1. Write a task file in `tasks/` (git-ignored), name `<UTC-timestamp>-<4 random chars>-<slug>.md`:
   ```
   ---
   role: execution_simple
   verify: node --test "tests/*.test.mjs"   # exit 0 = done
   files: [src/**, tests/**]                # optional scope
   ---
   Concrete, bounded task with file paths and expected result.
   ```
2. Run: `python3 tools/delegate/run_task.py tools/delegate/tasks/<id>.md`
   Options: `--role`, `--config`, `--workdir`, `--out`, `--no-escalate`, `--dry-run`.
3. Read `tasks/<id>.result.md` (status, findings, short answers). The full worker report is `tasks/<id>.report.md`.
4. Accept: read the diff and run the checks yourself. Never trust the worker's own summary.
5. Exit code 1 means every escalation step failed: the session does the task.

A task without a role is rejected (exit 2). Roles and models live only in `config.toml`.

## Exit codes

`0` done · `1` session takes over · `2` call/config error (missing or unknown role, invalid config, placeholder model) ·
`3` prerequisite missing (`claude` CLI, API key without fallback) · `4` the `verify` command itself is not runnable.

## Isolation

Each worker is a separate `claude -p` process with its own temp `HOME`, only `PATH`, locale and proxy variables, and no host
token. A Claude worker receives only the variable(s) listed in `claude_auth_env`; an Ollama worker only its own key.
Keys are never written to files or logs, and all output is masked. Workers may not use `git`, `rm`, `curl` or `wget`.
Readonly roles (`research`, `planning`, `validation`) get only `Read`, `Glob`, `Grep`.
The three worker rules (no writes under `.claude/`, no reads of key files, model IDs only in `config.toml`) are also part of every worker prompt (preamble), besides the skills.

## Verify

If the task has `verify`, the wrapper runs it once before any worker. A command that is itself broken (exit 126/127,
syntax or usage error, no tests found) aborts with exit 4. A red but valid result is normal; the worker then starts.
After each worker the command runs again; exit 0 = done, otherwise escalate. Assignments at the start of the command
(`A=1 cmd`) and the `[env]` table are set by the wrapper, so workers call checks without prefixes.

## Scope check

If the front matter has `files:` (globs, `**` allowed), the wrapper snapshots all files (mtime, size, hash; workers have no
git) before and after and lists every changed file outside the globs under `## Findings` in the result. A readonly role that
changes anything is a finding too. Findings do not change the exit code; the session treats them as a red check.

## Providers and fallback

`claude/<id>` runs on Anthropic models (subscription). `ollama/<id>` (Ollama Cloud directly) uses the Anthropic-compatible Ollama Cloud endpoint with
the key from the variable named in `api_key_env`. If the Ollama API is unusable (key missing, limit, server, network,
timeout), the wrapper repeats the role with `fallback_model`. A failed task (red `verify`) escalates instead.

## Gateway backend

`gateway/<alias>` sends the worker through your LiteLLM proxy (module `gateway`). Settings live in the `[gateway]` table:
`base_url` (or `base_url_env`, the name of the variable that holds the address; default `FOREMAN_GATEWAY_URL`), `api_key_env` (the name of the variable that holds a virtual key) and `fallback_model`. The aliases are
`task-simple`, `task-research`, `task-normal`, `task-complex` and `task-testing`. The key reaches only the worker that uses
the gateway. If the proxy is unreachable, the key is missing or a plan limit is exhausted, the wrapper repeats the role with
`fallback_model`, a `claude/<id>` model run through `claude -p` with your Claude subscription. No Anthropic API key is used.

Outside access also needs a secret header. Set `FOREMAN_GATEWAY_HEADERS` in the work run's environment, one `Name: value`
per line. Only the gateway worker gets these as `ANTHROPIC_CUSTOM_HEADERS`. To require the variable, set `[gateway] headers_env`
(or `[defaults] gateway_headers_env`) to its name, never its value. An empty or missing variable then triggers the same fallback
as a missing key. Without either setting, the default variable is optional.

Setup of the proxy: `gateway/README.md` in the foreman repo.

## Dry run

`--dry-run` validates the config and the task file and prints role, provider, model, escalation chain, verify and scope.
It starts nothing and rejects model placeholders that setup has not filled in.

## Tests

`python3 tools/delegate/test_run_task.py`

## Limits

Two limits apply: the number of worker attempts per run (`max_calls_per_run`, default 12; reaching it stops the run with exit 1 and a report) and the requests per provider (`requests_per_minute`, `requests_per_hour` in `[limits.<provider>]`; the wrapper waits only when a free slot comes within `max_pause_seconds` (default 60 s); otherwise the provider is locked for the rest of the run. For the hourly window the wait is practically always longer, so a full hourly window means a lock).
Endpoint providers (`ollama`, `gateway`) make up to 3 attempts in total (the first try plus two retries), each retry after a growing pause (`pause_seconds`, doubled after each failure, capped at `max_pause_seconds`), then fall back to `fallback_model`, or to the next role when there is none.
After a failed Claude attempt that looks like a provider error (429, rate limit), the wrapper pauses before the next Claude attempt (same growing pause); three such failures in a row lock Claude. A timeout of a gateway or Ollama attempt is not retried; it goes straight to the fallback, and the provider is locked for the rest of the run (later roles skip it; the lock appears in `## Limits and locks`). A timeout of a Claude worker counts like any provider error for the Claude failure counter.
A provider is locked after 3 failures in a row. The lock lasts only for the rest of the run. Every lock appears in the section `## Limits and locks` of the result and report files.
The ledger (`ledger_file`, default `tasks/.limits.json`) records only the call times per provider.
Per-role timeout: a role can set `timeout = <seconds>` in its `[roles.<name>]` block; without it the global `timeout_seconds` from `[defaults]` applies. An attempt that runs out reports the cause `timeout after <N>s`. A value of 0 or below is rejected with exit 2.

## Usage

Every attempt, also a failed one, has one line under its heading in the result and report file and on stdout:
`Usage: input=<n> output=<n> cache_read=<n> cache_write=<n> cost_usd=<0.0000|n/a> turns=<n|n/a>`.
A value the worker did not report is `n/a`; without any token data the line is `Usage: n/a`. Token counts include
subagents when the worker reports them per model. The cost is an estimate at list price, not a bill, and is `n/a` for
`ollama` and `gateway`. `node scripts/measure.mjs` sums the lines per role and model.

## Lean start

With `[claude] lean = true` (default) a worker starts without skills and slash commands, loads only the MCP servers from
`[mcp.*]`, and has only the built-in tools named in `allowed_tools`. Project settings such as hooks still load.
`lean = false` starts workers with everything the session has configured.
A project whose workers used servers from `.mcp.json`, skills, or tools allowed only in project settings moves the servers
to `[mcp.*]` and the tools to `allowed_tools`, or sets `lean = false`.

## Turn, budget and effort limits

`max_turns` (positive integer), `max_budget_usd` (positive number) and `effort` (`low`, `medium`, `high`, `xhigh`, `max`)
are optional in `[defaults]` and per role; the role wins, unset means no flag. `max_budget_usd` and `effort` apply only to
Claude attempts, fallbacks included. A set `effort` removes `CLAUDE_CODE_EFFORT_LEVEL` from the worker environment.
An attempt that reaches a limit fails with `turn limit reached` or `budget limit reached` and escalates like any failed task.

## Claude login of workers

Claude workers reuse the login of the running session (`claude_login = "inherit"`, the default). This is required in Claude Code cloud sessions and routines: the login belongs to the session, so a worker with a clean `HOME` and no token fails with "Not logged in". Keys of other providers, trackers and tokens (`ANTHROPIC_API_KEY`, `OLLAMA_API_KEY`, `FOREMAN_GATEWAY_KEY`, `FOREMAN_GATEWAY_URL`, `ITSAPLAN_*`, `LINEAR_*`, `GITHUB_TOKEN`, `*_FIRE_TOKEN`, Discord tokens) are stripped either way.

Gateway keys, header variables (including `ANTHROPIC_CUSTOM_HEADERS`) and `GATEWAY_*` never reach Claude-subscription workers or verify commands.

`claude_login = "isolated"` gives workers a clean `HOME`; then only `CLAUDE_CODE_OAUTH_TOKEN` (from `claude setup-token`) logs them in. `ANTHROPIC_API_KEY` is rejected: subscription only.

If a Claude worker still cannot log in, the wrapper stops all further Claude attempts and exits with code 5. The session then gives the same task file to one of its own subagents (model of the role), which runs on the session's login.

Bare mode (`claude --bare`) does not use the subscription login. The wrapper never passes `--bare` and removes
`CLAUDE_CODE_SIMPLE` and an inherited `CLAUDE_CODE_MAX_TURNS` from every worker environment. The exit 5 message shows the output of `claude --version`, because a
newer Claude Code version may change the default.
