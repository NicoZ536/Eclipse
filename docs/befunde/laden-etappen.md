# Laden und Größe mit den Etappen

Stand: `j-inhalte` (`f0dc73c3`) mit allen acht Etappen auf Fassung 41 eingemischt. Verglichen wird mit Fassung 41 (`cd6f50c7`).

**Gemessen** mit `node e2e/leitung.mjs`: Chromium, eine gemeinsame Leitung von 10 Mbit/s mit 60 ms Verzögerung, Seite gepackt wie vom Spielserver. Das Bild rechnet dieser Rechner ohne Grafikkarte, Zeichnen ist abgeschaltet. Absolute Zeiten sind darum keine Handyzeiten, Unterschiede und Mengen gelten. Einzelläufe streuen um rund 0,5 s. Die Mengen sind mit der Unterstadt neu gemessen; die Zeiten umfassen auch Läufe von davor. Nur davor gemessen: Fassung 41, 3 Mbit/s, Störung und Update. Safari und echte Geräte sind nicht geprüft.

## 1. Ergebnis
| | Fassung 41 | jetzt, Etappen aus | jetzt, alle an |
|---|---|---|---|
| Programm vor dem Titel | 1,52 MB | 1,43 MB | 1,44 MB |
| Titel bereit | 4,9–5,4 s | 2,8–3,1 s | 3,1–3,7 s |
| … bei 3 Mbit/s | 8,2 s | 6,1 s | – |
| Zuflucht betreten | 3,3–4,2 s | 3,5–3,8 s | 4,2–5,2 s ¹ |
| Gebiet betreten (Grundspiel) | 1,1–3,3 s | 1,3–3,4 s | 2,6–4,7 s ¹ |
| Gebiet einer Etappe | – | – | 1,7–3,3 s |
| Rückfragen „noch aktuell?“ beim Reisen durch fünf Gebiete | 207 | 0 | 0 |
| Nach einem Update neu zu laden, bis man im Wald steht | alles, was sich im Namen ändert, dazu rund 850 Rückfragen | 1,8 MB, keine Rückfragen | – |

¹ Mit einem Spielstand am Ende aller Etappen: Alle Geretteten stehen im Hof, und am Feuer bauen sich elf Gebiete vor.

Ohne Eingriff wäre das Programm vor dem Titel mit den Etappen (noch ohne Unterstadt) auf 2,34 MB gewachsen, auch ausgeschaltet.

## 2. Was wann geladen wird
| Wann | Was | Größe (übertragen) |
|---|---|---|
| Vor dem Titel | Regeln, Oberfläche, Helden, Bewohner 1.143 kB · Figurenbau 156 · Three.js 131 · Gestaltung 64 · Schriften 103 | 1,60 MB |
| Titel steht, der Reihe nach | Prüfsummen 15 kB · Umgebung und Effekte 358 · Requisiten 114 · Gegner 42 · Bosse 76 · Helfer für Karten 379 und Requisiten 661 | 1,6 MB |
| Zuflucht | Musik 1,94 MB · Klangteppich 0,77 · Klänge rund 3,7 · Laute 1,7 bis 2,2, nach Dringlichkeit, zuletzt nur in den Vorrat | 8,2 MB |
| Gebiet betreten | Musik 3,6 bis 4,0 MB (läuft an, sobald der Anfang da ist) · Klangteppich 0,77 · Klänge 0,05 bis 0,4 | rund 4,9 MB |
| Film | Kulissen 37 kB | erst, wenn einer ansteht |

Figuren je Etappe, übertragen: Frostkrone 46 kB · Türen rund 60 · Jagdbrett 78 · Leuchtturm 43 · Kette 8 · Nebelmeer 56 · Unterstadt 15 · Morgenland 36 · Gerettete 29. Dazu je Gebiet ein Klangteppich mit 0,77 MB. Die Musik der Etappen ist noch geliehen und liegt meist schon im Zwischenspeicher; **eigene Musik bringt später je Gebiet rund 4 MB dazu.**

`node e2e/leitung.mjs --dateien` nennt jede Datei ab 20 kB mit Anfang und Ende.

## 3. Was geändert ist
- **Figuren in Paketen** (`src/render/figures/packs.ts`): Titel und Zuflucht haben ihre Figuren dabei. Gegner und Bosse des Grundspiels kommen, sobald der Titel steht, die einer Etappe erst, wenn ihr Gebiet erreichbar ist. Am Feuer kommen sie voraus, sonst wartet das Ladebild darauf. Steht nach dem Boss ein Gang der Unterstadt offen, kommen die Figuren der Gebiete dahinter schon in diesem Moment.
- **Welt nach dem Titel** (`src/render/world.ts`): Umgebung, Requisiten und Effekte.
- **Bodentexturen:** Sie entstehen vor der ersten Karte statt beim Start, die Böden der Etappen nur, wenn eine Karte sie enthält. Das war beim Start der größte Brocken: hier 1,7 s, mit den Etappen 2,9 s, auch ausgeschaltet (Übersetzen in Software; eine echte Grafikkarte braucht dafür viel weniger).
- **Helfer für Requisiten:** Er schleppte alle Figuren mit. Ohne sie 650 statt 1.299 kB.
- **Klänge am Feuer:** nur noch für erreichbare Gebiete. Wer nur den Wald kennt, spart rund 0,85 MB.
- **Ausgeschaltete Etappen** stehen beim Bauen fest (`tools/bau.ts`), Unerreichbares fällt weg. Ihre Regeln, Gegenstände und Effekte bleiben im Programm.
- **Prüfsumme an jeder Klangdatei** (`src/audio/address.ts`, `server/static.ts`): Der Browser behält sie für immer und fragt nicht mehr nach. Auf einem fremden Dateiserver bleibt es beim Nachfragen.
- **Schichten im Programm:** Three.js, Figurenbau und Figurenpakete hängen nicht an Regeln und Texten.

