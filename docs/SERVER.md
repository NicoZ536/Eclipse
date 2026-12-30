# Spielserver

Ein einziger Node-Dienst liefert die Spielseite, die Konto-Schnittstelle und den Mehrspieler unter einem Ursprung und einem Port aus. Spielen mehrere zusammen, rechnet er die Mission aus `src/sim` verbindlich; alle Spieler sind Gäste. Allein rechnet weiter der Browser, auch die Zuflucht. Ablauf des Zusammenspiels: `docs/ZUSAMMENSPIEL.md`.

Dieses Dokument legt Aufbau, Verträge, Spielregeln für 1 bis 4 Spieler und Betrieb fest. Typen: `src/contracts/net.ts` (Leitung), `src/contracts/app.ts` (`AccountApi`), `src/contracts/social.ts` (`SocialApi`), `src/sim/party.ts` (Skalierung). Wo Text und Typ sich widersprechen, gilt der Typ.

**Stand:** Alles hier Beschriebene ist gebaut und zusammengeführt, bis auf die in Abschnitt 5 als offen genannten Teile der Oberfläche. Noch nicht geschehen: Einrichten auf dem Zielrechner und Prüfung auf echten Geräten (6.3).

Inhalt: 1 Dienst, Leitung und Missionen · 2 Konten und Spielstände · 3 Ein bis vier Spieler · 4 Betrieb · 5 Oberfläche · 6 Umbau

---

## 1. Dienst, Leitung und Missionen

### 1.1 Aufbau

| Teil | Läuft in | Aufgabe |
|---|---|---|
| Netz und Missionen | Hauptfaden | HTTP, WebSocket, Freunde, Gruppen, Zuflucht, Chat, Simulation aller Missionen, Senden |
| Helfer | ein `worker_thread` | SQLite (auch Freunde und Nachrichten), Prüfen und Verbuchen von Spielständen, Kartenerzeugung, Sicherung |
| Werkmeister | ein `worker_thread` | startet und beendet nur die beiden folgenden, sonst nichts |
| Prüfer | Faden auf Zeit | prüft eine eingereichte Fassung des Inhalts, höchstens 150 s |
| Hallen | höchstens zwei Fäden | Missionen mit veröffentlichtem Inhalt, eine Halle je Fassung. Ohne Fassung gibt es keine |
| scrypt | Threadpool von Node | Passwörter, höchstens **eine** Berechnung gleichzeitig, Warteschlange 20 |

Die Trennung folgt den Messwerten: Ein Simulationsschritt kostet Zehntel einer Millisekunde, eine Karte 75 bis 350 ms und ein synchroner Datenbankzugriff im ungünstigen Fall eine Plattenumdrehung. Beides darf den Takt nicht anhalten. Umgekehrt lohnt ein eigener Prozess je Raum nicht; er kostete je 60 MB Grundlast und brächte bei dieser Last nichts.

Der Hauptfaden spricht mit dem Helfer nur in Aufträgen mit Antwort (`{id, job, …}` → `{id, ok, …}`). Die Fachlogik liegt in gewöhnlichen Klassen ohne Bezug zum Faden, damit Tests sie direkt aufrufen können.

```
server/
  main.ts            Start, Port, geordnetes Ende
  config.ts          Einstellungen lesen und prüfen
  service.ts         setzt alles zusammen; auch Tests und Selbstprüfung starten ihn
  http.ts            Verteiler, Kopfzeilen, Ursprungsprüfung, Drosselung, Prüfung vor dem WebSocket
  route.ts static.ts Unterpfad und Umleitungen, Spielseite mit Zwischenspeicherregeln
  api/               account.ts, save.ts
  auth/              names.ts, password.ts (scrypt, Codes), throttle.ts
  ports.ts           Grenze zu Leitung und Missionen: RoomDeps, RoomPort
  socket.ts          WebSocket-Verbindungen und Lebenszeichen
  rooms/             index.ts (Anschluss an den Dienst, setzt den Missionsteil ein), Rooms.ts (Leitung je Spieler: Grenzen, Stille, Takt, Verteilung), Expeditions.ts (alle Missionen: Aufbruch, Übernahme), Expedition.ts (eine Mission: Plätze, Beitritt, Trennung, Abrechnung), RoomWorld.ts, clock.ts, hero.ts; backend.ts nennt, was Missionen brauchen, service.ts erfüllt es über den Helfer
  social/            Society.ts (wer ist da, wer kennt wen), Parties.ts (Gruppe, Links, Aufbruch, Tickets), Hubs.ts (Zuflucht-Instanzen), Chat.ts, words.ts (Säubern, Wortfilter), Person.ts, limits.ts; ports.ts ist die Grenze zur Mission
  worker/            main.ts (Faden), helper.ts, jobs.ts, db.ts, migrations.ts, accounts.ts, saves.ts, booking.ts, social.ts, backup.ts
  admin.ts           örtlicher Steuersockel · steuerung.ts: Werkzeug dahinter · selbsttest.ts: Probe vor dem Umschalten
  deploy/            Skripte, Unit, Webserver-Vorlagen, Paketbau (Abschnitt 4)
```

Gebaut wird mit `vite build --ssr`. `ws` wird eingebündelt, der ausgelieferte Dienst braucht kein `node_modules`. Als Datenbank dient `node:sqlite` (kein natives Zusatzpaket; Stufe „Release Candidate“ in Node 24 und 26, Sicherung über `backup()` vorhanden). Alle Zugriffe laufen über `worker/db.ts`; ein Wechsel beträfe nur diese Datei.

### 1.2 Messung und Raumobergrenze

Gemessen mit Bots auf der echten Simulation samt Netzseite (damals `Replicator` + `encodeSnapshot` + `JSON.stringify` je Spieler; heute kodiert `RoomWorld` das Gemeinsame einmal), Node 22.24, Xeon 2,1 GHz unter hoher Fremdlast. Angegeben ist Prozessorzeit, nicht Wanduhr.

| Lage | Schritt (60/s) | Netzseite (20/s) | Kern je Raum | Daten je Spieler |
|---|---|---|---|---|
| Zuflucht, 4 Helden | 0,05 ms | nicht gemessen | 0,3 % ohne Netz | nicht gemessen |
| Expedition, 1 Held + Begleiter | 0,07–0,13 ms | 0,23–0,29 ms | 0,9–1,4 % | 9 kB/s |
| Expedition, 2 Helden | 0,05–0,11 ms | 0,37–0,56 ms | 1,1–1,8 % | 11–12 kB/s |
| Expedition, 4 Helden | 0,09–0,10 ms | 0,95–1,11 ms | 2,4–2,8 % | 13–14 kB/s |
| Boss, 2 Helden | 0,04–0,09 ms | 0,15–0,27 ms | 0,6–0,9 % | 7–12 kB/s |
| Boss, 4 Helden | 0,08–0,09 ms | 0,36–0,60 ms | 1,3–1,7 % | 18–22 kB/s |
| Dauerkampf, 2 Helden, 12 Gegner | 0,14 ms | 0,30 ms | 1,5 % | 21 kB/s |
| Dauerkampf, 4 Helden, 18 Gegner | 0,29 ms | 1,05 ms | 3,8 % | 36 kB/s |
| Dauerkampf, 4 Helden, 24 Gegner | 0,27 ms | 1,02 ms | 3,6 % | 44 kB/s |

- Die Simulation ist billig, **das Senden bestimmt die Kosten**: Es wächst mit Empfängern mal Figuren, weil jeder Empfänger seinen eigenen Vergleich rechnet. Falls nötig, halbiert ein gemeinsamer Zwischenspeicher der unveränderten Figuren je Takt diesen Anteil. Zum Start braucht es das nicht.
- 99 % der Schritte blieben unter 6 ms bei 16,7 ms Budget; einzelne Ausreißer bis 28 ms stammen aus Speicherbereinigung und Fremdlast und werden aufgeholt.
- Speicher: 1,4 MB je Welt, 60 MB Grundlast. Das fertige Paket mit mitgeliefertem Node und den Startregeln belegt leer 122 MB, mit vier Räumen und 16 Verbindungen in der Expedition 162 MB. Speicher begrenzt die Raumzahl nicht.
- **Alles zugleich** (eigener Prozess mit Heapgrenze und Helferfaden wie im Betrieb, Gegner von der Prüfung gesetzt, echte Leitungen ohne TLS, 3 Minuten): 40 Wanderer in den Zufluchten und zwei volle Missionen mit je 22 Gegnern belegen höchstens 161 MiB von 576. Ein Schritt beider Missionen dauert im Mittel 1,3 ms, 99 % bleiben unter 16 ms, einzelne erreichen 44 ms (Rechner nebenbei stark belastet); 60 Schritte je Sekunde gehalten, nichts verfallen.
- Karte erzeugen: Zuflucht 11–80 ms, Expedition 75–350 ms. Eine fertige Karte übersteht `structuredClone` (1 ms), `new World(spec, map)` kostet damit 0,1 ms. Auch das Wegenetz (50–70 ms) rechnet der Helfer und schickt es mit; sonst hielte der erste Schritt einer Expedition alle anderen Räume an.
- **Zuflucht:** 64 Spieler in vier vollen Instanzen, jeder mit 10 Ortsmeldungen je Sekunde: unter 1 % eines Kerns, 3,1 kB/s je Spieler, längster Takt unter 10 ms (`tests/social.load.test.ts`, ohne Socket-Arbeit). Eine ruhende Leitung belegt rund 10 kB, darum dürfen 500 zugleich stehen.
- Nicht enthalten: Betriebssystem und Socket-Arbeit, Eingaben (30 Pakete je Sekunde und Spieler), Verschlüsselung im Webserver davor.

**Ableitung.** Schwerster gemessener Raum 3,8 % eines Kerns, Aufschlag ein Drittel für das nicht Gemessene ergibt 5 %. Ein halb so schneller Rechner macht daraus 10 %. Bei höchstens 80 % eines Kerns für Räume sind das **8 Räume, also 32 Spieler**, rund 1,4 MB/s im schlimmsten und 0,45 MB/s im üblichen Fall.

| Kerne des Servers | `ECLIPSE_CPU_QUOTA` | `ECLIPSE_MAX_ROOMS` höchstens |
|---|---|---|
| 1 | 60 % | 4 |
| 2 | 100 % | 6 |
| ab 4 | 150 % | 8 |

Eingestellt sind ab Werk **100 % und 4 Räume**, unabhängig vom Rechner: Er trägt anderen, wichtigeren Betrieb. Die Tabelle nennt, wie weit sich das erhöhen lässt, wenn die Messung am Ziel es erlaubt. `ECLIPSE_MAX_ROOMS` ist die feste Grenze, die Lastmessung (1.8) greift früher, wenn der Rechner anderweitig beschäftigt ist.

### 1.3 Mehrere Welten in einem Prozess

| Fund | Bewertung | Maßnahme |
|---|---|---|
| Registries (`src/sim/registry.ts`), Boss- und Ereignistabellen | nach dem Laden nur gelesen, doppelte Anmeldung wirft | unverändert teilen; `src/sim/content.ts` in Hauptfaden und Helfer je einmal **vor** der ersten Welt laden |
| `combat/effects.ts` `depth` | Rekursionsschutz, synchron, `try/finally` | keine |
| `combat/synergies.ts` `cache` | fester Nachschlageindex | keine |
| `ai/nav.ts`, `ai/danger.ts`, `movement.ts` | `WeakMap` je Welt oder Karte | keine |
| `world/api.ts` `serial` | Dialognummern laufen über alle Welten; kein Fehler, aber eine Welt verläuft nicht mehr allein aus ihrem Seed | nach `w.mem.serial` verlegen |
| `meta/common.ts` `rng` | ein Zufallsstrom für Erstsieg-Beute, mit `Math.random` gestartet | im Helfer mit `crypto` starten; nur der Server würfelt für Mehrspielerläufe |
| `LocalSession.beforeTick/onTick`, von `HostLink` belegt | nur **eine** Verbindung je Welt möglich | `RoomWorld` ruft eine Liste von Verbindungen auf; `HostLink` erhält statt `LocalSession` eine schmale Schnittstelle `{ world }` |
| `HostLink` legt Figur 1 beim Host an | der Server hat keine eigene Figur | alle Spieler über `HostLink`, Welt startet ohne lokalen Helden |
| Kartenerzeugung blockiert | bis 350 ms Stillstand aller Räume | im Helfer erzeugen, als Daten übergeben |
| Ausnahme in einer Welt | risse alle Räume mit | jeder Raumschritt in `try/catch`; ein fehlerhafter Raum endet wie bei einer Trennung (Funde bleiben), Meldung ins Protokoll |

`src/sim` und `src/data` enthalten weder DOM noch `Date` noch `Math.random`.

### 1.4 Leitung, Gruppe, Zuflucht

**Leitung.** Jeder Angemeldete hält eine WebSocket-Verbindung, vom Titelbild an. Sie trägt alles: Freunde, Gruppe, Zuflucht, Chat, Mission.

**Gruppe.** Bis vier Spieler, eine je Konto. Der Platz (0–3) gehört dem Konto, nicht der Verbindung.
- **Einladen** darf jedes Mitglied: Freunde überall, Fremde nur in derselben Zuflucht oder Mission. Die Einladung gilt 60 s, die Gruppe entsteht mit der ersten Zusage. Wer beim Annehmen in einer anderen Gruppe ist, verlässt sie.
- **Link:** `<Spielseite>?mit=CODE`, sechs Zeichen aus `ABCDEFGHJKMNPQRSTUVWXYZ23456789`, kryptografisch gewürfelt, eine Stunde gültig. Ist der Absender gerade fort (er sitzt im Messenger), kommt die Gruppe bei seiner Rückkehr von selbst zustande.
- **Farbsatz:** der kleinste, den in der Gruppe niemand mit derselben Klasse trägt. Während einer Mission bleibt er.
- **Leitung der Gruppe:** wer sie begann, danach der Dienstälteste, der da ist. Sie darf entfernen, außer während der gemeinsamen Mission. Entfernte kommen über Links und fremde Einladungen nicht zurück, nur wenn die Gruppenleitung sie selbst einlädt.
- **Aufbruch:** `embark` fragt alle Anwesenden 45 s lang; `embark.now` beendet das Warten, `embark.cancel` sagt ab. Den Stand trägt `embark.muster` (Wartetafel, docs/ZUSAMMENSPIEL.md). Die Frage nennt mit `quest` den Auftrag, den die Mission haben wird (sonst das erste Angebot des Aufbrechenden); ebenso `run.quest` im Gruppenstand. Kommt niemand mit, ist der Server ausgelastet oder erneuert er sich, antwortet er `embark.gone` mit `alone`: Der Spieler spielt allein im Browser.
- **Dazukommen:** `join` reiht in die Mission ein. Spielt jemand noch allein, bekommt er ein Ticket (`handover`); es gehört seinem Konto und gilt einmal. Scheitert die Übergabe oder dauert sie über 60 s, kommt nach kurzer Pause ein neues.
- **Missionen je Anschluss:** höchstens zwei (`ECLIPSE_ROOMS_PER_ADDRESS`), und nie so viele, dass keine für andere bliebe.

