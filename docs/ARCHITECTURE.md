# Architektur – ROGUE DUO: ECLIPSE

Browserspiel (TypeScript, Three.js/WebGL2, Vite). Solo rechnet der Browser allein. Räume für bis zu vier Spieler rechnet der Spielserver mit derselben Simulation; die Browser sind dort alle Gäste und sprechen über eine WebSocket-Verbindung mit ihm. Derselbe Dienst (`server/`, Node ohne DOM) liefert die Seite aus und führt Konten und Spielstände; im Browser stehen dafür `src/app/account.ts` (Anmeldung und Abgleich) und `src/net/api.ts`. Ohne erreichbaren Dienst gilt das Konto als nicht verfügbar, Solo läuft unverändert. Festlegungen: `docs/SERVER.md`.

```
Eingabe ─▶ PlayerInput ─▶ World.step (60 Hz, src/sim) ─▶ WorldState + SimEvent[] ─▶ Rendering · Audio · UI
                              ▲                               │
                      Netz-Client-Eingaben             Netz-Snapshots (Server ▶ alle)
Spielstand (src/meta) ─ buildSetup ─▶ PlayerSetup ─▶ World    runEnd ─ applyRunResult ─▶ Spielstand
```

| Schicht | Ordner | Regel |
|---|---|---|
| Verträge | `src/contracts` | Alle geteilten Typen und IDs. Nur additiv ändern. |
| Simulation | `src/sim` | Kein DOM, kein Three.js, kein `Math.random`/`Date`. Deterministisch über `w.rng`. Im Raum gilt allein die Welt des Servers. |
| Inhalte | `src/data` | Definitionen, registriert über `src/sim/registry.ts`, geladen durch `src/sim/content.ts`. |
| Spielstand | `src/meta` | Reine Funktionen auf `ProfileSave`. Die Simulation kennt den Spielstand nicht. |
| Darstellung | `src/render` | Liest nur `WorldState`/`SimEvent`, verändert nie die Simulation, liest nie `actor.mem`. |
| Oberfläche | `src/ui`, `src/input` | Zugriff nur über `AppApi`, `RenderApi`, `InputApi`, `AudioApi`. |
| Netz | `src/net` | Protokoll, Abgleich und Vorhersage, `RoomClient` (Verbindung des Browsers). Repliziert `WorldState` ohne `mem`. |
| Spielserver | `server` | `rooms`: Räume, Takt, Plätze, Abrechnung. `socket.ts`: WebSocket. Konten und Spielstände nur über `rooms/backend.ts`; im Dienst erfüllt das `rooms/service.ts`. |
| App | `src/app` | Einziger Ort, der alle Teile verbindet. |

## Entscheidungen
- **Eine Aktionslogik für alle.** Spieler, Begleiter, Gegner und Bosse schreiben eine `Intent`; Angriffe sind immer `AbilityDef`. Telegraphen entstehen aus `actor.action` + `AbilityDef.telegraph` und benötigen keine eigenen Netzdaten.
- **Effektmodule** (`EffectDef`) tragen das Verhalten von Talenten, Legendären, Segen und Heiligtum. Gegenstände und Talente verweisen nur per ID.
- **Man stößt nur an, wo man etwas sieht.** `PropPlacement.collide` ist der Platzbedarf beim Aufstellen; die festen Körper (Kreise und Kapseln in `src/data/colliders.ts`) leitet `tools/colliders.ts` aus den Modellen ab, `src/sim/colliders.ts` stellt sie bereit. Bewuchs und Flaches (`SOFT` in `environment/cover.ts`) sperrt nie, Bögen und Palisaden (`OPENWORK` in `gen/canvas.ts`) nur an ihren Pfeilern. Kartenränder schließt zuletzt `borders/seal.ts`. Nach Änderungen an einem Modell die Tabelle neu erzeugen; `tests/world.colliders.test.ts` wacht darüber.
- **Karte statt Kartendaten:** `generateLevel(MapSpec)` ist deterministisch, über das Netz geht nur `MapSpec`.
- **Einheiten:** Meter, Sekunden, Radiant. Vorwärts = `(sin f, cos f)`; Modelle blicken nach +Z. Boden liegt bei y = 0, Höhen sind rein optisch.
- **`actor.mem`, `zone.mem`, `projectile.mem`** sind privat und werden nicht synchronisiert. Was der Client sehen muss, gehört in Vertragsfelder oder ein `SimEvent`.
- **Fortschritt im Koop:** Charakter, Ausrüstung, Beute, Ressourcen und Geschichte gehören jedem Spieler selbst. Region und Schwierigkeitsgrad wählt die Raumleitung, die sichtbare Heimatbasis ist die ihre. Belohnungen bucht der Server, der Browser holt den Stand danach ab. Beute ist je Spieler getrennt.
- **3D-Modelle sind prozedural** (kein Lizenzrisiko, wenige Kilobyte Download).

## Bildstil: handkolorierter Kupferstich (Vorgabe des Auftraggebers)
**Verbindlich: `docs/GRAFIKSTIL.md` (Vorgabe) und `docs/GRAFIKSTIL-UMSETZUNG.md` (Zuordnung, feste Werte). Sie gehen den folgenden Kurzregeln vor.**
3D, aber wie gezeichnet. Tonwerte entstehen aus Tuschelinien, nicht aus Verläufen.
- Alle Oberflächen nutzen `src/render/style/engraving.ts` (`engravedMaterial`, `engrave`, `outlineMaterial`, `addOutlineNormals`). Linien hängen am Objekt bzw. an der Welt und sind in der Dichte stabilisiert.
- Albedo hell und entsättigt anlegen (Pergament, Knochen, verwaschene Tinte, Moosgrau); die Dunkelheit liefert die Schraffur. Zu dunkle Grundfarben verschlucken die Linien.
- Kräftige Farbe nur als Bedeutungsträger nach der Farbtabelle der Vorgabe; Rot nur für gegnerische Angriffe. Magie und Feuer leuchten emissiv und unschraffiert.
- Boden ruhiger (`hatch` ≈ 0.4–0.6), Figuren voll schraffiert mit Umriss: Lesbarkeit im Kampf geht vor.
- UI im selben Geist: gestochene Rahmen, Strichicons, alte Landkarte.

