# Leistung, Netzwerk und Diagramme (Paket E7)

## Leistung (Fenster „Leistung“, `profiler`)

Gemessen wird nur, solange das Fenster offen ist, eine Aufnahme läuft oder eine Prüfung zuhört. Sonst hängt nichts davon am Spiel.

| Ansicht | Was sie zeigt | Bedienung |
|---|---|---|
| Übersicht | Bilder je Sekunde, Min/Schnitt/Max, 1-%- und 0,1-%-Tief, Bildzeit, Rechenzeit, Editoranteil, Grafikzeit, Aufrufe, Dreiecke, JS-Speicher; ein Satz dazu, was bremst; Verläufe, Verteilung, alle Zähler | Ziehen im Diagramm: Kennwerte nur für diesen Zeitraum. Klick: dieses Bild untersuchen |
| Ruckler | jedes hängende Bild mit dem, was darin mehr Zeit brauchte als sonst (Teil des Spiels, Editor, Browser, neue Figuren, Programme, Texturen, aufgeräumter Speicher, Ereignisse) | Klick öffnet das Bild |
| Bild | Ablauf eines Bildes als Flammenansicht, alle Werte | Pfeile: Bild davor und danach |
| Szene | ein Bild, Aufruf für Aufruf gezählt: Stufen, teuerste Objekte, Requisitenarten in den Stapeln, Materialien, Grafikspeicher | Klick rahmt das Objekt im Bild ein und wählt es aus. Auge: nimmt es aus dem Bild und misst neu (rückgängig machbar) |
| Stufen | dieselbe Stelle in Niedrig, Mittel, Hoch; „Wie auf dem iPhone“ prüft Aufrufe und Dreiecke in dessen Bildgröße und Einstellung | stellt danach alles zurück |
| Aufnahmen | gespeicherte Aufnahmen, Vergleich zweier (A gegen B), JSON, CSV für Excel, Laden aus Datei, dieselbe Szene starten | zwei anhaken = vergleichen |

`Alt+R` beginnt und beendet eine Aufnahme (höchstens 36.000 Bilder, zehn Minuten bei 60 Bildern je Sekunde). Unter „…“: Grenzwerte. Vorgabe ist das iPhone: 150 Aufrufe, 250.000 Dreiecke, dazu 33,4 ms je Bild. Wer länger darüber liegt, bekommt eine Warnung in der Meldungszeile.

**Begriffe.** Die *Bildzeit* reicht vom Beginn eines Bildes bis zum Beginn des nächsten. Sie zerfällt restlos in *Rechenzeit Spiel*, *Editor* und *Browser, Grafikkarte, Warten*. Das 1-%-Tief ist das Mittel der langsamsten 1 % der Bilder als Bildrate; gibt es zu wenige Bilder, steht „–“. Ein *Ruckler* steht länger als 24 ms und länger als das 1,6-Fache der Bilder davor. Verschachtelte Abschnitte zählen nur innen.

### Aufbau

- `profiler/stats.ts`: Spalten, Kennwerte, Ruckler, Befund, Vergleich, Dateien. Rein, ohne DOM.
- `profiler/game.ts` und `game/`: `probe.ts` legt sich um Methoden des Spiels und verschwindet beim Abschalten; `gpu.ts` misst auf der Grafikkarte; `scene.ts` zählt ein Bild aus.
- `profiler/share.ts`: Zeitgeber und Zeichenrückrufe der äußeren Editorseite, damit deren Kosten nicht dem Spiel zugerechnet werden.
- `board.ts`, `views.ts`, `tools.ts`: Stand und Ansichten.

### Für andere Module

```ts
const p = kit.part<ProfilerPart>('profiler');
const off = p.watch();                 // misst, bis off() gerufen wird
p.summary(10).fps.low1;                // Kennwerte der letzten zehn Sekunden
p.start('Kampf'); p.mark('Boss da'); const aufnahme = p.stop();
const szene = await p.capture();       // Aufrufe je Stufe, Objekte, Materialien
```

## Netzwerk (Fenster „Netzwerk“, `network`)