**Zuflucht.** Instanzen zu 16 Spielern. Gewählt wird nach Gruppe, dann Freunden, dann der vollsten mit Platz; die erste besteht immer, weitere verschwinden, sobald sie leer sind. Verworfen werden Orte außerhalb der Karte und solche, die schneller wären als 8 m und 14 m/s. Bewegungen gehen je Instanz gebündelt hinaus, höchstens alle 100 ms und nur, wenn sich jemand bewegt; wartet beim Empfänger mehr als 64 KB, entfällt sein Anteil.

**Blockieren** gilt am Konto und in beide Richtungen und ist für den Blockierten nicht zu erkennen: Anfragen und Einladungen nimmt der Dienst an wie immer, stellt sie aber nicht zu; Wartezeiten zählen unabhängig vom Ausgang; Meldungen lauten gleich. Freundschaft und Verlauf enden wie bei einer Trennung. In einer gemeinsamen Gruppe bleiben beide, denn eine Ablehnung verriete die Blockierung; dort und in der Mission erreicht den anderen weder Text noch Schnellnachricht, Einladung oder Anfrage.

**Was niemand erfährt:** wer online ist (nur Freunde und wer in derselben Instanz steht), wer ihn blockiert, ob es eine Kennung gibt. Dass ein Kontoname vergeben ist, verrät die Anfrage per Name ebenso wie die Registrierung; nach acht unbekannten Namen geht nur noch einer je fünf Minuten.

**Chat.** 200 Zeichen; Umkehr-, Steuer- und unsichtbare Zeichen fallen weg; Beschimpfungen werden zu Sternchen (`social/words.ts`). Fünf Nachrichten sofort, dann eine je 2 s; Wiederholungen und mehr als zwei Links je Minute werden verworfen. Eine Meldung enthält nur Zeilen, die der Meldende selbst lesen konnte. Sie liegen dafür 30 Minuten im Speicher, auch die letzten zehn aus einem Verlauf, den Blockieren oder Trennen gerade beendete; zu sehen bekommt den kein Spieler mehr.

**Mission.** `Expeditions` legt die Welt an, `Mission` führt sie. Klassen dürfen mehrfach vorkommen; niemand leitet.
- **Tür:** `open` = wer kommt, steht sofort darin · `quiet` = wartet auf Ruhe · `full` · `closed` = der Boss ist gefallen. Ruhe bestimmt `unrest` (`src/sim/world/quiet.ts`), im Browser und hier gleich; steht gerade niemand Verbundenes in der Welt, wartet der Beitritt.
- **Einlass:** Der Laufeintrag entsteht, sobald Ruhe ist, erst danach die Figur. Alle Wartenden kommen im selben Augenblick, sonst hielte die Segenswahl des Ersten den Zweiten auf. Wer wartet, spielt in der Zuflucht weiter und kommt mit dem Stand, den er beim Einlass hat.
- **Laufeinträge:** Wer dazukommt, bekommt einen eigenen Eintrag (`<Mission>.<Nummer>`). Geheimnisse und Räume zählen ihm erst ab dann; Gehen und Wiederkommen bringt also nichts doppelt.
- **Übernahme:** `POST expedition` bringt den Alleinlauf (`Handover`, höchstens 256 KB, auch gepackt, zehnmal je Minute). Reihenfolge: Ticket, Stand des Besitzers, Karte aus dem Startwert, geprüfter Fortschritt (`takeHandover`), zuletzt die Buchung (2.5). Bis dahin hinterlässt ein Abbruch nichts, und das Spiel im Browser läuft weiter.

### 1.5 Nachrichten

WebSocket unter `api/raum`. Text = geordnet, Binär = Eingaben (hinauf) und Schnappschüsse (hinunter). Formate der Weltdaten bleiben, wie sie zwischen Host und Gast waren (`src/net/protocol.ts`).

| Browser → Server | Wann | Prüfung |
|---|---|---|
| `hello {v, build}` | erste Nachricht, binnen 5 s | andere Fassung → `refuse outdated`, Seite lädt neu |
| `presence {where, characterId, companion, …}` | Ort gewechselt: Titelbild, Zuflucht, allein in einer Mission | Charakter muss im gespeicherten Stand liegen. Ein genannter Auftrag (`quest`) gilt nur, wenn er dort ansteht. `rev` nennt den dazu hochgeladenen Stand; ist er neuer als der bekannte, wird er gelesen (sonst gälte nach einer allein gespielten Mission noch der alte Fortschritt). Zehnmal sofort, dann alle 2 s. Während einer gemeinsamen Mission gilt sie erst danach |
| `move {x, z, f}` | Zuflucht, nur bei Bewegung | eigener Eimer: 12 je Sekunde, 30 auf einmal; Überzähliges entfällt |
| `friend`, `invite`, `invite.answer`, `invite.link`, `invite.use`, `party.leave`, `party.remove` | Freunde und Gruppe | 1.4; je Art gedrosselt |
| `embark {region, difficulty, quest?}`, `embark.answer`, `embark.cancel`, `embark.now`, `embark.busy {what}`, `join {v}` | Aufbruch und Dazukommen | Gebiet, Grad und Auftrag nach dem Stand des Aufbrechenden |
| `chat`, `quick`, `chat.read`, `chat.history`, `report` | Chat | 1.4 |
| `hero {characterId, companion, rev}` | nach jedem Hochladen, das den Charakter ändert | Server rechnet `buildSetup` aus Fassung `rev`; Charakterwechsel nur außerhalb des Laufs, auch nicht mehr während des Aufbruchs. Fünfmal sofort, dann alle 2 s; es zählt die neueste Nachricht |
| `wear {uid, slot?, rev}` | Fund der laufenden Reise anlegen | nur eigene Funde dieses Laufs, noch nicht vergeben; Klasse und Platz passen; `rev` ist der neueste Stand. Achtmal sofort, dann einmal je Sekunde |
| `abandon` | Mission abbrechen | allein endet sie als Niederlage; in der Gruppe geht nur der Absender, die anderen spielen weiter |
| `entered {session}` | Karte ist gebaut | bis dahin ist die Figur geschützt |
| `cmd` (`dialog`, `ping`) | Welt | `setup` und `abandon` werden auf diesem Weg nie angenommen |
| `ping {at}`, `leave` | jede Sekunde; beim Gehen | |
| Binär: letzte 8 Eingaben | 30-mal je Sekunde | `sanitizeInput`, höchstens 45 wartende |

| Server → Browser | Inhalt |
|---|---|
| `welcome` | Bau, Kontokennung, Uhr des Servers für alle Fristen, ob eine Erneuerung ansteht |
| `social`, `party` | Freundesliste (gebündelt, höchstens einmal je Sekunde) und Gruppe bei jeder Änderung |
| `invited`, `invite.gone`, `invite.link`, `embark`, `embark.gone`, `embark.muster`, `handover`, `handover.cancel` | Einladungen, Fragen, Tickets (1.4) |
| `hub`, `hub.in`, `hub.out`, `hub.move` | alle in der Instanz; einer kommt, ändert sich, geht; Bewegungen gebündelt |
| `chat`, `chat.history`, `sorry` | Zeile, Verlauf, abgelehnter Wunsch mit Code und Text |
| `refuse`, `left`, `notice`, `draining` | Ablehnung mit Code und Text; Ende des Platzes; Hinweis; Erneuerung angekündigt |
| `start`, `tick`, `end`, `pong` | wie bisher |
| `worn {uid, ok, rev, stale, message}` | Antwort auf `wear`: neue Fassung des Spielstands oder Ablehnung; `stale` = erst abgleichen |
| `booked {receipt}` | Lauf ist verbucht: Abrechnung und neue Fassung des Spielstands |
| Binär | Schnappschuss, 20-mal je Sekunde |

Grenzen: Text 8 KB, Eingabepaket 1 KB, 30 Textnachrichten je Sekunde (`LIMITS`). Wer sie überschreitet, wird getrennt und darf zurückkehren. Unbekannte Nachrichten werden verworfen. Eingabepakete über der Grenze entfallen; mehr als 300 davon auf einmal gelten als Flut, dann ist das Konto 30 s gesperrt. Je Konto stehen höchstens zwei Verbindungen offen, die sich noch nicht gemeldet haben, je Anschluss 40, insgesamt 500. Löst eine Nachricht einen Fehler aus, endet nur ihre Verbindung; scheitert eine Mission, endet nur diese, und es zählt der letzte Zwischenstand. `permessage-deflate` bleibt aus (Speicher und Rechenzeit je Verbindung).

**Anmeldung der Verbindung:** Sitzungscookie und `Origin` werden beim Aufbau geprüft, vor `101`. Je Konto gibt es eine Leitung; eine zweite übernimmt alles, die erste erhält `left replaced`. Abmelden, Passwortwechsel und Löschen trennen offene Verbindungen des betroffenen Geräts.

### 1.6 Takt

- Ein Zeitgeber für alle Missionen, 60 Hz, gemessen an `performance.now()`. Je Weckruf rechnet eine Mission höchstens drei Schritte nach. Rückstand über 100 ms verfällt: Das Spiel läuft dann für alle darin gleich langsamer, statt zu springen.
- Schnappschüsse und Zustandsänderungen alle drei Schritte (`SNAP_EVERY`), je Mission um einen Schritt versetzt, damit sich das Senden verteilt.
- `TCP_NODELAY` ist gesetzt.

### 1.7 Vorhersage und Ausgleich

Unverändert aus `ClientSession`, nun für jeden Mitspieler: Die eigene Figur wird vorhergesagt und gegen die bestätigte Eingabenummer abgeglichen, alles Fremde läuft interpoliert um 80 bis 250 ms verzögert (die Verzögerung folgt der gemessenen Schwankung). Anpassungen:

- **Gegner in der Vorhersage:** `World.stepPredicted` bekommt Abbilder der Gegner bis 9 m aus dem neuesten Schnappschuss. Nur so dreht und endet der Vorstoß wie auf dem Server. Getroffen wird allein dort, `damage` ist in dieser Welt stumm.
- **Ein Schritt je Eingabe:** Auf dem Server macht eine Figur genau einen Schritt je Eingabe ihres Spielers, wie in der Vorhersage. Fehlt eine, wartet sie (`World.held`, höchstens 0,75 s, danach läuft sie aus) und holt den Schritt nach, sobald sie eintrifft (`World.catchUp`, höchstens zwei je Schritt der Welt und nie mehr, als versäumt wurden: Schneller wird dadurch niemand). Eingabepuffer, Schlagketten und Rollen zählen dabei mit der Uhr der Figur (`ownTime`), nicht mit der Weltzeit.
- **Kein Vorteil durch Zurückhalten:** Rolle und Parade schützen eine wartende Figur nur 20 Schritte lang, danach ist sie trotz angehaltener Rolle verwundbar (`World.bare`); das Guthaben wächst um einen Schritt je 20 nach. Was der Spieler sah, darf er nie wieder auf ein älteres Bild zurückstellen. Fähigkeiten, die ihr Ziel sofort treffen (`chain_lightning`, `soul_bind`, `markprey`), prüfen die Reichweite am gesehenen Ort, der höchstens 1,5 s alt ist (`SIGHT`). Was über eine Rolle hinweggeht, fragt `rolls(w, a)` aus `sim/combat/guard`, nicht `action.id`.
- **Der Dienst kommt nicht nach:** Über 100 ms Rückstand verfallen (`clock.ts`). Jede Figur darf diese Schritte nachholen (`HostLink.credit`), denn ihr Gerät hat sie schon gezeigt.
- **Abgleich der eigenen Figur:** Ort, Energie, Ausdauer und Abklingzeiten vergleicht der Browser mit dem, was nach derselben Eingabe vorhergesagt war, nie nach geschätzter Uhr. Seinen Ort bekommt er dafür ungerundet (`stampAck`). Weicht der Ort ab, geht er den Weg seither an denselben Wänden noch einmal (`ClientSession.replay`). Fehlte ihm die Ausdauer für Rolle oder Sprint, steht das an der Eingabe (`TIRED`, `WINDED`), und der Server hält sich daran: Er weiß von frisch gewonnener Ausdauer eine Leitungslänge früher.
- **Gerundet wird auf beiden Seiten:** Das Gerät rechnet mit der Eingabe, wie sie nach der Leitung aussieht (`asSent`). Ein halber Zentimeter Unterschied führte sonst an einer Ecke manchmal auf die andere Seite.
- **Gezielt wird auf das Gesehene:** Jedes Eingabepaket nennt den Schnappschuss, nach dem es entstand (`seen`). Vorstoß und Fähigkeiten, die die Figur zu einem Gegner bewegen, nehmen auf dem Server dessen Ort aus genau diesem Schnappschuss (`World.seenBy`, höchstens 1,5 s alt). Getroffen wird, wer wirklich dort steht. Ohne diese beiden Regeln versetzte der Server den Helden bei 200 ± 50 ms im Kampf um 8 bis 19 m in sechs Sekunden, jetzt meist gar nicht (`tests/net.leitung.test.ts`).
- **Energie und Ausdauer** werden wie der Ort gegen den Wert verglichen, der zur bestätigten Eingabe vorhergesagt war.
- **Eigene Treffer** gibt der Browser beim Eintreffen weiter, alles andere im Takt des verspäteten Bilds.
- **Warnflächen** laufen um `GameSession.ahead` voraus (höchstens 0,35 s, `Actor.soon`): Sie enden, wenn die jetzige Eingabe auf dem Server zählt. Das Bild der Figur bleibt verspätet.
- **Kurz über die Leitung:** Ereignisse mit Tausendsteln, bei Treffern fehlt jedes Nein (`eventJson`, `fullEvent`). Eingabepakete wiederholen zwei Eingaben statt acht.
- `command({cmd:'setup'})` ändert nur noch die Vorhersage; an den Server geht `hero`.
- WebSocket läuft über TCP. Ein verlorenes Paket hält alles Folgende auf. Darum verwirft der Server Schnappschüsse, solange beim Empfänger mehr als 64 KB warten: Nach einem Funkloch kommt der neueste Stand, kein Film der Vergangenheit. Die geordneten Nachrichten bleiben vollständig.

Gegenüber der Direktverbindung entfällt der Heimvorteil des Hosts; alle spielen mit Vorhersage. Beim Umzug aus dem Alleinlauf bekommt `ClientSession` die Karte, die schon steht (letztes Argument); `ready` sagt, ab wann sie etwas zu zeigen hat.

### 1.8 Überlast

| Zeichen | Reaktion |
|---|---|
| Hauptfaden über 30 s zu mehr als 70 % beschäftigt | keine neuen gemeinsamen Missionen, laufende gehen weiter; allein spielen geht immer |
| mehr als 85 % | Schnappschüsse 20 → 15 → 10 je Sekunde, bis die Last unter 60 % fällt |
| `ECLIPSE_MAX_ROOMS` erreicht | ebenso |
| viele Spielstände zugleich | je Konto zwei, insgesamt 40 in Arbeit, davon vier zugleich geprüft und gepackt; darüber `busy`. Der Browser versucht es von selbst wieder |
| Empfänger nimmt 10 s nichts ab oder mehr als 1 MB warten | Verbindung trennen, Platz bleibt |
| Warteschlange der Passwortprüfung voll | `busy` mit `retryAfter` |

