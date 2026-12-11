#!/usr/bin/env bash
# Tests that every project skill also present in the template matches its template copy (fix pack F2 guard).
set -euo pipefail
cd "$(dirname "$0")/.."

fail() { echo "skill pair tests: FAIL: $1" >&2; exit 1; }

PROJ=.claude/skills
TPL=template/.claude/skills
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT

# compare_skill <project skill dir> <template skill dir>: 0 when equal, 1 when different.
# SKILL.md is compared after {{PROJECT_NAME}} -> foreman in the template copy; other files in both dirs likewise.
compare_skill() {
  local src="$1" tpl="$2" f rel
  [ -f "$src/SKILL.md" ] && [ -f "$tpl/SKILL.md" ] || return 1
  sed 's/{{PROJECT_NAME}}/foreman/g' "$tpl/SKILL.md" > "$WORK/tpl-skill.md"
  cmp -s "$src/SKILL.md" "$WORK/tpl-skill.md" || return 1
  while IFS= read -r f; do
    rel=${f#"$src"/}
    [ "$rel" = SKILL.md ] && continue
    [ -f "$tpl/$rel" ] || continue
    sed 's/{{PROJECT_NAME}}/foreman/g' "$tpl/$rel" > "$WORK/tpl-other"
    cmp -s "$f" "$WORK/tpl-other" || return 1
  done < <(find "$src" -type f | LC_ALL=C sort)
  return 0
}

# 1. Pairs: directory names present in both trees.
pairs=()
for d in "$PROJ"/*/; do
  [ -d "$d" ] || continue
  n=$(basename "$d")
  [ -d "$TPL/$n" ] && pairs+=("$n")
done

# 2. Guard against an empty or near-empty match.
count=${#pairs[@]}
[ "$count" -ge 5 ] || fail "found $count skill pairs, need at least 5"

# 3. Every pair must be equal to its template copy.
for n in "${pairs[@]}"; do
  compare_skill "$PROJ/$n" "$TPL/$n" || fail "$PROJ/$n differs from $TPL/$n"
done

# 4. Negative case: a copy with one appended line must be reported as different.
mkdir -p "$WORK/neg/src" "$WORK/neg/tpl"
cp -R "$PROJ/${pairs[0]}" "$WORK/neg/src/"
cp -R "$TPL/${pairs[0]}" "$WORK/neg/tpl/"
echo "negative-case drift line" >> "$WORK/neg/src/${pairs[0]}/SKILL.md"
if compare_skill "$WORK/neg/src/${pairs[0]}" "$WORK/neg/tpl/${pairs[0]}"; then
  fail "negative case: a changed SKILL.md copy was not reported as different"
fi

echo "skill pair tests: ok (${count} pairs)"
