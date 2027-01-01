# Zusammenspiel

Ersetzt Lobby, Raumcode und Bereitmelden. Vertrag: `src/contracts/social.ts`. Wo `docs/SERVER.md` widerspricht, gilt dieses Blatt; SERVER.md wird angeglichen.

## Grundsatz
Man spielt ganz normal. Zusammenspielen ist kein eigener Modus, sondern jemand kommt dazu.

- **Eine Leitung je angemeldetem Spieler.** Sie steht vom Titelbild an, trägt Freunde, Gruppe, Zuflucht, Chat und die gemeinsame Mission (`api/raum`, `ROOM_PROTOCOL` 4). Ohne Konto spielt man allein; jede dieser Funktionen führt dann zur Anmeldung.
- **Allein rechnet der Browser** (Zuflucht und Mission). Erst wenn jemand dazukommt, rechnet der Server die Mission. Räume gibt es nur noch als Mission, die Phasen `lobby` und `hub` entfallen.

## Gruppe
- Bis vier Spieler, eine Gruppe je Spieler. Sie entsteht mit der ersten angenommenen Einladung und endet mit dem vorletzten, der geht.
- Einladen darf jedes Mitglied: aus der Freundesliste, im Vorbeigehen in der Zuflucht oder per Link (`?mit=CODE`, eine Stunde gültig). Eine Einladung gilt 60 s. Blockierte können weder einladen noch anfragen noch schreiben, und sie erfahren den Grund nicht.
- **Gleiche Klasse ist erlaubt.** Der Server vergibt jedem den kleinsten Farbsatz (`Tint`), den in der Gruppe niemand mit derselben Klasse trägt; in der Zuflucht ebenso innerhalb der Instanz, dort wiederholen sie sich ab dem fünften. Der eigene Satz in der Gruppe geht vor.
- Verbindungsverlust: Der Platz bleibt 180 s.

## Aufbruch
Wer in einer Gruppe am Portal aufbricht, nimmt mit, wer zustimmt: Die anderen sehen 45 s lang „Kommst du mit?“, Schweigen heißt nein. Haben alle geantwortet, geht es sofort los. Freigeschaltete Gebiete und Grade zählen beim Aufbrechenden. Auch der Auftrag kommt aus dem Kapitel des Aufbrechenden; verbucht wird er je Spieler nur, wo er ansteht. Frage, Gruppe („Dazukommen“) und Portal („Schon unterwegs“) nennen ihn beim Namen; den Namen kennt nur der Server sicher, er nennt den, der wirklich gespielt wird. Will niemand mit, spielt er allein im Browser weiter wie immer. Wer absagte, kann später dazukommen.
Nach der Mission steht jeder wieder in seiner eigenen Zuflucht, die Gruppe bleibt.

### Wartetafel
Solange gefragt wird, sehen der Aufbrechende und alle, die zugesagt haben, dieselbe Tafel (`embark.muster`, `src/ui/social/board.ts`): Ziel, Restzeit und je Mitglied Bildnis, Name in seiner Farbe und Stand.
- **Stände:** bricht auf · überlegt noch · hat ein Fenster offen, ist im Gespräch, sieht einen Film, noch auf Mission · kommt mit · bleibt hier · getrennt. Gefragt wird überall, auch im Film und in einer eigenen Mission; die endet erst nach Rückfrage.
- **Frist:** 45 s, so lange wie für Gespräche und Segen. Wer gerade ein Gespräch liest, schafft es damit zu antworten, und wer aufbricht, muss sie nicht abwarten.
- **Knöpfe:** Der Aufbrechende kann „Abbrechen“ oder sofort los: „Jetzt aufbrechen“ mit denen, die zugesagt haben, sonst „Allein aufbrechen“. Wer noch überlegt, erfährt es und kann später dazukommen. Eine Zusage lässt sich mit „Doch hierbleiben“ zurücknehmen.
- **Getrennt:** Auf jemanden, dessen Leitung eben abriss, wartet der Aufbruch 10 s; kommt er zurück, wird er noch einmal gefragt. Bleibt der Aufbrechende selbst so lange fort oder verlässt er die Gruppe, fällt der Aufbruch aus, und alle erfahren es.
- **Wer während der Frage in die Gruppe kommt,** wird ebenfalls gefragt.
- **Laden:** Danach zeigt die Tafel, wer noch lädt, auf dem Ladebild und in der Welt, bis alle da sind, höchstens 60 s. Verschlossene Kämpfe warten auf ihn wie auf jeden anderen (`coming` in `src/net/HostLink.ts`).