Eine laufende Mission wird nie wegen Last beendet. Kontozugriff und Solo sind davon unberührt.

### 1.9 Trennung, Wiederkehr, Verlassen

| Fall | Verhalten |
|---|---|
| Verbindung weg | Figur bleibt stehen, ist geschützt und zählt für Mechaniken nicht (`mem.absent`). Frist: 180 s in Mission und Gruppe, 15 s in der Zuflucht. Der Browser verbindet sich von selbst neu, auch nach Neuladen der Seite; das Konto genügt, um den Platz wiederzufinden. |
| Verbindung steht, aber es kommt nichts | In einer Welt gilt der Spieler nach 8 s als fort. Sonst zählt auch die Antwort des Browsers auf das Lebenszeichen des Dienstes (alle 20 s): Verdeckte Reiter bleiben am Platz, erst nach 45 s ohne sie gilt er als fort. |
| Mission nie betreten | Nach 90 s beginnt trotz bestehender Verbindung die Frist von 180 s. |
| Rückkehr | voller Zustand, dieselbe Figur. Verpasste Geschichten und geschlossene Gespräche werden nachgereicht. |
| Frist abgelaufen im Lauf | Platz frei, Figur verschwindet. Abrechnung „getrennt“: Alles Gefundene bleibt, kein Siegbonus, keine Niederlage. |
| Selbst gegangen im Lauf | zählt wie ein Abbruch: Anteil nach `keepShare`. |
| Alle getrennt | Die Welt steht still. Nach 180 s endet der Lauf für alle als „getrennt“. |
| Jemand will dazu, aber unterwegs sind nur Getrennte | Er wartet in seiner Zuflucht, bis einer zurück ist oder deren Fristen die Mission beenden. |
| Alle Verbundenen verblutet, nur Getrennte stehen noch | Nach 15 s endet der Lauf als Niederlage; die Tafel „Gefallen“ kündigt es an. |
| 20 Minuten keine Eingabe von irgendwem (andere Nachrichten zählen nicht) | wie „alle getrennt“ |
| Lauf endet, während jemand getrennt ist | Der Server verbucht für ihn mit; die Abrechnung wartet im Konto (`runs/unseen`). |
| Letzter verlässt die Mission | Sie ist zu Ende; die Gruppe bleibt. |
| Vorletzter verlässt die Gruppe | Die Gruppe endet. |

### 1.10 Anhalten und Erneuern

1. **Leerlaufen.** Der Dienst kündigt die Erneuerung an (`draining`). Laufende Expeditionen spielen zu Ende, ein Aufbruch, dessen Karte noch entsteht, unterbleibt, neue gemeinsame Missionen sind gesperrt, alles andere geht weiter.
2. Sobald kein Lauf mehr offen ist, schreibt der Dienst Gruppen (Leitung, Konten, Plätze, Farbsätze, Entfernte) und offene Einladungslinks in die Datenbank und beendet sich.
3. Die neue Fassung stellt sie für fünf Minuten wieder her. Browser verbinden sich neu und finden ihre Gruppe; in die Zuflucht kehrt jeder von selbst zurück. Offene Einladungen und Fragen verfallen. Hat sich die Seite geändert, lädt sie sich vorher neu. Die vorige Fassung übergeht diese Einträge nach einem Zurückrollen, ihre Räume beginnen dann leer.

Die Wartezeit ist begrenzt, weil verlassene und untätige Läufe von selbst enden (1.9). Bei einem erzwungenen Ende (`SIGTERM`, etwa Neustart des Rechners) endet jeder Lauf als „getrennt“ mit allen Funden und wird binnen 20 s verbucht. Gegen Absturz und Stromausfall sichert der Dienst Beute und Laufdaten alle 30 s und nach jedem geräumten Raum; beim nächsten Start werden solche Läufe als „getrennt“ verbucht. Auch Gruppen und Links legt er bei jeder Änderung binnen 2 s ab: Nach einem Absturz stehen sie wieder, solange die Ablage nicht älter als 30 Minuten ist.

Die Sperre neuer Expeditionen gilt nur 60 s und muss erneuert werden. Bricht das Skript ab, das sie gesetzt hat, endet sie von selbst.

---

## 2. Konten und Spielstände

### 2.1 Datenmodell

SQLite, eine Datei, `journal_mode=WAL`, `synchronous=FULL`, `foreign_keys=ON`, `busy_timeout=5000`. Zeiten in Millisekunden.

| Tabelle | Spalten |
|---|---|
| `meta` | `key` PK, `value` – darunter `min_reader`: älteste Fassung des Dienstes, die dieses Schema noch bedienen darf; `rev_floor` und `line` nach einer Wiederherstellung (4.8) |
| `accounts` | `id` PK, `public_id` eindeutig (zufällig), `name`, `name_key` eindeutig, `pw_hash`, `recovery_hash`, `created_at`, `pw_changed_at`, `last_seen_at`, `save_rev` |
| `sessions` | `id` PK, `token_hash` eindeutig (SHA-256), `account_id` →, `device`, `created_at`, `last_seen_at`, `expires_at` |
| `saves` | (`account_id` →, `rev`) PK, `envelope` BLOB (Hülle bytegenau, gzip), `bytes`, `format`, `source`, `device`, `brief` JSON, `issues` JSON, `saved_at`, `keep_until`, `keep_for` (Grund) |
| `runs` | `id` PK, `region`, `difficulty`, `seed`, `party`, `started_at`, `ended_at`, `outcome` |
| `run_results` | (`run_id` →, `account_id` →) PK, `character_id`, `state` (`open`, `booked`), `payload` JSON, `summary` JSON, `rev`, `seen`. Gesehene Abrechnungen verschwinden nach 30 Tagen, ungesehene gelten nach 90 als gesehen; von übernommenen Missionen bleibt dann der leere Eintrag gegen doppeltes Abrechnen |
| `rooms` | `code` PK, `data` JSON, `until` – Gruppen und Einladungslinks, für Erneuerung und Absturz (1.10) |
| `friendships` | (`a` →, `b` →) PK mit `a < b`, `asked_by` (leer = befreundet), `since`, `read_a`, `read_b` (letzte gelesene Nachricht). Unbeantwortete Anfragen verfallen nach 14 Tagen; hat jemand schon 50, weicht die älteste |
| `blocks` | (`account_id` →, `other_id` →) PK, `created_at` |
| `messages` | `id` PK, `a` →, `b` →, `from_id`, `text`, `sent_at` – nur unter Freunden, je Paar die letzten 100, höchstens 30 Tage |
| `reports` | `id` PK, `reporter_id` →, `account_id` →, `reason`, `lines` JSON, `created_at` – 30 Tage |
| `mutes` | `account_id` → PK, `until`, `created_at` |
| `climbs` | `run_id` PK, `day`, `height`, `seconds`, `at` – Bestenliste der Kette des Tages, 30 Tage |
| `climbers` | (`run_id` →, `account_id` →) PK, `height` – wer dabei war |
| `releases`, `release_files` | veröffentlichte und eingereichte Fassungen; Verzeichnis ihrer Dateien. Die Dateien selbst liegen in `daten/inhalt/`, eine Kopie in `sicherungen/inhalt/` |
| `release_state`, `release_path`, `release_log` | laufende Fassung, Test, Plan, Abschaltung; Weg für das Zurücknehmen; Protokoll |
| `release_guests`, `release_invites`, `release_runs` | Mitspieler der Testfassung, Einladungen, Fassung je Lauf |

`friendships` bis `mutes` brachte Schema 2, `climbs` und `climbers` Schema 3, die Tabellen `release…` Schema 5 ([debugging/engine-h2.md](debugging/engine-h2.md)). In die Bestenliste kommen nur Läufe, die der Dienst vom Aufbruch an selbst gerechnet hat (`server/worker/ladder.ts`); `GET ladder?day=` gibt davon nur Spielnamen, Höhe und Zeit heraus. Umgebung und Gruppe werden nicht gespeichert. Aufgeräumt wird täglich vor der Sicherung.

Alle Verweise löschen mit (`ON DELETE CASCADE`): Ein gelöschtes Konto hinterlässt nichts außer den Sicherungen, die nach Ablauf ihrer Frist verschwinden. Netzadressen stehen nie in der Datenbank, Namen und Nachrichten nie im Protokoll.

**Migrationen** sind nummeriert, laufen beim Start in je einer Transaktion und werden nur angehängt (`PRAGMA user_version`). Sie dürfen nur ergänzen. Entfernt wird frühestens eine Fassung später; dann steigt `min_reader`. So kann die vorige Fassung mit dem neuen Schema weiterarbeiten.

### 2.2 Schnittstelle

JSON unter `api/`, relativ zur Spielseite. Fehler: passender HTTP-Status und `{error, message, retryAfter?}`; `message` ist fertiger deutscher Text. Alle Antworten `Cache-Control: no-store`.

| Methode, Pfad | Eingabe | Antwort | Fehler |
|---|---|---|---|
| `GET status` | – | `ServerInfo` | – |
| `GET account` | – | `AccountInfo` | 401 |
| `POST register` | `name`, `password` | 201 `account`, `recoveryCode`, Cookie | 400 `name_invalid`, `password_weak`; 403 `registration_closed`; 409 `name_taken`; 429; 503 `busy` |
| `POST login` | `name`, `password` | `account`, Cookie | 401 `wrong_credentials`; 429; 503 |
| `POST recover` | `name`, `code`, `password` | `account`, neuer `recoveryCode`, Cookie | 401 `wrong_credentials`; 400 `password_weak`; 429; 503 |
| `POST logout` | – | 204 | – |
| `POST logout-all` | – | `{ended}` | 401 |
| `POST password` | `current`, `next` | 204 | 401, 400, 429, 503 |
| `POST recovery-code` | `password` | `recoveryCode` | 401, 429, 503 |
| `POST delete-account` | `password` | 204 | 401, 429, 503 |
| `GET devices` | – | `DeviceInfo[]` | 401 |
| `GET save` | `?rev=` wahlweise | Hülle als Text, `ETag: "<rev>"` | 401; 404 |
| `PUT save` | Hülle als Text (gzip erlaubt), `If-Match: "<base>"`, `X-Save-Reason`, `X-Save-Reads` | `{rev}` | 409 `save_conflict` mit `server`; 409 `character_in_run`; 413 `save_too_large`; 422 `save_invalid`, `save_newer`; 429 |
| `POST save/keep` | Hülle als Text | `{rev}` | 413, 422, 429 |
| `GET saves` | – | `SaveVersion[]` | 401 |
| `POST saves/restore` | `rev`, `base` | `{rev}` | 404, 409 |
| `GET runs/unseen`, `POST runs/seen` | –; `runIds` | `RunReceipt[]`; 204 | 401 |
| `POST expedition` | `Handover`, auch gepackt | `{runId}`; `start` folgt über die Leitung | 400 unlesbar, 409 Ticket verbraucht oder Umzug gescheitert (Browser spielt weiter), 413, 429, 503 |
| `GET expedition?ticket=…&run=…` | `run` = `OpenRun.id` | `{known, runId?}` | 401, 429 |

`401` ohne gültige Sitzung heißt immer `unauthorized`. `internal` (500) nennt keine Einzelheiten, das Protokoll führt sie mit einer Vorgangsnummer.

### 2.3 Name, Passwort, Sitzung

- **Name:** 3–16 Zeichen, Buchstaben einschließlich Umlaute und ß, Ziffern, `_`, `-`, beginnt mit einem Buchstaben. Eindeutig nach NFC, Kleinschreibung und ß → ss. Der enge Zeichenvorrat verhindert täuschend ähnliche Namen aus fremden Schriften.
- **Passwort:** 8–128 Zeichen, NFKC. Abgelehnt werden der eigene Name und eine kurze Liste häufigster Passwörter. Keine Zeichenregeln.
- **Ablage:** scrypt mit N = 2¹⁵, r = 8, p = 3, 16 Byte Salz (gemessen rund 250 ms, 32 MB). Die Werte stehen im Hash; stärkere greifen beim nächsten Anmelden.
- **Gleiche Antwort:** Ein unbekannter Name durchläuft dieselbe Berechnung gegen einen Scheinhash. Text, Status und Aufwand sind gleich. Beim Registrieren lässt sich nicht verbergen, dass ein Name vergeben ist; dort begrenzt nur die Drosselung das Durchprobieren.
- **Sitzung:** 32 zufällige Bytes im Cookie, in der Datenbank nur deren SHA-256. `HttpOnly; Secure; SameSite=Strict`, `Path` ist der Unterpfad. Name `__Secure-rogue-duo-eclipse`, an der Wurzel `__Host-rogue-duo-eclipse`. Gültig 90 Tage ab letzter Nutzung. Höchstens zehn Geräte, das älteste fällt heraus.
- **Wiederherstellungscode:** 20 Zeichen in vier Gruppen, 100 Bit, einmal angezeigt, nur als SHA-256 gespeichert. Einlösen setzt ein neues Passwort, beendet alle Sitzungen und liefert einen neuen Code. Wer Passwort **und** Code verliert, kann nur noch vom Betreiber einen neuen Code erhalten (4.6).
- **Passwort ändern** beendet alle anderen Sitzungen. **Überall abmelden** ebenso. **Konto löschen** verlangt das Passwort und lässt den Stand auf dem Gerät. Andere Geräte merken die Löschung nur als erloschene Anmeldung; wird dort derselbe Name neu registriert, wird ihr Stand zum Gaststand und zur Übernahme angeboten. Unter einem anderen Namen oder ganz ohne Konto geht es über `AccountApi.playAsGuest` weiter: Bei erloschener Anmeldung wird der Stand zum Gaststand; die Ablage des Kontos bleibt liegen, falls es das Konto noch gibt (Knopf „Ohne Konto weiterspielen“ auf dem Titel und unter Einstellungen, Konto). Beim Löschen weicht die alte Ablage erst, wenn der Gaststand sicher geschrieben ist. Bis dahin wohnt er in ihr weiter; ein Zettel (`rogue-duo-eclipse-verwaist`) führt den nächsten Start dorthin und holt ihn heim, sobald es gelingt.
- **Ursprung:** Jeder Zugriff außer `GET` und jeder WebSocket verlangt ein `Origin`, das genau einem Eintrag in `ECLIPSE_ORIGIN` entspricht. Fehlt es oder weicht es ab: 403 `bad_origin`. CORS-Freigaben gibt es nicht.

| Drosselung | je Name | je Adresse (IPv6: /64) |
|---|---|---|
| Anmelden, Passwortabfrage | von derselben Adresse nach 5 Fehlern Wartezeit 30 s, verdoppelt bis 15 min; von allen Adressen zusammen 60 Fehler je Stunde, ausgenommen Adressen, die sich mit diesem Namen schon angemeldet haben | 20 Fehler je 15 min |
| Wiederherstellen | – | 10 je Stunde |
| Registrieren | über alle zusammen 100 in 24 Stunden (`ECLIPSE_NEW_ACCOUNTS_PER_DAY`), gezählt in der Datenbank | 5 je Stunde |
| Spielstand schreiben | 20 je Minute und Konto | – |
| Spielstand laden | 60 je Minute und Konto | – |
| übrige Zugriffe | – | 300 je Minute |

