#!/usr/bin/env node
// Decides whether the periodic improvement review is due today. Prints one line.
// Run: node scripts/improvement-review-due.mjs [--today YYYY-MM-DD] [--config path]
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 86400000;

// Days since the epoch for a valid YYYY-MM-DD string, or null. Pure UTC arithmetic.
function dayNumber(iso) {
  if (typeof iso !== "string") return null;
  const m = DATE_RE.exec(iso);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const ms = Date.UTC(y, mo - 1, d);
  const dt = new Date(ms);
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return ms / DAY_MS;
}

function isoOfDay(dayNo) {
  return new Date(dayNo * DAY_MS).toISOString().slice(0, 10);
}

// Current calendar date in the given IANA time zone; UTC when missing or invalid.
export function todayIsoIn(timeZone) {
  const utc = () => new Date().toISOString().slice(0, 10);
  if (typeof timeZone !== "string" || timeZone === "") return utc();
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const get = (type) => parts.find((p) => p.type === type).value;
    return `${get("year")}-${get("month")}-${get("day")}`;
  } catch {
    return utc();
  }
}

// Pure decision. Returns { code, line }: the exit code and the single output line.
export function reviewDue(config, todayIso) {
  const block = config?.improvementReview;
  if (!block || block.enabled !== true) return { code: 0, line: "SKIP not-enabled" };

  const first = dayNumber(block.firstRun);
  if (first === null) {
    return { code: 2, line: `ERROR firstRun must be a valid YYYY-MM-DD date, got ${JSON.stringify(block.firstRun)}` };
  }
  const interval = block.intervalDays;
  if (!Number.isInteger(interval) || interval < 1) {
    return { code: 2, line: `ERROR intervalDays must be an integer >= 1, got ${JSON.stringify(interval)}` };
  }
  const today = dayNumber(todayIso);
  if (today === null) {
    return { code: 2, line: `ERROR today must be a valid YYYY-MM-DD date, got ${JSON.stringify(todayIso)}` };
  }

  if (today < first) return { code: 0, line: `SKIP not-yet first-run=${block.firstRun}` };

  const days = today - first;
  if (days % interval !== 0) {
    const next = first + Math.ceil(days / interval) * interval;
    return { code: 0, line: `SKIP not-today next=${isoOfDay(next)}` };
  }

  const n = days / interval + 1;
  const every = block.fullSweepEvery;
  const sweep = n === 1 || Number.isInteger(every) && every >= 1 && (n - 1) % every === 0;
  return { code: 0, line: `DUE run=${n} full-sweep=${sweep ? "yes" : "no"}` };
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--today" || a === "--config") {
      const value = argv[++i];
      if (value === undefined) throw new Error(`${a} needs a value`);
      out[a.slice(2)] = value;
    } else {
      throw new Error(`unknown argument ${a}`);
    }
  }
  return out;
}

function main(argv) {
  let args;
  try {
    args = parseArgs(argv);
  } catch (e) {
    console.log(`ERROR ${e.message}`);
    return 2;
  }

  let config;
  try {
    config = JSON.parse(readFileSync(resolve(args.config ?? ".foreman.json"), "utf8"));
  } catch (e) {
    console.log(`ERROR cannot read config: ${e.message}`);
    return 2;
  }

  const today = args.today ?? todayIsoIn(config?.context?.timeZone);
  const { code, line } = reviewDue(config, today);
  console.log(line);
  return code;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
