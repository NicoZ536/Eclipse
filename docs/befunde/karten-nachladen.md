# Karten nachladen: Jedes Gerät lädt zu einer Karte nur ihr Gebiet

Ausgangsstand `d4042dc6`. Anlass: Karten- und Requisitenhelfer enthielten beide sämtliche Karten und standen an ihren Grenzen (430 und 730 kB; im Zweig `karten-stadt` 424 und 729,9 kB).

Größen sind gepackt (Brotli 9) wie im Test. Zeiten: `node e2e/nachladen.mjs`, Chromium, eine gemeinsame Leitung mit 10 Mbit/s und 60 ms, gezeichnet wird nicht. Alt und neu liefen jeweils nebeneinander auf demselben Rechner. Es sind keine Handyzeiten, und einzelne Läufe streuen um rund eine Sekunde. Safari und echte Geräte sind nicht geprüft.

## 1. Größen
| kB | vorher | jetzt | mit `karten-stadt` und `karten-feuer` | mit allen sechs Kartenzweigen | Grenze im Test |
|---|---|---|---|---|---|
| Kartenhelfer, zuerst | 415 | **165** | 165 | 167 | 185 (vorher 430) |
| Requisitenhelfer | 722 | **344** | 344 | 319 ¹ | 375 (vorher 730) |
| Programm vor dem Titel | 1.431 | **1.417** | 1.417 | 1.418 | 1.500 |

¹ `karten-hoehe` nimmt dort die Shader von Three.js heraus.

**Dazu je Karte**, auf einem Gerät, das noch nichts geladen hat:

| kB | freie Expedition | Auftrag | freie Expedition, alle sechs Zweige | Auftrag, alle sechs Zweige |
|---|---|---|---|---|
| Wälder | 34 | 56 | 42 | 64 |
| Valtheris | 39 | 62 | 48 | 71 |
| Heiligtum | 38 | 61 | 45 | 67 |
| Aschelande | 34 | 56 | 43 | 65 |
| Zitadelle | 33 | 60 | 36 | 63 |
| Frostkrone | 28 | 55 | 37 | 64 |
| Wüste | 28 | 55 | 28 | 55 |
| Kette | 23 | 50 | 30 | 56 |
| Nebelmeer | 11 | 56 | 11 | 59 |
| Unterstadt | 22 | 48 | 33 | 60 |
| Land im Morgen | 38 | 64 | 38 | 64 |
| Grenze im Test | 65 | 90 | | |

Zuflucht 13 und Anfang 14 bis 15 kB (Grenze je 20). Eine Jagd braucht zum Auftrag noch 7 bis 30 kB (Grenze 40). Die Szenen und Abschnitte der Aufträge zählen nur beim ersten Auftrag, gemeinsame Bausätze nur beim ersten Gebiet, das sie nutzt.

Neue Karten kosten jetzt nur noch in ihrem Gebiet: Der Kern wuchs mit allen sechs Zweigen um 2 kB.

## 2. Zeiten
**Sofort los** (Titel, Zuflucht, Gebiet ohne Pause: der ungünstigste Fall). In Klammern: vom Auftrag an den Kartenhelfer bis zur fertigen Karte. Zwei Läufe je Feld, in ms:

| | leer, vorher | leer, jetzt | gefüllt, vorher | gefüllt, jetzt |
|---|---|---|---|---|
| Zuflucht | 7911 (1587), 7974 (1599) | 8034 (1082), 8200 (1176) | 4074 (665), 4418 (666) | 3962 (491), 4741 (716) |
| Anfang | 10369 (1476), 10404 (1488) | 10275 (1173), 10442 (1146) | 6817 (531), 7031 (639) | 7004 (641), 7058 (501) |
| Zitadelle | 8722 (912), 8553 (751) | 8878 (981), 8511 (760) | 3169 (665), 3155 (650) | 2873 (647), 3820 (480) |
| Wälder | 8161 (436), 8032 (513) | 7808 (446), 8059 (423) | 3563 (579), 4135 (546) | 4528 (687), 4306 (466) |
| Nebelmeer | 9135 (620), 9040 (551) | 9032 (568), 9069 (422) | 3845 (549), 5073 (480) | 5343 (466), 4501 (486) |
| Wälder mit Tür | 10409 (903), 10981 (819) | 10766 (635), 11280 (617) | 5211 (1048), 6018 (1230) | 5451 (986), 5393 (1123) |

