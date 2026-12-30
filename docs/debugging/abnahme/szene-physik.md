# Abnahme K1: Szene, Welt, Physik, KI

Geprüft im echten Browser mit Maus und Tastatur, Wirkung jeweils aus dem laufenden Spiel gelesen. Die Spalte „Beleg“ nennt den Teil des Laufs, der die Zeile bei jedem Aufruf neu prüft: `node e2e/editor-szene.mjs <Ordner> <Teil>` (kurz **S:**) und `node e2e/editor-physik-ki.mjs <Teil>` (kurz **P:**). „neu“ heißt: fehlte oder klemmte bei der Abnahme und geht jetzt.

## Ergebnis auf dem gemeinsamen Stand

Mit eingemischter Runde 2 (d708fca4) sind beide Läufe vollständig grün: `editor-szene.mjs` in 21 Teilen, `editor-physik-ki.mjs` in 3 Teilen. Ebenso die Teile `einstieg` und `aufgaben1` von `editor-bedienung.mjs`. Die Teile liefen einzeln, höchstens drei zugleich. Typprüfung und Bau laufen durch, ebenso 531 Tests für Editor und Paket.

## Abschnitt 5: Scene Editor

### Hierarchie

| Zeile | Stand | Wie ausgelöst, woran erkannt | Beleg |
|---|---|---|---|
| World als Wurzel | geht | Wurzel trägt den Namen der Szene, eigene Karten ihren eigenen (neu: vorher hieß jede eigene Karte wie ihr Gebiet) | S: bauprobe |
| Environment, Terrain, Buildings, Decorations | geht | Zweige Umgebung, Gelände, Gebäude, Requisiten; Zahlen stimmen mit der laufenden Karte | S: hierarchie, objekte |
| Entities, Player, NPCs, Enemies | geht | Zweige Wesen, Spieler, Bewohner, Gegner; folgen jedem Kommen und Gehen | S: figuren |
| Lights, Cameras, Effects, Triggers | geht | Zweige Lichter, Kameras, Effekte, Auslöser, dazu Klangquellen und Hilfsobjekte | S: hierarchie |
| Bildet die echte Struktur ab | geht | Einträge entstehen aus der laufenden Karte und Welt; leerer Zustand bietet Weiterarbeiten, Szene starten, neue Karte an (neu) | S: hierarchie, bauprobe |

### Objektverwaltung

| Zeile | Stand | Wie ausgelöst, woran erkannt | Beleg |
|---|---|---|---|
| Auswählen | geht | Klick, Umschalt/Strg, Gummiband, Strg+A, Umschalt+S | S: greifen, auswahl |
| Umbenennen | geht | F2, Inspektor. Neu auch für Figuren: Name im Spiel ändert sich | S: objekte, figuren, hierarchie |
| Duplizieren | geht | Strg+D, Strg+Ziehen. Neu: Wiederholen setzt dieselbe Figur wieder ein, vorher brach es ab | S: auswahl, verlauf |
| Kopieren, Einfügen | geht | Strg+C, Strg+V an den Zeiger, auch in eine andere Szene. Neu auch für Figuren | S: objekte, figuren |
| Löschen | geht | Entf; Dinge der Karte lassen sich wiederherstellen | S: objekte, benutzbar |
| Gruppieren | geht | Strg+G, Strg+Umschalt+G; neu auch mit Figuren in der Gruppe | S: objekte, figuren |
| Verschieben | geht | Anfasser, Pfeiltasten, Zahlen | S: greifen |
| Deaktivieren | geht | Umschalt+H: Ding fehlt in der Welt, Eintrag bleibt. Neu auch für Figuren | S: objekte, figuren |
| Ausblenden | geht | H: unsichtbar, spielt weiter mit. Neu auch für Figuren | S: objekte, figuren |
| Sperren | geht | L: Klick, Ziehen und Löschen gehen vorbei. Neu auch für Figuren | S: objekte, figuren |
| Suchen | geht | Feld über der Liste; neu: Meldung, wenn nichts passt | S: hierarchie |
| Filtern | geht | Trichter zeigt einen Zweig | S: hierarchie |
| Parent-Objekte ändern | geht | Ziehen in der Hierarchie, Feld „Hängt an“. Neu: Figuren gehen mit ihrem Elternobjekt mit | S: hierarchie, figuren |

