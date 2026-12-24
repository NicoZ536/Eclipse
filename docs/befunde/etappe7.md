# Abschlussbericht Etappe 7: Die Unterstadt von Valtheris

Die Etappe ist gebaut und abgenommen. Der Schalter `ON.undercity` in `src/data/stages.ts` ist **aus**; das Spiel verhält sich bis dahin wie vorher.
Arbeitsblatt mit Geschichte, Zahlen und Regeln: `docs/UNTERSTADT.md`. Bilder: `etappe7-hoch.jpg`, `etappe7-quer.jpg`.

## Abweichungen vom Auftrag
- **Zweig:** Die Arbeit liegt auf `claude/eclipse-m-bewohner`, nicht auf `claude/eclipse-m-unterstadt`. Diese Sitzung darf nur auf den ersten Zweig pushen. `eclipse-j-inhalte` und `kind-ptolemy-tos089` sind eingemischt.
- **29 Raumbausteine** statt der 64 aus dem Plan.
- **Kein neuer Bewohner** in der Zuflucht. Ysolde schickt die Helden los, Reesa weist den Weg, nach Osric hat jeder der sechs Bewohner ein neues Gespräch.
- **Schlüssel ohne E6:** Die letzte Insel gibt es noch nicht. Das Gebiet öffnet deshalb nach dem Herz der Eclipse, und der Schlüssel steckt in einem alten Buch bei Ysolde. Sobald E6 fertig ist, müssen das Tor in `stages.ts` und der erste Satz von `talk_ysolde_underway` angepasst werden; beide Stellen sind beschriftet.
- **Klänge** sind Stellvertreter. Die Liste der fehlenden Aufnahmen steht in `docs/INHALTE.md`, Abschnitt 6.

## Was es gibt
- **Regel Stille:** Alle Gegner sind blind und hören jeden Schritt. Moos und Erde sind leise, Stein und Wasser laut. Glocken locken Gegner weg. Ein Ring am Boden zeigt, wie weit man zu hören ist.
- **Sechs Gegner**, der Zwischenboss **Wenzel, der Ausrufer** (zwei Phasen) und der Boss **Osric, der Ratsherr** (drei Phasen).
- **Acht Ereignisse**, acht Seiten aus Gretas Backbuch, acht Ziele, der Rohstoff Glockenmessing.
- **17 Funde**, darunter drei Einzelstücke, die von der Regel leben.
- **Gänge:** Wer Osric einmal besiegt hat, kann nach einem Gebietsboss durch einen Gang in ein verbundenes Gebiet weiterziehen. Segen, Tränke, Leben und Funde bleiben.

## Geprüft
| Was | Ergebnis |
|---|---|
| Kartenbau | 60 Startwerte, alles erreichbar |
| Osric in der Simulation, 1 bis 4 Spieler | alle Kämpfe gewonnen, 194 bis 270 s |
| Wenzel in der Simulation | 78 bis 116 s |
| Zufallsläufe nur in der Unterstadt | 96 Läufe, alle Grundregeln halten |
| Ganzes Gebiet im Browser, hochkant 393 × 852 | Reisekarte bis Sieg und Heimkehr, keine Fehler |
| Ganzes Gebiet im Browser, quer 852 × 393 | Reisekarte bis Sieg und Heimkehr, keine Fehler |
| Jeder Bossangriff und der Gang einzeln, beide Formate | Bilder angesehen, keine Fehler |
| Alter Spielstand | lädt unverändert (`tests/meta.undercity.save.test.ts`) |
| Testsuite, Schalter aus | 5228 bestanden, 5 von sich aus übersprungen |
| Testsuite, Schalter an | 5251 bestanden, 5 von sich aus übersprungen |

In den Browserläufen hält das Prüfskript die Figur (Level 28) unverwundbar und beendet zähe Kämpfe selbst. Sie belegen, dass alles bis zum Ende läuft. Die Schwierigkeit belegen nur die Simulationen.

## Kosten (mittlere Qualität, vier Helden, je acht Ansichten bei zwei Startwerten)
| Gebiet | Zeichenaufrufe | Dreiecke |
|---|---|---|
| Valtheris | 32 bis 45 | 53 000 bis 103 000 |
| Unterstadt | 33 bis 44 | 45 000 bis 102 000 |

Höchstwert in allen Browserläufen: 71 Aufrufe und 149 000 Dreiecke. Erlaubt sind 150 und 250 000.

## Beim Prüfen gefunden und behoben
- Auf der Reisekarte verdeckte die Unterstadt hochkant die Letzte Glut und quer den Namen von Valtheris. Beide Blätter sind jetzt länger; der Überdeckungstest kennt das neue Gebiet.
- Reesa nannte das neue Gebiet nicht, obwohl sie jedes andere ankündigt.
- Die Grubenrüstung hatte dieselben Werte wie eine vorhandene, die Leisetreter sahen aus wie die Filzsohlen, und den drei Einzelstücken fehlte ihr eigenes Bild im Gepäck.
- Mehrere Tests zählten Gebiete und Stücke fest. Sie richten sich jetzt nach dem Schalter, damit das Freischalten nichts bricht.
- `figures.clothbody` war wacklig (`npc_guest_boathouse`): Die Messung hielt den Zufall nur beim Aufbau fest. Jetzt gilt das für die ganze Messung.

## Offen
- Eigene Klänge und Musik.
- Bedienung und Bildrate auf einem echten Telefon.
- Ein Spiel zu viert im Browser. Geprüft ist es nur in der Simulation.