Die erste Karte steht bei leerem Zwischenspeicher 0,3 bis 0,5 s früher. Bei der Ankunft geht das in Bild und Klang unter: Die Gesamtzeit ist im Rahmen der Streuung gleich.

**Üblicher Weg** (am Portal wählen, 9 s am Feuer), zwei Läufe je Feld:

| | leer, vorher | leer, jetzt | gefüllt, vorher | gefüllt, jetzt |
|---|---|---|---|---|
| Wälder | 4410, 4066 | 4290, 4268 | 2256, 1823 | 1633, 2658 |
| Zitadelle | 1947, 1910 | **1474, 1357** | 1162, 1042 | 1095, 928 |

## 3. Wie es geht
- **Kern und Teile.** `sim/world/builder.ts` ist der bisherige Generator ohne Gebiete. Je Gebiet, Nebelmeer (freie Fahrt und Aufträge getrennt), Anfang, Zuflucht, Türen, Jagden und Abschnitte meldet sich ein Teil unter `gen/parts/map_*.ts` an. `partsOf(spec)` nennt, was eine Karte braucht. Fehlt ein Teil, wirft der Bau; still eine andere Karte kann nicht entstehen.
- **Alle Abschnitte bleiben ein Teil** (mit den Szenen an den Zielen 25 kB). Kapitel spielen auch außerhalb ihres Gebiets: `sections/morningland` enthält Orte in den Wäldern und den Aschelanden. Eine Zuordnung je Gebiet wäre eine Fehlerquelle für jede neue Karte.
- **Spielserver, Tests und Entwicklung** binden mit `sim/world/generator.ts` weiter alles auf einmal ein.
- **Requisitenhelfer:** Er bekommt die fertige Karte vom Kartenhelfer, als ein Speicherstück. Nebenbei baut er nun die Karte, die wirklich kommt, mit Auftrag; bisher war es immer die freie Expedition.
- **Zwei Maße zogen das halbe Regelwerk mit** (199 Dateien, 80 kB): Haltering und Gezeiten stehen jetzt in eigenen kleinen Dateien.
- **Titel:** Ohne Eingriff wäre er um 6 kB gewachsen, weil er in zwölf kleine Dateien mehr zerfiel. Sein fester Teil liegt jetzt in `spiel` und `regeln`. Ein Update nur an Oberfläche oder Patchnotes lädt damit 558 statt 828 kB neu.

### Was das Kopieren kostet
Hauptfaden, Median aus 15 Läufen auf diesem Rechner, in ms:

| | Karte lesen und weiterschicken | Speicherstück lesen und weiterschicken | Packen und Auspacken in den Helfern |
|---|---|---|---|
| Wälder (970 Requisiten, 295 kB) | 0,7 + 0,5 | 0,2 + 0,2 | 1,5 + 1,7 |
| Zitadelle | 0,5 + 0,4 | 0,1 + 0,2 | 1,0 + 1,2 |
| Zuflucht | 0,4 + 0,3 | 0,1 + 0,1 | 0,9 + 1,1 |

Beides wäre hier tragbar. Das Speicherstück kostet den Hauptfaden ein Drittel, und das Wegenetz bleibt bis zum Betreten verpackt.

## 4. Vorausholen und Fehler
- **Am Titel** kommen nach der ersten Karte die Teile aller offenen Gebiete, am Feuer entstehen wie bisher ihre Karten. In einem ersten Versuch kamen nur zwei Gebiete voraus; wer sofort in ein anderes ging, wartete bis zu 0,5 s länger. Wer nur die Wälder kennt, lädt auch nur sie.
- **Zwischenspeicher:** Einen Service Worker gibt es nicht. Die Teile liegen wie alle Programmdateien mit Prüfsumme im Namen unter `assets/`, der Spielserver gibt sie für immer frei, packt sie vorab und hält vorige Fassungen vor. Dafür war nichts zu ändern. Neu ist: Bricht die Verbindung ab, bevor ein Gebiet je geladen war, fehlt außer Figuren und Musik auch seine Karte.
- **Netzfehler:** Der Helfer versucht jeden Teil dreimal. Danach meldet er die fehlende Leitung; nach vier Sekunden oder beim nächsten Aufbruch startet ein frischer. Das Ladebild wartet wie bisher höchstens 3 s auf ihn, dann holt die Seite Kern und Teile selbst (höchstens 60 s), sonst kommt die bekannte Meldung.
- **Beitritt zu einer Gruppe:** Dort lud die Seite den Kartenbau sofort selbst, neben dem Helfer. Jetzt bekommt der Helfer erst seine 3 s.

