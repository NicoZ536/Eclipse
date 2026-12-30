# Paket E9: Skripte, Balancing, Projekt, Abhängigkeiten, Einspielen

## Was es gibt

| Fenster | Wozu | Öffnen |
|---|---|---|
| Visuelle Skripte (`scripting`) | Verhalten aus Bausteinen zusammenstecken, im laufenden Spiel prüfen | Fenster → Verhalten, `script.new` |
| Balancing (`balance`) | jede Zahl des Spiels als Tabelle, dazu echte Kampfrechnungen | Fenster → Daten, `balance.show` |
| Projekt (`settings`) | Name, Startszene, Änderungen, Stände, Vergleich, Tasten, Vorlieben, Ablage, Prüfbericht | Strg+, |
| Abhängigkeiten (`dependencies`) | wer benutzt was, kaputte Verweise | Fenster → Projekt, `dependencies.show` |
| Suche | Befehle, Fenster, Objekte, Gegner, Fähigkeiten, Gegenstände, Aufträge, Klänge, Modelle, Dokumente | Strg+P |

## Bedienung

**Skripte.** Eine Vorlage anklicken („Trigger öffnet Tür“ läuft sofort) oder leer beginnen. Tab oder „Baustein“ sucht Bausteine; wer eine Leitung ins Leere zieht, bekommt nur Passendes und die Verbindung gleich dazu. Orte (Zone, Punkt, Tür, Schalter) werden im Bild gesetzt und gezogen. F9 setzt einen Haltepunkt: Das Spiel hält davor an, der Baustein zeigt seine Werte, „Einen weiter“ geht einen Schritt, „Weiterlaufen“ löst. Laufende Leitungen leuchten. Strg+C/V/D/G, Entf, F (alles zeigen), Strg+Z wie überall.

**Balancing.** Zelle anklicken und tippen: `120`, `*1,2`, `+10%`, `[hp]*0,5`, `original*2`. Umschalt oder Ziehen wählt mehrere Zellen, die Formel gilt dann für jede. Entf setzt auf den Wert des Spiels. „Kampfrechnung“ lässt einen Bot viele echte Kämpfe ohne Bild austragen und vergleicht Projekt und Original.

**Projekt.** „Änderungen“ zeigt jeden Eintrag mit eigenem Knopf zum Zurücknehmen. „Stände und Vergleich“ vergleicht mit festgehaltenen Ständen, gespeicherten Fassungen, anderen Projekten, einer Datei, dem eingespielten Inhalt und dem unveränderten Spiel; übernommen wird ganz, je Abschnitt oder je Eintrag. Strg+Alt+S hält einen Stand fest. Selbsttätig entsteht einer, bevor ein Projekt mit ungespeicherten Änderungen ersetzt oder ein ganzer Stand oder Abschnitt übernommen oder zurückgenommen wird. Das zuletzt gespeicherte Projekt und seine Startszene gehen beim Start von selbst auf (abschaltbar).

**Einspielen.** „Prüfen und Einspielen“ nennt Fehler und Hinweise und sichert die Datei. Danach im Quelltext:

```
npm run editor:einspielen "Mein Projekt.eclipse.json"                 # prüfen, ablegen, Unterschiede melden
npm run editor:einspielen -- "Mein Projekt.eclipse.json" --trocken    # nur zeigen
npm run editor:einspielen -- --leeren                                 # alles zurücknehmen
```

Der Inhalt ersetzt den bisher eingespielten vollständig. Ein neues Projekt beginnt deshalb mit ihm, und „Projekt“ warnt, wenn einem Projekt davon etwas fehlt.

## Aufbau

