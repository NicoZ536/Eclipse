# Dauerlauf auf Fassung 42

Frage: Wird das Spiel langsamer oder schwerer, je länger man spielt? Gemessen auf Fassung 42 mit allen acht Etappen (`VITE_ETAPPEN=alle`).

**Ergebnis:** Fünf Dinge blieben liegen oder kamen zur falschen Zeit, alle sind behoben. Danach stehen über 26 Aufträge am Stück Netze, Texturen, Programme, Szenenknoten, Empfänger, Tonknoten und Grafikspeicher. Im Kampf wird nichts mehr übersetzt und kein großer Stapel mehr hochgeladen. Das Bild ist Punkt für Punkt gleich.

**Nicht belegt:** Es gab kein iPhone. Gezählt wurde in Chromium, das sich als neueres iPhone ausgibt; Zeichenaufrufe werden dabei gezählt und nicht ausgeführt. Bildraten stehen deshalb nirgends in diesem Bericht. Wie viel ruhiger es sich auf dem Gerät anfühlt, zeigt erst das Messblatt (`?messen`).

## Behoben

| Nr. | Was | Vorher | Nachher | Test |
| --- | --- | --- | --- | --- |
| 1 | Bewohner früherer Aufträge (Gefangene, Schützlinge, Auftraggeber) blieben bis zum Schließen der Seite auf der Grafikkarte | Netze nach Runde 10, 17, 24: 161, 170, 189; Grafikspeicher 97 auf 104 MB, weiter steigend | 144 bis 150 Netze ab Runde 8, Grafikspeicher 92 bis 94 MB, waagerecht | `render.release` |
| 2 | Figuren, die nur in einem Film vorkommen, gab niemand frei | je Abspielen von „kette“ 4 Netze und 2,4 MB, bei `k_citadel` 1 bis 1,5 Netze | 0 | `film.scenes` |
| 3 | Bodenstücke der Beute: Der ganze Stapel ging mit dem ersten Fund auf die Grafikkarte, also mitten im Kampf | 7 Felder, 4,3 MB in einem Bild, in jedem Gebiet einmal | gleich nach dem Betreten ein Feld je Bild, im Kampf 0 | `render.leaks` |
| 4 | Vorrat gerechneter Figuren ohne Grenze | 111 Gegner und 59 Bewohner, im äußersten Fall 285 MB Arbeitsspeicher, mit jeder Etappe mehr | höchstens 72 Figuren fremder Karten, die am längsten nicht gebrauchten weichen | `render.release` |
| 5 | Heldenmodelle, die aus dem Vorrat fielen, blieben auf der Grafikkarte | bei jeder neuen Kombination getragener Teile eines; im Spiel klein (rund 0,5 MB je zehn Umzüge) | gehen mit dem letzten Träger | `render.leaks` |

Dazu bricht ein beendeter Film seinen halb gebauten Schauplatz jetzt ab und räumt ihn weg. Das hatte ich zuerst für die Ursache von Nr. 2 gehalten. Die Nachmessung zeigte aber unveränderten Zuwachs; die eigentliche Ursache fand erst die Herkunft der einzelnen Netze.

Jeder Test war auf dem Stand davor rot.

## Lange laufen: 26 Aufträge am Stück

Je Runde: Auftrag mit dem Laufbot, Ergebnis, Zuflucht, alle 16 Fenster, Gerät drehen, ein Film im Wechsel, jede vierte Runde zum Titel und zurück. Danach dreimal Müllabfuhr und zählen.

| Runde | 1 | 8 | 12 | 18 | 22 | 26 |
| --- | --- | --- | --- | --- | --- | --- |
| Netze | 140 | 144 | 144 | 150 | 150 | 150 |
| Texturen | 43 | 43 | 43 | 43 | 43 | 43 |
| Programme | 80 | 84 | 87 | 87 | 87 | 87 |
| Szenenknoten | 199 | 199 | 199 | 199 | 199 | 199 |
| Ereignisempfänger | 277 | 276 | 277 | 279 | 275 | 276 |
| Tonknoten | 106 | 102 | 106 | 114 | 104 | 110 |
| DOM-Knoten | 3447 | 3512 | 3514 | 3552 | 3550 | 3549 |
| JS-Speicher (MB) | 67,6 | 73,8 | 74,2 | 74,4 | 76,6 | 75,5 |
| Rechenfelder (MB) | 268 | 306 | 301 | 306 | 320 | 321 |
| Grafikspeicher (MB) | 88,8 | 92,3 | 92,3 | 94,0 | 94,0 | 94,0 |

