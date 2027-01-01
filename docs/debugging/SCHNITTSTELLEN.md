# Debugging-Modus: Schnittstellen für Module

Vorlagen: `src/editor/modules/entities` (Objektquelle mit Spielteil), `src/editor/modules/hierarchy` (Fenster mit Befehlen und Menü).

## Ein Modul

```
src/editor/modules/<id>/index.ts   Oberfläche, Standardexport: EditorModule   (wird von selbst gefunden)
src/editor/modules/<id>/game.ts    Spielteil, Standardexport: (kit) => Teil   (wird von selbst gefunden, darf fehlen)
src/editor/modules/<id>/*.ts       weitere Dateien; innen laufende heißen game/… oder game.ts
src/pack/shape/<abschnitt>.ts      Form eines Projektabschnitts, Export `shape` (reine Daten, keine Einfuhr aus dem Spiel)
src/pack/sim|view/<abschnitt>.ts   Anwendung, Standardexport: Applier; sim = Spielregeln (auch im Server), view = Bild, Klang, Oberfläche
tests/editor.<id>.test.ts          Tests der reinen Logik; tests/pack.<abschnitt>.test.ts
```

```ts
import type { EditorModule } from '../../core/module';
export default { id: 'physics', title: 'Physik', setup(ctx) {
  const part = () => ctx.game.need().part<PhysicsPart>('physics');
  return {
    panels: [{ id: 'physics', title: 'Physik', icon: 'physics', group: 'logic', home: 'right', mount(host, view) { /* … */ } }],
    commands: [{ id: 'physics.toggleColliders', title: 'Kollisionsformen zeigen', group: 'Physik', key: 'Shift+C', run: () => part().toggle() }],
  };
} } satisfies EditorModule;
```

`setup` läuft, bevor das Spiel geladen ist: dort nichts am `kit` anfassen, sondern in Befehlen, in `mount` oder auf `ctx.game.on(...)`. Nach `ctx.game.bus` „gone“ und „ready“ ist das `Kit` ein neues Objekt; nichts daraus über ein Neuladen hinweg merken.

## `Ctx`: was der Editor bietet

| Feld | Wozu |
|---|---|
| `game` | `kit` (oder null), `need()`, `needWorld()`, `on(ereignis, fn)` überlebt das Neuladen, `mode` play/edit, `start(...)` |
| `scene` | Verzeichnis aller Objekte. `add(NodeSource)` meldet eine Quelle an, `extend(quelle, felder)` ergänzt fremde Objekte im Inspektor, `changed(ref?)` meldet Änderungen |
| `selection` | gemeinsame Auswahl; `ref` ist `<quelle>:<kennung>` |
| `history` | ein Verlauf für alles. `do(step)` führt aus und merkt, `record(step)` merkt nur, `batch(label, fn)` fasst zusammen, `goTo(id)` springt auch auf verlassene Wege (`ways`) |
| `project` | `section(shape)` liefert den eigenen Abschnitt: `data` lesen, `edit(label, draft => …, merge?)` ändern (Verlauf und Vorschau folgen von selbst), `watch(fn)` |
| `docs` | Ablage auf Server und Rechner: `list/read/save/remove/revisions`, Arten in `src/contracts/dev.ts` |
| `commands` | Befehlsregister. Alles Wichtige ist ein Befehl: So steht es in Menü, Suche, Tastenkürzeln und Konsole zugleich |
| `dock`, `dialogs`, `menu`, `tool`, `keys`, `log`, `logs`, `viewport` | Fenster, Rückfragen, Menüleiste, Werkzeugleiste, Kürzel, Meldungen, Bild |

Bedienelemente nie neu erfinden: `ui/controls.ts` (Zahl mit Ziehen und Rechnen, Farbe, Vektor, Auswahl, Tags, JSON), `ui/fieldlist.ts` (Felder aus `core/fields.ts` samt Verlauf), `ui/tree.ts`, `ui/menu.ts`, `ui/dialogs.ts`, `ui/dom.ts`, `ui/icons.ts`, Klassen aus `editor.css`. Neue gemeinsame Bausteine: `ui/timeline.ts` (Zeitleiste und Kurven, Paket E2), `ui/chart.ts` (Verlaufsdiagramme, Paket E7), `ui/graph.ts` (Knotenfläche, Paket E9). Wer einen davon braucht, bevor er da ist, baut erst den übrigen Teil.

