# Spielstandabgleich mit einem Server: was das Speicherformat verlangt

Zusammengetragen von Paket D am Code von 4c98dda. „Empfehlung" ist als solche gekennzeichnet.

## A. Größte Risiken für Datenverlust
- Nie ein leeres Profil hochladen. `load()` liefert auch bei Lesefehlern `newProfile()`; dann ist `report.source === 'new'`. Bei `backup` oder `repaired` nicht ungefragt über den Serverstand schreiben.
- Neue Adresse = leerer Browserspeicher. Vor dem Umzug braucht es einen Weg per Export/Import, die alte Seite bleibt so lange erreichbar.
- Die lokale Ablage ist nicht nach Konto getrennt (IndexedDB `rogue-duo-eclipse`, localStorage `rogue-duo-eclipse:`). Ein zweites Konto am selben Gerät würde den Stand des ersten hochladen. Schlüssel je Konto oder Besitzervermerk außerhalb von `data`; den ersten lokalen Stand nur nach Rückfrage übernehmen.
- Kommt ein Serverstand herein, den laufenden lokalen vorher sichern (`importText(text, current)`, Fach `beforeImport`).

## B. Versionen und Reihenfolge
- `rev` = max(rev + 1, Uhrzeit des Geräts), nur innerhalb eines Geräts verlässlich; Export hat `rev` 0. `savedAt` und `updatedAt` sind Geräteuhr.
- Empfehlung: Serverzähler je Konto. Der Client schickt die Basisversion mit, bei Abweichung 409, beide Stände behalten, der Spieler wählt. Nicht „neuester gewinnt".
- `version` (SAVE_VERSION) ist die Formatversion. Höher als bekannt: ablehnen (`NewerSaveError`), nie zurückstufen oder überschreiben.
- Server vor oder zugleich mit dem Client ausliefern. Der Server legt die Hülle am besten unverändert ab und migriert nur beim Rechnen, sonst können ältere offene Tabs den Stand nicht mehr laden.

## C. Prüfsumme
- cyrb53 über den String `data`, wie er in der Hülle steht; Hülle als Text speichern, nicht neu serialisieren.
- Erkennt Übertragungsfehler, keine Manipulation. Taugt nicht für „gleicher Inhalt?" (`updatedAt` steckt in `data`); `save.ts` vergleicht dafür mit `updatedAt: 0`.

## D. Migration und Prüfung (`restoreRaw` = migrate + repairProfile)
- Der Server muss zuerst `src/sim/content.ts` laden, sonst wirft `restoreRaw` („Region unbekannt: woods").
- MIGRATIONS-Schritte nie ändern, nur anhängen. Unbekannte Felder bleiben erhalten, auch auf dem Server.
- Client und Server brauchen dieselben Spieldaten: `repairItem` zieht Legendäre auf den Würfelbereich des jeweiligen Codes.
- Unlesbares wird entfernt und in `issues` gemeldet; bei nicht leerem `issues` das Original aufheben.
- `repairProfile` begrenzt Wertebereiche, belegt keine Herkunft: Solo-Stände bleiben fälschbar. Das Setup für Räume per `buildSetup` aus dem gespeicherten Stand bilden, nicht vom Client übernehmen.

## E. Was nie rückwärts laufen darf
- Je Charakter: Level, `stats`-Zähler. Im Profil: Gebäudestufen, `story.bosses`, freigeschaltete Regionen und Grade, `goals`, `lore`.
- Darf sinken: Ressourcen, `xp`, Talente und Attribute, Gelübde, `failed_*`-Flags, Charakterzahl.
- Nur als Warnsignal nutzen. Nie feldweise zusammenführen (verdoppelt Ressourcen, holt Gelöschtes zurück), immer ganze Stände.

## F. Laufabrechnung
- `applyRunResult` ist nicht wiederholbar. Der Server braucht eine Laufkennung; Abrechnung und Kennung in einer Transaktion.
- `saveNow()` verrechnet beim Verdecken der Seite einen beendeten Lauf vorab in einer Kopie, später folgt die reguläre Abrechnung. Beide Stände kämen an.
- Schreibt der Server nach einem Mehrspielerlauf, muss der Client diese Version übernehmen, bevor er wieder speichert.
- Die Erstsieg-Beute ist zufällig (`metaRng`); nur eine Seite darf sie würfeln.

## G. Übertragung
- Sechs volle Charaktere sind rund 296 KB; `fetch` mit `keepalive` und `sendBeacon` enden bei 64 KB. Zuerst lokal speichern, Vermerk „nicht hochgeladen", beim nächsten Start nachholen.
- Gedrosselt, höchstens ein Vorgang, der neueste wartende Stand gewinnt (Muster `lanes` in save.ts). Serverfehler dürfen lokales Speichern nie verhindern.

## H. Sonstiges
- `settings` steckt im Profil und ist teils gerätegebunden. Empfehlung: Einstellungen des Geräts behalten.
- Auf dem Server mehrere ältere Fassungen aufheben (lokal gestaffelt 10 Minuten, 1 Stunde, 1 Tag).
- Name und Passwort nie in Profil, Hülle oder Export.
