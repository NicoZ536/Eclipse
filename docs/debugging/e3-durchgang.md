# E3: Ein Durchgang vom leeren Projekt bis zu den Spielern

Der ganze Weg am Stück, nur mit Maus und Tastatur, im fertigen Bau hinter einem eigenen örtlichen Dienst. Teil 1 taugt als Anleitung: Alle Namen stehen so auf den Knöpfen.

## 1. Der Weg

Strg+P sucht alles: Fenster, Vorlagen und eigene Dinge. F1 öffnet die Startseite, Strg+S speichert, Strg+Z nimmt zurück. Beides gilt auch, während das Spiel läuft.

### Bauen

1. **Gebiet.** Startseite › *Neues Gebiet* › *Neues Gebiet* › Vorlage *Weg mit Lichtungen* › Name › Eingabetaste. Die Karte liegt gleich zum Zeichnen da: links *Raum*, *Weg*, *Boden*, *Auswählen*. Den letzten Raum anklicken, *Art* auf *Bossarena* stellen, *Fertig gezeichnet*. Unter *Reisekarte* den roten Anstecker ziehen, unter *Musik wie* ein Stück wählen.
2. **Gegner und Boss.** Im Gebiet *Neuer Gegner …* (etwa *Wächter*) und *Neuer Boss …* (etwa *Boss mit zwei Phasen*). Beide leben sofort hier. Name, Aussehen und *Leben* stehen rechts in *Kampf und Figuren*.
3. **Eigener Angriff.** Am Boss Reiter *Angriffe* › *Öffnen und bearbeiten*. Name und Schaden ändern. *Klang beim Wirken*: „Glocke“ tippen, *Anhören*, wählen. *Neue Bewegung …* (das Plus neben *Bewegung*) kopiert die bisherige und öffnet sie an der richtigen Figur: Haltung anklicken, Gelenk ziehen.
4. **Effekt.** Startseite › *Effekt gestalten* › Vorlage *Zauber* › Farbe ändern › *An Fähigkeit …* › eigene Fähigkeit (steht oben unter *Eigene*) › *Einsetzen*.
5. **Gegenstand.** Strg+P „Ring anlegen“, Name, unter *Werte* *Wert* hinzufügen. Dann am Boss Reiter *Beute* › *Fund* › Ring wählen, *Chance* 100.
6. **Auftrag.** Startseite › *Auftrag schreiben* › *Neuer Auftrag* › *Leer* › Name. Erster Schritt *Sprechen*: bei *Mit wem* und *Gespräch* einen neuen Namen tippen und *Neuer Bewohner* oder *Neues Gespräch* anklicken, der Pfeil daneben öffnet es. Mit dem Plus zwischen den Schritten *Besiegen* einfügen, *Wo* nennt die Räume der eigenen Karte. Oben *Name, Gebiet, Bedingungen, Lohn* aufklappen und *Lohn* › *Etwas geben*.
7. **Film.** Startseite › *Szene filmen* › *Auftritt eines Bosses* › Raum wählen › *Film anlegen*. Texte und Kamera je Karte ändern. *Wann läuft er?* › *an einer Stelle in*: Gebiet und Raum des Drehorts stehen schon da. Wer es genauer braucht: *Genau*, Figur anklicken, Pfeile ziehen; *Eigene* richtet sie nach der Figur.
8. **Blaupause.** Startseite › *Ablauf bauen* › *Trigger öffnet Tür* › *Sätze*. Mit *dann …* anhängen: *hochzählen* (merkt sich etwas), *Gegner erscheinen*, *Licht*, *Warten*, *Hinweis*.
9. **Übersetzen.** Strg+P „übersetzen“ › Plus neben der Sprache. Eigene Texte stehen zuoberst unter *Dein Projekt*.

### Ausprobieren

*Ausprobieren* am Auftrag beginnt ihn von vorn. *Ab hier spielen* am Schritt beginnt gleich vor dem Ort dieses Schritts. Gespielt wird mit denselben Tasten wie im Spiel, F5 schaltet zwischen *Spielen* und *Bearbeiten*.

### Ausliefern

Menü *Projekt* › *Veröffentlichen …*, dann der Reihe nach:

1. *Prüfen* › *Auf dem Server prüfen* (rund zehn Sekunden).
2. *Neuigkeiten*: eine Zeile je Punkt. Die Spieler sehen sie nach dem Update einmal.
3. *Ausprobieren* › *Fassung 1 als Testfassung einschalten* › *Testfassung spielen*. Sie läuft mit einer Kopie des Spielstands; *Einladungslink erstellen* holt Freunde dazu.
4. *Vergleichen* zeigt, was anders wird.
5. *Veröffentlichen* › *Jetzt veröffentlichen …* › Passwort.

