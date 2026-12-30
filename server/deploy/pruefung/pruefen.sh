#!/usr/bin/env bash
# Erprobt ein fertiges Paket mit echtem systemd und echtem Apache: einrichten, abschirmen, begrenzen, aktualisieren, zurückrollen, sichern, entfernen.
# NUR für Wegwerfrechner (CI): legt einen Nutzer an, installiert und verändert Apache.   sudo WEGWERFRECHNER=ja pruefen.sh <Paket.tar.gz>
set -uo pipefail
[ "${WEGWERFRECHNER:-}" = ja ] && [ "$(id -u)" = 0 ] || { echo 'Nur als root auf einem Wegwerfrechner, mit WEGWERFRECHNER=ja.' >&2; exit 2; }
PAKET=$(realpath -e "$1") || exit 2; HIER=$(cd "$(dirname "$0")" && pwd -P); WER=spielwirt; HEIM=/home/$WER; EIGEN=$HEIM/eclipse; UNIT=rogue-duo-eclipse.service; HOST=spiel.example.org; PORT=8790; BERICHT=${GITHUB_STEP_SUMMARY:-/dev/null}; FEHLER=0
teil() { printf '\n== %s\n' "$1"; printf '\n### %s\n\n' "$1" >> "$BERICHT"; }
melde() { printf '%s %s\n' "$1" "$2"; printf -- '- %s %s\n' "$1" "$2" >> "$BERICHT"; }
gut() { melde ✅ "$1"; }; schlecht() { melde ❌ "$1"; FEHLER=$((FEHLER + 1)); [ -z "${2:-}" ] || printf '%s\n' "$2" | tail -n 25 | sed 's/^/      /'; }
soll() { if [[ $2 == $3 ]]; then gut "$1: ${2:0:120}"; else schlecht "$1: „${2:0:200}“ statt „$3“"; fi; } # Text, ist, Muster
abbruch() { schlecht "$1" "${2:-}"; als "$EIGEN/bin/eclipse protokoll" 2>&1 | tail -n 40; exit 1; }
# Wie eine frische SSH-Anmeldung dieses Nutzers, aber ohne XDG_RUNTIME_DIR: Das müssen die Skripte selbst finden
als() { sudo -u "$WER" env -i HOME="$HEIM" USER="$WER" LANG=C.UTF-8 PATH=/usr/bin:/bin ECLIPSE_WARTEN=5 ECLIPSE_LEERLAUFEN=5 bash -c "cd; $1"; }
sysd() { sudo -u "$WER" env XDG_RUNTIME_DIR="/run/user/$NR" systemctl --user "$@"; }
eigenschaft() { sysd show "$UNIT" -p "$1" --value; }
hole() { curl -sS --max-time 15 "$@"; }
status() { hole -o /dev/null -w '%{http_code}' "$@"; }
# Alles im Heimverzeichnis außer dem Ordner und der Unit des Spiels
rest() { find "$HEIM" -mindepth 1 -path "$EIGEN" -prune -o -path "$HEIM/pakete" -prune -o -name "$UNIT" -prune -o -path "$HEIM/.config/systemd/user" -prune -o -printf '%M %u %s %T@ %p\n' | sort; find "$HEIM" -path "$EIGEN" -prune -o -path "$HEIM/pakete" -prune -o -type f ! -name "$UNIT" -print0 | sort -z | xargs -0 sha256sum; }