Der Editor hat keine Verbindung zum Spielserver. Der Prüfstand lässt deshalb einen Host und bis zu drei Mitspieler in diesem Fenster miteinander spielen, aus den Klassen des Spiels: Raumwelt des Servers (`RoomWorld`, `HostLink`, `replicate`, `protocol`), auf der anderen Seite je Mitspieler `Line` und `ClientSession` mit eigener Karte. Nachgebildet sind nur die Leitung dazwischen (`game/wire.ts`) und die Begrüßung des Dienstes (`Bench.dial`, nach `server/rooms/Rooms` und `Expedition`).

| Ansicht | Was sie zeigt und kann |
|---|---|
| Karten oben | Status, Ping, Rückstand des Bildes, Abweichung, Empfang, Versand. Auge: Sicht dieses Mitspielers im Bild des Spiels. „…“ oder Rechtsklick: Funkloch, trennen, eine Zeit unerreichbar, Nachricht beschädigen, entfernen |
| Leitung | Vorlagen Ideal, WLAN, Mobilfunk, Tunnel; Latenz, Schwankung, Verlust, Bandbreite je Richtung, vertauschte und beschädigte Nachrichten, regelmäßige Funklöcher; Verläufe nach Verzögerung, Art und Richtung. Jede Änderung ist rückgängig machbar |
| Nachrichten | jede Nachricht mit einer lesbaren Zeile; Filter nach Mitspieler, Art, Richtung, Zustand, Inhalt; Klick zeigt alles |
| Abgleich | Karte von oben: Ring = Host, Punkt = Mitspieler, Strich = Unterschied; Zahlen je Figur. Klick zeigt dorthin (echter Befehl), WASD und Leertaste steuern von Hand |
| Verlauf | Verbindungen, Abbrüche, Dauer bis zur Rückkehr, unlesbare Nachrichten, sichtbare Versetzungen |
| Test | Synchronisationstest: je Leitung eine Gruppe, danach Ruhe, dann muss überall dasselbe stehen. Bericht als JSON oder Text, abgelegt |

`Alt+N` startet und beendet. Zeigt das Bild die Sicht eines Mitspielers und steht der Editor auf „Spielen“, steuerst du ihn selbst. „Zurück“ startet die vorige Szene mit demselben Startwert von vorn.

**Abweichung** heißt: Unterschied zu dem Ort, der beim Host *zur selben Weltzeit* galt, bei der eigenen Figur *nach derselben Eingabe*. Das Bild anderer Figuren läuft absichtlich 80 ms und mehr hinterher; der bloße Abstand „jetzt“ steht daneben.

**Urteil des Tests.** *Fehler* ist nur, was auch bei schlechter Leitung nicht sein darf: verschiedener Endstand, verlorene Treffer ohne Unterbrechung, unlesbare Nachrichten ohne Beschädigung, kein Beitritt. Zurückspringen und Abbrüche auf schlechter Leitung heißen *spürbar, aber richtig*.

```ts
const n = kit.part<NetworkPart>('network');
n.start({ players: 3, foes: 6 }); n.bench!.cut(1, 5); n.summary(); await n.stop();
const bericht = await n.test({ seconds: 20 }); bericht.ok;
```

## Diagramme (`ui/chart.ts`)

`timeChart` (Linie oder gestapelt), `histogram`, `flameChart`; dazu `Ring` (Ringpuffer), `ChartLink` (gemeinsamer Ausschnitt, Fadenkreuz und Auswahl), `COLORS`, `num`.

```ts
const werte = { t: new Ring(3000), v: new Ring(3000) };
const c = timeChart({ title: 'Schaden', unit: 'je s', span: 30, series: [{ label: 'Held', color: COLORS[0] }], source: { get first() { return werte.t.first; }, get end() { return werte.t.end; }, x: (i) => werte.t.at(i), y: (_s, i) => werte.v.at(i) } });
host.append(c.el); c.draw(); view.tidy.add(c);
```

Überall gleich: Zeigen = Werte, Ziehen = Zeitraum, Klick = Stelle, Mausrad = Zoom, Umschalt + Ziehen = Verschieben, Doppelklick = zurück; mit der Tastatur Pfeile, `+`, `-`, Pos1, Ende, Eingabe, Esc. In der Legende blendet ein Klick eine Reihe aus, mit Strg nur sie ein. Die acht Farben sind gegen den Fenstergrund auf Unterscheidbarkeit bei Farbfehlsichtigkeit gerechnet; mehr als acht Reihen zusammenfassen. So zeigt „Rechenzeit nach Teilen“ acht Gruppen; „Alle Teile“ klappt die 15 Abschnitte auf.

