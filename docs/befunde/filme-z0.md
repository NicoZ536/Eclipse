# Filme, Paket Z0: Grundlage

Stand auf dem Zweig `claude/filme-grundlage`. Auftrag: `filme-auftrag.md`. Anleitung für Z1 bis Z3: `filme-anleitung.md`. Regeln zum gemeinsamen Ansehen: `docs/ZUSAMMENSPIEL.md`, „Gemeinsame Filme“.

## Fertig
- **Gerüst:** neun Kennungen, je Film eine Drehbuchdatei (`src/film/<kennung>.ts`) und eine Schauplatzdatei (`src/render/film/sets/<kennung>.ts`). Beide sind eigene Programmteile und laden erst, wenn der Film ansteht.
- **Freigabe:** `src/film/live.ts`, eine Zeile je Film. Alle neun stehen auf `false`, im Spiel ist also keiner zu sehen. Ein Gerüst lässt sich nicht freigeben, das hält ein Test fest. Z1, Z2 und Z3 können ihre Zeilen unabhängig umstellen; das Zusammenführen dreier solcher Zweige lief in einer Probe ohne Konflikt.
- **Auslöser:** Aufbruch, Ergebnis, Rückkehr und Gespräch in `src/app/chapterFilm.ts`, dazu ein Merker `film_<kennung>` je Spielstand. `s_joren` folgt unmittelbar auf `k_sanctum`.
- **Gemeinsam ansehen:** Beginn, Überspringen und Ende für alle Filme, die mehrere in einer Gruppe zugleich sehen, auch für die vorhandenen und den Anfangsfilm.
- **Nebenbei behoben:** Die Wartetafel „Es geht los“ lag über dem Film zum Aufbruch.

## Entscheidungen
- **Wer zählt:** wer den Film gerade sieht. Eine verdeckte Seite oder ein hochkant gehaltenes Telefon (dort steht der Film still) zählt nicht, sonst könnten die anderen nicht mehr überspringen.
- **Fristen:** 12 s Warten am Anfang, 8 s am Ende. Wer mehr als 8 s nach dem Beginn so weit ist, sieht den Film für sich.
- **Verspätung nach dem Ergebnis:** Jeder verlässt die Auswertung in seinem Tempo. Wer schon wartet, meldet sich bei den anderen mit „Astra wartet mit dem Film auf dich.“
- **Eigene Verbindung weg:** Der Film läuft weiter wie allein. Hatte der Spieler schon zugestimmt, endet er für ihn.
- **Einmal je Spielstand:** Der eigene Merker entscheidet, auch in der Gruppe. Wer `b_woods` schon kennt, steht gleich im Gebiet und wartet dort.
- **Merker nach gemeinsamem Aufbruch:** Er wird erst nach der Mission eingetragen, weil der Spielstand solange dem Server gehört. Wird die Seite vorher geschlossen, kann der Film ein zweites Mal kommen.
- **`h_kater`:** ab dem Sieg über den Hirsch, solange die Sonne schwarz ist. So sehen ihn auch ältere Spielstände, die schon weiter als das zweite Kapitel sind.
- **`j_open`:** nach dem ersten Gespräch mit Jorid im Hof, denn erst danach hängt das Jagdbrett.
- **Ältere Fassungen:** Die Nachricht `film` ist nur ergänzt. Ein Server ohne sie antwortet nicht, dann beginnt der Film nach 2 s wie allein.

## Geprüft
- **Typprüfung** ohne Fehler.
- **Volle Testreihe** vor dem Zusammenführen mit dem Hauptstand: 10 541 Tests grün, 8 übersprungen (waren es schon), 3 rot. Alle drei betrafen Figuren und fielen auf dem Ausgangsstand genauso durch.
  - `fallen_guardian` und `scarecrow/slam` sind mit dem Hauptstand (`c7a67303`) behoben, der hier eingeführt ist. Danach grün: die drei Figurendateien, die Filmtests, `social.party` und `app.test`. Die ganze Reihe lief danach nicht noch einmal.
  - `figures.morning`, `house_steward`: Zwei Ausholstellungen unterscheiden sich um 0,2991 bis 0,2996 statt 0,3. Das schwankt und fällt nur in manchen Läufen durch. An dieser Figur hat sich nichts geändert, es kann also wiederkommen.
- **Zwei echte Fenster** (`node e2e/filme-gemeinsam.mjs --zwei`, Telefon 852×393 mit Finger, PC 1600×900 mit Taste): gemeinsamer Aufbruch mit Film, danach beide im Wald, Merker bei beiden im Spielstand, Zustimmung geben und zurücknehmen, gemeinsames Überspringen (Abstand 0,2 s).
- **Drei echte Fenster** (`--drei`): Warten auf ein langsames Gerät, „1 von 3“, zwei von drei genügen nicht, Abbruch einer Verbindung mitten im Film, gemeinsames Ende ohne Überspringen, Verlassen der Gruppe. Abstände höchstens 0,2 s.
- **Bilder angesehen**, Telefon quer und PC: Warten, „Überspringen: 1 von 3“ vor und nach der eigenen Zustimmung. Der Hinweis steht oben rechts auf dunklem Grund, die Untertitel bleiben frei (im Skript nachgemessen, kleinste Schrift mindestens 13 px). Tippfläche ist das ganze Bild.
- **Kapitelende zu dritt** (`node e2e/kapitelende.mjs`, an die neue Regel angepasst): Cyras Zustimmung allein beendet den Film nicht, beide sehen ihn bis zum Ende, der Mitreisende steht gleich am Feuer, danach geht es gemeinsam weiter.

## Offen
- **Schwankender Test** zu `house_steward`, siehe oben. Gehört zu den Figurenpaketen.
- **Widerspruch bei `c_close`:** Der Auftrag lässt den Nagel ziehen und die Kette fallen. Laut `src/data/story/chain.ts` wächst sie nachts weiter, „solange der Nagel hält“, und das Kapitel bleibt spielbar. Der Lead muss entscheiden, was gilt.
- **Nicht auf echten Telefonen geprüft**, nur in Chromium mit Softwarezeichnung. Ladezeiten und Ruckler sagen dort nichts über echte Geräte.
- **Zwischen `k_sanctum` und `s_joren`** baut sich der zweite Film erst nach dem ersten auf; auf langsamen Geräten steht kurz „Einen Moment …“. Mit dem fertigen Film messen.
- **Nicht im Fenster geprüft:** Seite verdecken, hochkant halten und das Wiederkommen nach einer Trennung; dafür gibt es nur Tests.
- **Z1 bis Z3** wiederholen `filme-gemeinsam.mjs` nach der Freigabe; die Probe nutzt für den Aufbruch noch das Gerüst von `b_woods`.
