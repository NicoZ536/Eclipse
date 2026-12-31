# Fehlersuche in WebKit, dem Kern von Safari

Das Spiel lief bisher fast nur in Chromium. Hier ist es zum ersten Mal ganz durch WebKit gegangen (WebKitGTK 2.52.6, Grafik auf dem Prozessor), in der Größe des iPhone 15 Pro quer (852 × 393) und am PC, daneben dasselbe in Chromium. Der schwerste Fund: In WebKit fiel der Helfer aus, der Karten und Requisiten im Hintergrund baut. Das trifft sehr wahrscheinlich jedes iPhone; am Gerät selbst ist es nicht nachgemessen.

## Funde

| Nr. | Fund | Ursache | Lösung | Prüfung |
|---|---|---|---|---|
| 1 | **Karten und Requisiten entstanden in Safari immer im Hauptfaden**, also mit Ruck beim Betreten. Der Helfer (Worker) fiel beim ersten Auftrag für die ganze Sitzung aus: „Teil des Kartenbaus meldet sich nicht an“ | WebKit führt die Startdatei eines Modul-Workers nicht unter ihrer Adresse. Nachgeladene Teile importierten Gemeinsames aus dieser Startdatei. WebKit legte sie dafür ein zweites Mal an, und die Teile meldeten sich im falschen Exemplar an. Mit zwei kleinen Dateien nachgestellt: WebKit führt die Startdatei zweimal aus, Chromium einmal | `tools/bau.ts` (`workerLayers`): Gemeinsames liegt im Teil `kern`, die Startdatei bindet ihn nur ein. Gilt für alle drei Helfer des Spiels und für die des Editors | `tests/laden.test.ts` (kein Teil greift auf eine Startdatei zurück), `KERN=webkit node e2e/helfer.mjs`: vorher ausgefallen, danach 3 Aufträge, 6 Antworten, 0 Ausfälle. Die Größengrenzen gelten unverändert |
| 2 | Unter der Linie am Rollrand schaute eine halbe Textzeile hervor (Schmiede, „Eigenschaft ersetzen“) | Safari setzt das haftende Zeichen bei gebrochenen Höhen bis zu einem Punkt zu hoch | `base.css`: Die Linie reicht nach unten über, der Rollbereich schneidet sie ab | Bild vorher und nachher, vergrößert |
| 3 | Reiterleisten: In den Einstellungen fehlte der Winkel „hier geht es weiter“, im Wegweiser erschien an seiner Stelle ein Stück Reiter. Auch in Chromium | Der Winkel war nach rechts gerückt, das Loch in der Maske blieb in der Mitte | Beide lesen ihre Lage aus `--zx` | Bild, `tests/ui.base.test.ts` |
| 4 | An Rollrändern blieben Umlautpunkte und Spitzen der nächsten Zeile stehen. Auch in Chromium | `core/edges.ts` ließ über den Buchstaben so viel Luft wie darunter | Oben 5 statt 14 % der Zeilenhöhe | Bild, bestehender Test |
| 5 | Segenswahl bei sehr großer Schrift: Textfetzen statt Winkel, zerrissene Linie. Auch in Chromium | In Rastern liegt das Zeichen hinter den Karten | Das Zeichen haftet über allen Karten, die Karten stehen fest auf ihrem Platz | Bild in beiden Kernen, normale Schrift unverändert |
| 6 | „Dein Weg“ (Ziele): Kreise links angeschnitten. Auch in Chromium | Der Außenring ragte aus dem Rollbereich | 2 px Innenrand | Bild |
| 7 | Einladungslink am Mac: Safari erlaubt Kopieren nur innerhalb der Geste, der Link kommt aber erst mit der Antwort des Servers. Dem Quelltext nach gefunden; am Mac selbst nicht geprüft | `clipboard.writeText` nach dem Warten | `Ui.copy` nimmt auch ein Versprechen und reicht es der Zwischenablage. Auf dem iPhone bleibt es beim Teilen-Blatt | `tests/ui.share.test.ts`; das versprochene Kopieren gelingt in WebKit |
| 8 | Karte am PC: Der Zierrahmen mit den vier Sonnen um das Kartenblatt fehlte ganz | Der Rand unter dem Randbild war durchsichtig. Liegt der Bogen auf einer eigenen Zeichenebene (hier wegen der Zeichenfläche unter `clip-path`), hält WebKit ihn dann für eine reine Farbfläche und zeichnet das Randbild nicht | `base.css`: `--edge-frame`, ein fast durchsichtiger Rand, den das Randbild ersetzt; gilt für alle Zierrahmen | Bild vorher und nachher in beiden Kernen, `tests/ui.base.test.ts` |
| 9 | Goldlinie an Rollkanten fehlte an einfachen Bildschirmen (1 Bildpunkt je Punkt) bei manchen Höhen ganz, etwa in der Abrechnung | Die Linie war 1,5 px hoch. WebKit rundet das Maskenstück je nach gebrochener Lage ganz weg, in 6 von 64 gemessenen Lagen | `base.css`: `--lw`, dort 2 px. iPhone und Retina behalten 1,5 | `KERN=webkit node e2e/webkit-linien.mjs`: vorher 6 Ausfälle, nachher keiner, auch mit 2 Bildpunkten je Punkt; Bild |

