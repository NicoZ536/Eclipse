# Objektwerkstatt (Paket G4)

Ein Gegenstand allein und groß auf einer leeren Bühne. Es läuft kein Spiel, und keine Szene muss gestartet sein; eine laufende Szene ruht dahinter und steht nach *Fertig* unverändert da.

## Bedienung

**Öffnen:** Startseite („Gegenstand bearbeiten“, „Neuer Gegenstand“), *Dateien* (Rechtsklick oder Knopf rechts), Hierarchie und Bild (Rechtsklick › *In der Werkstatt öffnen*), Suche Strg+P („Laterne bearbeiten“). Geht für Requisiten, Bauten, Stationen, Waffen, Rüstung, eigene Modelle, eigene Gegenstände und Figuren.

| Bereich | Was man dort tut |
|---|---|
| Teile (links) | Baum mit Alltagsnamen. Wählen, umbenennen (F2), verdoppeln (Strg+D), gruppieren (Strg+G), ausblenden (H), löschen (Entf), umhängen durch Ziehen. *Hinzufügen*: Grundkörper, Teile anderer Gegenstände, eigenes Modell, Licht, Flamme, Rauch, Funken, Klang, Schrift |
| Bühne (Mitte) | Klick wählt ein Teil. W bewegen, E drehen, R Größe; Achsen, Raster und Kameraleiste sind die gemeinsamen des Editors. Darüber: Gebiet, Tageszeit, *Held* als Maßstab, Bodenlinien |
| Form | Lage, Spiegeln, Ausrichten, Drehpunkt (5), Verjüngen, Biegen, Verdrehen, Bauch; Punkte (1), Kanten (2), Flächen (3) wählen und ziehen; Herausziehen, Abschrägen, Glätten, Feiner, Vereinfachen, Zerlegen nach Stücken oder Farbflächen |
| Farbe und Oberfläche | Farbe, Material des Spiels, Helligkeit, Leuchten, Glanz, eigenes Bild, Pinsel (4) für Farbe, dunkler, heller |
| Licht, Klang | Lichter und Klänge des Gegenstands; ihr Ort ist ein Teil im Baum |
| Kollision | Roter Umriss am Boden, von selbst berechnet oder von Hand gezogen, durchlässig, hält Geschosse auf oder nicht |
| Verhalten | Fertige Bewegungen (drehen, pendeln, schweben, Tür, Deckel, pulsieren) und eigene Schlüsselbilder, dauernd oder wenn ein Held näher kommt |

**Speichern:** *Überall im Spiel ändern* ersetzt jedes Stück dieser Art. *Als neuen Gegenstand speichern* lässt das Vorbild in Ruhe; der neue steht in *Dateien* und in der Bibliothek der Szene unter „Eigene“. *Original wiederherstellen* geht jederzeit, *Im Spiel ansehen* stellt den Stand ungespeichert neben den Helden. Bis zum Speichern bleibt die Arbeit als Entwurf im Projekt liegen. Jede Änderung ist ein Schritt im Verlauf.

**Figuren:** Ausrüstung anprobieren, bei Gegnern Größe und Einfärbung; *Bewegungen bearbeiten* führt in den Animation Editor.

## Aufbau und Entscheidungen

- **Rezept statt Netz:** Gespeichert werden Teile, ihre Herkunft und die Arbeitsschritte, nie fertige Netze. Das hält das Projekt klein, und Schnee, Gebietsfarben, Kanten und Schraffur stimmen weiter, weil das Spiel dasselbe Material zeichnet.
- **Abschnitte:** `objects` (`pack/shape/objects.ts`, geht ins Spiel) und `workshop` (Entwürfe, nur im Editor). Die Anwendung im Bild steht in `pack/view/objects.ts` und `pack/view/objects/`, die in den Regeln in `pack/sim/objects.ts`.
- **Kartenregel:** Körper und Lichter rechnet der Editor aus und legt fertige Zahlen ab. Gewürfelt wird die Karte mit den Formen des Spiels, erst danach kommen die geänderten dazu, gedreht nur mit `core/exact`. Eigene Gegenstände heißen auf der Karte `own_<kennung>`.
- **Fremde Dateien:** Jede Zahl hat Grenzen, Herkunft und Bilder sind feste Muster ohne Adressen, Unbekanntes fällt weg. Höchstens 300 Gegenstände, 400 Teile, 200 kB je Gegenstand, 360 kB zusammen, 40 000 Dreiecke je Arbeitsschritt.
- **Gesperrt:** Holzschild samt Bildern, Kuschel, Gizmo und ihr Körbchen lassen sich weder öffnen noch als Vorlage leihen. Das prüfen Oberfläche und Abschnitt.
- **G3:** Der Zweig `claude/werkstatt-g3` (Endstand 0ed7a19d) ist eingemischt und bringt auch die Filmpakete F1 und F3 mit; Anfasser und Kameraleiste kommen von dort. Die Bühne meldet sich über `view.hub` und leiht sich den Anfasser der Szene als Art `shape`. Das Raster der Szene wird beim Öffnen auf 5 cm gestellt und beim Schließen zurückgegeben.
- **Platz für Blaupausen (H1):** `modules/workshop/slots.ts`, `extraCards`: Eine dort angemeldete Karte steht unter *Verhalten*. Solange niemand etwas anmeldet, ist nichts davon zu sehen.