Listen, die sich von selbst auffrischen, zeichnen über `whenFree(host, draw)` aus `ui/press.ts`: Unter gedrückter Maus warten sie, sonst gehen Klick oder Ziehen verloren. `ui/tree.ts` und die JSON-Ansicht tun das schon.

Schritte, die auf die Ablage warten (Löschen, Umbenennen): `history.perform(step)` statt erst handeln, dann `record`. Sonst trifft ein schnelles Strg+Z den Schritt davor.

Auf etwas Langes warten: `patiently` aus `core/patience.ts`, bei Szenen `kit.built(done, why)`. Beide geben nach Stillstand auf, nicht nach fester Zeit.

`Project.open` rettet ein gespeichertes Projekt mit unbrauchbaren Abschnitten: Sie stehen unverändert in `damaged` des Projekts, das Ereignis `damaged` nennt sie.

Auch da (Paket E9): `ui/picker.ts` (Auswahl mit Suche), `core/search.ts` (`searchSources` für Strg+P, `linkSources` für „Abhängigkeiten“), `core/prefs.ts` (Vorlieben), `Applier.verify` (Befunde im Prüfbericht) und `view: true` für die zweite Anwendung desselben Abschnitts. Fenster mit eigenen Tasten nennen sie in `data-own-keys`. Näheres: `skripte-projekt.md`.

Mac und Safari (Paket E4): `core/mac.ts` kennt die Zeichen auf den Tasten und die Ersatztasten für F-Tasten (`TWINS`). Texte mit „Strg+S“ schreibt man wie bisher; `h` aus `ui/dom.ts` zeigt am Mac ⌘S. Wer `e.key` selbst prüft, nimmt `isKey(e, 'Delete')` aus `core/keys.ts`, sonst fehlt die Löschtaste des MacBook. Rad und Kneifen laufen über `core/wheel.ts` (`grow`, `slide`, `pinchAsWheel`), Kopieren über `copyText`, Dateiwahl über `chooseFile` (`ui/dom.ts`). `core/rescue.ts` legt Ungespeichertes alle zwei Minuten auf den Server.

Effektschichten `zone` und `shot` (E4) sind reines Bild: `FxKit.seen` ergänzt den Stand, den die Zeichner bekommen, nie den der Simulation.

Bedienung für Neulinge (Abnahme K6): `shell/words.ts` nennt zu jedem Fenster Fachwort und Zweck; ein neues Fenster gehört dort hinein, dann stehen beide im Hinweis und in der Suche. `shell/ways.ts` enthält die Anleitungen der Startseite (Schritte mit Stelle, Text und der Frage „getan?“); `panel` verbindet sie mit dem Fragezeichen am Fenster. Kürzel, die nur im eigenen Werkzeug gelten, bekommen `local: true` neben `when` und gehen dann vor; `ctx.keys.clashes()` muss leer bleiben. `hint(feld, text)` aus `ui/controls.ts` erklärt eine unpassende Eingabe direkt am Feld.

## `Kit`: das laufende Spiel

`THREE`, `registry` (alle Register aus `src/sim/registry.ts`), `app`, `render`, `parts` (Innenteile des Renderers), `audio`, `input`, `film`, `ui`, `world`, `session`, `clock` (`paused`, `scale`, `step(n)`), `view` (Kamera, `layer(id)` zum Zeichnen über das Bild, `pickers`, `tools`, `pick`, `project`, `groundAt`, `hub` = Mitte einer eigenen Bühne, `grip` = sichtbarer Anfasser; Kameraleiste und gemeinsamer Anfasser: [werkstatt-g3.md](werkstatt-g3.md)), `gate`, `pack`, `catalog`, `mapEdits`, `inputFilter`, `start/restart/where`, `useProfile`, `hero`, `part(id)`, `on(...)`.

Ereignisse: `world`, `frame`, `before`/`after` (jeder Simulationsschritt), `sim`, `fault`, `command`.

## Verlauf: wer schreibt den Schritt?

Jede Änderung, die der Benutzer auslöst, lässt sich rückgängig machen. Genau **einer** schreibt den Schritt:

- Methoden einer `NodeSource` (verschieben, löschen, umbenennen …): die Quelle.
- Felder mit `own: true`: ihr `set`.
- Felder ohne `own`: der Inspektor bzw. `fieldList`.
- `Section.edit`: das Projekt.