Namen sind in Räumen für alle sichtbar. Eine Wartezeit allein je Name ließe Fremde den Besitzer aussperren, mit einem Fehlversuch je Viertelstunde auf Dauer; darum gilt sie je Name und Adresse. Der Wiederherstellungscode hat 100 Bit und braucht keine Grenze je Name. Ist die gemeinsame Grenze eines Namens erreicht, nennt die Meldung diesen Weg; ein neues Gerät des Besitzers kommt damit sofort hinein. Bestehende Sitzungen spielen immer weiter, ihre Passwortabfragen zählen getrennt von fremden Anmeldeversuchen. Zähler liegen im Speicher und sind nach einem Neustart leer.

**Protokoll:** Zeit, Vorgang, Kontonummer, Ergebnis, Dauer. Nie Passwort, Code, Cookie, Anfragekörper oder eingegebener Name. Ein Passwort im Namensfeld ist ein häufiges Versehen, darum wird auch bei Fehlversuchen kein Name geschrieben. Adressen erscheinen nur gekürzt bei Drosselung.

### 2.4 Abgleich

**Auf dem Gerät.** Die Ablage wird nach Besitzer getrennt: Der bisherige Ort gehört dem Gast, jedes Konto erhält einen eigenen mit seiner öffentlichen Kennung (`rogue-duo-eclipse:<id>`, für IndexedDB und localStorage). Daneben, außerhalb der Hülle, liegt ein Merkzettel (`rogue-duo-eclipse-sync:<id>`): die Fassung des Servers, auf der der Stand beruht, eine Prüfsumme über dessen Inhalt und eine über den zuletzt örtlich gespeicherten. Dazu kommen die Summen der Stände, die seither unterwegs waren (siehe „Verlorene Bestätigung“).

Statt eines Merkers `dirty` entscheiden diese Summen, ob etwas offen ist. Ein Merker ginge verloren, wenn der Browser zwischen zwei Schreibvorgängen endet oder den Speicher räumt; eine Summe, die nicht zum vorgefundenen Stand passt, führt dagegen zur Rückfrage und nie zum stillen Überschreiben. In die Summe gehen `updatedAt`, Einstellungen, aktiver Charakter und Spielzeit nicht ein: Allein ihretwegen fragt niemand.

**Schreiben.**

1. Immer zuerst lokal, wie bisher.
2. Hochladen frühestens 20 s nach dem letzten Mal; sofort nach Anlegen oder Löschen eines Charakters, nach einer Solo-Abrechnung, vor dem Abmelden, vor dem Betreten der Zuflucht und bei jeder Änderung des Charakters, solange eine Gruppe besteht (dort gebündelt auf 1 s).
3. Höchstens ein Vorgang gleichzeitig; wartet schon einer, ersetzt ihn der neueste.
4. Beim Verdecken der Seite gzip und `keepalive`. Sechs volle Charaktere sind 197 bis 296 KB, gepackt um 20 KB, und passen damit unter die Grenze von 64 KB. Gelingt es nicht, holt es der nächste Start nach.
5. Der Server vergleicht `If-Match` mit `accounts.save_rev` und schreibt `save_rev + 1`, beides in einer Transaktion.

**Start der Seite mit Anmeldung.**

| Gerät | Server | Ergebnis |
|---|---|---|
| nichts offen | gleiche oder neuere Fassung | Serverstand gilt; der lokale wird vorher ins Fach `beforeImport` gelegt |
| offen, `baseRev` = Serverfassung | – | hochladen |
| offen, `baseRev` älter | inhaltlich gleich | nur Fassung übernehmen |
| offen, `baseRev` älter | noch der Inhalt, auf dem dieser Stand beruht, oder einer, den dieses Gerät ohne Antwort abschickte | hochladen |
| beliebig, `baseRev` höher als der Server oder anderes Kennzeichen `line` | Sicherung zurückgespielt, verschieden | **Konflikt** |
| offen, `baseRev` älter | verschieden | **Konflikt** |
| Server nicht erreichbar | – | lokal weiterspielen, Vermerk `offline` |
| Hülle neuer als die Seite | – | `save_newer`: nichts schreiben, Seite neu laden |

**Formatfassung.** Ein Stand trägt immer die niedrigste, die ihn beschreibt: 1 mit einer Welt (Aufbau und Prüfsumme wie immer), 2 mit mehreren (`src/meta/worlds.ts`). Fassung 2 weisen Fenster und Dienste von davor ab, statt sie zu überschreiben: örtlich hält das Speichern an, zum Server hin ruht der Abgleich, und das Spiel bittet ums Neuladen. Zurückrollen auf einen Dienst, der nur 1 kennt, verweigert die Selbstprüfung, sobald ein Konto mehrere Welten hat.

**Konflikt.** Hochladen ruht, lokal wird weiter gespeichert. Der Spieler sieht beide Stände mit Gerät, Zeit, Charakteren, Leveln und Spielzeit und wählt einen ganzen. Der andere bleibt 30 Tage als Fassung im Konto (`save/keep` bei Wahl des Serverstands, sonst die abgelöste Fassung selbst). Nimmt der Server den Stand des Geräts nicht an (beschädigt, zu groß, neuer), lässt sich dessen Stand trotzdem wählen; der hiesige bleibt dann nur in den Sicherungen des Geräts, und das Spiel sagt es. Zusammengeführt wird nie. Bis zur Wahl sind Räume gesperrt.

**Mehrere Fenster, verschiedene Konten.** Alle Fenster teilen das Cookie. Meldet sich in einem jemand anders an, hielte ein älteres Fenster dessen Stand für den eigenen. Darum trägt jede Hülle zwischen Gerät und Server außen im Feld `writer` das Konto (`konto:<öffentliche Kennung>`; `saves/restore` nennt es als `account`). Passt es nicht zur Anmeldung, antwortet der Server mit 401 und ändert nichts; das Fenster gilt als abgemeldet und speichert nur örtlich. Beim Laden prüft der Browser denselben Vermerk.

**Verlorene Bestätigung.** Vor dem Senden merkt sich das Gerät die Summe des Inhalts (`sent` im Merkzettel, die letzten 200; bei einem Versuch je halbe Minute reicht das über anderthalb Stunden). Liegt nach einer ausgebliebenen Antwort genau dieser Inhalt auf dem Server, war es der eigene, und das Gerät schreibt ohne Rückfrage weiter. Dasselbe gilt für eine zurückgeholte Fassung: Wurde inzwischen weitergespielt, gilt das Gerät, sonst die Fassung. Bleibt die Antwort auf **Konto löschen** aus, merkt sich das Gerät auch das (`erased`): Gilt die Anmeldung beim nächsten Zugriff nicht mehr, war das Löschen erfolgreich, und der Stand wird Gaststand.

**Erstes Anmelden mit vorhandenem Gaststand.** Enthält der Gaststand mindestens einen Charakter, wird er einmal je Konto angeboten: übernehmen, Kontostand behalten, später. „Später“ lässt den Gaststand unberührt liegen; in den Einstellungen ist das Angebot jederzeit wieder erreichbar. Übernehmen ersetzt einen vorhandenen Kontostand erst nach dieser Wahl und bewahrt ihn als ältere Fassung. Was davon noch nicht übertragen war, geht vorher als eigene Fassung ins Konto (`save/keep`). Schreibt dabei ein anderes Gerät dazwischen, wird nichts übernommen und die Auswahl erscheint mit dem neuen Kontostand erneut. Der Gaststand selbst bleibt auf dem Gerät.

**Umzug von der bisherigen Seite.** Ein anderer Ursprung sieht deren Speicher nicht. Die alte Seite erhält eine letzte Fassung mit dem Knopf „Stand mitnehmen“. Er öffnet die neue Seite mit dem gepackten Export hinter `#umzug=`. Der Teil hinter `#` wird nie an einen Server gesendet; gemessen sind es 6 KB für einen, 26 KB für sechs volle Charaktere. Über 60 KB oder ohne Packfunktion bleibt der vorhandene Export als Datei oder Text. Die neue Seite prüft den Inhalt wie jeden Import, entfernt ihn aus der Adresse und zeigt dieselbe Auswahl wie oben. Die alte Seite löscht nichts und bleibt erreichbar. Ihr Ziel kommt beim Bauen aus `VITE_MOVED_TO`; ohne diesen Wert erscheint kein Knopf.

**Abmelden** und das Zurückholen einer älteren Fassung rechnen eine laufende Reise zuerst ab. Abmelden lädt Offenes hoch und zeigt danach den Gaststand. Der Kontostand bleibt auf dem Gerät, bis sich dort jemand mit diesem Konto anmeldet; „Konto von diesem Gerät entfernen“ löscht ihn nach Rückfrage.

**Fassungen auf dem Server:** die aktuelle, dazu je eine, die mindestens 10 Minuten, 1 Stunde, 1 Tag und 1 Woche alt ist; jede Fassung unmittelbar vor einer Laufabrechnung 7 Tage; Konfliktstände, vor einer Wiederherstellung und vor einer Übernahme abgelöste Stände 30 Tage (höchstens fünf). Alle Fassungen eines Kontos belegen gepackt höchstens 4 MB (üblich sind unter 2 MB); darüber weichen die ältesten, die aktuelle nie. Wiederherstellen erzeugt eine neue Fassung, es dreht nie zurück.

### 2.5 Abrechnung von Mehrspielerläufen

1. Beim Aufbruch entsteht eine Laufkennung mit einem offenen Eintrag je Spieler, der den Charakter festhält; wer später dazukommt, bekommt einen eigenen Lauf mit einem Eintrag. Dieser Charakter kann bis zur Abrechnung nicht gelöscht werden (`character_in_run`).
2. Endet der Lauf, lädt jeder Browser Offenes hoch. Drei Sekunden später, wenn das Ergebnis erscheint, bucht der Server.
3. In **einer** Transaktion: aktuellen Stand lesen, `restoreRaw`, Geschichten und Funde eintragen, `applyRunResult`, neue Fassung mit Quelle `run`, Eintrag auf `booked` mit Zusammenfassung. Ein zweiter Versuch findet `booked` und liefert dieselbe Zusammenfassung.
4. `booked` geht an den Browser. Er übernimmt die Fassung, bevor er wieder speichert, und zeigt die Zusammenfassung des Servers. Er rechnet selbst nicht ab.
5. Lädt der Browser danach noch einen Stand mit alter Basis hoch, ist das ein gewöhnlicher Konflikt. War darin nichts Eigenes offen, löst er sich still.
6. Scheitert die Buchung (etwa `save_newer` nach einem Rückrollen), bleibt der Eintrag mit dem vollen Endstand offen. Nachgeholt wird er beim nächsten `GET account` dieses Kontos oder beim Start des Dienstes.

**Übernommene Alleinläufe.** Die Laufkennung folgt aus Konto und `OpenRun.id` (`adoptedId`). `Booking.adopt` legt in **einer** Transaktion den Eintrag an und die mitgebrachte Beute als ersten Zwischenstand ab; steht der offene Lauf im gespeicherten Stand, nimmt sie ihn dort heraus. Gibt es die Kennung schon oder nennt der Stand sie als abgerechnet (`lastRun`), schlägt sie fehl. Dieselbe Mission lässt sich also nicht zweimal übergeben, auch nicht mit einem neuen Ticket oder nach der Abrechnung.
Der Browser vermerkt vor dem Senden `handed` am offenen Lauf und löscht ihn mit `releaseRun`, sobald die Zusage da ist. Findet er ihn nach einem Absturz noch, fragt er `GET expedition?ticket=…&run=<OpenRun.id>` und entscheidet mit `openRunRule` (`src/meta/run.ts`): abrechnen, dem Server überlassen oder, solange niemand antwortet, liegen lassen. Eine Übernahme, die gerade läuft, wartet die Auskunft ab. Geht nur die Antwort auf `POST` verloren, liefert ein zweiter Versuch dieselbe Laufkennung.

**Umziehen im Lauf.** Ein Fund lässt sich schon auf der Reise anlegen. Der Browser lädt erst Offenes hoch und schickt `wear`. Die Mission kennt die Funde (`world.lootOf`), nicht der Browser. Der Speicherprozess legt in **einer** Transaktion den Fund an, schreibt die neue Fassung und vermerkt die Kennung im offenen Laufeintrag (`claimed`). Die Abrechnung überspringt vermerkte Stücke; ein Stück, das der Charakter schon besitzt, gilt ebenfalls als vermerkt. So geht bei Absturz, Trennung oder Neustart nichts verloren, und nichts entsteht doppelt. Bleibt die Antwort aus, holt der Browser den Stand vom Server, bevor er wieder etwas ändert; trifft die Zusage danach doch noch ein (`RoomHooks.wornLate`), gilt sie.
Welche Funde angelegt sind, weiß allein der Laufeintrag, nicht die Mission. Löst eine Wahl, ein Import oder eine zurückgeholte Fassung den Stand ab und fehlt darin ein angelegter Fund, streicht `Saves.release` den Vermerk: Der Fund liegt wieder lose in der Beute und wird verbucht. `Hero.claims` sagt es der Mission. Verkauftes und Zerlegtes kommt nicht wieder.
**Verlassen.** Der Browser meldet sich erst ab, wenn sein letztes Hochladen angekommen ist, auch ein schon laufendes (höchstens 8 s, so lange bleibt der Platz besetzt). Überschneiden sich Hochladen und Buchung trotzdem und wurde hier nur umgerüstet, überträgt `carryGear` (`src/meta/saving/gear.ts`) die Griffe auf den verbuchten Stand; gefragt wird nur, wenn hier mehr geschah. Ausgangspunkt ist die Fassung `base` vom Server; hat er sie schon ausgedünnt, fragt das Spiel.
Meldet ein Browser über `hero` einen Helden mit Funden, die der Server ihm nicht zugesagt hat, weist die Mission ihn ab.

**Niederlage.** Alle Funde bleiben, angelegt oder nicht; `keepShare` gilt nur für Vorräte. Ist das Gepäck übervoll (`BAG_LIMIT`, 180), werden nur gewöhnliche und ungewöhnliche Funde zerlegt; die Abrechnung nennt sie und den Ertrag. Ab 300 Stücken (`BAG_FULL`) bricht niemand auf, bis aufgeräumt ist, sonst wüchse der Stand über `LIMITS.saveBytes`.

In der Zuflucht handelt, schmiedet und lernt der Browser selbst; `MetaAction` sind Funktionen und lassen sich nicht verschicken. Der Server sieht das Ergebnis als neue Fassung.

### 2.6 Prüfung eines Spielstands

