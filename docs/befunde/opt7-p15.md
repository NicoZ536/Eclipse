# Optimierung, Runde 7, P15: Ruckler durch Rechenarbeit auf dem Hauptfaden
@OFFEN@

Zweig `claude/leistung-p15`, Ausgangsstand für alle Vergleiche: `74bc3ce2`. Gemessen in WebKitGTK und Chromium auf einem Prüfrechner (vier Kerne, keine Grafikkarte, Zeichenaufrufe stumm). **Auf einem iPhone ist nichts gemessen.**

## 1. Kurzfassung
1. **Der größte Ruckler stand nicht auf der Liste:** Starb der Erste einer Gegnerart, hielt das Bild mitten im Kampf 28 bis 48 ms an. Jetzt ist die Rechnung vorab erledigt. Gefecht zu viert: längstes Bild 42–49 → 12–17 ms, p99 10,2–11,1 → 8,3–9,2 ms.
2. **Zuflucht:** Das Formen der Ausrüstung (`withoutBody`) hält das Bild nicht mehr 6 bis 10 ms am Stück an, sondern läuft in Schritten von meist unter 3 ms. **Das p99 sinkt aber nur wenig**, von 14,6 auf 12,8 ms, und die Spannen überschneiden sich. Der Rest ist auf viele Stellen verteilt.
3. **Erstes sichtbares Bild nach dem Laden:** längstes Bild 39 → 19 ms. Die Arbeit ist größtenteils nicht weg, sie liegt jetzt hinter dem Ladebild. Dafür geht es rund 0,2 s später auf.
4. **Fensterwahl im dichten Wald:** 0,80 → 0,32 ms je Bild (Ziel: höchstens 0,35), bei gleicher Auswahl.
5. **Bild:** in allen verglichenen Szenen bildpunktgleich, 12 in Chromium und 9 in WebKit. Keine neuen Zeichenzustände, Vorrat höchstens 95 von 96.
6. **Titel:** rund 4 kB leichter statt schwerer.

## 2. Ursachen
**`withoutBody`.** Teuer ist nicht das Formen, sondern der erste Aufruf eines Bauplans: Der Browser übersetzt dabei den Programmtext. P8 ließ die Baupläne deshalb vorher zur Probe laufen. Trotzdem waren es bei drei Bossfiguren weiter 6 bis 10 ms. Ob die Probe nicht bis zu ihnen kam oder WebKit das Übersetzte inzwischen verworfen hatte, habe ich nicht getrennt. Die Lösung hilft in beiden Fällen.

**Bild 0.** Von den 14 ms der Anzeige gehen 5,5 bis 7 an den Ortsnamen: Um seinen Platz zu finden, misst er die Anzeige aus, und dabei wird ihr ganzer Stil fällig. Dazu rechnen Welt, Figuren, Umgebung und Effekte zum ersten Mal wirklich. Auch die zwei Bilder danach dauerten noch 15 bis 21 ms.

**Fensterwahl.** Im dichten Wald prüfte sie je Bild rund 114 Häufchen zu zwölf Dreiecken bis zur letzten Ecke, samt Wind. Nur zwölf davon trafen.

**Erster Toter einer Art.** Damit ein Gefallener auf dem Boden aufliegt, sucht `skinOf` seine äußersten Hautpunkte. Dafür sortierte es das ganze Netz 26-mal je Knochen, mit einem Zwischenobjekt je Punkt: in Node in der Mitte 33 ms je Figur, höchstens 77.

**Erstes Sichtfenster.** Geht es auf, entstanden die Häufchen aller Bäume davor in diesem einen Bild, in WebKit bis 30 ms.

