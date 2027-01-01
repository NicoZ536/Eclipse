# Fehlersuche im Bild: gemeinsames Spiel, Filme in allen Größen, freier Aufstieg, Angriffsbögen (Paket Q7)

@OFFEN@

Zweig `claude/fehler-q7`, Grundlage Stand nach Q6. Auf echten Geräten ist nichts geprüft.

## Funde

| Nr. | Wo | Was | Ursache | Behebung | Nachweis |
|---|---|---|---|---|---|
| 1 | Kapitelfilm Valtheris, 10,5 bis 13,3 s | **Ein Verlorener lief rückwärts durch einen Felsblock**, Rumpf und Kopf steckten bis 0,57 m darin | Der Fels stand auf seinem Rückweg | Der Fels liegt daneben (`film/sets/court.ts`) | `tests/film.scenes.test.ts` („niemand steckt …“), scheiterte vorher; Bild danach |
| 2 | Anfangsfilm, 71,6 bis 73,6 s | Zwei Verlorene standen mit den Füßen in Grabsteinen | Ihr Rückweg führte hindurch | Sie weichen daneben aus, der hintere Stein steht weiter außen (`sets/dark.ts`) | derselbe Test, Bild danach |
| 3 | Ende der Unterstadt, 0 bis 8 s | Osrics rechte Hand steckte in der Kerzenwand | Er stand zu dicht davor | ein halber Schritt davor (`sets/cellar.ts`) | derselbe Test |
| 4 | Ende der Unterstadt, breites Telefon (852 × 283) | **Die Halle hörte rechts auf, daneben stand blauer Himmel** | Die Kulisse war nur so breit wie ein Bild in 16:9 | Seitenwände und breiterer Boden (`sets/cellar.ts`) | Bild vorher |
| 5 | Film „Joren“, Hand in Hand, 26 s | Der Ring der Laterne stach durch Maeras Handrücken | Ihre Hand lag in Höhe des Rings | Sie liegt darüber (`sets/s_joren.ts`) | Bild vorher |
| 6 | Schlussfilm, Veyras Großaufnahme, mit großem Helden | Neben ihr stand ein Held ohne Kopf im Bild | Er überragt den Bildausschnitt | Er steht in dieser Einstellung einen Schritt weiter hinten (`sets/court.ts`) | Bild vorher |
| 7 | Kapitelfilme am Feuer, zu viert | **Der Stab des ersten Helden lag genau auf dem Gesicht des vierten** | Der vierte Platz lag hinter dem ersten | Er steht in der Lücke zwischen Talla und Brannoc (`sets/court.ts`) | Bild vorher |
| 8 | Schlussfilm am Morgen, 36 bis 44 s | **Der zweite Held verschwand ganz hinter Corvin, seine Stabspitze ragte aus dessen Hut** | Sein Platz lag während der Kamerafahrt genau hinter Corvin | Für diese Fahrt stehen die Helden in den Lücken der Reihe, die übrigen Einstellungen bleiben (`sets/garden.ts`) | Bild vorher und nachher |
| 9 | Film „Laterne“, 7 bis 8,9 s | Ein fliehender Verlorener lief durch den Zaun, sein Schädel ragte aus einer Tanne | Er wich geradewegs nach außen, dort steht beides | Er weicht am Straßenrand zurück (`sets/road.ts`) | Bild vorher und nachher, Suchlauf ohne Treffer im Bild |
| 10 | Jagd auf einen Zwischengegner, gesehen zu zweit beim Kettenschmied | „Alle Gegner besiegt“ stand mitten in seinem zweiten Kampf | Nur sein erster Auftritt räumte wartende Siegesmeldungen ab, beim Wiedersehen gibt es keinen | Sie entfallen, sobald er wieder im Bild ist (`moments.ts`) | `tests/ui.intro.test.ts` |
| 11 | Zu viert, Telefon mit Leisten (852 × 283) | **Die Namen der Funde liefen oben und unten aus ihren Karten und lagen auf den nächsten** („Richterrobe des Lebens“) | Die Spalte bekam eine Oberkante, behielt aber die Unterkante vom PC; dazwischen schrumpften die Karten unter ihre Schrift. Ebenso in der gespiegelten Ansicht für Linkshänder | Unterkante frei (`flat.css`, `hud.css`); in der schmalen Spalte steht „stärker“ nur als Pfeil, und sie endet vor dem Bildrand (`feed.ts`) | `tests/ui.base.test.ts`, `tests/ui.intro.test.ts`, Ansicht `hudPartyFinds` (`shots.mjs`), Bild vorher und nachher |
| 12 | „Kommst du mit?“ am Telefon | **Das Ziel war abgeschnitten**: „Ein Portal am Marktplatz“, Die… | Höchstens drei Zeilen, der Knopf nahm den Platz | Mehr Breite, schmalerer Knopf, so viele Zeilen wie nötig (`social.css`, `flat.css`) | Ansicht `soc_frage` mit dem längsten Auftrag, Bild vorher und nachher |
| 13 | Abrechnung zu dritt und zu viert, 852 × 283 | Wer auf Platz drei oder vier stand, sah unter „Eure Taten“ nur die anderen, seine eigene Zeile erst nach dem Blättern | Reihenfolge nach Platz, sichtbar sind zwei Zeilen | Die eigene Zeile steht oben (`screens/result.ts`) | `tests/ui.social.test.ts`, Bild vorher |
| 14 | Ende der Unterstadt, 8 bis 15 s | In der dunklen Türöffnung hingen Steine mit einer Ranke frei in der Luft | Der Fuß des Torbogens von der Straße darüber ragte hinein | Der Bogen steht hinter der Tür (`sets/cellar.ts`) | `tests/film.scenes.test.ts`, scheiterte vorher; Bild vorher und nachher |
| 15 | Freier Aufstieg, „Der Weg teilt sich“ am Rastplatz | **Ein Schließkreuz lag auf der ersten Strecke und wählte sie stillschweigend** | Die Wahl ist Pflicht, das Fenster wusste das nicht | Kein Kreuz; wer es mit Escape versucht, liest „Wähle eine Strecke.“ (`panels/dialog.ts`) | `tests/world.climb.test.ts`, Bild vorher |
| 16 | Kampf gegen einen Hauptmann (Imke), 852 × 283 | **Ihre Worte standen ohne Tafel und ohne Namen blank auf dem Bild** | Unter der Bossleiste stehen sie mit Absicht ohne Tafel. Wurde es dort eng und sie kehrten zur Figur zurück, blieb diese Darstellung | Bei der Figur bekommen sie Tafel und Namen zurück (`barks.ts`) | `tests/ui.intro.test.ts`, Bild vorher |
| 17 | Kampf am PC neben etwas Ansprechbarem | **Das Tastenschild („Arzneiregal umstoßen“) lag auf den Worten des Gefährten** | Es meldete seinen Platz nur wie eine Figur an, und die darf notfalls verdeckt werden | Es gilt als feste Schrift, Rufe und Namen weichen aus (`prompt.ts`) | `tests/ui.intro.test.ts`, Bild vorher |
| 18 | Ein Zwischengegner fällt, 1280 × 720 (Rabenjäger, Mauerhauptfrau, Oberpriester) | **„Besiegt“ stand eine Viertelsekunde mitten auf seinen letzten Worten** | Der Titel vermisst beim Einpassen die Anzeige ohne sich selbst und löschte dabei die Vormerkung, neu zu messen. Rufe und Namen wussten bis zu 0,3 s nichts von ihm | Nach dem Einpassen wird neu gemessen (`moments.ts`) | `tests/ui.intro.test.ts`, scheiterte vorher; Ansicht `hudLastWords`: vorher 7 Bilder, nachher eins, in dem beides noch fast durchsichtig ist; Bild vorher und nachher |
| 19 | Auftritt eines Zwischengegners (Kettenschmied), 852 × 283 | **Seine Worte waren die ganze Zeit fast durchsichtig und nicht zu lesen** | Vor dem eigenen Helden scheinen Blasen durch. War sonst nirgends Platz, blieb es dabei bis zum Ende | Nach einer Sekunde rücken Bossworte lesbar unter die Leisten und stehen um diese Zeit länger (`barks.ts`) | `tests/ui.intro.test.ts`, Bild vorher und nachher |

