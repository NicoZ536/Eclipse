# H1: Blaupausen

Verhalten bauen ohne Code: als Bausteine mit Leitungen oder als Sätze („Wenn … dann …“). Beides ist dieselbe Blaupause. Das Fenster **Blaupausen** ist das frühere „Visuelle Skripte“; alte Projekte öffnen unverändert. Schnittstelle für andere Pakete: `SCHNITTSTELLEN.md`, Abschnitt „Blaupausen“.

## Bedienung

1. **Beginnen.** 20 Vorlagen nach Zweck (Türen und Fallen, Kämpfe, Anzeigen, Belohnung, Eigenes), suchbar. Die Vorlage entsteht dort, wo der Spieler steht, und läuft sofort.
2. **Sätze.** Reiter „Sätze“: „Wenn …“ und „dann …“ anklicken, Werte direkt im Satz ändern. Das Kettensymbol an einer Lücke lässt den Wert ausrechnen.
3. **Bausteine.** Tab oder „Baustein“ sucht in Alltagswörtern („es soll regnen“, „gold geben“). Eine Leitung ins Leere bietet nur Passendes an. Jeder Baustein zeigt sich als Satz, `?` erklärt ihn mit Beispiel. Das Raster-Symbol ordnet alles an, Rechtsklick gibt Kommentare und Rahmen.
4. **Weiteres anlegen** (linke Spalte): Funktion, Berechnung, Zustandsautomat, Verhaltensbaum, Zeitleiste mit Kurven, Struktur, Auswahlliste. Auswahl → Rechtsklick → „Funktion daraus machen“. Das Ausfuhr-Symbol legt eine Funktion in die Sammlung für alle Blaupausen.
5. **Für wen?** Oben wählbar: Welt oder Gebiet, Spielregeln, eigener Baustein, Fähigkeit, Gegner, Objekt, Auftrag und weitere. Ein **eigener Baustein** hat Bestandteile (Modell, Bereich, Tor, Schalter, Gegner, Licht, Verhalten), lässt sich beliebig oft ins Bild setzen, je Exemplar einstellen (Auge an der Variable) und von einem anderen erben.
6. **Fehlersuche.** Fehler stehen am Baustein, oft mit einem Knopf zur Behebung. Durchlaufene Leitungen, Sätze und Äste leuchten; Werte zeigen sich beim Darüberfahren. F9 Haltepunkt, F10 ein Schritt weiter. Unten: Protokoll, Beobachten, Zeitverbrauch je Blaupause.

## Umfang

Rund 260 Bausteinarten in zehn Gruppen: Ereignisse, Ablauf (Verzweigung, Auswahl, Schleifen, Durchlass, Zeitgeber, Gleichzeitig …), Rechnen und Formel, Text, Listen, Tabellen, Strukturen, Figuren (gehen, werfen, schießen, Flächen, verstärken, rufen), Räume und Strahlen, Türen und Dinge, Inventar, Aufträge, Handel, dauerhafte Werte, Klang, Effekte, Film, Kamera, Licht, Wetter, Anzeigen, Eingaben, Mitspieler, eigene Ereignisse. Variablen: Zahl, Ja/Nein, Text, Ort, Farbe, Figur, Gegenstand, Liste, Tabelle, Struktur, Auswahlliste.

## Was sich ohne Code bauen lässt – und was nicht

**Geht:** Rätsel, Fallen, Hinterhalte, Wellen, Zeitläufe, Händler, Rekorde, eigene Anzeigen mit Text, Balken und Uhr, Stimmung mit Licht und Wetter, eigene Dinge mit Bestandteilen, zusätzliches Verhalten für Gegner, Zusatzwirkungen für Fähigkeiten, Abläufe über mehrere Blaupausen.

**Geht nicht (oder nicht hier):**
- Vorhandene Fähigkeiten, Bosse und Aufträge als Blaupause öffnen und ersetzen: Aufgabe von H3 und H4. Eine Blaupause ergänzt das Original, sie ersetzt es nicht.
- Neue Klassen, Gegnerarten, Waffen, Gebiete (H3, H4), eigene Menüs und Tastenbelegungen (H5).
- Blaupausen für **Gegenstand, Gespräch und Menü**: Der Kern kann es, der Editor bietet sie erst an, wenn H3 bis H5 sie anmelden.
- Funktionen, die sich selbst aufrufen. Wiederholungen gehen über Schleifen.
- Körperphysik (Stapel, Gelenke, Seile): Es gibt Bausteine für Stoß, Wurf, Kraft und Strahl, keine für Starrkörper.
- Eigene Rechenschritte, die es als Baustein nicht gibt: Das braucht weiter Code.

