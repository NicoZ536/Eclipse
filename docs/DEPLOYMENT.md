# Veröffentlichung und Koop-Infrastruktur

## Spiel: GitHub Pages
1. Repository → Settings → Pages → *Source*: **GitHub Actions** (einmalig).
2. Jeder Push auf `main` baut, testet und veröffentlicht (`.github/workflows/pages.yml`).
3. Adresse: `https://nicoz536.github.io/Eclipse/`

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

### TURN-Zugangsdienst (Cloudflare Worker)
`server/turn/worker.mjs` gibt der eigenen Seite sechs Stunden gültige Relay-Zugänge und hält den dauerhaften Schlüssel geheim. In Cloudflare unter Workers & Pages dieses Repository importieren, Root directory `/server/turn`, Name `eclipse-turn`, Build command leer, Deploy command `npx wrangler deploy`. Danach `TURN_KEY_ID` und `TURN_KEY_TOKEN` als Geheimnisse (Secret) hinterlegen; die erlaubte Seite steht in `server/turn/wrangler.jsonc`. Geprüft mit nachgestellten Antworten (`tests/turn.worker.test.ts`), noch nicht gegen den echten Dienst; der Anschluss im Spiel folgt.

Zugangsdaten gehören nur in die Umgebungsvariablen des Servers, nie in dieses Repository.

## Architektur und Anbieterwechsel
Host-autoritativ: Der Einladende rechnet, der Gast sendet Eingaben und sagt seine Figur lokal voraus. Austauschpunkte sind `Transport` (`src/net/transport.ts`) und `Signaling` (`src/net/signaling.ts`); Simulation, Replikation und UI kennen nur diese Schnittstellen.

**Schutz vor Manipulation:** Treffer, Schaden, Beute und Bosse rechnet nur der Host; Charakterwerte und Eingaben des Gasts werden begrenzt (`validate.ts`), Nachrichten mengenmäßig gedrosselt. Der Host selbst ist vertrauenswürdig vorausgesetzt, da es keinen Spielserver gibt.

**Bekannte Grenzen:** Legt der Host das iPhone weg oder wechselt die App, pausiert iOS die Seite, für den Gast steht das Spiel bis zur Rückkehr. Bleibt der Host länger als 60 Sekunden weg, endet das Duo.

## Prüfen
`node e2e/coop.mjs` startet zwei echte Browser gegen den eigenen Server, mit `--peerserver` gegen die Software des öffentlichen Dienstes.