## Änderungen an Simulation und Verträgen

| Datei | Was | Wirkung |
|---|---|---|
| `src/contracts/sim.ts` | `DialogSpec.must`, neu und freiwillig | nur ergänzt |
| `src/sim/world/climb/index.ts` | Das Fenster zur Streckenwahl trägt diesen Satz | reiner Text, keine Rechnung, kein Zufall |

## Im Bild geprüft

| Was | Wie | Ergebnis |
|---|---|---|
| Gemeinsam: „Der Hohle Hirsch“ (Verlorene Wälder), zu zweit | Zuflucht, Frage, Ladebild, Ankunft, Kampf, Sturz und Aufrichten, Ansage, drei Phasen, Sieg, Abrechnung, Heimkehr | ohne eigenen Fund |
| Gemeinsam: „Ein Portal am Marktplatz“ (Valtheris), **zu viert** | 852 × 393, 1600 × 900, 852 × 283, 852 × 393 mit Schrift 1,3, alle im selben Augenblick | Funde 11 bis 13 |
| Gemeinsam: „Der Kettenschmied“ (Aschelande), der Zweite **kommt nach dem ersten Teil dazu** | Dazukommen ohne Ladebild beim Gastgeber, Zwischengegner mit Flucht und Wiedersehen, Segen mit Warten | Fund 10 |
| Gemeinsam: „Der Oberpriester“ (Heiligtum), **zu dritt**, der Dritte kommt dazu | wie oben | ohne neuen Fund |
| Händler zu zweit, Warten am Portal, Sieg, neue Frage im Ergebnis, einer liegt, Niederlage, Verstärkung wartet auf Ruhe | `dinge-zuzweit.mjs --teil haendler,heimkehr,warten` | bestanden, ohne Fund |
| Alle 21 Filme in 852 × 283 | alle 1,5 s, dazu Anfang und Ende jeder Einstellung, Held allein, vier Klassen | Funde 1 bis 6, 8 |
| Alle 21 Filme in 1600 × 900 mit voller Gruppe | dasselbe, anderer Held je Film | Fund 7 |
| Alle 21 Filme in 852 × 393 mit Schrift 1,3 | dasselbe, wieder andere Klassen | Fund 9 |
| Freier Aufstieg bis Glied 25, zwei Läufe | 852 × 393, erst bis Frauke, dann mit `--hoch 21` bis zum Sieg: 218 Bilder, gut 53 Minuten Spielzeit; Anfang, jede Strecke, Frauke und Arnulf, Kettenzug, Ergebnis | Fund 15 |
| Elf Hauptleute: Rurik, Gerlind, Baldur, Tjark, Imke, Veit, Alma, Bodo, Selma, Hanno, Ottmar | jeder in 852 × 283 (Wächter) und am PC (Schattenläufer; Rurik 1600 × 900, die übrigen 1280 × 720), je Angriff Ausholen und Treffer, Wandel, Tod | Funde 16, 17 |
| Fünf Zwischengegner: Rabenjäger, Mauerhauptfrau, Oberpriester, Kettenschmied, Kettenmeister | ebenso, 852 × 283 und 1280 × 720 | Funde 18, 19 |
| Q6, Fund 23 | Aufstieg, Ansagen nach gelösten Gliedern | bestätigt, keine alte Anleitung mehr |
| Q6, Fund 24 | Ansicht `hudTitleSwap`, Deckkraft beider Titel in jedem Bild gemessen | bestätigt, nie zugleich zu sehen (nur drei Messbilder) |
| Q6, Fund 26 | Auftrag `doors_dough` | bestätigt, Bertil heißt Bertil |
| Q6, Fund 27 | Auftrag `chain_letters` | bestätigt, „Haltet sie vom Karren fern!“ |