## 3. Änderungen
| | Änderung | Wo |
|---|---|---|
| 1 | **Baupläne laufen in Abschnitten** (`inBits`): Nach 1 ms Neuem bricht der Aufruf ab und beginnt im nächsten Schritt von vorn. Bekanntes läuft schnell, das Ende liefert das Modell. Kein Bauplan wurde geändert | `figures/core/tables.ts`, Haltepunkte in `sculpt.ts` und `rig.ts` |
| 2 | Dreiecksfolge und Auspacken der Modelldateien in kleineren Schritten; der Vorbau beginnt keinen Schritt mehr, der nicht in sein Zeitmaß passt | `order.ts`, `imported/format.ts`, `stage.ts` |
| 3 | **Ladebild deckt die ersten Bilder:** Die Welt läuft schon, es geht auf, sobald zwei Bilder nacheinander schnell waren, spätestens 110 ms nach dem ersten | `ui/loading.ts` |
| 4 | **Fensterwahl:** erst der Quader des Häufchens an seinem Ort im Wind, dann der je zweier Dreiecke, dann die Dreiecke | `environment/sightReach.ts` |
| 5 | Häufchen durch Abzählen statt Sortieren (dreimal so schnell) und voraus, dazu eine Generalprobe der Sichtfenster hinter dem Ladebild | `sightCut.ts`, `sight.ts` |
| 6 | **Haut der Gefallenen** ohne Zwischenobjekte und vorab in Schritten, zusammen mit dem übrigen Vermessen neuer Figuren | `figures/anim/lie.ts`, `figure.ts` |
| 7 | Weniger Müll: Ablegen Gefallener, Netzbau der Figuren, Ausschnitt der Kontur | `lie.ts`, `imported/build.ts`, `sightCut.ts` |
| 8 | Die Sichtfenster laden mit der Welt statt mit dem Titel | `Renderer.ts`, `worldParts.ts` |

`src/sim`, `src/contracts` und alle Grenzen in Tests sind unverändert.

## 4. Vorher und nachher
Mitte (kleinster bis größter Lauf), ms. Der Prüfrechner war je nach Tageszeit verschieden schnell, vergleichbar sind nur Werte derselben Zeile.

**Die ersten zehn Sekunden** (`hauptfaden.mjs --anfang 10 --echt --titel 6`, WebKit). „Längstes Bild“ zählt ab dem Aufgehen des Ladebilds.

| Zuflucht, 12 und 11 Läufe | vorher | nachher |
|---|---|---|
| längstes Bild | 38,7 (34,8–43,6) | 19,0 (15,4–23,2) |
| p99 | 14,6 (12,3–15,9) | 12,8 (11,1–14,3) |
| p95 | 9,4 (8,3–10,4) | 9,4 (7,8–10,4) |
| Mittel | 5,0 (4,3–5,5) | 5,2 (4,4–5,7) |
| Bilder über 8 ms | 53 (35–86) | 50 (28–83) |
| Bilder über 16 ms | 4 (2–6) | 2 (0–4) |
| Ladebild geht auf nach | 4333 (4117–4750) | 4529 (4352–4995) |

Hinter dem Ladebild laufen dabei zwei bis drei Bilder, das längste mit 34 bis 40 ms.

**Wald, dieselbe Messung, nur 3 und 4 Läufe** (der Messstand brach ab; Stand vor der letzten Änderung am Vorbau): längstes Bild 38,8 (31,0–44,8) → 23,1 (16,2–32,8), **p99 nicht besser** 9,6 (9,6–10,0) → 10,1 (7,7–11,0), Aufgehen nach 3642 → 3912 ms.

**Gefecht zu viert**, 24 Gegner und Boss (`gefecht.mjs --finger`, Chromium, drei Paare von Läufen, gleicher Kampf):

| | vorher | nachher |
|---|---|---|
| längstes Bild | 41,7 / 44,9 / 45,6 | 12,1 / 14,0 / 16,7 |
| p99 | 10,2 / 10,3 / 11,1 | 8,3 / 9,2 / 9,2 |
| Mitte | 4,7 / 4,8 / 5,0 | 4,4 / 4,4 / 4,7 |
| Bilder über 8 ms, von 900 | 28 / 29 / 39 | 11 / 18 / 25 |

Der Endstand lief danach noch einmal: 48,8 → 12,9 ms.

**Von Raum zu Raum durch den Wald** (`raeume.mjs`, WebKit, je drei Läufe, gleicher Lauf):

| | vorher | nachher |
|---|---|---|
| längstes Bild | 52 / 54 / 116 | 17 / 18 / 19 |
| Bild, in dem der erste Gegner einer Art fällt | 46 / 47 / 48 | 15 / 16 / 17 |
| p99 | 9,9 / 11,2 / 11,2 | 8,9 / 9,4 / 10,0 |

