# Laden ohne Blockade

Zweig `claude/opt-laden`, Ausgangswert `c97fa4af`. Gemessen im Prüfbrowser (Chromium, vier Kerne, Softwaregrafik). **Nichts davon ist auf einem iPhone oder in Safari gemessen.** Wo es unten um Safari geht, stammt die Aussage aus dem Quelltext von WebKit und ANGLE.

## Kurzfassung
- **Hinter dem Ladebild blockiert der Hauptfaden höchstens noch rund 100 ms am Stück**, vorher bis 1231. Das Ziel von 200 ms ist überall erreicht.
- **Titel → Zuflucht bei 10 Mbit, leerer Speicher: 6,7 → 5,0 s.** Erste Mission 9,5 → 8,1 s.
- **Zuflucht → Expedition ist über die Leitung gleich schnell geblieben.** Der Aufbau eines weiteren Gebiets dauert ohne Drosselung 50 bis 160 ms länger, dafür ohne Hänger.
- **Große Netze gehen im Spiel Feld für Feld hinüber.** Nahstufen kommen erst auf die Grafikkarte, wenn eine Kamera heranfährt.
- **Bild gleich:** alle verglichenen Szenen bildpunktgleich.

## Die Ursachen
1. **Rückstau statt Schub.** Die 18 MB Requisiten waren nur ein Teil: Beim Betreten des Waldes gingen 41,5 MB in einer Aufgabe hinaus. Kopieren kostet wenig, aber der Browser hat nur begrenzt Platz für Unbestätigtes. War er voll, stand `bufferData` bis zu 590 ms.
2. **Das Heldenbild der Anzeige.** Es bestellte im ersten Bild der Zuflucht neue Shader, fragte sie sofort ab und warf sie danach weg. Auch das Wegwerfen (`deleteProgram`) wartet auf den Übersetzer. Zusammen rund 1 s, und beim nächsten Bild von vorn.
3. **Alles im ersten Bild.** Figuren, Bewohner und benutzbare Dinge entstanden erst mit ihm, samt 15 MB Hochladen.
4. **Musik gegen Welt.** Das Titelstück (2,1 MB) nahm sich beim Laden die halbe Leitung, obwohl es gleich verklingt.

## Vorher und nachher
Median aus drei Läufen, dahinter die Spanne. Zweimal alt vor neu, einmal vertauscht, immer allein auf dem Rechner.

**Längste Blockade und Gesamtzeit, ms** (`takt.mjs`, hohe Stufe)

| Ort | Blockade vorher | nachher | gesamt vorher | nachher |
|---|---|---|---|---|
| Zuflucht | 1147 (1077–1231) | 86 (78–94) | 3234 (3087–3523) | 2448 (2341–2611) |
| Wald | 419 (416–493) | 62 (60–65) | 2031 (1979–2058) | 2010 (1861–2356) |
| Valtheris | 94 (85–97) | 51 (unter 50–57) | 1365 (1350–1452) | 1521 (1485–1526) |
| Heiligtum | 91 (88–97) | 71 (unter 50–73) | 1447 (1363–1464) | 1573 (1505–1612) |
| Aschelande | 92 (91–97) | 58 (58–59) | 1474 (1452–1533) | 1525 (1515–1621) |
| Zitadelle | 68 (65–79) | unter 50 | 933 (932–950) | 1091 (1033–1143) |
| Erste Mission | 259 (253–263) | 62 (52–63) | 1949 (1936–1996) | 1653 (1621–1956) |

L4 nannte 330 bis 720 ms. Der Ausgangswert ist hier in der Zuflucht höher, weil das Heldenbild je nach Zeitpunkt mitzählt.

**Über die Leitung, ms** (`nachladen.mjs --liste`, 10 Mbit, 60 ms)