- **Ausschläge** in Runde 6, 13 und 20 (bis 197 Netze): Requisiten des Films „laterne“. Sie gehen mit dem nächsten Kartenwechsel, danach steht wieder der alte Wert.
- **DOM-Knoten:** Neu sind nur Vorlagen im Zeichenvorrat (je Symbol eine) und vom Browser entpackte SVG-Bilder. Beides endet mit der Zahl der Symbole. Die Elemente im Dokument stehen bei 975.
- **Rechenfelder** steigen noch leicht, im Gleichschritt mit den gerechneten Figuren (62 in Runde 12, 73 in Runde 26). Ab hier greift die Grenze aus Nr. 4; dass sie über viele Stunden hält, belegt der Test, nicht dieser Lauf. Dekodierte Klänge haben schon ihren eigenen Deckel.

## Zu zweit: 12 Runden Kommen und Gehen

Einladen, dazukommen, gemeinsam losziehen, gehen, Verbindungsabriss, Seite neu laden. Netze (89), Texturen (29), Programme (58), Szenenknoten (180), Empfänger (246 bis 249) und Rechenfelder (145 MB) stehen ab Runde 6. Die Elemente im Dokument springen einmal von 868 auf 878 und bleiben dort.

Der JS-Speicher wächst um rund 200 KB je Runde. Der Vergleich zweier Speicherabbilder nennt den Halter: die Netzwerkaufzeichnung der Messschnittstelle (1159 mitgeschriebene Antworten) und Verwaltungsdaten der JavaScript-Maschine. Objekte des Spiels wachsen nicht; ohne Messschnittstelle gibt es diese Aufzeichnung nicht.

## Erstmals im Kampf

Je Gebiet alle Gegner, der Boss mit allen Phasen und alle Fähigkeiten der Helden, in Wald, Valtheris, Heiligtum, Aschelande und Zitadelle zusammen 381 Angriffe:

- **Übersetzte Shader: 0.** Die Gegenprobe (ein absichtlich neues Programm) wird bemerkt.
- **Große Hochladungen (über 48 KB): 1**, ein einzelnes Netz mit 143 KB in den Aschelanden. Die Netze der Gegner gehen wie geplant in den ersten anderthalb Sekunden einzeln hinüber.

Die erste Fassung von Nr. 3 löste selbst zwei Übersetzungen aus, weil Three.js für halb befüllte Netze ein anderes Programm wählt. Der Messstand hat es gezeigt; jetzt bleibt der Stoff unsichtbar, bis alles da ist. Auch das prüft der Test.

## Müll je Bild

Wald, 20 Gegner, nach 60 Sekunden Einlaufen, ohne den Laufbot: 60,5 bis 61,8 KB je Bild vorher, 56,0 KB nachher. Die Anzeige sank von 17 auf 12 KB. Behoben sind Platzsuche der Schilder, Nachschlagetabelle der Anzeige, Kennzahl der Minikarte, Wegpunkte und die Raumprüfung der Simulation. Die Simulation rechnet danach bitgleich (Prüfsummen in sieben Gebieten über je 100 Sekunden).

Das ist ein kleiner Gewinn, kein Durchbruch. Der Rest verteilt sich auf viele Stellen unter 2 KB; die größte (3,6 KB) liegt in Three.js. Weitere 116 KB je Bild sind Zahlenkästchen, die nur Chrome anlegt. Zwei Tests zählen für Platzsuche und Wegpunkte die Listenaufrufe, denn Speicherstände schwanken dafür zu sehr.

## Prüfungen

- Bildvergleich mit und ohne die Korrekturen: 28 Bilder aus Zuflucht und fünf Gebieten (Ruhe, Lauf, Kampf, Boss, Sichtfenster), größter Unterschied 0. Einziger möglicher Unterschied: Ein Fund in den ersten Augenblicken nach dem Betreten zeigt acht Bilder länger das allgemeine Modell seiner Art.
- Volle Testsuite vor Nr. 4 grün (7256 bestanden, 6 übersprungen), danach die betroffenen Dateien und der Lauf im CI.

## Nachmessen

`node e2e/umlauf.mjs --laeufe 26 --sek 15`, `--teile film,fenster`, `--shader`, `--abbild`; `node e2e/umlauf-zuzweit.mjs --mal 12 --fertig` (braucht eine gebaute Seite); `node e2e/muell.mjs --warm 60`.

## Offen

- Messung auf dem iPhone 15 Pro über mindestens eine Stunde, mit `?messen`.
- Wer nach langem Spielen in ein Gebiet zurückkehrt, dessen Figuren gewichen sind, wartet beim Laden so lange wie beim ersten Besuch. Mit 72 Figuren trifft das erst jemanden, der alle Gebiete und mehrere Etappen in einer Sitzung besucht.
