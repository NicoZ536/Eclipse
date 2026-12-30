# UI-Editor, Material und Shader (Paket E6)

Drei Fenster im Bereich „Gestalten“: **Oberfläche** (`interface`), **Material** (`materials`) und **Shader** (`materials.shader`). Alles wirkt sofort im laufenden Spiel, lässt sich rückgängig machen und liegt als Abweichung im Projekt.

## Oberfläche

**Öffnen:** Umschalt+U oder das Fensterzeichen in der Werkzeugleiste. Danach gehört die Maus im Bild der Spieloberfläche.

| Was | Wie |
|---|---|
| Element wählen | im Bild anklicken; noch einmal klicken geht tiefer, Umschalt+Klick oder Escape zum Übergeordneten |
| Verschieben | ziehen, Pfeiltasten (Umschalt = 10 Punkte); rastet an Nachbarn, Mitte und Rand ein, Strg schaltet das aus, Umschalt hält die Achse |
| Größe | an den acht Griffen ziehen, Umschalt behält an den Ecken das Seitenverhältnis |
| Abstände | Zahlen im Kastenbild ziehen oder tippen |
| Farben, Schrift, Rand, Schatten, Deckkraft, Sichtbarkeit, Text | Felder darunter; der goldene Pfeil links nimmt einen Wert zurück |
| Reihenfolge | im Baum ziehen oder Pfeile im Kopf |
| Verdoppeln, entfernen | Strg+D, Entf |
| Neues | „+“: Text, Bild, Knopf mit einem Befehl des Spiels, Balken mit einem echten Wert |
| Bildschirme | „Bildschirm“: alle 37, auch Tod, Am Boden, Bossbalken, Segenswahl, Belohnung, Gespräch, jedes Haus |
| Geräte | Auswahl oben: Computer, Tablet, drei Telefone, mit Finger statt Maus und sicheren Rändern |
| Vorher | Uhrzeichen gedrückt halten |

**Reichweite.** Zu jedem Element bietet das Fenster an, was es gibt: „nur dieses“, „gleiche hier“ (im selben Fenster) und „alle gleichen“, jeweils mit der Zahl der Stellen. Die übrigen Treffer sind im Bild gestrichelt. Dazu lässt sich eine Regel auf Telefon, Finger oder Maus begrenzen.

**Reiter:** *Farben* (alle Farb- und Schriftvariablen des Spiels), *Texte* (alles, was gerade zu lesen ist, mit Suche; `{n}` steht für eine Zahl, die das Spiel einsetzt), *Prüfen* (Überlappung, abgeschnittener Text, zu kleine Schaltflächen, Kontrast, Rand, sehr kleine Schrift), *Änderungen* (alles einzeln zeigen, abschalten, löschen).

## Material

**Wählen:** Umschalt+M und ins Bild klicken; dieselbe Stelle noch einmal klicken nimmt, was dahinter liegt. Oder in der Liste, oder über die Auswahl der Hierarchie.

- **Materialien:** Vorschau „Vorher“ und „Jetzt“ am Objekt oder auf einer Kugel. Farbabgleich (Einfärbung, Helligkeit, Sättigung, Kontrast, Farbton, Deckkraft), Schraffur, ein eigenes Bild auflegen (auch per Ziehen aus dem Dateiordner), alle Werte und Texturen des Shaders, Seiten, Mischung, Drahtgitter, Tiefe. „Gilt für“ schaltet zwischen diesem Material und allen seiner Art um.
- **Verdoppeln und austauschen:** Kopie anlegen, dann in der Liste auf das Material ziehen, das sie ersetzen soll. Passt ein Material nicht zum Netz, sagt der Editor, was fehlt.
- **Bildstil:** Schraffur, Linienabstand, Tusche, Papier, Umrisse, Koronakante, Farbstimmung, Papierkorn, Leuchthof, Nebel, Himmelslicht, Nässe, Wind; für alle Gebiete oder nur für dieses. Sieben fertige Farbsätze.
- **Texturen:** Größe, Speicher, Format, Kanäle, Ebenen; als PNG sichern. Darüber die eigenen Bilder.

## Shader

Quelltext der Fläche (Fragment) und der Form (Vertex), lesbar umbrochen. Beim Tippen übersetzt die Grafikkarte den Text wirklich, mit Netz, Licht und Schatten der Szene, aber auf einem Zweitmaterial. Ins Bild kommt er erst, wenn

1. er sich übersetzen lässt (sonst steht der Fehler an der Zeile, deutsch erklärt),
2. er keine ungültigen Werte liefert (sie färbten über den Leuchthof das ganze Bild schwarz) und
3. nicht mehr als die Hälfte des Bildes schwarz würde (Strg+Enter fragt dann nach).

Bis dahin zeigt das Bild den letzten gültigen Stand. „Verwerfen“ geht zu ihm zurück, „Original“ zum Shader des Spiels. „+“ fügt Vorlagen ein.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `src/pack/shape/interface.ts`, `materials.ts` | Form, Prüfung, Stylesheet, Textmuster |
| `src/pack/view/interface.ts` | Stylesheet, Texte, eigene Elemente |
| `src/pack/view/materials.ts` und `materials/` | Anwendung vor jedem Bild · `names.ts` stabile Namen · `patch.ts` ein Material verändern und spurlos zurückgeben · `compile.ts` Probeübersetzung und Zeilenzuordnung |
| `src/editor/modules/ui-editor/` | `game.ts` Bildschirme und Geräte · `model.ts` Auswahl und Änderungen · `overlay.ts` Umriss und Maus · `selectors.ts` Merkmale · `checks.ts` Prüfungen · `panel.ts`, `fields.ts` Fenster |
| `src/editor/modules/materials/` | `game.ts` Bestand, Klickauswahl, Vorschau, Probe · `model.ts` · `panel.ts`, `style.ts`, `textures.ts`, `shader.ts` · `glsl.ts` Textarbeit |