| Schritt | Bei Verstoß |
|---|---|
| Größe gepackt und entpackt höchstens 1 MB (Entpacken bricht dort ab) | 413 |
| Vor dem Aufbauen: höchstens 150 000 Werte und 500 Zahlen als Schlüssel, danach höchstens 100 Charaktere (ein voller Stand mit sechs hat 33 000 Werte, keine solchen Schlüssel) | 422 `save_invalid` |
| Hülle lesbar, `format` stimmt, Prüfsumme über `data` stimmt | 422 `save_invalid` |
| `version` nicht höher als bekannt | 422 `save_newer` |
| Der Stand auf dem Server hat eine höhere Formatfassung, als der Absender lesen kann (`X-Save-Reads`; fehlt = 1) | 422 `save_newer` |
| höchstens 100 Welten | 422 `save_invalid` |
| `restoreRaw` läuft durch | 422 `save_invalid` |
| `issues` nicht leer | annehmen, Original unverändert ablegen, Hinweise speichern, vorige Fassung 30 Tage behalten |
| kein Charakter, vorher mindestens einer | annehmen, vorige Fassung 30 Tage behalten |
| Werte laufen rückwärts oder springen (Liste E im Befund) | annehmen, nur zählen |

Der Server legt die Hülle bytegenau ab. Migriert und bereinigt wird nur im Speicher, wenn er rechnet.

Ein Klassenwechsel am Altar ist für den Server ein gewöhnlicher neuer Stand: `characters[].classId` und die optionalen Felder `paths` und `gift` gehen durch dieselbe Prüfung (`src/meta/saving/repair.ts`). Eine ältere Fassung behält beide Felder unverändert. Karte und Gruppe ziehen über `Parties.reclass` und `Hubs.refresh` nach. Rüstet ein anderes Gerät noch in der alten Klasse um, landet das in deren Merkliste, nicht an der neuen Figur.

### 2.7 Was ein Spieler fälschen kann

| Kann er | Kann er nicht |
|---|---|
| Solo-Fortschritt, Gegenstände und Ressourcen in den Grenzen von `repairProfile` | Werte außerhalb dieser Grenzen in eine Mission bringen |
| Ergebnisse des Handelns in der Zuflucht | Beute, Erfahrung, Sieg oder Schaden eines Mehrspielerlaufs; Funde anlegen, die er nicht gemacht hat |
| Eingaben automatisieren | schneller laufen, durch Wände gehen, Abklingzeiten umgehen, unverwundbar sein |
| Karte und verborgene Orte vorab kennen (der Seed ist bekannt, der Browser baut die Karte selbst) | fremde Spielstände, Sitzungen, Missionen oder Gespräche sehen |
| Beute eines Alleinlaufs vor der Übergabe erfinden, soweit Zeit und geräumte Räume sie hergeben (`lootCaps`; echte Läufe nutzen höchstens drei Viertel davon) | unerreichbare Räume, fremde Kennungen, zu gute Gegenstände oder einen gefallenen Boss übergeben; ihn zweimal verbuchen |
| Verbindung im verlorenen Kampf kappen und so den Fund retten, ohne Sieg | denselben Lauf zweimal abrechnen |
| Seinen Ort in der Zuflucht im Rahmen des Tempolimits | andere dort bewegen oder behindern, erfahren, wer ihn blockiert |

Folge: Ranglisten und Handel zwischen Spielern setzten voraus, dass auch Solo und Handel auf dem Server laufen. Sie sind nicht vorgesehen.

### 2.8 Abgleich mit `befunde/speicherabgleich.md`

| Punkt | Umsetzung |
|---|---|
| A Nie ein leeres Profil hochladen | `report.source` `new` lädt nie hoch; `backup` und `repaired` erst nach Rückfrage. Zusätzlich behält der Server die vorige Fassung |
| A Neue Adresse, leerer Speicher | Umzug über `#umzug=`, Datei oder Text; alte Seite bleibt |
| A Ablage nicht nach Konto getrennt | eigener Ort je Konto, Merkzettel mit Summen außerhalb der Hülle, erster Stand nur nach Rückfrage |
| A Vor Serverstand lokal sichern | Fach `beforeImport` |
| B Gerätezeit unzuverlässig | Serverzähler je Konto, `If-Match`, 409, der Spieler wählt; Zeiten dienen nur der Anzeige |
| B Höheres Format | ablehnen, nie zurückstufen |
| B Server vor Client | ein Paket liefert beide; Hülle bleibt unverändert |
| C Hülle als Text, Prüfsumme | bytegenau, gzip nur als Verpackung; Gleichheit über eine Summe ohne Zeit, Einstellungen und Spielzeit |
| D Inhalte vor `restoreRaw` laden | im Helfer erste Zeile |
| D Migrationen nur anhängen, Unbekanntes erhalten | gilt weiter; der Server schreibt nur nach einer Buchung neu und behält dabei unbekannte Felder |
| D Gleiche Spieldaten auf beiden Seiten | Kennung des Baus in `hello`; Abweichung lädt die Seite neu. Hochladen aus einem älteren offenen Tab bleibt erlaubt, solange das Format passt |
| D `issues` → Original aufheben | ja, mit voriger Fassung |
| D Herkunft nicht belegbar, Setup serverseitig | `buildSetup` nur aus gespeichertem Stand; Grenzen offen benannt (2.7) |
| E Nie rückwärts, nie feldweise | nur Warnzähler, immer ganze Stände |
| F Abrechnung nicht wiederholbar | Laufkennung und Buchung in einer Transaktion |
| F Vorabbuchung in `saveNow()` | bleibt für Solo: Die Vorabkopie wird nur lokal geschrieben, hochgeladen wird erst nach der regulären Abrechnung oder beim nächsten Start. Für Räume entfällt sie |
| F Fassung nach Lauf übernehmen | `booked` vor jedem weiteren Speichern |
| F Erstsieg-Beute nur einmal würfeln | Mehrspieler: Server; Solo: Browser |
| G 64 KB, zuerst lokal, nachholen | gzip mit `keepalive`, Merkzettel |
| G Gedrosselt, ein Vorgang, neuester gewinnt | ja; Serverfehler berühren das lokale Speichern nicht |
| H Geräteeinstellungen behalten | beim Übernehmen eines Serverstands bleibt `settings` des Geräts; nur ein Gerät ohne eigene erhält die gespeicherten |
| H Mehrere ältere Fassungen | gestaffelt wie lokal, dazu 1 Woche |
| H Name und Passwort nie in Profil, Hülle, Export | der Kontoname steht nur in `AccountState` und in einem Hinweis neben dem Merkzettel, damit die Seite ohne Netz sagen kann, wessen Stand sie zeigt; Passwort und Code nirgends |

---

## 3. Ein bis vier Spieler

Vier Klassen, also höchstens vier Spieler, jede Klasse einmal. „Spielerzahl“ (n) meint alle, deren Platz im Lauf nicht endgültig frei wurde, auch Getrennte und Gefallene. „Anwesend“ meint verbundene Lebende (`activeHeroes`). **n skaliert, Anwesende tragen Mechaniken.** Allein kommt der KI-Begleiter mit, ab zwei Spielern ruht er.

### 3.1 Skalierung

Einzige Quelle: `PARTY` in `src/sim/party.ts`. Keine andere Datei vergleicht `players.length` für Zahlenwerte.

| Wert | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Leben je Gegner | 1,25 | 1,6 | 1,85 | 2,1 |
| Schaden je Gegner | 1 | 1 | 1,05 | 1,1 |
| Standfestigkeit | 1 | 1 | 1,25 | 1,5 |
| Bossleben zusätzlich | 1 | 1,28 | 1,85 | 2,25 |
| Standfestigkeit des Bosses | 1 | 1 | 1,4 | 1,8 |
| Schaden des Bosses | 1 | 1 | 1,15 | 1,35 |
| Atempausen des Bosses | 1 | 1 | 0,75 | 0,55 |
| Wellenbudget | 1 | 1,3 | 1,65 | 2 |
| Köpfe je Welle höchstens | 9 | 9 | 10 | 12 |
| Eliten im Schlüsselkampf | 1 | 2 | 2 | 3 |
| Erfahrung je Gegner, je Kopf | 1 | 0,85 | 0,68 | 0,55 |
| Fundchance je gewöhnlichem Gegner, je Kopf | 1 | 1 | 0,82 | 0,72 |
| Fundchance je Elite, je Kopf | 1 | 1 | 0,6 | 0,45 |
| Abklingzeit der Synergien je Ziel | 1 | 1 | 1,25 | 1,5 |
| Lebende Gegner je Welt höchstens | 24 | 24 | 18 | 18 |
| Abstand der Würfe je Held | 1 | 1 | 1,25 | 1,5 |

- **1 und 2 sind die heutigen Werte.** Ein Test hält sie fest. `ALONE` (Boss ohne jeden Begleiter: 0,8 Leben, 0,85 Kraft) bleibt.
- **3 und 4 sind mit Bots eingestellt:** Gesamtleben einer Welle je Kopf bleibt etwa gleich wie zu zweit (2,08 → 3,05 → 4,2 geteilt durch n). Bosse brauchen mehr als doppeltes Leben und kürzere Atempausen, damit der Kampf so lange dauert wie zu zweit; ihr Schaden steigt, weil sich die Schläge auf mehr Köpfe verteilen. Ziel: Kampfdauer und Stürze je Kopf wie zu zweit, Ertrag je Kopf und Lauf leicht darüber (`tests/party.*.test.ts`). Mit Menschen ist das noch nicht geprüft.
- **Köpfe statt Masse:** Zu viert stießen im Mondwald 86 % der Wellen an den alten Deckel von neun, in der Zitadelle 11 %. Was das Budget über den Deckel hinaus hergibt, macht je angefangene sechs Punkte einen weiteren Gegner der Welle zur Elite, höchstens zwei.
- **Obergrenze:** `maxFoes`, ab drei Spielern 18 lebende Gegner je Welt. Mit vier Helden und ihren Beschworenen bleibt die Szene unter den 40 Figuren, für die Darstellung und Simulation auf dem iPhone ausgelegt sind. Ist sie erreicht, warten weitere Gegner, bis Platz ist; Bosshelfer gehen vor. Allein und zu zweit liegt sie bei 24 und wird nicht berührt (gemessen bis 21). Auf dem Gerät ist sie noch nachzumessen.
- **Beute** fällt weiter jedem einzeln. Weil mehr Gegner kommen, sinkt der Ertrag je Gegner. Eliten haben einen eigenen Wert: Zu viert sind es gut doppelt so viele, und sie tragen den größten Teil der Funde. Gemessen mit Bots, Gegenstände je Kopf und Sieg: Mondwald 27–28 zu zweit, 29,6 zu dritt, 29,9 zu viert; Valtheris 25–29, 26,0 und 26,3. Beim Gold bleibt ein Plus von 1 bis 2 % zu dritt und 6 bis 8 % zu viert. Truhen, Bosse, Ereignisse und Erstsiege geben jedem voll.

### 3.2 Beitreten und Verlassen

| Fall | Regel |
|---|---|
| Beitritt während eines Laufs | sobald Ruhe ist (1.4), neben dem Einladenden an einer freien, erreichbaren Stelle, volles Leben, geschützt, bis seine Karte steht, danach noch 3 s. Er wählt für je zwei Segen des Einladenden einen, höchstens drei. Der Begleiter geht. |
| n steigt | gilt sofort: Kommende Wellen, Obergrenze und Beute je Kopf nach neuem n. Lebende gewöhnliche Gegner, dann nur entfernte, werden umgerechnet und behalten ihren Lebens**anteil**. |
| Gleiche Klasse mehrfach | Figuren unterscheiden sich im Farbsatz (`Actor.tint`). Synergien zünden zwischen zwei Helden, gleich welcher Klasse; wer einen Zustand auffrischt, verdeckt den Beitrag des anderen nicht. Je Ziel gilt weiter eine Pause für alle, von mehreren Bannern das stärkste, ein neuer Schwur ersetzt den alten, Beschworene zählen als ihr Rufer. |
| Rückkehr binnen Frist | gleiche Figur, n unverändert |
| Platz endgültig frei | n sinkt. Kommende Wellen und Gegner nach neuem n; lebende gewöhnliche Gegner behalten ihr Leben. Ein kämpfender Boss behält seinen Lebens**anteil**, sein Höchstleben sinkt auf den Wert für das neue n. Offene Siegel und Sammelaufgaben passen sich im selben Schritt an. |
| Es bleibt einer | sein KI-Begleiter stößt dazu (gewählt in seinem Stand), Werte für 1 |
| Einer von zweien ist getrennt | Er zieht wie in der Gruppe weder Gegner noch Heilung an, sein Spott bindet niemanden, Gespräche warten nicht auf ihn |
| Alle Verbundenen sind verblutet, es steht nur noch ein Getrennter | Niederlage nach 15 s (`FORSAKEN`), nicht erst mit dessen Frist |

### 3.3 Alle Stellen mit fester Zweizahl

Spalte „1 und 2“ ist heutiges Verhalten und bleibt.

**Welt und Ablauf**

| Stelle | 1 und 2 | 3 und 4 |
|---|---|---|
| `world/director.ts` `scaleEnemy` | 1,25 / 1,6 | `PARTY` |
| `world/director.ts` Schlüsselkampf, 3. Welle | 1 / 2 Eliten | `PARTY.keyElites` |
| `world/encounters.ts` `waveBudget`, `MAX_WAVE` | ×1 / ×1,3; 9 | `PARTY`, Überschuss zu Eliten |
| `world/director.ts` Auslöser und Auftrag richten sich nach dem ersten lebenden Spieler | bleibt | nächster lebender Spieler zum Ziel, damit der Auftrag nicht springt, wenn Platz 0 fällt |
| `world/encounters.ts` `lockRoom` zieht alle hinein | bleibt | gleich; Ankunft gefächert, damit vier Figuren nicht übereinanderstehen |
| `world/puzzles.ts` zwei Runenplatten | allein hält der Begleiter die zweite; zu zweit beide | weiter zwei Platten, zwei beliebige verschiedene Helden genügen |
| `world/dialogs.ts`, Fundstücke | jeder liest selbst; erledigt, wenn alle Anwesenden gelesen haben. Wartet noch jemand, schließt ein Pflichtdialog nach 45 s von selbst (allein 180 s), ein Segen fällt dabei auf den ersten; das Portal nennt so lange, auf wen es wartet | gleich |
| `world/talk.ts:86`, `data/story/regions.ts:19` | Zeile braucht das Merkmal bei allen | gleich |
| `world/interactables.ts` gesperrt neben einem Gefallenen | bleibt | gleich |
| `World.addPlayer` Startplatz `+1,4 m je Spieler` | bleibt | zwei Reihen zu zwei |

**Kampf**

