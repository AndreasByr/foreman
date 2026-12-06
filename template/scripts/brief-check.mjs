#!/usr/bin/env node
// STUB: brief-check is not implemented yet. Tests: node scripts/test-brief-check.mjs (red against this stub).
//   node scripts/brief-check.mjs <brief.md> [--root <dir>] [--patterns <file>]
import { fileURLToPath } from "node:url";

export function checkBrief() {
  return { ok: false, errors: [], rows: 0 };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log("brief-check: stub");
  process.exit(1);
}
