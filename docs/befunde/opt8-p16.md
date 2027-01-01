# Optimierung, Runde 8, P16: Vorrat über Fassungen hinweg, erster Besuch

Zweig `claude/leistung-p16`, verglichen mit dem Ausgangswert `55853350` (Fassung 94). Gemessen in WebKitGTK 2.52 und Chromium auf demselben Prüfrechner (vier Kerne, keine Grafikkarte, Zeichenaufrufe stumm). **Auf einem iPhone ist nichts gemessen.**

## Kurzfassung
1. **Der Vorrat an Requisiten übersteht Auslieferungen, die an den Requisiten nichts ändern.** Nachgewiesen im Browser: Eine Fassung füllt ihn, die nächste nutzt ihn, das Bild ist punktgleich.
2. **Von Karte zu Karte (durch den Gang) geht es deutlich schneller:** in WebKit 5,4 → 3,2 s, in Chromium 4,0 → 2,3 s. Gemessen hatte diesen Weg bisher niemand.
3. **Der Anfangsfilm läuft in WebKit ruhiger:** 46 → 52 Bilder je Sekunde, längster Hänger 680 → 354 ms.
4. **Titel → Zuflucht und Zuflucht → Wald sind beim ersten Besuch nicht belegbar schneller.** Die Spannen überlappen sich.

## Aufgabe 1: Vorrat

### Die Ausgangslage war etwas anders als angenommen
Der Schlüssel enthielt nicht die Fassungsnummer, sondern schon die Prüfsumme des Requisitenhelfers. Von 89 auf 90 blieb der Vorrat deshalb stehen. Von 90 bis 94 verfiel er trotzdem jedes Mal. Der Grund: Im Helfer fuhr vieles mit, das er nie benutzt, vor allem Schattierertexte, Verdeckung, Sichtfenster und die Adressen aller 685 Modelldateien, auch der Figuren und Gegenstände.

### Lösung
**Der Fingerabdruck bleibt der Inhalt des Helfers, aber der Helfer enthält nur noch, woraus Netze entstehen** (`withoutDrawing` in `tools/bau.ts`). Das ist sicherer als eine zweite, gepflegte Quellenliste: Was eine Liste vergisst, zeigte irgendwann ein altes Bild. Hier kann nichts fehlen, denn was nicht im Helfer steckt, kann seine Netze nicht ändern.

- Schattierertexte werden leer, sieben reine Zeichenmodule (`DRAWN`) durch einen Ersatz vertauscht. Wer mit dem Ersatz rechnet, scheitert, statt still eine 0 zu bekommen.
- Von den Modelldateien kennt der Helfer nur noch die 65 der Requisiten.
- Das Raumgitter steht jetzt für sich (`environment/grid.ts`). Die übrige Verdeckung fragt nach der Kamera und gehört nicht in den Helfer.
- Nebenbei lädt der Helfer gepackt rund 35 kB weniger (Kern 273 → 255, Leser 21 → 6, `propsFiles` 5 → 2,5).

Rückwirkend mit den letzten Auslieferungen gerechnet:

| Auslieferung | Helfer bisher | Helfer jetzt |
|---|---|---|
| 90 → 91 | verfällt | verfällt (Vorrat und Requisitenbau selbst geändert) |
| 91 → 92 | verfällt | **bleibt** |
| 92 → 93 | verfällt | **bleibt** |
| 93 → 94 | verfällt | verfällt (Leser der Modelldateien geändert) |

Bei 93 → 94 war das Ergebnis wohl trotzdem gleich. Das ist gewollt: lieber einmal zu viel verwerfen.

### Was in das Ergebnis eingeht

| Quelle | wodurch berücksichtigt |
|---|---|
| Baupläne, auch nachgeladene | Name der Startdatei (nennt alle Teile samt Prüfsumme) |
| Modelldateien der Requisiten | ihre Adressen tragen die Prüfsumme und stehen im Helfer |
| Farbwelten, Stufenbildung, Schatten, Verdeckung am Modell, Umrisse, three.js | im Helfer |
| Format des Pakets und des Vorrats | im Helfer |
| Freigeschaltete Etappen | beim Bauen fest eingesetzt |
| Gebiet, Stufe, Schatten, erste Mission, Zuflucht am Morgen | Fach (`areaOf`) |
| Karteninhalt | Schlüssel je Modell (Gebiet, Art, Spielart, Datei). Der Startwert bestimmt nur, welche Modelle stehen; was im Fach fehlt, wird gebaut |
| Ausgetauschte Modelle eines Inhaltspakets | der Vorrat ruht dann |
| Editor und Testfassung | `larder.shut`, unverändert |