## Effekte und Bossbewegung
Reagieren nur auf `SimEvent` und Zustand. Geführt wird immer von der Simulation: Bewegungen laufen über `u` (0–1 Ausholen, 1–2 Schlag, 2–3 Erholung), die Berührung liegt bei `CONTACT` in `figures/anim/timing.ts`.

| Ort in `src/render` | Aufgabe |
|---|---|
| `fx/recipes/bossesA.ts`, `bossesB.ts` | Effekte je Bossfähigkeit (Hirsch, Wächter, Orakel; Aschefürst, Herz) |
| `fx/recipes/hits.ts`, `casts.ts`, `named.ts`, `status.ts`, `moments.ts` | Treffer, Fähigkeiten, Zustände, besondere Augenblicke |
| `fx/forms.ts`, `solids.ts`, `bossShapes.ts` | gezeichnete Körper aus festem Vorrat: große Formen, Brocken und Splitter |
| `fx/zonesRelease.ts`, `zonesForms.ts` | Auslösen einer Fläche in ihrem Stoff, Dornen und anderer Bewuchs |
| `figures/models/bosses_*_moves.ts`, `*_clips.ts`, `bosses_gesture.ts` | Bewegungen der Bosse, Gesten im Stehen |

- **Folgeeffekte an die Aktion binden:** `st.at(st.during(a), zeit, …)`, `st.beats` oder `pulse`, nie freie Verzögerungen. So folgen sie Verlangsamung und Tempo, und nach einem Abbruch entsteht nichts mehr.
- **Vorrat:** Alle Körper, Spuren und Teilchen kommen aus festen Puffern (`FxPool`, `Forms`), Shader werden beim Laden vorgewärmt. Auf niedriger Stufe leben Bodenspuren kürzer, damit der kleinere Vorrat reicht.
- Prüfung: `tests/bosses.a.test.ts`, `bosses.b.test.ts`, `figures.bosses.test.ts`, `render.fx.test.ts`.

## Audio
Reagiert nur auf `SimEvent` und Zustand (`AudioApi`), verändert nie die Simulation. Leitlinie: `docs/SOUNDDESIGN.md`. Herkunft und Besetzung: `docs/AUDIO.md`, Musik: `docs/MUSIK.md`.

**Regie** sagt, was klingen soll, und kennt weder AudioContext noch Dateien. **Maschine** sorgt dafür, dass es klingt.
| Datei in `src/audio` | Aufgabe |
|---|---|
| `desk.ts` | die Schnittstelle dazwischen: `Cue`, `LoopCue`, `Scene`, `Desk`, `Part` |
| `combat.ts` | Kampf: ordnet die Teile unten, meldet den Bedarf an Klängen |
| `danger.ts` | Gefahrensprache: Zeichen je Angriff, „jetzt“ endet auf dem Wirken; Wesen beim Ausholen |
| `hits.ts`, `kits.ts`, `self.ts` | eigene und fremde Treffer in Schichten; Fähigkeiten; eigene Lage (Leben, Ausdauer, Parade, Bereitschaft) |
| `foes.ts`, `shots.ts`, `zones.ts`, `bossClock.ts`, `bossBody.ts` | Gegner; Geschosse; Flächen; Auftritt, Kanäle, Schadensfenster und Tod der Bosse; ihr Atem, Knien und Schmerz |
| `world.ts` (+ `worldCues`) | Welt: fügt die Teile unten zusammen; Tore, Ereignisse, Arena, Oberfläche |
| `sources.ts`, `hub.ts` | Dauerquellen aus der Karte: gebündelte Requisiten, Ufer, Gebäude je Ausbaustufe |
| `scatter.ts` | Zufallsklänge nah/mittel/fern, Wetter, Raumzeichen, Bossnähe, Finsternis |
| `steps.ts`, `finds.ts` | Schritte aus drei Schichten; Beute und Truhen |
| `score.ts` (+ `music`), `utter.ts` | Musikzustand als reiner Automat, Stücke; Laute der Personen |
| `Audio.ts` | Kontext, Freischaltung, Rückkehr nach Anruf und Hintergrund, Reihenfolge je Bild |
| `mixer.ts`, `ducking.ts` | Busse, Verdichter, Begrenzer, Kappung; Absenktabelle |
| `player.ts`, `voices.ts`, `mix.ts`, `space.ts`, `tuning.ts` | Einzelklänge: Plätze je Gruppe, Bündelung, Pegel, Entfernung; Töne auf die Tonart der Musik gestimmt |
| `loops.ts`, `occlusion.ts` | Dauerquellen mit fester Höchstzahl; Verdeckung durch Mauern und Tore |
| `rooms.ts`, `reverb.ts`, `mood.ts` | Raumklasse aus der Karte, gerechneter Hall, Weltpegel nach Gefahr |
| `bank.ts`, `sounds.ts`, `preload.ts` | Speicher je Posten, Abruf und Dekodierung; Ladeplan je Lage, erster Kampf zuerst |
| `decks.ts`, `track.ts` | Musik in Abschnitten von 3 s, Schichten, Sprung auf die Eins; Weltgrund gestreamt |
| `manifest.ts`, `synth.ts` | erzeugtes Verzeichnis; prozeduraler Ersatz |

**Weiterbauen.** Jeder Block bleibt in seinen Dateien; ein weiterer Teil ist eine Klasse mit `Part` in der Liste `parts` in `Audio.ts`.
- **Kampf (Block B), `combat.ts`:** `handle(e, g, desk)` je Ereignis, `update(scene, desk)` je Bild. `desk.play({ name, bus, prio, at?, when? })` plant auf der Uhr des Kontexts, `desk.loop(id, …)` hält Zonen und Geschosse (in jedem Bild wünschen, sonst blenden sie aus), `desk.duck.trigger('danger')` und `release` senken ab. Warnungen gehören auf den Bus `danger`: eigene Plätze, nie Hall.
- **Welt (Block C), `world.ts`:** dieselben Wege mit Bus `world` (Schritte, Beute, Tore) oder `air` (Betten, Zufall, Dauerquellen; Regler „Umgebung“). `scene.mood.level` (nah, mittel, fern, Grund, Quelle, je 0..1) gibt die Lautstärke der Lage, `scene.room` die Raumklasse. Neue Requisite mit Klang: `PROP_SOUND` in `sources.ts`; neues `fx`: `WORLD_FX`; neuer Name der Oberfläche: `AudioApi.ui` und `UI_SOUND`, was danach folgt, in `UI_NEXT`. Was im Kampf erklingen kann, muss in `wants` stehen (der Test „liegt schon bereit“ läuft jede Karte ab). Seltenes meldet sich mit `desk.ready(name)` an und spielt erst, wenn es da ist. Gefahr, Eigenes und Boss werden nie verdeckt.
- **Musik (Block D), `score.ts`:** `Score.update(eingabe)` liefert Stück, Abschnitt, Stufe; Akzente reiht `accents.ts` ein, sie laufen auf dem Bus `score` (höchstens einer). `SliceTrack.nextMark(raster, vorlauf)` und `jump` treffen Schläge und Takte aus `PIECES[…].beats` und `bars`.
- **Alle:** Ein neuer Auslöser streicht seinen Namen aus `tools/audio/offen.json` (der Test verlangt genaue Übereinstimmung) und trägt ihn, falls er im Kampf bereitliegen muss, in `wants` ein. Lautstärke steht als `rel_db` in der Liste, nicht im Code; `db` am Auftrag verschiebt nur für den Anlass.