teil 'Vorbereitung'
. /etc/os-release; echo "$PRETTY_NAME, Kern $(uname -r), systemd $(systemctl --version | awk 'NR==1{print $2}')"
useradd -m -s /bin/bash "$WER" && NR=$(id -u "$WER") || exit 2; chmod 711 "$HEIM"
if sudo -u "$WER" sudo -n true 2>/dev/null; then schlecht 'Der Nutzer hat Verwalterrechte'; else gut 'gewöhnlicher Nutzer, kein sudo'; fi
loginctl enable-linger "$WER"; for _ in $(seq 50); do [ -S "/run/user/$NR/bus" ] && break; sleep 0.2; done; [ -S "/run/user/$NR/bus" ] || exit 2
echo "Regler für Nutzerdienste: $(cat "/sys/fs/cgroup/user.slice/user-$NR.slice/user@$NR.service/cgroup.controllers")"
# Ein bewohntes Heimverzeichnis mit einem anderen Dienst, dem nichts geschehen darf
als 'mkdir -p .ssh .config/systemd/user pakete; echo geheim-text > geheim.txt; echo FREMD_GEHEIM=geheim-text > fremd.env; echo "export default 1" > fremd.mjs; echo "{\"geheim\":1}" > fremd.json; echo schluessel > .ssh/id_test; printf "[Service]\nExecStart=/bin/sleep infinity\n[Install]\nWantedBy=default.target\n" > .config/systemd/user/nachbar.service'
sysd daemon-reload; sysd enable --now nachbar.service 2>/dev/null; NACHBAR=$(sysd show nachbar.service -p MainPID --value); soll 'anderer Dienst desselben Nutzers' "$(sysd is-active nachbar.service)" active
install -o "$WER" -m 600 "$PAKET" "$HEIM/pakete/p.tar.gz"; als 'cd pakete && tar xzf p.tar.gz' || exit 2; P=$(find "$HEIM/pakete" -mindepth 1 -maxdepth 1 -type d); BAU=$(cat "$P/VERSION")
als "$P"'/laufzeit/node -e '"'"'const { DatabaseSync } = require("node:sqlite"), d = new DatabaseSync("fremd.db"); d.exec("create table g(t); insert into g values(1)"); d.close()'"'"; VORHER=$(rest)
als "cd $P && sha256sum --quiet --strict -c PRUEFSUMMEN" && gut "Prüfsummen im Paket $BAU stimmen" || schlecht 'Prüfsummen'
soll 'Besitzer und Beigaben im Archiv' "$(tar tvzf "$PAKET" --numeric-owner | awk '$2 != "0/0"' | wc -l) fremde, $(tar tzf "$PAKET" | grep -cE '(^|/)(\._|\.DS_Store|__MACOSX)') Beigaben" '0 fremde, 0 Beigaben'

teil 'Einrichten'
A=$(als "$P/deploy/einrichten.sh --ordner ~/eclipse --port $PORT --basis /Eclipse/ --ursprung https://$HOST --ja" 2>&1) && gut "eingerichtet als $WER, $(printf '%s' "$A" | grep -c 'Der Dienst läuft') x „Der Dienst läuft“" || abbruch 'Einrichtung' "$A"
B=$(als "$P/deploy/einrichten.sh --ja" 2>&1); soll 'zweiter Aufruf ändert nichts' "$B" '*schon eingerichtet*'
U=http://127.0.0.1:$PORT/Eclipse; soll 'Startseite' "$(status "$U/") $(hole "$U/" | grep -c '<title>')" '200 1'; soll 'api/status' "$(hole "$U/api/status")" '{"ok":true*'
KEKS=$(mktemp); konto() { hole "$@" -H "Origin: https://$HOST"; }
R=$(konto -c "$KEKS" -w ' %{http_code}' -H 'Content-Type: application/json' -d '{"name":"Mira","password":"ein-langes-wort-7"}' "$U/api/register"); soll 'Konto anlegen' "${R: -3}" 201; soll 'ohne Ursprung abgewiesen' "$(status -H 'Content-Type: application/json' -d '{}' "$U/api/login")" 403
A=$(als '~/eclipse/bin/eclipse status' 2>&1); soll 'eclipse status' "$A" "*$BAU*Konten          1*"
soll 'lauscht nur örtlich' "$(ss -Hltn "sport = :$PORT" | awk '{print $4}' | paste -sd' ')" "127.0.0.1:$PORT"; soll 'Rechte des Ordners' "$(stat -c %a "$EIGEN") $(stat -c %a "$EIGEN/daten/spiel.db")" '700 600'