Wer auf dem Titel ist, bekommt die Fassung von selbst. Wer spielt, beendet seine Runde und sieht danach einen Hinweis. *Verlauf* › *Zurücknehmen* stellt die vorige wieder her, *Veröffentlichen …* in einer alten Zeile holt sie zurück. Eine zweite Fassung entsteht genauso: ändern, *Prüfen*, *Veröffentlichen*.

### Zu zweit

Torvald bricht allein auf, öffnet mit O *Freunde* und drückt *Einladen*. Mira nimmt an und kommt dazu, sobald kein Gegner in Sicht ist. In diesem Augenblick zieht die Mission auf den Spielserver um.

## 2. Funde und Behebung

Behoben ist jeweils die Ursache.

### Arbeit oder Inhalt ging verloren

| Fund | Ursache | Jetzt |
|---|---|---|
| **Strg+S und Strg+Z taten nichts**, solange das Spiel auf *Spielen* stand, auch in den Fenstern daneben | Kürzel waren im Spielbetrieb überall gesperrt | gesperrt nur für Tasten aus dem Spielbild; Speichern und Zurücknehmen gelten immer |
| **Zweimal schnell Strg+S** meldete „In einem anderen Fenster geändert“ und verleitete zu einer Kopie | beide Speichervorgänge nannten dem Server dieselbe Fassung | der zweite wartet auf den ersten |
| **Getipptes verschwand** in *Kampf und Figuren* | das Fenster baute sich eine Sekunde nach jeder Änderung neu auf, sobald die Klangnamen neu gelesen waren | wartet, bis niemand mehr in einem Feld schreibt |
| **Eigene Filme in eigenen Gebieten spielten nie** im ausgelieferten Spiel, ohne Meldung | der Drehort baut seine Karte im Fenster, der Kartenbau liegt dort aber nicht bereit (nur im Helfer) | der Film holt ihn nach und wartet so lange |
| **Kartenhelfer fiel aus**, sobald ein Projekt eigene Aufträge oder Gespräche hatte, auch bei den Spielern | im Helfer fehlen die Gespräche mit Absicht, die Erneuerung rief sie trotzdem auf | im Helfer ohne Wirkung; mit Test im fertigen Bau |
| **Der Dienst schaltete den Inhalt ab**, wenn er dreimal kurz hintereinander neu gestartet wurde | auch ein gewolltes Anhalten in der ersten Minute galt als Fehlstart | nur noch ein Start, der abstürzt |
| Lange Wörter blieben unübersetzt | das Spiel setzt unsichtbare Trennstellen | der Übersetzer übersieht sie |

### Nicht gefunden oder nicht verstanden

| Fund | Jetzt |
|---|---|
| Boss, Gegner, Person und Gespräch waren im Gebiet und im Auftrag nur wählbar | dort gleich anlegbar |
| Strg+P: „Neuer Gegenstand“ fand keine Vorlage, Eigenes öffnete nur *Abhängigkeiten*, Menüpunkte fehlten | findet Vorlagen und Menüpunkte und öffnet das Ding selbst |
| Klänge und Musik hießen nach ihrer Kennung, „Glocke“ fand nichts | Namen, Suche und *Anhören* überall |
| Eigene Texte waren nicht übersetzbar | stehen oben in *Texte und Sprachen*; ein Satz erklärt halb fertige Sprachen |
| *Wo* nannte nur Raumnummern | Namen der gezeichneten Räume |
| Filmzeitpunkt verlangte eine laufende Szene und schlug das falsche Gebiet vor | schlägt Gebiet und Raum des Drehorts vor |
| *Szene starten* und Anleitungen begannen in den Wäldern | eigenes Gebiet zuerst |
| *Ab hier spielen* begann am Kartenanfang | gleich vor dem Ort des Schritts |
| Raum nur in der Mitte anklickbar; Karte und Auswahl nannten ihn verschieden | ganze Fläche, dieselben Worte |
| Gleichnamige Fähigkeiten nicht zu unterscheiden; „warten“ fand zuerst etwas anderes; einzige Variable nicht vorgewählt; *Assets* statt *Dateien*, *Skript* statt *Blaupause* | berichtigt |

### Falsch oder im Weg