| Stelle | 1 und 2 | 3 und 4 |
|---|---|---|
| `combat/kit.ts` `partnerOf` | anderer Spieler, sonst Begleiter | liefert heute den **ersten** Mitspieler, auch wenn er weit weg steht. Neu: nächster lebender Mitspieler; für zwei identisch |
| `effects/procs.ts` `partnerNear` (Zwillings-Legendäre, Schulterschluss) | Partner in Reichweite | wirkt, wenn mindestens ein Mitspieler nah ist; nicht stapelbar |
| Wächter: Unerschütterlich mit Schildanteil | Partner bis 10 m | nächster Mitspieler bis 10 m |
| Wächter: Blutschwur | Partner bis 12 m | der am stärksten verletzte lebende Mitspieler bis 12 m, bei Gleichstand der nächste. Ein Schwur je Wächter |
| Seelenruferin: Seelentausch | Partner | am stärksten verletzter Mitspieler in Reichweite |
| Seelenruferin: Seelenfunke | 6 Energie | nächster Mitspieler, ungeteilt |
| Seelenbindung | bindet Gegner | unverändert, hängt nicht von Spielern ab |
| Segen mit Synergieheilung (`boons.ts:47`) | beide | Auslöser und wer vorbereitet hat |
| `combat/synergies.ts` | Vorbereitung durch den anderen ×2, eigene ×0,8 | „der andere“ ist jeder Mitspieler. Abklingzeit je Ziel gilt für die ganze Gruppe und wächst mit `PARTY.synergyCooldown` |
| Synergien, die „beiden“ geben (Blutritus, Seelenernte, Bollwerk) | beide im Umkreis | alle Helden im Umkreis; bei mehr als zwei Empfängern je Kopf ⅔ der Wirkung |
| `alliesNear`, `pickAlly`, Schutzamulett | alle Verbündeten | gleich |
| `ai/tactics.ts` Angreiferplätze je Ziel | je Held | gleich, wächst von selbst mit |

**Fallen und Aufrichten**

| Stelle | 1 und 2 | 3 und 4 |
|---|---|---|
| Aufrichten 3 s, 45 s bis zum Verbluten | ein Helfer zählt | mehrere Helfer beschleunigen: 2 → ×1,5, 3 → ×1,8 (`REVIVE_SPEED`). Der Bonus `revive_speed` gilt mit dem höchsten Wert |
| Verblutet | steht zu zweit mit 40 % Leben wieder auf, wenn ein Schlüsselraum geräumt, der Boss besiegt oder am Lagerfeuer gerastet wird (früher blieb er bis Laufende tot) | gleich |
| Niederlage | alle tot oder am Boden, kein Begleiter lebt | gleich |
| Zuschauen nach dem Tod | Kamera folgt dem Partner | Tippen oder Taste wechselt zwischen den Lebenden |

**Bosse**

| Boss | 1 und 2 | 3 und 4 |
|---|---|---|
| gemeinsam: `core.ts` `COOP_HP`, Zielwahl | 1 / 1,28 | `PARTY.bossHp`, `bossPoise`; Zielwahl reihum, keiner zweimal hintereinander, solange andere stehen |
| gemeinsam: `seals.ts` | zu zweit gleichzeitig, allein nacheinander | weiter **zwei** Siegel, zwei beliebige Anwesende halten sie. Drei und vier Spieler schützen die Haltenden; während der Siegelphase rufen Bosse je weiterem Spieler einen schwachen Störer (höchstens zwei) |
| Gefallener Wächter: Eid | zwei Siegel gegenüber, 3 s / 2,4 s | gleich, 3 s |
| Gefallener Wächter: Lachen, Sichel | je sichtbarem Helden | Lachen: 2 je Held, höchstens 8, alle Plätze aber mit Lücke von 2 m. Sichel: höchstens zwei zugleich, reihum |
| Hohler Hirsch: Ruf | je Held eine Dornbestie, höchstens 2 | 3 → 2, 4 → 3 |
| Hohler Hirsch: Sturm | Ziel wechselt reihum | gleich |
| Ertrunkenes Orakel: Spiegel | 2 / 3 | 3 → 3, 4 → 4 |
| Ertrunkenes Orakel: Luftblasen | je Held + 1, höchstens 3 | höchstens 4; der Radius muss zwei Helden fassen, also ist immer Platz für alle |
| Ertrunkenes Orakel: Flut | Lücke zwischen den beiden | Lücke im Schwerpunkt der Anwesenden, mindestens 4 m vom Rand |
| Ertrunkenes Orakel: Tränen, Geysire | reihum; je Held | Tränen reihum; Geysire je Held, höchstens 3 je Wurf |
| Aschefürst: Glutschild | 4,7 % / 7 % | 6,3 % / 6,1 % des höheren Bosslebens: je Held so viel Schild wie zu zweit; sinkt, wenn jemand geht oder fällt |
| Aschefürst: Jagende Spalten | zwei Helden | bleibt bei zwei zugleich, reihum gewählt statt immer der ersten zwei |
| Aschefürst: Ruf | 1 / 2 | 3 → 2, 4 → 3 |
| Aschefürst: Ascheregen, Glut | je sichtbarem Helden | je Held, Abstand der Würfe ×1,25 / ×1,5, damit die Arena begehbar bleibt |
| Aschefürst: Überlaufende Esse | sichere Stellen | Zahl gleich, jede muss vier Helden fassen |
| Herz der Eclipse: Nacht | wer beieinander steht (6,5 m), ist geschützt; allein hilft das gefallene Licht | jeder braucht **einen** Nahen. Zwei Paare sind erlaubt, ein Einzelner leidet. Bei drei Spielern müssen also alle zusammenfinden |
| Herz der Eclipse: Schattensiegel | zwei | zwei, wie oben |
| Herz der Eclipse: Entzug | gedeckelt bei 0,45 | gleich |

**Ereignisse**

| Ereignis | 1 und 2 | 3 und 4 |
|---|---|---|
| Hinterhalte (`journeys`, `souls`) | n + 1 Jäger; 3 / 4 Schattlinge; 2 + n | gleiche Formel, höchstens 5; verlorene Seele 5 / 6 |
| Irrlicht | 5 / 7 in 11 s | 9 / 11 |
| Regionaler Eid | je Spieler | je Anwesendem |
| Kette | zwei Hände halbieren die Dauer | ab der dritten Hand kein weiterer Gewinn; wer zieht, verbrennt sich |
| Echo der Zwei: schweigend beieinander | Gefährte bis 5 m | alle Anwesenden bis 5 m |
| Leerer Spiegel | ein Schatten je Spieler, dreifaches Leben | je Spieler einer, zweieinhalbfaches Leben, nur bei zweien Elitemerkmale |
| Riss | 2 / 3 je Welle, 3,6 / 2,6 s, Vorrat getrennt; zu zweit doppelt so schnell | 4 je Welle, 2,6 s, Vorrat × 1,3 / × 1,6; höchstens doppelte Geschwindigkeit |
| Rätsel, Händler, Segen, Truhen | jedem einzeln | gleich |

**Texte.** Drei Gruppen:

1. *Die zwei Sonnenhüter der Geschichte* (Fundstücke, Visionen, Ende, „Die Stimmen der Sonnenhüter“) bleiben zwei. Sie sind Figuren, nicht die Gruppe.
2. *Texte, die Spieler zählen oder „Partner“ sagen,* werden so gefasst, dass sie für jede Zahl stimmen: „dein Partner“ → „ein Gefährte“, „beide Helden“ → „alle Helden in der Nähe“, „zu zweit“ → „gemeinsam“. Betroffen: `data/synergies.ts`, `data/boons.ts` (36, 53, 91), `data/legendaryIds.ts` (7, 18), `data/talents/` (`soulcaller` 17, 20, 40; `guardian` 4, 11; `arcanist` 27; `shade` 13), `data/classes.ts` 32, `data/specials.ts` 7, `data/companions.ts` 34, Beschreibungen in `data/abilities/guardian.ts` und `soulcaller.ts`, `data/events/souls.ts`, `trials.ts`, `regional.ts`.
3. *Zurufe mit genauer Zahl* erhalten eine Fassung für 3 und 4: „Zwei Schatten. Zwei Siegel.“ gilt weiter, weil es zwei Siegel sind. „Ihr seid auch zwei“ (Bosszeile) und „Geht zu zweit. Immer.“ (Reesa) brauchen eine Alternative, wenn n > 2.

Beschreibungstexte und Wirkung müssen zusammen geändert werden.

**Anzeige und Eingabe**

| Stelle | 1 und 2 | 3 und 4 |
|---|---|---|
| `ui/hud/frame.ts` `partner` | ein Gefährte | Liste `mates` nach Platz; `partner` bleibt als nächster Gefährte für Einzelhinweise |
| `ui/hud/vitals.ts` `PartnerPanel` | eine Leiste | bis zu drei (5.7) |
| `ui/hud/pointers.ts`, `minimap.ts`, `ui/panels/map.ts` | ein Pfeil, ein Zeichen | je Mitspieler in Platzfarbe |
| `ui/hud/prompt.ts`, `moments.ts`, `hints.ts` | der Gefallene | nächster Gefallener; „X richtet dich auf“ nennt den Helfer |
| `ui/hud/logic.ts` `linkNote` | ein Mitspieler | nennt alle Getrennten |
| `render/camera.ts` `mate ??=` | rückt beide ins Bild | Zug zum Schwerpunkt der Mitspieler, jeder mit Gewicht nach Nähe (ab 17 m ausblendend), gleiche Höchstwerte. Die Kamera zoomt für vier nicht weiter heraus als für zwei |
| `render/stage.ts` `uHero2` | Freistellung für zwei | die beiden nächsten; mehr kostet auf dem Telefon Füllrate |
| `render/sight.ts`, `fx/kit.ts` | n Spieler | trägt schon |
| `input/targeting.ts` | Verbündetenziel | trägt schon, Vorrang: am stärksten verletzt |
| `ui/screens/result.ts` | eigene Abrechnung | zusätzlich Zeile je Mitspieler (Name, Klasse, Schaden, Aufrichtungen); Beute bleibt privat |

### 3.4 Übertragung bei vier Spielern

Was für alle gleich ist, vergleicht und kodiert `RoomWorld` je Sendung einmal; je Empfänger kommt nur sein eigener Teil dazu (`HostLink`). Beute und Gespräche gehen nur an ihren Besitzer. Von Mitspielern sind Leben, Schild, Energie, Ultimate, Zustände und Segen bekannt, nicht aber Ausrüstung und Gepäck.

---

## 4. Betrieb

Leitlinie: Der Dienst läuft unter einem **vorhandenen gewöhnlichen Nutzer** ohne Verwalterrechte, der auch andere wichtige Dienste betreiben darf. Er besitzt genau zwei Dinge: einen Ordner (Vorgabe `~/eclipse`) und eine Unit (`rogue-duo-eclipse.service`). Beide tragen eine Kennmarke; ohne sie ändert oder löscht kein Skript etwas. Die Skripte rufen nie `sudo` auf, lesen und schreiben keine `crontab`, beenden nichts nach Nutzer, Prozessname oder Port und legen keinen Nutzer an. Webserver, Firewall und Zertifikate fasst nur der Verwalter an (4.5).

### 4.1 Voraussetzungen

Linux x64 mit glibc ≥ 2.28 und systemd mit Nutzerdiensten, 700 MB Platz, 700 MB freier Arbeitsspeicher, davor ein Webserver mit HTTPS. Die Einrichtung prüft all das und bricht mit Begründung ab, bevor sie etwas anlegt.

**Node wird mitgeliefert** (26.15.1 LTS, Prüfsumme in `server/deploy/paket.mjs`), auch wenn der Rechner eines hat. Gründe: Eine Aktualisierung des Systems tauschte es sonst unter dem laufenden Dienst aus; in Node 22 gilt `node:sqlite` noch als Versuch, und seine Pflege endet im April 2027. Preis: 150 MB Platz, kein zusätzlicher Speicher im Betrieb. `npm run paket -- --ohne-node` lässt es weg; dann genügt ein vorhandenes ab 22.16 (die Tests laufen mit 22.24). Für arm64 gilt nur dieser Weg.

### 4.2 Einmalig

Damit der Dienst ohne Anmeldung läuft und mit dem Rechner startet, braucht der Nutzer „linger“: `loginctl enable-linger <nutzer>`. Je nach System darf er das selbst, sonst führt es der Verwalter aus. Die Einrichtung prüft es und weist darauf hin, ändert es aber nicht: Es betrifft auch andere Dienste dieses Nutzers. Aus demselben Grund nimmt das Entfernen es nicht zurück.

### 4.3 Einrichten

```sh
tar xzf eclipse-<bau>.tar.gz
eclipse-<bau>/deploy/einrichten.sh          # fragt Adresse, Unterpfad und Port
# oder ohne Rückfragen:
eclipse-<bau>/deploy/einrichten.sh --ordner ~/eclipse --port 8790 --basis /Eclipse/ --ursprung https://spiel.example.org --ja
```

Direkt als dieser Nutzer anmelden, nicht über `su`: Sonst fehlt die Verbindung zu seinen Diensten. Ablauf: alles prüfen, Ordner anlegen, Selbstprüfung auf einem freien örtlichen Port, Unit schreiben, starten, auf Antwort warten. Scheitert es vor dem Start, verschwindet alles wieder. Ein zweiter Aufruf ändert nichts.

**Port belegt:** Einrichtung und Dienst brechen mit klarer Meldung ab (Status 78). Der Dienst versucht es nicht erneut und weicht nicht aus. Geprüft wird vor dem Öffnen der Datenbank.

```
~/eclipse/
  .rogue-duo-eclipse          Kennmarke
  bin/eclipse                 Steuerung (4.6) · bin/start: Aufruf von Node
  node/v26.15.1/              eigene Laufzeit
  fassungen/<bau>/            web/, server/, deploy/, VERSION, PRUEFSUMMEN
  aktuell → fassungen/<bau>   vorige → fassungen/<bau>
  daten/spiel.db              Datenbank mit -wal und -shm
  sicherungen/taeglich/       sicherungen/vor-update/
  logs/dienst.log             5 Dateien zu 5 MB
  lauf/steuerung.sock
  webserver/                  fertige Vorlagen mit Port und Unterpfad
  einstellungen.env
~/.config/systemd/user/rogue-duo-eclipse.service
```

Verzeichnisse 0700, Dateien 0600. Der Ordner gehört außerhalb dessen, was der Webserver ausliefert.

| `einstellungen.env` | Vorgabe | Bedeutung |
|---|---|---|
| `ECLIPSE_PORT` | 8790 | gelauscht wird nur auf `127.0.0.1` |
| `ECLIPSE_BASE` | `/` (Einrichtung schlägt `/Eclipse/` vor) | Unterpfad der Webseite |
| `ECLIPSE_ORIGIN` | – | Pflicht: erlaubte Ursprünge mit `https://`, durch Komma getrennt |
| `ECLIPSE_REGISTRATION` | `open` | `closed` lässt nur bestehende Konten zu |
| `ECLIPSE_NEW_ACCOUNTS_PER_DAY` | 100 | neue Konten in 24 Stunden, über alle Anschlüsse |
| `ECLIPSE_MAX_ROOMS` | 4 | gleichzeitige gemeinsame Missionen. Bewusst klein; nach Messung am Ziel (1.2) erhöhen |
| `ECLIPSE_ROOMS_PER_ADDRESS` | 2 | davon höchstens von einem Anschluss (1.4) |
| `ECLIPSE_MAX_STORAGE_MB` | 2048 | Datenbank und Sicherungen zusammen; darüber wird gespart (4.8) |
| `ECLIPSE_BACKUP_DAYS` | 14 | Tagessicherungen |
| `ECLIPSE_PROXIES` | 1 | eigene Weiterleiter davor; `X-Forwarded-For` zählt nur von `127.0.0.1`, von rechts gelesen |
| `ECLIPSE_CPU_QUOTA` | `100%` | Obergrenze Rechenzeit, 100 % = ein Kern |
| `ECLIPSE_MEMORY_HIGH`, `ECLIPSE_MEMORY_MAX` | `448M`, `576M` | ab hier wird gebremst, ab hier beendet |
| `ECLIPSE_HEAP_MB` | 256 | Speicher von Node für Objekte |

