# L4: Hauptfaden und Laden

Stand 29.12., Zweig `claude/opt-faden`, Ausgangswert d013a777 (Spiel wie Fassung 80). Gemessen im Prüfbrowser auf vier Kernen, ohne Grafikkarte und ohne iPhone. Zeiten sind Mediane aus drei Läufen, dahinter die Spanne; Zählwerte brauchen das nicht.

## Kurz
- **Im Kampf rechnete der Browser je Bild den Stil von rund 550 Elementen neu, jetzt von 26.** Das spart in Chrome 1,3 ms je Bild. **Auf dem iPhone kann der Gewinn deutlich kleiner sein** (Abschnitt 2).
- **Hinter Fenstern ruht die Grafik.** Am Telefon füllt jedes Fenster den Bildschirm, die Welt dahinter wurde trotzdem mit 60 Bildern gezeichnet: 900 bis 1260 Zeichenaufrufe je Sekunde, jetzt keiner.
- **Ein unsichtbarer Ladering drehte sich das ganze Spiel lang** und hielt die Anzeige wach. Er steht jetzt.
- **Kartenbau 25 % schneller**, 369 Karten bitgleich.
- **Serverspeicher geklärt:** Der Dienst las beim Start beide Seitenfassungen ganz ein. 466 → 223 MiB, Start 1,45 → 0,81 s.
- Mitten im Spiel wird in keinem der elf Gebiete ein Shader nachübersetzt.

## Vorher und nachher
| Was | vorher | nachher | Womit gemessen |
|---|---|---|---|
| Neu gestaltete Elemente je Bild, Wald, 22 Gegner | 548 | 26 | `perf.mjs --stil` |
| Stil je Bild im Wald, ms | 1,98 (1,78–2,06) | 0,70 (0,69–0,70) | `perf.mjs` |
| Stil je Bild in der Zuflucht, ms | 0,17 | 0,09 | `perf.mjs` |
| Malen je Bild in der Zuflucht, ms | 0,54 (0,51–0,55) | 0,13 | `perf.mjs` |
| Zeichenaufrufe je Sekunde hinter einem Fenster, Telefon | 900 (Wald), 1260 (Zuflucht) | 0 | `leerlauf.mjs` |
| Rechenzeit dahinter, ms je Sekunde | 97 bis 230 | 11 bis 42 | `leerlauf.mjs` |
| Karte samt Wegenetz, Summe über 24 Karten, ms | 4360 | 3289 | eigener Messstand |
| Wegenetz je Karte, ms | 50,9 | 34,6 | eigener Messstand |
| Begehbarkeit (`walkMask`) je Aufruf, ms | 3,15 | 1,19 | eigener Messstand |
| Raum zu viert gegen 22, Anteil eines Kerns | 3,80 % | 3,10 % | eigener Messstand |
| Speicher des Dienstes nach dem Start, wie systemd ihn zählt, MiB | 466 | 223 | cgroup, leerer Dateipuffer |
| Start des Dienstes, ms | 1446 | 807 | ein Lauf |
| Archiv | 161 MB | rund 141 MB (gerechnet) | Summe der weggefallenen Dateien |

Die reine Rechenzeit des Skripts je Bild ist unverändert (Wald 4,6 und 5,1 ms, Zuflucht 2,8 und 3,1 ms). Der scheinbare Zuwachs kam von der Reihenfolge der Läufe: In vertauschter Reihenfolge waren beide Fassungen gleich.

## 1. Ruckler
- Zwei Minuten Expedition mit Touch-Bot (`ruckler.mjs --drossel 1 --grenze 12`): sechs Aufgaben über 12 ms. Über 16 ms lagen zwei, beide Müllabfuhr von Chrome (22 und 86 ms) bei laufender Aufzeichnung.
- Fenster öffnen in der Zuflucht: höchstens 23 ms (Charakter), davon 10 ms Stil und Umbruch. Der allererste Tipp schaltet den Ton frei und kostet einmalig 27 ms.
- **Shader:** `umlauf.mjs --shader` stellt je Gebiet alle Gegner auf und wirkt jeden Angriff samt Bossphasen. Alle elf Gebiete: 0 Übersetzungen im Spiel. Das Werkzeug kannte bisher nur fünf Gebiete und brach auf der Kette ab.
- Große Netze (rund 1,3 MB) gehen in vier Gebieten noch mitten im Spiel hinüber: die Nahstufen großer Gegner wie `glacier`, `anchor_hauler` und `beam_carrier`. Das ist so gebaut (`figures/nearby.ts`) und bleibt.
- **Laden:** Die längste Blockade hinter dem Ladebild liegt bei 330 bis 720 ms statt der angestrebten 200 (`takt.mjs`, hohe Stufe). Der größte Block ist ein einziger Schub von 18 MB Requisiten zur Grafikkarte; hier bremst vor allem die Softwaregrafik. Siehe „Verworfen“.