**Kleine Änderungen an fremden Dateien:** `editor/game/view.ts` und `shell/navigate/gameeye.ts` (eine Bühne darf „Auswahl/Alles zeigen“ selbst übernehmen), `shell/navigate/strip.ts` und `scene/game/gizmo.ts` (Art `shape` für die Werkstatt), `ui/menu.ts` (Untermenüs am rechten Rand klappen nach links, statt das Menü zu verdecken), `modules/assets/*` und `modules/scene/{names,library,game,game/models}.ts` (eigene Namen, Vorschau, Menüeinträge), `shell/{start,ways,words,layouts}.ts`, `pack/sim/scene/{work,bodies}.ts`, `render/fx/lootGear.ts`, `render/imported/index.ts` (je ein kleiner Zugang).

## Grenzen

- Bewegte und bebilderte Teile sowie eigene Lichter und Klänge gibt es nur bei Requisiten und Bauten auf der Karte und bei eigenen Gegenständen. An Ausrüstung und benutzbaren Dingen (Truhe, Schrein …) steuert das Spiel Licht, Klang, Platz und Bewegung; die Karten sagen das. Am Kartenrand, wo nur Kulisse steht, fehlen sie ebenfalls.
- Eine Änderung gilt für die geöffnete Spielart, nicht für alle Spielarten auf einmal. Das Symbol eines geänderten Ausrüstungsstücks in der Tasche bleibt das alte.
- Eigene Gegenstände lassen sich nicht als Ganzes ineinander verwenden, nur ihre Teile.
- Zerlegen geht nur vor Formänderungen und wo das Netz Stücke oder Farbflächen hergibt; sonst nennt die Werkstatt den Grund. Schrift bleibt beisammen.
- Figuren: Das Netz selbst lässt sich nicht umformen. Die Ausrüstung des Helden ist nur anprobiert, im Spiel trägt er, was er findet.

## Prüfungen

| Prüfung | Ergebnis |
|---|---|
| `npm run typecheck`, `npm run build` | sauber; Ladegröße des normalen Spiels unverändert |
| Eigene Tests `tests/pack.objects.test.ts`, `tests/editor.werkstatt.test.ts` | 23 von 23 |
| Alle Testdateien, die von geänderten Dateien abhängen oder Quelltext lesen (244 Dateien, vor dem Einmischen des G3-Endstands) | grün |
| Editor-, Paket-, Bild- und Filmtests nach dem Einmischen des gemeinsamen Stands 1fe36a10 (107 Dateien); danach auch alle Browserläufe dieser Tabelle | grün |
| `e2e/editor-werkstatt-g4.mjs`: 15 Teile mit echter Maus, 12 verschiedene Gegenstände und Figuren, dazu alle Wege hinein, Rückgängig, Speichern, Neuladen, Szene | 126 von 126 |
| `e2e/editor-klang-assets.mjs`, `e2e/editor-szene.mjs`, `e2e/editor-werkstatt-g3.mjs` | 81, 248 und 97, keine Fehler |
| Echtes Einspielen in eine Kopie, Bau, Blick ins fertige Spiel | geänderter Stein steht im Bild und hält auf |

Nicht im Browser geprüft: ein eigener Gegenstand in einem abgespielten Film (geprüft ist, dass die gemeinsame Requisitenliste ihn kennt) und das Spiel zu zweit mit eingespieltem Gegenstand (geprüft ist, dass zwei getrennt gebaute Karten Zeichen für Zeichen gleich sind). Die übrigen rund 300 Testdateien hängen von keiner geänderten Datei ab und liefen nur zum Teil.