| Weg | vorher | nachher |
|---|---|---|
| Titel → Zuflucht, leer | 6690 (6677–6787) | 5026 (4917–5035) |
| Titel → Zuflucht, zweiter Start | 2768 (2680–2876) | 2674 (2605–2734) |
| Titel → erste Mission, leer | 9506 (9388–9533) | 8144 (8105–8150) |
| Titel → erste Mission, zweiter Start | 6368 (6360–6368) | 5396 (5389–5404) |
| Zuflucht → Wald nach 9 s am Feuer, frei, leer | 3326 (3204–3329) | 3262 (3070–3313) |
| Zuflucht → Wald, zweiter Start | 3122 (2640–3125) | 2754 (2696–2756) |
| Zuflucht → Zitadelle, leer | 829 (818–907) | 728 (716–859) |
| Zuflucht → Zitadelle, zweiter Start | 584 (530–652) | 637 (592–686) |
| Titel nach Neuladen im Augenblick der Ankunft | 695 (674–805) | 1124 (1092–1209) |

Beim leeren Start gehen vor der Ankunft 6,6 statt 8,2 MB hinüber. Danach änderte sich noch, wann der Requisitenhelfer anläuft. Am Endstand nachgemessen, je drei Läufe: Titel → Zuflucht leer 4998 (4910–5001), zweiter Start 2626 (2611–2644), `takt.mjs` Zuflucht 91 (86–93) und gesamt 2564 (2324–2581). Die übrigen Zeilen stammen von kurz davor.

**Im echten Spielablauf, längste Aufgabe in ms** (`ruckler.mjs --min 1 --drossel 1 --grenze 12`)

| Abschnitt | vorher | nachher |
|---|---|---|
| Lager betreten | 343 (326–368) | 88 (85–95) |
| … Aufgaben über 50 ms | 44 (43–47) | 5 (5–9) |
| Aufbruch | 232 (230–232) | 69 (50–98) |
| Heimkehr | 52 (52–57) | 50 (50–54) |

Fenster, Wege und Kampf sind unverändert (höchstens 26 ms). Der Abschnitt „Boss“ dieses Werkzeugs scheitert in beiden Ständen an derselben Stelle und liefert keine Werte.

**Rechenzeit je Bild, ms** (`perf.mjs`, vierfach gedrosselt): Wald 5,8 (5,6–6,9) und 6,1 (5,5–6,6), Zuflucht 2,0 (1,8–2,3) und 2,1 (2,1–2,2), also gleich.

**Puffer auf der Grafikkarte, MB** (gezählt, mittlere Stufe): Zuflucht 40,3 → 37,1, Wald 60,1 → 58,5.

**Ohne Unterschied:** `laden.mjs` besteht in beiden Ständen jede Prüfung, in jedem der drei Läufe: Bei einer Sekunde Stillstand des Hauptfadens zeigt das Ladebild 52 bis 53 verschiedene Bilder, hochkant, quer und am PC. `last.mjs --minuten 1`: 15 kB/s je Spieler, längste Lücke 41 bis 42 ms, 289 bis 302 und 296 bis 298 MB nach vier Runden.

## Was geändert ist
**Hinaufladen** (`render/core/ship.ts`, `fence.ts`)
- Jedes Feld eines Netzes geht für sich hinüber, ohne zu zeichnen. Eine Portion hat höchstens 3 MB oder 12 ms; danach wird gewartet, bis sie bestätigt ist. Sichtbares kommt zuerst. Einzelne Felder dürfen größer sein (das größte hat 5 MB).
- Das begrenzt auch die Speicherspitze: Unbestätigte Kopien stauten sich vorher auf über 40 MB.
- In Safari ist schon `fenceSync` eine blockierende Rückfrage an den Grafikprozess (`RemoteGraphicsContextGLProxy::fenceSync` nutzt `sendSync`). Darum sind die Portionen klein und die Bestätigungen häufig.

**Erstes Bild** (`Renderer.dressing`): Figuren, Dinge und Probebild entstehen hinter dem Ladebild nacheinander. Zuletzt wird gewartet, bis die Grafikkarte fertig ist.

**In Schritte zerlegt**