Im Vorrat stehen nur Netze und ihre Schlüssel, nichts über die Person.

### Nachweise
- **Jede Quelle einmal geändert** (`tests/vorrat.stand.test.ts`): Alle Quellen und alle 65 Modelldateien zusammen in einem Bau, jede mit eigener Marke; jede muss in einer Datei stehen, die die Startdatei samt Prüfsumme nennt. Dazu jeder einzelne Teil und neun gezielte Änderungen mit eigenem Bau. `VORRAT_EINZELN=1` baut für jede Quelle und jede Modelldatei einzeln (zwei Minuten, in der gewöhnlichen Reihe ausgelassen). Einmal gelaufen, bestanden: Jede Änderung verwirft den Vorrat, außer in den sieben Zeichenmodulen.
- **Gleiche Netze mit und ohne Zeichencode** (`tests/vorrat.helfer.test.ts`): Der kleinere Helfer liefert Byte für Byte dasselbe wie der vollständige. Einmalig über 39 Fälle (13 Karten in drei Stufen), in der Testreihe über 14. Der Vergleich fand beim Bauen einen echten Fehler: Toren fehlte zuerst das Raumgitter.
- **Unabhängig von Rechner, Pfad und Uhr:** Der ganze Bau des Spiels (1069 Dateien) war in einem Ordner mit Leerzeichen und in der Zeitzone Tokio bitgleich. Der Test legt die Dateien zusätzlich in umgekehrter Reihenfolge an. **Auf macOS selbst ist nicht gebaut worden.** Es gibt keinen Hinweis auf eine Abhängigkeit, aber auch keinen Nachweis.
- **Im Browser** (`e2e/vorrat-gleich.mjs --danach <bau>`): Fassung A füllt den Vorrat, danach liefert dieselbe Adresse Fassung B mit geändertem Schattierer, geänderter Figurendatei und neuem Programm aus. Der Helfer meldet „aus dem Vorrat“, und das Bild ist punktgleich mit dem ohne Helfer. Wald mittel und niedrig, Zuflucht bei Nacht und am Morgen, in WebKit und Chromium.

## Aufgabe 2: erster Besuch

Mitte (kleinster bis größter Lauf), Fassungen im Wechsel, jeder Lauf ein frisches Gerät ohne Speicher (`e2e/erstbesuch.mjs`, neu). Die beiden vorhandenen Werkzeuge kannten weder Film noch Gang noch eine gedrosselte Leitung in WebKit.

**Ohne Drossel (ms)**, 4 Läufe, Gang 3 Läufe

| Weg | WebKit vorher | nachher | Chromium vorher | nachher |
|---|---|---|---|---|
| bis zum Titel | 1086 (1048–1089) | 1079 (1073–1094) | 673 (653–673) | 676 (662–677) |
| Titel → Zuflucht, 3 s am Titel | 3637 (3459–3953) | 3558 (3515–3710) | 1819 (1709–3086) | 1747 (1711–1766) |
| Zuflucht → Wald, 3 s am Feuer | 3332 (3238–3391) | 3237 (3185–3301) | 2511 (2224–2859) | 2489 (2469–2516) |
| Losspielen → Film läuft, 5 s Heldenwahl | 2413 (1921–2425) | 2551 (1985–2607) | 653 (633–748) | 657 (634–669) |
| Film überspringen → erste Mission | 156 (151–161) | 162 (152–164) | 88 (86–89) | 86 (84–91) |
| **Wald → Valtheris durch den Gang** | 5414 (5124–5623) | **3243 (3103–3785)** | 3978 (3968–4125) | **2323 (2075–2401)** |
| **Valtheris → Wald durch den Gang** | 6385 (5006–6634) | **3316 (3274–3733)** | 4102 (3985–4335) | **1977 (1908–2081)** |

Belegt ist nur der Gang. In allen anderen Zeilen überlappen sich die Spannen.

**Bei 10 Mbit und 60 ms (WebKit, 3 Läufe):** bis zum Titel 2498 gegen 2481, Titel → Zuflucht 4385 (4256–4390) gegen 4417 (4272–4481), Zuflucht → Wald 3242 (3066–3305) gegen 3252 (3207–3362), Losspielen → Film 2836 (2798–2883) gegen 2888 (2851–2909), Film → Mission 146 gegen 144. Kein Unterschied. In Chromium sind Drosselung und Endstand nicht gegeneinander gemessen.

**Bildtakt und längster Hänger (WebKit)**

