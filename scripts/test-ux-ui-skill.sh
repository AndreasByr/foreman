#!/usr/bin/env bash
# Tests the bundled foreman-ux-ui plugin skill (checks 1-8 of the task file).
set -euo pipefail
cd "$(dirname "$0")/.."

fail() { echo "ux-ui skill tests: FAIL: $1" >&2; exit 1; }

S=plugins/foreman/skills/foreman-ux-ui
SKILL="$S/SKILL.md"
UX_RULES="$S/references/ux-rules.md"
UI_DETAILS="$S/references/ui-details.md"

# 1. Required files exist (missing files must give this FAIL line, not a bash error).
for f in "$SKILL" "$UX_RULES" "$UI_DETAILS"; do
  [ -f "$f" ] || fail "required file missing: $f"
done

# 2. SKILL.md is at most 12000 bytes.
size=$(wc -c < "$SKILL")
[ "$size" -le 12000 ] || fail "SKILL.md is $size bytes, limit is 12000"

# 3. Bundled ux-rules.md is byte-identical to the template copy.
cmp -s "$UX_RULES" template/docs/ux-rules.md || fail "$UX_RULES differs from template/docs/ux-rules.md"

# 4. SKILL.md has the required headings and references.
for line in '## Precedence' '## Hints, not gates' '## Part A: UX rules' '## Part B: UI details' '## Report'; do
  grep -qx -- "$line" "$SKILL" || fail "SKILL.md lacks heading line: $line"
done
grep -qF -- 'docs/design.md' "$SKILL" || fail "SKILL.md does not mention docs/design.md"
grep -qF -- 'docs/ux-rules.md' "$SKILL" || fail "SKILL.md does not mention docs/ux-rules.md"

# 5. No "Approve" word and no "exact, not ranges" line in SKILL.md or ui-details.md.
for f in "$SKILL" "$UI_DETAILS"; do
  if grep -qiw -- 'approve' "$f"; then
    fail "$f contains the word Approve"
  fi
  if grep -qi -- 'exact, not ranges' "$f"; then
    fail "$f contains a line matching 'exact, not ranges'"
  fi
done

# 6. Part B rule ids D1..Dn: at least 8, unique, consecutive from D1, in file order.
ids=$(grep -E '^\| D[0-9]+ \|' "$SKILL" | awk -F'|' '{gsub(/[ \t]/, "", $2); print $2}' || true)
count=$(printf '%s\n' "$ids" | grep -c . || true)
[ "$count" -ge 8 ] || fail "SKILL.md has $count Part B rule rows (D<n>), need at least 8"
if [ -n "$(printf '%s\n' "$ids" | sort | uniq -d)" ]; then
  fail "Part B rule ids are not unique"
fi
n=1
while IFS= read -r id; do
  [ "$id" = "D$n" ] || fail "Part B rule ids are not consecutive: expected D$n, found $id"
  n=$((n + 1))
done <<< "$ids"

# 7. No 6-digit hex brand color values in SKILL.md or ui-details.md.
for f in "$SKILL" "$UI_DETAILS"; do
  if grep -qE '#[0-9A-Fa-f]{6}\b' "$f"; then
    fail "$f contains a 6-digit hex color value"
  fi
done

# 8. README.md mentions `foreman-ux-ui`.
[ -f README.md ] || fail "README.md missing"
grep -qF -- '`foreman-ux-ui`' README.md || fail "README.md does not mention \`foreman-ux-ui\`"

echo "ux-ui skill tests: ok"