## Gemeinsam weiter
Zu mehreren beginnt manches erst, wenn alle da sind (`src/sim/world/together.ts`). Allein, auch mit KI-Begleiter, ändert sich nichts.
- **Was wartet:** verschlossene Kämpfe (Siegel, Arena, Lager eines Hauptmanns, letzter Raum einer Jagd auf benannte Gegner, Kettenglied, selbst gewählte Prüfungen), der Boss, Heimkehr und Gang. Die Gegner erscheinen erst mit dem Beginn; vorher gibt es nichts, was angreift oder sich von außen erledigen ließe.
- **Wer da ist:** im Raum oder bis 5 m daneben, am Portal bis 9 m. Tote, Gefallene, Getrennte und wer eben erst dazukommt, zählen nicht mit; wer mit aufgebrochen ist und noch lädt, zählt.
- **Frist:** 25 s, seit der Erste da ist. Danach geht es los, und Nachzügler werden wie immer geholt. Gehen am Portal alle wieder weg, ist die Heimkehr abgesagt.
- **Segen und Pflichtgespräche:** Solange jemand wählt, beginnt nichts davon, es springt kein Hinterhalt auf, und schlafende Wachen wachen nur auf, wenn man sie angreift. Höchstens 45 s. Wer wählt, ist geschützt, solange er dabei nichts anderes tut.
- **Was nie wartet:** Verfolgung eines Hauptmanns und sein Versteck, Geleit, Lotsenfahrt, Dunkle Stunde und der Lauf zum Portal nach dem letzten Siegel. Hinterhalte und Wellen, die ein Auftrag selbst auslöst, ebenso.
- **Anzeige:** `run.wait` und `run.choosing`. Wer da ist, liest „1/2 da · Warte auf Mira · 18 s“, wer fehlt, „Astra wartet auf dich · 18 s“ mit Pfeil und Entfernung. Darunter klein: „Mira wählt noch einen Segen“.

## Gemeinsame Filme
Sehen mehrere aus der Gruppe denselben Film zugleich, gehört er ihnen gemeinsam. Das gilt für jeden Film, auch für den Anfangsfilm. Allein ändert sich nichts. Gezählt wird auf dem Server (`server/social/Reels.ts`), das Gerät führt `src/app/filmCrew.ts`, die Nachricht heißt `film`.
- **Beginn:** Wer geladen hat, wartet höchstens 12 s auf die anderen und liest solange „Warte auf Mira …“. Wer das Ergebnis noch liest, erfährt „Astra wartet mit dem Film auf dich.“
- **Überspringen:** Halten zählt als eigene Zustimmung. Bei allen steht „Überspringen: 1 von 3“; erst wenn alle zugestimmt haben, endet der Film bei allen gleichzeitig. Noch einmal halten nimmt die Zustimmung zurück.
- **Ende:** Am Schluss hält das letzte Bild, bis alle so weit sind, höchstens 8 s.
- **Wer nicht zählt:** wer den Film nicht sieht, die Verbindung verliert, die Gruppe verlässt, die Seite verdeckt oder das Telefon hochkant hält. Kommt er zurück, zählt er wieder. Wer erst mehr als 8 s nach dem Beginn so weit ist, sieht den Film für sich.
- **Niemand hängt:** Alle Fristen gelten auch im Browser. Schweigt der Server, läuft der Film wie allein. Hat ein Spieler schon zugestimmt und ist niemand mehr da, endet der Film für ihn.
- **Mitten in der Mission** (nur eingespielte Skripte): Die Welt ruht, bis alle fertig sind (`src/pack/scripting/rest.ts`).
- **Aufbruch zum Boss:** Wer mitgeht und so weit ist, sieht den Film gemeinsam mit den anderen (`crew` in `start`); das Gebiet lädt dahinter. Der Merker kommt nach der Mission in den Spielstand, weil dieser solange dem Server gehört.

