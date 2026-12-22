# Gemeinsame Teile von einrichten.sh und eclipse. Wird eingebunden, nicht gestartet.
# Grundsatz: Es gibt genau einen Ordner und eine Unit. Beide tragen eine Kennmarke; ohne sie wird nichts verändert oder gelöscht.
# Beendet wird nur über den Namen der eigenen Unit, nie nach Nutzer, Prozessname oder Port. Kein sudo, keine crontab.
set -euo pipefail
umask 077
EINHEIT=rogue-duo-eclipse.service
MARKE=.rogue-duo-eclipse
UNITDATEI="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user/$EINHEIT"
sagen() { printf '%s\n' "$@"; }
ende() { printf 'Abbruch: %s\n' "$*" >&2; exit 1; }
passt() { [[ $1 =~ ^($2)$ ]]; } # Text, ganzer Ausdruck
frage() { # Text; nur ein ausgeschriebenes „ja“ zählt
  [ "${JA:-0}" = 1 ] && return 0; local a=; printf '%s [ja/nein] ' "$1"; read -r a || true; [ "$a" = ja ]
}
nutzer_pruefen() {
  [ "$(id -u)" != 0 ] || ende 'Nicht als root ausführen. Der Dienst gehört einem gewöhnlichen Nutzer.'
  [ -n "${HOME:-}" ] && [ -d "$HOME" ] || ende 'Kein Heimverzeichnis.'
  [ "$(stat -c %u "$HOME")" = "$(id -u)" ] || ende "Das Heimverzeichnis $HOME gehört einem anderen Nutzer."
  if [ -z "${XDG_RUNTIME_DIR:-}" ] && [ -d "/run/user/$(id -u)" ]; then XDG_RUNTIME_DIR="/run/user/$(id -u)"; export XDG_RUNTIME_DIR; fi
}
ordner_pruefen() { # Pfad: im eigenen Heimverzeichnis, nicht dieses selbst, kein Verweis nach außen, keine Sonderzeichen
  case "$1" in *[!A-Za-z0-9._/-]*|*/../*|*/..|'') ende "Ungeeigneter Ordner: $1" ;; esac
  local heim ziel; heim=$(realpath -e "$HOME"); ziel=$(realpath -m "$1"); [ ! -L "$1" ] || ende "$1 ist ein Verweis."
  case "$ziel" in "$heim"/*) ;; *) ende "$1 liegt nicht im Heimverzeichnis." ;; esac; printf '%s' "$ziel"
}
eigen() { [ -f "$ORDNER/$MARKE" ] && [ ! -L "$ORDNER/$MARKE" ] || ende "$ORDNER wurde nicht von diesem Skript angelegt (Kennmarke fehlt). Nichts verändert."; }
unit_eigen() { [ -f "$UNITDATEI" ] && [ ! -L "$UNITDATEI" ] && grep -qxF "# rogue-duo-eclipse: $ORDNER" "$UNITDATEI"; }
unit_erlaubt() { [ ! -e "$UNITDATEI" ] && [ ! -L "$UNITDATEI" ] || unit_eigen || ende "$UNITDATEI gehört nicht zu $ORDNER. Nichts verändert."; }
dienst() { systemctl --user "$@" 9>&-; } # die Sperre des laufenden Vorgangs nicht vererben
einstellung() { # Schlüssel Vorgabe
  local v; v=$(sed -n "s/^$1=//p" "$ORDNER/einstellungen.env" 2>/dev/null | tail -n 1); printf '%s' "${v:-$2}"
}
# Node der angegebenen Fassung: das mitgelieferte, sonst ein vorhandenes ab 22.16
node_von() {
  local v; v=$(cat "$1/NODE" 2>/dev/null || true); if [ -n "$v" ] && [ -x "$ORDNER/node/$v/node" ]; then printf '%s' "$ORDNER/node/$v/node"; return; fi
  v=$(command -v node || true); [ -n "$v" ] && "$v" -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22&&a!==23||a===22&&b>=16?0:1)' || ende 'Kein brauchbares Node: Das Paket enthält keines, und vorhanden ist keines ab 22.16.'; printf '%s' "$v"
}
platz_pruefen() { # MB Platte, MB Arbeitsspeicher
  local frei speicher; frei=$(df -Pm "$HOME" | awk 'NR==2{print $4}'); [ "$frei" -ge "$1" ] || ende "Zu wenig Platz: $frei MB frei, $1 MB nötig. Nichts wurde verändert."
  speicher=$(awk '/^MemAvailable:/{print int($2/1024)}' /proc/meminfo); [ "$speicher" -ge "$2" ] || ende "Zu wenig freier Arbeitsspeicher: $speicher MB, $2 MB nötig. Nichts wurde verändert."
}
platz_fuer_wechsel() { # Paket entpackt und abgelegt, dazu Sicherung und Kopie der Datenbank für die Probe
  local db; db=$(du -cm "$ORDNER/daten/spiel.db" "$ORDNER/daten/spiel.db-wal" 2>/dev/null | tail -n 1 | cut -f1 || true); platz_pruefen "$((400 + 4 * ${db:-0}))" 400
}
# Läuft außerhalb der Unit, also ohne deren Grenzen. Wird der Speicher knapp, trifft es trotzdem zuerst dieses Werkzeug und keinen anderen Dienst.
werkzeug() { # Fassung Befehl …
  local f=$1 node tage platz; shift; node=$(node_von "$f"); tage=$(einstellung ECLIPSE_BACKUP_DAYS 14); platz=$(einstellung ECLIPSE_MAX_STORAGE_MB 2048)
  (echo 900 > /proc/self/oom_score_adj 2>/dev/null || true; export NODE_NO_WARNINGS=1 ECLIPSE_HOME="$ORDNER" ECLIPSE_BACKUP_DAYS="$tage" ECLIPSE_MAX_STORAGE_MB="$platz"; exec nice -n 10 "$node" --max-old-space-size=256 "$f/server/steuerung.mjs" "$@")
}
paket_pruefen() { # entpackter Ordner: vollständig und unverändert
  [ -f "$1/VERSION" ] && [ -f "$1/PRUEFSUMMEN" ] && [ -f "$1/server/main.mjs" ] && [ -f "$1/web/index.html" ] || ende "$1 ist kein vollständiges Paket."
  grep -qxE '[A-Za-z0-9._-]{4,60}' "$1/VERSION" || ende 'Unlesbare Fassung im Paket.'; [ -z "$(find "$1" -type l -print -quit)" ] || ende 'Das Paket enthält Verweise.'
  (cd "$1" && sha256sum --quiet --strict -c PRUEFSUMMEN) || ende 'Prüfsummen stimmen nicht. Übertrage das Paket erneut.'
  [ "$(cd "$1" && find . -type f ! -name PRUEFSUMMEN | wc -l)" = "$(wc -l < "$1/PRUEFSUMMEN")" ] || ende 'Das Paket enthält Dateien ohne Prüfsumme.'
}
fassung_ablegen() { # entpackter Ordner → fassungen/<bau>; gibt den Pfad aus
  local von=$1 bau ziel v; bau=$(cat "$von/VERSION"); ziel="$ORDNER/fassungen/$bau"; mkdir -p "$ORDNER/fassungen" "$ORDNER/node"
  if [ -f "$von/laufzeit/node" ]; then v=$(cat "$von/NODE"); case "$v" in v[0-9]*) ;; *) ende 'Unlesbare Node-Fassung.' ;; esac
    if [ ! -x "$ORDNER/node/$v/node" ]; then rm -rf "$ORDNER/node/.neu"; mkdir "$ORDNER/node/.neu"; cp "$von/laufzeit/node" "$von/laufzeit/LICENSE" "$ORDNER/node/.neu/"; chmod 700 "$ORDNER/node/.neu/node"; "$ORDNER/node/.neu/node" --version >/dev/null || ende 'Das mitgelieferte Node läuft hier nicht.'; mv -T "$ORDNER/node/.neu" "$ORDNER/node/$v"; fi; fi
  if [ ! -d "$ziel" ]; then rm -rf "$ziel.neu"; mkdir "$ziel.neu"; cp -R "$von/web" "$von/server" "$von/deploy" "$von/VERSION" "$von/PRUEFSUMMEN" "$ziel.neu/"; if [ -f "$von/NODE" ]; then cp "$von/NODE" "$ziel.neu/"; fi; mv -T "$ziel.neu" "$ziel"; fi; printf '%s' "$ziel"
}
verweis() { # Name Fassung: unteilbar umsetzen
  ln -s "fassungen/$(basename "$2")" "$ORDNER/.$1.neu.$$" && mv -Tf "$ORDNER/.$1.neu.$$" "$ORDNER/$1"
}
unit_schreiben() {
  unit_erlaubt; mkdir -p "$(dirname "$UNITDATEI")"; local neu="$UNITDATEI.neu.$$" cpu hoch max; cpu=$(einstellung ECLIPSE_CPU_QUOTA 100%); hoch=$(einstellung ECLIPSE_MEMORY_HIGH 448M); max=$(einstellung ECLIPSE_MEMORY_MAX 576M)
  passt "$cpu" '[0-9]{1,4}%' || ende 'ECLIPSE_CPU_QUOTA braucht die Form 100%.'; passt "$hoch" '[0-9]{1,6}[MG]' && passt "$max" '[0-9]{1,6}[MG]' || ende 'ECLIPSE_MEMORY_HIGH und ECLIPSE_MEMORY_MAX brauchen die Form 448M.'
  sed -e "s|@ORDNER@|$ORDNER|g" -e "s|@CPU@|$cpu|g" -e "s|@HOCH@|$hoch|g" -e "s|@MAX@|$max|g" "$1/deploy/eclipse.service" > "$neu"; mv -f "$neu" "$UNITDATEI"; dienst daemon-reload
}
webserver_schreiben() { # fertige Schnipsel nur im eigenen Ordner; eintragen muss sie der Verwalter
  local port basis; port=$(einstellung ECLIPSE_PORT 8790); basis=$(einstellung ECLIPSE_BASE /); local muster=${basis%/}; muster=${muster//./[.]}; mkdir -p "$ORDNER/webserver"
  local datei; for datei in htaccess htaccess-klein vhost.conf; do sed -e "s|@PORT@|$port|g" -e "s|@MUSTER@|$muster|g" -e "s|@BASIS@|${basis%/}|g" "$1/deploy/webserver/$datei" > "$ORDNER/webserver/$datei"; done
}
erreichbar() { # Fassung Sekunden: wartet, bis genau dieser Dienst antwortet
  local i t; for ((i = 0; i < $2; i++)); do t=$(werkzeug "$1" status --json 2>/dev/null || true); case "$t" in *"\"fassung\":\"$(cat "$1/VERSION")\""*) return 0 ;; esac; sleep 1; done; return 1
}
