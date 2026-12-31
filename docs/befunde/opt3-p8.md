# Optimierung, Runde 3, P8: Ladezeit und erster Auftritt

Zweig `claude/leistung-p8`, verglichen mit dem gemeinsamen Zweig `ed4ab73` (Fassung 89 mit P1 bis P7). Gemessen in WebKitGTK 2.52 und Chromium auf demselben Prüfrechner (vier Kerne, keine Grafikkarte, Zeichenaufrufe stumm). **Auf einem iPhone ist nichts gemessen.**

## Kurzfassung
1. **Laden geht ab dem zweiten Besuch deutlich schneller.** Fertige Requisiten bleiben gepackt auf dem Gerät. In WebKit fällt der eilige Weg vom Titel in die Zuflucht von 9,2 auf 4,8 s, in Chromium von 4,7 auf 2,1 s. In den Wald sind es 4,8 → 3,5 s und 2,6 → 1,7 s.
2. **Der allererste Besuch wird nicht belegbar schneller**, ebenso der erste nach jeder neuen Fassung: Dann ist der Vorrat leer.
3. **Erscheint ein Boss oder eine Gruppe zum ersten Mal, steht das Bild kürzer:** In WebKit Boss 42 → 23 ms, Gruppe 48 → 17 ms, in Chromium 40 → 16 und 46 → 8 ms.
4. **Die ersten zehn Sekunden nach dem Ladebild sind unverändert.** Weder p99 noch Mittel sinken belegbar.
5. **Das Bild ist in allen verglichenen Szenen gleich**, bildpunktgenau: alt gegen neu in Chromium, Vorrat gegen Neubau in Chromium und WebKit. Eine Ausnahme ist eine Behebung: Der Rand mancher Karten hing bisher davon ab, wie schnell geladen wurde.

## Zahlen

Alle Werte: Mitte (kleinster bis größter Lauf), Fassungen im Wechsel, jeder Lauf eine frische Seite. „Eilig“ heißt 1 s am Titel, „ruhig“ 8 s. Der Prüfrechner war je nach Tageszeit bis zu 40 % verschieden schnell. Vergleichbar sind darum nur Werte derselben Reihe.

### Laden, Vorrat gefüllt (ms)

Endstand, `e2e/ladephasen.mjs --vorrat`, eilig, je vier Läufe:

| Weg | WebKit vorher | nachher | Chromium vorher | nachher |
|---|---|---|---|---|
| Titel → Zuflucht | 9174 (7790–9429) | 4844 (3934–4998) | 4692 (4508–5427) | 2072 (2001–2116) |
| Zuflucht → Wald | 4795 (4419–6201) | 3489 (2750–3705) | 2627 (2393–3026) | 1724 (1610–1816) |
| Wald → Zuflucht | 1052 (1019–1219) | 1023 (782–1122) | 731 (668–738) | 665 (574–691) |
| Zuflucht → Valtheris | 2553 (1956–2711) | 1088 (910–1436) | 1452 (1234–1470) | 804 (727–867) |

Ruhig, je drei Läufe, gemessen vor dem letzten Umbau der Helferreihenfolge:

| Weg | WebKit vorher | nachher | Chromium vorher | nachher |
|---|---|---|---|---|
| Titel → Zuflucht | 3828 (3425–4118) | 2504 (2483–2544) | 2587 (2176–2738) | 1578 (1423–1720) |
| Zuflucht → Wald | 3457 (3320–4106) | 2795 (2532–3009) | 2999 (2617–3021) | 1958 (1839–2334) |
| Wald → Zuflucht | 1107 (880–1252) | 800 (787–926) | 878 (830–930) | 722 (621–793) |

Den Weg von Karte zu Karte ohne Halt in der Zuflucht hat keine Reihe eigens gemessen.

### Laden ohne Vorrat (ms)

Erster Besuch oder erster nach einer neuen Fassung, eilig, je vier Läufe. Die Spannen überschneiden sich fast überall, also **kein belegter Gewinn**:

| Weg | WebKit vorher | nachher | Chromium vorher | nachher |
|---|---|---|---|---|
| Titel → Zuflucht | 8602 (8075–8704) | 8264 (6954–8558) | 5448 (5272–6314) | 5204 (4443–5506) |
| Zuflucht → Wald | 4477 (3890–4921) | 4613 (4020–4755) | 3177 (2828–3191) | 2891 (2734–2929) |
| Wald → Zuflucht | 1107 (972–1272) | 1016 (801–1036) | 766 (708–837) | 713 (670–718) |
| Zuflucht → Valtheris | 2679 (2239–2733) | 2455 (2241–3303) | 1818 (1445–2303) | 1962 (1849–2062) |