## 2. Oberfläche
- **Ursache:** Fünf Regeln der Form `#ui:has(…) …`. Hängt `:has()` an der Wurzel, macht jede kleine Änderung irgendwo darunter den Stil der ganzen Anzeige ungültig. Die Bedingung hängt jetzt an der Ebene darunter (`.layer-modal:has(.gift)~.layer-toast …`), beim Schnellchat an der Klasse `wheeling`. `tests/ui.styles.test.ts` verbietet neue Regeln dieser Art.
- **Safari:** Der heutige Quelltext von WebKit prüft bei `:has()` zuerst, ob das geänderte Element überhaupt zur Bedingung passt, und macht nur dann etwas ungültig. Dort dürfte die alte Fassung also weniger gekostet haben als in Chrome. Sicher ist der Gewinn für Chrome auf PC und Android.
- `setText` überschreibt den vorhandenen Text, statt den Knoten auszutauschen.
- Minikarte, Leisten und Zahlen schreiben schon nur bei Änderung; dort war nichts zu holen.

## 3. Speichermüll
Nichts geändert. Echte Objekte sind es 46 KB je Bild im Kampf und 22 KB in der Zuflucht, also 2,7 und 1,3 MB je Sekunde. Der frühere Wert von 139 KB enthielt überwiegend Schleifenergebnisse von 24 Byte, die V8 in noch nicht übersetztem Code anlegt. JavaScriptCore geht Felder schon im Interpreter ohne solche Objekte durch (Quelltext gelesen, am Gerät nicht gemessen). `muell.mjs` trennt beides jetzt, `--alles` zeigt den alten Wert.

## 4. Ton
Im Quelltext geprüft, nichts geändert: Es klingt immer nur ein Hallraum (beim Wechsel kurz zwei), die übrigen sind abgehängt, am Telefon einkanalig. Stimmen werden nach dem Verklingen samt Quelle abgehängt, dekodierte Klänge sind auf 36 MiB begrenzt. Rechenzeit im Hauptfaden 0,2 bis 0,3 ms je Bild. Den Tonfaden selbst habe ich nicht gemessen.

## 5. Simulation, Netz, Dienst
- Die Simulation ist nicht verändert. Im Alleinspiel kostet sie 0,4 bis 0,6 ms je Bild.
- **Netz:** Je Spieler rund 41 Nachrichten und 50 bis 54 kB je Sekunde im Gefecht zu viert. Format und Inhalt sind gleich geblieben. Einfache Werte vergleicht der Dienst jetzt ohne Umweg über Text; über 40 s Gefecht ist der gesamte Verkehr Byte für Byte derselbe.
- **Speicher:** Das eigentliche Programm belegt rund 210 MB (zwei Fäden, die beide alle Inhalte laden). Der Zuwachs seit Fassung 73 war Dateipuffer: Seitdem liegen die Modelle als Dateien in der Seite, und beim Start las der Dienst für die Prüfsummen alles. `MemoryCurrent` zählt das mit. Jetzt entsteht eine Prüfsumme bei der ersten Anfrage nach der Datei.

## 6. Kartenbau
- `walkMask` schreibt Meterzellen paarweise und rechnet den Rand nur an Grenzen. Ein Zwischenspeicher lohnt danach nicht mehr.
- `close` in `outline.ts` überspringt leere Höhenstufen und rechnet jedes Produkt einmal, in derselben Rundung.
- Das Wegenetz prüft Schritte nicht mehr einzeln, wenn der Freiraum schon beweist, dass nichts anstößt.
- Nachweis: Fingerabdruck über alle 369 Karten aus `tests/overlap.maps.ts` vorher und nachher gleich, ebenso die Felder von Wegenetz und Begehbarkeit auf 30 Karten.

## 7. Laden
Leitung mit 10 Mbit und 60 ms, nichts vorab gewartet (`nachladen.mjs --liste`):

| | leer | zweiter Start |
|---|---|---|
| bis zum Titel | 2,1 s, 1670 kB | 0,9 s |
| vom Titel in die Zuflucht | 7,4 s | 3,6 s |

