# Abnahme K2: Animation, Cutscene, Klang, Oberfläche, Dateien, Material

Geprüft gegen `docs/debugging/AUFTRAG.md`, Abschnitte 6, 7, 12, 13, 14 und 20, im echten Browser mit Maus und Tastatur. „Lauf“ nennt den Teil, der die Zeile jederzeit wiederholt:

| Kürzel | Befehl (bei laufendem `npm run dev`) |
|---|---|
| A | `node e2e/editor-animation.mjs <teil>` |
| G | `node e2e/editor-abnahme-gestalten.mjs <teil>` (neu, diese Abnahme) |
| K | `node e2e/editor-klang-assets.mjs <teil>` |
| O | `node e2e/editor-oberflaeche-material.mjs <teil>` |

„von Hand“ heißt: in dieser Abnahme im Browser bedient und am Zustand des Spiels abgelesen, aber ohne eigenen Schritt im Lauf.

## Abschnitt 6: Animation Editor

| Zeile des Auftrags | Stand | Wie ausgelöst | Woran erkannt |
|---|---|---|---|
| Echte Zeitleiste mit Keyframes | geht | Hand der Figur im Bild gezogen, `K` gedrückt | Schlüssel stehen in der Spur und im Projekt; A `animation`, G `probe` |
| Vorhandene Animationen auflisten | geht | Liste links, Suche „Hammer“ | Treffer über alle Figuren; ein Klick spielt die Bewegung auf der Bühne; A `animation` |
| Neue Animationen erstellen | geht | „Neue Animation …“ | eigener Clip liegt offen, drei Haltungen gesetzt; G `probe` |
| Duplizieren | geht | Rechtsklick, „Verdoppeln“ | ein Clip mehr im Projekt; A `animation` |
| Umbenennen | geht | F2 in der Liste, Feld „Name“ | Liste und Projekt tragen den neuen Namen; von Hand |
| Löschen | geht | „Löschen“ im Menü | ein Clip weniger, Strg+Z holt ihn zurück; A `animation` |
| Bearbeiten | geht | Gelenk ziehen; „In Schlüsselbilder umwandeln“ | Held im laufenden Spiel bewegt sich anders, Rückgängig stellt die alte Haltung auf 1 cm genau her; A `animation`, `spiel` |
| Zeitachse | geht | Klick auf die Achse | Figur steht in der Haltung dieser Zeit; A `animation` |
| Frame-Anzeige | geht | Pfeiltasten | „Bild n“ neben der Zeit zählt mit; A `animation` |
| FPS | geht | Feld auf 12 gestellt | Raster und Einzelschritt folgen; von Hand |
| Abspielkopf | geht | ziehen und klicken | Zeit und Haltung laufen mit; A `animation` |
| Play, Pause, Stop | geht | Leertaste, Knöpfe | Zeit läuft, steht, springt an den Anfang; A `animation`. Ein Umschalten kostet 2 bis 6 ms |
| Loop | geht | Knopf für die Schleife | Bewegung beginnt von vorn, ohne Sprung in der Haltung; `tests/pack.clips` |
| Frame-by-frame | geht | Pfeil links und rechts | genau ein Bild weiter; A `animation` |
| Zoom | geht | Strg+Rad, Balken unten | Ausschnitt ändert sich, Schlüssel bleiben auf ihrer Zeit; von Hand, `tests/editor.timeline` |
| Scrubbing | geht | auf der Achse ziehen | dieselbe Stelle ergibt immer dieselbe Haltung, auch nach dem Abspielen; G `probe`, `tests/pack.clips` |
| Keyframes erstellen | geht | `K`, Doppelklick, Ändern eines Feldes | neuer Schlüssel am Abspielkopf; G `werte` |
| Keyframes verschieben | geht | ziehen | neue Zeit in der Spur; A `animation` |
| Keyframes kopieren | geht | Strg+C, Strg+V, Alt-Ziehen | Kopie am Abspielkopf; A `animation` |
| Keyframes löschen | geht | Entf, auch mit Gummiband | Spur ist kürzer; A `animation` |
| Position | geht | Feld „Position“, zwei Schlüssel | Kopf der Figur liegt 1 m höher, dazwischen ein Zwischenwert; G `werte` |
| Rotation | geht | Feld „Drehung“ 0° bis 90° | Schulterachse dreht um 90°; G `werte` |
| Skalierung | geht | Feld „Größe“ 1 bis 2 | Schulterbreite doppelt, danach wieder wie vorher; G `werte`. **Fehler behoben**, siehe unten |
| Farbe | geht | Feld „Farbe“ mit Stärke | Einfärbung im Stoff der Figur, dazwischen halb; G `werte` |
| Transparenz | geht | Feld „Deckkraft“ 1 bis 0,2 | Deckkraft im Stoff der Figur; G `werte` |
| Sichtbarkeit | geht | Schalter „Sichtbar“ | Netz der Figur verschwindet am Schlüssel und kommt zurück; G `werte` |
| Kameraeigenschaften | geht | Clip für die Spielkamera, Bildwinkel | Bildwinkel im Spiel ändert sich, danach steht die Kamera wie zuvor; A `spiel` |
| Weitere unterstützte Eigenschaften | geht | Neigung der Kamera; Ereignisse Klang, Schritt, Schlag, Effekt, Notiz; Objekte der Karte | Objekt der Karte hebt sich, Rückgängig stellt es zurück; Klang und Effekt lösen aus; A `spiel`, G `ziehen` |
| Linear | geht | Auswahl „Übergang“ | Zwischenwert gemessen: jede der sieben Arten liefert einen eigenen, richtigen Wert; von Hand, `tests/editor.timeline` |
| Ease In | geht | wie oben | wie oben |
| Ease Out | geht | wie oben | wie oben |
| Ease In Out | geht | wie oben | wie oben |
| Cubic | geht | wie oben | wie oben |
| Bézier | geht | Griffe in der Kurvenansicht gezogen | Griffwerte stehen im Schlüssel, die Bewegung folgt; A `animation`, G `probe` |
| Grafischer Kurveneditor | geht | `C` | Kurven je Teilwert, Schlüssel und Griffe ziehbar; A `animation` |
| Vorschau im laufenden Spiel oder isoliert | geht | „Held ansehen“, „In der Szene“ | Bühne und Gegner in der Szene; A `animation`, `spiel` |
| Änderungen unmittelbar sichtbar | geht | jeder Zug | Figur folgt schon beim Ziehen; A `animation` |

