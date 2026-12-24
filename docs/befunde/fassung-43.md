# Fassung 43: Prüfung gegen Fassung 42

Zweig `claude/eclipse-j-inhalte`, Grundlage `origin/main` 59c700e2 (Fassung 42) samt allen acht Etappen. `RELEASED = 0`. Verglichen wurde mit dem echten, frisch gebauten Code der Fassung 42.

## Ergebnis
| Frage | Antwort |
|---|---|
| Spielinhalt gleich wie in 42? | ja, Zeichen für Zeichen (Abschnitt 1) |
| Etwas aus späteren Etappen sichtbar, geladen oder erbeutbar? | nein (Abschnitt 2) |
| Spielstände von 42 nach 43 und zurück? | ohne Verlust (Abschnitt 3) |
| Erstes Laden | bis zum Titel 5 % weniger; **im Hintergrund danach mehr** (Abschnitt 4) |

## 1. Gleicher Inhalt
Beide Fassungen rechneten dasselbe Programm, die Ergebnisse wurden als Text verglichen:

| Was | verglichen | Unterschiede |
|---|---|---|
| Karten der fünf Gebiete (je 6 Startwerte: Räume, Requisiten, Gegenstände, Tore) | 120 | 0 |
| Gebiete: Level, Gegnerlisten, Boss | 5 | 0 |
| Gegner, alle Werte | 25 | 0 |
| Fähigkeiten, alle Werte | 259 | 0 |
| Gewürfelte Funde (4 Klassen, 5 Gebiete) | 100 | 0 |
| Ganze Läufe mit dem Laufbot (Wald, Valtheris, Zitadelle): Ausgang, Zeit, Leben am Ende | 3 | 0 |

Verglichen sind Zahlen und Texte der Tabellen; ob eine Regel im Programm anders rechnet, zeigen nur die Läufe. 79 Gegner und 337 Fähigkeiten gibt es im Code zusätzlich. Kein Gebiet, das man betreten kann, verwendet sie.

Die Erfahrungskurve ist die von 42 und bleibt es auch mit den Etappen: Dort bremst ein eigener Faktor (`LATE_XP`, `QUEST_GRIT` in `src/data/stages.ts`), der erst mit einer freigegebenen Etappe gilt.

## 2. Nichts von später
- **Sichtbar:** `node e2e/etappen.mjs` öffnet am Ende der Kapitel alle Fenster samt Reitern und liest alle Gespräche: 1.680 Zeilen, 184 gesuchte Namen, 0 Treffer.
- **Erbeutbar:** `tests/stages.positions.test.ts` und `tests/stages.off.test.ts` prüfen Funde, Händler, Schmiede, Ziele und Archiv in der Stellung 0. Dazu die Gegnerlisten oben.
- **Geladen:** Beim Weg vom Start über die Zuflucht in Wald und Zitadelle kommen nur die Figuren des Grundspiels (`pack_foes`, `pack_lords`) und unter den Klangdateien ab 20 kB keine einer Etappe.
- **Aber im Programm enthalten:** Regeln, Texte und Effekte der Etappen stecken weiter in den Programmdateien. Wer sie auseinandernimmt, findet Namen und Texte. Die Figuren und Klänge liegen auf dem Server, werden aber nicht abgerufen.

## 3. Spielstände und Zurückrollen
16 Spielstände (vier Klassen, nach 1, 25, 60 und allen Läufen der Kapitel), je einmal in 42 und in 43 erspielt:

| Weg | Ergebnis |
|---|---|
| 42 → 43 | gleich; dazu kommen nur fünf Vorräte mit dem Wert 0 |
| 42 → 43 → 42 | gleich wie nie bewegt |
| 43 → 42 → 43 | gleich wie nie bewegt |

Dienst: Eine Datenbank ging der Reihe nach durch 42, 43, 42, 43, 42, jedes Mal mit dem gebauten Dienst. Jede Fassung startete, las den Stand der vorigen unverändert und speicherte weiter. 43 legt Schema 3 an (zwei leere Tabellen für die Bestenliste); 42 arbeitet damit weiter, `min_reader` bleibt 1.

Nicht geprüft: das Zurückrollen, während gemeinsame Läufe offen sind. Der übliche Weg wartet, bis keine mehr laufen.

