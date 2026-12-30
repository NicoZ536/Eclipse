# Gameplay, Spielstände, Testzustände (Paket E4)

Drei Fenster des Debugging-Modus. Alles wirkt nur im Sandkasten des Editors; dauerhaft wird allein, was im Reiter „Dauerhaft“ steht und mit dem Projekt eingespielt wird. Jeder Eingriff steht im Verlauf (Strg+Z, Strg+Umschalt+Z).

## Gameplay

Oben die Schnellleiste mit neun Schaltern. Was an ist, leuchtet und steht zusätzlich links unten im Bild; „Alles normal“ (Umschalt+F8) schaltet jeden Eingriff ab, auch festgehaltene Werte, abgeschaltete Synergien und die Zeit.

| Reiter | Inhalt |
| --- | --- |
| Spieler | Leben, Energie, Ausdauer, Ultimative, Schild, Tränke; 16 Kampfwerte, die nach einer Änderung festgehalten werden; Level, Erfahrung, Klasse, Begleiter, Name, Attribute, freie Punkte; Spieltempo, Laufzeit, Spielzeit; Werteblatt des Spiels |
| Welt | Teleport per Klick ins Bild oder zu einem Ziel der Liste; Gegner besiegen und einfrieren, Raum abschließen, Tore öffnen; Schritt überspringen, Auftrag abschließen, Lauf gewinnen, verlieren, von vorn, andere Szene |
| Gepäck | Angelegtes und Gepäck, alle 763 Gegenstände mit Suche und Filter; geben, anlegen, duplizieren, würfeln, Seltenheit, Level, Schmiedestufe, Eigenschaften, Prägungen, legendäre Wirkung; ganze Sets und volle Ausrüstung |
| Können | Belegung, Fähigkeiten, Talente je Zweig, Segen des Laufs, Synergien auslösen oder abschalten |
| Vorräte | Münzen, Rohstoffe, Gebäude der Zuflucht, Heiligtum |
| Fortschritt | Kapitel und Etappen, Gebiete, Schwierigkeiten, Bosse, Ziele, Aufzeichnungen, Merker; Aufträge starten |
| Dauerhaft | Projektabschnitt `gameplay`, siehe unten |

Ziehen: Gegenstand auf einen Platz legt an, ins Gepäck gibt oder legt ab; Fähigkeit auf einen Platz belegt ihn. Rechte Taste zeigt überall, was geht.

| Kürzel | Wirkung |
| --- | --- |
| Umschalt+T | Teleport: der nächste Klick ins Bild versetzt den Wanderer, mit Umschalt mehrmals, Esc beendet |
| Umschalt+F5 | Unverwundbar |
| Umschalt+F3 | Heilen |
| Umschalt+F4 | Alle Gegner besiegen |
| Umschalt+F8 | Alles normal |
| Umschalt+R | Abklingzeiten zurück |

## Testzustände

„Lage sichern“ (Strg+Umschalt+D) hält die ganze Lage fest: Welt, Gegner, Geschosse, Zufall, Auftrag, Karte, Wanderer, Spielstand und Kamera, dazu Vorschaubild, Name und Notiz. Laden stellt sie Bit für Bit wieder her, auch aus einer anderen Szene, nach dem Neuladen und aus einer Datei. Neun Schnellplätze: **Strg+1 bis 9** sichert, **1 bis 9** lädt. Zwei Lagen, oder eine und die jetzige, lassen sich vergleichen.

## Spielstände

| Gruppe | Darf man |
| --- | --- |
| Läuft gerade | alles ändern, wirkt sofort |
| Kopien | alles ändern; liegen in der Ablage des Editors |
| Echter Spielstand | ansehen, vergleichen, als Kopie holen. Mit Schloss, Felder gesperrt |
| Automatische Sicherungen des Sandkastens | dasselbe |

„Sichern“ legt den laufenden Stand als Kopie ab, „Echten holen“ den vom Server. Doppelklick lädt in den Sandkasten; Rückgängig bringt danach die vorige Lage zurück. Dazu Duplizieren, Umbenennen, Notiz, Zurücksetzen (wie beim Anlegen oder ganz neu), ältere Fassungen vom Server, Vergleichen, Datei hinaus und herein (Knopf oder hineinziehen). Reiter wie im Gameplay-Fenster, dazu „Rohdaten“ (der ganze Stand als Baum) und „Prüfung“ (dieselben Regeln und Umstellungen, mit denen das Spiel Stände lädt; „Übernehmen“ speichert das Ergebnis).

## Verlauf

Alles hier lässt sich zurücknehmen, auch Löschen, Überschreiben und Umbenennen von Testzuständen, Schnellplätzen und Spielstandkopien, jeder Szenenwechsel (auch ein versehentliches Strg+R) und alles vor „Spiel ganz neu laden“. Der Verlauf kennzeichnet, was dauerhaft im Projekt steht, was nur im Sandkasten gilt und was die Ablage betrifft. Wer nach einem Rückgängig anders weitermacht, findet den alten Weg unter „Verlassene Wege“ und kehrt mit einem Klick dorthin zurück.

## Befehle