## Abschnitt 7: Cutscene Editor

| Zeile des Auftrags | Stand | Wie ausgelöst | Woran erkannt |
|---|---|---|---|
| Vollständige Sequenzen erstellen | geht | „Neuer Film“, leere Bühne | eigener Film läuft im echten Filmsystem und endet von selbst; G `probe`, A `teile` |
| Vorhandene bearbeiten | geht | „Die Laterne“ geöffnet, Kamera verschoben | nur die Abweichung steht im Projekt, Rückgängig stellt das Original her; A `film`, `runde` |
| Mehrspur-Timeline | geht | Spuren in Gruppen: Kamera, Dialog, Klang, Bild und Licht, Figuren | Namen und Spuren bleiben beim Rollen auf gleicher Höhe; G `probe` |
| Kameraanimationen | geht | Schlüssel auf „Fahrt (quer)“ | Filmkamera steht genau dort; A `film` |
| Kamerafahrten | geht | Linie und Kameras im Bild gezogen | Filmkamera folgt; A `film` |
| Kamerawinkel | geht | „Ansicht übernehmen“ | Blickrichtung der Filmkamera gleicht der freien Kamera; A `film` |
| Kamerazoom | geht | Feld „Bildwinkel“ auf 20° | Bildwinkel der Kamera im Spiel ist 20°; von Hand |
| Kamerawechsel | geht | `S` schneidet am Abspielkopf | zwei Einstellungen mit eigener Kamera; G `probe`, A `film` |
| Charakteranimationen | geht | Bewegung einer Rolle, eigener Clip | Figur spielt den Clip aus dem Animation Editor; G `probe`, A `dreh` |
| Objektanimationen | geht | Lagerfeuer mit zwei Schlüsseln bewegt | Lage 0, 1 und 2 m zu Beginn, Mitte und Ende; von Hand; Teile des Schauplatzes: A `dreh` |
| Dialoge | geht | Spur „Stimme“, Aufnahme des Spiels oder eigene | eigene Aufnahme ist geladen und klingt so laut wie die des Spiels; G `probe` |
| Untertitel | geht | Text auf der Spur | steht im Bild; A `film`, G `probe` |
| Sprecherdaten | geht | Feld „Sprecher“ | Name steht über dem Text; A `film`, G `probe` |
| Soundeffekte | geht | aus der Liste oder aus „Klang“ gezogen | Geräusch auf der Spur und im laufenden Film; G `probe`, `ziehen` |
| Musik | geht | Spur „Musik“ | Stück läuft im Film; G `probe`, A `teile` |
| Bildschirmblenden | geht | Spuren „Blende Schwarz“, „Weiß“, „Gold“ | Blende deckt den Anfang; G `probe` |
| Partikeleffekte | geht | Doppelklick auf „Partikel“ | Partikel im Filmbild; A `teile`, G `probe` |
| Lichtveränderungen | geht | vier Lichtregler, Lichtstimmung, Lampe | Bild wird beim Spulen messbar dunkler; G `probe`, A `teile`, `dreh` |
| Übergänge | geht | Überblendung zwischen Einstellungen | auch beim Spulen zu sehen; A `teile` |
| Alle Elemente zeitlich synchronisierbar | geht | gemeinsame Achse mit Einrasten, Marken; Schnitt verschiebt alles dahinter | nach 40 Schritten zurück und vor genau derselbe Stand; G `probe` |
| Abspielen und Durchscrubben | geht | Leertaste, Achse ziehen, „Im Spiel“ | dieselbe Stelle sieht nach dem Zurückspulen gleich aus; G `probe` |

