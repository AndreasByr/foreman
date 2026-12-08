#!/usr/bin/env node
// Tests for state-lint.mjs. Run: node scripts/test-state-lint.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { lintState } from "./state-lint.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const NOW = Date.parse("2026-12-09T00:00:00Z");
const queue = [];
const t = (name, fn) => queue.push([name, fn]);

t("unknown status is an error", () => {
  const r = lintState("Status: awaiting-uat · since 2026-12-08T08:20Z · x\nPR: #1\n", "u", NOW);
  assert.equal(r.errors.length, 1);
  assert.match(r.errors[0], /awaiting-uat/);
});

t("released is not a status", () => {
  assert.equal(lintState("Status: released · 0.2.10\n", "u", NOW).errors.length, 1);
});

t("merged unit with PR: - is an error", () => {
  const r = lintState("Status: done · since 2026-12-08T08:20Z · merged\nPR: -\n", "u", NOW);
  assert.equal(r.errors.length, 1);
  assert.match(r.errors[0], /PR/);
});

t("merged unit with a PR number is green", () => {
  const r = lintState("Status: done · since 2026-12-08T08:20Z · merged\nPR: #5\n", "u", NOW);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, []);
});

t("awaiting-merge with PR: - is green (not merged yet)", () => {
  assert.deepEqual(lintState("Status: awaiting-merge · since 2026-12-08T08:20Z · x\nPR: -\n", "u", NOW).errors, []);
});

t("merged unit without PR field (legacy milestone) is green", () => {
  const r = lintState("Status: done · since 2026-11-21T16:51Z · ok\n", "u", NOW);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, []);
});

t("uat-ready older than 14 days warns, 14 days does not", () => {
  const old = lintState("Status: uat-ready · since 2026-11-23T10:00Z · x\nPR: #3\n", "u", NOW);
  assert.deepEqual(old.errors, []);
  assert.equal(old.warnings.length, 1);
  assert.match(old.warnings[0], /14 days/);
  const fresh = lintState("Status: uat-ready · since 2026-11-25T00:00Z · x\nPR: #3\n", "u", NOW);
  assert.deepEqual(fresh.warnings, []);
});

t("cli: exit 1 on error, 0 on clean tree, template skipped", () => {
  const dir = mkdtempSync(join(tmpdir(), "state-lint-"));
  try {
    for (const [d, body] of [
      ["docs/fixpacks/_TEMPLATE", "Status: fixpack · since <x>\nPR: <n>\n"],
      ["docs/fixpacks/a", "Status: done · since 2026-12-01T00:00Z · ok\nPR: #1\n"],
    ]) {
      mkdirSync(join(dir, d), { recursive: true });
      writeFileSync(join(dir, d, "STATE.md"), body);
    }
    const run = () => spawnSync("node", [join(HERE, "state-lint.mjs"), "--root", dir, "--today", "2026-12-09"], { encoding: "utf8" });
    assert.equal(run().status, 0);
    mkdirSync(join(dir, "docs/fixpacks/b"), { recursive: true });
    writeFileSync(join(dir, "docs/fixpacks/b/STATE.md"), "Status: released · x\n");
    const r = run();
    assert.equal(r.status, 1);
    assert.match(r.stderr, /fixpacks\/b/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

let failed = 0;
for (const [name, fn] of queue) {
  try { fn(); console.log(`ok   ${name}`); } catch (e) { failed++; console.error(`FAIL ${name}\n${e.message}`); }
}
if (failed) process.exit(1);
console.log(`state-lint tests: ok (${queue.length})`);