teil 'Grenzen des Dienstes'
C=/sys/fs/cgroup$(eigenschaft ControlGroup); H=$(eigenschaft MainPID)
soll 'Rechenzeit cpu.max' "$(cat "$C/cpu.max")" '100000 100000'; soll 'cpu.weight' "$(cat "$C/cpu.weight")" 20; soll 'memory.high' "$(cat "$C/memory.high")" $((448 << 20)); soll 'memory.max' "$(cat "$C/memory.max")" $((576 << 20)); soll 'memory.swap.max' "$(cat "$C/memory.swap.max")" 0; soll 'pids.max' "$(cat "$C/pids.max")" 64
soll 'NoNewPrivs, Seccomp' "$(awk '/^NoNewPrivs|^Seccomp:/{printf "%s ", $2}' "/proc/$H/status")" '1 2 '; soll 'Nice, oom_score_adj' "$(ps -o ni= -p "$H" | tr -d ' ') $(cat "/proc/$H/oom_score_adj")" '10 900'
soll 'eigenes Node aus dem Paket' "$(readlink "/proc/$H/exe")" "$EIGEN/node/v*/node"; echo "Speicher im Leerlauf: $(($(cat "$C/memory.current") >> 20)) MB"
kill -9 "$H"; for _ in $(seq 40); do sleep 0.5; [ "$(status "$U/api/status" 2>/dev/null)" = 200 ] && break; done; soll 'nach Absturz (SIGKILL) von selbst wieder da' "$(status "$U/api/status") Konto $(konto -b "$KEKS" "$U/api/account" | grep -c Mira)" '200 Konto 1'

teil 'Aus dem Dienst heraus'
# Dieselbe Unit, dieselben Schalter, nur main.mjs ist durch den Nachweis ersetzt
als "~/eclipse/bin/eclipse anhalten" >/dev/null 2>&1; als "cd eclipse && cp -R \$(readlink -f aktuell) fassungen/nachweis && ln -sfn fassungen/nachweis aktuell"; install -o "$WER" -m 600 "$HIER/nachweis.mjs" "$EIGEN/fassungen/nachweis/server/main.mjs"
als "echo '{\"heim\":\"$HEIM\",\"nachbar\":$NACHBAR,\"bus\":\"/run/user/$NR/bus\"}' > eclipse/lauf/ziele.json"; sysd start "$UNIT"; for _ in $(seq 60); do [ -f "$EIGEN/lauf/nachweis.json" ] && break; sleep 0.5; done
if [ -f "$EIGEN/lauf/nachweis.json" ]; then
  while IFS=$'\t' read -r ok text; do [ "$ok" = 1 ] && gut "$text" || schlecht "$text"; done < <("$P/laufzeit/node" -e 'for (const o of JSON.parse(require("fs").readFileSync(process.argv[1])).out) { const free = o.group.startsWith("Erlaubt"); console.log(`${o.done === free ? 1 : 0}\t${o.group}: ${o.name}: ${o.done ? "GEHT" : "verwehrt"} ${o.text.replace(/\s+/g, " ")}`); }' "$EIGEN/lauf/nachweis.json")
  # Gegenprobe: Ohne die Schalter gelänge derselbe Versuch, der Test ist also nicht blind
  soll 'Gegenprobe ohne Schalter' "$(als "$P/laufzeit/node -e 'console.log(require(\"node:child_process\").execFileSync(\"/usr/bin/id\", [\"-un\"]).toString().trim(), require(\"node:fs\").readFileSync(\"geheim.txt\", \"utf8\").trim())'")" "$WER geheim-text"
  C=/sys/fs/cgroup$(eigenschaft ControlGroup); als 'touch eclipse/lauf/rechnen'; sleep 1; a=$(awk '/^usage_usec/{print $2}' "$C/cpu.stat"); sleep 4; b=$(awk '/^usage_usec/{print $2}' "$C/cpu.stat"); n=$(((b - a) / 40000)); [ "$n" -ge 70 ] && [ "$n" -le 108 ] && gut "zwei Fäden unter Volllast bekommen zusammen $n % eines Kerns" || schlecht "Rechenzeit unter Volllast: $n % eines Kerns"
  sleep 4; als 'touch eclipse/lauf/fuellen'; hoch=0; for _ in $(seq 60); do m=$(cat "$C/memory.current" 2>/dev/null || echo 0); [ "$m" -gt "$hoch" ] && hoch=$m; sleep 0.25; [ -d "$C" ] || break; done; [ "$hoch" -gt $((400 << 20)) ] && [ "$hoch" -le $((576 << 20)) ] && gut "füllt den Speicher und kommt nie über $((hoch >> 20)) MB" || schlecht "Speicher unter Druck: $((hoch >> 20)) MB"
  echo "Zustand danach: $(eigenschaft ActiveState), Ergebnis $(eigenschaft Result), Neustarts $(eigenschaft NRestarts)"