Dazu sagt ein Schritt, wovon er handelt:

- `kind`: `project` (setzt das Projekt selbst), `sandbox` (nur das laufende Spiel), `store` (abgelegte Dokumente). Steht im Verlauf als Kennzeichen „Projekt“, „Sandkasten“, „Ablage“.
- `here: true`: gilt nur für die Welt, die beim Eintragen läuft. In einer anderen wird er übergangen, statt dort fremde Figuren zu verstellen. Pflicht für alles, was sich eine Figur, Kennung oder einen Ort der Szene merkt.
- `values: { from, to }`: der eine geänderte Wert, erscheint als „40 → 99“.

Scheitert `undo` oder `redo`, meldet der Verlauf den Grund, und der nächste Versuch übergeht den Schritt. Wer eine ganze Lage merkt, nimmt `keep(ctx, lage)` aus `modules/states/keep.ts` (übersteht das Neuladen des Spiels); wer die Szene verlässt, `bookmark(ctx)` davor. Szenen starten über `ctx.game.start`/`restart`, dann entsteht der Weg zurück von selbst. `history.quiet++` hält Eingriffe von Prüfungen und Wiedergaben aus dem Verlauf heraus.

Ziehen erzeugt einen Schritt, nicht hundert: `phase` `live`/`end` bei `setTransform`, sonst `merge`.

## Projektabschnitt

`Applier.mount(host)` liefert `set(data, world)`: immer der vollständige Stand. Die Anwendung merkt sich die ursprünglichen Werte beim ersten Anfassen und stellt alles wieder her, was nicht mehr in `data` steht. Damit funktionieren Rückgängig, Projektwechsel und Neuladen ohne eigenen Code. `map` greift in neue Karten ein, `world` in neue Welten. `sim`-Abschnitte laufen auf allen Geräten einer Gruppe und müssen überall dasselbe ergeben (kein Zufall, keine Uhr, Winkelfunktionen aus `core/exact`).

Veröffentlicht wird jeder Abschnitt ohne weitere Anmeldung, der als Datei in `shape` und `sim` oder `view` liegt. Dafür gilt: `check` begrenzt Zahlen und Mengen, denn der Server prüft damit fremde Eingaben; `own: true` an der Form hält persönliche Vorgaben des Editors heraus; three kommt aus `host.THREE` und steht im Quelltext als `THREE.Name`; Dateien nur als `asset:<kennung>`. Kuschel, Gizmo und das Holzschild sperrt `isKept` (`shape/things.ts`).

Verteilte Kennungen: `scene` `terrain` `environment` (E1) · `clips` `cutscenes` (E2) · `physics` `entities` `behaviour` (E3) · `gameplay` (E4) · `sounds` `assets` (E5) · `objects` `workshop` (G4) · `interface` `materials` (E6) · `scripts` `balance` `settings` (E9) · `game` `menus` `controls` `texts` (H5). Fenster-IDs stehen in den Paketen (`pakete/`).

## Blaupausen (Paket H1): Besitzer, eigene Bausteine, Exemplare

Form: `src/pack/shape/scripts.ts` (`Script`, `Owner`, `ScriptFn`, `Machine`, `Tree`, `Part` …). `script.owner` sagt, wem die Blaupause gehört; fehlt es, gilt `{ kind: 'level' }` wie bisher. Alles Neue ist freiwillig, alte Projekte bleiben gleich.

**Eigene Bausteinarten** stehen in einer Datei `src/pack/scripting/nodes/<paket>.ts` und werden von selbst gefunden. Sie benutzt nur `../kit`, `../refs` und die Regeln des Spiels, nie `../nodes` oder `../run`.

```ts
import { type NodePack, IN, OUT, CAUSER, gives, num, text, who } from '../kit';
export default {
  order: 20, groups: { kampf: 'Kampf' }, // eigene Überschrift in der Suche
  lists: [{ id: 'eigene_waffen', items: ({ registry, sections }) => [{ id: 'x_axt', name: 'Axt' }] }], // Auswahl, zugleich geprüft
  nodes: [
    { type: 'k_wurf', title: 'Waffe werfen', group: 'kampf', hint: 'Wirft …', words: 'schleudern', say: 'Wirf {what} auf {who}', example: 'Die Axt fliegt …', owners: ['ability'],
      in: [IN, who(), text('what', 'Was', '', { list: 'eigene_waffen', need: 'Hier fehlt die Waffe.' })], out: [OUT, gives('hit', 'getroffen', 'object')],
      run: (r) => { for (const a of r.actors('who')) r.w.push(a, 0, 1); r.out('hit', r.objects('who')); return 'out'; } },
    { type: 'k_treffer', title: 'Wurf trifft', group: 'event', signal: true, hint: '…', in: [], out: [OUT, CAUSER, gives('n', 'Schaden', 'number')] },
  ],
} satisfies NodePack;
```

