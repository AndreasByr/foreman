Status: done · since 2026-12-07T08:40Z · Release 0.2.9 dev → main, Tag durch den Menschen
Target: dev
Branch: batch/m013-gap-check
PR: #46
Next: Tag v0.2.9 durch den Menschen
Batch-branch: batch/m013-gap-check
Lock: free
Tracker: -
Pretest-round: 0

# M013: Lückenprüfung vor jeder Brief-Übergabe

Start commit: 5dee982

## Slices

| # | Slice | Status (open / in progress / done / blocked) | Commit | Files | Open points |
|---|---|---|---|---|---|
| S1 | brief-check.mjs mit Tests | done | 693e675 rot, d7e2b7a grün, R1 f1baf4d | template/scripts/brief-check.mjs, test-brief-check.mjs, scripts/ Kopien, scripts/test-all.sh | |
| S2 | Chat-Skill foreman-brief, brief-template, design-first | done | ad95260 | plugins/foreman/skills/foreman-brief/** | |
| S3 | Agent-Skills milestone und fixpack (Template + .claude), Lesemenge | done | 4ee5dae | template/.claude/skills/foreman-{milestone,fixpack}/SKILL.md, .claude/skills/... | |
| S4 | CHANGELOG, Version 0.2.9, Update-Hinweis, learnings | done | f1baf4d | CHANGELOG.md, VERSION, .foreman.json, plugin.json, docs/learnings.md | |

## Check plan per slice

| Slice | Success criterion (testable sentence) | Check (test file or command) | Kind (automatic / browser / human only) | Board |
|---|---|---|---|---|
| S1 | Jede Regel hat einen roten und einen grünen Fall; die drei echten Fälle fallen durch | node template/scripts/test-brief-check.mjs | automatic | no interface |
| S2 | Schritt 4b, erster Satz in Schritt 5, Vorlage und design-first tragen die Regeln | bash scripts/test-plugin.sh, bash scripts/test-plugin.sh, Prüfung durch Validierung | automatic | no interface |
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
- 2026-12-06T17:05Z · Validierung A, B, C: je needs-attention (keine High). Findings: STATE veraltet, S4 nicht committet, Escape-Pipes, Überschriften mit Zusatz, Tafelname mit Bindestrich, test-itsaplan-skills CHANGELOG_LINES 60 auf 120 (Locator, nicht gelockert: Zeile 73 rutschte durch den neuen Eintrag aus dem Fenster) · -
- 2026-12-06T17:20Z · Rework R1 über Wrapper-Aufgabe T3 (Exit 5, Subagent): 4 neue Tests rot gegen alten Stand (4 failed), danach 32 grün · -
- 2026-12-06T17:40Z · test-all.sh Exit 0 auf f5f07aa; Re-Validierung pass (3 low: Tafelwahl bei Mehrfachtreffer nimmt erste Datei, Präfix-Überschriften, STATE-Details). Offen als low, kein Blocker · f5f07aa
- 2026-12-06T18:00Z · CI grün (test, guards), PR #46 nach dev gemergt · c8dae10