### Transform-Editor

| Zeile | Stand | Wie ausgelöst, woran erkannt | Beleg |
|---|---|---|---|
| Position X/Y/Z | geht, wo das Spiel eine Achse kennt | Zahlen im Inspektor. Requisiten und Figuren stehen am Boden, ihr Y ist gesperrt | S: felder |
| Rotation X/Y/Z | geht, wo das Spiel eine Achse kennt | Grundkörper, Lichter, Kameras frei; Requisiten und Figuren nur um Y | S: felder |
| Skalierung X/Y/Z | geht, wo das Spiel sie kennt | Grundkörper und Bereiche je Achse, Requisiten gleichmäßig, Figuren über „Modellgröße“ | S: felder, greifen |
| Sichtbarkeit, Aktivierungsstatus | geht | Haken „Sichtbar“, „Aktiv“ | S: felder |
| Layer, Tags, Parent | geht | „Ebene“, „Kennzeichen“, „Hängt an“; neu auch bei Figuren | S: felder, figuren |

S: felder setzt jedes Feld jeder Objektart, prüft die Übernahme und nimmt es genau zurück.

### Viewport

| Zeile | Stand | Wie ausgelöst, woran erkannt | Beleg |
|---|---|---|---|
| Move, Rotate, Scale | geht | W, E, R und Griffe | S: greifen |
| Universal | geht | Y. Neu: Die alte Taste T war bei laufender Szene vom Teleport-Werkzeug überdeckt | S: greifen |
| Achsengesteuerte Bewegung | geht | Pfeil X ändert nur X | S: greifen |
| Freie Bewegung | geht | Mitte oder Objekt selbst ziehen | S: auswahl |
| Snap-to-grid | geht | G, Strg kehrt um | S: greifen |
| Rotation Snap | geht | Ring rastet auf 15° | S: greifen |
| Local/Global Coordinates | geht | X | S: greifen |
| Undo/Redo | geht | 110 zufällige Handgriffe, ganz zurück und ganz vor: Welt und Projekt gleichen Anfang und Ende. Neu: Szenenwechsel blockiert den Verlauf nicht mehr | S: affe, verlauf |

### Objekt-Erstellung

| Zeile | Stand | Wie ausgelöst, woran erkannt | Beleg |
|---|---|---|---|
| Empty Objects, Primitive | geht | Rechtsklick › Hier erstellen | S: felder, greifen |
| Lights, Cameras | geht | ebenso; Blick durch die Kamera mit Alt+C | S: palette, regeln |
| Trigger, Collision Objects | geht | ebenso; Auslöser wirkt, Körper sperrt | S: regeln |
| Spawn Points | geht | ebenso; Wellen laufen. Neu: „Gegner setzen“ legt sie von selbst an, mehrere Elite-Eigenschaften bleiben erhalten | S: regeln, bauprobe |
| Audio Sources, Particles, Waypoints | geht | ebenso | S: regeln, felder |

## Abschnitt 8: World Editor

| Zeile | Stand | Wie ausgelöst, woran erkannt | Beleg |
|---|---|---|---|
| Weltobjekte platzieren | geht | Palette: Klick, Pinsel, Ziehen ins Bild | S: palette |
| Weltobjekte entfernen | geht | Radiergummi, Entf | S: palette, objekte |
| Terrain bearbeiten | geht | 16 Böden, 7 Hindernisse; Kollision folgt sofort | S: gelaende |
| Beleuchtung verändern | geht | Regler und Lichter der Karte | S: luft, objekte |
| Umgebungsfarben verändern | geht | Himmel, Boden, Bodenfarben | S: felder, luft |
| Tageszeit simulieren | geht | Regler und laufender Tag | S: luft |
| Wetter verändern | geht | Neu: gilt auf Wunsch nur auf dieser Karte; eigene Karten haben immer ihr eigenes. Vorher regnete es im ganzen Gebiet | S: luft, bauprobe |
| Nebel einstellen | geht | Regler, Bild folgt | S: luft |
| Schatten konfigurieren | geht | Stärke und Weichheit | S: luft |
| Umgebungseffekte verändern | geht | Wetter, Bewuchs, Wasser, Partikel | S: luft, felder |
| Spawn Points, Trigger Areas erstellen | geht | „Bereich aufziehen“ und Erstellen-Menü | S: gelaende, regeln |
| Kollisionsbereiche bearbeiten | geht | Bereich aufziehen, Anfasser, Requisitenformen | S: gelaende, P: physik |

