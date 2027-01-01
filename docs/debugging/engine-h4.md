# Geschichte und Gebiete (Paket H4)

Fenster „Geschichte und Gebiete“ (Menü Fenster, Anordnung „Geschichte und Gebiete“, Suche Strg+P). Alles steht im Projekt, ist je ein Schritt im Verlauf (Strg+Z) und wird mit „Inhaltspaket sichern“ und `npm run editor:einspielen` Teil des Spiels, allein und zu zweit.

In jedem Reiter gilt dasselbe: links wählen, rechts ändern. **Ausprobieren** startet sofort, **Als Kopie weiterentwickeln** lässt das Original in Ruhe, **Original wiederherstellen** nimmt eine Anpassung zurück, **Neu …** fragt nach einer Vorlage. Eigenes steht oben in der Liste.

## Bedienung

| Reiter | Was geht |
| --- | --- |
| Übersicht | Das ganze Spiel als Karte: Gebiete, Reihenfolge der Kapitel, Level, geschätzte Spieldauer. Klick öffnet das Kapitel: Etappen, Aufträge je Etappe, Vorrat freier Aufträge, Abschluss, Filme davor, dazwischen und danach. „Neues Kapitel“ hängt ein eigenes an, auch nach dem Ende. Tempo der Erfahrung für alles. Mängel der ganzen Geschichte mit Sprung zur Stelle |
| Gebiete | Name, Bild, Landschaft, Musik, Gegner, Boss, Rohstoff, Härte, Lohn, Meldungen, Platz auf der Reisekarte (ziehen), Bedingung zum Freischalten. Karte **von Hand** oder **gewürfelt** |
| Aufträge | Schritte als Kette: hingehen, besiegen, sammeln, benutzen, sprechen, beschützen, entscheiden, durchhalten, eigener Schritt als Blaupause. Je Schritt Ort, Marke, Meldungen, Zeitlimit, Bedingung, Wirkungen, „danach“ und „bei Misserfolg“. „Ab hier spielen“ beginnt mitten in der Kette. Lohn, Wiederholbarkeit, Jagd, freier Auftrag |
| Gespräche | Schaubild: von einer Antwort zu einem Satz ziehen, ins Leere gezogen entsteht ein neuer. Je Satz Mimik und Laut, Sprecher, Kamera, Wirkungen; je Antwort Ziel, Bedingung, Wirkung, Merker. Vorschau daneben, „Im Spiel ansehen“ zeigt das echte Fenster |
| Bewohner | Name, Aussehen, Stimme, Plätze, Tagesablauf, Alltagssätze, Gespräche der Reihe nach, Laden, Bedingung, ab wann jemand da ist |
| Läden, Schriften | Waren mit Preis, Vorrat und Bedingung; Schriftstücke mit Fundort und Eintrag im Archiv |
| Zuflucht | Aufbau im laufenden Bild, Namen, Preise und Texte der Ausbaustufen, neue Bewohner und Läden, eigener Ort dieser Art |

**Karte zeichnen:** Werkzeuge Raum (aufziehen, mit Aufgabe wie Start, Kampf, Schatz, Bossarena), Weg, Boden, Hindernis (Fels, Wasser, Abgrund, Mauer …), Freiräumen, Bewuchs, Ding setzen, Radieren, Tür in einen Innenraum, Startplatz; dazu die Größe. „Licht und Wetter“ öffnet das Fenster „Welt“ für dieses Gebiet. Begehbarkeit, Wege und Kollision folgen daraus. **Rot** ist, was vom Start aus niemand erreicht, die Liste darunter nennt die Stelle. „Von Hand weiterbauen“ macht aus einer gewürfelten Karte eine feste.

**Gewürfelte Karte:** Zahl der Räume, Nebenräume, Siegel, Abkürzungen, Arten der Nebenräume; eigene Räume übernimmst du aus dem laufenden Spiel; Startwert für genau diese Karte.

**Blaupausen:** sechs Bausteine der Gruppe „Geschichte“ (Schritt beginnt, Schritt erledigen, Gespräch beginnen, Laden öffnen, Merker setzen, Merker gesetzt?). Eine Blaupause kann einem Auftrag oder einem Gespräch gehören und läuft genau so lange. Die Wirkung „Blaupause auslösen“ startet dort „Eigenes Ereignis“. Sprechblasen und Ansagen: Bausteine „Zuruf“ und „Hinweis“, oder die Wirkung „Meldung“.

## Entscheidungen

- **Ein Fenster statt sechs.** Aufträge, Gespräche, Bewohner und Gebiete verweisen ständig aufeinander; Sprünge und „Neuer Auftrag“ an Ort und Stelle ersparen Suchen.
- **Eigene Gebiete leihen sich ein Vorbild.** Boden, Bewuchs, Licht und Klang kommen daher, alles Weitere ist eigen. So passt jedes neue Gebiet zum Grafikstil.
- **Karten entstehen auf jedem Gerät neu** aus denselben Angaben und nur mit `core/exact`. Übertragen wird keine Karte, `spec.regionId` und Startwert genügen.
- **Alles, was zählt, rechnet die Welt:** Bedingungen, Wirkungen, Schritte und Käufe unterwegs laufen in der Gruppe auf dem Spielserver. In der Zuflucht kauft man mit den eigenen Vorräten.
- **Merker, die eigene Inhalte setzen, beginnen mit `x_`.** Ein fremdes Projekt kann keinen Fortschritt des Spiels vortäuschen.
- **Ohne Inhalt ändert sich nichts.** Der Kartenbau für eigene Gebiete ist ein eigener Programmteil und lädt erst, wenn es eines gibt.

## Was ohne Code geht

