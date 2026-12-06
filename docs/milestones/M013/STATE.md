Status: in-progress · since 2026-12-06T16:30Z · Slices S1 bis S4 geplant
Target: dev
Branch: batch/m013-gap-check
PR: -
Next: S1 Tests (rot) und Skript brief-check.mjs
Batch-branch: batch/m013-gap-check
Lock: free
Tracker: -
Pretest-round: 0

# M013: Lückenprüfung vor jeder Brief-Übergabe

Start commit: 5dee982

## Slices

| # | Slice | Status (open / in progress / done / blocked) | Commit | Files | Open points |
|---|---|---|---|---|---|
| S1 | brief-check.mjs mit Tests | in progress | - | template/scripts/brief-check.mjs, test-brief-check.mjs, scripts/ Kopien, scripts/test-all.sh | |
| S2 | Chat-Skill foreman-brief, brief-template, design-first | open | - | plugins/foreman/skills/foreman-brief/** | |
| S3 | Agent-Skills milestone und fixpack (Template + .claude), Lesemenge | open | - | template/.claude/skills/foreman-{milestone,fixpack}/SKILL.md, .claude/skills/... | |
| S4 | CHANGELOG, Version 0.2.9, Update-Hinweis, learnings, README-Zahlen | open | - | CHANGELOG.md, VERSION, .foreman.json, plugin.json, docs/learnings.md, README.md | |

## Check plan per slice

| Slice | Success criterion (testable sentence) | Check (test file or command) | Kind (automatic / browser / human only) | Board |
|---|---|---|---|---|
| S1 | Jede Regel hat einen roten und einen grünen Fall; die drei echten Fälle fallen durch | node template/scripts/test-brief-check.mjs | automatic | no interface |
| S2 | Schritt 4b, erster Satz in Schritt 5, Vorlage und design-first tragen die Regeln | bash scripts/test-plugin.sh, grep-Test in test-rules.py | automatic | no interface |
| S3 | Drei Agent-Regeln in beiden Skills, Lesemenge unter Referenz | python3 scripts/test-rules.py, node scripts/measure-reads.mjs | automatic | no interface |
| S4 | Changelog-Format, Version in drei Dateien gleich, Gesamtlauf grün | bash scripts/test-all.sh | automatic | no interface |

## Mandatory questions per slice

| Slice | 1 Permissions and tenant isolation | 2 Negative tests | 3 Failure cases | 4 Operations |
|---|---|---|---|---|
| S1 | not applicable, because das Skript liest nur lokale Dateien | leerer Brief, fehlende Tafel, fehlender Frame, unbekannte Option | Brief-Datei fehlt: Exit 2 | neue Datei unter template/scripts, kommt per `--update` in Projekte |
| S2 | not applicable, because Text | not applicable, because Text | not applicable, because Text | Plugin-Version in plugin.json (S4) |
| S3 | not applicable, because Text | Selbsttest in test-rules.py | not applicable, because Text | Lesemenge unter Referenz |
| S4 | not applicable, because Text | test-changelog.sh | not applicable, because Text | Update-Hinweis im Upgrade-Teil |

## Inherited red

Keine bekannt.

## Log

- 2026-12-06T16:30Z · Brief und STATE angelegt auf batch/m013-gap-check ab dev · -