## 5. Dabei gefunden
Der Blick voraus (`scoutIn`) blieb nach dem ersten Mal knapp unter null stehen, das Nachfassen griff deshalb nie. Das zweite vorgemerkte Gebiet bekam seine Requisiten so nie im Voraus. Behoben; `tests/app.furnish.test.ts` wacht darüber.

## 6. Nicht gemacht
**Baupläne der Requisiten je Gebiet.** Im Requisitenhelfer gehören höchstens rund 70 von 344 kB zu einzelnen Gebieten (Frostkrone, Wüste, Meer, Morgenland, Türen, Jagden). Die Gebiete leihen sich Requisiten untereinander, gerade in den neuen Karten, und ein fehlender Bauplan fiele im Helfer nur dadurch auf, dass das Modell erst beim Betreten entsteht. Der Gewinn beim allerersten Laden wiegt das nicht auf.

## 7. Geprüft
- **Karten bitgleich:** 877 Karten (alle Gebiete, Türen, früher Morgen, Zuflucht, Anfang, jeder Auftrag; Startwerte 7, 11, 23) haben vorher und nachher dieselbe Prüfsumme. `node e2e/karten-gleich.mjs`: 878 Karten, 0 verschieden. Der gebaute Helfer liefert jede Auftragskarte wie der Spielserver, je Gebiet auch als frisch gestarteter (`tests/laden.test.ts`).
- **`tests/world.parts.test.ts`:** `partsOf` nennt für jede Karte genau, was ihr Bau anfasst.
- **Tests:** `world.*`, `laden`, `app.charts*`, `app.workers`, `render.ahead`, `core.exact`: 1.839 bestanden, 4 übersprungen (schon vorher so angelegt).
- **Weitere Tests** (App, Leitung, Umzug, Etappen, Darstellung, Dienst): 1.484 bestanden, 3 übersprungen, einer schlägt fehl. Die übrige Sammlung lief nicht.
- **Schon vorher rot:** `tests/stages.carry.test.ts`, „Halb gespielter Lauf, valtheris“ (`mem.freedX` fehlt in `carry.ts`). Der Test scheitert im Ausgangsstand genauso und ist hier nicht angefasst.
- **Im Browser, gebaute Fassung, solo:** Wälder, Valtheris, Heiligtum, Zitadelle, Frostkrone, Land im Morgen, Nebelmeer (frei und Auftrag), Anfang, Zuflucht und die Wälder mit einem Ort hinter der Tür, je mit leerem und gefülltem Zwischenspeicher, ohne Fehler auf der Seite.
- **Störungen:** Reißt jeder Teil achtmal ab, kommt die erste Mission nach 17 statt 11 s. Fehlt der Helfer, baut die Seite selbst und holt dafür 55 bis 65 kB. Kommt gar nichts, steht nach gut einer Minute wieder der Titel mit der Meldung da.
- **`node e2e/miteinander.mjs`:** alle Schritte bestanden, keine Fehler.
- **Einmischen:** Alle sechs Kartenzweige lassen sich nacheinander ohne Konflikt einmischen. Mit `karten-stadt` und `karten-feuer` bestehen Typprüfung und `tests/laden.test.ts` samt der neuen Grenzen; mit allen sechs sind Typprüfung und Bau in Ordnung und die Größen gemessen.

Angepasst, weil sich der Ablauf geändert hat: Der Kartenhelfer schickt zwei Nachrichten statt einer, der Requisitenhelfer bekommt die Karte statt der Angaben dazu, und die gebauten Helfer laufen im Test als eigener Faden mit echten Dateien. In `prolog.app` liegt die Karte vor den Requisiten bereit. Der Test, dass beide Helfer dieselben Ereignisse kennen, vergleicht jetzt stattdessen die gebauten Modelle.

## 8. Für die Kartenzweige
Neue Dateien eines Gebiets hängen von selbst an dessen Teil, zu tun ist nichts. Was `gen/canvas`, `gen/room`, `gen/populate`, Ereignisse oder Auftragsregeln fest einbinden, lädt dagegen jeder; das meldet die Grenze des Kerns. Bausätze, die sich Gebiete teilen (`ashlands_kit`, `woods_scenes`), werden eigene kleine Dateien.
