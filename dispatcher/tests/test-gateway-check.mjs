#!/usr/bin/env node
// Tests for dispatcher/gateway-check.mjs. Run: node dispatcher/tests/test-gateway-check.mjs
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkGateway, resolveSettings, run, DEFAULT_ALIASES } from "../gateway-check.mjs";
import { readBeats } from "../heartbeat.mjs";

const GC = fileURLToPath(new URL("../gateway-check.mjs", import.meta.url));
const queue = [];
const t = (name, fn) => queue.push([name, fn]);
const tmp = () => mkdtempSync(join(tmpdir(), "foreman-gw-"));
const KEY = "sk-virtual-test-key-1234567890";
const reply = (status, body) => ({ ok: status >= 200 && status < 300, status, text: async () => (typeof body === "string" ? body : JSON.stringify(body)) });

t("defaults: the five task aliases", () => {
  assert.deepEqual(DEFAULT_ALIASES, ["task-simple", "task-research", "task-normal", "task-complex", "task-testing"]);
});

t("settings: env names from config, defaults, aliases override, clear errors", () => {
  const s = resolveSettings({}, { FOREMAN_GATEWAY_URL: "https://gw.example/", FOREMAN_GATEWAY_KEY: KEY });
  assert.equal(s.baseUrl, "https://gw.example");
  assert.equal(s.key, KEY);
  assert.deepEqual(s.aliases, DEFAULT_ALIASES);
  const c = { gateway: { base_url_env: "MY_URL", key_env: "MY_KEY", aliases: ["task-normal"], timeout_seconds: 5 } };
  const s2 = resolveSettings(c, { MY_URL: "http://127.0.0.1:4000", MY_KEY: KEY });
  assert.deepEqual(s2.aliases, ["task-normal"]);
  assert.equal(s2.timeoutMs, 5000);
  assert.throws(() => resolveSettings({}, { FOREMAN_GATEWAY_KEY: KEY }), /FOREMAN_GATEWAY_URL/);
  assert.throws(() => resolveSettings({}, { FOREMAN_GATEWAY_URL: "https://gw.example" }), /FOREMAN_GATEWAY_KEY/);
  assert.throws(() => resolveSettings({}, { FOREMAN_GATEWAY_URL: "ftp://x", FOREMAN_GATEWAY_KEY: KEY }), /http/);
});

t("check: one tiny request per alias with the virtual key, all ok", async () => {
  const calls = [];
  const fetch = async (url, init) => { calls.push({ url, init }); return reply(200, {}); };
  const r = await checkGateway({ baseUrl: "https://gw.example", key: KEY, aliases: ["task-simple", "task-normal"], timeoutMs: 1000, fetch });
  assert.equal(r.ok, true);
  assert.deepEqual(r.failures, []);
  assert.equal(calls.length, 2);
  for (const [i, { url, init }] of calls.entries()) {
    assert.equal(url, "https://gw.example/v1/messages");
    assert.equal(init.method, "POST");
    assert.equal(init.headers.authorization, `Bearer ${KEY}`);
    assert.equal(init.headers["anthropic-version"], "2023-06-01");
    assert.equal(init.headers["content-type"], "application/json");
    assert.deepEqual(JSON.parse(init.body), { model: ["task-simple", "task-normal"][i], max_tokens: 1, messages: [{ role: "user", content: "ping" }] });
  }
});

t("check: a redirect fails without following it to a login page", async () => {
  const fetch = async (url, init) => init.redirect === "manual" ? reply(302, "") : reply(200, "login");
  const r = await checkGateway({ baseUrl: "https://gw.example", key: KEY, headers: { "x-test": "demo" }, aliases: ["a"], fetch });
  assert.equal(r.ok, false);
  assert.equal(r.failures[0].status, 302);
});