Änderungen übernimmt `eclipse einstellen`.

### 4.4 Dienst

Die Unit steht in `server/deploy/eclipse.service`. **Wird es auf dem Rechner eng, weicht zuerst dieser Dienst:** `Nice=10`, `CPUWeight=20`, niedrigste Plattenpriorität, feste Obergrenzen für Rechenzeit und Speicher, kein Auslagern, `OOMScoreAdjust=900`. Gemessen braucht er im Leerlauf rund 115 MB. Stürzt er fünfmal in fünf Minuten ab, bleibt er aus. Nutzerdienste erhalten vom System üblicherweise nur die Regler für Rechenzeit, Speicher und Prozesszahl; `IOWeight` bleibt dann ohne Wirkung, `IOSchedulingClass` gilt trotzdem. `eclipse status` zeigt, was greift.

**Absicherung:** Weil unter demselben Nutzer anderes liegt, startet Node mit `--permission`: Es liest nur den eigenen Ordner, schreibt nur in `daten`, `sicherungen`, `logs` und `lauf` und kann keine Programme starten. Das allein genügt nicht. Ein Arbeitsfaden mit leerem `execArgv` läuft in Node ohne jede Beschränkung, und das Netzrecht gilt auch für den D-Bus des Nutzers, über den systemd Programme außerhalb aller Grenzen startet. Darum lädt `bin/start` zuerst `deploy/schranke.mjs`: Sobald der Helfer läuft und der Steuersockel offen ist, gibt der Dienst das Recht auf weitere Arbeitsfäden und auf neue Verbindungen unwiderruflich ab. **Folge für den Code:** Der Hauptfaden startet genau zwei Arbeitsfäden, Helfer und Werkmeister; nur dieser behält das Recht auf weitere (Prüfer und Hallen). Nach dem Start gibt es weder `fetch` noch einen weiteren Port; angenommene Verbindungen sind nicht betroffen. Nur das mitgelieferte Node kann Rechte abgeben, mit einem fremden (`--ohne-node`) fehlt dieser Teil. Dazu kommen `NoNewPrivileges`, eingeschränkte Adressfamilien und ein Filter für Systemaufrufe, der Signale an andere Prozesse des Nutzers verwehrt. Belegt wird das in der CI: `server/deploy/pruefung/nachweis.mjs` läuft unter derselben Unit und versucht jeden dieser Wege. Unter `--permission` ist `fsync` gesperrt; Sicherungen schreiben deshalb mit `O_SYNC`, SQLite ist nicht betroffen.

### 4.5 Webserver davor

Der Dienst spricht nur HTTP auf `127.0.0.1`; HTTPS macht der vorhandene Webserver. `~/eclipse/webserver/` enthält zwei fertige Vorlagen für Apache 2.4. Beide sind gegen ein echtes Apache geprüft (`tests/server.webserver.test.ts`), samt WebSocket, HTTP/2 und Umleitungen.

| Vorlage | Wann | Wer |
|---|---|---|
| `vhost.conf` | immer möglich, **nötig**, wenn die Seite schon alles an ein anderes Programm weiterleitet | Verwalter: einfügen, `apachectl configtest`, neu laden |
| `htaccess`, `htaccess-klein` | nur, wenn die Seite Dateien aus einem Ordner ausliefert und `AllowOverride FileInfo` gilt | wer in diesen Ordner schreiben darf |

- **Stelle im vHost:** nach vorhandenen Sperrregeln, damit sie auch für das Spiel gelten, und vor jeder Sammelregel. Verwendet wird `RewriteRule … [P]` und nicht `ProxyPass`: `ProxyPass` kommt erst nach allen Rewrite-Regeln an die Reihe und bliebe hinter einer Sammelregel wirkungslos.
- **Unterpfad:** `/Eclipse` und jede andere Schreibweise führen nach `/Eclipse/`; ein Einladungscode in der Adresse bleibt erhalten. Die Umleitung kommt vom Dienst und nennt nur den Pfad, damit sie auch hinter einem weiteren Webserver stimmt. Ob der Webserver den Unterpfad mitgibt oder abschneidet, ist gleichgültig. Die Seite selbst ruft alles relativ auf und kennt den Unterpfad nicht.
- **Leerlauf:** Viele Webserver trennen nach 60 s Stille. Der Dienst sendet alle 20 s ein Lebenszeichen.
- **Geteilter Ursprung:** Unter einem Unterpfad gehört das Spiel zum selben Ursprung wie die übrige Webseite. Cookie und Speicher haben eindeutige Namen und stören sich nicht. Eine Lücke auf der übrigen Seite, die fremde Skripte ausführt, erreichte aber auch angemeldete Spielkonten. Eine eigene Unterdomain vermeidet das: `ECLIPSE_BASE=/` und `ECLIPSE_ORIGIN` ändern genügt, Spielstände auf Geräten ziehen über das Konto um.
- Andere Webserver: `/Eclipse/` an `http://127.0.0.1:8790` weiterleiten, dabei `Upgrade` und `X-Forwarded-For` mitgeben.

**Auslieferung der Seite:** `index.html` mit `no-cache` und `ETag`, Dateien mit Prüfsumme im Namen ein Jahr unveränderlich, gzip und Brotli vorab gebaut. Teilabrufe (`Range`) sind Pflicht, Safari spielt Musik sonst nicht. Die Dateien der vorigen Fassung, auch entfallene Klänge, bleiben abrufbar, damit offene Seiten nach einer Aktualisierung nichts vermissen. Die Selbstaktualisierung (`src/app/update.ts`) funktioniert so unverändert. Kopfzeilen: `Content-Security-Policy` auf den eigenen Ursprung, `X-Content-Type-Options`, `Referrer-Policy: no-referrer`, `frame-ancestors 'none'`.

### 4.6 Steuerung

`~/eclipse/bin/eclipse` spricht mit dem Dienst über `lauf/steuerung.sock` (nur für den Nutzer erreichbar).

| Befehl | Wirkung |
|---|---|
| `status` | Fassung, Spieler, gemeinsame Missionen, Speicher, wirksame Grenzen, letzte Sicherung |
| `aktualisieren <paket>`, `zurueck` | 4.7 |
| `sichern`, `wiederherstellen <datei>` | 4.8 |
| `code <name>` | neuer Wiederherstellungscode für ein Konto; beendet dessen Sitzungen nicht |
| `meldungen` | was Spieler gemeldet haben: wer, wen, warum, höchstens zehn Zeilen (30 Tage) |
| `stumm <name> <stunden>` | Das Konto darf so lange nichts schreiben, Schnellnachrichten gehen weiter; `0` hebt es auf. Wirkt sofort |
| `inhalt stand`, `inhalt aus`, `inhalt an` | aus dem Editor veröffentlichter Inhalt: was läuft, sofort abschalten, wieder einschalten. Geht auch bei angehaltenem Dienst |
| `einstellen` | `einstellungen.env` übernehmen, Vorlagen für den Webserver neu schreiben |
| `anhalten`, `starten`, `neustart` | mit Warten auf laufende Expeditionen |
| `protokoll [-f]` | letzte Zeilen von Dienst und Unit |
| `entfernen [--alles]` | Dienst, Unit und Ordner löschen. Ohne `--alles` bleiben die Sicherungen liegen |

`--sofort` wartet nicht: Laufende Expeditionen enden wie bei einer Trennung, Funde bleiben. `--ja` beantwortet Rückfragen.

### 4.7 Aktualisieren und Zurückrollen

0. Platz prüfen: 400 MB und das Vierfache der Datenbank auf der Platte, 400 MB freier Arbeitsspeicher. Auch beim Zurückrollen.
1. Paket entpacken, Prüfsummen vergleichen; überzählige Dateien und Verweise führen zum Abbruch.
2. Sicherung nach `vor-update/`.
3. **Probe:** neue Fassung auf einer Kopie dieser Sicherung und einem freien örtlichen Port: Migration, Startseite samt Dateien, Konto anlegen, Stand speichern und bytegleich zurücklesen, Konflikt, Sicherung.
4. Bis zu 30 Minuten auf einen Moment ohne Expedition warten, ohne jemanden einzuschränken. Kommt er nicht, Leerlaufen (1.10) bis zu zwei Stunden; danach Abbruch ohne Änderung.
5. `vorige` und `aktuell` unteilbar umsetzen, Unit erneuern, neu starten.
6. Meldet sich nicht binnen 30 s genau diese Fassung, von selbst zurück auf die vorige.

Schlägt 0 bis 4 fehl, läuft die alte Fassung unbemerkt weiter. Endet das Skript während des Leerlaufens, auch durch eine getrennte SSH-Verbindung, sind neue Expeditionen spätestens nach einer Minute wieder frei.

Sicherung, Probe und Wiederherstellung laufen als eigenes Werkzeug außerhalb der Unit, also ohne deren Grenzen. Darum stellt das Skript es selbst zurück: `nice 10`, höchstens 256 MB für Objekte, und bei Speichernot trifft es zuerst dieses Werkzeug (`oom_score_adj` 900). Bis zu drei Fassungen bleiben liegen.

**Zurückrollen** geht durch dieselben Schritte und behält alle Daten. Zwei Regeln machen das möglich:

- Datenbankmigrationen ergänzen nur (2.1).
- **Lesen vor Schreiben:** Ein neues Spielstandsformat (`SAVE_VERSION`) wird zuerst in einer Fassung ausgeliefert, die es lesen kann, und erst in der nächsten geschrieben.

Wurde dagegen verstoßen, scheitert die Probe mit Begründung und nichts ändert sich. Eine Sicherung einzuspielen verlöre alles seitdem Gespielte und geschieht nur ausdrücklich.

Das Paket entsteht auf dem Entwicklungsrechner (Linux oder macOS, Node ab 22.16) oder in der CI: `npm ci && npm run paket` legt `paket/eclipse-<bau>.tar.gz` ab (rund 113 MB; entpackt 219 MB, davon 154 MB Node). Auf dem Server wird nichts gebaut und nichts nachgeladen.

**Inhaltssumme:** Der Bau nennt am Ende eine Summe über den Inhalt ohne Bauzeit und vorgepackte Dateien. Derselbe Quellstand ergibt auf jedem Rechner dieselbe; ihre ersten acht Zeichen stehen im Namen des Baus. Am entpackten Paket: `grep -vE '\.(br|gz)$|  \./VERSION$' PRUEFSUMMEN | sha256sum`. Werte wie `VITE_MOVED_TO` gehen in den Bau und damit in die Summe ein.

### 4.8 Sicherung

- Täglich um 4:17 Uhr und vor jeder Aktualisierung über die Sicherungsfunktion von SQLite, im laufenden Betrieb und durch den Dienst selbst. Danach `PRAGMA integrity_check` auf der Kopie, dann gzip. Aufbewahrt: 14 Tage, dazu 8 Wochenstände, 3 vor Aktualisierungen, 3 vor Wechseln des veröffentlichten Inhalts (`vor-inhalt/`).
- War der Dienst um 4:17 Uhr aus, holt er es beim Start nach. Schlägt eine Sicherung fehl, bleiben die alten liegen, der Dienst versucht es stündlich erneut und `eclipse status` meldet es.
- **Knapper Platz:** Sind weniger als 500 MB frei oder belegen Datenbank und Sicherungen mehr als `ECLIPSE_MAX_STORAGE_MB`, nimmt der Dienst keine neuen Konten an, hebt je Konto höchstens 1 MB an Fassungen auf (sonst 4 MB) und behält nur die Sicherungen der letzten drei Tage, eine Wochensicherung und zwei vor Aktualisierungen. Spielstände speichert er weiter.
- Würde eine Sicherung weniger als 200 MB für den übrigen Rechner lassen, unterbleibt sie mit einer Fehlermeldung. Nie wird die letzte brauchbare gelöscht, um Platz für eine neue zu schaffen.
- **Verdacht auf Datenverlust:** Enthält die neue Sicherung mehr als ein Fünftel weniger Konten als die letzte gewöhnliche (`sicherungen/.stand.json`), verdrängt sie nichts. Das gilt so lange, wie Tagessicherungen aufbewahrt werden.
- **Fehlende Datenbank:** Gibt es Sicherungen, aber keine `daten/spiel.db`, startet der Dienst nicht (Status 78) und verweist auf `eclipse wiederherstellen`, statt leer zu beginnen.
- Die Sicherungen liegen auf demselben Rechner. Gegen einen Plattenschaden hilft nur eine Kopie nach außerhalb; der Ordner `sicherungen/taeglich` ist dafür in sich vollständig. Er enthält Passworthashes und gehört verschlüsselt oder unter Verschluss.
- **Wiederherstellen:** `eclipse wiederherstellen <datei>` prüft die Sicherung, hält an, legt die jetzige Datenbank in `daten/` beiseite, setzt ein und startet. Geräte mit neuerem Stand erkennen den Rückschritt daran, dass ihre Fassung größer ist als die des Servers. Das gilt als Konflikt, der Spieler wählt. Neue Fassungen zählen danach ab der Uhrzeit weiter (`meta.rev_floor`), damit keine Nummer zweimal vorkommt. Zusätzlich erhält die Datenbank ein neues Kennzeichen (`meta.line`, im Konto als `line`), das jedes Gerät mit seinem Merkzettel vergleicht: Hat inzwischen ein anderes Gerät gespeichert, sähe der Serverstand sonst wie ein gewöhnlicher Fortschritt aus und verdrängte still den neueren des Geräts. Alle Geräte melden sich neu an, denn eine alte Sicherung würde sonst inzwischen abgemeldete wieder einlassen.

### 4.9 Umzug von der bisherigen Seite

1. Dienst einrichten, Webserver einrichten, selbst ein Konto anlegen und spielen.
2. Repository-Variable `MOVED_TO` auf die neue Adresse setzen und die alte Seite noch einmal veröffentlichen. In Einstellungen, Spielstand erscheint dort „Stand mitnehmen“ (2.4).
3. Die alte Seite stehen lassen. Sie löscht nichts; wer später kommt, kann seinen Stand immer noch mitnehmen.

### 4.10 Entwickeln und prüfen

```sh
npm run build                                     # einmal, damit dist/ da ist
ECLIPSE_HOME=.eclipse.local ECLIPSE_WEB=dist ECLIPSE_ORIGIN=http://localhost:5173 npm run server
npm run dev                                       # reicht /api an den Dienst weiter
```