**Regeln**
- **Ruckelfrei:** Bei Gefahr oder Boss wird nichts vorgeladen oder gerechnet. Bossklänge kommen mit dem letzten gebrochenen Siegel. Fehlt im Kampf etwas, holt es das Netz einzeln, dekodiert wird nach dem Kampf. Der Bedarf des ersten Kampfes lädt schon in der Basis, was die Lage verlangt (`wants`), weicht nie. Hält die Welt an (`focus`), ruht die Kampfregie und beginnt danach aus dem Zustand neu. Dekodiert wird neben dem Hauptfaden, höchstens vier Dateien zugleich; der Hall entsteht nur bei einer neuen Karte und außerhalb des Kampfes. Ausnahmen: Musikabschnitte und Zurufe, außerdem die ersten 8 s nach einem Beitritt mitten im Kampf.
- **Speicher:** höchstens 60 MB dekodiert, je Posten ein Deckel (`CAPS`), `audio.bytes()` zeigt den Stand.
- **Pegel:** 0 dB ist der eigene leichte Treffer, −20 LUFS am Ausgang bei Standardreglern. `messen.py` misst jede Datei, das Spiel rechnet daraus die Verstärkung.
- **Plätze:** Fremdes verdrängt nie Eigenes oder Gefahr; in den ersten 80 ms weicht nichts.
- **Laute (`utter.ts`):** Jede Zeile löst genau einen wortlosen Laut aus, Person aus `who` oder dem Handelnden, Stimmung aus `tone`. Immer nur eine Stimme: Gespräch vor Boss vor Begleiter; der jüngste Bosslaut wartet bis zu 2 s. Besetzung und Pegel: `docs/AUDIO.md`.
- **iOS:** Audio-Elemente brauchen je eine Geste, darum zwei feste je Spur. Der Weltgrund überblendet sich selbst (MP3-Lücke bei `el.loop`), der MP3-Vorlauf wird beim Abspielen übersprungen.
- **Prüfen:** `npx vitest run tests/audio`, `node e2e/audio.mjs` (Messstand: spielt Kämpfe offline durch das Mischpult und prüft die Kennzahlen aus `SOUNDDESIGN.md`, 10; einige Minuten, `--handy` für die Ausgabe Handy, einzelne Punkte als Argument), `node e2e/audio.spiel.mjs` (im echten Spiel: Menü, Basis, je Gebiet ein Kampf, ein Boss; Konsole, fehlende Dateien, Speicher je Posten), `node e2e/audio.welt.mjs` (im echten Spiel: Klick bis Ton, Rechenzeit, Dekodieren im Kampf, rund zwei Minuten), `node tests/audio.browser.mjs` (Freischaltung).

## Selbstaktualisierung
Der gebaute Client sieht alle 5 Minuten und beim Zurückkehren auf die Seite nach, ob eine neue Fassung veröffentlicht ist (`src/app/update.ts`; Kennung = Dateinamen von Programm und Gestaltung in `index.html`). Im Spiel, auch in der Basis, erscheint nur ein Hinweis am oberen Rand (`src/ui/updateSign.ts`). Heruntergeladen und nach dem Sichern neu geladen wird ausschließlich im Hauptmenü (`App.inMenu`: kein Fenster offen, kein Koop). Im Entwicklungsserver ist das aus. Prüfung: `tests/app.update.test.ts`, `node e2e/update.mjs <Wurzel mit Eclipse/> <Ordner der neuen Fassung> [Bilderordner]`.

**Patchnotes:** Jede veröffentlichte Fassung bekommt oben in `src/data/patchnotes.ts` einen Eintrag (fortlaufende Nummer, Datum, ein bis fünf kurze Sätze aus Sicht des Spielers). Nach dem Update öffnet `src/ui/panels/news.ts` auf dem Titelbild einmal, was seit `settings.notesSeen` dazukam; alle stehen in den Einstellungen.

**Höhe der Spielfläche:** Vom Home-Bildschirm gestartet meldet iOS anfangs zu wenig Höhe. `src/input/viewport.ts` gleicht sie mit dem Bildschirm ab (`--app-h`); wer Maße braucht, nimmt `viewH()` statt `innerHeight`.