| Fund | Jetzt |
|---|---|
| Neue Bewegung für einen Bossangriff entstand an der falschen Figur und leer | richtige Figur, beginnt als Kopie der bisherigen |
| Prüfung meldete „steht noch nirgends“ für Personen aus Aufträgen | erkennt sie |
| Neues Gebiet lag auf der Reisekarte auf den Wäldern | sucht freien Platz mit mehr Abstand |
| Umbenannter Boss behielt im Gebiet den alten Namen; Klänge eigener Bosse ohne Namen | sofort richtig |
| Kärtchen der Anleitung lag über anderen Fenstern | macht sich klein, *Zurück zur Anleitung* holt es wieder; der Rahmen bleibt in seinem Fenster |
| Gelenke der Animation schwebten über der Effektbühne | werden mit abgeräumt |
| Hinweis zu einer Fähigkeit blieb über dem Film stehen | verschwindet |
| Schmale Listen und Knöpfe abgeschnitten (*Neu*, *Zuflucht*, Auftragsschritt) | passen |
| Verdecktes Spielbild zeichnete mit voller Rate weiter | viermal je Sekunde |

### Offen aus E2

- **Eigene Achsen im Film:** *Eigene* steht beim Verschieben einer Figur zur Wahl. Mit der Maus geprüft: Der blaue Pfeil führt dorthin, wohin sie blickt.
- **Lange Schleifen:** Ein Stand, der nicht an seinen Anfang zurückkehrt, beginnt jetzt an der Stelle, die sich am besten wiederholt. Größte Abweichung: Hirsch 67 → 21 mm (es war der Kopf, nicht der Fuß), Gefallener Wächter 30 → 18, Aschetyrann 28 → 17. Andere Figuren sind unverändert.

## 3. Geprüft

- **Dauerlauf** `node e2e/editor-e3.mjs` im fertigen Bau (vorher `npm run build && npm run server:build`), fünf Teile, die aufeinander aufbauen: `bauen` (Abschnitt 1 mit der Maus), `proben` (übersetzen, schließen, öffnen, *Ab hier spielen*, Film, Boss, Beute), `ausliefern`, `zuzweit`, `zurueck`. Alle bestanden, zusammen rund elf Minuten. `HEIM=<Ordner>` behält den Dienst, dann lässt sich ein Teil allein wiederholen; `BILDER=<Ordner>` legt Bilder ab. `e2e/tasten.mjs` ist der Lotse: Er liest, wo die Figur steht, und drückt dann Tasten und Maus.
- **Zu zweit mit zwei Browserfenstern und zwei Konten**, eines ohne Entwicklerrolle: allein beginnen; Umzug auf den Spielserver, während die Blaupause 40 Sekunden wartet (Takt läuft weiter, Tor bleibt offen, die Meldung kommt bei beiden zur richtigen Zeit); Fassung 2 erscheint mitten in der Mission; Abriss und Rückkehr nach wenigen Sekunden; Film in beiden Fenstern gleichzeitig, die Welt ruht; Boss; eine geht und bekommt ihre Abrechnung, der andere spielt mit Begleiter weiter und kehrt heim. Auch eine Niederlage wurde so gespielt.
- **Zurücknehmen** bis zum Spiel ohne eigenen Inhalt und erneut veröffentlichen: Der Spielstand bleibt heil, der eigene Ring ruht und kehrt zurück.
- `npm run typecheck`, `npm run build`, `npm run server:build` ohne Fehler. Tests: `editor`, `handover`, `laden`, `release`, `abnahme` 723; `pack`, `film`, `game`, `forge`, `server.release` 691; `pack.parts.alle` 195. Neu: `release.helfer`, `editor.projekttexte`, `film.drehort.spaet`, dazu Ergänzungen in `editor.projekt`, `editor.bedienung`, `editor.animation.werk`, `game.dateien`, `server.release`.
- Ältere Browserläufe: `editor-bedienung` (`einstieg fenster tasten suche verlauf`, 82 Prüfungen), `editor-wege` (`film logic effect map`), `editor-film-f3`, `editor-werkstatt-g1` (`haltungen dauer`), `editor-trennung`. Bilder der geänderten Stellen vergrößert angesehen.

## 4. Nicht geprüft, offen

- Nur Chromium und Softwaregrafik. Im Zweierlauf zeichnen die Fenster nur für Bilder; Bildrate auf echten Karten ist damit nicht gemessen.
- Die Wanderer der beiden Konten legt der Lauf fertig an (Level 34), statt sie durch den Prolog zu spielen.
- `editor-e2 mimik` fällt auf diesem langsamen Rechner je nach Zeitpunkt an zwei Stellen aus, am Stand vor E3 genauso. Ebenso `editor-werkstatt-g3 knochen` mit „Pfeiltaste dreht um ein Grad“ (1,0506 statt höchstens 1,05).
- `editor-freischaltung` lief nicht: Er braucht den Bau einer alten Fassung.
- Eine halb fertige Sprache gilt weiter sofort für Geräte in dieser Sprache. Der Editor sagt es jetzt, entscheiden muss man selbst (*Beginnt in: Deutsch*).