## Abschnitt 9: Physics Editor

| Zeile | Stand | Wie ausgelöst, woran erkannt | Beleg |
|---|---|---|---|
| Hitboxes, Hurtboxes anzeigen | geht | Ebenen „Treffer“, „Trefferkörper“ im echten Kampf | S: anzeigen, P: physik |
| Collision Shapes, Trigger anzeigen | geht | „Stoßkörper“, „Wände“, „Requisiten“, „Auslöser“ | P: physik |
| Collider bearbeiten | geht | Goldene Punkte ziehen, Halbmesser tippen | P: physik |
| Collider aktivieren/deaktivieren | geht | „Stößt an …“, „Dieses Stück ist fest“ | P: physik |
| Gravity, Friction verändern | geht | Doppelte Schwerkraft halbiert Sprünge, halbe Reibung verdoppelt den Weg | P: physik |
| Mass, Velocity verändern | geht | Felder „Masse“, „Geschwindigkeit“ | S: felder |
| Kräfte anwenden | geht | „Stoßen“: Figur landet am Ende des Pfeils | P: physik |
| Objekte einfrieren | geht | Kein Stoß rührt sie | P: physik |
| Physik pausieren, einzeln schrittweise | geht | Umschalt+F6, Strg+F7. Neu: Umschalt+F7 besiegte stattdessen alle Gegner | P: physik |
| Daten im Viewport | geht | 13 Ebenen, jede zeichnet | S: anzeigen, P: physik |

## Abschnitt 10: AI & Entity Editor

| Zeile | Stand | Wie ausgelöst, woran erkannt | Beleg |
|---|---|---|---|
| Entities anzeigen, auswählen | geht | Liste „Wesen“, Klick im Bild | P: ki |
| Entities spawnen | geht | N und Klick, Ziehen aus der Liste. Neu: „Fest auf der Karte“ (gespeichert) oder „Bis zum Neustart“; gesetzte Gegner waren vorher nach jedem Neustart fort | P: ki, S: bauprobe |
| Werte gesetzter Gegner | geht | Neu: Abschnitt „Werte“ am Spawnpunkt: Leben, Schaden, Tempo, Rüstung. Wirkt sofort auf alle seine Gegner, nach Neustart und in jeder Welle; geleert wie die Art | S: werte |
| Entities löschen, duplizieren | geht | Entf, Strg+D | P: ki |
| Entities teleportieren, Positionen bearbeiten | geht | Alt+G, Anfasser, Zahlen | P: ki, S: felder |
| Statuswerte bearbeiten | geht | Inspektor, Zustände | S: felder, P: ki |
| KI aktivieren/deaktivieren, pausieren, einzelne Schritte | geht | An, Angehalten, Aus; Alt+A, Alt+O. Neu: Alt+P war doppelt belegt | P: ki |
| Ziele setzen, Bewegungen verändern | geht | Alt+T, Alt+M mit Wegpunkten | P: ki |
| Verhalten verändern | geht | Je Figur oder Art, neue Arten | P: ki, arten |
| Zustand, Ziel, Pfad, Wahrnehmung, Erkanntes | geht | Sechs Anzeigen, jede zeichnet im Kampf | S: anzeigen |
| Letzte Entscheidung | geht | „Gedanken“ mit Begründung | P: ki |

## Brüche

| Probe | Ergebnis | Beleg |
|---|---|---|
| Ganze Karte bauen, mit F5 spielen, speichern, neu laden, noch einmal spielen | geht; dabei behoben, siehe unten | S: bauprobe |
| F5 oder Szenenwechsel mitten im Ziehen | neu: Der Griff hing danach fest | S: bruch |
| Text statt Zahl, Wert außerhalb der Grenzen | neu: Hinweis am Feld nennt den Grund und den erlaubten Bereich | S: bruch |
| Zwölf schnelle Strg+D, zwölf Strg+Z | geht | S: bruch |
| Alle Fenster ohne Szene, alle Befehle ohne Szene | geht; neu: Die Meldung sagt, was fehlt | S: bruch |
| 5000 eigene Objekte | laden 0,1 s, alle schieben 0,2 s, zurück 0,05 s, gemessen im Prüfrechner ohne Zeichnen | von Hand |
| Fenster 320 px breit bei 1920 × 1080, 1366 × 768 | keine Überlappung; gekürzte Hinweise brechen jetzt um | von Hand |