## Leistungsregeln
Ziel ist das iPhone mit 120 Hz: 8,3 ms je Bild für alles, auf Dauer ohne Erwärmung. Gespart wird nur, was niemand sieht; Auflösung, Teilchen, Schatten und Effektdauer bleiben.
- **Je Bild nichts anlegen.** Listen, Vektoren und Einträge werden geliehen und zurückgegeben (`LightPool`, `fx/pool.ts`, `sim/spatial.ts`). Längen rechnet `hypot` aus `core/math.ts`, nicht `Math.hypot`: schneller und überall bitgleich.
- **Hochladen vor dem Zeichnen** (`uploadEarly`): Ein Upload zwischen zwei Zeichenaufrufen zerlegt auf kachelnden Chips den Durchgang. `installShadowPass` steht immer vor `installShadowOnly`.
- **Netze sitzen eng.** Durchscheinendes kostet je gerechnetem Bildpunkt, auch wo nichts zu sehen ist. Neue Effekte bekommen die Form dessen, was sie zeigen; leere Felder fallen schon im Eckpunkt weg (Nebel in `weather.ts`). Messen: `node src/render/dev/deckung.mjs`. Wer den Sprite-Atlas ändert, misst `SPRITE_HULL` neu aus (`tests/render.atlas.test.ts` erinnert daran).
- **Shader:** Abfrage vor Aufwand, Ableitungen (`fwidth`) vor der Verzweigung. Eingriffe in die Bausteine von Three.js stehen nur in `core/lightChunks.ts` und brechen bei einer fremden Fassung mit Meldung ab.
- **Ruhendes gebündelt:** Gelände und Flüssigkeit je Stoff ein Netz (`TileSheet`), Dinge in Stapeln (`Sieve`). Geprüft wird nur bei neuer Kameralage, hochgeladen nur eine geänderte Auswahl. Schattenwerfer entfallen, wenn ihr Schatten das Bild nicht erreicht.
- **Nur zeichnen, was ins Bild ragt:** Bewuchs wird je Pflanze gewählt (`core/heldView.ts`), mit einem Meter Vorrat und erst nach dieser Strecke neu: So fehlt am Rand nie etwas und nichts pumpt. Gelände und Wasser prüfen je Kachel vier Felder (`Tile.split`; feiner spart kaum mehr, lädt aber doppelt so oft hoch), Schattenwerfer des Geländes nur, wenn ihr Schatten das Bild erreicht. `tests/render.visible.test.ts` wacht darüber, auch nach dem Vorwärmen.
- **Gemessen und verworfen:** weitere Detailstufen für Requisiten (Raster 3 cm, gut ein Bildpunkt am PC: 4 % der Dreiecke), engere Kästen statt Hüllkugeln (1 bis 2 %), große Modelle in Stücken (rund 10 % der Requisiten, dafür ein Fünftel bis ein Drittel mehr Abschnitte im Mehrfachaufruf), Verdeckungsprüfung (Verdecktes meist unter 15 %). Nachmessen: `node src/render/dev/zeichenlast.mjs --geraet handy|pc [--lauf]`.
- **Oberfläche:** erst messen (`HudPart.measured`), dann schreiben; je Bild nur über `setText`, `setFlag`, `setPlace` und Verwandte. Bewegtes bekommt eine eigene, knapp sitzende Ebene, nie eine in Bildschirmgröße. `updateSettings(fn, true)` für Einträge, die weder Bild noch Ton betreffen.
- **Schweres vorher:** Karten, Wegenetz und Requisiten entstehen in Helfern, Figuren im Stillstand am Feuer. Im Kampf wird nichts zum ersten Mal gebaut oder übersetzt.
- **120 Hz nur für die Welt:** Was nicht an ihr klebt (Leisten, Minimap, Tasten, `Audio.update`, Verdeckungsprüfung), läuft höchstens 60-mal je Sekunde. Die Minimap zeichnet nur, wenn sich ihre Kennzahl ändert; wer dort Neues zeigt, nimmt es in `stamp` auf.
- **Feststehendes einmal drucken:** Das Papierkorn liegt in `Post.grain`, neu nur bei neuer Bildgröße. Drehwinkel der Bodenmuster und Formwerte der Zonen stehen fertig in Farbfeldern und Eckpunkten.
- **Prüfen:** Bildvergleich `src/render/dev/vergleich.mjs` und `.py` (p99.9 höchstens 3 von 255, Größeres ansehen und begründen), Zählwerte statt Uhrzeit, Dauerlauf statt Einzelbild.

## Auflösung und Ruckler
- **Bildtakt** (`Pacer` in `src/render/pacing.ts`): Der Browser ruft im Takt der Anzeige, auf dem iPhone 120-mal je Sekunde. Sind 120 nicht zu halten, wird gleichmäßig jeder zweite Takt gezeichnet, statt zwischen 8 und 17 ms zu wechseln; auf 60- und 90-Hz-Anzeigen fällt nie ein Takt aus. Zurück geht es nur außerhalb des Kampfs: zwei Sekunden, nachdem ein zu schwerer Kampf vorbei ist; reicht es auch in Ruhe nicht, nach 20 s und nach jedem Fehlversuch nach doppelt so langer Zeit. Kämpfe verlängern diese Wartezeit nie, sonst liefe nach mehreren Kämpfen auch die Ruhe im halben Takt. Die Schrittweite folgt den Takten (`RenderApi.pace`). Der Regler für die Schärfe sieht nur gezeichnete Bilder und hat 60 zum Ziel.
- **Volle Schärfe ist der Normalfall** (`Governor` in `src/render/quality.ts`). Gesenkt wird nur bei anhaltender Grafiklast (vier schlechte Sekunden in Folge, die langsamsten Bilder jeder Sekunde zählen nicht), in höchstens drei Schritten von rund 8 %, nie unter drei Viertel. Jede Senkung ist ein Versuch unter drei Sekunden: Wird das Bild nicht flüssig, kommt die volle Schärfe zurück, und der nächste Versuch wartet 60 s, dann doppelt so lange. Bremst nach der Messung die eigene Rechenzeit (`RenderApi.load`), entscheidet ebenfalls der Versuch: Safari hält das Skript an, wenn die Grafikeinheit nicht nachkommt, und das Warten steckt dann in der Rechenzeit. Eine tiefere Stufe folgt daraus nie. Auch wer zehn Sekunden knapp unter 60 bleibt, bekommt einen Versuch. Bei offenem Fenster und Pause ruht die Messung (`RenderApi.calm`).
- **Zurück** geht es nach drei guten Sekunden. Wird dieselbe Senkung binnen 90 s wieder nötig (Kampf, Ruhe, Kampf), bleibt sie länger stehen, statt zu pumpen. Endet ein Kampf, beginnt ein neuer Versuch nach einer Sekunde, gleich wie lange die Wartezeit noch liefe: Was im Kampf nicht half, sagt nichts über die Ruhe. Ein Kartenwechsel setzt die Wartezeiten zurück.
- **Gleichmäßige 30 Bilder** sind meist der Stromsparmodus des iPhones, können aber auch Grafiklast sein: Bei 60 Hz erscheint jede Last zwischen 17 und 33 ms so. Nach einem vergeblichen Versuch gilt der Takt als Ziel, bis Bilder schneller kommen oder ein späterer Versuch hilft. Eine tiefere Stufe folgt daraus nie. Handys zeichnen so lange höchstens mit 7/8 der Schärfe (`Governor.cool`), damit ein warmes Gerät abkühlen kann, und nach dem Ende der Bremse noch eine Minute mit 7/8 und 60 Bildern.
- **60 Bilder** genügen hinter offenen Fenstern und auf Wunsch (Einstellung „Bildrate“, `SettingsSave.frameRate`).
- **Leistungsbericht** (`src/render/trace.ts`, `RenderApi.report`): zehn Minuten Verlauf je Sekunde, in den Einstellungen unter „Bild“ zu kopieren. Er verlässt das Gerät nur so. Die Grafikzeit wird nur gemessen, wenn das Bild ohnehin stockt.
- **Stufen** wechseln beim Kartenwechsel: Ein Wechsel baut die ganze Welt neu und hält das Bild an. Mitten im Spiel geschieht das nur in Not (unter 27 Bilder je Sekunde trotz kleinster Auflösung), im Kampf (`Governor.busy`) nie. Nur eine belegte Senkung (weniger Pixel halfen, reichten aber nicht) merkt sich das Gerät zwei Wochen (`rd-bildstufe`). Sie gilt der Spielwelt; die leichte Menübühne zeichnet mit der Schärfe der geschätzten Stufe und hat einen eigenen Faktor.
- **iPhones:** Safari nennt kein Modell, die Bildschirmbreite verrät ab iPhone 14 Pro die schnelleren (`guessPhone`). Sie zeichnen 2,25 Pixel je Punkt, die übrigen 2,0; von Hand auf Hoch 2,5 und 2,25. Handys steigen nicht von selbst auf Hoch.
- **Nichts Teures zum ersten Mal im Kampf:** `warmDraw` zeichnet beim Laden alles einmal in einen Bildpunkt (auch Unsichtbares), `ProgramKeeper` hält übersetzte Programme fest, `FigureStage.preload` baut alle Figuren des Gebiets (im Raum dazu alle Begleiter), `createInteractables` und `createGates` alle Objektarten und Sperren. Neue Effekte gehören beim Laden in die Szene, notfalls unsichtbar. Teilen sich Netze einen Stoff, müssen alle Normalen haben oder keines: Three.js übersetzt sonst zwei Fassungen und nimmt die zuletzt gewählte.
- **Durchgänge:** Hochgeladen wird vor dem ersten Durchgang (`core/uploads.ts`), der Schattendurchgang speichert nur Tiefe und lässt Werfer aus, deren Schatten das Bild nicht erreicht (`core/shadowPass.ts`), der Leuchthof läuft im Rahmen des Schlussbilds (`Post.glow`). Die Leinwand hat keine Tiefe: Jede Stufe zeichnet über `Post`.
- Prüfung: `tests/render.quality.test.ts`, `tests/render.trace.test.ts`, `tests/render.shadowpass.test.ts`, `tests/render.warm.test.ts`, `node e2e/aufloesung.mjs [--nur solo|takt|koop] [--quer]`.

