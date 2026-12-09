#!/usr/bin/env node
// Tests for improvement-review-due.mjs. Run: node scripts/test-improvement-review-due.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { reviewDue } from "./improvement-review-due.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const queue = [];
const t = (name, fn) => queue.push([name, fn]);

const block = (over = {}) => ({
  improvementReview: { enabled: true, firstRun: "2026-06-01", intervalDays: 14, fullSweepEvery: 3, ...over },
});
const run = (over, today) => reviewDue(block(over), today);

t("no block or enabled not true is SKIP not-enabled, exit 0", () => {
  assert.deepEqual(reviewDue({}, "2026-06-01"), { code: 0, line: "SKIP not-enabled" });
  assert.deepEqual(reviewDue({ improvementReview: { firstRun: "2026-06-01", intervalDays: 1 } }, "2026-06-01"), { code: 0, line: "SKIP not-enabled" });
  assert.deepEqual(reviewDue(block({ enabled: false }), "2026-06-01"), { code: 0, line: "SKIP not-enabled" });
  assert.deepEqual(reviewDue(block({ enabled: "true" }), "2026-06-01"), { code: 0, line: "SKIP not-enabled" });
});

t("bad firstRun date is ERROR, exit 2", () => {
  for (const bad of ["2026-02-30", "2026/06/01", "2026-6-1", "", undefined, 20260601]) {
    const r = run({ firstRun: bad }, "2026-06-01");
    assert.equal(r.code, 2, String(bad));
    assert.match(r.line, /^ERROR firstRun/);
  }
});

t("intervalDays 0, fractional or missing is ERROR, exit 2", () => {
  for (const bad of [0, 1.5, -3, "7", undefined]) {
    const r = run({ intervalDays: bad }, "2026-06-01");
    assert.equal(r.code, 2, String(bad));
    assert.match(r.line, /^ERROR intervalDays/);
  }
});

t("before first run is SKIP not-yet with the first-run date", () => {
  assert.deepEqual(run({}, "2026-05-31"), { code: 0, line: "SKIP not-yet first-run=2026-06-01" });
});

t("first run day is DUE run=1 full-sweep=yes", () => {
  assert.deepEqual(run({}, "2026-06-01"), { code: 0, line: "DUE run=1 full-sweep=yes" });
});

t("14 days later is DUE run=2 full-sweep=no", () => {
  assert.deepEqual(run({}, "2026-06-15"), { code: 0, line: "DUE run=2 full-sweep=no" });
});

t("28 days later is DUE run=3 full-sweep=no", () => {
  assert.deepEqual(run({}, "2026-06-29"), { code: 0, line: "DUE run=3 full-sweep=no" });
});

t("42 days later is DUE run=4 full-sweep=yes", () => {
  assert.deepEqual(run({}, "2026-07-13"), { code: 0, line: "DUE run=4 full-sweep=yes" });
});

t("without fullSweepEvery only the first run is a full sweep", () => {
  assert.deepEqual(run({ fullSweepEvery: undefined }, "2026-06-01"), { code: 0, line: "DUE run=1 full-sweep=yes" });
  assert.deepEqual(run({ fullSweepEvery: undefined }, "2026-06-15"), { code: 0, line: "DUE run=2 full-sweep=no" });
});

t("a day in between is SKIP not-today with the next run date", () => {
  assert.deepEqual(run({}, "2026-06-05"), { code: 0, line: "SKIP not-today next=2026-06-15" });
  assert.deepEqual(run({}, "2026-06-14"), { code: 0, line: "SKIP not-today next=2026-06-15" });
});

t("month boundary: weekly cadence across Dec 31 to Jan 1", () => {
  const weekly = { firstRun: "2026-12-25", intervalDays: 7 };
  assert.deepEqual(reviewDue(block(weekly), "2026-12-31"), { code: 0, line: "SKIP not-today next=2027-01-01" });
  assert.deepEqual(reviewDue(block(weekly), "2027-01-01"), { code: 0, line: "DUE run=2 full-sweep=no" });
});

t("year boundary: a daily cadence keeps counting over New Year", () => {
  const daily = { firstRun: "2026-12-30", intervalDays: 1, fullSweepEvery: 2 };
  assert.deepEqual(reviewDue(block(daily), "2027-01-01"), { code: 0, line: "DUE run=3 full-sweep=yes" });
});

t("leap day 2028-02-29 is counted as a real day", () => {
  const daily = { firstRun: "2028-02-27", intervalDays: 1 };
  assert.deepEqual(reviewDue(block(daily), "2028-02-29"), { code: 0, line: "DUE run=3 full-sweep=no" });
  const biweekly = { firstRun: "2028-02-27", intervalDays: 2 };
  assert.deepEqual(reviewDue(block(biweekly), "2028-02-29"), { code: 0, line: "DUE run=2 full-sweep=no" });
  assert.deepEqual(reviewDue(block(biweekly), "2028-03-01"), { code: 0, line: "SKIP not-today next=2028-03-02" });
});

t("CLI: runs with --today and a temp config file", () => {
  const dir = mkdtempSync(join(tmpdir(), "improvement-due-"));
  const cfg = join(dir, "foreman.json");
  const cli = (...a) => spawnSync(process.execPath, [join(HERE, "improvement-review-due.mjs"), ...a], { cwd: dir, encoding: "utf8" });
  try {
    writeFileSync(cfg, JSON.stringify({ improvementReview: { enabled: true, firstRun: "2026-06-01", intervalDays: 14, fullSweepEvery: 3 } }));
    let r = cli("--today", "2026-06-15", "--config", cfg);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, "DUE run=2 full-sweep=no\n");

    r = cli("--today", "2026-06-05", "--config", cfg);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, "SKIP not-today next=2026-06-15\n");

    r = cli("--today", "2026-06-01", "--config", cfg);
    assert.equal(r.stdout, "DUE run=1 full-sweep=yes\n");

    writeFileSync(cfg, JSON.stringify({ improvementReview: { enabled: true, firstRun: "nope", intervalDays: 1 } }));
    r = cli("--today", "2026-06-01", "--config", cfg);
    assert.equal(r.status, 2);
    assert.match(r.stdout, /^ERROR firstRun/);

    writeFileSync(cfg, JSON.stringify({}));
    r = cli("--today", "2026-06-01", "--config", cfg);
    assert.equal(r.status, 0);
    assert.equal(r.stdout, "SKIP not-enabled\n");

    r = cli("--today", "2026-06-01", "--config", join(dir, "missing.json"));
    assert.equal(r.status, 2);
    assert.match(r.stdout, /^ERROR cannot read config/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

let failed = 0;
for (const [name, fn] of queue) {
  try { fn(); console.log(`ok ${name}`); } catch (e) { failed++; console.log(`FAIL ${name}\n  ${e.message}`); }
}
if (failed) { console.log(`${failed} failed`); process.exit(1); }
console.log(`${queue.length} tests ok`);
