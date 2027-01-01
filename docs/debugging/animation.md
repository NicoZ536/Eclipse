# Animation und Cutscene (Paket E2)

Zwei Fenster und eine gemeinsame Zeitleiste. Beide arbeiten am laufenden Spiel und speichern nur Abweichungen im Projekt. Einstieg: Menü „Fenster“ oder die Anordnung „Animation und Film“.

## Animation Editor

**Was es gibt**
- Alle Bewegungen aller Figuren mit Suche: Fortbewegung, Fähigkeiten, Grundschläge, Zustände, Gesten, jeweils mit allen Fassungen.
- Ansehen auf einer leeren Bühne oder an einer Figur der Szene: Tempo, Schleife, Einzelbild, Spulen, drehbare Kamera.
- Jede eingebaute Bewegung steht beim Öffnen mit ihren Schlüsselposen auf der Zeitleiste (Anfang, Ausholen, Treffer …). Die erste Änderung macht daraus einen eigenen Clip, bis dahin läuft die berechnete Bewegung. Einzelheiten: [`werkstatt-g1.md`](werkstatt-g1.md).
- Ganze Haltungen verschieben, kopieren, spiegeln, löschen, einfügen; Übergangsvorlagen, Tempo je Abschnitt, Ebenen mit Stärke, Mischen zweier Bewegungen, Gesicht, Haltungsbibliothek, Geisterbilder, Bahn eines Gelenks, Füße am Boden.
- Eigene Clips für Figuren, Objekte der Karte und die Spielkamera.
- Position, Drehung, Größe, Farbe, Deckkraft, Sichtbarkeit, Bildwinkel und Neigung; Ereignisse für Klang, Schritt, Schlag, Effekt und Notiz; sieben Übergänge samt Bézier-Griffen.
- Anlegen, duplizieren, umbenennen, löschen, spiegeln, auf andere Figuren übertragen, als Datei sichern und laden.

**Bedienung kurz**
1. Links eine Bewegung anklicken: Sie läuft sofort.
2. Auf der Zeitleiste eine Haltung anklicken, im Bild an einem Gelenk ziehen. Hände und Füße ziehen Arm oder Bein mit, `R` dreht, `V` verschiebt. Eine Zahl tippen setzt den genauen Winkel, `Alt` zieht zehnmal feiner; Kamera und Anfasser: [werkstatt-g3.md](werkstatt-g3.md).
3. `K` hält den gewählten Knochen oder die ganze Haltung fest, `C` zeigt Kurven, `B` blendet die Knochen ein und aus.

## Cutscene Editor

Das Fenster öffnet sich in der Ansicht „Einfach“ mit Bilderleiste und Karten: [`film-einfach-f1.md`](film-einfach-f1.md). Alles Folgende beschreibt „Genau“, umschaltbar in der Leiste.

**Was es gibt**
- Alle 21 Filme des Spiels öffnen und ändern, eigene Filme von einer leeren Bühne oder als Kopie anlegen.
- Spuren: Einstellungen, Kamerafahrt, Erschütterung, Stimme, Untertitel mit Sprecher, Geräusche, Klangbett, Musik, drei Blenden, vier Lichtregler, Lichtstimmung, Partikel, Figuren und Objekte mit eigenen Unterspuren.
- Schneiden, umstellen, überblenden, Tempo und Beginn einer Einstellung ändern. Was dahinter liegt, rückt mit.
- Einstellungen aus jedem anderen Film einfügen. Kulisse, Darsteller und Spiel kommen mit.
- Figuren, Kulissenteile und Lampen hinzufügen; vorhandene Darsteller und Teile des Schauplatzes verschieben, drehen, vergrößern, ausblenden oder mit einem eigenen Clip bewegen.
- Quer- und Hochformat getrennt bearbeiten; das Hochformat lässt sich ableiten.
- Stimmen, Geräusche und Musik aus dem Spiel oder als eigene Aufnahme, mit Lautstärke; eigene Dateien werden gemessen und auf die Lautheit des Spiels gebracht.
- Klänge aus „Klang“ und „Dateien“, Requisiten und Figuren aus „Dateien“ lassen sich auf die Zeitleiste ziehen; Klänge und Effekte ebenso in „Animation“.
- „Im Spiel ansehen“ zeigt den Film im echten Ablauf mit Ton, Balken und Überspringen.

**Bedienung kurz**
1. Links einen Film anklicken; ist schon einer offen, holt „Filme“ die Liste zurück. `Leertaste` spielt, Klick auf die Achse springt.
2. Freie Kamera (`C`): Die Fahrt steht als Linie im Bild. Goldene Kameras und blaue Blickpunkte lassen sich ziehen, mit `Umschalt` waagerecht.
3. Unten im Bild an *Verschieben*, *Drehen* und *Näher, weiter* ziehen (oder zwei Finger, Mausrad, rechte Taste mit WASD), dann „Ansicht übernehmen“ (`K`).
4. `S` schneidet am Abspielkopf. Doppelklick oder das Plus einer Spur legt etwas an, Rechtsklick zeigt mehr.
5. Weg einer Figur: `K`, an eine andere Zeit gehen, Figur verschieben. Gehen und Laufen kommen von selbst.
6. Ton, Balken im Bild und Hochformat stehen unter „Ansicht“. Wann das Spiel übernimmt, steht zugeklappt unter „Übergang ins Spiel“.

