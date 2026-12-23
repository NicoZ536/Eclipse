# Der Anfang: Film und erste Mission

Verbindlicher Bauplan. Handlung, Figuren und Satzregeln: `docs/GESCHICHTE.md`. Aussehen: `docs/GRAFIKSTIL.md`.

Auftrag: „eine richtige Anfangs-Cutscene mit richtig filmmäßigen Animationen, welche die Geschichte erklärt“ (mit Sprecher), danach „ein Tutorial, wo man aber nicht merkt, dass es ein Tutorial ist, sondern einfach die erste Mission“.

## Ablauf
1. Neuer Wanderer erstellt → **Film „Die Kette“** (75 bis 95 s).
2. Ohne Ladebild-Bruch weiter in die **erste Mission „Die alte Straße“** (8 bis 12 Minuten): Die letzte Einstellung des Films zeigt den eigenen Helden von hinten auf der Straße, die Kamera hebt sich in die Spielsicht, die Steuerung geht auf. Der Spielort lädt hinter dem Film.
3. Am Ende der Mission kurze Szene **„Die Laterne“** (12 bis 18 s): Reesa rettet die Gruppe.
4. Aufwachen am Feuer in der Letzten Glut. Reesa spricht einen an. Ab hier das normale Spiel.

**Wer sieht das?** Jeder Spielstand ohne `story.flags` `prolog_done`, der noch keine Expedition gespielt hat. Bestehende Spielstände mit Fortschritt bekommen `prolog_done` still gesetzt. Jedes neue Spiel ist ein eigener Spielstand und beginnt darum immer mit Film und Mission, auch wenn das Konto beides kennt; überspringen lässt es sich jedes Mal. Nur wer als neuer Wanderer zuerst in einem Raum spielt, bekommt den Anfang danach angeboten (`prolog_open`). Am Feuer („Am Feuer“, Vision „Der Überfall“) und in den Einstellungen lässt sich der Film jederzeit wieder ansehen; am Feuer auch die Mission wiederholen (ohne Belohnung ein zweites Mal).
**Überspringen:** Film und Laterne jederzeit: Halten auf dem Bildschirm oder einer Taste füllt einen kleinen Ring (0,7 s), beim ersten Antippen erscheint der Hinweis dazu. Die Mission: im Pausenmenü „Mission überspringen“ mit einer Rückfrage; danach geht es mit denselben Belohnungen ans Feuer.
**Einladung:** Wer eine Einladung annimmt, während Film oder Mission läuft, geht sofort mit; Film und Mission werden beim nächsten Alleinspielen angeboten, nicht erzwungen.
**Abbruch:** Seite geschlossen oder Absturz in der Mission: Beim nächsten Start beginnt die Mission am letzten Rastpunkt (vier Stück) oder, wenn das zu aufwendig ist, von vorn ohne Film. Nie hängen bleiben.

## Film „Die Kette“
Erzählerin ist **Reesa**: junge, warme Stimme, ruhig erzählt. Sie ist über hundert Jahre alt, doch der Splitter hat sie jung gehalten; sie hat alles miterlebt. Dass sie es ist, erfährt man erst in Einstellung 7. Sie spricht wirklich (Sprachaufnahme), dazu Untertitel (abschaltbar, folgt der Einstellung für Untertitel; ohne Ton trotzdem verständlich).