**Begründete Grenzen**
- Kamerafahrten sind immer weich, wie im Filmsystem des Spiels. Hart wird es mit einem Schnitt.
- Der Weg einer Rolle im Film kennt keine Bézier-Griffe. Wer sie braucht, legt den Clip im Animation Editor an und setzt ihn auf die Rolle, so wie die Probe es tut.
- Je Farbe gibt es eine Blende: So viele zeigt das Filmsystem.

## Abschnitt 12: Audio Editor

| Zeile des Auftrags | Stand | Wie ausgelöst | Woran erkannt |
|---|---|---|---|
| Alle Sounds auflisten | geht | Reiter „Klänge“, Suche „truhe“ | Effekte, Dauerklänge, Atmosphären, Musik, Akzente, Stimmen, Filmaufnahmen; K `klang` |
| Einzeln abspielen | geht | Leertaste | Vorschau läuft, noch einmal hält an; K `klang` |
| Austauschen | geht | eigene Datei, anderer Klang | neue Aufnahme klingt im Spiel, auf die Lautstärke des Originals gebracht; K `austausch` |
| Lautstärke verändern | geht | −12 dB | Stimme im Spiel ist 12 dB leiser; laufende Dauerklänge und Musik folgen sofort; K `klang`, `schleife` |
| Pitch verändern | geht | Regler gezogen | Abspielrate im Spiel passt zu den Halbtönen; K `klang` |
| Loops einstellen | geht | Schleife ab, bis, aus | der gerade laufende Dauerklang übernimmt es sofort; K `schleife` (neu). **Fehler behoben**, siehe unten |
| Audioquellen lokalisieren | geht | „Im Bild zeigen“ | Kreise im Bild, Einträge in der Hierarchie; K `quellen` |
| Musik testen | geht | Reiter „Musik“: Zustand, Schichten, Phase, Gefahr | Schichten des Stücks gehen im Spiel auf und zu; K `musik` |
| Soundeffekte testen | geht | „Im Spiel auslösen“ | Protokoll nennt Auslöser oder Grund des Ausbleibens; K `klang`, `quellen` |
| Audio-Busse untersuchen | geht | Reiter „Mischpult“ | Pegel schlagen aus, Regler sitzt im echten Pult; K `pult` |
| Audioquellen stummschalten | geht | Rechtsklick auf eine Quelle; Stumm und Solo je Bus | Quelle schweigt; K `quellen`, `pult` |