Die 157 ungeöffneten Bilder aus Q6 lagen nicht mehr vor, deshalb ist der Aufstieg vom ersten Glied an neu gelaufen.

Angesehen wurden die Filme in Bögen mit 520 bis 780 Punkten je Bild; auffällige Stellen und ausgewählte Nahaufnahmen danach einzeln vergrößert. Ebenso die Kämpfe (Bögen mit 520 Punkten je Bild) und der Aufstieg. Vom dritten Bild je Angriff, dem Nachklang, wurde nur ein Teil geöffnet.

**Kein Fehler, nur der Prüfrechner:** Mit Softwaregrafik kommen ein bis drei Bilder je Sekunde zustande. Darum kann auf einem Bild ein Titel noch auf einem Zustandszeichen oder dem Namen eines gemeinsamen Angriffs („Bollwerk-Aufladung“) liegen, das gerade erst dazukam: Ausgewichen wird im nächsten Bild, am Gerät also nach 16 bis 33 ms. Für die Angriffsnamen hält das jetzt ein Test fest (`tests/ui.numbers.test.ts`). Ebenso erscheint die Figur eines Mitspielers in der Zuflucht erst nach gut 70 gezeichneten Bildern, sein Name sofort. In der Abrechnung zählen die Zahlen hoch; auf langsam gezeichneten Bildern steht dort deshalb kurz „24 Glieder“ neben der Bestmarke 25.