| # | Bild | Bewegung | Text |
|---|---|---|---|
| 1 | Goldener Morgen über Feldern, hinten Valtheris. Ein Kind (Reesa, 7) rennt lachend einen Hügel hinauf und bleibt stehen, das Licht im Gesicht. | Kamera fliegt tief über das Korn, steigt mit dem Kind auf, die Sonne geht hinter der Stadt auf. | „Ich war sieben Jahre alt, als ich die Sonne zum letzten Mal gesehen habe.“ |
| 2 | Verschneiter Hof. Fürst Karhaz kniet, seine Tochter Linn im Arm. Er senkt den Kopf auf ihre Stirn. Dann hebt er ihn, der Blick geht zur blassen Wintersonne. | Langsame Fahrt auf sein Gesicht, Schnee treibt durchs Bild. | „In jenem Winter war die Tochter von Fürst Karhaz erfroren. Er schwor: Nie wieder soll es Winter werden.“ |
| 3 | Zitadelle, Schmiedefeuer. Eine riesige Kette schießt in den Himmel, wickelt sich um die Sonne. Zwei helle Gestalten, Bruder und Schwester, halten dagegen und werden mit umschlungen. Unten zieht Karhaz mit beiden Armen. | Kamera reist an der fliegenden Kette entlang nach oben, Umschnitt auf den Ruck, das Bild bebt. | „Also ließ er eine Kette schmieden und zog die Sonne zu sich herunter, damit sie nur noch für ihn scheint.“ |
| 4 | Die Sonne reißt und wird schwarz. Fünf leuchtende Splitter fallen. Ein Schatten rollt über Felder und Stadt, Fenster gehen aus. Das Kind steht auf dem Hügel, der Schatten geht über es hinweg. | Stille für einen Moment, dann Weitwinkel mit fallenden Splittern. | „Aber die Sonne zerbrach. Fünf Splitter fielen vom Himmel. Und überall wurde es dunkel.“ |
| 5 | Altes Schlachtfeld im Mondlicht. Eine Hand greift aus der Erde, Verlorene stehen auf, einer nach dem anderen, Augen glühen auf. | Fahrt knapp über dem Boden zwischen den Aufstehenden hindurch. | „Seitdem bleiben die Toten nicht mehr liegen. Wir nennen sie die Verlorenen.“ |
| 6 | Vier kurze Bilder: der Hohle Hirsch im Nebel, der Gefallene Wächter am Tor, das Ertrunkene Orakel unter Wasser, Karhaz auf dem Thron aus Asche. In jedem glimmt ein Splitter. | Jedes Bild ein eigener harter Schnitt auf einen Schlag der Musik, kleine Bewegung: Kopf drehen, Schwert heben, Augen öffnen, Hand schließen. | „Vier Splitter gehören heute den mächtigsten Wesen im Land. Wer sie alle holt, kann die Sonne befreien. Viele sind losgezogen. Keiner kam zurück.“ |
| 7 | Das Kind hebt im Dunkeln einen kleinen Splitter auf, er erhellt sein Gesicht; Verlorene weichen zurück. Überblendung: dieselbe Geste, erwachsene Hände, eine Laterne. Reesa blickt auf, eine junge Frau. | Kamera umkreist die Hände, das Gesicht ist erst Kind, dann die Frau, die daraus wurde: gleiches Haar, gleiche Augen. | „Den fünften habe ich gefunden. Sein Licht hält die Verlorenen fern, und es hält mich am Leben, seit hundert Jahren.“ |
| 8 | Nächtliche Straße, zwei Wanderer von hinten: der eigene Held mit seiner Klasse und Ausrüstung und sein Gefährte. Am Straßengraben regt sich etwas. | Kamera folgt auf Schulterhöhe, hebt sich in die Spielsicht, Bildbalken fahren auf, Steuerung frei. | „Und dann kamt ihr die alte Straße entlang. Mitten in der Nacht.“ |

„Ihr“ gilt dem Helden und seinem Gefährten. Der Text darf beim Einsprechen leicht geglättet werden, Inhalt und Kürze bleiben.

**Regie:** echte Schnitte, Einstellungsgrößen wechseln, Kamerafahrten mit Beschleunigen und Auslaufen, Schärfe des Blicks durch Licht und Tusche statt Unschärfe. Figuren spielen: Gewicht, Atem, Blick, Nachschwingen von Haar und Stoff, Vorbereitung vor jeder Bewegung. Keine stehenden Bilder, keine gleitenden Füße. Kupferstich wie im Spiel, goldenes Licht vor dem Bruch, danach kaltes Violett mit warmem Splitterlicht. Balken oben und unten; im Hochformat ist das Bild so gesetzt, dass das Wichtige in der Mitte steht (eigene Kamerawerte je Einstellung für hoch und quer).
**Technik:** läuft in der Spiel-Engine, kein Video. Ziel auf dem iPhone 60 Bilder je Sekunde, Einstellungen werden im Voraus gebaut und vorgewärmt, nie sichtbar geladen. Zeit läuft nach der Tonspur; stockt das Gerät, bleibt der Ton richtig und das Bild holt auf. Reduzierte Bewegung: kein Beben, sanfte Fahrten.
**Klang:** Sprecherin, Musik aus dem Vorhandenen passend geschnitten, gesetzte Geräusche aus dem Vorhandenen (Wind, Schmiede, Kette, Bruch, Stille, Flüstern der Verlorenen). Musik weicht der Stimme.

## Mission „Die alte Straße“
Eigene, von Hand gebaute Karte (`MapSpec.scene = 'prolog'`), Nacht, Straße durch Wald und Felder, Gebietsdaten von `woods`. Zu zweit: Held und Gefährte (Aldric, bei Wächterklasse Ilvara). Der Gefährte ist der natürliche Mund für alles, was man wissen muss, sagt es aber als Mensch in der Lage, nie als Anleitung.

**Grundsatz: Die Lage lehrt, nicht der Text.** Jede Stelle ist so gebaut, dass die richtige Handlung nahe liegt und Fehler wenig kosten. Erst wer einige Sekunden nicht weiterkommt, sieht am Bildrand klein die Taste (bestehende Hinweise in `src/ui/hud/hints.ts`, Tastatur, Gamepad, Touch). Wer die Handlung schon kann, sieht nichts. Kein Wort wie „Tutorial“, „Übung“, „Lektion“, keine angehaltene Zeit, keine Fenster mit Erklärtext, keine gesperrten Tasten, keine Punkteliste.

