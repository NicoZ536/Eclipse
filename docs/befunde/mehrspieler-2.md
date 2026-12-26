# Mehrspieler, zweiter Durchgang: Warten beim Aufbruch und Fehlersuche (26.12.)

Zweig `claude/eclipse-m1-mehrspieler`, abgezweigt von 051e166. Geprüft in echten Chromium-Fenstern am echten Dienst (Softwaregrafik) und auf einem Prüfstand ohne Browser. Kein echtes Telefon war beteiligt. Netzprotokoll 4, Spielstand und Datenbankschema sind unverändert; neu sind nur zusätzliche Nachrichten.

## 1. Wartetafel
Bisher sah, wer aufbrach, gar nichts: Der Server fragte nur die anderen, und nach bis zu 20 s ging es plötzlich los. Jetzt steht sofort eine Tafel da, bei allen, die mitkommen, dieselbe. Regeln und Ausgänge: `docs/ZUSAMMENSPIEL.md`, „Wartetafel“.

![Tafel beim Aufbrechenden (Vorschau ohne Welt), Frage in der eigenen Mission, Ladebild, alle im Wald](mehrspieler-2-tafel.jpg)

**Entscheidungen**
- **45 s statt 20 s.** So lange gilt schon die Frist für Gespräche und Segen. Ein Gespräch darf vier Schritte zu 240 Zeichen haben, das liest niemand in 20 s zu Ende. Wer nicht warten will, bricht sofort auf.
- **„Jetzt aufbrechen“ ist erlaubt,** weil jeder später dazukommen kann. Hat noch niemand zugesagt, heißt der Knopf „Allein aufbrechen“.
- **Die Welt wartet nicht auf ein langsames Gerät,** die Tafel zeigt es nur an. Verschlossene Kämpfe und der Boss warten aber bis zu 25 s auf jemanden, der noch lädt.
- **Alte offene Fenster** fordert der Dienst wie bisher über die Kennung des Baus zum Neuladen auf.

## 2. Funde

| # | Fund | Ursache | Behebung | Test |
|---|---|---|---|---|
| 1 | Wer in einer eigenen Mission stand, wurde gefragt, sah die Frage aber nie. Der andere wartete vergeblich. | Die Anzeige unterdrückte die Frage in laufenden Missionen. | Frage erscheint überall, vor dem Verlassen kommt eine Rückfrage. | `e2e/aufbruch.mjs` |
| 2 | Im Film war die Frage unsichtbar. | Der Film lag über den Hinweisen. | Hinweise liegen davor. | `e2e/aufbruch.mjs` |
| 3 | Ein kurzer Abriss löschte die Frage oder den ganzen Aufbruch. | Wer getrennt war, fiel sofort heraus und wurde nicht erneut gefragt. | 10 s Schonfrist, neue Frage bei der Rückkehr. | `social.party` |
| 4 | Ging der Aufbrechende zum Titel, holte ihn die spätere Zusage eines anderen in eine Mission. | Der Browser vergaß den Aufbruch, ohne es dem Dienst zu sagen. | Er sagt jetzt ab. | `app.real` |
| 5 | Ein Umbau der Zuflucht brach den Aufbruch still ab. | Jeder Neuaufbau galt als Verlassen. | Nur ein echter Ortswechsel sagt ab. | `app.real` |
| 6 | Wer zu schnell hintereinander aufbrach, landete allein in der Mission. | Die Bremse des Dienstes wurde wie „niemand kommt mit“ behandelt. | Der Aufbruch wird abgesagt, die Meldung nennt den Grund. | nicht eigens |
| 7 | Scheiterte nach einer Zusage das Hochladen, wartete die Gruppe bis zum Ende der Frist. | Es ging keine Antwort hinaus. | Der Browser sagt dann ab. | nicht eigens |
| 8 | Restsekunden stimmten auf Geräten mit falscher Uhr nicht. | Der Dienst nannte seine Uhr nie, obwohl der Browser sie erwartete. | Sie steht jetzt in der Begrüßung. | `social.line` |
| 9 | „Du kommst zu …“ blieb bis zu acht Sekunden stehen, obwohl man schon in der Mission stand. | Bei Ruhe kommt man sofort hinein, der Wunsch wartete auf eine Bestätigung, die nie kam. | Mit dem Betreten erlischt er. | `social`, `party.fuzz` |
| 10 | Ein später Tipp auf „Dazukommen“ konnte einen aus der eigenen Gruppenmission werfen. | Der Browser verließ zuerst jede laufende Mission. | Wer schon darin steht, bleibt. | `social` |
| 11 | Jedes Dazukommen meldete sich zweimal, teils unter zwei Namen. | Dienst (Name des Wanderers) und Browser (Kontoname) meldeten beide. | Eine Meldung, überall der Kontoname, auch am Portal. | `party.pair` |
| 12 | Nach dem Fall des Bosses bekam, wer wartete, zwei Absagen. | Der Wunsch blieb nach der ersten bestehen. | Er erlischt mit ihr. | `expeditions.line` |
| 13 | Wer im Gespräch getroffen wurde oder zu Boden ging, sah nur das Gesicht seines Gegenübers. | Die Gesprächskamera kennt nur eine angehaltene Welt. | Zu mehreren kehrt sie nach einem Treffer für 3,5 s zum Helden zurück. Beim Sturz schließen freiwillige Gespräche und Fenster. | `render.talkcam`, `party.pair` |
| 14 | Auf dem Telefon lag die Frage im Gespräch auf dem Gesicht des Gegenübers. | Fester Platz für alle Fenster. | Im Gespräch rückt sie an den Rand. | Regel nicht noch einmal im Bild geprüft |