### Woraus die Wartezeit bestand
- **Requisiten:** Rund 200 Modelle je Gebiet zu bauen kostet einen Helfer 2,4 bis 3,6 s. Aus dem Vorrat sind sie in rund 0,2 s da (58 MB, gepackt 12 MB).
- **Reihenfolge:** Figuren, Umgebung und Schattierer warteten aufeinander, obwohl sie nebeneinander entstehen können.
- **Absichtliche Pausen:** Das Ladebild blendete erst ganz ein, bevor der Aufbau begann. Jetzt beginnt er nach zwei gezeigten Bildern.

### Erster Auftritt (längstes Bild, ms)

`e2e/erstauftritt.mjs`, je drei Läufe:

| | WebKit vorher | nachher | Chromium vorher | nachher |
|---|---|---|---|---|
| Boss | 42 (41–42) | 23 (21–26) | 40 (35–48) | 16 (15–17) |
| Gruppe von Gegnern | 48 (45–53) | 17 (14–18) | 46 (45–60) | 8 (7–8) |

Ursache: Die neue Figur vermaß das volle Netz ihres Modells. Das ruhte schon gepackt und wurde auf der Stelle ausgepackt.

Dazu kamen lange Bauschritte (`withoutBody`): Nicht der Bau war teuer, sondern der erste Aufruf eines Bauplans. Dabei übersetzt der Browser den Programmtext, 3 bis 14 ms am Stück, jeder weitere Aufruf kostet 0,5 bis 1,5 ms. Nach einem Probelauf in den Wartezeiten sind es im Spiel 1,4 bis 4 statt 3 bis 9 ms.

### Die ersten zehn Sekunden (WebKit, erster Besuch, ms)

Endstand, `e2e/hauptfaden.mjs --anfang 10 --echt --titel 6`, je acht Läufe:

| | Zuflucht vorher | nachher | Wald vorher | nachher |
|---|---|---|---|---|
| Mittel | 7,8 (7,1–8,4) | 7,8 (7,2–8,4) | 4,7 (4,5–5,2) | 4,9 (4,5–5,5) |
| p95 | 12,6 (10,9–14,0) | 12,2 (11,1–14,3) | 8,8 (8,4–9,7) | 8,9 (8,0–9,8) |
| p99 | 18,2 (14,3–19,7) | 17,2 (14,6–20,2) | 14,2 (12,3–16,1) | 13,5 (11,9–18,6) |
| längstes Bild | 48 (42–57) | 48 (42–56) | 60 (41–76) | 52 (39–109) |
| Bilder über 8 ms | 162 (116–249) | 168 (128–227) | 45 (35–66) | 55 (30–77) |

**Zwischendurch war es schlechter.** Ein früherer Stand dieses Zweigs war in der Zuflucht im Mittel 12 % langsamer (8,0 → 8,9 ms, zehn Läufe, in jeder Runde). Beim ersten Besuch arbeiteten zwei Helfer zugleich, und einer baute die ganze Zuflucht nur für den Vorrat noch einmal. Die Prozessorzeit neben dem Hauptfaden zeigt es am deutlichsten: 11,4 s mit der alten Fassung, 19,7 s mit jenem Stand, 14,2 s nach der Änderung. Am Endstand sind es 11,8 (11,2–12,5) gegen 11,0 (10,4–11,8) s. Dieser Rest ist das Ablegen, einmal je Gebiet und Fassung.

### Speicher (Chromium, belegter Speicher der Seite in MB, Spitze)
- Titel, Zuflucht, Wald, Zitadelle, je zwei bis drei Läufe: höchste Spitze vorher 867 bis 882, nachher 864 bis 949. Der Wert 949 kam einmal in vier Läufen vor. Diese Reihe lief vor der letzten Verkleinerung, am Endstand ist nur die nächste Zeile gemessen.
- In der Zuflucht beim ersten Besuch: vorher 657 bis 701, nachher 678 bis 813. Das Ablegen braucht dort vorübergehend rund 100 MB mehr. Die höchste Spitze der Reihe liegt später und höher.

## Geändert
- **Vorrat fertiger Requisiten** (`src/app/propStore.ts`, `props.worker.ts`, `props.ts`): gepackt in IndexedDB, höchstens fünf Fächer (Gebiet und Stufe) zu je 10 bis 20 MB. Mindestens 100 MB bleiben für den Spielstand frei. Reicht der Platz nicht, geht der ganze Vorrat.
- **Gültigkeit:** Der Vorrat gilt nur für genau einen Programmstand, erkannt am Namen der Startdatei des Helfers. Er ändert sich mit jeder Modelldatei, jedem Bauplan, jeder Farbwelt, der Stufenbildung und den Umrissen (`tests/vorrat.stand.test.ts` prüft alle fünf am fertigen Bau).
- **Ersatzweg:** Ist die Datenbank gesperrt, voll oder antwortet sie 2,5 s lang nicht (in Safari kommt das vor), wird gebaut wie bisher.
- **Der Requisitenhelfer baut auch Modelle aus Dateien** (`propsFiles.ts`), nicht nur aus Bauplänen.
- **Aufbau überlappt** (`Renderer.ts`, `loading.ts`, `App.ts`): Figuren entstehen, während die Umgebung wartet. Karte, Spielwelt und Dateien kommen nebeneinander.
- **Neue Figuren sind vorab vermessen** (`figure.ts`: `gauge`), Baupläne laufen in Wartezeiten zur Probe (`tryPlans`).
- **Nach der Ankunft arbeitet höchstens ein Requisitenhelfer zugleich**, außer das Ziel ist schon gewählt. Die Zuflucht kommt erst nach 20 s in den Vorrat.
- **Der Kartenrand hängt nicht mehr am Ladetempo** (`borders.ts`): In vier von neun geprüften Fällen stellte die alte Fassung ihn je nach Tempo verschieden auf (Wald niedrig zweimal, Nebelmeer, Lichtsande). Jetzt ist es immer die Aufstellung, die sie ohne Helfer hatte.