| Ort | Bilder/s vorher | nachher | Hänger ms vorher | nachher |
|---|---|---|---|---|
| am Titel | 47 (44–49) | 47 (45–47) | 102 (87–106) | 98 (92–99) |
| bei der Heldenwahl | 42 (39–42) | 41 (40–41) | 166 (134–215) | 170 (139–218) |
| **im Anfangsfilm** | 46 (43–48) | **52 (50–52)** | 680 (673–682) | **354 (344–355)** |
| während „Sieg“ vor dem Gang | 58 (55–58) | 55 (51–55) | 51 (51–60) | 84 (66–98) |

Während „Sieg“ kosten die Helfer in WebKit auf dem Prüfrechner rund drei Bilder je Sekunde. Gekämpft wird dann nicht mehr. In Chromium bleibt es bei 60. Im Film sind es dort 59 (36–59) gegen 60 (59–60), also kein belegter Unterschied.

### Wohin die Zeit geht
- **Nicht in die Leitung.** Bei 10 Mbit und 60 ms ist sie im Titel nach rund 1,5 s fast frei. Danach fehlt Rechenzeit.
- **Titel → Zuflucht (3 s am Titel, WebKit, 4,0 s):** Effekte zu Ende bauen 0,6 s, Böden 0,2 s, Umgebung 0,4 s, Schattierer in Auftrag geben 0,8 s, Netze hinaufladen und vorwärmen 0,6 s, Figuren 0,6 s, der Rest sind Generalprobe und Aufblenden. Wer 1 s am Titel bleibt, wartet 6,2 s, nach 8 s sind es 2,9 s (je ein Lauf).
- **Neues Spiel:** Die erste Mission steht, bevor der Film zu Ende sein kann. Nach dem Überspringen dauert es noch rund 0,15 s. Vor dem Film wartet man, bis seine Bühne fertig ist: bei schneller Wahl des Helden bis 2,5 s, nach 14 s gar nicht.
- **Karte zu Karte** wurde bisher nicht vorbereitet: Karte und alle Requisiten entstanden hinter dem Ladebild.

### Geändert
- **Gang:** Sobald „Sieg“ im Bild steht, ist das Ziel gewählt und der Kampf vorbei. In diesen drei Sekunden bauen die Helfer jetzt Karte und Requisiten des nächsten Gebiets (`App.scout`, `onwardSpec`). Im Kampf ruhen sie weiter.
- **Anfangsfilm, doppelte Arbeit:** Kaum hatte die erste Mission Karte und Requisiten übernommen, bestellte der Blick voraus beides noch einmal, mitten im Film. Das entfällt.
- **Anfangsfilm, Hänger:** Alle Schattierer einer Karte gingen in einem Aufruf hinaus. In WebKit hält jeder an, zusammen 0,7 bis 0,8 s. Jetzt geht je Art einer in einem eigenen Schritt (`Renderer.arraying`).

### Speicher
Spitze des belegten Speichers der Seite (MB), zweimal durch den Gang:

| | vorher | nachher |
|---|---|---|
| WebKit, je 2 Läufe | 1572 und 1573 | 1547 und 1616 |
| Chromium | 743 und 796 | 864 (ein Lauf) |

In WebKit ist kein Anstieg zu sehen. In Chromium sind es rund 70 bis 120 MB mehr, weil der Helfer noch lebt, wenn das Laden beginnt. Zum Vergleich: Der gewöhnliche Weg mit Ziel am Feuer erreicht dort schon heute 800 MB. Darum legt der Helfer hinter dem Gang nichts Neues in den Vorrat, das hätte weitere 30 MB gekostet. Die WebKit-Zahlen enthalten die Softwaregrafik und sagen nichts über die Höhe auf dem iPhone.

### Verworfen
- **Mehr Rechenzeit je Bild am Titel (6 statt 3 ms):** Titel → Zuflucht 3,7 → 3,3 s, aber der Titel fiel in WebKit von 49 auf 44 Bilder je Sekunde.
- **Die Filmbühne bekommt bei der Heldenwahl die freie Zeit der anderen:** kein Unterschied.
- **Der Helfer holt seine Teile gleichzeitig statt nacheinander:** bei 10 Mbit und 60 ms kein Unterschied (3773 gegen 3845 ms).
- **Netzbau beschleunigen:** Das Profil ist flach, der größte Posten (Verdeckung am Modell) hat 14 bis 16 % und ist schon ausgefeilt.
- **Zwei Helfer am Titel:** nicht versucht. Sie kosteten dort Speicher und Bilder, und P8 fand hinter dem Ladebild keinen Gewinn.
- **Die Zuflucht ganz hinter dem Titel aufbauen:** nicht versucht. Einzelne Schritte halten 0,2 s und länger an, das sähe man am Titel.