## Bei der Abnahme behoben

- **Verlauf:** Ein Schritt an einer Figur blockierte nach einem Szenenwechsel jedes weitere Rückgängig. Wiederholen nach „Verdoppeln, Verschieben“ brach ab.
- **Figuren:** Umbenennen, Ausblenden, Sperren, Deaktivieren, Kopieren, Gruppieren, Ebene, Kennzeichen und Elternobjekt gab es für sie nicht.
- **Gesetzte Gegner** verschwanden beim Neustart ohne Hinweis. Laufende Gegner lassen sich im Kontextmenü mit „Fest auf der Karte behalten“ sichern.
- **Weiterarbeiten:** Karten entstehen aus einem Startwert. Nach dem Öffnen eines Projekts führte nichts zurück auf die geänderte Karte. Jetzt nennen Hierarchie, „Szene starten“ und Menü „Szene › Weiterarbeiten an“ die geänderten Szenen, und „Projekt öffnen“ startet sie.
- **Start:** Das nachgeladene letzte Projekt konnte in den ersten Sekunden begonnene Arbeit überschreiben.
- **Neuladen:** „Expedition unterbrochen“ hielt die nächste Szene im Sandkasten an, „Als App einrichten“ verdeckte das Bild.
- **F5** zeigte beim Spielen weiter die freie Kamera. Nach einem Szenenwechsel stand diese im Fels.
- **Tor „durch einen Schalter“:** Gibt es nur einen Schalter, steht er gleich drin.
- **Tore der unberührten Karte** meldeten „nicht in der Szene“, „Öffnen oder schließen“ tat nichts.
- **Schwebende Fenster:** Der erste Klick in ein hinteres Fenster ging verloren.
- **Neues Objekt** zeigt seine Eigenschaften auch dann, wenn der Inspektor verdeckt war. „Eigenschaften zeigen“ im Kontextmenü holt ihn jederzeit.

## Aufstellen aus „Dateien“ (Runde 3)

Bis hierher stand Gezogenes nur in der laufenden Welt und war nach dem Neustart fort. Jetzt gehört es zum Projekt.

| Was | Ergebnis | Beleg |
|---|---|---|
| Requisite, Gegner, Partikelbild, Dauerklang, kurzer Klang | Objekt an der Stelle des Loslassens, gewählt, genau ein Schritt; Rückgängig und Wiederholen; da nach Neustart und nach Speichern und Neuladen | `editor-szene.mjs dateien` |
| Kurzer Klang | kehrt in seinem Abstand wieder | `editor-szene.mjs dateien` |
| Begleiter | steht da, bleibt bis zum Neustart wie im KI-Fenster und sagt es; das Projekt bleibt unberührt | `editor-szene.mjs dateien` |
| Partikelbild ohne passende Quelle | Begründung im Bild, keine Änderung | `editor-szene.mjs dateien` |
| Eigenes Modell (GLB) | umgerechnet, sichtbar, hält auf; Rückgängig nimmt Objekt und umgerechnete Datei zugleich; da nach Neuladen, samt Netz | `editor-szene.mjs eigene` |
| Eigener Klang | klingt an seiner Stelle, da nach Neuladen | `editor-szene.mjs eigene` |
| Eigenes Bild | liegt auf dem Material unter dem Zeiger, jetzt ein Schritt statt zwei, da nach Neuladen | `editor-szene.mjs eigene` |
| Ablehnungen, Maße, Verweise, Dateien fürs Inhaltspaket | wie in der Tabelle von `klang-assets.md` | `tests/editor.aufstellen.test.ts` |
| Ziehen im Lauf von K2 | grün, auch „Rückgängig nimmt sie fort“ | `editor-klang-assets.mjs ziehen` |

Weitere Lücken gleicher Art, beim Suchen gefunden:

