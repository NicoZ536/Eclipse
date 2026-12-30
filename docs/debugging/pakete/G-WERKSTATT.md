# Editor als eigene Werkstatt (Pakete G1–G5)

## Anlass
Rückmeldung des Auftraggebers nach dem ersten Ausprobieren:
- Filme: einzelne Figuren lassen sich nicht animieren.
- „Wenn man ein bisschen etwas verschieben möchte, dann bewegt sich das Teil schon gefühlt 3 km. Das soll viel präziser möglich sein.“
- Die Kamera nach rechts, links, oben und unten zu bewegen hat er nicht gefunden.
- Es fehlt ein eigener Bearbeitungsmodus für einzelne Objekte, ohne das laufende Spiel drumherum.
- Bei fertigen Animationen und Filmen sind keine Schlüsselbilder zu sehen; er erwartet wenige, sinnvolle, nicht eines je Bild.
- „Es fehlt im Allgemeinen so viel an Funktionalität. Es soll wirklich so sein wie eine eigene Game Engine, aber trotzdem sehr einfach zu bedienen, ohne an Funktionalität zu sparen.“

Maßstab: Unity, Unreal, Godot und Blender im Umfang; im Einstieg so einfach, dass man ohne Anleitung zurechtkommt. Häufiges liegt offen und trägt Text, Seltenes liegt eine Ebene tiefer und ist über die Suche zu finden.

## Schon da: genaues Ziehen (Grundlage für alle)
- `src/editor/shell/viewport.ts`: Werkzeuge bekommen einen Zeiger, der genau am Griff beginnt und mit gehaltener Alt-Taste zehnmal feiner läuft. Das gilt für jedes `ViewTool` von selbst.
- `src/editor/game/view.ts`: `along` (Weg auf einer Achse, höchstens das Anderthalbfache des Mauswegs), `hold` (Weg auf einer Ebene), `slope`, `STUB`. Neue Anfasser rechnen damit und nicht mit eigenen Strahlen.
- Der Griff des Gewählten geht vor den Gelenken anderer Knochen.
- Zahlenfelder: an der Beschriftung ziehen 0,1 Schritt je Bildpunkt, Umschalt grob, Alt fein.

## Pakete
| Paket | Aufgabe | Eigene Dateien |
| --- | --- | --- |
| G1 Schlüsselbilder | Jede eingebaute Bewegung zeigt beim Öffnen wenige, sinnvolle Schlüsselposen, sofort bearbeitbar; voller Umfang des Animation Editors | `src/pack/motion/keyfit.ts`, `src/editor/modules/animation/**` außer den Anfassern |
| G2 Figuren im Film animieren | Jede Figur eines Films Knochen für Knochen in der Filmzeit bewegen; eingebaute Filme zeigen Figuren, Kameras, Licht als Schlüsselbilder | `src/editor/modules/cutscene/pose/**`, `src/pack/motion/{troupe,reels}.ts` |
| G3 Bild, Kamera, Anfasser | Kameraführung mit sichtbaren Knöpfen, Trackpad, Ansichten; ein gemeinsamer, gut greifbarer Anfasser überall; Zahleneingabe beim Ziehen, Raster, Genauigkeit | `src/editor/shell/viewport.ts`, `src/editor/shell/navigate/**`, `src/editor/game/{view,grip}*`, `scene/game/gizmo.ts`, `animation/game/handles.ts` |
| G4 Objektwerkstatt | Ein Objekt allein auf leerer Bühne bearbeiten, unabhängig vom laufenden Spiel | `src/editor/modules/workshop/**`, `src/pack/shape/objects.ts`, `src/pack/view/objects.ts` |
| G5 Umfang | Vergleich mit großen Engines, fehlende Funktionen außerhalb von G1–G4 und F1–F3 bauen, darunter ein Effekt-Editor für Partikel | `src/editor/modules/effects/**`, `src/pack/shape/effects.ts`, kleine Ergänzungen an Szene, Welt und Assets |

F1–F3 (`F-FILM-EINFACH.md`) laufen gleichzeitig weiter. Wer eine fremde Datei ändern muss, hält die Änderung klein und nennt sie im Bericht.

