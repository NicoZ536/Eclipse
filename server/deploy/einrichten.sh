#!/usr/bin/env bash
# Richtet den Spielserver unter dem angemeldeten Nutzer ein: ein Ordner, eine Nutzer-Unit, sonst nichts.
#   ./einrichten.sh [--ordner ~/eclipse] [--port 8790] [--basis /Eclipse/] [--ursprung https://spiel.example.org] [--ja]
HIER=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P); . "$HIER/gemeinsam.sh"; PAKET=$(dirname "$HIER")
ORDNER="$HOME/eclipse"; PORT=; BASIS=; URSPRUNG=; JA=0
while [ $# -gt 0 ]; do case "$1" in --ordner) ORDNER=$2; shift 2 ;; --port) PORT=$2; shift 2 ;; --basis) BASIS=$2; shift 2 ;; --ursprung) URSPRUNG=$2; shift 2 ;; --ja) JA=1; shift ;; *) ende "Unbekannte Angabe: $1" ;; esac; done
nutzer_pruefen; ORDNER=$(ordner_pruefen "$ORDNER")

# ---- Erst alles prüfen, dann anlegen
if [ -e "$ORDNER/$MARKE" ]; then ende "In $ORDNER ist der Dienst schon eingerichtet. Zum Aktualisieren: $ORDNER/bin/eclipse aktualisieren <Paket>"; fi
[ ! -e "$ORDNER" ] || [ -z "$(ls -A "$ORDNER")" ] || ende "$ORDNER ist nicht leer. Wähle mit --ordner einen anderen."
unit_erlaubt; [ ! -e "$UNITDATEI" ] || ende "$UNITDATEI ist noch vorhanden. Entferne zuerst die alte Einrichtung."
case "$(uname -s)-$(uname -m)" in Linux-x86_64|Linux-aarch64) ;; *) ende 'Nur für Linux auf x86_64 oder arm64.' ;; esac
paket_pruefen "$PAKET"; dienst show-environment >/dev/null 2>&1 || ende 'Die Dienste dieses Nutzers sind nicht erreichbar (systemctl --user). Melde dich direkt als dieser Nutzer an, nicht über su.'
platz_pruefen 700 700
lesen() { [ "$JA" = 0 ] || ende "Es fehlt die Angabe $2."; local a=; printf '%s%s: ' "$1" "${3:+ [$3]}" >&2; read -r a || true; printf '%s' "${a:-$3}"; }
[ -n "$URSPRUNG" ] || URSPRUNG=$(lesen 'Adresse der Webseite, ohne Unterpfad (https://…)' --ursprung ''); [ -n "$BASIS" ] || BASIS=$(lesen 'Unterpfad des Spiels' --basis /Eclipse/); [ -n "$PORT" ] || { if [ "$JA" = 1 ]; then PORT=8790; else PORT=$(lesen 'Örtlicher Port' --port 8790); fi; }
passt "$URSPRUNG" 'https://[A-Za-z0-9.-]+(:[0-9]+)?(,https://[A-Za-z0-9.-]+(:[0-9]+)?)*' || ende 'Die Adresse braucht die Form https://spiel.example.org, ohne Unterpfad.'
passt "$BASIS" '/([A-Za-z0-9._~-]+/?)*' || ende 'Der Unterpfad braucht die Form /Eclipse/.'; case "$BASIS" in */) ;; *) BASIS="$BASIS/" ;; esac
passt "$PORT" '[0-9]{4,5}' && [ "$PORT" -ge 1024 ] && [ "$PORT" -le 65535 ] || ende 'Der Port liegt zwischen 1024 und 65535.'
if (exec 3<>"/dev/tcp/127.0.0.1/$PORT") 2>/dev/null; then ende "Port $PORT ist belegt. Wähle mit --port einen anderen. Nichts wurde verändert."; fi
sagen "Ordner:      $ORDNER" "Unit:        $UNITDATEI" "Erreichbar:  ${URSPRUNG%%,*}$BASIS  ->  127.0.0.1:$PORT"
frage 'Anlegen und starten?' || ende 'Nichts wurde verändert.'