## Funde und Ausrüstung
- **Anlegen auf der Reise:** `App.wearFind(uid, slot?)` legt einen losen Fund sofort an, solo über `equipFind`, im Raum über den Server (`docs/SERVER.md`, 2.5). Der Fund bleibt in `RunPlayerLoot.items` und steht zusätzlich in `claimed`; wer Funde anzeigt oder verrechnet, nimmt `claimed` aus (`runFinds` in `src/ui/core/finds.ts`).
- **Niederlage:** Alle Funde bleiben, `keepShare` gilt nur für Vorräte. Ein Verlust loser Funde bestrafte nur, wer nicht vor jedem Boss alles einmal kurz anlegte. Das ersetzte Stück liegt im Gepäck, auch über `INVENTORY_CAP` hinaus. Ab `BAG_FULL` (300) beginnt keine neue Reise.
- **Fundmenge** (`TABLES` in `src/sim/loot.ts`): gewöhnliche Gegner 4,5 % (früher 6 %), zweites Stück bei Elite und einfachen Truhen 20 % (früher 30 und 35 %), dafür etwas mehr Glück: weniger Ausschuss, eher Brauchbares. Beute und Kampf teilen sich den Zufallsstrom, Reisen mit gleichem Startwert verlaufen deshalb anders als vor dieser Änderung.
- **Prägungen** (`ItemInstance.traits`, Werte in `src/data/traits.ts`, Verhalten in `src/data/effects/traits.ts`): zweite Schicht neben den Zahlenwerten, damit Seltenes auch dann reizt, wenn es bei den Zahlen verliert. Gewöhnlich 0, ungewöhnlich 1, selten 1–2, episch 2, legendär 3, mythisch 4; die Stufe I bis V ist die Seltenheit, die Bereiche zweier Stufen überschneiden sich nicht. Gewürfelt wird aus der `uid`, nicht aus `w.rng`: Der Zufallsstrom einer Reise bleibt gleich, und Stücke aus der Zeit davor bekommen über `traitsOf` überall dieselben, bis `repairItem` sie beim Laden hineinschreibt (deshalb keine Migration). `wornTraits` zählt Gleiches zusammen bis zur Obergrenze `cap`, die jeder Haken noch einmal erzwingt. Schmiede: 2 % je Stufe, Umschmieden über `rerollTrait` zum selben Preis wie andere Eigenschaften. In `rating` zählen sie nicht mit; `compareItem` nennt sie in `traits` und `traitShift`. Neue Prägung: Eintrag, Verhalten, Beweis in `tests/combat.traits.test.ts`. Das Messgefecht steht in `tests/combat.traits.bench.ts` (Richtwert volle Ausrüstung: selten höchstens +15 % Schaden und +10 % Zähigkeit, legendär +30 % und +20 %, im Mittel der Klassen).
- **Zerlegen und Verkaufen** fragt bei einzelnen Stücken ab Selten nach (`asksFirst` in `panels/hero/bag.ts`), denn es gibt keinen Rückkauf.
- **Leben beim Umziehen** bleibt anteilig (`World.updateSetup`), im Kampf wie in Ruhe.
- **Vergleich:** `rating` rechnet mit gemessenen Verhältnissen je Waffenart und Klasse (`src/data/fightRates.ts`; `tests/combat.balance.test.ts` misst nach). Wer Waffen oder Fähigkeiten ändert, gleicht die Tabelle ab. Pfeil = stärker, goldene Sichel = besondere Wirkung kommt dazu oder ginge verloren (`judge` in `panels/hero/better.ts`).
- **Stoff** (`figures/anim/chains.ts`): Umhang, Robe und Haar hängen am Knochen, spüren aber Fahrtwind und ihre volle Trägheit: Sie bleiben beim Anlaufen zurück, wehen im Lauf und schwingen nach Halt und Drehung aus. Maßstab ist die freie Bewegung der ersten Fassung; dazugekommen sind nur Körpergrenze, feste Längen und feste Schritte. Durch den Körper kommen sie nie, länger werden sie nie. Prüfung: `tests/figures.clothbody.test.ts`, `tests/figures.cloth.test.ts`.
- **Fenster nach dem Kampf:** Pflichtdialoge (Segenswahl, Erzählmomente) kommen erst `AFTERMATH` Sekunden nach dem letzten gefallenen Gegner (`sim/world/dialogs.ts`), damit man ihn stürzen sieht. Tore und Meldung kommen sofort.
- **Bewegung der Figuren** (`figures/anim`, Reihenfolge in `Figure.animate`): Clip → Überblendung → Gang → Haltung und Geste → Atem → Blick → Gewicht → Füße → Gelenke → Stoff. Alles rechnet mit der wirklich verstrichenen Zeit, darum sieht es bei 30 bis 120 Bildern gleich aus.
  - Übergang (`motion.ts`): Die neue Bewegung gilt sofort, der Versatz der alten klingt samt ihrem Tempo aus. Drehtempo der Waffe und Richtung von Ellbogen und Knie sind begrenzt, nichts schlägt um.
  - Schläge (`timing.ts`, `strikes.ts`, `repertoire.ts`): `strikeU` dehnt nur das Ausholen, geschlagen wird immer gleich schnell, und beim Auslösen steht die Waffe am Ziel. Jede Aktion hat je Stil mehrere Fassungen; gewählt wird die, deren Ausholen der Hand am nächsten liegt, nie zweimal dieselbe. Neue Fassung = ein `strike`, `spell`, `smash`, `whirl`, `vault`, `rush` oder `deflect` mehr in der Liste.
  - Eigene Bewegungen: `foes.ts` hält sie für einzelne Gegner, die Bosse haben je eine Tafel in `models/bosses_*`. Ihre Schlüssel stehen in Phasenzeit (Treffer bei 1); `weight.ts` legt sie auf das Zeitmaß der Schläge und bildet die Fassungen: `alts` sind Schlüssel, die eine Grundbewegung überschreiben, `mirror` nimmt sie auch spiegelverkehrt, `even` lässt das Zeitmaß in Ruhe. Liegt der Bogen des Effekts fest, bleiben Schlagseite und Treffer in allen Fassungen gleich.
  - Füße (`feet.ts`): Ein tragender Fuß steht in der Welt, auch in der Rolle, solange er den Boden berührt; wo ein Clip oder der Leib ihn doch zöge, hebt er ab.
  - Gang (`locomotion.ts`, Vierbeiner `quad.ts`, Eigenarten je Figur in `gaits.ts`) setzt nur Wünsche; `feet.ts` hält tragende Füße in der Welt fest und setzt um, wenn einer zu weit weg steht. Clips bewegen Füße deshalb mit Hub, nie am Boden.
  - Gewicht (`body.ts`): Trägheit, Neigung, Drehfolge Kopf → Brust → Hüfte, Stöße aus ihrer Richtung, Rückstoß, Atem, Erschöpfung. Treffer, Taumeln, Sturz und Ausweichen nach Seiten in `reactions.ts`, Gesten in `gestures.ts`.
  - Prüfung: `tests/figures.motion.test.ts` (Rutschen, Rucken, Bildrate, Gelenke, Fassungen, Fußfolge).