Zwei weitere Läufe mit dem Endstand: längstes Bild 21 und 23 ms. Es ist jeweils das allererste der Messung, in dem ein Sichtfenster aufgeht.

**Fensterwahl** (`sichtwahl.mjs`, ms je Bild, je drei Läufe):

| | vorher | nachher |
|---|---|---|
| dichter Wald, Chromium, Mittel | 0,79–0,84 | 0,31–0,32 |
| dichter Wald, WebKit, Mittel | 0,67–0,68 | 0,24–0,27 |
| dichter Wald, Chromium, höchster Wert | 17–18 | 5–7 |
| Gefecht, WebKit, Mittel | 0,65–0,68 | 0,38–0,39 |
| Gefecht, WebKit, höchster Wert | 13–15 | 2–3 |

Der Endstand lag in zwei Einzelläufen in Chromium bei 0,32 und 0,35. Die Strecke ist nachgebaut, denn P14 hat seine nicht hinterlegt; der alte Stand liegt auf ihr bei 0,80 statt der dort genannten 0,73.

**Müll im Kampf** (`muell.mjs`, Chromium, je drei Läufe): 54 (50–78) → 49 (40–52) KB je Bild. Es geht vor allem um einzelne große Brocken, nicht um einen stetigen Strom.

**Dauerbetrieb** (`hauptfaden.mjs` in Gefecht, Lauf, Zuflucht und Wald, WebKit, je zwei Läufe auf einem Zwischenstand): kein Unterschied außerhalb der Streuung.

**Laden bis die Welt läuft** (`takt.mjs`, Zuflucht, vier Paare): 2523 (2507–2605) → 2548 (2498–2673) ms, längste Blockade unverändert rund 100 ms.

**Speicher** (`speicher.mjs`, ein Lauf, drei Gebiete): höchste Spitze 1013 → 1012 MB, höchste Rohfelder 184 → 188 MB.

## 5. Gleiches Bild
| Kern | Umfang | Ergebnis |
|---|---|---|
| Chromium, iPhone quer, Mittel | Zuflucht, Wald, Nacht, Lauf, Gefecht, Bosse in Wald, Heiligtum und Zitadelle, Nebelmeer, Himmelskette, Lichtsande, Film | 12 von 12 bildpunktgleich |
| WebKit, 852 × 355 | Zuflucht, Wald, Lauf, Gefecht, drei Bosse, Nebelmeer, Film | 9 von 9 bildpunktgleich |

Neun der Chromium-Szenen sind am Endstand wiederholt, WebKit lief vor der letzten Änderung am Zeitmaß des Vorbaus.

**Ein eigener Fehler fiel dabei auf:** Im Film fehlten die Konturen vor dem Himmel. Ohne die Sichtfenster im Titel standen ihre Werte auf der Vorgabe von Three.js, und die bedeutet „offen“. Behoben, `tests/render.sight.test.ts` hält es fest.

**Außerdem verglichen, alt gegen neu:**
- alle 195 Figuren samt fernem, vollem und Schattennetz, neu in kleinstmöglichen Abschnitten gebaut: bytegleich
- alle 685 Modelldateien nach dem Auspacken: bytegleich
- 1681 Haltungen Gefallener: gleich
- 60 000 Fragen „Reicht dieses Ding in ein Fenster?“ an 66 Modelle: dieselben Antworten
- Fingerabdruck der Welt in Gefecht, Lauf und Raumwechsel: gleich

**Nicht geprüft:** Hochformat, Stufe Hoch und der Titel selbst im Bildvergleich.

## 6. Zeichenzustände und Titel
- `zustaende.mjs`, neu nach dem Ladebild: Wald 0, Nebelmeer nach Kontextverlust 0, Anfangsfilm und erste Mission 0. Vorrat höchstens 95 von 96.
- Titel: 1495,6 kB bei der letzten Einzelmessung, zuvor 1499,3. Die Grenze von 1500 gilt unverändert.

