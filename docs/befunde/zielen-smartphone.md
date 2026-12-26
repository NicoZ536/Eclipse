# Zielen mit dem Daumen

Wunsch: „mach es so dass man auf dem smartphone auch zielen kann so wie die steuerung für angriffe bei brawlstars und das soll die standard steuerung sein“.

## Bedienung

| Geste auf der Angriffstaste | Wirkung |
|---|---|
| ziehen, loslassen | leichter Angriff in diese Richtung; solange gezogen wird, zeigt der Boden die Trefferfläche |
| kurz antippen | leichter Angriff mit Autoziel wie bisher |
| zurück in die Mitte | Abbruch: Kreuz und „Abbrechen“ über dem Daumen, die Bodenfläche wird grau gestrichelt |
| stillhalten, bis der Ring voll ist | schwerer Angriff ist geladen; loslassen zielt von selbst, ziehen gibt vorher die Richtung vor |
| weit hinausziehen und dort halten (0,28 s) | greift fortlaufend in diese Richtung an und folgt dem Daumen |

Fähigkeiten, Ultimative und Spezialgegenstände zielen genauso: Linie, Fächer oder Kegel für Richtungen, Fläche mit Reichweitenkreis für Bodenziele, Faden und Marke für Einzelziele. Was am Helden wirkt, löst weiter beim Auflegen aus. Ausweichen und Blocken sind unverändert: Ausgewichen wird in Laufrichtung, dafür ist der linke Daumen schon da.

Standard auf Fingergeräten, auch für bestehende Spielstände (fehlende Angabe = Ziehen). Zurück: Einstellungen, Touch, „Angriff: Tippen“.

## Entscheidungen

- **Dauerangriff liegt weit draußen, nicht auf der Zeit allein.** Wer sorgfältig zielt, hält oft länger als eine Drittelsekunde; ein Zeitgeber würde ihm den Schuss wegnehmen und den Abbruch entwerten. Außen halten gleicht dem Sprint am Joystick. Ein schneller Zug bis zum Rand bleibt ein einzelner Angriff.
- **Schwer kommt beim Loslassen, nicht mehr nach Ablauf der Ladezeit.** Nur so lässt er sich zielen, und „Loslassen löst aus“ gilt überall.
- **„Angriff halten: Dauerangriff“** tauscht beide Gesten: still = dauernd mit Autoziel, weit draußen = laden. Keine Kampfart geht verloren.
- **Autoangriff kommt beim Loslassen des Tipps** statt beim Auflegen. Vorher ist nicht zu unterscheiden, ob ein Zug beginnt.
- **Nahkampfhilfe bleibt** (bis 34° zum Gegner, wie am PC), meint beim Ziehen aber den Gegner, auf den der Daumen zeigt, nicht den nächstbesten daneben. Dasselbe gilt für suchende Geschosse.
- **Ein gezielter Angriff wird nachgereicht**, solange der vorige Schlag läuft. Die Richtung zählt vom laufenden Helden aus.
- **Phasenschritt** folgt dem Zug auch im Lauf (sonst gilt Laufrichtung); die Eingabe lenkt dafür kurz mit. **Frostnova** mit „Ferner Frost“ ist jetzt zielbar.
- **Farbe:** Koronagold und Papierton, dünne Innenlinie im Elementton, für Feuer Gold. Keine Schraffur, keine Füllung, kein Rot. Liegt unter den Warnflächen.
- **Zuflucht:** Alle Sperren entscheidet weiter die Simulation. Wo Loslassen nichts bewirkt (nahe den Katern, in ihre Richtung, Fähigkeiten außerhalb des Trainingsplatzes), ist die Fläche schon vorher grau.
- **Koop:** kein neues Protokoll, die Richtung geht über `aimX`, `aimZ` und `targetId`.

## Aufbau

- `src/input/touch/controls.ts` Gesten, `src/input/Input.ts` Richtung und Zielpunkt, `src/input/kit.ts` nächster Schlag der Kette.
- `src/render/fx/aim.ts` Bodenanzeige: ein Zeichenaufruf, fester Puffer, nur beim Ziehen sichtbar; wird mit der Spielwelt nachgeladen. Sie ersetzt die frühere SVG-Fläche über dem Bild. `shapeOutline` in `ui/hud/logic.ts` nutzen seither nur noch Tests.
- `src/render/fx/aimShapes.ts` wahre Maße. Neue Fähigkeiten ohne `hits` brauchen dort einen Eintrag.

## Geprüft

- `tests/input.zielen.test.ts`: echte Eingabe und echte Simulation mit nachgestellten Fingern. Ziehen, Antippen, Abbruch, Laufen und Zielen zugleich, Kette, Dauerangriff, Laden, Bodenziele, touchcancel, Fenster, Drehen, Ausweichen beim Zielen, Zuflucht, frühere Bedienung, Bildhänger.
- `tests/input.zielform.test.ts`: jede gezielte Fähigkeit wird gewirkt und mit ihrer gezeichneten Fläche verglichen (Bahnbreite, Reichweite, Explosion, Fläche, Treffer an vielen Stellen).
- Browser mit echten Berührungen (`src/ui/dev/shots.mjs`, Szenen `touchStrike`, `touchGround`, `touchTexts`, `touchCombat`, `touchOptions`, `touchAim`, `touchKits`), quer 852 × 393 und hochkant.
- Koop mit zwei echten Browsern am echten Dienst (`node e2e/zielen-zuzweit.mjs`): Der andere sieht den Angriff in der gezogenen Richtung (Abweichung 0,002 rad), sieht aber keine Zielanzeige.
- Titelgröße 1495,8 von 1500 kB.

## Offen

- Auf einem echten iPhone noch nicht gespielt: Schwellen (Zielen ab 24 Punkten, Abbruch unter 18, außen ab 86 % des Rings, 0,28 s) und Bildzeit bitte dort bestätigen.
- Die Zielhilfe im Nahkampf kann den Schlag bis zu 34° neben die Anzeige drehen, wenn der Daumen an einem nahen Gegner vorbeizeigt.
- Die Entwicklerszene `touchGuest` scheitert beim Laden (`make is not a function` in `App.build`); den Koop-Fall deckt `e2e/zielen-zuzweit.mjs` ab.
- Fremder Zufallsfehler in der CI: `tests/figures.morning.test.ts` („Mechthild verliert …“) vergleicht Handhöhen zweier Figuren, deren Atmung mit `Math.random()` beginnt (`figures/anim/body.ts`). Scheitert selten (einmal in der CI, 8 von 8 lokalen Läufen grün) und braucht einen festen Startwert.