**Begründete Grenzen:** Musik in Schichten behält ihre Tonhöhe, weil sie auf der Uhr des Takts läuft. Kuschel und Gizmo: Lautstärke ja, Austausch nein.

## Abschnitt 13: UI Editor

| Zeile des Auftrags | Stand | Wie ausgelöst | Woran erkannt |
|---|---|---|---|
| UI-Elemente auswählen | geht | Umschalt+U, Klick ins Bild | verständlicher Name im Fenster; O `ui` |
| Position verändern | geht | ziehen, Pfeiltasten | Element liegt im Spiel an der neuen Stelle; O `ui` |
| Größe verändern | geht | Griff gezogen | gemessene Größe im Spiel; O `ui` |
| Abstände verändern | geht | Zahl im Kastenbild | berechneter Innenabstand im Spiel; G `felder` |
| Farben verändern | geht | Feld, Farbvariable | alle Menüknöpfe färben sich; O `ui`, G `felder` |
| Schriftgrößen verändern | geht | Feld „Schriftgröße“ | berechneter Wert im Spiel; G `felder` |
| Transparenz verändern | geht | Feld „Deckkraft“ | berechneter Wert im Spiel; G `felder` |
| Sichtbarkeit verändern | geht | Schalter | Element verschwindet und kommt zurück; G `felder` |
| Texte bearbeiten | geht | Textfeld | neuer Text auch beim nächsten Öffnen; O `ui` |
| Elemente duplizieren | geht | Strg+D | Kopie steht im Spiel; O `ui` |
| Elemente löschen | geht | Entf | Element ist fort, Strg+Z holt es zurück; O `ui` |
| Neue Elemente erstellen | geht | „+“ Text, Bild, Knopf, Balken; Bild hineinziehen | Knopf öffnet das Gepäck, Balken zeigt das echte Leben; O `ui`, G `bilder` |
| Live-Vorschau verpflichtend | geht | jede Änderung | wirkt sofort am laufenden Spiel; alle 37 Bildschirme und die Geräteansichten: O `bildschirme`, `geraete` |

## Abschnitt 14: Asset Browser

| Zeile des Auftrags | Stand | Wie ausgelöst | Woran erkannt |
|---|---|---|---|
| Bilder | geht | Art „Bilder“ (146) | Kachel und Vorschau; K `dateien` |
| Texturen | geht | Art „Texturen“ (18) | Vorschau, Ziehen auf ein Material; G `bilder` |
| Sprites | geht | „Symbole“ (198) und „Partikelbilder“ | Kachel und Vorschau; von Hand |
| Modelle | geht | Art „Modelle“ (1.058) | Figur dreht und bewegt sich in der Vorschau; K `modell` |
| Animationen | geht | Art „Animationen“ (35) | Bewegung in der Vorschau; K `modell` |
| Sounds | geht | Art „Klänge“ (1.742) | Wellenform, Abspielen; K `dateien` |
| Musik | geht | Art „Musik“ (19) | Länge, Abspielen; von Hand |
| Fonts | geht | Art „Schriften“ (6) | Probetext, Austausch wirkt im Spiel; K `dateien` |
| Partikel | geht | Art „Partikel“ (368), „Im Spiel zeigen“ | Spiel erhält das Ereignis des Effekts neben dem Helden; von Hand |
| Sonstige Ressourcen | geht | Art „Sonstiges“ (8) | gelistet mit Angaben; von Hand |
| Vorschau | geht | Klick auf eine Kachel | rechts Bild, Modell, Welle oder Schrift; K `dateien`, `modell` |
| Suche | geht | Suchfeld | Treffer über deutschen Namen, Kennung und Pfad; K `dateien` |
| Filter | geht | Art, Gruppe, „Ohne Fundstelle“, „Ausgetauscht“ | Liste und Zähler folgen; von Hand |
| Sortierung | geht | nach Art, Name, Größe, Aufwand | erste Einträge wechseln richtig (größte zuerst: Titelmusik); von Hand |
| Dateiinformationen | geht | rechts „Angaben“ | Größe, Maße, Dreiecke, Länge, Lautheit; K `dateien` |
| Verwendungsnachweis | geht | „Benutzt von“ | Datei und Zeile; K `dateien` |
| Referenzen im Spiel finden | geht | Klick auf eine Quelltextdatei | Liste zeigt umgekehrt, was sie benutzt; K `dateien` |
| Assets austauschen | geht | Bild, Schrift, Klang, Modell ersetzt | im laufenden Spiel ausgetauscht, „Original zurück“ stellt her; K `dateien`, `modell` |
| Neue Assets importieren | geht | PNG, JPG, WebP, SVG, WAV, MP3, OGG, M4A, GLB, WOFF2 | nach dem Neuladen noch da; Unbrauchbares wird mit Grund abgelehnt; K `dateien`, `ziehen` |

