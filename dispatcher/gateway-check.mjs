#!/usr/bin/env node
// foreman gateway check: sends one tiny Messages request per task alias to the LLM gateway and
// writes the result as the heartbeat "gateway" (ok or error, max age 120 min).
//   node dispatcher/gateway-check.mjs [--config <file>]   (default: FOREMAN_DISPATCHER_CONFIG, then dispatcher/config.json when present)
// Exit codes: 0 all aliases answered 2xx, 1 gateway problem, 2 check cannot run.
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { statusDir, writeBeat } from "./heartbeat.mjs";

export const DEFAULT_ALIASES = ["task-simple", "task-research", "task-normal", "task-complex", "task-testing"];

const MODULE = "gateway";
const MAX_AGE_MIN = 120;
const NOTE_MAX = 300;
const MESSAGE_MAX = 80;

const KEY_DEFAULT = "FOREMAN_GATEWAY_KEY";
const HEADERS_DEFAULT = "FOREMAN_GATEWAY_HEADERS";
const URL_DEFAULT = "FOREMAN_GATEWAY_URL";

/** Reads the gateway settings from config.gateway and the environment. Throws a clear error when they are missing or invalid. */
export function resolveSettings(config = {}, env = process.env) {
  const gw = (config && typeof config.gateway === "object" && config.gateway) || {};
  const urlVar = gw.base_url_env || URL_DEFAULT;
  const keyVar = gw.key_env || KEY_DEFAULT;
  const rawUrl = env[urlVar];
  if (!rawUrl) throw new Error(`${urlVar} is not set`);
  if (!env[keyVar]) throw new Error(`${keyVar} is not set`);
  if (!/^https?:\/\//i.test(rawUrl)) throw new Error(`${urlVar} must start with http:// or https://`);
  const headersVar = gw.headers_env || HEADERS_DEFAULT;
  const rawHeaders = env[headersVar] || "";
  if (gw.headers_env && !rawHeaders.trim()) throw new Error(`${headersVar} is not set`);
  const headers = {};
  for (const line of rawHeaders.split("\n")) {
    if (!line.trim()) continue;
    const colon = line.indexOf(":");
    const name = line.slice(0, colon).trim().toLowerCase();
    if (colon < 1 || !name || Object.hasOwn(headers, name) || ["authorization", "anthropic-version", "content-type"].includes(name)) {
      throw new Error(`invalid header in ${headersVar}; expected a unique Name: value`);
    }
    headers[name] = line.slice(colon + 1).trim();
  }
  const aliases = Array.isArray(gw.aliases) && gw.aliases.length ? gw.aliases : DEFAULT_ALIASES;
  const seconds = typeof gw.timeout_seconds === "number" && gw.timeout_seconds > 0 ? gw.timeout_seconds : 30;
  return {
    baseUrl: rawUrl.replace(/\/+$/, ""),
    key: env[keyVar],
    headers,
    aliases: [...aliases],
    timeoutMs: seconds * 1000,
  };
}

const oneLine = (text) => String(text).replace(/\s+/g, " ").trim();

/** Takes error.message from a JSON body if there is one, else the raw text. */
function bodyMessage(text) {
  try {
    const j = JSON.parse(text);
    const m = j?.error?.message ?? (typeof j?.error === "string" ? j.error : null) ?? j?.message;
    if (typeof m === "string" && m) return { text: m, limit: 200 };
  } catch { /* not JSON: use the raw text */ }
  return { text, limit: MESSAGE_MAX };
}

/** Sends one request per alias. Returns { ok, failures: [{alias,status,message}], note }. */
export async function checkGateway({ baseUrl, key, headers = {}, aliases = DEFAULT_ALIASES, timeoutMs = 30000, fetch: fetchImpl = globalThis.fetch } = {}) {
  const secrets = [key, ...Object.values(headers)].filter(Boolean).sort((a, b) => b.length - a.length);
  const redact = (text) => secrets.reduce((s, value) => s.split(value).join("***"), String(text));
  const failures = [];
  for (const alias of aliases) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetchImpl(`${baseUrl}/v1/messages`, {
        method: "POST",
        redirect: "manual",
        headers: { ...headers, authorization: `Bearer ${key}`, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify({ model: alias, max_tokens: 1, messages: [{ role: "user", content: "ping" }] }),
        signal: controller.signal,
      });
      if (!res.ok) {
        let text = "";
        try { text = await res.text(); } catch { /* no body */ }
        const picked = bodyMessage(text);
        const message = oneLine(redact(picked.text)).slice(0, picked.limit);
        failures.push({ alias, status: res.status, message: message || "no reason given" });
      }
    } catch (e) {
      const reason = controller.signal.aborted
        ? `timeout after ${Math.round(timeoutMs / 1000)} s`
        : `unreachable: ${e?.cause?.code || e?.code || e?.message || e}`;
      failures.push({ alias, status: null, message: oneLine(redact(reason)).slice(0, MESSAGE_MAX) });
    } finally {
      clearTimeout(timer);
    }
  }
  const ok = failures.length === 0;
  let note = ok
    ? `all ${aliases.length} aliases answered`
    : `gateway check failed: ${failures.map((f) => `${f.alias} ${f.status ?? ""} ${f.message}`.replace(/ {2,}/g, " ").trim()).join("; ")}`;
  note = oneLine(redact(note));
  if (note.length > NOTE_MAX) note = `${note.slice(0, NOTE_MAX - 3)}...`;
  return { ok, failures, note };
}

/** Runs the check and writes the gateway beat. Returns the exit code: 0 ok, 1 gateway problem, 2 cannot run. */
export async function run({ config = {}, env = process.env, fetch: fetchImpl = globalThis.fetch, log = null } = {}) {
  const dir = statusDir(config, env);
  let settings;
  try {
    settings = resolveSettings(config, env);
  } catch (e) {
    writeBeat(dir, MODULE, { result: "error", note: `check cannot run: ${e.message}`, maxAgeMin: MAX_AGE_MIN });
    log?.(`gateway: error: check cannot run: ${e.message}`);
    return 2;
  }
  const r = await checkGateway({ ...settings, fetch: fetchImpl });
  writeBeat(dir, MODULE, { result: r.ok ? "ok" : "error", note: r.note, maxAgeMin: MAX_AGE_MIN });
  log?.(`gateway: ${r.ok ? "ok" : "error"}: ${r.note}`);
  return r.ok ? 0 : 1;
}

let direct = false;
try { direct = process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { /* not direct */ }
if (direct) {
  const argv = process.argv.slice(2);
  let config = {};
  let bad = null;
  const i = argv.indexOf("--config");
  if (i !== -1 && !argv[i + 1]) bad = "--config needs a file";
  else {
    // same order as the watcher: --config, FOREMAN_DISPATCHER_CONFIG, dispatcher/config.json (optional here)
    const file = i !== -1 ? argv[i + 1] : process.env.FOREMAN_DISPATCHER_CONFIG || join(dirname(fileURLToPath(import.meta.url)), "config.json");
    if (i !== -1 || process.env.FOREMAN_DISPATCHER_CONFIG || existsSync(file)) {
      try { config = JSON.parse(readFileSync(file, "utf8")); } catch (e) { bad = `cannot read config ${file}: ${e.message}`; }
    }
  }
  if (bad) {
    console.error(bad);
    process.exitCode = 2;
  } else {
    process.exitCode = await run({ config, env: process.env, log: (m) => console.log(m) });
  }
}
