# Veröffentlichung und Koop-Infrastruktur

> Wird abgelöst: Das Spiel zieht auf einen eigenen Server mit Konten um, siehe `SERVER.md`. Neue Stände erscheinen nur noch dort. Die Abschnitte unten beschreiben die Direktverbindung, bis der Umbau zusammengeführt ist.

## Alte Seite: GitHub Pages
`.github/workflows/pages.yml` läuft nicht mehr von selbst. Die Seite bleibt auf ihrem letzten Stand erreichbar, damit Spielstände in den Einstellungen über „Als Datei sichern“ mitgenommen werden können.

Der Build nutzt relative Pfade und läuft auch auf jedem anderen statischen Hoster.

## Koop: was wofür nötig ist
Pages liefert nur Dateien aus. Zwei Spieler brauchen zusätzlich:

| Baustein | Aufgabe | Nötig? | Voreinstellung |
|---|---|---|---|
| Signalisierung | tauscht beim Verbindungsaufbau wenige Kilobyte aus | ja, für Einladungscodes | öffentlicher PeerJS-Dienst `wss://0.peerjs.com/peerjs` |
| STUN | ermittelt die eigene öffentliche Adresse | ja, außer im selben Netz | Google und Cloudflare, kostenlos |
| TURN | leitet Daten weiter, wenn keine Direktverbindung möglich ist (manche Mobilfunk- und Firmennetze) | je nach Netz | keiner |

Spieldaten laufen direkt zwischen den Spielern (WebRTC), nie über den Signalisierungsserver. Ohne jeden Server geht **„Verbinden per Kopiertext“** in der Lobby. Der Solo-Modus braucht nichts davon.

Der öffentliche PeerJS-Dienst ist ein kostenloses Gemeinschaftsangebot ohne Verfügbarkeitszusage. Für verlässlichen Betrieb einen eigenen Server verwenden:

### Eigener Signalisierungsserver
`server/` ist ein eigenständiges Node-Paket mit einer Abhängigkeit (`ws`).
- Lokal: `npm run signal`, im Spiel unter Einstellungen → Signalisierungsserver `ws://<rechner>:9000/peerjs` eintragen.
- Produktiv: auf einem Dienst, der dauerhafte Node-Prozesse mit WebSockets erlaubt (z. B. Render, Fly.io, Railway oder ein eigener Server hinter Caddy/nginx mit TLS). Startbefehl `npm ci --omit=dev && npm start` im Ordner `server`, Port über `PORT`. Reine Funktions-Hoster ohne WebSocket-Server eignen sich nicht.
- Pages läuft über HTTPS, der Server muss daher per `wss://` erreichbar sein.
- Adresse als Repository-**Variable** `SIGNALING_URL` hinterlegen (`wss://…/peerjs`), sie wird beim Build übernommen.

| Umgebungsvariable (Server) | Bedeutung |
|---|---|
| `PORT` | Port, Standard 9000 |
| `ALLOWED_ORIGINS` | erlaubte Seiten, z. B. `https://nicoz536.github.io` |
| `MAX_CLIENTS` | Höchstzahl gleichzeitiger Verbindungen, Standard 2000 |
| `TRUST_PROXY` | Anzahl der Proxys vor dem Server, Standard 0. Hinter einem eigenen Caddy oder nginx `1`; bei Hostern wie Render oder Fly.io die Zahl der Einträge, die deren Proxys an `X-Forwarded-For` anhängen (steht in deren Dokumentation). Bleibt der Wert hinter einem Proxy 0, teilen sich alle Spieler das Limit von 30 Verbindungen je Adresse; ist er zu hoch, lässt sich das Limit mit einem gefälschten Kopf umgehen. |
| `TURN_URLS`, `TURN_SECRET` | coturn-Adressen und `static-auth-secret`; der Server gibt daraus sechs Stunden gültige Zugänge aus. Das Geheimnis bleibt auf dem Server. |

### Relay ohne eigenen Server
Die Repository-**Variable** `RELAY_URL` enthält eine `https://`-Adresse, die TURN-Zugänge als JSON liefert (Liste oder `{ iceServers }`), zum Beispiel von Metered: `https://<name>.metered.live/api/v1/turn/credentials?apiKey=<Schlüssel>`. Dort nur den für den Browser gedachten `apiKey` eines einzelnen Zugangs eintragen, nie den `secretKey` des Kontos: Der Wert steht lesbar in der veröffentlichten Seite. Ist die Variable leer oder der Dienst gestört, bleibt es bei der Direktverbindung (`src/net/relay.ts`).

Zugangsdaten gehören nur in die Umgebungsvariablen des Servers, nie in dieses Repository.

## Architektur und Anbieterwechsel
Host-autoritativ: Der Einladende rechnet, der Gast sendet Eingaben und sagt seine Figur lokal voraus. Austauschpunkte sind `Transport` (`src/net/transport.ts`) und `Signaling` (`src/net/signaling.ts`); Simulation, Replikation und UI kennen nur diese Schnittstellen.

**Schutz vor Manipulation:** Treffer, Schaden, Beute und Bosse rechnet nur der Host; Charakterwerte und Eingaben des Gasts werden begrenzt (`validate.ts`), Nachrichten mengenmäßig gedrosselt. Der Host selbst ist vertrauenswürdig vorausgesetzt, da es keinen Spielserver gibt.

**Bekannte Grenzen:** Legt der Host das iPhone weg oder wechselt die App, pausiert iOS die Seite, für den Gast steht das Spiel bis zur Rückkehr. Bleibt der Host länger als 60 Sekunden weg, endet das Duo.

**Einladung und Messenger:** Beim Verschicken des Links hält iOS die Seite des Hosts an oder verwirft sie.
- Nach dem Neuladen öffnet der Host denselben Raum unter demselben Code wieder (`src/net/room.ts`): Code, Zugang zum Vermittlungsserver und Platz des Gasts liegen je Tab in `sessionStorage`, gelten bis 30 Minuten nach dem letzten Lebenszeichen und werden beim Verlassen des Raums gelöscht. Die gemeinsame Welt selbst übersteht das Neuladen nicht.
- Der Gast wählt etwa drei Minuten lang von selbst erneut, solange niemand antwortet; nach einer Ablehnung nicht.

**Kopiertext:** Der Gast hält seinen Router bis zu 10 Minuten offen, indem er die Adressen des Hosts alle 5 s neu anbietet. Eine stehende Verbindung übersteht Pausen unter einer Minute; reißt sie ganz, braucht es einen neuen Text. Lädt eine der beiden Seiten vor dem Verbinden neu, ist der Text verloren.

## Prüfen
`node e2e/coop.mjs` startet zwei echte Browser gegen den eigenen Server (darunter: Host lädt neu, während der Gast schon wartet), mit `--peerserver` gegen die Software des öffentlichen Dienstes.