`player.*`, `inventory.*`, `ability.*`, `quest.*`, `combat.*`, `state.*`, `save.*`, `gameplay.reset`. Alle stehen in der Suche (Strg+P). Beispiele: `player.teleport 40 60`, `player.setSpeed 9`, `inventory.giveSet …`, `quest.start …`, `state.quickSave 1`, `save.copyReal`.

## Aufbau

- `src/editor/modules/gameplay`: `game/ops.ts` Eingriffe in den Spielstand (reine Funktionen, auch für Kopien), `game/live.ts` Eingriffe in die laufende Welt, `game/forge.ts` Gegenstände. Außen arbeitet jede Ansicht an einem `Target` (`target.ts`): laufendes Spiel oder Kopie. So zeigt der Spielstand-Editor dieselben Ansichten.
- `src/editor/modules/states`: `game/graph.ts` packt ein Objektgeflecht samt Kreisen, `game/names.ts` benennt Dinge aus den Verzeichnissen des Spiels, `game/sim.ts` nimmt und setzt die Welt, `game/trace.ts` schreibt Eingaben mit. Enthält ein Kampf laufende Abläufe (Funktionen), die sich nicht in eine Datei schreiben lassen, wird beim Laden in einer frischen Welt der Mitschnitt nachgespielt.
- `src/editor/modules/saves`: `game.ts` liest, prüft und lädt Stände, `shelf.ts` verwaltet Kopien.

### Für andere Module

```ts
const states = kit.part<StatesPart>('states');
const lage = states.capture();        // rund 1 bis 3 ms
await states.restore(lage);           // { exact, … }; restoreNow(lage) sofort, in derselben Szene
states.toFile(lage);                  // JSON-fähig, für Dokumente der Art `state`
states.sum();                         // Prüfsumme der Welt
```

### Projektabschnitt `gameplay`

`src/pack/shape/gameplay.ts` (Form und Prüfung), `src/pack/sim/gameplay.ts` (Wirkung): Grundwerte, Zuwachs und Startattribute der Klassen; Startlevel, Startvorräte und Startausrüstung neuer Wanderer; zusätzliche Tränke, Ladung der Ultimativen und Startsegen jeder Expedition. Gegner, Beute und Preise gehören zu „Balancing“.

## Sicherheit

Der echte Stand kommt über `GET /api/dev/saves` und `GET /api/dev/save`, beide nur für das Entwicklerkonto und nur für dessen eigenen Stand. Schreiben kann über diese Adressen niemand; der Editor hat dafür auch keinen Code. Getestet in `tests/server.dev.test.ts` und `tests/editor.saves.test.ts`.

## Grenzen

- **Spielstände enthalten keinen Ort.** Das Spiel beginnt immer in der Zuflucht. Die „Position“ einer Kopie ist eine Angabe des Editors und gilt nur beim Laden im Sandkasten. Eine offene Expedition des Stands wird dort ausgelassen, denn ihre Welt gibt es nicht mehr. Wer mitten in einer Lage weitermachen will, nimmt einen Testzustand.
- **Mitschnitt:** Er reicht 54 000 Schritte (15 Minuten) zurück und beginnt in ruhigen Momenten neu. Dauert ein Kampf ohne Pause länger, fehlen nach dem Neuladen einzelne Abläufe; der Editor sagt das beim Sichern und beim Laden. In zwei Aufträgen (`morning_lantern`, `morning_sleepless`) ist immer ein Ablauf offen, dort zählt die Zeit ab dem Start. In derselben Welt bleibt das Laden genau.
- **Fassung des Spiels:** Ein Testzustand passt zum Bau, in dem er entstand. Ändern sich Regeln oder Karten, kann das Nachspielen abweichen; auch das wird gemeldet.
- **Werte über dem Möglichen** bei Gegenständen gelten sofort, das Spiel begrenzt sie aber beim nächsten Laden des Spielstands. Der Editor weist am Gegenstand darauf hin.
- **Kampfwerte** hält der Editor nur im Sandkasten fest; sie stehen in keinem Spielstand.
- **Nur fürs Auge:** Funken, Schadenszahlen und Klänge gehören nicht zur Lage. In der Pause geladen, füllen sich Minikarte und Lebensbalken erst mit den nächsten Schritten.
- **Prolog:** Testzustände sind in Expeditionen und der Zuflucht geprüft, nicht im Prolog.

## Geprüft

- `tests/editor.states.test.ts`, `editor.gameplay.test.ts`, `editor.saves.test.ts`, `pack.gameplay.test.ts`, `server.dev.test.ts`.
- Im Browser mit echter Maus und Tastatur: `npm run dev`, dann `node e2e/editor-spiel.mjs [Abschnitt …]` mit den Abschnitten `staende spieler welt gepaeck koennen fortschritt dauerhaft spielstaende schmal`. Der Durchlauf stellt den Spielserver nach und meldet jeden schreibenden Zugriff auf echte Stände. `schmal` misst alle Reiter bei 320 und 640 px auf Überstand. `BILDER=ordner` legt Bilder ab, `W=1366 H=768` prüft kleine Bildschirme.