t("check: custom headers are redacted from HTTP and network errors", async () => {
  const settings = resolveSettings({ gateway: { headers_env: "MY_HEADERS", aliases: ["a", "b"] } }, {
    FOREMAN_GATEWAY_URL: "https://gw.example", FOREMAN_GATEWAY_KEY: KEY, MY_HEADERS: "X-Test: demo:one\r\nX-Other: demo2\n",
  });
  let calls = 0;
  const fetch = async () => {
    const text = "denied demo:one demo2";
    if (++calls === 1) return reply(403, { error: { message: text } });
    throw new Error(text);
  };
  const r = await checkGateway({ ...settings, fetch });
  assert.equal(r.failures.length, 2);
  assert.ok(!JSON.stringify(r).includes("demo"));
  for (const f of r.failures) assert.match(f.message, /denied \*\*\* \*\*\*/);
});

t("run: invalid or explicitly required missing headers fail without echoing input", async () => {
  const d = tmp();
  try {
    const config = { gateway: { headers_env: "MY_HEADERS" } };
    for (const MY_HEADERS of [undefined, "  ", "X-Test: demo1\ndemo-invalid"]) {
      const env = { FOREMAN_STATUS_DIR: d, FOREMAN_GATEWAY_URL: "https://gw.example", FOREMAN_GATEWAY_KEY: KEY, MY_HEADERS };
      const logs = [];
      const code = await run({ config, env, fetch: async () => reply(200, {}), log: (msg) => logs.push(msg) });
      assert.equal(code, 2);
      assert.equal(readBeats(d)[0].result, "error");
      assert.ok(!JSON.stringify([logs, readBeats(d)]).includes("demo"));
    }
  } finally { rmSync(d, { recursive: true, force: true }); }
});

t("check: an expired login (401) names alias, status and reason; the key never shows", async () => {
  const fetch = async (url, init) => {
    const model = JSON.parse(init.body).model;
    return model === "task-normal" ? reply(401, { error: { message: `chatgpt token expired, key ${KEY} rejected` } }) : reply(200, {});
  };
  const r = await checkGateway({ baseUrl: "https://gw.example", key: KEY, aliases: ["task-simple", "task-normal"], timeoutMs: 1000, fetch });
  assert.equal(r.ok, false);
  assert.equal(r.failures.length, 1);
  assert.equal(r.failures[0].alias, "task-normal");
  assert.equal(r.failures[0].status, 401);
  assert.match(r.note, /task-normal/);
  assert.match(r.note, /401/);
  assert.match(r.note, /token expired/);
  assert.ok(!r.note.includes(KEY), "key must be redacted");
  assert.ok(r.note.length <= 300);
  assert.ok(!r.note.includes("\n"));
});

t("check: unreachable gateway and timeout are failures with a reason", async () => {
  const fetch = async () => { throw Object.assign(new Error("fetch failed"), { cause: { code: "ECONNREFUSED" } }); };
  const r = await checkGateway({ baseUrl: "https://gw.example", key: KEY, aliases: ["task-simple"], timeoutMs: 1000, fetch });
  assert.equal(r.ok, false);
  assert.match(r.note, /task-simple/);
  assert.match(r.note, /unreachable|ECONNREFUSED|fetch failed/);
});

t("check: many failing aliases stay inside the 300 character note", async () => {
  const fetch = async () => reply(500, "x".repeat(2000));
  const r = await checkGateway({ baseUrl: "https://gw.example", key: KEY, aliases: DEFAULT_ALIASES, timeoutMs: 1000, fetch });
  assert.equal(r.failures.length, 5);
  assert.ok(r.note.length <= 300);
});

