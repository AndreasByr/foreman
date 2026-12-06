# Milestone M013: Lückenprüfung vor jeder Brief-Übergabe

**Project:** foreman
**Roadmap:** keine (Auftrag des Maintainers, Patch-Version 0.2.9) · **Track:** Briefs · **Parallel to:** keiner

## Goal
Ein Brief geht erst an den Agenten, wenn eine Abdeckungstabelle zeigt, dass jede Oberfläche (Einstieg, Schritt, Tab, Dialog, Zustand, Breite) eine Quelle hat, und ein Skript das bestätigt. Der Agent prüft in der Planung dieselbe Tabelle, stellt alle Lücken in einer Frage und zählt gebaute Bausteine ohne Frame als starke Abweichung.

## Starting point
`dev` mit 0.2.8. Ein Projekt hat den Fehler bei vier Briefs gleichzeitig gesehen (Stand 2026-12-05). Ursachen:
1. Eine Tafel wird nur dem Namen nach geprüft (genannt, freigegeben, Datei da), nicht auf Vollständigkeit.
2. Einstiege stammen aus Anforderungen und Gedächtnis, nicht aus dem Code des Ziel-Branches und der offenen Batch-Branches.
3. Klickbare Elemente auf Tafeln ohne gezeichnetes Ziel fallen nicht auf.
4. Mobil ist weich: 320 px steht in keiner Pflichtzeile.
5. Zwischen "go" und Übergabe gibt es kein Gate.
6. Offene Annahmen ("bis zur Antwort so bauen") dürfen im Brief stehen.
7. Der Agent fragt erst, wenn der betroffene Slice dran ist; ein gebauter Baustein ohne Frame gilt nicht als Abweichung.
Lesemenge: `scripts/measure-reads.mjs` lässt Milestone-Lauf höchstens 43,065 B und Fix-Paket-Lauf höchstens 41,475 B zu; heute 42,928 B und 40,981 B.

## Capabilities
1. **Pflichtschritt "Lückenprüfung" im Chat-Skill `foreman-brief`** (Schritt 4b vor der Übergabe, auch nach "go", je Brief): Abdeckungstabelle, Klickziele, Einstieg am Code, keine offenen Annahmen, eine Fragerunde, Skriptlauf, Rollen-Review je Milestone.
2. **Vorlage und Design-first-Regeln:** Abschnitt Coverage und Klickziele in `brief-template.md`, Pflicht-Erfolgskriterium für 1280/1024/390/320 px, "Never include: offene Annahmen"; `design-first.md` verlangt vollständige Tafeln mit Titel, Klickzielen und Zustandsframes.
3. **Skript `brief-check.mjs`** mit Tests (je Regel rot und grün, dazu die drei echten Fälle als neutrale Fixtures). Liegt in `template/scripts/` und kommt per `foreman-update` in die Projekte.
4. **Planung und Abnahme im Agenten** (`foreman-milestone`, `foreman-fixpack`, Repo-Kopie und Template): Skript als erster Planungsschritt, Board check Zeile für Zeile gegen die Tabelle, alle Lücken in einer Frage sofort, gebauter Baustein ohne Frame = starke Abweichung (`needs-input`).
5. **Auslieferung:** CHANGELOG, Version 0.2.9, Update-Hinweis für Projekte mit eigenen Skills, die Vorrang haben.

## Dependencies and order
S1 (Skript, Tests) vor S2 (Skill nennt das Skript). S3 (Agent-Skills, Lesemenge) unabhängig von S2. S4 (Auslieferung) zuletzt.

## Parallel milestones
Keine.

## Surface
Keine UI.

## Coverage
| Capability | Part | Width/State | Source |
|---|---|---|---|
| 1 | Entry: Chat-Skill `foreman-brief`, Schritt 4b | - | keine Oberfläche |
| 2 | Entry: Vorlage und design-first im Chat-Skill | - | keine Oberfläche |
| 3 | Entry: `node scripts/brief-check.mjs` | - | keine Oberfläche |
| 4 | Entry: Planung der Skills `foreman-milestone` und `foreman-fixpack` | - | keine Oberfläche |
| 5 | Entry: CHANGELOG, Update-Hinweis | - | keine Oberfläche |