**Einsatz im Spiel** (eigene Filme): nur auf Zuruf, beim Betreten eines Gebiets, an einer Stelle, nach dem Sieg, nach einem anderen Film oder statt eines Films des Spiels. Veränderte Filme laufen an ihrer bisherigen Stelle.

## Zeitleiste (`src/editor/ui/timeline.ts`)

Für alle Module nutzbar: Schlüssel und Blöcke, Gruppen, Gummiband, Einrasten, Strecken, Kopieren, Alt-Ziehen zum Verdoppeln, Marken, Ziehen von außen. Sie zeigt nur und meldet; Daten und Verlauf gehören dem Aufrufer. Rechnung: `timemath.ts`, Kurven: `curves.ts`, Übergänge: `src/pack/shape/keys.ts`.

## Aufbau

| Teil | Aufgabe |
| --- | --- |
| `src/pack/shape/clips.ts`, `cutscenes.ts` | Form und Prüfung der Daten, Zusammensetzen und Vergleichen mit dem Original |
| `src/pack/view/clips.ts`, `cutscenes.ts` | Anwendung im Spiel |
| `src/pack/motion/clips.ts` | Clips zwischen gelöster Haltung und Stoff: Haar und Umhang schwingen weiter |
| `src/pack/motion/keyfit.ts` | macht aus einer dicht abgetasteten Bewegung wenige gemeinsame Haltungen |
| `src/pack/motion/subject.ts` | führt eine Figur reproduzierbar durch jede Bewegung |
| `src/pack/motion/reels.ts` | veränderte Drehbücher, Kamerafahrten, Schauplätze und Überblendungen im echten Filmsystem |
| `src/pack/motion/troupe.ts`, `grounds.ts` | zusätzliche Darsteller, Licht, Partikel; leere Bühnen |
| `src/pack/motion/cues.ts` | Auslöser eigener Filme |
| `src/editor/modules/{animation,cutscene}` | `model.ts` reine Rechnung, `editor.ts` Zustand, `panel.ts` Fenster, `game.ts` Spielteil |

Die Anwendung hängt sich zur Laufzeit an `RiggedFigure`, `ChainSim`, `FilmScene`, `SCRIPTS` und `SETS` und nimmt sich wieder heraus, sobald keine Clips oder Filme mehr da sind. Der Spielcode selbst ist unverändert, das normale Spiel lädt nichts davon.

## Projektabschnitte

- `clips`: `clips` (Kennung → Clip mit Ziel, Uhr, Spuren, Ereignissen, Namen der Haltungen, Ebenen, Stärke), `names` (eigene Namen vorhandener Bewegungen) und `library` (Haltungen mit Bild).
- `cutscenes`: `films` (Kennung → Film). Bei Filmen des Spiels stehen nur geänderte Listen, Kamerafahrten je Einstellung und Blenden je Farbe. Eigene Filme beginnen mit `x_` und sind vollständig.

## Kuschel und Gizmo

Ihnen stößt nichts zu. `forbidden` und `forbiddenRole` weisen Treffer, Fallen, Verschwinden, Umfärben, Schrumpfen, Umkippen und tiefe Stürze ab: beim Bearbeiten, beim Laden von Dateien und noch einmal beim Abspielen, auch für die Kater, die ein Schauplatz selbst zeigt, und unter jedem Namen.

## Grenzen

- Filme spielen in den Kulissen des Filmsystems, auf leeren Bühnen oder in Räumen eigener Gebiete, nicht in der laufenden Karte.
- Haltung und Mimik vorhandener Darsteller werden im Film abgelesen und stehen dann als Schlüssel da („Bewegen“, Zeile „Mimik“, siehe `werkstatt-g2.md`).
- Manche Schauplätze stellen Getragenes für sich hin, etwa Reesas Laterne. Es ist dann ein eigenes Kulissenteil und wird einzeln verschoben.
- Je Farbe gibt es eine Blende, insgesamt drei: So viele zeigt das Filmsystem.
- In gemeinsamen Missionen lösen die Regeln eigene Filme aus (an einer Stelle, nach dem Sieg, nach einem Film); die Welt ruht dabei für alle. „Beim Betreten“ läuft vor der Ankunft auf jedem Gerät für sich.
- Ton läuft nur bei Tempo 1.
- Kamerafahrten im Film sind immer weich, wie im Filmsystem; hart wird es mit einem Schnitt.

## Geprüft

- Reine Rechnung und Anwendung: `tests/editor.timeline`, `editor.animation*`, `editor.cutscene`, `pack.clips`, `pack.cutscenes`.
- Im Browser mit echter Maus und Tastatur: `npm run dev`, dann `node e2e/editor-animation.mjs [animation|spiel|schmal|film|dreh|teile|runde|einsatz]`. Die Haltungen prüft `node e2e/editor-werkstatt-g1.mjs`. Mit `BILDER=<Ordner>` entstehen Bilder zum Ansehen, ohne Teil läuft alles nacheinander.
- Abnahme Zeile für Zeile: [`abnahme/gestalten.md`](abnahme/gestalten.md), dazu `node e2e/editor-abnahme-gestalten.mjs [probe|ziehen|start|werte]`.
