# Paket E9: Skripte, Balancing, Projekt, Abhängigkeiten, Einspielen

> „Visuelle Skripte“ heißen jetzt **Blaupausen**. Funktionen, Automaten, Verhaltensbäume, Satz-Ansicht und Fehlersuche: [`engine-h1.md`](engine-h1.md).

## Was es gibt

| Fenster | Wozu | Öffnen |
|---|---|---|
| Visuelle Skripte (`scripting`) | Verhalten aus Bausteinen zusammenstecken, im laufenden Spiel prüfen | Fenster → Verhalten, `script.new` |
| Spielwerte (`balance`) | jede Zahl des Spiels als Tabelle, dazu echte Kampfrechnungen | Fenster → Daten, `balance.show` |
| Projekteinstellungen (`settings`) | Name, Startszene, Änderungen, Stände, Vergleich, Tasten, Vorlieben, Ablage, Prüfbericht | Strg+, |
| Abhängigkeiten (`dependencies`) | wer benutzt was, kaputte Verweise | Fenster → Projekt, `dependencies.show` |
| Suche | Befehle, Fenster, Objekte, Gegner, Fähigkeiten, Gegenstände, Aufträge, Klänge, Modelle, Dokumente | Strg+P |

## Bedienung

**Skripte.** Eine Vorlage anklicken („Trigger öffnet Tür“ läuft sofort) oder leer beginnen. Tab oder „Baustein“ sucht Bausteine; wer eine Leitung ins Leere zieht, bekommt nur Passendes und die Verbindung gleich dazu. Orte (Zone, Punkt, Tür, Schalter) werden im Bild gesetzt und gezogen. F9 setzt einen Haltepunkt: Das Spiel hält davor an, der Baustein zeigt seine Werte, „Einen weiter“ geht einen Schritt, „Weiterlaufen“ löst. Laufende Leitungen leuchten. Strg+C/V/D/G, Entf, F (Auswahl oder alles zeigen), Strg+Z wie überall.

Eigene Animationen und Filme stehen in den Auswahlen von „Animation abspielen“ und „Filmszene“, Objekte aus dem Szenen-Editor bei Zonen, Türen und Truhen; „Auslöser oder Spawnpunkt starten“ startet, was dort gesetzt ist. Verschwindet eines davon, meldet es der Baustein sofort.

**Orte und Karten.** Außerhalb des Lagers wird die Karte bei jedem Aufbruch neu gewürfelt. Ein Ort hängt deshalb am Startplatz oder an der Bossarena. Hängt er an der Karte selbst oder gilt das Skript nur für einen festen Startwert, warnt die Prüfung: So ein Skript liefe im normalen Spiel nie.

**Spielwerte.** Zelle anklicken und tippen: `120`, `*1,2`, `+10%`, `[hp]*0,5`, `original*2`. Umschalt oder Ziehen wählt mehrere Zellen, die Formel gilt dann für jede. Entf setzt auf den Wert des Spiels. „Kampfrechnung“ lässt einen Bot viele echte Kämpfe ohne Bild austragen und vergleicht Projekt und Original.

**Projekt.** „Änderungen“ zeigt jeden Eintrag mit eigenem Knopf zum Zurücknehmen. „Stände und Vergleich“ vergleicht mit festgehaltenen Ständen, gespeicherten Fassungen, anderen Projekten, einer Datei, dem eingespielten Inhalt und dem unveränderten Spiel; übernommen wird ganz, je Abschnitt oder je Eintrag. Strg+Alt+S hält einen Stand fest. Selbsttätig entsteht einer, bevor ein Projekt mit ungespeicherten Änderungen ersetzt oder ein ganzer Stand oder Abschnitt übernommen oder zurückgenommen wird. Das zuletzt gespeicherte Projekt und seine Startszene gehen beim Start von selbst auf (abschaltbar).