## 7. Verworfen
| Idee | Grund |
|---|---|
| Figuren im Helfer bauen | Ein Modell besteht auch aus Bewegungsfunktionen, die nicht zu verschicken sind. Der Bauplan müsste auf dem Hauptfaden trotzdem laufen, und genau sein erster Aufruf ist das Teure |
| Fertige Ergebnisse behalten | Hilft erst beim zweiten Mal, der Ruckler liegt beim ersten |
| Alles ringsum schon beim Laden für die Sichtfenster vermessen | Zuflucht rund 0,2 s, Valtheris rund 0,1 s länger. Jetzt übernehmen es die ersten Sekunden, eine Stelle je Bild |
| Ladebild bis 220 ms länger stehen lassen | Kostete 0,3 s, ohne dass das längste Bild weiter sank |
| Fensterwahl nur jedes zweite Bild | Könnte ein Ding übersehen, das gerade ausblendet |
| Nur Kugeln, enger gerechnet | Nahmen 24 von 114 Häufchen aus, der Quader 62 |

## 8. Offen
1. **iPhone:** Was davon ankommt, zeigt nur das Gerät. Am ehesten spürbar: der erste Gefallene jeder Art und das Aufgehen des Ladebilds.
2. **Zuflucht, erste fünf Sekunden:** Ein Bild kostet dort im Schnitt 5 bis 8 ms, weil nebenher Figuren späterer Gebiete entstehen. Die verbliebenen Spitzen wechseln von Lauf zu Lauf zwischen Umgebung, Zeichnen, Anzeige und Spielkern. Ein einzelner Verursacher ist nicht mehr dabei.
3. **Hall:** Kommt ein Raumklang dazu, dauert das Einsetzen im Browser einmal rund 5 ms. Das ist ein einzelner Aufruf und nicht teilbar; im Kampf geschieht es nicht.
4. **Müllabfuhr in WebKit** hält weiter vereinzelt an, siehe P7.
5. `ruckler.mjs` bricht in den Abschnitten Boss und Heimkehr ab, auch mit dem Ausgangsstand. `betreten.mjs` zeichnet unter WebKit wirklich und misst dort den Prozessor statt des Spiels; seine Werte habe ich nicht verwendet.

## 9. Am Gerät
1. In den Wald gehen und sofort kämpfen: Beim ersten Gefallenen jeder Art darf das Bild nicht mehr stocken.
2. Zuflucht und Wald betreten: Das Ladebild sollte weich aufgehen und die Bewegung dahinter gleich flüssig sein.
3. Mit `?messen` dieselben Orte wie in `iphone-messung-1.md` ansteuern und die längsten Bilder vergleichen.

## 10. Werkzeuge
- `e2e/raeume.mjs`: geradewegs von Raum zu Raum, längste Bilder mit ihren Teilen.
- `e2e/sichtwahl.mjs`: Kosten der Fensterwahl, auch auf einer Strecke durch den dichtesten Wald.
- `e2e/hauptfaden.mjs --anfang --echt` zählt ab dem Aufgehen des Ladebilds und nennt zusätzlich `beginn` (die Welt läuft) und `verdeckt` (Bilder dahinter). Bei älteren Fassungen fallen beide Zeitpunkte zusammen.

## 11. Prüfstand
Auf dem Endstand des Programms (`994e19b8`, danach nur noch dieser Bericht):
- Typprüfung und Bau (Spiel und Editor) sauber.
- Volle Testreihe in sechs Teilen: 622 Dateien und 14 369 Tests bestanden, 1 Datei und 8 Tests ausgelassen (schon vorher so angelegt), keiner fehlgeschlagen.
- **Gemeinsamer Zweig:** `claude/kind-ptolemy-tos089` enthält P15 schon bis `feb56cf2` (Fassung 94), samt der Behebung der Konturen. Es fehlen die Änderung am Zeitmaß des Vorbaus (`2467840e`), von der das bessere p99 der Zuflucht kommt, die Messhelfer und dieser Bericht. Sie lassen sich konfliktfrei einmischen. Das Zusammenspiel mit dem, was dort seither dazukam, ist hier nicht geprüft.
- **Neue Tests:** `figures.abschnitte` (Modelle in kleinstmöglichen Abschnitten gleich wie am Stück), je einer oder zwei in `figures.gauge`, `render.sight`, `render.sightreach` und `ui.loading`. Kein bestehender Test ist gelockert, `render.sightreach` prüft so streng wie zuvor.