Genau eins von `run` (Ablauf, erster Eingang `IN`), `value` (reiner Wert) oder Ereignis: `when` fragt in jedem Schritt selbst nach, `signal: true` wartet auf `signal(…)`; `match(r, out)` filtert. `r.later(s, 'out')` setzt später fort, `r.begin(job)` mit `step` arbeitet über mehrere Schritte. `r.self` ist, wem das Exemplar gehört, `r.by` der Auslöser, `r.data('x')` eine Angabe des Starts. Zufall nur aus `r.w.rng`, Winkel aus `core/exact`. Gemerktes nur in `r.mem`, als reines JSON. `tests/pack.scripts.test.ts` prüft jeden Baustein auf Vollständigkeit; seine Vorgaben müssen die eigene Prüfung bestehen.

**Exemplare** (`src/pack/scripting/owners.ts`): Welt, Gebiet und `game` laufen einmal. Alle anderen Blaupausen laufen je Besitzer in einem eigenen Exemplar mit eigenen Variablen, Merkern und Wartezeiten; Verweis `x:<nr>`.

| Besitzer | beginnt | endet |
| --- | --- | --- |
| `creature` (Gegnerart) | wenn der Gegner erscheint | wenn er fällt |
| `object` (Art eines Dings) | solange es das Ding gibt | wenn es verschwindet |
| `quest` | mit dem Auftrag | mit der Szene |
| `ability` | beim Einsatz (`cast`, Augenblick der Wirkung) | von selbst, wenn nichts mehr wartet |
| `type` (eigener Baustein) | gesetzt (`placed`) oder erzeugt | „Entfernen“, `stopOwner` |
| `dialogue` | je Spieler, sobald er das Gespräch offen hat | wenn es zu Ende ist |
| `item`, `menu` | nur über `startOwner` | `stopOwner`; `item` auch von selbst |

```ts
const [ref] = startOwner(w, { kind: 'menu', id: 'x_karte' }, { self: `a:${id}`, by: `a:${id}`, data: { seite: 2 } });
signal(w, { ref }, 'm_geklickt', { by: `a:${id}`, out: { knopf: 'ok' } }); // stellt Ereignisbausteine zu, Ziel: ref, self oder owner
stopOwner(w, { ref }); // „Ende“ läuft noch, danach ist alles fort
setOwnerKind({ kind: 'item', find: (w, id) => … }); // Exemplare, die sich von selbst ergeben; ersetzt die Vorgabe
setOwnerKind({ kind: 'menu' }); // nur anmelden, wenn das Paket `startOwner` selbst aufruft: Erst dann bietet der Editor diesen Besitzer an
```

Aufrufen darf das nur, wer in der rechnenden Welt läuft (`src/pack/sim`, Bausteine). Änderungen am Projekt lassen betroffene Exemplare neu beginnen. Stand: `w.mem.skripte`, reines JSON. Grenzen: `RUN_LIMITS` in `scripting/state.ts`; ein Fehler (auch ein geworfener) hält nur diese Blaupause an und nennt den Grund am Baustein.

**Prüfung:** `checkLinks(script, registry, data)` liefert Befunde mit Baustein, Fläche, Hinweis und Behebung (`fix`). **Funktionen und Vererbung** klappt `scripting/plan.ts` auf; `run` und `value` merken davon nichts.

## Geschichte und Gebiete (Paket H4)

Vier Projektabschnitte, Form in `src/pack/shape/<id>.ts`, Wirkung in `src/pack/sim/<id>.ts` und `src/pack/view/<id>.ts`, gemeinsame Bedingungen und Wirkungen in `shape/kit/story.ts` (`Cond`, `Effect`):

