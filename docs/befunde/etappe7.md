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
| Testsuite, Schalter aus | 5548 bestanden, 5 von sich aus übersprungen (Stand mit Fassung 40) |
| Testsuite, Schalter an | 5572 bestanden, 5 von sich aus übersprungen (Stand mit Fassung 40) |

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

## Nachtrag: Zusammenspiel auf Fassung 40
`main` (Fassung 40) ist eingemischt. Bilder: `etappe7-zusammen.jpg`. Prüfskript: `node e2e/unterstadt.koop.mjs [--vier] [--shots ordner]`, braucht den eingeschalteten Schalter.

**Umgebaut:** Die Gänge hingen am alten Raum. Jetzt rechnet die Mission den ersten Lauf ab, und `MissionList.travel` stellt dieselben Leute ins zweite Gebiet. Wer gerade getrennt ist, reist mit. Geht es nicht weiter (volles Gepäck, Erneuerung, Fehler), schickt der Server `stay`, und alle sehen ihre Auswertung. Kommt jemand mitten hinein, ziehen Glocken, Filzsohlen und das zweite Gebiet mit um; der Server prüft beides.

**Mit echten Browsern am echten Dienst gespielt**
| Was | zu zweit | zu viert |
|---|---|---|
| Dazukommen mitten im Lauf, mit offenem Riegel und Auftrag vom Jagdbrett | ja | nicht geprüft |
| Nur wer laut ist, wird gehört; Glocke eines Mitspielers | ja | Kampf zu viert, ohne Einzelprüfung |
| Osric mit allen Phasen | ja, 3 Glocken | Phase 2 und 3, 4 Glocken |
| Verbindung reißt im Bosskampf ab und kommt zurück | ja | nicht geprüft |
| Einer hat die Etappe hinter sich, der andere steht am Anfang | ja | nicht geprüft |
| Durch den Gang und beide Läufe verbucht | ja | ja |

Der Auftrag nannte auch „Dunkelheit und Licht“. Diese Regel gibt es in der Unterstadt nicht, hier gilt die Stille; geprüft wurde deshalb sie. Die Helden waren in diesen Läufen unverwundbar, und das Skript hat Wege und Bosskämpfe abgekürzt.

**Gefunden und behoben, je mit Test**
- Wer kurz unverwundbar war, sah nicht, wie laut er ist, obwohl die Gegner ihn hörten.
- Wer als Gast Osric besiegt hatte, ohne die Sonne befreit zu haben, hörte im Hof schon vom Sonnenaufgang.
- Eine Absage des Servers konnte eintreffen, bevor die Abrechnung übernommen war, und ging verloren.
- Wer eine Mission verließ und zurückkam, hätte dieselben Glocken doppelt gezählt.
- Wählt einer den Gang, erfahren es die anderen jetzt.
- Texte: das Ratsbuch, das letzte Brot, der verschüttete Gang, Gretas vierte Seite und die Frage am Gang waren unklar oder widersprachen der Geschichte. `GESCHICHTE.md` nennt die Unterstadt jetzt.

## Vorschlag für die Patchnotes
1. Neues Gebiet für alle, die die Geschichte beendet haben: die Unterstadt von Valtheris.
2. Die Gegner dort sind blind, hören aber jeden Schritt. Schleicht oder lockt sie mit Glocken weg.
3. Zwei neue Bosse, sechs neue Gegner und acht neue Ereignisse.
4. 17 neue Funde, darunter drei Einzelstücke für alle, die gern leise oder sehr laut sind.
5. Wer das Gebiet geschafft hat, kann nach einem Boss gleich ins nächste Gebiet weiterziehen.
