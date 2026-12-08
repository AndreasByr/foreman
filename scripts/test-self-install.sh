#!/usr/bin/env bash
# Self install: the repo root holds byte-identical copies of the template files listed here (docs/ux-rules.md is project-owned and may differ).
set -euo pipefail
cd "$(dirname "$0")/.."

fail() { echo "self-install tests: FAIL: $1" >&2; exit 1; }

TEMPLATE_FILES=(
  template/scripts/improvement-review-due.mjs
  template/scripts/test-improvement-review-due.mjs
  template/scripts/ux-check.mjs
  template/scripts/test-ux-check.mjs
  template/docs/routines/improvement-review.md
  template/docs/ux-check.md
)

for template in "${TEMPLATE_FILES[@]}"; do
  root="${template#template/}"
  [ -f "$root" ] || fail "$root is missing"
  cmp -s "$root" "$template" || fail "$root differs from $template"
  echo "ok $root"
done

echo "self-install tests: ok"