## Dazukommen
Erlaubt ist es, sobald **Ruhe** ist: Um keinen Spieler steht im Umkreis `quietRange` ein lebender Gegner, kein Kampf mit verschlossenen Toren und kein Bosskampf läuft, kein Pflichtdialog ist offen, niemand liegt am Boden. Bis dahin wartet, wer dazu will, in seiner Zuflucht und kann dort weitermachen; alle sehen, worauf gewartet wird. Ist der Boss gefallen oder der Auftrag erfüllt, kommt niemand mehr dazu; das gilt schon im letzten Akt eines Auftrags (`finale` in `src/sim/world/quests/registry.ts`). Das Rückkehrportal erscheint erst einige Sekunden nach dem Sieg. Wer in dieser Zeit geht, die Verbindung verliert oder von einem Neustart getroffen wird, hat trotzdem gewonnen (`isWin` in `src/sim/world/quiet.ts`): Er bekommt den Siegeslohn und alles, was für ihn noch am Boden liegt. Wer gerade dazu wollte, erfährt es und bleibt in seiner Zuflucht.
Wer dazukommt, erscheint neben dem Einladenden, ist geschützt, bis seine Karte steht, und beginnt mit vollem Leben und ohne Segen; Ausgleich: Er wählt für je zwei bereits gewonnene Segen des Einladenden einen (höchstens drei). Der KI-Begleiter geht. Jedes Gehen kostet den Server eine Buchung: Wer dieselbe Mission schon fünfmal betreten hat, wartet vor jedem weiteren Mal 15 s und erfährt das; die anderen warten nicht.
**Schwierigkeit:** `partyScale` gilt ab dem Beitritt. Noch lebende, entfernte Gegner werden umgerechnet (gleicher Anteil am Leben), kommende Wellen wachsen. Geht jemand, bleibt es bei der heutigen Regel.

**Vorab bauen:** Sobald die nächste Karte feststeht, nennt der Server sie mit `aim` samt `spec`: jedem, der auf Ruhe wartet, und beim Sieg vor einem Gang allen in der Mission. Ihr Startwert fällt dort schon mit dem Sieg, nicht erst nach der Abrechnung. Der Browser baut Karte und Requisiten dann im Helfer vor (`App.aimed`). Das ist nur ein Hinweis: Betreten wird eine Welt weiterhin erst mit `start`, und fehlt er, geht alles seinen alten Weg.

### Umzug einer allein begonnenen Mission
1. Der Server schickt dem Spieler `handover` mit einem Ticket. Der Browser zeigt „Mira kommt dazu, sobald keine Gegner mehr in Sicht sind“ und wartet auf Ruhe.
2. Er hält die Welt an, lädt den Spielstand hoch, vermerkt am offenen Lauf `handed: <ticket>` und schickt `POST expedition` (`Handover`, höchstens 256 kB).
3. Der Server erzeugt die Karte aus dem Startwert, trägt den geprüften Fortschritt ein, legt den Lauf für beide an und schickt `start`. Fertige Räume bleiben fertig; schlafende Wachen und unberührte Räume erscheinen wieder wie beim ersten Betreten.
4. Der Browser wechselt die Sitzung, **ohne die Umgebung neu zu bauen**: gleiche Karte, gleiche Kamera, kein Ladebild. Den lokalen Lauf rechnet er nicht mehr ab, er gehört jetzt dem Server.
5. Scheitert irgendetwas vor `start`, läuft die Welt im Browser weiter, als wäre nichts gewesen.

**Scheitert der Versuch, bevor der Server das Ticket einlöst** (Speichern, Hochladen, Drosselung, keine Antwort), gilt dasselbe Ticket weiter und der Browser versucht es nach 10 s erneut, danach in wachsenden Abständen bis 60 s. Ein neues Ticket schickt der Server nur, wenn er das alte verbraucht oder zurückgenommen hat.