- **Gegner der Karte** verschieben, löschen, verdoppeln oder einfügen wirkte ohne Hinweis nur bis zum Neustart. Jetzt sagt es eine Meldung, und der Inspektor trägt „Fest auf der Karte behalten“.
- **Bild auf ein Material der Katzen:** Die Sperre griff, trotzdem meldete der Editor Erfolg und legte das Bild ins Projekt. Beides ist behoben.
- Schon richtig: Palette, Gelände, Luft, Licht, Benutzbares und Räume schreiben ins Projekt; KI- und Physik-Fenster fragen, ob etwas bleiben soll; Cheats und Werte des Wanderers stehen im Verlauf als „Sandkasten“.

### Inhaltspaket im normalen Spiel

Ein Projekt mit eigenem Modell, eigenem Klang und Lagerfeuer in der Zuflucht wurde in einer getrennten Arbeitskopie mit `npm run editor:einspielen` eingespielt und das Spiel ohne Editor gestartet (Entwicklungsserver, allein). Dabei fiel ein schwerer Fehler auf:

- **Eigene Objekte fehlten im normalen Spiel.** Die Karte baut dort ein Hintergrund-Helfer, auf den Hauptfaden kommt eine Kopie. Spawnpunkte, Auslöser, Grundkörper, Scheinwerfer, Partikel, Klangquellen, Schalter und Räume samt ihren Begegnungen waren nur neben dem Original gemerkt und gingen dabei verloren; Requisiten blieben. Jetzt reisen sie in der Karte mit (`sim/scene/place.ts`).
- **Körperregeln aus dem Physik-Fenster** gingen auf demselben Weg verloren und entstehen jetzt an der Kopie neu (`sim/physics.ts`).

Danach stehen Modell, Körper und Feuer in der Zuflucht, der eigene Klang läuft. Gesichert mit Tests, die die Karte kopieren wie der Helfer (`pack.scene.test.ts`, `pack.physik-ki.test.ts`). Nicht geprüft: dasselbe Paket in einer Gruppe über den Spielserver und auf dem ausgelieferten Server.

### Läufe zu Runde 3

- `editor-szene.mjs`: alle 23 Teile grün, dazu `editor-physik-ki.mjs` in allen 3 Teilen, `editor-klang-assets.mjs ziehen` und `editor-abnahme-gestalten.mjs ziehen bilder`.
- `bauprobe` ist allein gestartet vollständig grün. Laufen auf dem Prüfrechner andere Läufe daneben, scheitert sie gelegentlich an der Truhe: Die Figur kommt bei wenigen Bildern je Sekunde nicht rechtzeitig an.
- `tests/editor.*`, `tests/pack.*`, `tests/app.*`: 55 Dateien, 844 Tests grün; Typprüfung und `npm run build` ohne Fehler.

### Nebenbei behoben

- **Strg+Z nach Enter in einem Zahlenfeld** tat seit Runde 2 nichts Sichtbares: Der Fokus blieb im Feld, und die Taste gehörte dem Browser. Jetzt nimmt sie den Schritt zurück; beim Tippen bleibt sie beim Feld (`core/keys.ts`).

## Grenzen

- Requisiten und Figuren kennt das Spiel nur am Boden und mit Drehung um die Hochachse. Andere Achsen sind im Inspektor gesperrt, nicht vorgetäuscht.
- Trefferkörper und Stoßkörper sind im Spiel derselbe Kreis und lassen sich nicht getrennt einstellen.
- Name, Ebene, Sperre und Elternobjekt einer laufenden Figur enden mit der Szene, wie die Figur selbst. Dauerhaft sind Spawnpunkte; „Fest auf der Karte behalten“ übernimmt Art, Level und Elite einer Figur; andere Werte stellt man danach am Spawnpunkt ein. Bei Bossen kommen Aufschläge für Gruppen im Auftritt noch zu den eigenen Werten dazu.
- Dinge der Karte können nicht an einer Figur hängen, denn sie gehören zum Projekt und die Figur nicht. Der Editor sagt das beim Versuch.
- Eine ausgeblendete Figur behält ihren Lebensbalken, denn den zeichnet die Spieloberfläche.
- Ohne echte Grafikkarte geprüft (SwiftShader). Bildraten auf echter Hardware sind nicht gemessen.