**Begründete Grenzen:** Im Programm gezeichnete Symbole und gebaute Requisiten haben keine Datei; sie lassen sich ansehen und platzieren, nicht ersetzen. Die privaten Aufnahmen (`public/andenken`) bleiben gesperrt.

## Abschnitt 20: Material & Shader Editor

| Zeile des Auftrags | Stand | Wie ausgelöst | Woran erkannt |
|---|---|---|---|
| Materialien untersuchen | geht | Umschalt+M, Klick ins Bild | Material des Helden mit Werten und Texturen; O `material` |
| Texturen zuweisen | geht | Bild aus dem Rechner, aus „Dateien“, auf die Fläche im Bild gezogen | Bild liegt auf dem Boden; O `material`, G `bilder` |
| Farben bearbeiten | geht | Einfärbung, Helligkeit, Sättigung, Farbton | Bildpunkte im laufenden Spiel; O `material`, G `material` |
| Transparenz bearbeiten | geht | Deckkraft 0,2 | Bildpunkte im laufenden Spiel; G `material` |
| Shader-Parameter verändern | geht | Regler, Quelltext | Regler wirken als Uniform; Fehler stehen an der Zeile, das Bild behält den letzten gültigen Stand; O `material`, `shader` |
| Materialien duplizieren | geht | „Verdoppeln“ | Kopie in der Liste, gleicher Shader; O `weiteres` |
| Materialien austauschen | geht | Kopie auf ein Material gezogen | Netz trägt das neue Material, Rückgängig setzt das alte ein; O `material` |
| Änderungen live betrachten | geht | jeder Regler | sofort im Spiel, „Vorher“ und „Jetzt“ nebeneinander; O `material` |

## Probe aufs Ganze

G `probe`, nur mit Maus und Tastatur: eigene Bewegung aus drei Haltungen mit Bézier an allen Schlüsseln, darin ein neuer Film mit zwei Einstellungen, eigener Sprachaufnahme mit Untertitel und Sprecher, Musik, Geräusch, Atmosphäre, Blende, Lichtwechsel und Partikeln. Gespult, vierzig Schritte zurück und wieder vor, gespeichert, neu geladen, im echten Filmsystem abgespielt. Alles unverändert wieder da.

Kuschel und Gizmo: Tod, Treffer, Ausblenden, Umfärben, Schrumpfen und Austausch ihrer Aufnahmen werden beim Bearbeiten, beim Laden fremder Dateien und beim Abspielen abgewiesen (A `dreh`, K `austausch`, `tests/pack.clips`, `pack.cutscenes`, `pack.materials`). Neu gesperrt sind ihre Materialien. Blendet man alle Figuren eines Schauplatzes aus, bleibt Kuschel zu sehen.

## Was fehlte oder klemmte und jetzt geht