Klang und Bild sind unverändert: keine Datei neu gepackt; Wald und Zitadelle vorher und nachher bildpunktgleich, die Zuflucht bis auf die 375 Punkte, die dort immer flackern.

## 4. Wenn etwas schiefgeht
- **Abgerissene Leitung:** Mit `--stoerung 2` reißt jeder nachgeladene Teil zweimal ab. Titel, Zuflucht und Frostkrone kommen trotzdem, 3 bis 4 s später.
- **Paket kommt nicht:** Nach 45 s geht das Ladebild auf. Gegner erscheinen, sobald ihr Paket da ist; nach drei Fehlschlägen vertritt sie die Figur des Verlorenen, damit niemand unsichtbar angreift.
- **Welt kommt nicht:** Nach 90 s meldet das Spiel die schlechte Verbindung und bleibt, wo es war.
- **Dabei gefunden und behoben:** Mit der neuen Aufteilung hielt sich die Seite für veraltet und lud sich einmal neu. Mit Geretteten im Hof stand das Spiel beim Betreten der Zuflucht drei Minuten still.

## 5. Update geprüft
`--update <Ordner>` liefert nach dem ersten Spiel eine zweite Fassung aus, in der sich ein Text und ein Klang unterscheiden. Neu geladen wurden Hauptprogramm, Welt und Requisiten (zusammen 1,6 MB) und noch nicht geladene Klänge. Helfer, Three.js, Figurenbau, Figuren und alle übrigen Klänge kamen aus dem Zwischenspeicher. Der geänderte Klang war an diesen Orten nicht an der Reihe; dass seine neue Adresse neu geladen wird, sichert ein Test am Dienst.

## 6. Grenzen als Test (`tests/laden.test.ts`)
| Grenze | heute | höchstens |
|---|---|---|
| Programm vor dem Titel, aus und an | 1,43 / 1,44 MB | 1,50 MB, also weniger als Fassung 41 |
| Mehrlast eingeschalteter Etappen vor dem Titel | rund 12 kB | 40 kB |
| Gestaltung | 64 kB | 75 kB |
| Helfer Karten / Requisiten | 387 / 669 kB | 400 / 700 kB |
| Umgebung und Effekte | 358 kB | 380 kB |
| Figurenpaket | bis 78 kB | 85 kB |
| Klänge gesamt, größte Datei | 61 MB | 66 MB, 7 MB |

Dazu: Der Start enthält weder Gegner noch Effekte oder Kulissen; im Grundspiel holt niemand eine Etappe; nach einem Update an Texten bleiben die unteren Schichten gültig. Der Test baut das Spiel dreimal auf einem Kern und braucht rund 25 s.

**Knapp:** Der Helfer für Karten hat noch 13 kB Luft, Umgebung und Effekte 22, das Programm vor dem Titel 57. Wächst das Spiel weiter, meldet sich der Test bald. Das ist so gewollt: Dann gehört etwas ausgelagert und nicht die Grenze verschoben. Nachtrag: Mit dem Kapitel der Frostkrone riss der Kartenhelfer die Grenze. Beide Helfer kommen jetzt ohne das Aussehen der Ausrüstung aus und sind 52 und 44 kB kleiner, der Kartenhelfer hat ohne Etappen 352 kB.

Nebenbei: Die Kartenerzeugung lag im Land im Morgen an ihrer Grenze von 150 ms und riss sie in der CI einmal. Sie braucht jetzt hier 55 statt 76 ms; 120 Karten sind vorher und nachher bitgleich.

Nachtrag: Beide Helfer laden seither nur noch einen Kern und je Karte deren Gebiet, die Grenzen sind enger: `karten-nachladen.md`.

## 7. Offen
- Effekte und Regeln der Etappen (rund 0,4 MB) laden weiter für alle. Die Effekte teilen sich Shader mit dem Grundspiel, die Regeln braucht auch der Spielstand. Sie abzutrennen wäre ein größerer Umbau.
- Musik ist mit rund 4 MB je Gebiet der größte Posten. Kleiner ginge nur mit weniger Klangqualität; das ist nicht angetastet.
- Ist die Verbindung beim allerersten Laden der Welt länger weg, könnte sich ein älteres Safari den Fehlschlag merken. Dann hilft nur Neuladen.