- **Figur:** `FigureStage` baut die Figur neu, sobald sich `look` ändert.
- Prüfung: `tests/app.gear.test.ts`, `tests/meta.finds.test.ts`, `node e2e/inventar.mjs [Bildordner]` (Fingertipps, Überdeckung), `node e2e/funde.mjs` (zwei Browser, echter Dienst).

## Zwischengegner
Fünf Einzelkämpfer zwischen Elite und Gebietsboss, je Gebiet einer: `raven_hunter`, `wall_captain`, `high_priest`, `chain_smith`, `chain_master` (`MIDBOSS_IDS`).
- **Setzen:** `startMidboss(w, raum, 'raven_hunter', { onDone })` aus `src/sim/world/midboss.ts` schließt die Tore, stellt ihn in die Raummitte und meldet sein Ende; `midbossOf(gebiet)` nennt den passenden. Wer eigene Wellen führt, trägt die Kennung in `startFight` ein oder ruft `w.spawnEnemy`. Lohn (Inhalt einer Truhe der Stufe 3 je Spieler) und volle Erfahrung kommen in jedem Fall.
- **Ablauf:** Er wartet, bis ein Held auf 11 m herankommt oder ihn trifft. Auftritt 2,6 s, Wendung bei halbem Leben 2,2 s, beides unverwundbar. Fliehen alle Helden, setzt er sich zurück. Verletzt gesetzt (Jagd nach einer Flucht) kämpft er ohne neuen Auftritt weiter, die Phase folgt dem Lebensanteil (`hp / maxHp` übertragen, nicht `hp`: Das Höchstleben richtet sich beim ersten Kontakt nach der Gruppe). Das Ereignis `midboss` (`intro`, `turn`, `down`) treibt Bild, Klang und Anzeige; `Actor.midboss` trägt die Phase.
- **Dateien:** Werte und Angriffe `src/data/midbosses`, Verhalten `src/sim/ai/midbosses`, Worte `src/data/story/midbossLines.ts`, Modelle `src/render/figures/models/midboss_*.ts`, Effekte `src/render/fx/recipes/midbosses.ts`, Klang `src/audio/midbosses.ts`.
- **Laute:** fünf eigene je Figur (`CRY` in `src/audio/midbosses.ts`: Auftritt, Angriff, Treffer, Wendung, Tod), dazu Fangeisen, Rabenflug, Kettenschlag und Hakenwurf. Alle `mb_*` baut `tools/audio/zwischen.py` aus vorhandenen Aufnahmen und errechneten Stimmbändern, bei jedem Lauf gleich; danach `messen.py --nur mb_` und `tools/audiomanifest.mjs`. Die Rufe der Gegnerfamilien schweigen bei ihnen.
- **Verzeichnis:** `midbossCodex(p.story.flags)` aus `src/data/story/midbossTales.ts` liefert je Gegner Vorgeschichte, Hinweise, Bild und `met`/`beaten`. Die Merker `met_<id>` und `beat_<id>` setzt die Simulation über das vorhandene Ereignis `story`. `before` und `after` sind die Sätze des Auftraggebers. Bilder: `node tools/bilder/gegner.mjs` rendert `public/gegner/<id>.webp` aus den Modellen.
- **Ansehen:** `?debug&midboss=chain_smith` (dazu `cls=`, `level=`, `turn`) oder `node e2e/shot.mjs ziel.png --midboss chain_smith [--turn]`; Bewegungen einzeln in `figures.html` mit `clip=@cs_hammer`.
- **Prüfung:** `tests/ai.midboss.test.ts`: Vorwarnung, gleicher Verlauf, 45 bis 90 s allein für alle Klassen, Gruppen, Lohn und echte Karten.