| Block | ms vorher | wo |
|---|---|---|
| Effekte, rund hundert Modelle | 280–340 | `fxSteps` |
| Bewohner und benutzbare Dinge | 117 | `EnvModule.arrive` |
| Waldrand | 105 | `BorderKit.scattering` |
| Modelldatei der Nahstufe lesen | 71 | `decodeSteps` |
| Kartenfelder | 50 | `fieldSteps` |
| Nahstufe bauen | 36 | `figureStages`; gemeinsame Orte werden nur einmal und ohne Textschlüssel bestimmt |

Der Aufbau atmet jetzt nach 16 statt 50 ms.

**Heldenbild** (`still.ts`): Es wartet auf seine Shader und behält sie.

**Leitung**
- Beim Laden und beim Verklingen hält die Musik nur ihren Vorrat (12 und 4 s). Geht er zur Neige, lädt sie rechtzeitig weiter (`SliceTrack.spare`). Es entsteht keine Lücke; `tests/audio.spare.test.ts` prüft das auf den Abtastwert.
- Erst kommen Spielwelt und Kartenhelfer, dann Bewohner, Kater und alle Dinge der Karte zugleich. Kartenteile und Figurenpakete anderer Gebiete folgen nach der Ankunft.

**Im Spiel**
- Netze ab 0,5 MB gehen in Stücken von rund 0,25 MB je Bild hinüber (`Uploads`).
- Fertige Nahstufen bleiben im Hauptspeicher, bis eine Kamera heranfährt, und gelten erst, wenn sie oben sind.

## Übrige Blöcke über 50 ms
- **Bild des Holzschilds** (`andenken/schild.webp`): 53 ms, davon rund 40 zum Entpacken des Bildes. Ein einziger Aufruf, nicht teilbar.
- **Die ersten beiden Bilder nach dem Aufbau:** 60 bis 95 ms. Darin baut sich die Anzeige auf, und Chromium liest hier ohne Grafikkarte jedes Bild zurück.
- **Müllabfuhr:** einzelne Pausen bis rund 27 ms, die zu einem Schritt dazukommen.

## Geprüft
- **Bild:** `bildlast.mjs gegen`, zehn Vergleiche: iPhone quer, mittlere Stufe (Zuflucht, Wald, Lauf, Gefecht zu viert, Bosse in Wald und Zitadelle, Film) und PC, hohe Stufe (Zuflucht, Wald, Gefecht). Alle bildpunktgleich, `wartet` überall 0. In einem Lauf fehlte dem alten Stand noch das nachgeladene Bild auf dem Holzschild; drei Wiederholungen waren gleich. Bilder aus `takt.mjs --bilder` eignen sich nicht zum Vergleich: Dort ziehen alle Teile aus einer Zufallsfolge, und deren Reihenfolge ist jetzt anders. Angesehen zeigen sie dieselbe Szene.
- **Kontextverlust** (`node e2e/kontextverlust.mjs`, neu): Im Spiel ist das Bild danach bildpunktgleich. Beim Verlust mitten im Laden kommt die Welt ohne Fehler zurück; verglichen ist dort nur mit einem zweiten Verlust, nicht mit einem ungestörten Lauf.
- **Dauerlauf** (`--min 5`): zwei Expeditionen samt Boss und Heimkehr ohne Fehler im Spiel. Der Speicher wächst über drei Besuche der Zuflucht wie vorher: Grafikpuffer 638, 681, 697 im alten Stand, 620, 659, 696 jetzt; Heap 70 auf 81 und 70 auf 82 MB.
- **Tests:** Typprüfung und Bau sauber. `render`, `laden`, `app`, `audio`, `figures`, `ui`, `film` und `prolog`: alle bestanden. Der gemeinsame Lauf (5.378 Tests) fand noch einen Fehler in `App.ts`; nach dessen Behebung liefen `app`, `laden`, `prolog`, `audio` und `ui` noch einmal (1.328 Tests). Die ganze Suite lief nicht.
- `src/sim` und `server` sind unverändert, ebenso die Grenzen in `tests/laden.test.ts`.
- **Wackliger Test, schon vorher:** `render.scheitel` für `lodge_warden` scheitert im alten Stand in 11 von 1200 Durchgängen, weil die Mähne mit zufälliger Bewegung beginnt. Nicht angefasst.