t("run: writes beat gateway ok (exit 0) and error (exit 1), with a max age", async () => {
  const d = tmp();
  try {
    const env = { FOREMAN_GATEWAY_URL: "https://gw.example", FOREMAN_GATEWAY_KEY: KEY, FOREMAN_STATUS_DIR: d };
    let code = await run({ config: {}, env, fetch: async () => reply(200, {}) });
    assert.equal(code, 0);
    let beats = readBeats(d);
    assert.equal(beats.length, 1);
    assert.equal(beats[0].module, "gateway");
    assert.equal(beats[0].result, "ok");
    assert.ok(beats[0].max_age_min > 0);
    code = await run({ config: {}, env, fetch: async () => reply(401, "unauthorized") });
    assert.equal(code, 1);
    beats = readBeats(d);
    assert.equal(beats[0].result, "error");
    assert.match(beats[0].note, /401/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

t("run: a check that cannot run is loud (error beat, exit 2)", async () => {
  const d = tmp();
  try {
    const code = await run({ config: {}, env: { FOREMAN_STATUS_DIR: d }, fetch: async () => reply(200, {}) });
    assert.equal(code, 2);
    const beats = readBeats(d);
    assert.equal(beats[0].module, "gateway");
    assert.equal(beats[0].result, "error");
    assert.match(beats[0].note, /FOREMAN_GATEWAY_URL/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

t("cli: real HTTP round trip against a local server", async () => {
  const d = tmp();
  const seen = [];
  const server = createServer((req, res) => {
    let b = "";
    req.on("data", (c) => (b += c));
    req.on("end", () => {
      seen.push({ url: req.url, headers: req.headers, model: JSON.parse(b).model });
      res.writeHead(200, { "content-type": "application/json" });
      res.end("{}");
    });
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  try {
    const url = `http://127.0.0.1:${server.address().port}`;
    const env = { PATH: process.env.PATH, HOME: d, FOREMAN_GATEWAY_URL: url, FOREMAN_GATEWAY_KEY: KEY, FOREMAN_STATUS_DIR: d };
    env.FOREMAN_GATEWAY_HEADERS = "X-Test: demo:one\nX-Other: demo2";
    const r = await new Promise((resolve) => {
      const p = spawn("node", [GC], { env });
      let err = "";
      p.stderr.on("data", (c) => (err += c));
      p.on("close", (status) => resolve({ status, stderr: err }));
    });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(seen.length, DEFAULT_ALIASES.length);
    for (const req of seen) {
      assert.equal(req.url, "/v1/messages");
      assert.equal(req.headers.authorization, `Bearer ${KEY}`);
      assert.equal(req.headers["x-test"], "demo:one");
      assert.equal(req.headers["x-other"], "demo2");
    }
    assert.equal(JSON.parse(readFileSync(join(d, "gateway.json"), "utf8")).result, "ok");
  } finally { server.close(); rmSync(d, { recursive: true, force: true }); }
});

t("cli: FOREMAN_DISPATCHER_CONFIG is read like the watcher does (aliases, base_url_env)", async () => {
  const d = tmp();
  const seen = [];
  const server = createServer((req, res) => {
    let b = "";
    req.on("data", (c) => (b += c));
    req.on("end", () => { seen.push(JSON.parse(b).model); res.writeHead(200); res.end("{}"); });
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  try {
    const cfg = join(d, "config.json");
    writeFileSync(cfg, JSON.stringify({ gateway: { base_url_env: "MY_GW_URL", aliases: ["task-normal"] } }));
    const env = { PATH: process.env.PATH, HOME: d, FOREMAN_DISPATCHER_CONFIG: cfg, MY_GW_URL: `http://127.0.0.1:${server.address().port}`, FOREMAN_GATEWAY_KEY: KEY, FOREMAN_STATUS_DIR: d };
    const r = await new Promise((resolve) => {
      const p = spawn("node", [GC], { env });
      let err = "";
      p.stderr.on("data", (c) => (err += c));
      p.on("close", (status) => resolve({ status, stderr: err }));
    });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(seen, ["task-normal"]);
  } finally { server.close(); rmSync(d, { recursive: true, force: true }); }
});

let passed = 0;
const failures = [];
for (const [name, fn] of queue) {
  try { await fn(); passed++; console.log(`ok ${name}`); } catch (e) { failures.push(name); console.log(`FAIL ${name}\n  ${String(e?.message ?? e).split("\n").join("\n  ")}`); }
}
console.log(failures.length ? `${passed} tests passed, ${failures.length} failed` : `${passed} tests passed`);
if (failures.length) process.exitCode = 1;