- `src/pack/live.ts`, `liveView.ts`, `content/*`: Anwendung im echten Spiel. `rules.ts` (Regeln) laden Spiel, Spielserver und dessen Helfer, `maps.ts` der Kartenhelfer des Browsers, `view.ts` nur das Bild. Ohne Inhalt sind diese Dateien leer. `sum.ts` ist die Prüfsumme der Regeln: Sie geht im Gruß an den Spielserver mit; wer eine andere hat, gilt als veraltet und spielt nicht mit.
- `tools/einspielen.mjs` (Aufruf), `tools/einspielen/{run,plan,probe}.ts`: lesen, prüfen (`Shape.check`, `Applier.verify`, Größen), Probekarten rechnen, schreiben. Dateien aus dem Abschnitt `assets` landen unter `public/inhalt/`.
- `src/pack/scripting/nodes.ts`: die eine Anmeldestelle für Bausteinarten. `run.ts` führt sie aus (höchstens 3000 Bausteine je Schritt, Zustand in `w.mem`, Zufall aus dem Weltzufall), `refs.ts` findet Objekte und Orte. Kein `eval`.
- `src/pack/sim/balance.ts`: `balanceTables` meldet jede Zahlentabelle an, `boundsOf` hält Grenzen.
- `src/editor/ui/graph.ts` (Knotenfläche) und `ui/picker.ts` (Auswahl mit Suche) sind gemeinsame Bausteine.
- `src/editor/core/prefs.ts`: Vorlieben auf diesem Rechner. `core/search.ts`: Anmeldestellen `searchSources` (Strg+P) und `linkSources` (Verweise eines Abschnitts).

### Für andere Pakete

```ts
searchSources.set('meine', (ctx) => [{ label: 'Name', note: 'Art', icon: 'cube', run: () => … }]);
linkSources.set('entities', (data) => data.list.map((e) => ({ id: e.id, name: e.name, links: [{ to: `Enemies/${e.enemy}`, what: 'stellt auf' }] })));
```

Ohne `linkSources` durchsucht das Fenster einen Abschnitt selbst nach bekannten Kennungen. Ein `Applier` darf `verify(data, host)` anbieten; seine Befunde stehen im Prüfbericht und halten bei Fehlern das Einspielen auf. Liegt die Anwendung eines Abschnitts zusätzlich in `src/pack/view`, trägt sie dort `view: true`.

## Projektabschnitte

- `scripts`: `{ scripts: Script[] }` mit Bausteinen, Leitungen, Variablen, Orten, Rahmen und Geltungsbereich. Gilt in Regeln und Bild.
- `balance`: `{ values: { 'Tabelle/kennung/pfad': Zahl } }`, nur Abweichungen. Gilt in den Regeln.
- `settings`: `{ start: { region, difficulty, quest?, seed? } | null }`. Nur im Editor.

## Grenzen

- Texte von Talenten und Segen nennen weiter die ursprüngliche Zahl, auch wenn ihre Effektstärke geändert ist. Das Fenster sagt es dazu.
- Was Fähigkeiten und Bosse unmittelbar im Programm tun (beschwören, Phasen, eigene Klänge), steht nicht in den Daten. „Unbenutzt“ heißt deshalb nur: in den Daten nirgends genannt.
- Zieht eine Gruppe mitten im Lauf auf den Server um, beginnen Skripte dort neu.
- Kampfrechnungen spielt ein Bot. Vergleiche sind verlässlich, einzelne Zahlen sind kein Ersatz für einen Menschen. Skripte, Szene und Gelände bleiben dabei außen vor.
- Ältere Fassungen eines Projekts gibt es nur mit Spielserver; ohne ihn helfen Stände.
- Türen und Schalter eines Skripts entstehen mit der Welt: Ändert sich ihre Lage, zeigt sie der nächste Szenenstart an der neuen Stelle.

## Geprüft

- `tests/pack.einspielen`, `pack.scripts`, `pack.balance`, `editor.balance`, `editor.projekt`, `editor.grenzen`: gleiche Karte auf allen Wegen, leeres Paket ohne jede Wirkung, Gruppen mit verschiedenem Inhalt, jede Vorlage fehlerfrei, Vergleich und Übernahme einzeln, Wege der Abhängigkeiten.
- `node e2e/editor-skripte-projekt.mjs [skripte|balance|projekt|verweise|bilder]` (vorher `npm run dev`): bedient die Fenster mit Maus und Tastatur und prüft die Wirkung im laufenden Spiel, dazu alle Fenster bei 1366 × 768 und 336 px Breite. `BILDER=<Ordner>` legt Bilder ab.
- Von Hand: ein Projekt mit Balancing und Skript eingespielt, gebaut und im gebauten Spiel ohne Editor wiedergefunden (Leben des Wächters, Tür des Skripts), danach mit `--leeren` spurlos entfernt.