**Nie doppelt, nie verloren:** Findet der Browser nach einem Absturz einen Lauf mit `handed`, fragt er den Server (`GET expedition`, gesucht wird nach `OpenRun.id`, denn Tickets überleben keinen Neustart). Kennt der die Mission, gilt dessen Abrechnung; sonst rechnet der Browser ab. Antwortet niemand, bleibt der Lauf liegen (`openRunRule` in `src/meta/run.ts`).
**Aufträge:** Der Browser nennt Kennung und erledigte Ziele, den Auftrag selbst nimmt der Server aus dem Spielstand. Ziele zählen nur in besuchten Räumen, den letzten Akt spielt jeder Auftrag immer selbst zu Ende. Was eine Auftragsart darüber hinaus behält, legen ihr `note` und `resume` fest: Beim Geleit schließt der Schützling mit Leben und Reserve zum Helden auf, beim Bergen liegen angehobene Lasten dort, wo sie waren (`moved`, nur auf freiem, besuchtem Boden), in der Dunklen Stunde bleibt die Gefahr. Brennt das Feuer schon, beginnt sein Kampf von vorn.
**Gemeinsam:** Schützling und Feuer werden mit jedem, der dazukommt oder geht, neu bemessen, ihr Lebensanteil bleibt. Wer beim Gehen, Stürzen oder Verbindungsverlust eine Last trägt, legt sie ab. In der Dunklen Stunde ist nach dem ersten Riss der Sieg sicher; ab da kommt niemand mehr dazu, auch wenn die Gruppe bleibt.
**Was nicht mitkommt:** Abklingzeiten, Zustände auf der Figur, Beschworene, Lebenskugeln am Boden, offene Gespräche ohne Pflicht; übrige Funde am Boden landen in der Beute. Ein entfernter, halb geräumter Raum beginnt wieder mit der ersten Welle, die Jagd auf ein Irrlicht von vorn. Verirrte Gegner, auf die niemand mehr warten muss, gelten als besiegt.
**Prüfung:** Der Server vertraut der Übergabe nur in den Grenzen, die für Spielstände gelten (SERVER.md 2.6 und 2.7): bekannte Kennungen, erlaubte Ränge, Gegenstände durch dieselbe Reparatur, Mengen gedeckelt nach Zeit und Räumen. Alles andere erzeugt er selbst.

**Neue Regel, neue Etappe:** Wer Zustand in die Welt bringt, meldet ihn an. Der Weg ist für alle derselbe:
1. Neben der Regel einen `Carry` schreiben (Vorlage: `coldCarry` in `src/sim/world/cold.ts`) und in `CARRIES` (`src/sim/world/carry.ts`) eintragen. `give` packt im Browser ein, `take` prüft auf dem Server und trägt ein. `run`, `mem` und `hero` nennen die Merker, `things` die Dinge mit eigenen Zuständen.
2. Ereignisse nennen ihre Merker in `keep` neben ihrer Definition; `secret` heißt: verbraucht zählt es als Geheimnis.
3. Was drüben neu beginnen darf, kommt mit Grund in `tests/carry.tables.ts`.
4. Orte, die erst im Lauf ausgelost werden, hängen am Startwert der Karte und nicht am laufenden Zufall. Sonst liegen sie nach dem Umzug woanders.

`tests/stages.carry.test.ts` zieht je Gebiet einen halb gespielten Lauf um und vergleicht Karte, Tore, Dinge, Gegnerstärke, Aufgabe und Fortschritt. Er scheitert auch an jedem Merker und jeder Art von Ding, die weder ein `Carry` noch die Tabelle kennt. Neue Gebiete kommen von selbst dazu.

Wer eine Einladung annimmt, während er selbst in einer Mission steht, wird vorher gefragt; seine Mission endet wie beim Abbrechen, Funde bleiben.