else schlecht 'Der Nachweis lief nicht' "$(sysd status "$UNIT" --no-pager -n 20 2>&1)"; fi
sysd stop "$UNIT"; rm -f "$EIGEN"/lauf/{ziele.json,nachweis.json,meister.mjs,kind.mjs,fuellen,rechnen,verweis,hart,geholt}; als "cd eclipse && ln -sfn fassungen/$BAU aktuell && rm -rf fassungen/nachweis"; soll 'der andere Dienst lief durch' "$(sysd show nachbar.service -p MainPID --value)" "$NACHBAR"
A=$(als '~/eclipse/bin/eclipse starten' 2>&1); soll 'der echte Dienst läuft wieder' "$A" '*Läuft.*'

teil 'Aktualisieren, zurückrollen, sichern'
neu() { local d=$HEIM/pakete/eclipse-$1; als "cp -R $P $d && echo $1 > $d/VERSION && { $2; } && cd $d && find . -type f ! -name PRUEFSUMMEN -print0 | sort -z | xargs -0 sha256sum > PRUEFSUMMEN && cd .. && tar czf $1.tar.gz eclipse-$1 && rm -rf eclipse-$1"; printf '%s' "$HEIM/pakete/$1.tar.gz"; }
fassung() { cat "$EIGEN/aktuell/VERSION"; }; e() { als "~/eclipse/bin/eclipse $1" 2>&1; }; name() { konto -b "$KEKS" "$U/api/account" | grep -c Mira; }
Z=$(neu fassung-zwei true); A=$(e "aktualisieren $Z"); soll 'aktualisiert, Konto noch da' "$(fassung) $(name)" 'fassung-zwei 1'; [ "$(fassung)" = fassung-zwei ] || printf '%s\n' "$A"
X=$(neu fassung-tot "echo 'process.exit(1)' > $HEIM/pakete/eclipse-fassung-tot/server/main.mjs"); A=$(e "aktualisieren $X"); soll 'defekte Fassung schaltet von selbst zurück' "$(fassung) $(name) $(printf '%s' "$A" | grep -o Zurückgeschaltet)" 'fassung-zwei 1 Zurückgeschaltet'
cp "$Z" "$HEIM/pakete/halb.tar.gz"; truncate -s 40M "$HEIM/pakete/halb.tar.gz"; chown "$WER" "$HEIM/pakete/halb.tar.gz"; e "aktualisieren ~/pakete/halb.tar.gz" >/dev/null; soll 'abgebrochene Übertragung ändert nichts' "$(fassung) $(name)" 'fassung-zwei 1'
A=$(e 'zurueck --ja'); soll 'zurückgerollt, Konto noch da' "$(fassung) $(name)" "$BAU 1"
S=$(e sichern | tail -n 1); soll 'Sicherung' "$S" "$EIGEN/sicherungen/taeglich/*.gz"; R=$(konto -b "$KEKS" -w ' %{http_code}' -H 'Content-Type: application/json' -d '{"password":"ein-langes-wort-7"}' "$U/api/delete-account"); soll 'Konto gelöscht' "${R: -3} $(name)" '204 0'
# Eine Sicherung ließe sonst inzwischen abgemeldete Geräte wieder ein: Alte Anmeldungen enden, das Konto ist nach neuer Anmeldung wieder da
A=$(e "wiederherstellen $S --ja"); soll 'Sicherung eingesetzt, alte Anmeldung endet' "$(printf '%s' "$A" | grep -o Eingesetzt) $(status -b "$KEKS" -H "Origin: https://$HOST" "$U/api/account")" 'Eingesetzt 401'
R=$(konto -c "$KEKS" -w ' %{http_code}' -H 'Content-Type: application/json' -d '{"name":"Mira","password":"ein-langes-wort-7"}' "$U/api/login"); soll 'Konto aus der Sicherung zurück' "${R: -3} $(name)" '200 1'