**Dabei fand die Probe von I einen Fehler, den dieser Vergleich nicht zeigte:** Die fünf Vorräte mit dem Wert 0 änderten die Kennung des Inhalts. Wer an zwei Geräten spielt, hätte nach dem Update grundlos wählen müssen, welcher Stand gilt. Behoben in d8bd01ae, Test `tests/app.account.update.test.ts`; Einzelheiten in `probe-43.md`.

## 4. Laden
`node e2e/leitung.mjs --orte woods,citadel`, 10 Mbit/s, 60 ms, nacheinander auf diesem Rechner, je ein Lauf:

| | Fassung 42 | Fassung 43 |
|---|---|---|
| Übertragen bis zum Titel | 1,71 MB | **1,62 MB** |
| Titel bereit | 4,1 s | **2,6 s** |
| Hintergrund, während der Titel steht | 0,99 MB | 1,61 MB |
| davon Helfer für Karten und Requisiten | 0,99 MB | 0,98 MB |
| Zuflucht, Wald, Zitadelle bereit | 2,7 / 1,6 / 0,8 s | 2,8 / 1,8 / 0,7 s |
| Rückfragen beim Reisen („noch aktuell?“) | 58 | 0 |
| Alles vom Start bis nach der Zuflucht | 11,61 MB | 12,15 MB (+5 %) |

Zeiten streuen um etwa 0,5 s, die Mengen gelten.

Bis der Titel steht, wird also weniger geladen. Im Hintergrund kommt gut ein halbes Megabyte dazu, weil Regeln und Effekte der Etappen schon im Programm stehen. Die Helfer waren zwischenzeitlich um 0,1 MB gewachsen; sie kommen jetzt ohne das Aussehen der Ausrüstung aus (`workerPlain` in `tools/bau.ts`), und ein Test vergleicht ihre Karten mit denen des Spiels. Wer auch den Rest vor der ersten Etappe sparen will, müsste Gebietsbau, Ereignisse und Effekte je Etappe in eigene Dateien legen. Das greift tief ein und gehört nicht in eine Fassung ohne neuen Inhalt.

## 5. Was Spieler merken (Vorschlag für die Patchnotes)
- Das Spiel ist nach dem Öffnen deutlich schneller bereit.
- Geleitaufträge bleiben nicht mehr hängen, vor allem in Brannocs Werkstätten in Valtheris.
- Ansagen, Funde und Nachrichten überdecken sich nicht mehr, auch nicht zu viert.
- Lange Sitzungen bleiben flüssig: Tasche und Heldenfenster geben ihren Speicher wieder frei, und der erste Fund im Kampf ruckelt nicht mehr.
- Die Musik setzt nach einer Unterbrechung sauber wieder ein.

Nicht nennen: Der neue Klang im Zusammenspiel und in den Kapiteln war schon in 42.

## 6. Geprüft
| Was | Ergebnis |
|---|---|
| Typprüfung und ganze Suite | 7344 Tests grün, 6 übersprungen (Messläufe) |
| Kapitel 1 im Browser, quer 852 × 393, Etappen aus | alle 11 Läufe bis zum Sieg über den Hohlen Hirsch, keine Fehler in der Konsole. Fünf Meldungen über Knöpfe unter einem Fenster sind Fehlalarme: Der Hinweis „Expedition unterbrochen“ liegt mit Absicht über dem Titel |
| Ansagen im Kampf zu viert, fünf Bildgrößen (`e2e/anzeige.mjs`) | nichts überdeckt sich |

## 7. Offen
- Noch nicht eingemischt, weil dort die CI rot ist oder läuft: neue Kapitel für Unterstadt (`i-leistung`) und Nebelmeer (`l-pruefung`), Nachträge zu `h-beute` und `r-kapitel23`. Sie betreffen nur ausgeschaltete Etappen und gehören nicht zu Fassung 43.
- Kapitel 1 lief, bevor die letzten Nachträge von H, I, K und R dazukamen (Kapitel für die Frostkrone, Fehler bei zwei Geräten, ein Speicherleck). Der Vergleich in Abschnitt 1, die Spielstände in Abschnitt 3 und das Laden sind danach gemessen. Als Letztes kam `m-bewohner` dazu (94b877b3): nur Darstellung, Kisten und Fundstücke werden gemeinsam gezeichnet. Suite und Bildvergleich mit 42 in Wald und Heiligtum liefen danach.
- Nichts davon lief auf einem echten iPhone.
- Kapitel 2 bis 5 sind auf diesem Stand nicht noch einmal im Browser gespielt; der Vergleich in Abschnitt 1 und die Tests decken sie ab.
