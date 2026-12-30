# Debugging-Modus: Architektur

Der Debugging-Modus ist ein Editor, der das echte Spiel in einem Rahmen (iframe) laufen lässt und von außen untersucht und verändert. Er ist eine eigene Seite mit eigenem Bau. Das Spiel kennt ihn nicht.

## Zwei Seiten, zwei Welten

| Teil | Seite | Quelltext | Aufgabe |
|---|---|---|---|
| Außen | `editor.html` | `src/editor/{main,core,ui,shell}`, `modules/<id>/index.ts` | Menüs, Fenster, Verlauf, Projekt, Ablage |
| Innen | `editor-spiel.html` | `src/editor/game/**`, `modules/<id>/game.ts` | startet das vollständige Spiel im Sandkasten und reicht es als `Kit` hinaus |

Beide Seiten sind getrennte JavaScript-Umgebungen. Lüde der äußere Teil selbst `three` oder `src/sim`, bekäme er eine zweite Kopie, die mit dem laufenden Spiel nichts zu tun hat: Änderungen gingen ins Leere, `instanceof` schlüge fehl. Deshalb gilt:

- Außen nur `import type` aus dem Spiel. Werte kommen über `ctx.game.kit` oder den Spielteil des Moduls (`kit.part<T>('<id>')`).
- Innen nichts aus `src/editor/ui` oder `src/editor/shell`.
- Das Spiel (`src/**` außer `src/editor`) lädt nie etwas aus `src/editor`.

`tests/editor.grenzen.test.ts` prüft alle drei Regeln.

## Ablauf eines Bildes

`boot.ts` baut das Spiel wie `src/main.ts`, nur mit Sandkasten-Ablage, und setzt sich an wenige Stellen: `Clock` zerlegt die Zeit (Pause, Einzelschritt, Zeitfaktor), `View` übernimmt auf Wunsch die Kamera und zeichnet Hilfslinien über das fertige Bild, `Gate` fängt im Bearbeiten-Betrieb Maus und Tasten ab. Danach meldet `kit.emit('frame')` das fertige Bild. Vor und nach jedem Simulationsschritt kommen `before` und `after`, jedes Spielereignis kommt als `sim`.

## Projekt und Inhaltspaket

Alles, was der Editor dauerhaft ändert, steht als reines JSON in Projektabschnitten und beschreibt nur Abweichungen vom Spiel. Jeder Abschnitt hat unter `src/pack` eine Form und eine Anwendung. Dieselbe Anwendung läuft

1. sofort in der Vorschau des Editors (`Kit.pack`) und
2. nach dem Veröffentlichen oder Einspielen dauerhaft im Spiel, auch im Spielserver, wenn sie Regeln betrifft.

Zu den Spielern führen zwei Wege: das Fenster „Veröffentlichen“, bei dem der Server das Projekt selbst prüft und ausliefert ([engine-h2.md](engine-h2.md)), oder `npm run editor:einspielen <datei>`, das es als Inhaltspaket in den Quelltext legt und mit der nächsten Fassung des Programms ausliefert. Gibt es beides, gilt nur die veröffentlichte Fassung; wird sie zurückgenommen, gilt wieder das Eingebaute. Einen dritten Weg gibt es nicht, das ist Absicht.

Änderungen an der laufenden Welt (Leben eines Gegners, Teleport, gespawnte Figuren) gehören nicht ins Projekt. Sie gelten, bis die Szene neu beginnt, und lassen sich als Testzustand sichern.

## Zustände auf einen Blick

| Was | Wo | Lebensdauer |
|---|---|---|
| Laufende Welt | `kit.world` | bis zur nächsten Szene |
| Projekt | `ctx.project`, Ablage `project` | gespeichert, mit bis zu 20 älteren Fassungen |
| Testzustände, Aufzeichnungen, Prüfungen, Berichte, Spielstandkopien | `ctx.docs` | gespeichert |
| Fensteranordnung | Speicher des Browsers, benannte in `ctx.docs` | gespeichert |
| Echter Spielstand | Spielserver, Speicher des Spiels | wird nur gelesen und nur als Kopie benutzt |

## Bau

`npm run build` baut zuerst das Spiel, dann mit `vite.editor.config.ts` den Editor in denselben Ordner. Alle Editor-Dateien liegen unter `editor/` sowie in den beiden HTML-Seiten; der zweite Bau verändert keine Datei des Spiels. Der Spielserver liefert diese Pfade nur dem Entwicklerkonto aus.