teil 'Apache davor'
export DEBIAN_FRONTEND=noninteractive; command -v apache2 >/dev/null || { apt-get update -qq; apt-get install -y -qq apache2 >/dev/null; }; apache2 -v | head -n 1
openssl req -x509 -newkey rsa:2048 -nodes -days 2 -subj "/CN=$HOST" -keyout /etc/ssl/private/pruefung.pem -out /etc/ssl/certs/pruefung.pem 2>/dev/null; mkdir -p /srv/haupt; echo Hauptseite > /srv/haupt/index.html; (cd /srv/haupt && exec python3 -m http.server 8099 --bind 127.0.0.1 >/dev/null 2>&1) & HAUPT=$!
# Fremder Servername und innerer Port: Eine Umleitung darf beides nicht verraten
cat > /etc/apache2/sites-available/pruefung.conf <<ENDE
Listen 127.0.0.1:8443
<VirtualHost 127.0.0.1:8443>
ServerName innen.invalid
UseCanonicalName On
SSLEngine on
SSLCertificateFile /etc/ssl/certs/pruefung.pem
SSLCertificateKeyFile /etc/ssl/private/pruefung.pem
$(cat "$EIGEN/webserver/vhost.conf")
RewriteRule ^/(.*)\$ http://127.0.0.1:8099/\$1 [P,L]
</VirtualHost>
ENDE
a2enmod -q ssl rewrite proxy proxy_http proxy_wstunnel; a2dissite -q 000-default 2>/dev/null; a2ensite -q pruefung; A=$(apachectl configtest 2>&1) && gut 'configtest' || abbruch configtest "$A"; printf '# keine weiteren Ports\n' > /etc/apache2/ports.conf; A=$(systemctl restart apache2 2>&1) || abbruch 'Apache startet nicht' "$A $(journalctl -u apache2 -n 15 --no-pager; ss -Hltnp)"
web() { hole -k --resolve "$HOST:8443:127.0.0.1" "$@"; }; W=https://$HOST:8443; for _ in $(seq 20); do web -o /dev/null "$W/" 2>/dev/null && break; sleep 0.5; done
soll 'übrige Seite unberührt' "$(web "$W/")" Hauptseite; soll 'Spiel unter /Eclipse/' "$(web -o /dev/null -w '%{http_code}' "$W/Eclipse/") $(web "$W/Eclipse/" | grep -c '<title>')" '200 1'
D=$(web "$W/Eclipse/" | grep -oE '(src|href)="\./assets/three-[^"]+\.js' | head -n 1 | cut -d/ -f2-); [ -n "$D" ] || D=fehlt; soll 'gepackte Spieldatei' "$(web -o /dev/null -D - -H 'Accept-Encoding: br' "$W/Eclipse/$D" | tr -d '\r' | awk 'NR==1{print $2} tolower($1)=="content-encoding:"{print $2}' | paste -sd' ')" '200 br'
for p in '/Eclipse' '/eclipse' '/ECLIPSE/' '/Eclipse?koop=ABC234'; do q=; case "$p" in *\?*) q="?${p#*\?}" ;; esac; soll "Umleitung $p" "$(web -o /dev/null -D - "$W$p" | tr -d '\r' | awk 'NR==1{print $2} tolower($1)=="location:"{print $2}' | paste -sd' ')" "308 /Eclipse/$q"; done
R=$(web -c "$KEKS" -H "Origin: https://$HOST" -H 'Content-Type: application/json' -w ' %{http_code}' -d '{"name":"Mira","password":"ein-langes-wort-7"}' "$W/Eclipse/api/login"); soll 'Anmelden durch Apache' "${R: -3}" 200; soll 'Konto durch Apache' "$(web -b "$KEKS" "$W/Eclipse/api/account" | grep -c Mira)" 1
wslauf() { web --http1.1 --max-time 4 -o /dev/null -w '%{http_code}' -H 'Connection: Upgrade' -H 'Upgrade: websocket' -H 'Sec-WebSocket-Version: 13' -H 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==' "$@" "$W/Eclipse/api/raum" 2>/dev/null; true; }
soll 'WebSocket ohne Anmeldung' "$(wslauf -H "Origin: https://$HOST")" 401; soll 'WebSocket mit fremdem Ursprung' "$(wslauf -b "$KEKS" -H 'Origin: https://boese.invalid')" 403
r=$(wslauf -b "$KEKS" -H "Origin: https://$HOST"); case "$r" in 101) gut 'WebSocket: 101 durch Apache' ;; 503) if grep -q '"max":0' <<<"$(hole "$U/api/status")"; then gut 'WebSocket erreicht den Dienst; der Raumteil fehlt in diesem Stand noch (503)'; else schlecht 'WebSocket: 503'; fi ;; *) schlecht "WebSocket: $r" ;; esac
e anhalten >/dev/null; soll 'Dienst steht: Spiel 503, übrige Seite geht' "$(web -o /dev/null -w '%{http_code}' "$W/Eclipse/") $(web "$W/")" '503 Hauptseite'
e starten >/dev/null; soll 'gleich nach dem Start wieder da' "$(web -o /dev/null -w '%{http_code}' "$W/Eclipse/")" 200; kill "$HAUPT"