## Unterbrochene Läufe und Störungen
- **Zwischenstand:** Solange eine eigene Welt (Solo) nicht abgerechnet ist, schreibt `App.snapshot()` in jeden Spielstand das Feld `openRun`: beim Verdecken und Verlassen der Seite sofort, nach geräumten Orten, Boss, Laufende und seltenen Funden nach 0,8 s, sonst alle 15 s. Nach der Abrechnung fehlt es; beides ändert sich in einem Speichervorgang.
- **Abrechnung:** `App.recover()` verrechnet `openRun` beim Laden, Importieren und Wiederherstellen einmal nach den Regeln von „Zum Titel“ (`applyRunResult`). Der Zwischenstand gehört zu genau dem Spielstand, in dem er liegt, deshalb zählt kein Stand einen Lauf doppelt. `repairProfile` prüft ihn, Unbrauchbares entfällt. Nach Import und Wiederherstellen meldet die App den verrechneten Stand mit `SaveStore.adjusted()`, damit er beim nächsten Import nicht als eigener gilt und `beforeImport` verdrängt.
- **Im Raum** schreibt der Browser keinen Zwischenstand: Den Lauf verbucht der Server im Konto, auch nach Trennung, Absturz oder Neustart (`docs/SERVER.md`, 1.9 und 2.5). Der Platz wartet 180 s im Lauf und 120 s sonst. Nicht gesehene Abrechnungen zeigt die App nach dem nächsten Anmelden.
- **Zwei Fenster:** `createSaveStore` hält mit `onConflict` an, statt einen neueren Stand zu ersetzen. Neuer heißt: unbekannt und mit höherem Zähler als der geladene. Ein älterer stammt aus einer Ablage, die beim Laden schwieg, und kommt ohne Frage nach `conflictOld`. `App.system.conflict` steht dann bis „Neu laden“ oder „Hier weiterspielen“.
- **Anzeige:** Alle Störungen stehen in `AppApi.system`; `src/ui/system.ts` zeigt sie über allem anderen. Startfehler vor dem Programm behandelt das Skript in `index.html`.
- Prüfung: `tests/app.recovery.test.ts`, `npx vite build && node e2e/outage.mjs [Bildordner]`.

## Ladebild und Ladering
Kein Warten ohne Anzeige, und die Anzeige bewegt sich auch, während der Hauptfaden rechnet.

- **Ablauf:** `App` baut jede Welt über `Loader` (`src/app/loading.ts`): Ladebild aufziehen, warten, bis es gezeichnet ist (zwei Bilder und das Aufblenden), dann `App.build` in Schritten ausführen, zwischen denen der Browser drankommt. Erst zwei fertige Bilder der neuen Welt geben sie frei, allein muss auch der Klang des ersten Kampfs da sein (`arrives`). Bis dahin gilt die bisherige Sitzung, `App.screen` heißt `loading`, und ein zweiter Druck zählt nicht. Allein steht die neue Welt still, solange das Ladebild sie verdeckt; im Raum läuft sie auf dem Server weiter, der den Helden bis `entered` schützt.
- **Ohne Vorhang** (`AppApi.curtain`, setzt die Oberfläche) läuft alles wie früher sofort und am Stück. So bleiben Tests und Werkzeuge gleich.
- **Fehler:** Wirft der Aufbau, geht es zum Titel, im Raum in die Lobby. Gelingt danach kein Bild, verschwindet das Ladebild nach sechs Sekunden trotzdem. Reißt die Verbindung ab, bevor die Welt gebaut ist, meldet `RoomClient` das über `lapsed`.
- **Räume:** Die Karte entsteht erst mit der Nachricht des Servers. `RoomClient` fragt vorher `soon`, sammelt, was bis zum gezeichneten Ladebild eintrifft, und liest es danach in derselben Reihenfolge.
- **Geteilt** wird zwischen Aufräumen, Umgebung, einzelnen Figuren, Übersetzen und Probezeichnen (`Renderer.raiseLevel`). `createEnvironment` bleibt am Stück: Halbfertig gäbe niemand seine Netze und Texturen frei, und die Reihenfolge der Zufallszahlen bestimmt das Bild.
- **Bewegung** nur über `transform` und `opacity` ganzer HTML-Elemente (`loading.css`, geprüft in `tests/ui.loading.test.ts`). Bei weniger Bewegung pulsiert die Deckkraft.
- **Menüs:** Aus der Welt zum Titel oder in die Lobby steht das Ladebild immer, vor der ersten Erschaffung auch. Sonst nur, wo der letzte Wechsel auf diesem Gerät über 200 ms dauerte (`App.heavy`).
- **Ladering** (`src/ui/core/ring.ts`) für alles Kleinere: Lobby, Wiederverbinden, Konto, Listen, Verrechnen, Update.
- Prüfung: `tests/app.test.ts`, `node e2e/laden.mjs`. Browserprüfungen warten auf `__app.screen !== 'loading' && !__app.curtain.up`, nicht auf feste Zeiten.