**Zu den Spielern.** Üblich ist das Fenster „Veröffentlichen“ ([engine-h2.md](engine-h2.md)), ganz ohne Quelltext.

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
- `src/pack/scripting/nodes.ts`: die eine Anmeldestelle für Bausteinarten. `run.ts` führt sie aus (höchstens 3000 Bausteine je Schritt, Zustand in `w.mem`, Zufall aus dem Weltzufall), jeder Ablauf trägt seine eigenen Ausgänge mit, auch über Pausen hinweg; `refs.ts` findet Objekte und Orte, `links.ts` prüft Verweise auf andere Abschnitte (im Fenster, im Prüfbericht und beim Einspielen). Kein `eval`.
- `src/pack/sim/balance.ts`: `balanceTables` meldet jede Zahlentabelle an, `boundsOf` hält Grenzen.
- `src/editor/ui/graph.ts` (Knotenfläche) und `ui/picker.ts` (Auswahl mit Suche) sind gemeinsame Bausteine.
- `src/pack/view/scripts.ts`: Bild und Ton der Skripte. In der Gruppe rechnet der Server; Ansagen reisen als Ereignis `script`. Die eigene Figur bewegt das eigene Gerät selbst voraus, darum bekommt sie ihre Bewegung über `pose`.
- `src/pack/scripting/rest.ts`: Ruhe der gemeinsamen Welt während eines Films. Die Geräte melden ihn wie jeden gemeinsamen Film (`t: 'film'`), `Expedition.film` reicht es an die Figur weiter. Ohne Skript geschieht nichts.
- `Project.sift` prüft fremde Abschnitte einzeln; Vergleich und Übernahme benutzen nur Geprüftes.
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
- In der Gruppe läuft ein Film aus einem Skript gemeinsam, und die Welt auf dem Spielserver ruht, bis alle fertig sind: höchstens 10 s auf Nachzügler, insgesamt höchstens 4 Minuten, danach 1,5 s Schutz. Abklingzeiten der Gegner und Bosse laufen dabei weiter. Meldet kein Gerät den Film (Prüfstand, letzter Verbliebener einer Gruppe), ruht die Welt nur 3 s.
- Zieht eine Gruppe mitten im Lauf auf den Server um, laufen Blaupausen dort weiter, auch mit ihren Verweisen auf Gegner und Dinge (siehe `engine-h1.md`).
- Kampfrechnungen spielt ein Bot. Vergleiche sind verlässlich, einzelne Zahlen sind kein Ersatz für einen Menschen. Skripte, Szene und Gelände bleiben dabei außen vor.
- Ältere Fassungen eines Projekts gibt es nur mit Spielserver; ohne ihn helfen Stände.

## Geprüft

- `tests/pack.einspielen`, `pack.scripts`, `pack.balance`, `editor.balance`, `editor.projekt`, `editor.grenzen`: gleiche Karte auf allen Wegen, leeres Paket ohne jede Wirkung, Gruppen mit verschiedenem Inhalt, jede Vorlage fehlerfrei, Vergleich und Übernahme einzeln, Wege der Abhängigkeiten.
- `node e2e/editor-skripte-projekt.mjs [skripte|bausteine|balance|projekt|verweise|bilder]` (vorher `npm run dev`): bedient die Fenster mit Maus und Tastatur und prüft die Wirkung im laufenden Spiel, dazu alle Fenster bei 1366 × 768 und 336 px Breite. `BILDER=<Ordner>` legt Bilder ab.
- `node e2e/editor-einspielen.mjs`: setzt „Trigger, Animation, Klang, Tür“ mit der Maus zusammen, spielt es, speichert, spielt es in einer Wegwerf-Kopie des Repos ein, baut Spiel und Server und vergleicht allein und zu zweit auf beiden Geräten; danach nimmt `--leeren` alles spurlos zurück. Rund zwei Minuten.
- Abnahme Zeile für Zeile: `abnahme/logik-messen.md`.