teil 'Entfernen'
A=$(e 'entfernen --ja'); soll 'entfernt, Sicherungen bleiben' "$(ls -A "$EIGEN" | paste -sd' ') $(sysd is-enabled "$UNIT" 2>&1 | head -n 1)" 'sicherungen *'; [ ! -e "$HEIM/.config/systemd/user/$UNIT" ] && gut 'Unit weg' || schlecht 'Unit noch da'; soll 'Port frei' "$(ss -Hltn "sport = :$PORT" | wc -l)" 0
rm -rf "$EIGEN"; A=$(als "$P/deploy/einrichten.sh --port $PORT --basis / --ursprung https://$HOST --ja" 2>&1); soll 'erneut eingerichtet, an der Wurzel' "$(status "http://127.0.0.1:$PORT/")" 200; e 'entfernen --alles --ja' >/dev/null; [ ! -e "$EIGEN" ] && gut 'mit --alles bleibt nichts zurück' || schlecht 'Ordner noch da'
N=$(rest); [ "$N" = "$VORHER" ] && gut 'Heimverzeichnis sonst unverändert' || schlecht 'Heimverzeichnis verändert' "$(diff <(printf '%s' "$VORHER") <(printf '%s' "$N"))"; soll 'der andere Dienst lief die ganze Zeit' "$(sysd show nachbar.service -p MainPID --value)" "$NACHBAR"
printf '\n%s\n' "$([ "$FEHLER" = 0 ] && echo 'Alles in Ordnung.' || echo "$FEHLER Fehler.")" | tee -a "$BERICHT"; [ "$FEHLER" = 0 ]