`ui/tabrow.ts` hält die Reiter einer Ansicht in einer Zeile; was nicht hineinpasst, steht unter „Mehr“.

## Platz im Editor

Beide Fenster öffnen unten im breiten Bereich. Breit und flach stehen Diagramme nebeneinander und die Mitspieler links; schmal rückt alles untereinander.

## Ablage

Kein Projektabschnitt: Messungen ändern nichts am Spiel. Aufnahmen liegen als Dokumente der Art `recording` mit Kennung `profile-…`, Netzberichte als `report` mit `netreport-…`, Grenzwerte im Speicher dieses Browsers.

## Grenzen

- **Grafikzeit** braucht `EXT_disjoint_timer_query_webgl2`. Meist gibt es sie in Chrome und Edge am Rechner, in Safari und Firefox nicht. Dann steht „nicht verfügbar“ mit Grund und ersatzweise die Zeit, bis die Karte mit einem Bild fertig war (auf etwa 4 ms genau).
- **JS-Speicher** nennen nur Chrome und Edge, und er schließt Puffer ein. Teilt sich die Seite ihren Prozess mit anderen, friert der Browser den Wert für etwa 20 Minuten ein; dann steht „nicht verfügbar“ statt einer alten Zahl.
- **Audioquellen** zählen Einzelklänge und Schleifen; Musik und Atmosphäre stehen in einer eigenen Zeile. Der **Grafikspeicher** ist aus Maßen und Formaten errechnet; kein Browser nennt ihn.
- Stil, Layout und Malen des Browsers stehen unter „Browser, Grafikkarte, Warten“; bei langen Bildern nennt Chrome sie einzeln, dann erscheinen sie als Ursache.
- „Wie auf dem iPhone“ stimmt für Aufrufe und Dreiecke, nicht für Zeiten.
- Ein Stapel zeichnet viele Requisiten in einem Aufruf. Seine Grafikzeit lässt sich nicht auf einzelne Requisiten verteilen, die Dreiecke schon.
- Der Prüfstand rechnet auf einem Rechner und mit einer Uhr: Verschieden schnelle Geräte und das Verhalten von Webserver und Betriebssystem prüft weiterhin `e2e/netzprobe.mjs`. Die Zeit läuft in Schritten von 1/60 s, darum zeigt auch die ideale Leitung rund 33 ms Ping. Gegner stellt der Prüfstand auf, die Räume der Karte bleiben leer.
- Wiederholungen nach Verlust sind vereinfacht (200 ms und zwei Laufzeiten, dann doppelt so lang).
- Solange das Bild die Sicht eines Mitspielers zeigt, gibt es keine eigene Szene; Hierarchie und Inspektor sind dann leer.

## Änderungen am Spielcode

Ohne Wirkung im Spiel: `World.lap` (Marken der Abschnitte eines Simulationsschritts, sonst `null`), Namen an Netzen der Umgebung (Bewuchs, Boden, Wasser, Wetter, Bodenringe, Zonen, Requisiten) und die Art je Platz in `userData.kinds` der Requisitenstapel.

## Prüfen

`npx vitest run tests/editor.` (Rechnung, Messstellen, Leitung, Prüfstand, Test) und, bei laufendem `npm run dev`, `node e2e/editor-messen-netz.mjs [--bilder ordner]`: bedient beide Fenster mit Maus und Tastatur, prüft die Wirkung im laufenden Spiel und jede Ansicht bei 320, 350, 600 und 950 px Breite auf Überlauf, abgeschnittene Zahlen und umbrochene Leisten. Es zeichnet ohne Grafikkarte nicht wirklich; mit `--zeichnen` schon, dann aber sehr langsam. Aufrufe, Dreiecke, Bilder je Sekunde, JS-Speicher und Netzbytes vergleicht der Lauf mit einer zweiten, unabhängigen Quelle.