## Verworfen
- **Kopien im Hauptspeicher nach dem Hinaufladen freigeben:** Three.js stellt nach einem Kontextverlust alles aus diesen Kopien wieder her. Ohne sie müsste die ganze Karte neu entstehen, gerade wenn iOS der Speicher knapp ist. Zu holen wären je Karte rund 16 MB bei den Requisiten, von 236 bis 350 MB belegtem Speicher.
- **Einzelne Felder weiter zerteilen** (`bufferData` ohne Inhalt, dann Stücke): Das größte Feld braucht keine messbare Blockade mehr. Schreibt man in einen Puffer, den die Grafikkarte schon benutzt, legt ANGLE auf Metal zusätzliche Kopien an (`BufferMtl::setSubDataImpl`).
- **Erst hinaufladen, dann Shader bestellen:** Die Übersetzung begänne später. Umgekehrt läuft beides nebeneinander.
- **Nahstufen vorsorglich hinaufladen:** 15 MB mehr in der Zuflucht, die meist niemand sieht.
- **Musik mit Teilabrufen (`Range`):** Nach meiner Kenntnis behält Safari Teilantworten nicht verlässlich im Zwischenspeicher; dann käme jedes Stück bei jedem Start neu. Nicht nachgemessen.
- **Bild des Schilds als `ImageBitmap`:** Das Verhalten in Safari ist ungeprüft, der Gewinn ein einmaliger Aufruf.

## Grenzen
- **iPhone und Safari sind ungemessen.** Übersetzen und Hinaufladen dauern dort anders lang. Die Portionen folgen dem Quelltext, nicht einer Messung.
- Gezeichnet wird beim Messen nicht, Übersetzen und Hinaufladen zählen mit.
- Weitere Gebiete brauchen etwas länger (Tabelle): Der Aufbau wartet öfter auf Bestätigungen. Über die Leitung ging das in der Streuung unter.
- **Neuladen im Augenblick der Ankunft:** Der Titel kommt dann 0,4 s später. Nach neun Sekunden am Feuer ist er es nicht. Die Ursache habe ich nicht nachgewiesen; vermutlich fehlen Dateien im Zwischenspeicher, die vorher noch während des Ladens kamen.
- Bricht die Titelmusik beim Laden ab, liegt sie nicht im Zwischenspeicher und kommt beim nächsten Start neu. Das war vorher nur anders, wenn sie rechtzeitig fertig war.

## Am Gerät
1. Mit `?messen` öffnen, zwischen Zuflucht und drei Gebieten wechseln, Bericht kopieren. Der Ladering darf nicht stocken.
2. In der Zuflucht mehrere Bewohner ansprechen: Das feine Gesicht muss ohne Ruck erscheinen.
3. Sofort nach dem ersten Tippen losspielen: Die Titelmusik läuft bis zur Ankunft, danach beginnt das Stück der Zuflucht.

## Werkzeuge
- `node e2e/ladespur.mjs [--profil] [--einzeln]`: jede Aufgabe über `--ab` ms beim Laden mit Ursache, übertragener Menge und den Funktionen darin.
- `node e2e/kontextverlust.mjs`: siehe oben.
- `nachladen.mjs --zeiten`: jede Datei mit Anfang und Ende.

## Quellen
Gelesen am 30.12.2026: WebKit (`RemoteGraphicsContextGLProxyFunctionsGenerated.cpp`, `RemoteGraphicsContextGLProxy.cpp`, `StreamClientConnection.h`), ANGLE (`BufferMtl.mm`), Three.js 0.188 in `node_modules` (`WebGLRenderer.js`, `WebGLAttributes.js`, `WebGLObjects.js`, `WebGLGeometries.js`, `WebGLPrograms.js`), MDN „WebGL best practices“ und `fenceSync`. Welchen Stand die Safari-Fassung auf dem Gerät enthält, ist nicht geprüft.