| Aufgabe | Stand |
| --- | --- |
| Neues Gebiet, gezeichnet oder gewürfelt, auf der Reisekarte und freischaltbar | ja |
| Neuer Auftrag mit Verzweigung, Zeitlimit, Entscheidung, Lohn | ja |
| Neues Gespräch, neuer Bewohner, neuer Laden, neues Schriftstück | ja |
| Neues Kapitel, auch nach dem Ende | ja |
| Texte, Bedingungen, Level, Gegner, Preise des Vorhandenen | ja |
| Ablauf der Aufträge des Spiels | teilweise: Texte, Anzahl, Gegner und Zwischenfälle; der Ablauf selbst (Geleit, Glocken, Schlitten …) ist fest. Kopien behalten ihn |
| Türen der Frostkrone und Anführer-Jagden als Kopie | nein: Sie hängen an fest gebauten Orten. Ähnlich: Vorlage „Jagd“ |
| Nebelmeer, Kette hinauf und Zuflucht als Vorbild für Landschaft | nein: Schiff, Aufstieg und Heim sind Sonderbauten. Die Zuflucht änderst du selbst, ähnliche Orte über „Dorfplatz“ |
| Höhen | nur als Fels, Mauer, Abgrund und Wasser. Das Spiel rechnet auf einer Ebene, begehbare Hügel gibt es nicht |
| Sonderregeln eines Vorbilds (Kälte, Licht, Flut) | nein, nur das Aussehen kommt mit. Eigene Regeln baust du als Blaupause |
| Wirkung einer Ausbaustufe | nein: Name, Preis und Text ja, neue Wirkungen als Blaupause |
| Neue Gestalt oder Stimme für Bewohner | hier nicht: Bewohner nutzen vorhandene |
| Kuschel, Gizmo, Holzschild | gesperrt, auch für Bausteine, Kopien und fremde Dateien |

## Grenzen

- Eigene Gegner aus „Kampf und Figuren“ kommen zusätzlich zur Gegnerliste eines Gebiets vor, wenn ihre Karte es nennt („Kommt vor in“). Das Gebiet zeigt sie unter der Liste an; entfernen lassen sie sich nur auf ihrer Karte.
- Händler-, Ereignis- und Rätselräume gibt es seit E4 auch auf gezeichneten Karten (Raum wählen, Art einstellen). Zur Wahl stehen die Ereignisse, die zum Grundgebiet passen; in der Zuflucht gibt es keine.
- Geschenke und „Gegenstand geben“ wirken in der Zuflucht nicht, weil dort kein Lauf besteht: Nimm einen Laden mit Preis 0. Tränke, Heilung und Segen gibt es nur unterwegs zu kaufen.
- Eigene freie Aufträge stehen am Portal nur auf der Stufe Wanderer. Das Mindestlevel eines Auftrags ist eine Empfehlung.
- Zieht eine Gruppe mitten im Lauf auf den Spielserver um, kommen Fortschritt eigener Aufträge, Ladenbestand, Auslöser, Schlösser und Tore mit.
- „Belohnung in Worten“ einer Etappe ist nur Text; den Lohn gibt der Auftrag.
- Die Spieldauer ist eine Schätzung aus der Zahl der Expeditionen, ohne Niederlagen und Umwege.
- Höchstens 24 Gebiete, 200 × 200 m je Karte, 120 Aufträge mit 40 Schritten, 200 Gespräche mit 80 Sätzen, 60 Bewohner, 40 Läden, 8 Etappen je Kapitel.

## Prüfungen

| Prüfung | Ergebnis |
| --- | --- |
| `npm run typecheck` | sauber |
| Volle Suite | 13 453 bestanden, 1 Fehler: Der Bausteingruppe „Geschichte“ fehlten Farbe und Zeichen. Behoben |
| Danach, mit eingemischtem gemeinsamem Stand | `tests/{editor,pack,quests,world,karten}*`: 2778 bestanden. Nach dem letzten Einmischen `tests/{editor,pack,render,patch}*`: 1376 bestanden. |
| Nach dem Einmischen von H2 und H3 | Typprüfung sauber, `tests/{editor,pack,forge,release,quests}*` mit Server- und Ladetests: 1161 bestanden, darunter `pack.story.forge` für das Zusammenspiel. `e2e/editor-engine-h3.mjs` ganz in Ordnung. Die volle Suite lief danach nicht noch einmal |
| `e2e/karten-gleich.mjs` | 878 Karten, keine verschieden, zuletzt mit H2 und H3 |
| `e2e/editor-engine-h4.mjs` | 37 Schritte mit echter Maus in Ordnung: anlegen, kopieren, ändern, ins Spiel |
| derselbe Lauf bis zum Spielserver | eingespielt und gebaut, zu zweit auf dem Spielserver: gleiche Karte auf beiden Geräten und dem Server, gemeinsame Entscheidung, Auftrag bei beiden geschafft. |
| `e2e/editor-szene.mjs` | alle Teile in Ordnung, `bauprobe` schwankt (siehe unten) |
| `e2e/editor-wege.mjs` | drei Fehler (`film`, `hud 1`, `hud 3`), dieselben ohne H4 |

**`bauprobe` schwankt:** Mit H4 scheiterten 3 von 9 Durchgängen, ohne H4 keiner von 5, an der Truhe oder am Kampf davor. Nachgestellt: Eine neu gebaute Karte bekommt in jedem Lauf anderen Bewuchs, mit und ohne H4, denn ihr Raum erhält eine zufällige Kennung. Die Prüffigur läuft nur geradeaus und bleibt manchmal daran hängen, von festen Startpunkten aus bei 1 von 32 Wegen ohne und 3 von 32 mit H4. Ein Zusammenhang mit H4 zeigte sich nicht, die Stichprobe ist aber klein. Am Prüflauf ist nichts geändert.
