# Missionen V2: Abläufe

Zweig `claude/eclipse-v2-ablaeufe`, Vertrag: `docs/MISSIONEN.md`.

## Gebaut
- **Schnittstelle** `src/sim/world/quests/beats.ts` (Lauf, Umzug, Auftragszeile, Sperre des Ziels) und `beatmap.ts` (Kartenbau). Die Auftragsarten fragen nur `beatAt` und `beatOver`. Ohne Eintrag gilt der gewohnte Kampf.
- **Zwölf Abläufe** in `src/data/quests/beats/`, je Datei einer. Vorgaben je Gebiet in `looks.ts`, Angaben je Auftrag über `acts`. Anleitung am Ende von `docs/MISSIONEN.md`.
- **Siegel:** Jedes bricht mit seinem eigenen Ablauf, danach Flucht zum Ende der Karte.
- **Jagd:** Die Beute rennt sichtbar den Weg zum nächsten Ziel entlang. Jeder Ablauf verändert bei ihr das Gelände statt Wellen zu schicken.
- **Spuren und Jagd:** Fußspuren am Boden vom Start zum ersten Ziel und weiter von Ziel zu Ziel, auf begehbarem Weg gerechnet.
- **Dunkle Stunde:** Die Wahl heimkehren oder bleiben gilt wie bisher. Ein Riss mit Ablauf ruft beim Schließen eine Welle weniger.
- **Bild und Klang:** Brutkern, Fußspuren, Fallenkreise, Kurbel, Zugbrücke und Bruchmauer gezeichnet. Klänge nur aus vorhandenen Aufnahmen.

## Geprüft
| Was | Ergebnis |
|---|---|
| Jeder Ablauf außer `guard` in jedem der fünf Gebiete, Bot allein, Art Spurensuche | 53 von 55 geschafft. Gescheitert: `ally` in der Zitadelle, `levers` in den Aschelanden |
| `ally` und `levers` nach der Korrektur, alle fünf Gebiete | 10 von 10 |
| Dauer je Ablauf beim Bot | meist 20 bis 110 s, am dritten Ziel der alten langen Karten bis 160 s; ein Ausreißer von 276 s, weil der Bot den Raum verließ (vor der Korrektur) |
| Schwere, Dunkle Stunde in der Zitadelle, vier Klassen mit je vier Startwerten | `levers` 13 von 16, `winch` 14 von 16, ohne Ablauf 13 von 16: Die Abläufe machen es nicht schwerer |
| Bergung, Geleit, Halten, Siegel mit je drei Abläufen; Jagd mit `duel`, `lure`, `nest` in zwei Gebieten | alle geschafft |
| `tests/quests.beats.run.test.ts` | 33 Prüfungen: allein (nach einer Niederlage zählt ein zweiter Startwert), zu viert (4), Umzug (3), Dazukommen (3), gleicher Verlauf |
| Bilder im echten Browser | hoch und quer, siehe unten; Werkzeug `e2e/ablaeufe.mjs` |

![quer](missionen-v2-quer.jpg)
![hoch](missionen-v2-hoch.jpg)

Quer: Schläfer, Kurbel, Hinweise, Beschuss, Brut, Locken, Zugbrücke, Mauer. Hoch: Duell, Verbündeter, Schalter, Dieb, Kurbel im Restkampf.

## Geänderte Erwartungen
- `chapters.guide*`: kein Rückweg mehr beim Geleit, Wagen statt Karren (Texte von V1, Regel 2 des Vertrags).
- `audio.coverage`: Liste der Fundstücke wird sortiert verglichen, weil ihre Reihenfolge nur von der Ladefolge der Module abhing.
- `render.fx`: Requisiten und Sperren der Abläufe als Namen eingetragen, die keine Zonen sind.

## Offen
- Die Zeiten stammen vom Bot. Ein Mensch braucht nach `docs/FORTSCHRITT.md` länger; mit den kurzen Abschnitten der Gebiete neu messen (V9).
- Gemessen wurde auf den alten Schauplätzen. Die eigenen Abschnitte von V3 bis V7 müssen je Auftrag einmal gespielt werden.
- Auf der alten Straße (`w_strasse`, `w_heimweg`) gibt es weder Fußspuren noch Sperren, dort fehlt der Raumplan. Sie entfällt mit den Abschnitten der Wälder.
- Der „enge Rundweg“ der Dunklen Stunde ist Sache des Grundrisses, also der Gebiete.
- Der Dieb läuft im Zielraum im Kreis statt voraus, damit niemand zum Ziel zurücklaufen muss (Regel 2).
- Die Meldung an die Lead-Session per `send_message` wurde abgelehnt („untrusted device“); dieser Bericht ersetzt sie.