# ---- Anlegen
# Scheitert es vor dem Start, bleibt nichts zurück.
FERTIG=0; trap '[ "$FERTIG" = 1 ] || { cd /; if unit_eigen; then dienst disable "$EINHEIT" >/dev/null 2>&1 || true; rm -f -- "$UNITDATEI"; dienst daemon-reload || true; fi; rm -rf --one-file-system -- "${ORDNER:?}"; echo "Alles wieder entfernt." >&2; }' EXIT
mkdir -p "$ORDNER"; chmod 700 "$ORDNER"; printf 'Dieser Ordner gehört ganz dem Spielserver. „bin/eclipse entfernen“ löscht ihn.\n' > "$ORDNER/$MARKE"
for d in bin daten sicherungen logs lauf; do mkdir -p "$ORDNER/$d"; done
cat > "$ORDNER/einstellungen.env" <<ENDE
# Nach Änderungen: $ORDNER/bin/eclipse einstellen
# örtlicher Port; der Dienst lauscht nur auf 127.0.0.1
ECLIPSE_PORT=$PORT
# Unterpfad der Webseite
ECLIPSE_BASE=$BASIS
# erlaubte Ursprünge, mit Komma getrennt
ECLIPSE_ORIGIN=$URSPRUNG
# open oder closed: neue Konten
ECLIPSE_REGISTRATION=open
# höchstens so viele neue Konten in 24 Stunden
ECLIPSE_NEW_ACCOUNTS_PER_DAY=100
# gleichzeitige Räume zu je vier Spielern
ECLIPSE_MAX_ROOMS=4
# davon höchstens so viele von einem Anschluss
ECLIPSE_ROOMS_PER_ADDRESS=2
# Tagessicherungen
ECLIPSE_BACKUP_DAYS=14
# Datenbank und Sicherungen zusammen in MB; darüber gibt es keine neuen Konten und weniger ältere Fassungen
ECLIPSE_MAX_STORAGE_MB=2048
# eigene Weiterleiter vor dem Dienst
ECLIPSE_PROXIES=1
# Grenzen für systemd (100% = ein Kern) und Speicher des Hauptfadens in MB
ECLIPSE_CPU_QUOTA=100%
ECLIPSE_MEMORY_HIGH=448M
ECLIPSE_MEMORY_MAX=576M
ECLIPSE_HEAP_MB=256
ENDE
F=$(fassung_ablegen "$PAKET"); verweis aktuell "$F"; cp "$F/deploy/start" "$ORDNER/bin/start"; ln -s ../aktuell/deploy/eclipse "$ORDNER/bin/eclipse"; chmod 700 "$ORDNER/bin/start" "$F/deploy/eclipse"
sagen 'Selbstprüfung …'; werkzeug "$F" probe "$F/web" || ende 'Die Selbstprüfung schlug fehl.'
webserver_schreiben "$F"; unit_schreiben "$F"; dienst enable "$EINHEIT" >/dev/null 2>&1 || ende 'Die Unit ließ sich nicht einschalten.'; FERTIG=1; dienst start "$EINHEIT" || true
erreichbar "$F" 30 || ende "Der Dienst antwortet nicht. Ursache: $ORDNER/bin/eclipse protokoll"
sagen '' 'Der Dienst läuft.'; if [ "$(loginctl show-user "$(id -un)" -p Linger --value 2>/dev/null || true)" != yes ]; then sagen '' 'ACHTUNG: Ohne „linger“ endet er mit deiner Abmeldung und startet nicht mit dem Rechner. Einmalig:' "  loginctl enable-linger $(id -un)     (verlangt das ein Passwort, führt es der Verwalter aus)"; fi
sagen '' 'Jetzt fehlt nur der Webserver davor. Fertige Vorlagen, eine genügt; wie, steht jeweils im Kopf:' "  $ORDNER/webserver/vhost.conf  in den vHost der Webseite (Verwalter)" "  $ORDNER/webserver/htaccess    als .htaccess in den Ordner ${BASIS} der Webseite" '' "Steuerung: $ORDNER/bin/eclipse"