## Gemeinsame Zuflucht
- **Instanzen** zu 16 Spielern. Es gibt immer mindestens eine. Neue Spieler kommen in die vollste, die noch Platz hat; Gruppe und Freunde haben Vorrang bei der Wahl. Sind alle voll, entsteht eine weitere; wird eine zusätzliche leer, verschwindet sie. Wer der Gruppe beitritt, wechselt still in deren Instanz, wenn dort Platz ist.
- **Jeder sieht seine eigene Zuflucht.** Geteilt wird nur, wer wo steht und wie er aussieht. Andere sind Bilder ohne Körper: kein Anstoßen, kein Einfluss auf die Simulation. Steht jemand dort, wo bei dir ein Gebäude steht, zeigt dein Browser ihn am nächsten freien Punkt und führt ihn weich hin.
- Ausbau, Eingezogenes und Tageslicht (`life`, `dawn`, src/meta/home.ts) kommen aus dem eigenen Spielstand; der Server kennt sie nicht. Körper und freie Flächen sind auf jeder Stufe gleich, darum steht niemand in etwas, das nur einer sieht (tests/hub.together.test.ts). Kommt die Abrechnung erst am Feuer an, baut sich die Zuflucht dort neu auf.
- Alle kommen am selben Fleck an. Steht dort schon jemand, tritt der Nächste daneben (`arrival` in src/app/visitors.ts).
- Zehn Ortsmeldungen je Sekunde und Spieler, nur bei Bewegung; der Server bündelt je Instanz. Der Browser gleicht dazwischen aus. Figuren anderer nutzen die sparsamen Detailstufen, höchstens 15 sind im Bild.
- Namen über den Köpfen, Freunde und Gruppe farblich hervorgehoben. In Reichweite erscheint eine Taste mit Auswahl: Einladen, Freund hinzufügen, Winken, Schreiben, Stumm, Blockieren, Melden.
- Einstellung „Andere Spieler in der Zuflucht zeigen“.

## Chat
- **Schnellnachrichten** (`QUICK_IDS`): Auswahlrad am PC (Taste halten), Leiste am Handy; Sprechblase über der Figur und Zeile im Verlauf. Jeder liest sie in seiner Sprache, weil nur die Kennung übertragen wird.
- **Text** in drei Kanälen: Umgebung (Instanz oder Mission), Gruppe, Freunde. Freundesnachrichten kommen auch an, wenn der andere gerade nicht da ist (100 je Paar, 30 Tage). Umgebung und Gruppe werden nicht gespeichert.
- **Schutz:** 200 Zeichen, fünf Nachrichten sofort, dann eine je 2 s; Wiederholungen und Linkfluten werden verworfen; Wortfilter für Beschimpfungen ersetzt durch Sternchen; Steuerzeichen und Umkehrzeichen fallen weg. Eingesetzt wird immer als Text. Stumm gilt auf dem Gerät, Blockieren am Konto und in beide Richtungen. Eine Meldung legt die letzten zehn Zeilen des Gemeldeten mit ab (30 Tage), sichtbar nur für den Betreiber über das Steuerwerkzeug, das auch ein Konto für eine Zeit stummschalten kann.

## Daten
Schema 2, nur ergänzend: `friendships`, `blocks`, `messages`, `reports`, `mutes`. Löschen eines Kontos nimmt alles davon mit. Bestehende Konten und Stände bleiben unberührt.

## Zuständigkeiten beim Umbau
| Paket | Bereich |
|---|---|
| Z1 | `server/social/**`, `server/worker/{migrations,social,jobs}.ts`, `server/admin.ts`, Leitung (`server/rooms/Rooms.ts` wird zu Leitung und Verteilung) |
| Z2 | `src/sim/world/handover.ts`, `src/sim/party.ts`, `server/rooms/{Room,RoomWorld,backend}.ts`, `server/api/expedition.ts`, `src/net/{HostLink,ClientSession,replicate,protocol}.ts` |
| Z3 | `src/net/RoomClient.ts` → Leitung des Browsers, `src/app/{App,social}.ts`, `src/contracts/{app,sim}.ts`, Besucher in `src/render/stage.ts` |
| Z4 | `src/ui/**` |
| Z5 | Farbsätze der Klassen in `src/render/figures/**`, Bildnisse, Ringe |

Grenze zwischen Z1 und Z2: `server/social/ports.ts`.
