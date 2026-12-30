# Audio Editor und Asset Browser (Paket E5)

Zwei Fenster des Debugging-Modus: **Klang** (`audio`) und **Dateien** (`assets`). Alles wirkt sofort im laufenden Spiel, ist rückgängig zu machen und landet im Projekt. Das normale Spiel merkt nichts davon.

## Bedienung

### Audio
Öffnen: Menü *Fenster*, Strg+P „Klang“. Der Browser gibt Ton erst nach einem Klick frei: *Ton einschalten*.

| Reiter | Was man dort tut |
|---|---|
| Klänge | Alle Einzelklänge, Dauerklänge, Atmosphären, Stücke, Akzente, Stimmen und Filmaufnahmen suchen, filtern, sortieren. Leertaste spielt und hält an. Rechts: Wellenform (Klick springt an die Stelle, Schleifenmarken ziehen), Fassungen, Einstellungen, Fundstellen im Quelltext. |
| Mischpult | Die echten Busse des Spiels mit Pegel (Fläche = Mittel, Strich = Spitze), Regler, *Stumm*, *Solo* und wirkender Absenkung; darunter die drei Verdichter. Doppelklick auf einen Regler = 0 dB. |
| Jetzt zu hören | Laufende Quellen, lauteste zuerst, mit Pegel am Ohr, Entfernung und Hörweite. *Im Bild zeigen* (Umschalt+K) zeichnet Hörweite (Kreis), Lautstärke (Scheibe) und Richtung (Strich). Rechtsklick: bearbeiten, stummschalten. |
| Protokoll | Welcher Klang wurde wodurch ausgelöst, und warum blieb einer aus (zu weit weg, kein Platz, Mindestabstand …). |
| Musik | Zustand, Stück, Schichten und Bossphase von Hand wählen; *Gefahr* schickt einen Wert durch die echten Schwellen; Akzente anspielen. *Automatisch* gibt alles an das Spiel zurück. |
| Räume & Absenkung | Dreieck am Raum: hineinklatschen und den Hall behalten. Nachhallzeit, erste Reflexion und Pegel ändern. Dreieck an der Absenkung: auslösen. |
| Hinweise | Aus Messungen: übersteuert, doppelt, sehr laut, leise aufgenommen, nie benutzt, noch nicht gehört. *Alle Dateien neu messen* rechnet jede Datei nach und findet auch ähnlich klingende. |

Je Klang einstellbar: Lautstärke, Tonhöhe, Streuung von Ton und Pegel, Bus, Hörweite, Wiederholung, Schleife mit Anfang und Ende. Ersetzen durch eigene Datei (Knopf oder Datei auf den Eintrag ziehen) oder anderen Klang; die eigene Datei wird gemessen und auf die Lautstärke des Originals gebracht. *Wie im Spiel* nimmt alles an einem Klang zurück.

Die Aufnahmen von Kuschel und Gizmo (`cat_*`) lassen sich anhören und in der Lautstärke ändern, aber nicht austauschen oder weglassen. Das prüft auch der Projektabschnitt selbst.

### Dateien
Links Arten und Favoriten (schmal: Auswahlliste), in der Mitte Kacheln oder Liste, rechts Vorschau und Angaben. Suche über Namen, Kennung und Pfad; Filter für unbenutzte und ausgetauschte Dateien.

- **Namen:** Bauteile, Symbole, Effekte und Klänge tragen deutsche Namen, die Kennung steht darunter; die Suche findet beides (`labels.ts`, `audio/names.ts`).
- **Gesperrt:** Private Aufnahmen (`public/andenken`) stehen ganz am Ende und nur als Schloss. Der Editor zeigt sie nicht, tauscht sie nicht, gibt sie nicht aus; der Abschnitt `assets` lehnt solche Pfade ab.
- **Vorschau:** Modelle ziehen zum Drehen, Rad zum Nähern, Drahtgitter, Knochen, Bewegungen; *Im Spiel* (mit Stich und Linien) oder rohe *Datei*. Klänge mit Wellenform, Schriften mit Probetext.
- **Angaben:** Größe roh und übertragen, Maße, Dreiecke, Länge, Lautheit; Verwendung mit Datei und Zeile. Klick auf eine Quelltextdatei zeigt umgekehrt, was sie benutzt.
- **Ersetzen:** *Eigene Datei …*, *Andere aus dem Spiel …* oder Datei auf die Vorschau ziehen. *Original zurück* stellt sie wieder her.
- **Einführen:** Knopf oder Dateien in das Fenster ziehen. Bilder PNG, JPG, WebP, SVG; Klänge WAV, MP3, OGG, M4A; Modelle GLB; Schriften WOFF2. Höchstens 24 MB je Datei.
- **GLB:** Ein Dialog zeigt das umgerechnete Modell vor dem Einsetzen und lässt es drehen. Figuren übernehmen Knochen und Bewegungen des bisherigen Modells; am besten passt dieselbe Grundhaltung.
- **In die Szene:** Kachel ins Bild ziehen oder *In die Szene stellen* (Kontextmenü, rechte Spalte; bei Requisiten, Figuren und Modellen auch Doppelklick). Es entsteht ein Objekt des Projekts: gewählt, ein Schritt im Verlauf, nach Neustart und Neuladen wieder da. Was nicht bleiben kann, sagt das und nennt den Weg, der bleibt.