## Geprüft und in Ordnung

| Bereich | Ergebnis |
|---|---|
| Karten bitgleich | 314 Karten mal drei Startwerte, WebKit gegen Node (Dienst): keine Abweichung (`KERN=webkit node e2e/karten-gleich.mjs`) |
| Zusammenspiel | WebKit und Chromium abwechselnd, bis zu fünf Geräte am echten Dienst: treffen, einladen, dazukommen, Kampf, aufrichten, neu laden, Leitung weg, Sieg, Abrechnung (`KERN=gemischt node e2e/coop.mjs`) |
| Gebiete, Zuflucht | Alle elf Gebiete und die Zuflucht: gleiche Zeichenaufrufe. Auf demselben Grafiktreiber weichen je Bild höchstens 0,16 % der Punkte ab, alle an bewegten Teilen (drehender Kranz des Wächters, Bewohner) |
| Bosse und Effekte | Elf Bosskämpfe zu viert und das Gefecht mit allen vier Klassen: dieselbe Lage in beiden Kernen, nur der Bewegungsaugenblick verschiebt sich |
| Filme | Jeder Film an vier Stellen in beiden Kernen: kein Fehler, kein Hinweis des Übersetzers |
| Schattierer | Nach jedem Programm die Meldungen des Übersetzers gelesen, dazu Fehler der Grafikkarte abgefragt: nichts |
| Stile | Jede Angabe aus 31 Dateien: WebKit verwirft keine ohne Ersatz (`node e2e/webkit-stile.mjs`) |
| Oberfläche | 84 Fensteransichten quer und dieselben am PC, dazu 127 Einzelszenen (HUD, Touch, Gespräche, Segen, Konto, Freunde, Störungen) |
| Neues Spiel | Anfangsfilm mit 19 Untertiteln, erste Mission, Rückkehr, Schmied, Portal (`KERN=webkit node e2e/prolog.mjs`) |
| Speichern | Zwei Spielstände und zwei Geräte, Neuladen im Lauf, voller Speicher, stumme IndexedDB (`spielstand.mjs`, `outage.mjs` Teile 1 und 3 bis 6) |
| Grafikkontext | Verlust im Spiel und im Laden, danach dasselbe Bild (`kontextverlust.mjs`) |
| Aktualisierung | Hinweis im Lauf, Laden erst im Menü, Stand bleibt (`update.mjs`). Einen Service Worker hat das Spiel nicht |
| Eingaben | Joystick, Zielen, Zoomen mit zwei Fingern, Antippen, Tastatur; Gamepad nur nachgestellt |
| Safaris Eigenheiten im Quelltext | `requestIdleCallback` mit Ersatz, kein `vibrate`, Klang nur MP3, alle Felder mindestens 16 px, `user-select` überall mit Vorsatz, Gesten und langer Druck abgefangen, `100vh` nur in Zierbildern, Datumsangaben ohne Textformate |