## Hauptfaden ohne Hänger
- **Gleichlauf:** Was sich mit der Figur bewegt, entsteht in jedem Bild und auf den Zwischenpositionen (`lerpX`/`lerpZ`): Figuren, Schatten auf allen Stufen, Minikarte. Der Zehnertakt `slow` gilt nur für Texte, Listen und Nebel. Prüfung: `npx vite build && node e2e/gleichlauf.mjs`.
- **PC-Bedienung:** Blocken liegt auf der rechten Maustaste, der schwere Angriff auf C; beide stehen mit Taste in der Kampfleiste. Ändert sich die Standardbelegung, steigt `settings.keySet`, und `repairSettings` stellt nur Belegungen um, die nie von Hand geändert wurden. Mauszeiger: gezeichnet von `tools/mauszeiger.mjs`, zugeordnet in `src/ui/cursor/cursor.css`; `body.fight` schaltet auf den Zielzeiger, `body.caught` meldet ein erfasstes Ziel. Prüfung: `node e2e/maus.mjs`.
- **Messen:** `npx vite build && node e2e/perf.mjs` (gut eine Minute, gedrosselt) zeigt je Szene Rechenzeit, Teile, lange Aufgaben samt Ursache, erzwungene Layouts, Müll und Schreibmengen. Zeiten schwanken auf belegten Rechnern stark, gezählte Größen weniger; Müll je Sekunde hängt auch von der Bildzahl ab. `--szenen koop` misst zusätzlich vier Spieler am lokalen Spielserver.
- **Ersatzklänge** (`synth.ts`) entstehen erst, wenn sie erklingen, und einzeln. Vorladen (`Player.load`) holt nur Dateien; seltene lange Klänge wie der Aufstieg stehen am Ende der Liste (`RARE`).
- **Speichern:** `planSave` merkt sich je Text dessen Kopf und zerlegt nur, was es noch nicht kennt. Die Hülle für den Server entsteht erst beim Übertragen.
- **Anzeige:** Je Bild erst alles schreiben, dann gesammelt messen, und nur, was seine Größe geändert hat (`plates.ts`).
- **Landkarte:** Die Anzeige zeichnet sie nach dem Betreten in Häppchen vor (`sketch.ts`), nur solange keine Gegner nah sind. Jedes `yield` in `mapsheet.ts` begrenzt die Strichmenge; `settle` löst sie sofort aus und gibt das Blatt gleich wieder frei, sonst kopiert der Browser es vor jedem Strich ganz.
- **Simulation:** `resolveAt` und die Flussfelder sind auf Tempo geschrieben und müssen bitgenau dasselbe liefern wie die einfache Fassung (`tests/sim.speed.test.ts`). Längen nur mit `hypot` aus `core/math` (bitgleich mit dem Server, ohne Laufzeitaufruf), Nachbarn über `grid.collect` in ein geliehenes Feld: Im Kampf soll je Schritt fast nichts neu angelegt werden. `w.players` und `w.heroes` sind gemerkte Listen, nur lesen.
- **Betreten im Voraus:** `src/app/charts.ts` lässt Karte, Wegenetz und Begehbarkeit von einem Helfer (Web Worker) rechnen, solange der Spieler im Menü (Zuflucht) oder am Feuer steht (offene Gebiete, mit gleich dem Startwert, den der nächste Aufbruch nimmt). `LocalSession` holt sie mit `take`; fehlt sie, baut `chart()` dieselbe Karte an Ort und Stelle. Im Lauf ruht der Helfer.
- **Requisiten im Voraus:** `src/app/props.ts` lässt einen zweiten Helfer alle Modelle eines Gebiets bauen, samt vereinfachter Fassung, Schattennetz, Toren, Grundriss (`Cover`) und Raumgitter (`Occluders`). Er erzeugt die Karte selbst aus dem Startwert und liefert in Paketen; wer früher aufbricht, bekommt das bis dahin Fertige. Was die Umgebung aufstellt, hängt auch von `QualitySettings.detail` ab, der Auftrag muss es deshalb mitbringen. Höchstens zwei Gebiete liegen bereit.
- **Vorrang:** Am Portal gewählt (`App.aim`, im Raum bei allen), rückt ein Gebiet bei Karte, Requisiten und Figuren an die erste Stelle; eine nachrangige Arbeit wird abgebrochen. Hinter dem Titel entstehen Zuflucht und ihre Bewohner (`FigureStage.idle`).
- **Figuren im Voraus:** Steht der eigene Held in der Zuflucht still, baut `FigureStage` je Bild rund 2 ms lang die Modelle der Gebiete aus `session.reach`. Ein Schritt ist nicht teilbar und soll deshalb unter 1 ms bleiben; der erste Aufruf einer Modellfunktion ist teurer und gehört in die Ladezeit (`draftFigures`). Sie kommen erst beim Betreten auf die Grafikkarte. Ein Mitspieler, der unterwegs dazukommt oder sich umzieht, erscheint so, sobald sein Modell in Scheiben fertig ist.
- **Figuren nach Größe im Bild** (`figures/core/stages.ts`, `lod.ts`, Tabellen in `figures/index.ts`): Jede Figur im Spiel hat drei Fassungen in einem Zeichenaufruf: voll, Spielansicht (`geometry`) und fern (`far`), dazu ein eigenes Schattennetz. Gewählt wird nach Bildpunkten je Modellmeter, nicht nach Entfernung oder Pixeldichte. Die Grenze folgt aus der Rasterweite: fern, sobald ein Feld des groben Rasters unter 3,4 Punkte fällt; voll, sobald eines des mittleren über 5,5 wächst. 10 % Hysterese; ab dem neunten nächsten Gegner gilt die ferne Fassung 1,5-mal früher. Die Menübühne baut mit `detail` 1 ohne Fassungen. Beim Vereinfachen behält jeder Längsabschnitt eines Teils mindestens 45 % seiner Fläche, sonst reißen dünne Glieder. `swell` rückt die Oberfläche der Spielnetze nach außen, dünne Teile weiter als breite; `BARE` lässt Teilen unter 5 cm Halbmesser die Umrisshülle weg (rund ein Viertel weniger Dreiecke), beides hält Farbe auf Horn, Stab und Klinge. Der Koloss hat eigene Rasterweiten (`giant`), weil er größer im Bild steht. Nieten, Nähte und Lider gehören in `s.fine(...)`: Sie entstehen nur im Menü und auf Hoch. Ansehen: `figures.html?net=full|near|far`. Prüfung: `tests/figures.stages.test.ts`.
- **Client im Raum:** Zustände und Aktionen Fremder behalten ihr Objekt, bis der Server etwas Neues schickt (`mem.st`, `mem.ac`); dazwischen laufen nur die Zeiten.