## Ohne Bild geprüft

- `npm run typecheck` und `npm run build` ohne Fehler, nach dem Einmischen des Arbeitszweigs (Fassung 98, P19, E4).
- Tests zu Anzeige, Filmen, Netz und Kette (800), Kampf und Aufträgen (1.237) und `tests/laden.test.ts` (26) bestanden, keine Grenze angehoben. Die übrigen Tests liefen hier nicht, sie laufen in der CI.
- Funde 3 und 13 sind durch Tests belegt, Funde 4 bis 7, 16 und 17 im Bild vorher gesehen; was danach nicht gezielt nachgestellt wurde, steht in der Spalte „Nachweis“ nur mit „Bild vorher“.
- Ansichten `hudLastWords` und `hudTitleBark` messen in 1280 × 720, 852 × 393 und 852 × 283, ob Titel und Rufe sich decken: bestanden.

## Selbst entschieden

- Die Kette hat kein Ende. „Bis zum Ende“ heißt hier: über Glied 24 hinaus („Über dem Nebel geschafft“) bis zum Sieg bei Glied 25.
- Am PC liefen die meisten Figuren in 1280 × 720 statt 1600 × 900, weil der Platz dort knapper ist und Überlagerungen eher auffallen.
- Bossworte bleiben beim Ausweichen ohne Tafel unter den Leisten, wie bisher vorgesehen.

## Offen und ungeprüft

- Echte Geräte: nichts. Safari und Firefox: nichts, alles lief in Chromium mit Softwaregrafik.
- Filme alle 1,5 s und an jedem Schnitt; was nur dazwischen zu sehen ist, fehlt. Für Figuren in Wänden und Steinen rechnet der neue Test dichter.
- Filme mit voller Gruppe nur in 1600 × 900, große Schrift nur in 852 × 393.
- Aufstieg jenseits von Glied 25, mit Begleitern aus Fleisch und Blut und am PC.
- Gemeinsam: Händler nur zu zweit, Ereignisräume gar nicht. Jede Kombination aus Bildgröße und Auftrag gab es nur einmal. Alle Geräte liefen auf einem Rechner, echte Leitungen mit Verzögerung sind nicht geprüft.
- Selmas Tod ist am PC nur zum Teil im Bild.
- Hauptleute und Zwischengegner liefen nur mit Wächter und Schattenläufer (der Rabenjäger auch mit Arkanist) und nur allein mit Begleiter (der Kettenschmied und der Oberpriester auch gemeinsam).

## Werkzeuge

| Lauf | Neu |
|---|---|
| `e2e/kapitel-gemeinsam.mjs` | `--fall sicht --zahl 2…4 --spaet`: ein ganzer Auftrag mit mehreren Geräten am echten Dienst, Bilder aus Sicht aller im selben Augenblick |
| `e2e/film.mjs` | `--schrift` |
| `e2e/augen.mjs` | `--hoch` (Aufstieg bis zum gewünschten Glied), `--meldung` (Bild, sobald eine Ansage fällt) |
| `src/ui/dev/shots.mjs` | Ansichten `hudPartyFinds`, `hudTitleSwap`, `hudLastWords`, `soc_frage` |