## Geprüft
- Typprüfung, Bau von Spiel, Editor und Server: ohne Fehler.
- **Volle Testreihe, in acht Teilen:** 14 405 bestanden, 0 fehlgeschlagen, 9 ausgelassen (acht wie bisher, dazu `VORRAT_EINZELN`, das einzeln lief). Ein erster Lauf am Stück wurde nach 30 Minuten vom Zeitlimit beendet und zählt nicht.
- **Helfer** (`e2e/helfer.mjs`): in WebKit und Chromium arbeiten alle drei, keine Ausfälle.
- **`e2e/vorrat-gleich.mjs`:** alle vier Fälle in beiden Kernen gleich, auch über zwei Fassungen, ebenso gesperrte, stumme und volle Datenbank.
- **Alt gegen neu** (`e2e/bildlast.mjs`, quer, mittel): acht Szenen in Chromium und vier in WebKit bildpunktgleich, alle Zeichenzahlen gleich.
- `src/sim`, `src/contracts` und `server` sind unverändert, ebenso alle Grenzen in `tests/laden.test.ts`.

**WebKit-Fall „Zuflucht-Timeout“: Fehler im Prüfwerkzeug, behoben. Im Spiel bleibt dadurch kein Gerät hängen.**
- **Aufruf:** `KERN=webkit node e2e/vorrat-gleich.mjs --dist <fertig> --danach <nächste Fassung>`, Fälle `hub:medium,hub:medium:morgen`, mit und ohne `--sperre`.
- **Was nicht kam:** die Antwort auf einen Befehl an die Seite. Nach 300 s gab die Fernsteuerung auf (`HeadersTimeoutError`). Der Messlauf gab also nicht zu früh auf, der Befehl kam wirklich nicht zurück.
- **Häufigkeit:** 3 von 10 auswertbaren WebKit-Läufen am Endstand. Zwei weitere Läufe habe ich nicht bis zum Ende aufgezeichnet, sie zählen nicht mit.
- **Ursache:** Der dritte Hänger ist mit Schrittausgabe aufgezeichnet: Es war `indexedDB.deleteDatabase` des Werkzeugs, mit dem es den Vorrat vor „frisch gebaut“ löscht. Vermutlich hielt der eben beendete Helfer die Datenbank noch offen. Die ersten beiden Hänger sahen gleich aus, ihr Schritt ist aber nicht aufgezeichnet.
- **Gegenprobe auf `55853350`:** ein Lauf derselben Fälle, kein Hänger, allerdings ohne `--danach`. Das genügt nicht, um ihn dort auszuschließen. Die fehlerhafte Zeile steht dort unverändert im Werkzeug.
- **Im Spiel:** Den Vorrat (`rd-requisiten`) löscht das Spiel nie. `deleteDatabase` kommt nur an zwei anderen Stellen vor: beim Entfernen eines Kontostands vom Gerät (`backends.ts`, wartet höchstens 3 s) und beim Aufräumen alter Testfassungen (`apart.ts`, niemand wartet darauf). Beim Öffnen und Lesen des Vorrats wartet der Helfer höchstens je 2,5 s und baut dann selbst; das Ablegen läuft im Helfer nach der Lieferung und hält kein Bild auf.
- **Behebung:** Das Werkzeug leert nur noch das Fach. Danach 4 von 4 Läufen ohne Hänger, alle Bilder gleich. Am Spiel war nichts zu ändern.

## Offen
- **iPhone:** Ladezeiten, Bildtakt und Speicher sind dort ungemessen. Wie lange Schattierer dort anhalten, ist unbekannt.
- **Zwei Hänger im Film bleiben** (WebKit, je 0,2 bis 0,35 s): das Übersetzen der Böden. Es lässt sich nicht teilen und gehört weder in den Titel noch in den Film.
- **Gang in der Gruppe:** Die zweite Welt kommt vom Server, dort ändert sich nichts.
- **Diese Fassung selbst leert den Vorrat noch einmal**, weil sich der Helfer ändert.

## Am Gerät prüfen
1. Zuflucht und Wald besuchen, eine halbe Minute warten, die nächste Fassung ohne Änderung an Requisiten einspielen und denselben Weg gehen: Er sollte so kurz sein wie beim zweiten Besuch.
2. Nach einem Boss durch einen Gang weiterziehen und die Zeit vom Ladebild bis zum Bild stoppen.
3. Neues Spiel beginnen und im Film auf Hänger achten.

## Werkzeuge
- `e2e/erstbesuch.mjs`: erster Besuch über eine begrenzte Leitung, `--wege feuer|film|gang`, `--mbit`, `--liste`, `--zeiten`.
- `e2e/vorrat-gleich.mjs --danach <bau>`: Vorrat über zwei Fassungen.