| Abschnitt | Inhalt |
| --- | --- |
| `regions` | `own` eigene Gebiete (gezeichnet `hand` oder gewürfelt `rolled`), `changed` Anpassungen, `buildings` Ausbaustufen |
| `quests` | `own` Aufträge als Kette von Schritten oder Kopie (`copy`), `changed` |
| `dialogue` | `talks`, `changed`, `people` eigene Bewohner, `folk` Anpassungen, `shops`, `papers` |
| `campaign` | `chapters` eigene Kapitel, `changed`, `films` dazwischen, `pace` Tempo |

- Eigenes heißt überall `x_<name>`. In der Welt steht die Kennung des Gebiets in `w.state.spec.regionId`; `w.map.regionId` nennt das **Vorbild** (Aussehen, Klang). Wer nach dem Gebiet fragt, nimmt `spec`.
- Merker im Spielstand: `boss_<gebiet>`, `won_<auftrag>`, eigene `x_…`.
- Karten: `src/sim/world/gen/lands.ts`, nur `core/exact`; Zellen als Text über `contracts/cells.ts`.
- Neue Wirkung: Art in `shape/kit/story.ts`, Ausführung in `sim/story/act.ts` (`run`), Eingabe in `modules/story/parts.ts` (`EFFECTS`). Dann steht sie in Aufträgen, Gesprächen und Schritten zugleich.
- `desk` (`sim/story/act.ts`): laufender Schritt, Sprung, Laden öffnen. `checkStory` (`sim/story/faults.ts`) prüft über alle Abschnitte, auch beim Einspielen.
- Ansagen an Bild und Klang (`script`-Ereignisse) hört `cuesOf(host)` in `view/cue/cues.ts` für Blaupausen, Geschichte und die Abläufe der Werkbank gemeinsam: `want('<abschnitt>', true)`. Auch eigene Aufnahmen (`asset:…`) laufen dort.
- Gegner eines Gebiets: Wer sich selbst einträgt („Kommt vor in“), nimmt `foesAt(gebiet)` aus `sim/story/foes.ts`, nie `Regions.get(id).enemies`. Die Liste dort entsteht bei jedem Lesen neu aus Gebiet und Eigenen.
- Editor: `story.open <reiter> [kennung]`, Reiter `map`, `regions`, `quests`, `talks`, `people`, `shops`, `papers`, `home`; `story.check`.

## Werkbank (Paket H3): Kampf und Figuren als Inhalt

Vier Abschnitte: `abilities`, `creatures`, `gear`, `classes`. Jeder hat eine Form (`src/pack/shape/<id>.ts`), Regeln (`src/pack/sim/forge/<id>.ts`) und, wo nötig, Anzeige (`src/pack/view/<id>.ts`). Eigene Kennungen beginnen mit `x_`; alles andere ändert den Eintrag des Spiels. Fehlt ein Eintrag, läuft das Original unberührt.

- **Karten aus dem Spiel:** `cardOf…` in `src/pack/sim/forge/*` machen aus jedem Eintrag des Spiels eine Karte. Unverändert zurückgegeben, läuft sie Schritt für Schritt gleich (`tests/forge.gleich.*`, `tests/forge.creatures`, `tests/forge.gear`).
- **Abläufe** sind Bausteine und Leitungen wie in Blaupausen (`Flow` in `shape/kit/flow.ts`). Treffer und „Originalablauf“ direkt hinter „Fähigkeit wirkt“ werden zu gewöhnlichen `hits` und Haken. Alles Übrige löst `fireFlow` mitten im Schritt aus; Pausen und Folgen arbeitet `resumeFlow` am Ende des Schritts ab.
- **Kampfbausteine:** `src/pack/scripting/nodes/kampf.ts`. In jeder Blaupause nutzbar, außer den Ereignissen (`owners: []`), die nur die Werkbank auslöst. Dafür kennt `Run` zusätzlich `event()`, `wired(port)` und `send(port, out)`.
- **Reihenfolge:** `stage(ORDER.…)` in `forge/shelf.ts`. Ändert sich eine Stufe, werden alle späteren ab- und neu aufgebaut. `genuine(def)` nennt den Eintrag des Spiels hinter einer angepassten Fassung.
- **Abstammung:** Eigene Klassen und Waffenarten haben ein Vorbild (`CLASS_KIN`, `WEAPON_KIN`). Wer nach Klasse oder Waffe unterscheidet, fragt `classKin(id)` und `weaponKin(id)`.
- **Verweise:** In einem Abschnitt gilt jede `x_`-Kennung zunächst als bekannt; `checkProject` in `scripting/links.ts` prüft sie am ganzen Projekt, im Editor wie beim Einspielen.
- **Eigene Dateien:** Zeichen (`icon: asset:…`), Klänge (`sounds`, Baustein „Klang“), Modelle (`model: asset:…`). Modelle bekommen einen eigenen Namen in der Modelltabelle und ersetzen nichts (`src/pack/view/forge/models.ts`).
- **Editor:** `ctx.commands.run('forge.open', id)` öffnet einen Eintrag, `forge.new <vorlage>` legt an (`TEMPLATES` in `modules/forge/templates.ts`), `forge.stage` führt vor. Kampfrechnung mit eigener Ausstattung: `FightPlan.wear` und `FightPlan.still`.