## Absprache Schlüsselposen (G1 liefert, G2 benutzt)
```ts
// src/pack/motion/keyfit.ts
export interface FitOptions { fps: number; /** größte erlaubte Abweichung */ deg: number; m: number; /** Zeiten, die auf jeden Fall eine Pose bekommen: Ausholen, Treffer, Ende, Fußkontakte */ must?: number[]; loop?: boolean }
export interface Sampled { dur: number; tracks: Track[] } // dicht abgetastet, ein Wert je Bild
export function keyPoses(s: Sampled, o: FitOptions): { tracks: Track[]; poses: number[]; worst: { deg: number; m: number; bone: string } };
```
- Posen liegen für alle Knochen auf gemeinsamen Zeiten, damit eine Spalte auf der Zeitleiste eine Haltung ist. Einzelne Knochen dürfen zusätzliche Schlüssel haben, wenn die Abweichung es verlangt.
- Zwischen den Posen Bézier-Griffe, an die abgetastete Kurve angepasst (`Key.i`, `Key.o`).
- Unverändert geöffnete Bewegungen bleiben im Spiel die berechneten. Erst die erste Änderung legt einen eigenen Clip an, als ein Schritt im Verlauf.
- G2 beginnt mit `thin` aus `src/pack/shape/keys.ts` und stellt um, sobald `keyfit.ts` da ist.

## Regeln für alle
- Der Spielkern, das normale Spiel und seine Ladegröße bleiben unberührt. Simulation ohne DOM, Three und Math.random.
- Kein Knopf ohne Funktion, keine erfundenen Werte. Jede Änderung ist ein Schritt im Verlauf, wird gespeichert und wirkt nach Neuladen und beim Einspielen (`npm run editor:einspielen`).
- Neue Daten nur additiv, mit Prüfung gegen kaputte und fremde Dateien. Alte Projekte öffnen unverändert.
- Der Schutz für Kuschel, Gizmo und das Holzschild bleibt vollständig (`forbidden`, `forbiddenRole`, gesperrte Schildbilder).
- Alltagswörter in der Oberfläche; der Fachbegriff darf im Hinweis stehen.
- Lesbar ab 1180 × 640, bequem bei 1440 × 820. Maus und Trackpad. macOS: Cmd und Option mitdenken.

## Fertig, wenn
- ein Browserlauf mit echter Maus jede neue Bedienung durchspielt, samt Rückgängig, Speichern, Neuladen,
- Tests die Rechnung ohne Browser abdecken und alle vorhandenen Editor-Tests und Browserläufe des Bereichs grün sind,
- eigene Bilder vergrößert geprüft und Mängel behoben sind,
- `docs/debugging/werkstatt-<paket>.md` in höchstens zwei Seiten Bedienung, Grenzen und Prüfungen nennt.

## G6: Teile einer Figur unabhängig bewegen (Nachtrag)

Der Auftraggeber: „Außerdem will ich auch einzelne Objekte von Charakteren bewegen können, weil zum Beispiel bei Talla ist das Schwert komplett an die Hand gebunden, das soll ja aber nicht so sein. Ich will Sachen auch unabhängig voneinander bewegen können.“

Heute hat die Waffe ein eigenes Gelenk (`weaponR`, `weaponL`), hängt aber immer an der Hand. Umhang, Horn, Tasche, Hut, Schulterstück sind oft nur Teil der Haut.

- **Halt mit Zeit:** Jedes Teil hängt an etwas: rechte Hand, linke Hand, beide Hände, ein anderer Körperteil, ein anderes Teil, eine andere Figur, der Boden oder frei im Raum. Der Halt wechselt über Schlüssel; beim Wechsel springt nichts, das Teil bleibt genau, wo es war.
- **Beide Richtungen:** Hand bewegen und Teil bleibt stehen; Teil bewegen und Hand bleibt; Teil bewegen und Hand (oder beide Hände) folgt. Ein sichtbarer Schalter am gewählten Teil: „Bewegt sich mit der Hand“ / „Bleibt, wo es ist“ / „Hand folgt“.
- **Jedes sichtbare Teil ist wählbar:** im Bild anklicken, in einer Liste mit Klarnamen und Bild. Zusammenhängende Stücke der Haut werden als Teile erkannt und lassen sich lösen, verschieben, drehen, vergrößern, ausblenden, austauschen, an andere Figuren geben und als eigenes Objekt ablegen. Wo ein Stück am Körper festgewachsen ist, schneidet der Editor es sauber ab und schließt die Stelle.
- **Überall gleich:** Animation Editor, Film (`HoldDoc` von G2), Objektwerkstatt (G4), Figuren in der Szene. Ein gemeinsamer Kern, nicht vier.
- Ohne Änderung bleibt jede Figur und jede Bewegung Bild für Bild wie heute. Im Kampf trifft weiter, was das Spiel rechnet; der Editor sagt, wenn ein gelöstes Schwert nicht mehr dort ist, wo der Schlag zählt.
- Eigene Dateien: `src/pack/motion/parts/**`, `src/pack/shape/parts.ts`, `src/editor/modules/parts/**`.
