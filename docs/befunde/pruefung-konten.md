# Prüfung von Konten, Spielständen und Abrechnung des Spielservers

Geprüft am Kontenteil von 7d23858, danach mit dem Raumteil (3fc5bae) zusammengeführt. Jeder Fund wurde gegen einen selbst gestarteten Dienst mit echter Datenbankdatei nachgestellt und unabhängig gegengeprüft. Die Abläufe stehen als Tests in `tests/server.hardening.test.ts` und `tests/app.account.windows.test.ts`.

## Behoben

| Schwere | Fund | Lösung |
|---|---|---|
| kritisch | Eine gepackte Anfrage von 1,5 KB beendet den Dienst: Zehntausende Objekte mit Zahlen als Schlüssel sprengen den Speicher des Helferfadens. Nach fünf Abstürzen in fünf Minuten startet systemd nicht mehr | Werte und solche Schlüssel werden am Rohtext gezählt, bevor etwas aufgebaut wird |
| kritisch | Zwei Stände mit je 25 000 Charakteren (560 KB) halten den Helferfaden 15,9 s an, für alle Spieler | linearer Vergleich, höchstens 100 Charaktere je Stand; jetzt 67 ms |
| hoch | Zwei Fenster, zwei Konten: Das ältere Fenster überschreibt still den Stand des inzwischen angemeldeten Kontos | jede Hülle trägt ihr Konto; der Server weist fremde ab, Kontoaktionen prüfen die Anmeldung vorher |
| mittel | Wer einen Namen kennt, sperrt dessen Besitzer mit wenigen Fehlversuchen aus, beim Anmelden und beim Wiederherstellungscode | Wartezeit je Name **und** Adresse, 60 Fehler je Stunde und Name über alle fremden Adressen, keine Namensgrenze beim Code |
| mittel | Nach dem Zurückspielen einer Sicherung werden Fassungsnummern neu vergeben; ein Gerät hält einen fremden Stand für seinen | `rev_floor`: neue Fassungen zählen ab der Uhrzeit; Anmeldungen aus der Sicherung enden |
| mittel | Übernehmen eines Gast- oder Umzugsstands verwirft noch nicht übertragenen Fortschritt oder den mitgebrachten Stand | Offenes geht vorher als Fassung ins Konto; die Auswahl bleibt, wenn ein anderes Gerät dazwischenkommt |
| mittel | Abmelden mitten in der Expedition verliert Beute trotz gegenteiliger Zusage | Die Reise wird vorher abgerechnet |
| mittel | Verlorene Bestätigung führt zum Konflikt mit dem eigenen Stand; ein gescheitertes Laden zeigt ein leeres Konto als „Gesichert“ | gemerkte Summen des Gesendeten; der Abgleich gilt erst nach dem Laden |
| mittel | Konto anderswo gelöscht oder Antwort auf das Löschen verloren: Der örtliche Stand ist unerreichbar | wird dem neuen Konto gleichen Namens angeboten, sonst als Gaststand behalten |
| niedrig | Eine gescheiterte Buchung verliert den Endstand des Laufs | Der Endstand wird zuerst festgehalten und bei `GET account` oder beim Start nachgebucht |
| niedrig | Toter Helferfaden: Der Dienst hängt 45 s statt neu zu starten | Aufträge werden sofort abgelehnt |
| niedrig | Unpackbare Stände belegen je Konto zweistellige MB; gebrochene Formatnummer ergibt 500; vier kleinere Fälle im Abgleich | 4 MB je Konto, 422, siehe Tests |

## Standgehalten

- Anmeldung: Zeitverhalten und Texte bei unbekannten Namen, erfundenes `X-Forwarded-For`, Ursprungsprüfung samt `null`, WebSocket ohne Sitzung, Pfadausbruch und Umleitung nach außen, halbe und riesige Anfragen, Packbomben, keine Geheimnisse im Protokoll.
- Spielstände: 66 Abbrüche mit `kill -9` unter Last, 2086 bestätigte Fassungen, keine verloren, `integrity_check` in Ordnung.
- Abrechnung: kein doppeltes und kein fremdes Buchen bei gleichzeitigen, wiederholten und vertauschten Aufrufen.
- Abgleich: rund 300 Zufallsläufe mit drei Geräten, zwei Fenstern, zwei Konten und gestörtem Netz ohne verlorenen oder vertauschten Fortschritt.

## Offen

- Verteiltes Raten von vielen Adressen kann den Besitzer an einer **neuen** Adresse bis zu einer Stunde aufhalten. Gewohnte Adressen und der Wiederherstellungscode kommen durch.
- `endedAt` trägt bei gestaffeltem Verlassen die Zeit des ersten Mitspielers. Nichts zeigt den Wert an; eine Lösung braucht eine Spalte `booked_at`.
- Solo-Fortschritt bleibt in den Grenzen von `repairProfile` fälschbar (SERVER.md 2.7, bewusst).
- Nicht geprüft: echter Webserver davor (Test wird ohne Apache übersprungen), Safari und iPhone, Räume.