## Aufbau

| Ort | Aufgabe |
|---|---|
| `src/pack/shape/sounds.ts`, `assets.ts` | Form, Prüfung und Grenzen beider Abschnitte, dazu `neededFiles`, `splitAsset`, `joinAsset` |
| `src/pack/view/sounds.ts`, `sound/engine.ts` | Wendet Klang an; nur `engine.ts` kennt private Teile der Klangausgabe |
| `src/pack/view/assets.ts` | Tauscht Bilder, Schriften, Modelle |
| `src/pack/files.ts` | `packFiles`: Kennung einer eingeführten Datei → Adresse |
| `src/editor/modules/audio/` | Fenster; `game.ts` und `game/` laufen in der Spielseite; `measure.ts` misst nach BS.1770 |
| `src/editor/modules/assets/` | Fenster; `check.ts` erkennt und prüft Dateien, `store.ts` Ablage, `game/convert.ts` GLB → Spielformat, `game/viewer.ts` Vorschau |
| `tools/editor/verzeichnis.ts` | Verzeichnis aller Dateien, Fundstellen und Messwerte als `virtual:editor-verzeichnis`, nur im Dev-Server und im Bau des Editors |

### Eingriffe im Spielcode
Ohne Paket leer und ohne Wirkung: `src/core/swap.ts` (Umleitung, leere Tabelle), abgefragt in `audio/address.ts` und `render/imported/loader.ts`; `Cue.range` in `audio/desk.ts` und `player.ts`; `SWAYS`/`swayOf` in `audio/mix.ts`; `forgetImported` und `forgetFigures` in `render/`. Der ausgelieferte Spielcode wächst dadurch um 206 Byte. `tools/modelle/schreiben.ts` schreibt ohne Nodes `Buffer`, damit der Editor es im Browser nutzen kann; die Bytes bleiben gleich.

### Inhaltsrichtlinie
Der Dienst erlaubt weder WebAssembly noch Schriften als `blob:`, und das bleibt so. Eingeführte Schriften liegen darum als `data:` vor, und `game/simplify.ts` vereinfacht Netze in reinem TypeScript.

## Projektabschnitte

**`sounds`**
```ts
{ sounds: { slam: { db: -3, pitch: 2, sway: { pitch: 0, db: 0 }, bus: 'danger', range: 40, repeat: 2, files: [{ ref: 'asset:k3f…', lufs: -14, dur: 1.2 }] },
            'musik/woods': { loop: true, from: 2, to: 60 }, 'laut/talla/happy': { db: 2 }, 'film/k_woods_1': {} },
  buses: { music: -6 }, rooms: { halle: { length: 1.5, pre: 20, db: 2 } }, ducks: { parry: { db: { music: -12 }, hold: 0.4 } }, dynamics: { rest: { threshold: -24 } } }
```
**`assets`**
```ts
{ files: { 'k3f…': { name, kind: 'image' | 'sound' | 'model' | 'font', mime, ext, bytes, parts: ['k3f…', 'k3f…-1'], info } },
  swaps: { 'src/render/imported/data/lost.bin': 'asset:…', 'public/icons/emblem.svg': 'public/icons/anderes.svg' } }
```
Die Bytes liegen als Dokumente der Art `asset` in der Ablage (Base64, höchstens 2,9 MB je Dokument, größere Dateien in mehreren `parts`). Klangdateien tauscht nur `sounds`, weil dort Lautheit und Schleife mitzählen.

### Einspielen (E9)
```ts
const { files, missing } = neededFiles(project.sections);        // nur wirklich Benutztes, auch Verweise anderer Abschnitte
for (const f of files) { const bytes = joinAsset(await Promise.all(f.docs.map(load))); /* ablegen als <id>.<ext> */ }
// im Spiel, vor oder nach dem Anwenden der Abschnitte:
packFiles.set(f.id, adresse);
```
`missing` nennt Verweise ohne Datei samt Verwendung. Kommt eine Adresse erst später, wenden sich beide Abschnitte von selbst neu an.

### Ziehen in andere Fenster
`src/editor/modules/assets/transfer.ts`, MIME-Art `application/x-eclipse-asset`, Inhalt `{ "v": 1, "items": [{ "kind", "ref", "name", "height"? }] }`. `kind`: `image` `sound` `model` `font` `prop` `figure` `clip` `sprite` `soundname`. `ref`: Projektpfad, `asset:<Kennung>` oder Kennung des Bauteils. `text/plain` trägt nur die Verweise.
```ts
acceptAssets(el, { accept: (i) => i.kind === 'image', drop: ([i]) => feld.set(i.ref), files: (f) => … });   // Ziel
el.ondragstart = (e) => writeAssets(e.dataTransfer!, [{ kind: 'prop', ref: 'campfire', name: 'Lagerfeuer' }]); // Quelle
```
Textfelder des Inspektors nehmen Verweise ohne weiteres Zutun an.

