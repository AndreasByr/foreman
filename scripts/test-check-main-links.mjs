#!/usr/bin/env node
// Tests for check-main-links.mjs. Run: node scripts/test-check-main-links.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { linkedPaths } from "./check-main-links.mjs";

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), "check-main-links.mjs");
const U = "https://github.com/AndreasByr/foreman/blob/main/";
const queue = [];
const t = (name, fn) => queue.push([name, fn]);

t("finds paths, drops trailing dot and duplicates", () => {
  assert.deepEqual(linkedPaths(`see ${U}docs/a.md. and ${U}docs/a.md and ${U}docs/b.md`), ["docs/a.md", "docs/b.md"]);
});

t("other branches and repos are ignored", () => {
  assert.deepEqual(linkedPaths("https://github.com/AndreasByr/foreman/blob/dev/x.md https://github.com/other/r/blob/main/y.md"), []);
});

const run = (dir, ...a) => spawnSync("node", [SCRIPT, ...a], { cwd: dir, encoding: "utf8" });

t("cli: missing file is red, existing file is green, site files are read", () => {
  const dir = mkdtempSync(join(tmpdir(), "mainlinks-"));
  try {
    mkdirSync(join(dir, "site"));
    writeFileSync(join(dir, "README.md"), `${U}docs/agent-install.md\n`);
    writeFileSync(join(dir, "site/prompt.js"), `const g = '${U}docs/agent-install.md';\n`);
    const red = run(dir);
    assert.equal(red.status, 1);
    assert.match(red.stderr, /README\.md: docs\/agent-install\.md/);
    assert.match(red.stderr, /site\/prompt\.js/);
    mkdirSync(join(dir, "docs"));
    writeFileSync(join(dir, "docs/agent-install.md"), "x");
    assert.equal(run(dir).status, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

t("cli: --ref checks the git ref, not the working tree", () => {
  const dir = mkdtempSync(join(tmpdir(), "mainlinks-"));
  try {
    const git = (...a) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...a], { cwd: dir, encoding: "utf8" });
    git("init", "-q", "-b", "main");
    writeFileSync(join(dir, "README.md"), `${U}docs/agent-install.md\n`);
    git("add", "."); git("commit", "-qm", "a");
    mkdirSync(join(dir, "docs"));
    writeFileSync(join(dir, "docs/agent-install.md"), "x");
    assert.equal(run(dir).status, 0);
    assert.equal(run(dir, "--ref", "main").status, 1);
    git("add", "."); git("commit", "-qm", "b");
    assert.equal(run(dir, "--ref", "main").status, 0);
    assert.equal(run(dir, "--ref").status, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

let failed = 0;
for (const [name, fn] of queue) {
  try { fn(); console.log(`ok   ${name}`); } catch (e) { failed++; console.error(`FAIL ${name}\n${e.message}`); }
}
if (failed) process.exit(1);
console.log(`check-main-links tests: ok (${queue.length})`);