## Grenzen

- Je Schritt höchstens 3000 Bausteine je Exemplar, 30 000 insgesamt; je Exemplar 500 wartende Abläufe, 200 laufende Vorgänge; 400 Exemplare, 60 erzeugte Figuren, 200 bleibende Lichter und Anzeigen. Wird eine Grenze erreicht, hält nur diese Blaupause an und sagt, warum.
- Dauerhafte Werte: 200 je Spieler, Name bis 40, Text bis 200 Zeichen.
- **Lage sichern:** Variablen, Wartezeiten, Zustände, Exemplare und Anzeigen kommen vollständig zurück.
- **Umzug auf den Spielserver:** ebenso, samt Gegnern, von denen eine Blaupause weiß, gerufenen Begleitern, hingestellten Dingen und Toren, Torzuständen, dem Gedächtnis der Bausteine und wartenden Ereignissen. Steht so ein Gegner in einem Raumkampf, kommt der ganze Trupp mit. Höchstens 60 Figuren. Nicht mit kommen: der eigene Begleiter des Alleinlaufs (in der Gruppe gibt es keinen) und Zustände wie Brennen auf Gegnern.
- Feste Stellen einer gewürfelten Karte gelten nur dort; nahe am Startplatz oder an der Bossarena passt die Blaupause auf jede Karte. Die Prüfung sagt es.
- Bei 1180 × 640 bleibt neben dem Spielbild wenig Fläche. F11 stellt das Fenster groß.

## Entscheidungen

- Funktionen, Automaten und Bäume werden vor dem Lauf zu einem flachen Plan aufgelöst. So gibt es nur eine Laufumgebung, eine Grenze und eine Fehlersuche.
- Vererbung: Gleicher Name ersetzt Funktion oder Variable; Ereignisse des Vorbilds laufen mit, einzeln abschaltbar.
- Dauerhafte Werte liegen in einem eigenen Feld des Spielstands (`StorySave.own`), weil Geschichtsmerker nur Ja/Nein kennen.
- Beim Einzelschritt über den letzten Baustein läuft das Spiel von selbst weiter, sonst bliebe es ohne erkennbaren Grund stehen.
- Der Abschnitt heißt in Berichten jetzt „Blaupausen“ statt „Skripte“. Zwei Prüfungen, die den alten Namen suchten, suchen den neuen (`tests/editor.fremde-dateien`, `e2e/editor-einspielen`).

## Dateien außerhalb des Pakets

Klein und additiv: `src/contracts/{sim,meta}.ts` (Skriptereignis, eigene Werte), `src/meta/{own,setup,story}.ts`, `src/net/{HostLink,validate}.ts`, `src/sim/intake.ts`, `src/sim/world/carry.ts` (Anmeldung für den Umzug), `src/editor/ui/{picker,graph}` (Suche, Hilfe, Werthinweis), `src/editor/modules/dependencies` (Verweise auch aus Funktionen, Bäumen und Sammlung), `src/editor/shell/words.ts`.

## Geprüft

- `npm run typecheck`; alle `tests/pack.*` und `tests/editor.*`, dazu `laden` (Titelgröße), `handover`, `stages.*`, `net*`, `party.server`, `server.mission`, `server.paket`, `story*`, `meta*`. Neu: `tests/pack.blaupausen` (22 Prüfungen: Besitzer, Funktionen, Automaten, Bäume, Grenzen, Umzug, Wiederherstellen, Verweise) und `tests/editor.blaupausen` (Suche mit 40 Anfängersätzen, Sätze, Vorlagen).
- `node e2e/editor-skripte-projekt.mjs` (unverändert) und `node e2e/editor-engine-h1.mjs [saetze|ansichten|fehlersuche|laterne|vorlagen|paket|zweit]`, beide mit echter Maus: von leer bis läuft im Spiel, Rückgängig, Speichern, Neuladen; Funktion, Automat, Baum, Zeitleiste; Fehlersuche; eigenes Ding setzen und benutzen.
- `zweit`: Inhaltspaket aus dem Editor, eingespielt in eine Wegwerf-Kopie, Spiel und Server gebaut, zwei Browser auf dem Spielserver. Tor, Laterne, Anzeigen, Automat und Punkte sind auf beiden Geräten gleich, Tor und Laterne auch beim Server nachgesehen.
- Bilder bei 1440 × 820 und 1180 × 640 vergrößert angesehen, gefundene Mängel behoben.

**Nicht geprüft:** Handy und Gamepad für die neuen Anzeigen, Leistung mit sehr vielen Blaupausen auf schwachen Geräten, Bedienung durch eine Person ohne Vorwissen.