### Dauerhaft platzieren (E1)
Ablegen im Bild, *In die Szene stellen* und der Befehl `assets.place` gehen denselben Weg: `placeAsset` in `place.ts` fragt die mit `onPlaceAsset((ctx, item, at) => ref | null)` angemeldeten Stellen. Der Szenen-Editor antwortet in `modules/scene/place.ts`.

| Aus „Dateien“ | Auf der Karte |
|---|---|
| Requisite | Requisite mit dem Platzbedarf ihrer Art |
| Gegner, auch Bosse | Spawnpunkt für einen Gegner, Level des Gebiets |
| Begleiter, Beschworene | leben bis zum Neustart, wie im KI-Fenster; der Editor sagt es |
| Dauerklang (Datei oder Name) | Klangquelle, durchgehend |
| Kurzer Klang | Klangquelle, alle 6 s; *Alle* im Inspektor ändert den Abstand |
| Eigener Klang | Klangquelle, durchgehend, auf seine gemessene Lautheit gebracht |
| Partikelbild Flamme, Stern, Rauch, Asche, Glühen, Blatt, weicher Schein, Blase | Partikelquelle passender Art; die übrigen Bilder gehören zu Angriffen und werden mit Begründung abgelehnt |
| Eigenes Modell (GLB) | Grundkörper der Form *Eigenes Modell* in der Größe der Datei; hält Figuren als Quader auf |
| Modelldatei des Spiels ohne Requisite (Waffe, Gerät) | ebenso, ohne Kopie der Datei |
| Bild | liegt auf dem Material unter dem Zeiger (Abschnitt `materials`), ein Schritt im Verlauf |
| Effekt (`fx:`) | erscheint einmal; der Hinweis nennt Partikelquelle und Skript-Baustein als Weg, der bleibt |
| Musik, Atmosphäre, Stimme, Schrift, Bewegung, Teile benutzbarer Dinge | werden mit Begründung abgelehnt |

Eine GLB wird beim Aufstellen in das Format des Spiels umgerechnet und als zweite Datei „… (aufgestellt)“ abgelegt; Rückgängig nimmt beide zugleich fort. Maße außerhalb von 5 cm bis 60 m gelten als fremdes Maß und kommen auf 2 m. Dateien, die nur auf der Karte stehen, kommen über `neededFiles` ins Inhaltspaket.

Ziele heute: Zeitleisten von Film und Animation (Klang, Effekt, Requisite, Figur), Materialfenster und Flächen der Szene (Bild), Spieloberfläche im Bearbeiten-Betrieb (Bild).

Lautstärke und Schleifenpunkte gelten sofort auch für Dauerklänge, die gerade laufen (`Grip.follow`). Anderer Bus und andere Aufnahme lassen sie neu beginnen.

## Grenzen
- Im Programm gezeichnete Symbole und Texturen haben keine Datei und lassen sich hier ansehen, nicht ersetzen (Materialien und Oberfläche: E6). Im Programm gebaute Requisiten ebenso.
- Tonhöhe wirkt bei Einzel- und Dauerklängen, nicht bei Musikstücken in Schichten.
- GLB: Texturen werden zu höchstens 20 Farbflächen, wie der Stil es verlangt; Bewegungen und Knochen der Datei zählen nicht. Netze mit Draco- oder Meshopt-Kompression werden abgelehnt.
- Der Austausch eines Modells baut die Szene neu auf.
- Stumm, Solo, gewählter Hall und Musikzustand dienen nur dem Prüfen und werden nicht gespeichert.

## Geprüft
- `tests/pack.sounds.test.ts`, `pack.assets.test.ts`, `editor.klang.test.ts`, `editor.dateien.test.ts`, `editor.verzeichnis.test.ts`: Prüfung, Grenzen, Anwenden und Zurücknehmen, Zerlegen, Messung gegen Referenzwerte, Erkennung und Ablehnung, Umrechnung. Benennt jemand private Teile der Klangausgabe um, schlägt `pack.sounds.test.ts` an.
- `node e2e/editor-klang-assets.mjs [teil …]` bei laufendem `npm run dev`: bedient beide Fenster mit Maus und Tastatur und misst die Wirkung im laufenden Spiel. Teile: `klang austausch schleife pult quellen musik raum dateien modell ziehen schmal`. Je Teil rund eine Minute; `BILDER=<Ordner>` legt Bilder ab.
- `node e2e/editor-klang-assets-bau.mjs` nach `npm run build && npm run server:build`: Schrift, Bild, Klang und GLB im fertigen Bau hinter dem örtlichen Dienst, ohne Verstoß gegen dessen Inhaltsrichtlinie.