**Oberfläche.** Gestaltung ist ein einziges Stylesheet auf Merkmale (Klasse, Fenster, Lage). Der Browser wendet es bei jedem Neuaufbau selbst an; im Bild kostet es nichts. Klassen, die einen Zustand zeigen, gelten nicht als Merkmal; der Editor lernt sie im laufenden Spiel dazu. Größen stehen in `rem` und wachsen mit dem Gerät. Beobachtet wird die Oberfläche nur, wenn es ersetzte Texte oder eigene Elemente gibt.

**Materialien** haben im Spiel keine Namen. `names.ts` leitet sie aus Merkmalen ab, die in jedem Gebiet und auf jeder Stufe gleich sind: Figuren aus ihrem Modell (`figur.guardian`), Weltstoffe aus ihrer Machart (`welt.ground`), eigene Shader aus Bezeichnern, die nur sie benutzen (`objekt.portal`). `tests/pack.materials.test.ts` schlägt an, wenn ein solcher Bezeichner aus dem Spiel verschwindet. Reglerwerte sind Uniforms ohne neue Übersetzung. Werte, die sich mehrere Materialien teilen, bekommen für das geänderte einen eigenen Behälter.

## Projektabschnitte

- `interface`: `vars`, `rules` (Merkmal → Angaben), `texts` (alter → neuer Wortlaut), `parts` (eigene Elemente), `images`
- `materials`: `style` (je Gebiet, `*` = überall), `edits` (je Material oder `art.*`), `own`, `swaps`, `images`

Geprüft wird beim Laden: Angaben können ihre Regel nicht verlassen, Adressen aus dem Netz sind verboten, Bilder nur als PNG, JPEG oder WebP im Projekt selbst.

## Grenzen

- **Shadertexte hängen an der Fassung.** Ändert das Spiel einen Shader, passt die Prüfsumme nicht mehr, und die eigene Fassung ruht. Farben und Werte gelten weiter.
- **Effekte einer Art teilen sich einen Namen:** Eine Änderung an „Flammen“ trifft alle Flammen.
- **Kein Kontrasturteil über dem Spielbild:** Was hinter einer Schrift im 3D-Bild liegt, wechselt ständig. Solche Stellen lässt die Prüfung aus und sagt es.
- **Bilder auf Flächen** werden von drei Seiten aufgelegt, weil die Netze des Spiels keine gewöhnlichen Bildkoordinaten tragen.
- **Speicher der Texturen** ist aus Größe und Format gerechnet; der Browser nennt den echten Verbrauch nicht.
- **Geräteansichten** stellen Größe, Eingabe und Ränder nach, nicht die Rechenleistung und nicht die Schriftglättung eines Telefons.
- **Umriss der Figuren, Leuchthof und Kantenlinie** gibt es je nach Qualitätsstufe nicht; dann fehlt die Stellgröße im Fenster.
- **Eigene Bilder** werden auf 1024 Punkte Kantenlänge verkleinert.
- **„Tod“** beendet die Reise wirklich, im Sandkasten. Beim nächsten Bildschirm beginnt die Szene neu.

- **Kuschel und Gizmo:** Ihre Materialien lassen sich ansehen, aber nicht ändern oder austauschen. Das prüft auch der Projektabschnitt.

## Geprüft

- `tests/pack.interface.test.ts`, `tests/pack.materials.test.ts`, `tests/editor.oberflaeche.test.ts`, dazu ein Fall in `tests/editor.core.test.ts`
- `node e2e/editor-oberflaeche-material.mjs [ui | bildschirme | geraete | material | shader | weiteres | alle]`: echte Maus und Tastatur, Wirkung an Stil und Bildpunkten des laufenden Spiels abgelesen. `BILDER=<Ordner>` legt Bilder ab. Einzelne Teile lassen sich nebeneinander starten.
- Fenster bei 250 und 320 Punkten Breite sowie bei 1366 × 768 und 1920 × 1080 angesehen

## Änderungen außerhalb der eigenen Ordner

| Datei | Änderung |
|---|---|
| `src/editor/core/fields.ts`, `ui/fieldlist.ts` | Feld kann `reset` anbieten: Abweichung gold, Knopf zurück |
| `src/editor/core/history.ts` | `dragging`: Ein Zug am Regler ist ein Schritt, gleich wie lange er dauert |
| `src/editor/shell/viewport.ts` | vier Bildgrößen mehr, darunter Hochformat; Auswahl der Bildgröße folgt Änderungen von außen |
| `src/editor/ui/editor.css` | schwebende Fenster liegen über dem Spielbild; der gewählte Reiter behält seinen Namen |
| `src/editor/main.ts` | harmloser Hinweis des Browsers (`ResizeObserver loop`) gilt nicht mehr als Fehler |
| `src/render/figures/figure.ts`, `core/blend.ts` | Figurenmaterial trägt den Namen seines Modells; ohne Wirkung im Spiel |