| Stelle | Was passiert | Was man dabei lernt |
|---|---|---|
| 1 Die Straße | Es regnet leicht. Der Gefährte geht voraus, bleibt stehen, wartet, dreht sich um. Hinter der Kurve ein umgestürzter Karren, dahinter Licht. | Bewegen, Kamera, Richtung |
| 2 Der Karren | Kisten versperren den Weg, sie gehen mit einem Schlag kaputt; dahinter liegt etwas Glut und ein Trank. Aus dem Graben steht ein einzelner Verlorener auf. | Angreifen, Angriffsfolge, Aufheben |
| 3 Der Schildträger | Ein Verlorener hinter schwerem Schild: normale Schläge prallen hör- und sichtbar ab, seine Haltung bricht unter schweren. | Schwerer Angriff, Haltung |
| 4 Die Senke | Ein Wegkreuz fällt um, dann wirft sich ein großer Verlorener langsam und weithin angekündigt auf rote Flächen; ringsum ist Platz. | Rote Flächen, Ausweichen |
| 5 Die Brücke | Zwei Bogenschützen am anderen Ende, schmal, ausweichen geht schlecht, die Geschosse kommen im gleichmäßigen Takt. | Blocken, Parieren |
| 6 Das Rasthaus | Verlassenes Haus am Weg, kein Feind. Truhe mit einer besseren Waffe der eigenen Klasse, ein Hebel öffnet den Hof, am Brunnen heilt man. Der Gefährte: „Die ist besser als deine. Nimm sie.“ | Benutzen, Truhe, Inventar, Anlegen, Tränke |
| 7 Der Hof | Sechs schwache Verlorene kommen als dichter Pulk durch das Tor. | Fähigkeiten, mehrere treffen |
| 8 Der Schrein | Ein alter Sonnenschrein glimmt auf, als man ihn berührt: Wahl aus drei Segen. Der Gefährte staunt. | Segen |
| 9 Der Hinterhalt | Ein Baum stürzt um, der Gefährte wird getroffen und liegt am Boden, zwei schwache Gegner. | Aufrichten, Ziel wählen |
| 10 Die Kreuzung | Zwei Wege, eine Markierung auf der Karte, eine Nische abseits mit Beute. | Karte, Erkunden, Wegweiser |
| 11 Der Karrenführer | Wellen an der Barrikade, dann ein erster richtiger Gegner mit Namen und zwei Angriffsarten: „Der Karrenführer“, einst Kutscher dieser Straße. Die ultimative Fähigkeit ist genau hier voll. | Ultimative Fähigkeit, alles zusammen |
| 12 Zu viele | Der Karrenführer fällt. Dann stehen ringsum Dutzende auf. Man kämpft, solange man will; irgendwann sinkt man auf die Knie. Kein Game over: Ein Licht kommt die Straße entlang. | Übergang in „Die Laterne“ |

**Tod vorher:** Man steht an der letzten sicheren Stelle wieder auf, der Gefährte hat einen weggezogen („Ich hab dich. Weiter.“). Gegner werden beim zweiten Mal etwas schwächer.
**Belohnung:** Stufe 2, die gefundene Waffe, etwas Glut und Material. Der Aufstieg am Feuer führt zu Talla (Talente, Attribute), Material zu Brannoc (Schmiede), Reesa zum Portal: Die Wege in der Zuflucht zeigen so nacheinander, wozu die Gebäude da sind, wieder ohne Anleitung.
**Szene „Die Laterne“:** Der Held kniet, Verlorene schließen den Kreis. Laternenlicht fällt durch sie hindurch, sie weichen, zerfallen, fliehen. Reesa tritt ins Bild, hebt die Laterne, sieht einen an. Reesa (gesprochen): „Steh auf. Ich bin bei dir. Hier draußen bleibt keiner lange tot. Und keiner lange am Leben.“ Weißblende ins Feuer der Letzten Glut.

## Schnittstellen
`src/contracts/film.ts` (Film), `MapSpec.scene`, `ScreenId 'film'`, `Backdrop { kind: 'film' }`, Flags `prolog_done`, `film_seen`.

| Wer | Dateien |
|---|---|
| Film | `src/film/**` (Drehbuch, Zeitachse, reine Rechnung), `src/render/film/**` (Szenen, Kamera, Darsteller), `src/ui/film*` (Balken, Untertitel, Überspringen), `src/audio/film.ts`, `public/audio/film/**`, Einhängen in `src/render/backdrop.ts` |
| Mission | `src/sim/world/prolog/**`, `src/sim/world/gen/prolog*`, `src/data/prolog/**`, Hinweise `src/ui/hud/hint*`, Ablauf in `src/app/App.ts` und `src/app/prolog.ts`, `src/meta/**` (Flags, Belohnung, Überspringen), Anschluss in der Zuflucht (`src/sim/world/hub.ts`, erstes Gespräch) |

Der Film ruft nie die App. Die App startet ihn über `FilmApi.play()` und erfährt das Ende. Solange der Film fehlt, meldet `idleFilm()` sofort „fertig“; die Mission bleibt dadurch für sich prüfbar.