Tests: voller Lauf 607 Dateien, 14 230 Tests bestanden, 1 Datei und 8 Tests übersprungen (Stand vor Fund 8 und 9). Danach, samt eingemischtem Hauptzweig (P4 bis P6): Typprüfung, Bau, `helfer.mjs` in beiden Kernen und 87 Testdateien zu Oberfläche, Darstellung und Bau bestanden. Szenen, Filme, Gebiete und Abläufe der Tabelle liefen vor dem Einmischen; der neue Helfer `rest.worker` ist nur über den Bautest geprüft.

## Nur an WebKitGTK oder am Werkzeug, nicht umgebaut

- Streupunkte auf dem Boden an den Rändern der Bodenarten: Der Prozessortreiber (Mesa llvmpipe) rechnet `textureGrad` je Vierergruppe. Chromium zeigt auf demselben Treiber dasselbe Bild.
- Absturz des Tonfadens nach einigen Sekunden Musik: `AudioSourceProviderGStreamer.cpp`, den Teil gibt es in Safari nicht. Im Werkzeug läuft `<audio>` darum am Klangnetz vorbei.
- Rollbalken liegen dauerhaft über dem Inhalt. Safari blendet sie aus.
- Rechts- und Mitteltaste gelten nach dem Loslassen weiter als gedrückt (Szene `keyMouse`).
- `outage.mjs` Teil 2 lässt den Browser gezielt abstürzen (`Page.crash`). Das kann nur Chromium.
- Rollen mit dem Finger und das Ziehen eines Reglers lassen sich nicht nachbilden (Szenen `touchPanels`, `baseTouch`).

## Beobachtet, unverändert

- Rahmen legendärer Stücke (`2.5px double`): WebKit zeichnet zwei feine Linien, Chromium eine volle. So wie in Safari steht es im Stil.
- Beim ersten Erscheinen einer Rollkante zeichnet WebKit ein einziges Bild ohne Maske.
- Karte: Das Land erschien in WebKit erst nach 50 bis 80 Bildern. Das hat P6 inzwischen behoben; nach dem Einmischen steht es nach höchstens elf.
- `e2e/account.mjs` wartet nach dem Erstellen auf das Spiel und kennt den Anfangsfilm nicht. Es scheitert auch in Chromium.
- `e2e/installieren.mjs`: In WebKit bestehen die ersten Schritte, dann wartet der Lauf auf den Installationsdialog von Chromium.

## Hier nicht prüfbar

Bildrate, Wärme und Speicher am Gerät, Metal und Safaris Grafikprozess, der Start vom Home-Bildschirm samt sicherem Bereich (nur nachgestellt), die Bildschirmtastatur, Anrufe und Stummschalter, echte Mehrfingergesten, ein echtes Gamepad, Kopieren am Mac. Ein Blick auf dem iPhone lohnt sich nach diesem Stand vor allem beim Betreten von Karten (Fund 1).

## Werkzeug

`KERN=webkit` lässt jeden Lauf, der `chromium` aus `e2e/browser.mjs` nimmt, unverändert in WebKit laufen (`e2e/webkit-seite.mjs`), `KERN=gemischt` jedes zweite Gerät.

| Zweck | Aufruf |
|---|---|
| Einzelszenen, Fenster | `KERN=webkit MASSE=1 node src/ui/dev/shots.mjs <ordner> alle ip`, ebenso `panels.mjs`; Vergleich der Anordnung: `node e2e/webkit-gegen.mjs <chromium> <webkit>` |
| Grafik Punkt für Punkt | `TREIBER=gl-egl LIBGL_ALWAYS_SOFTWARE=1 xvfb-run -a node e2e/bildlast.mjs auf <cr> --geraet quer`, `KERN=webkit SCHATTIERER=1 node e2e/bildlast.mjs auf <wk> --geraet quer`, dann `gegen <cr> <wk>` |
| Filme | `KERN=webkit SCHATTIERER=1 node e2e/webkit-filme.mjs <ordner>` |
| Helfer, Stile, Rollkanten | `KERN=webkit node e2e/helfer.mjs`, `node e2e/webkit-stile.mjs`, `KERN=webkit node e2e/webkit-linien.mjs` |
| Bildfehler einkreisen | `TAUSCH='[["alt","neu"]]'` ersetzt Text in den Schattierern |

Einrichten: `apt-get install webkit2gtk-driver xvfb pulseaudio gstreamer1.0-pulseaudio`, das stumme Tongerät steht in `e2e/webkit.mjs`.