## 3. Was geprüft wurde
- **Weltzustand:** 28 Missionen in fünf Gebieten mit zwei bis vier Spielern, gespielt vom Laufbot, mit Abrissen, neun Sekunden Stillstand (App im Hintergrund), Gehen und Wiederkommen. Alle fünf Sekunden wurden Figuren, Dinge, Tore, Zonen, Beute, Segen und Auftrag des Dienstes mit jedem Gerät verglichen. Bleibende Abweichungen: keine. Dieser Vergleich war ein Werkzeug dieses Durchgangs und liegt nicht bei.
- **Gruppe:** `tests/party.fuzz.test.ts` würfelt Einladen, Aufbrechen, Zusagen, Gehen, Abreißen und Schlafen und vergleicht danach Dienst und Geräte. Er fand die Funde 9 und 10 und läuft jetzt immer mit.
- **Browser, Bilder beider Geräte verglichen:** Einladen im Vorbeigehen, Aufbruch, Segenswahl gleichzeitig, Fallen und Aufrichten, Abriss und Rückkehr, Warten am Portal, Ergebnis, gleich noch eine Mission, zu viert mit zweimal derselben Klasse.
- **Browserläufe, alle bestanden:** `aufbruch` (neu, läuft in der CI mit), `warten-zuzweit`, `miteinander` (vier Browser, 16 in einer Zuflucht), `kapitelende` (zu dritt mit Boss und Film), `gesamt`, `kapitel-gemeinsam` mit `woods_stag`. `coop` lief vor dem Umbau hier und seither in der CI.
- **Schlechte Leitung** (`netzprobe`, zwei Browser, 200 ms mit 50 ms Schwankung, ein Durchgang): Das Spiel bleibt benutzbar, aber die eigene Figur wird versetzt, im Kampf um 7,8 und 9,2 m in sechs Sekunden, beim Laufen bei einem von zweien um 3,7 m, einmal um 1,4 m auf einen Schlag

![Warten am Portal auf beiden Geräten, Ergebnis, Frage auf dem Ergebnisbildschirm](mehrspieler-2-wege.jpg)

## 4. Die bekannten offenen Punkte
- **„gast woods_stag“ und „spaet woods_stag“:** hier in drei Durchgängen je Fall bestanden, der Fehler trat nicht auf. Die Ursache ist damit nicht geklärt.
- **„Die Belohnung steht im Konto“:** einmal gelaufen und bestanden, Ursache ebenfalls ungeklärt.
- **„Portal auf …“ über „Verschlossen“:** Einen solchen Meldungstext gibt es im Quellstand nicht mehr; nicht nachgestellt, nichts geändert.
- **Restkorrekturen bei schlechter Leitung:** unverändert offen. Neu gesehen: Bei starker Schwankung trifft es auch das reine Laufen, das auf dem Prüfstand ohne Browser bei null liegt. Ob der belegte Rechner oder der Eingabepuffer des Dienstes schuld ist, ist nicht geklärt; an der Vorhersage habe ich darum nichts geändert.

## 5. Offen
- Händler, Truhen und Chat sind zu mehreren nicht eigens im Bild geprüft, nur über den Vergleich der Zustände und vorhandene Prüfungen.
- Öffnet jemand mitten in einer gemeinsamen Mission den Einladungslink einer anderen Gruppe, liegt die neue Mission hinter dem Ergebnis der alten, bis er weitertippt. Seine Figur ist so lange geschützt.
- App im Hintergrund ist nachgestellt (Seite steht still), nicht auf einem iPhone ausprobiert.