## Visibility
Nutzer sehen nichts Neues in einer Oberfläche; die Änderung betrifft Skills, ein Skript und Dokumente.

## Accessibility
Nicht gefordert.

## Role review findings
Kein eigener Bericht (keine Oberfläche, kein Netz, keine Rechte). Risiko: das Skript darf kein Projekt-Layout voraussetzen außer `docs/design-reference/` und den Abschnittsnamen der Vorlage; Fehlalarme blockieren Übergaben, deshalb gibt es Muster-Erweiterung per Datei.

## Binding documents
`docs/requirements.md`, `docs/PRINCIPLES.md`, `docs/CONVENTIONS.md`, `docs/learnings.md`, `CLAUDE.md`. Konfliktreihenfolge: requirements > brief.

## Fixed decisions
- Das Skript liegt in `template/scripts/` (wie `check-state-touched.mjs`), die Kopie unter `scripts/` bleibt byte-gleich.
- Abschnittsnamen sind zweisprachig (Deutsch und Englisch); weitere Sprachen über `--patterns` und die Alias-Listen im Skript.
- Eine Zeile "Einstieg" je Fähigkeit ist Pflicht; die Fähigkeit steht als Nummer in der ersten Spalte.
- Quelle je Zeile: `Tafel › Frame`, `bestehend: Route @ Commit`, `keine Oberfläche` oder `fehlt`. `fehlt` stoppt die Übergabe.
- Pflichtbreiten bei Oberfläche: 1280, 1024, 390, 320 px.
- Lesemenge: Milestone-Lauf und Fix-Paket-Lauf bleiben unter dem Referenzstand `9c51ceb`; Zuwachs im Skill wird an anderer Stelle derselben Datei gekürzt.
- Kein Release, kein Tag, kein `main`.

## Data and interfaces
- `node scripts/brief-check.mjs <brief> [--root <dir>] [--patterns <file>]`; Exit 0 grün, 1 Fehler, 2 Aufruf.
- Brief-Abschnitte (de/en): Coverage/Abdeckung, Click targets/Klickziele, Surface/Oberfläche, Visibility/Sichtbarkeit, Fixed decisions/Feste Entscheidungen, Success criteria/Erfolgskriterien.

## Out of scope
- Änderungen an Projekten oder deren eigenen Skills (nur Hinweis im Update-Paket).
- Release, Tag, `main`.
- Prüfung von Tafel-Inhalt jenseits Text (kein Rendern von Bildern).

## Success criteria
1. `node template/scripts/test-brief-check.mjs` grün; vor der Implementierung rot (Beleg mit SHA).
2. Drei Fixture-Fälle fallen durch: Tafel nennt drei Schritte und zeichnet einen; Einstieg ohne Quelle (entferntes Menü, `fehlt`); Tafel nennt Tab Klassen und zeichnet nur ihn, Rollen und Gruppen ohne Frame.
3. `foreman-brief` enthält Schritt 4b und den ersten Satz in Schritt 5; Vorlage und design-first tragen die Regeln aus Capability 2.
4. `foreman-milestone` und `foreman-fixpack` (Template und `.claude/skills/`) tragen die drei Regeln aus Capability 4; `python3 scripts/test-rules.py` und `node scripts/measure-reads.mjs` grün.
5. `bash scripts/test-all.sh` grün auf der letzten Commit-SHA.
6. CHANGELOG-Eintrag mit Upgrade-Teil, Version 0.2.9 in `VERSION`, `.foreman.json`, `plugin.json`.

## Verification
`bash scripts/test-all.sh`
Human only (UAT): ein neuer Brief mit absichtlicher Lücke wird vom Chat-Skill gestoppt; nur der Mensch kann das mit einem echten Projekt beurteilen.

## Risks
Lesemenge der Skills ist knapp (137 B Luft im Milestone-Lauf). Zuwachs muss durch Kürzen derselben Datei ausgeglichen werden.