| Bereich | Mangel | Ursache behoben in |
|---|---|---|
| Animation | Größe in einem Clip wuchs Bild für Bild weiter (nach 0,4 s 1.200-fach) und blieb nach dem Clip hängen | `src/pack/motion/clips.ts` |
| Animation | dieselbe Stelle sah nach dem Abspielen anders aus | `src/pack/motion/subject.ts` |
| Animation | ein Zug über 180° ließ Glieder zwischen zwei Schlüsseln herumwirbeln | `modules/animation/game.ts` |
| Animation, Cutscene | Vorschau blieb hinter der Startseite verborgen | `shell/viewport.ts` (`reveal`) |
| Cutscene | keine eigenen Aufnahmen, keine Lautstärke der Stimme, Klänge nur als Kennung | `src/pack/motion/sounds.ts`, `modules/audio/choose.ts` |
| Cutscene | Film im Spiel nach dem Neuladen stumm | `modules/cutscene/game.ts` |
| Cutscene | doppelte Schlüssel zur selben Zeit bei Blende und Licht | `modules/cutscene/panel.ts`, `model.ts` |
| Cutscene | Hochformat zeigte kein hochkantes Bild | `shell/viewport.ts`, `modules/cutscene/panel.ts` |
| Zeitleiste | Namen und Spuren verrutschten; Gummiband griff Gesperrtes; Leertaste auf Knöpfen spielte ab | `ui/timeline.ts`, `ui/timemath.ts` |
| Klang | laufende Dauerklänge übernahmen Lautstärke und Schleife erst beim nächsten Start | `src/pack/view/sound/engine.ts` |
| Zwischen den Fenstern | Klänge, Requisiten, Figuren und Bilder ließen sich nicht in Film, Bewegung, Material und Oberfläche ziehen | `modules/assets/picture.ts`, Fenster der Ziele |
| Dateien, Szene | hineingezogene Requisiten und Gegner verschwanden mit dem nächsten Neustart der Szene; schnelles Strg+Z nach dem Ablegen griff ins Leere | `modules/assets/place.ts` |
| Material | Fell von Kuschel und Gizmo ließ sich umfärben und tauschen | `src/pack/shape/materials.ts` |
| Projekt | wer gleich nach dem Start etwas anlegte, verlor es, wenn das letzte Projekt spät nachkam | `core/project.ts`, `modules/settings/index.ts` |
| Film, Animation | bei 1366 × 768 lagen die Eigenschaften über der Zeitleiste; jetzt eine schließbare Spalte daneben | `ui/sidecolumn.ts`, beide Fenster |
| Film, Animation | Hinweise des Spiels („Bewege dich mit W A S D“) standen über Film und Bühne | `cutscene/game.ts`, `animation/game/stage.ts`, `game/page.css` |
| Film, Animation | wer aus einem offenen Film in die Animation ging und sie schloss, bekam ein Bild ohne Schauplatz und einen Fehler je Bild | `animation/game/stage.ts` |
| Spiel | Vorladeliste der Kettentochter nannte die Zone `hot_chain` statt ihrer Klänge; einziger Fall in allen Listen | `src/audio/chain.ts`, `tests/audio.preload.test.ts` |
| Schmale Fenster | abgeschnittene Zahlenfelder, Reiter und Hinweise bei 320 Punkten | `ui/editor.css`, `audio.css` |

## Brüche und Belastung

- Bearbeiten und Spielen mitten in einer Eingabe gewechselt, Szene bei offenem Film gewechselt, Neuladen mitten im Zug und mitten im Film: kein Fehler, kein Rest.
- 9 Schnitte in schneller Folge, je 24-mal Rückgängig und Wiederholen: derselbe Stand, keine Meldung in der Konsole.
- Kaputte und fremde Dateien (Film, Bewegung, Klang, Modell): deutsche Meldung mit Grund, Projekt unverändert.
- Angesehen bei 1920 × 1080, 1600 × 950, 1366 × 768 und 320 Punkten Breite.
- Gemessen wurde mit Software-Grafik. Bildraten auf einem Rechner mit Grafikkarte sind damit nicht belegt.

## Prüfstand

- `npx tsc --noEmit` ohne Fehler; `tests/editor.*` und `tests/pack.*`: 548 grün; `tests/audio.*` und `tests/film*`: 627 grün; `npm run build` läuft durch.
- Alle Teile von A, G, K und O grün, A zusätzlich vollständig bei 1366 × 768. Nach dem letzten Einziehen des gemeinsamen Zweigs wiederholt: A `film runde`, G `platz werte`, K `ziehen schleife`, O `ui material`.
- Nach Runde 3 alle Teile von A, K und O dreimal hintereinander: 75 von 75 grün.
- `node e2e/editor-klang-assets-bau.mjs`: Schrift, Bild, Klang und GLB im fertigen Bau hinter dem örtlichen Dienst, ohne Verstoß gegen die Inhaltsrichtlinie.

## Ergebnis

Alle Zeilen der sechs Abschnitte: **geht**. Offen sind nur die oben begründeten Grenzen.