- Zeiten sind unverändert, siehe „Verworfen“. Von den 7,2 MB nach dem Titel sind 4,3 MB Klang, vor allem zwei Musikstücke zu je 2 MB.
- **Archiv:** Modelldateien lagen roh, mit Brotli und mit gzip darin. Das gzip entfällt (20 MB): Über https nimmt jeder passende Browser Brotli, alle anderen bekommen die rohe Datei.

## 8. Leerlauf
- `RenderApi.cover`: Die Oberfläche prüft jede halbe Sekunde, ob das offene Fenster das Bild wirklich ganz und undurchsichtig abdeckt (`ui/core/covers.ts`). Erst dann ruht das Zeichnen; bei jeder Änderung an den Fenstern beginnt es sofort wieder.
- Vorgebaut wird dahinter weiter, denn gerade am Portal wählt man sein Ziel. Das Hochladen wartet, damit nichts verloren geht.
- Am PC und auf Tablets bleibt die Welt hinter dem Fenster sichtbar und wird weiter gezeichnet.
- Im Hintergrund stand schon vorher alles still.

## Verworfen
- **Klassenzeichen der Minikarte als Rasterbild:** 0,03 ms je Bild, dafür andere Kantenpunkte.
- **Effekte in Schritten aufbauen und kleinere Portionen beim Vorwärmen:** keine kürzere Blockade messbar.
- **Musik nachrangig laden, alle Bewohner der Zuflucht zugleich holen:** kein Gewinn, der Titel stand beim zweiten Start sogar 0,2 bis 0,4 s später.
- **Prüfsummen stückweise lesen, Dienst verkleinern:** kein Gewinn.

## Gleiches Bild, gleiches Spiel
- Acht Ansichten der Oberfläche in 852×393 bei Dichte 3 und 1920×1080, alt gegen neu, Spielbild ausgeblendet: 13 von 16 gleich. Die drei übrigen sind erklärt: eine Meldung, die in einem der Läufe schon verschwunden war, die angezeigte Bildrate in den Einstellungen und eine Kante um 9 von 255 im Portalfenster.
- Die 3D-Szene habe ich nicht verglichen. Solange kein Fenster sie abdeckt, läuft derselbe Zeichenweg wie vorher.

- **Prüfungen:** Die ganze Testreihe ist grün: 12.320 bestanden, 8 übersprungen (von sich aus, daran ist nichts geändert). `npx tsc --noEmit` ist sauber. `karten-gleich.mjs --start 7`: 314 Karten in Node und Chromium gleich. Danach ist Fassung 81 eingemischt; dort liefen Typprüfung, Bau, `leerlauf.mjs` und die Tests zu Oberfläche, Netz, Dienst, App, Laden und Karten erneut (1.023 bestanden), nicht die ganze Reihe.

## Für andere Bereiche
- **L1:** `Renderer.frame` hat einen Zweig `behind` für verdeckte Bilder, `Uploads.held` in `render/warm.ts` hält das Vorabladen an.
- **L3:** Beim Betreten gehen rund 18 MB Requisiten in einem Schub hinüber. Das ist der größte Block beim Laden.

## Für den Lead
- Der Tonfaden, der Kartenvergleich zwischen Safari und Node und alles am iPhone sind ungemessen.
- Die 141 MB des Archivs sind gerechnet; ein Paket habe ich nicht gebaut.

## Am Gerät
1. Spiel mit `?messen` öffnen, zehn Minuten kämpfen, Bericht kopieren. Mit Fassung 80 vergleichen: Die Bildrate im Kampf sollte gleichmäßiger sein.
2. Fünf Minuten das Gepäck offen lassen. Das Gerät sollte dabei spürbar abkühlen.
3. Fenster zwanzigmal rasch öffnen und schließen. Die Welt muss jedes Mal sofort dastehen.

## Quellen
Alle im Original gelesen, Stand des Hauptzweigs am 29.12.:
- [WebKit, `ChildChangeInvalidation.cpp`](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/style/ChildChangeInvalidation.cpp): wann eine Änderung im Baum Regeln mit `:has()` neu rechnen lässt. Welche Fassung davon auf dem iPhone läuft, ist nicht geprüft.
- [JavaScriptCore, `LowLevelInterpreter64.asm`](https://github.com/WebKit/WebKit/blob/main/Source/JavaScriptCore/llint/LowLevelInterpreter64.asm), `op_iterator_next`: der schnelle Weg für Felder.
- Für Chrome gilt die eigene Messung: Auslöser und Elementzahl nennt die Ablaufspur (`perf.mjs --stil`).