`src/sim` und `src/contracts` sind durch dieses Paket unverändert.

## Verworfen
- **Helfer hinter dem Ladebild weiterbauen lassen**, einer oder zwei: WebKit 6,9 bis 7,5 statt 6,1 s, in Chromium kaum Gewinn. Beide bremsen sich.
- **Längere Bauscheiben** (32 oder 50 statt 16 ms): kein Unterschied.
- **Mehr Bilder hinter dem Ladebild vorzeichnen:** Die langen liegen ohnehin unter der Ausblendung.
- **`withoutBody` in einen Helfer:** träfe die Ursache nicht, siehe oben.

## Geprüft
- **Vorrat gegen Neubau, bildpunktgenau** (`e2e/vorrat-gleich.mjs`), Endstand, beide Kerne: Wald mittel und niedrig, Zuflucht bei Nacht und am Morgen, je ohne Helfer, frisch gebaut, aus dem Vorrat und aus dem Vorrat einer anderen Karte. Alles gleich.
- **Gesperrte, stumme und volle Datenbank**, beide Kerne: Zuflucht betreten, Spielstand gesichert.
- **Alt gegen neu, acht feste Szenen** (`e2e/bildlast.mjs`, Chromium, quer, mittel): alle bildgleich, Zeichenaufrufe gleich. Das lief vor den letzten Änderungen an der Helferreihenfolge und am Packen und vor dem Einmischen des gemeinsamen Zweigs.
- **Netze aller 187 Figuren** samt Nahstufe: Fingerabdruck alt und neu gleich. Das Werkzeug schwankte vorher von selbst und ist behoben.
- **Helfer in WebKit** (`KERN=webkit node e2e/helfer.mjs`): keine Ausfälle.
- `npx tsc --noEmit` und Bau ohne Fehler.
- **Volle Testreihe am Endstand dieses Zweigs:** 14 320 bestanden, 0 fehlgeschlagen, 8 ausgelassen; keine Auslassung stammt aus diesem Paket. Der gemeinsame Zweig ist seither weiter (P11, Q3) und enthält den Code von P8 schon. Das Zusammenspiel mit P11 und Q3 ist hier nicht geprüft.

## Offen
- **iPhone:** Ladezeit, Bildtakt und Speicher sind dort ungemessen.
- **Erster Besuch:** nicht schneller. Jede neue Fassung leert den Vorrat.
- **Alt gegen neu in WebKit** (`e2e/webkit-szenen.mjs`) ist nicht gelaufen. Dort ist nur der Vorrat gegen den Neubau verglichen.
- **Safari kann den Vorrat jederzeit löschen**, etwa bei Platzmangel oder längerer Nichtbenutzung. Dann gilt die Zeit des ersten Besuchs.
- In einer Messreihe hing eine WebKit-Seite mit der alten Fassung und brach die Reihe ab. Ursache unbekannt, danach nicht wieder aufgetreten.

## Am Gerät prüfen
1. Titel öffnen, sofort in die Zuflucht, Zeit bis zum Bild stoppen.
2. Eine halbe Minute bleiben, Seite neu laden, dasselbe noch einmal. Der zweite Weg sollte deutlich kürzer sein.
3. Dasselbe mit dem Wald. In Einstellungen → Safari → Website-Daten sollten durch den Vorrat höchstens rund 100 MB dazukommen.

## Werkzeuge
- `e2e/ladephasen.mjs`: Ladezeit je Weg, mehrere Fassungen im Wechsel, mit und ohne Vorrat.
- `e2e/erstauftritt.mjs`: längstes Bild, wenn Boss oder Gruppe zum ersten Mal erscheinen.
- `e2e/vorrat-gleich.mjs`: Bildvergleich des Vorrats und Störfälle der Datenbank (`--sperre`).
- `e2e/hauptfaden.mjs --anfang`: nennt jetzt auch die Prozessorzeit neben dem Hauptfaden, dazu `--titel`.
- `tools/modelle/fingerabdruck.mjs`: feste Reihenfolge, wartet auf die Nahstufe.
