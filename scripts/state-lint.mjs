#!/usr/bin/env node
// Lint for unit STATE.md files (docs/fixpacks/*, docs/milestones/*). Keeps STATE.md from drifting after a merge or release.
//   node scripts/state-lint.mjs [--root <dir>] [--today YYYY-MM-DD]
// Errors (exit 1):
//   - the status is not in the status list of scripts/lib/state.mjs (for example "awaiting-uat" or "released")
//   - a unit counted as merged (status done, uat-ready or release-ready) has "PR: -" or an empty PR field
// Warnings (exit 0):
//   - status uat-ready for more than 14 days
// Tests: node scripts/test-state-lint.mjs
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { STATUSES, field, stamp } from "./lib/state.mjs";

const MERGED = ["done", "uat-ready", "release-ready"];
const UAT_DAYS = 14;

/** text: STATE.md content, id: unit id, today: ms. Returns { errors, warnings }. */
export function lintState(text, id, today = Date.now()) {
  const errors = [];
  const warnings = [];
  const statusRaw = field(text, "Status");
  const status = (statusRaw.match(/^([a-z-]+)/) || [])[1] || "";
  if (!STATUSES.includes(status)) {
    errors.push(`${id}: status "${status || statusRaw}" is not one of: ${STATUSES.join(", ")}`);
    return { errors, warnings };
  }
  if (MERGED.includes(status)) {
    const hasPr = /^PR:/mi.test(text);
    const pr = field(text, "PR");
    if (hasPr && (pr === "" || pr === "-")) errors.push(`${id}: status ${status} but "PR: ${pr || "(empty)"}" (a merged unit names its PR)`);
  }
  if (status === "uat-ready") {
    const since = stamp((statusRaw.match(/since\s+(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?Z)/) || [])[1]);
    if (since !== null && (today - since) / 86400000 > UAT_DAYS) {
      warnings.push(`${id}: uat-ready for more than ${UAT_DAYS} days (since ${new Date(since).toISOString().slice(0, 10)})`);
    }
  }
  return { errors, warnings };
}

/** Lints every unit STATE.md under root/docs/{fixpacks,milestones}. */
export function lintTree(root, today = Date.now()) {
  const out = { errors: [], warnings: [], count: 0 };
  for (const kind of ["fixpacks", "milestones"]) {
    const dir = join(root, "docs", kind);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir).sort()) {
      if (name.startsWith("_")) continue;
      const f = join(dir, name, "STATE.md");
      if (!existsSync(f)) continue;
      const r = lintState(readFileSync(f, "utf8"), `${kind}/${name}`, today);
      out.errors.push(...r.errors);
      out.warnings.push(...r.warnings);
      out.count++;
    }
  }
  return out;
}

function main(argv) {
  const arg = (n) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : undefined);
  const root = arg("--root") || ".";
  const todayArg = arg("--today");
  const today = todayArg ? Date.parse(`${todayArg}T00:00:00Z`) : Date.now();
  if (!Number.isFinite(today)) { console.error("state-lint: --today must be YYYY-MM-DD"); return 2; }
  const r = lintTree(root, today);
  for (const w of r.warnings) console.log(`state-lint: WARN: ${w}`);
  for (const e of r.errors) console.error(`state-lint: FAIL: ${e}`);
  if (r.errors.length) return 1;
  console.log(`state-lint: ok (${r.count} units, ${r.warnings.length} warnings)`);
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