## Spielrahmen und eigene Spiele (Paket H5)

Bericht: `engine-h5.md`. Abschnitte: `game` (Rahmen, Dinge, Spielfelder, Regelkarten, eigene Werte), `menus` (Fenster aus Bausteinen), `controls` (Tasten, Aktionen, Kamera), `texts` (Wortlaute, Sprachen). `game.kind` ist `base` (Eclipse) oder `own`; bei `own` wirkt in Eclipse keiner davon und auch keine Blaupause.

- **Karten → Blaupausen:** `src/pack/shape/game/cards.ts`. Eine neue Karte ist ein Eintrag mit Feldern und `build(b, v)`; `both: true` gibt sie auch dort.
- **Bausteine der Regeln:** `src/pack/scripting/nodes/spiel.ts` (`g_…`). Sie fragen nur `Rules`; Eclipse liefert sie in `src/pack/scripting/rules.ts`, ein eigenes Spiel in `src/pack/game/world.ts`.
- **Trennung:** `src/pack/scripting/realm.ts`. Ablauf, Plan, Besitzer und Bäume holen Bausteine und Verweise nur von dort, nie direkt aus `nodes.ts` oder `refs.ts`; sonst zieht jedes eigene Spiel Eclipse mit. Bausteine nur für eigene Spiele stehen in `src/pack/game/nodes.ts`.
- **Ereignisse:** `{ type: 'script', what: 'taste' | 'los' | 'knopf' | 'wert' | 'fenster' | 'runde' | 'ende', … }`. Befehl des Spielers: `{ cmd: 'act', what: 'taste' | 'knopf', name, down }`.
- **Programm eigener Spiele:** `src/pack/view/game/main.ts`, gebaut von `tools/editor/eigenes.ts` nach `editor/ausgabe/`. `tests/game.ausgabe.test.ts` prüft, dass nichts von Eclipse darin steckt.
- **Fenster je Spielart:** `OWN_PANELS` in `src/editor/modules/game/model.ts`. Ein neues Fenster, das auch in eigenen Spielen Sinn hat, gehört dort hinein.

## Regeln

- Nichts vortäuschen: kein Knopf ohne Wirkung, keine erfundenen Messwerte. Was der Browser nicht hergibt, heißt „nicht verfügbar“ mit Grund.
- Was ein Objekt nicht kann, bietet die Oberfläche nicht an. Fehler sagen, was los ist und was hilft.
- Teures nur, wenn das Fenster sichtbar ist (`view.visible`), Zeichnen höchstens einmal je Bild, `before`/`after` nur bei Bedarf abonnieren.
- Vor Zerstörendem fragen, sofern es sich nicht rückgängig machen lässt.
- Zentrale Dateien (`src/editor/{core,ui,shell,game}`, `main.ts`) nur additiv und so klein wie möglich ändern und im Bericht nennen. Spielcode nur ändern, wenn eine Stelle sonst nicht erreichbar ist, ohne Wirkung und ohne messbare Kosten im normalen Spiel.
- Texte deutsch und kurz; jedes Fenster ist ohne Anleitung verständlich: ein klarer nächster Schritt im leeren Zustand, Tooltips, sinnvolle Vorgaben, Einheiten an jeder Zahl.

## Bedienung prüfen

`npm run dev`, dann `node e2e/editor-bild.mjs <ziel.png> [befehl | js:… | millisekunden] …`: öffnet den Editor, führt Befehle aus (etwa `'scene.start woods'`, `'window.open physics'`), macht ein Bild und nennt Fehler der Browserkonsole. `js:` bekommt den `Ctx` als `e`. Ohne Spielserver ist die 502- oder 404-Meldung zu `/api/dev` normal.