| Prüfung | Was sie zeigt |
|---|---|
| `tests/server.accounts.test.ts`, `server.saves.test.ts` | echter Dienst, echte Datenbankdatei: Konten, Drosselung, Ursprung, Pfadausbruch, Größen, zwei Geräte, Buchung, Sicherung |
| `tests/server.process.test.ts` | gebauter Dienst als Prozess: `SIGKILL` beim Schreiben, belegter Port, Steuerung |
| `tests/server.limits.test.ts` | knapper Platz, Sicherungen, neue Konten, gleichzeitige Spielstände, Sperre auf Zeit |
| `tests/server.deploy.test.ts` | Skripte unter einem gewöhnlichen Nutzer in einem bewohnten Heimverzeichnis; Vergleich davor und danach. `systemctl` ist ein Stellvertreter |
| `APACHE_ROOT=… npx vitest run tests/server.webserver.test.ts` | Vorlagen gegen ein echtes Apache; ohne eines übersprungen |
| CI „Serverpaket“ (`.github/workflows/serverpaket.yml`) | Bau auf macOS und Linux mit gleicher Inhaltssumme; der macOS-Bau auf einem frischen Linux mit echtem systemd und Apache: einrichten, Grenzen, Abschirmung, aktualisieren, zurückrollen, sichern, 503, entfernen |
| `tests/app.account.test.ts` | Konto und Abgleich im Browserteil gegen den echten Dienst, jeder Fall aus 2.4 |
| `tests/server.mission.test.ts` | echter Dienst über WebSocket: Einladung, Aufbruch, Umzug eines Alleinlaufs, Funde anlegen, Abrechnung im Konto, Abmelden, Anhalten und Neustart |
| `tests/expeditions.test.ts`, `expeditions.line.test.ts` | Mission mit gestellter Uhr, allein und hinter der echten Leitung; Konten nachgebildet (`tests/rooms.memory.ts`) oder Datenbank im Speicher |
| `tests/handover.test.ts`, `join.world.test.ts`, `net.join.test.ts` | Umzug und Beitritt in Simulation und Übertragung, samt gefälschten Übergaben |
| `node e2e/konto.mjs` | fertiger Build im Browser unter `/Eclipse/`, samt Selbstaktualisierung |
| `node e2e/account/auslieferung.mjs` | jede Datei, Zwischenspeicher, Packung, Teilabrufe, Inhaltsregel, Installation, geladene Mengen, Musik, neue Fassung im laufenden Spiel; am Dienst, an `vite preview` und an einem schlichten Dateiserver |
| `node e2e/account.mjs [Bilderordner] [Teile]` | Konto mit dem Finger auf dem Telefon: Formulare, zwei Geräte, Störungen, Verlustpfade, Seite ohne Server (gut 3 Minuten) |
| `node e2e/coop.mjs [--base /Eclipse/]` | Zuflucht, Freunde, Chat, Einladung, Dazukommen mitten in der Mission, je eine Buchung; bis zu fünf Browser am echten Dienst |
| `node e2e/gesamt.mjs` | Konto anlegen, solo spielen, zweites Gerät, gemeinsamer Lauf, Belohnung im Konto, Neustart |

Die beiden letzten starten den Dienst über `e2e/dienst.ts`: derselbe Aufbau, dazu Eingriffe in die Welt, die nur der Elternprozess auslösen kann. Diese Datei gehört nicht zum Paket.

---

## 5. Aufgaben für die Oberfläche

Grundlage: `AppApi.account` (`AccountApi`), `AppEvents.account`. Bis der Dienst steht, liefert `noAccount()` den Status `unavailable`; damit lässt sich alles gegen nachgestellte Zustände bauen. Optik nach `GRAFIKSTIL.md`, Texte duzen, düster, knapp. Fehlertexte kommen fertig in `message`.

### 5.1 Titel und Zugang

| `account.state.status` | Anzeige |
|---|---|
| `checking` | nichts, kein Flackern; nach 1 s „Konto wird geprüft …“ |
| `unavailable` | kein Kontobereich; „Gemeinsam“ gesperrt mit „Der Spielserver ist nicht erreichbar.“ |
| `guest` | Textknopf „Anmelden“. Spielen geht ohne |
| `active` | Name und Abgleichzeichen, führt zum Konto |
| `expired` | „Deine Anmeldung ist abgelaufen. Dein Spielstand liegt auf diesem Gerät.“ mit „Anmelden“ |

„Gemeinsam“ ohne Konto führt zum Anmelden und danach dorthin zurück, eine Einladung (`app.invite`) bleibt dabei erhalten. Erst Konto, dann Charakter, dann Gruppe.

### 5.2 Anmelden und Registrieren

- Ein Fenster mit zwei Reitern, echtes `<form>`. `autocomplete`: `username`, `current-password` beziehungsweise `new-password`, damit Passwortverwalter greifen. `autocapitalize="off"`, `spellcheck="false"`, Schriftgröße mindestens 16 px (sonst zoomt iOS).
- Passwort sichtbar schaltbar. Beim Registrieren nur **ein** Passwortfeld, dafür sichtbar schaltbar und mit Wiederherstellungscode.
- Vor dem Absenden prüfen: `NAME_PATTERN`, Länge nach `LIMITS`. Fehler unter dem Feld, `aria-describedby`, Fokus ins erste fehlerhafte Feld.
- Während der Anfrage Knopf sperren (bis zu einigen Sekunden, wenn mehrere warten). `retryAfter` zählt sichtbar herunter.
- Unter dem Passwortfeld: „Du brauchst keine Mailadresse, nur Name und Passwort. Vergisst du das Passwort, hilft nur dein Wiederherstellungscode.“
- `state.registration === false`: Reiter Registrieren entfällt, Hinweis „Zurzeit kann man keine neuen Konten anlegen.“
- Eingaben nie ins Protokoll, nie in `localStorage`, Feld nach Erfolg leeren.

### 5.3 Wiederherstellungscode

- Nach `register`, `recover` und `newRecoveryCode` ein eigenes Blatt: Code groß in vier Gruppen, „Kopieren“, „Als Datei sichern“. „Du siehst diesen Code nur jetzt.“
- Schließen erst nach dem Haken „Ich habe ihn gesichert“. Weder Escape noch Tippen daneben schließen.
- **Einlösen:** Verweis „Passwort vergessen“ im Anmeldefenster. Felder Name, Code, neues Passwort. Der Code wird ohne Rücksicht auf Leerzeichen, Striche und Groß/Klein angenommen. Danach neuen Code zeigen und sagen, dass alle anderen Geräte abgemeldet sind.

### 5.4 Konto (Einstellungen, neuer Reiter)

- Kopf: Name, Abgleichstand in Worten:

| `sync` | Text |
|---|---|
| `saved` | „Gesichert, vor 2 Minuten“ |
| `pending`, `sending` | „Wird gesichert …“ |
| `offline` | „Nur auf diesem Gerät. Der Server antwortet nicht.“ |
| `conflict` | „Zwei Stände. Wähle einen aus.“ mit Knopf |
| `blocked` | „Der Server nimmt diesen Stand nicht an.“ mit Export |

- Passwort ändern, neuer Wiederherstellungscode, Geräteliste (`devices()`, eigenes hervorgehoben), „Alle anderen abmelden“, ältere Fassungen (`versions()` mit „Zurückholen“, Rückfrage), „Stand dieses Geräts übernehmen“ (`offerLocal()`), Abmelden, Konto löschen.
- **Abmelden** bei `offline` aus `logout()`: „Noch nicht alles ist gesichert. Trotzdem abmelden?“ → `logout(true)`.
- **Löschen:** eigenes Blatt, nennt was verschwindet und was bleibt, verlangt das Passwort, Knopf in Warnfarbe und nicht vorausgewählt.
- Der bisherige Bereich mit Export, Import und örtlichen Sicherungen bleibt. Der Abschnitt „Vermittlungsserver“ in `ui/panels/settings/vault.ts` entfällt.

### 5.5 Entscheidung zwischen zwei Ständen

Ein Blatt für alle drei Arten von `account.state.choice`. Öffnet sich, sobald `choice` gesetzt ist und `screen` nicht `game` ist; im Spiel nur das Abgleichzeichen.

| `kind` | Überschrift | Text | Knöpfe |
|---|---|---|---|
| `adopt` | „Hier liegt schon ein Stand“ | „Du hast hier ohne Konto gespielt. Soll der Stand in dein Konto?“ | „Übernehmen“, „Kontostand behalten“ (nur wenn `server`), „Später“ |
| `transfer` | „Stand von der alten Seite“ | „Soll der mitgebrachte Stand in dein Konto?“ | wie oben |
| `conflict` | „Zwei Spielstände“ | „Auf zwei Geräten wurde weitergespielt. Wähle, welcher Stand gilt. Der andere bleibt 30 Tage erhalten.“ | je Karte „Diesen nehmen“; kein Später |

Zwei gleich große Karten (schmal untereinander) aus `SaveBrief`: Gerät, Zeit, Charaktere mit Klassenzeichen und Level, Spielzeit, Gebiete. Keine Vorauswahl, keine Empfehlung nach Zeit. Schließen eines Konflikts ist erlaubt, der Hinweis bleibt und Räume sind gesperrt. Ist `server` leer, entfällt die zweite Karte.

### 5.6 Gemeinsam spielen

Lobby, Raumcode, Bereitmelden, Raumleitung und Klassensperre gibt es nicht mehr; Ablauf und Oberfläche stehen in `docs/ZUSAMMENSPIEL.md`, die Daten in `SocialApi`. Aus Sicht der Mission gilt:

- **Warten:** `PartyState.run.door` sagt, worauf gewartet wird; `quiet` heißt „sobald keine Gegner mehr in Sicht sind“. Wer wartet (`joining`), bleibt in seiner Zuflucht und kann dort alles tun.
- **Umzug:** Nach `handover` auf `quiet(world)` warten, Welt anhalten, Stand sichern, `handed` setzen, `giveHandover` senden. Bei Erfolg `releaseRun`; `start` kommt über die Leitung. Die alte Sitzung bleibt im Bild, bis `ClientSession.ready`. Bei jedem Fehler `handed` wieder löschen und weiterspielen.
- **`session.role`** ist in Missionen für alle `client`. Niemand führt: Abbrechen heißt in der Gruppe „Mission verlassen“.
- **`draining`:** Band „Der Server startet gleich neu“; allein aufbrechen geht weiter.
- Pause in der Mission: „Die Welt läuft weiter.“ statt Pausenbild.

### 5.7 HUD für vier

- Bis zu drei Gefährten links unter den eigenen Werten, nach Platz sortiert. Bei einem Gefährten bleibt die heutige Leiste. Ab zwei die kurze Form: Klassenzeichen in Platzfarbe, Leben mit Schild, schmaler Ring für die Ultimate, Name. Höchstens 28 px hoch auf dem Telefon.
- Platzfarben: vier unterscheidbare Töne, auch bei Farbschwäche; dazu das Klassenzeichen, nie Farbe allein. Eigene Figur bleibt Gold, `--partner` ist die Farbe eines einzelnen Gefährten. Die Töne sind im Grafikstil festzulegen.
- Zustände: am Boden mit Restzeit (rot, pulsierend, bei reduzierter Bewegung stehend), wird aufgerichtet mit Fortschritt, gefallen, getrennt mit Restzeit, unterwegs.
- Randpfeile je Gefährte, Gefallene zuerst; höchstens drei plus Auftrag, überlappende rücken auseinander.
- Karte und Minikarte: alle Gefährten in Platzfarbe.
- Aufrichten: nächster Gefallener; bei mehreren Helfern schnellerer Balken und „mit {Name}“.
- Zuschauen: „Du begleitest {Name}“, Tippen oder Tab wechselt.
- Ping-Anzeige einmal (zum Server), nicht je Gefährte.
- Zu prüfen auf 667 × 375 mit drei Gefährten, Bossleiste und Auftrag: nichts überdeckt Stick oder Tasten (`ui/hud/space.ts` um die neue Leiste ergänzen).

### 5.8 Ergebnis

- Mehrspielerläufe zeigen die Zusammenfassung des Servers (`app.summary` wie bisher). Bis sie da ist, „Deine Beute wird verrechnet …“, höchstens 10 s, dann „Sie ist in deinem Konto gesichert.“ mit Weiter.
- Noch nicht gesehene Abrechnungen erscheinen beim nächsten Start einmal als Ergebnisbild, nacheinander.
- Zeile je Mitspieler: Zeichen, Name, Schaden, Aufrichtungen.

### 5.9 Abnahme

Tastatur und Bildschirmleser durch jedes Formular; Telefon hoch und quer mit offener Tastatur; jede Kontoaktion einmal mit `offline`, `too_many_requests` und Erfolg; Gruppe mit 1 bis 4 Spielern, auch viermal dieselbe Klasse, Beitritt mitten in der Mission.

---

## 6. Umbau

### 6.1 Reihenfolge

Alle Schritte sind erledigt; die Tabelle zeigt, was worauf aufbaut.

| Schritt | Inhalt | Hängt ab von |
|---|---|---|
| 1 | Simulation: `PARTY` einbinden, Tabelle 3.3, `w.mem.serial`; Test „1 und 2 unverändert“ | – |
| 2 | Dienst: HTTP, Konten, Spielstände, Helfer, Migrationen, Sicherung | – |
| 3 | Räume: `RoomWorld`, `HostLink` mehrfach, WebSocket, Takt, Abrechnung | 2 |
| 4 | Browser: `net/RoomClient.ts`, Konto und Abgleich in `src/app`, Ablage je Konto, Umzug | 2, 3 |
| 5 | Oberfläche nach Abschnitt 5 | Verträge |
| 6 | Betrieb: Paket, Skripte, Probelauf in einem leeren Linux | 2 |
| 7 | Abbau der Direktverbindung | 3–5 |

### 6.2 Bleibt, ändert sich, entfällt

- **Geblieben:** `ClientSession`, `replicate`, die Binärformate aus `protocol`, `validate`, `Transport`, `meta/saving`.
- **Geändert:** `HostLink` hängt an der Welt statt an einer eigenen Sitzung, `App` spricht über `RoomClient` und das Konto, Geschichte und Abrechnung eines Laufs bucht `src/meta/booking.ts` für den Dienst nach denselben Regeln wie Solo. `ws` ist Entwicklungsabhängigkeit und wird eingebündelt.
- **Entfallen:** Direktverbindung zwischen Browsern samt Vermittlung, Weiterleitung und Kopiertext, ihre Tests, ihr Paket und ihre Anleitung. `settings.signalingUrl` bleibt in alten Ständen liegen und wird nicht mehr gelesen. Die Veröffentlichung auf der bisherigen Seite endet nach der letzten Fassung mit Umzugsknopf.

### 6.3 Nachweise vor der ersten Freigabe

- Vier Bots spielen jedes Gebiet bis zum Boss, mit Trennung, Rückkehr, Verlassen und Leitungswechsel.
- Acht volle Räume eine Stunde lang bei `ECLIPSE_CPU_QUOTA`, Takt und Antwortzeiten im Protokoll.
- Zwei Geräte, ein Konto: jeder Fall aus 2.4.
- Absturz (`SIGKILL`) in jeder Phase der Abrechnung: nichts doppelt, nichts verloren.
- Einrichten, Aktualisieren, misslungenes Aktualisieren, Zurückrollen, Wiederherstellen in einem frischen Linux; danach Vergleich, dass außerhalb des eigenen Ordners und der eigenen Unit nichts neu ist (mit Stellvertreter für `systemctl` in `tests/server.deploy.test.ts`; auf dem Zielrechner einmal wiederholen).
- iPhone: vier Helden und 18 Gegner bei gleichmäßiger Bildfolge.
