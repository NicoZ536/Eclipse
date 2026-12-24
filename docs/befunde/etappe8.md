# Etappe 8 · Das Land im Morgen – Abschlussbericht

Stand: gebaut und geprüft, die Etappe steht in `src/data/stages.ts` hinter `tried(8)` und ist im Spiel aus. Ausgeschaltet kommt nichts davon im Spiel vor.
Arbeitsblatt: `../MORGENLAND.md`. Effekte: `../MORGENLAND-EFFEKTE.md`.

## Was gebaut ist
| Teil | Inhalt |
|---|---|
| Gebiet | zwei Grundrisse, 64 Raumbausteine, Level 26 (mit Kapiteln 30), Zugang nach dem Herz der Eclipse |
| Regel Licht | Tücher und Läden öffnen; helle Plätze bleiben, heilen Helden, schwächen Verlorene und legen sie zur Ruhe; die Sonne steigt mit (`src/sim/world/light.ts`) |
| Gegner | Tuchgänger, Ladenträger, Nachtfalter, Kerzenlöscher, Glockendiener, Vogelscheuche |
| Bosse | Mechthild, die Weberin (Zwischenboss, zwei Phasen) und Albrecht, der Haushofmeister (drei Phasen) |
| Ereignisse | acht, eines davon stellt Linns Laterne im Wintergarten ab |
| Geschichte | Gespräche aller Bewohner, Wendel mit seinem Schaf Montag als neuer Bewohner, sieben Seiten Haushaltsbuch, ein Bild am Feuer, neun Ziele |
| Beute | 41 Stücke: 12 Waffen, 8 Nebenhände, zwei Rüstungsfamilien, Schmuck, drei Einzelstücke mit Wirkung, Set „Der Sommergarten“ |
| Danach | alte Gebiete „Am frühen Morgen“: am Portal wählbar, Gegner aus dem Tal, Level höchstens zwei unter den Helden, Morgenaufgabe (ruhen lassen, Tücher, vor der Sonne beim Boss) |

## Geprüft
- **Tests:** ganze Suite mit Schalter aus grün. Mit Schalter an lief sie ebenfalls ganz durch; dabei fielen zwei echte Lücken auf (Klangvorrat der Diener im Bosskampf, zu wenig Laternen am Weg). Beide sind
  behoben, und die betroffenen Tests sind danach auch mit Schalter an grün. Der Rest waren fest eingetragene Gebietszahlen.
- **Karten:** 90 Startwerte je Lauf, einmal 400: alles erreichbar, Räume dicht, jeder Kampfraum im Mittel zu mindestens 60 % hell zu machen.
- **Bosse mit einem bis vier Spielern** (Bots, Level 26, je drei Startwerte): Mechthild etwa 51 bis 106 s, Albrecht etwa 118 bis 242 s. Ganz ohne Licht dauert Albrecht zu zweit 206 bis 298 s (17 von 18 Kämpfen gewonnen).
- **Früher Morgen:** Bots spielen alle fünf alten Gebiete bis zum Sieg. Wer im Kampf Licht macht, legt 21 bis 50 Verlorene zur Ruhe (verlangt: 14), wer erst danach öffnet, 0 bis 7.
- **Browser**, echte Touch-Oberfläche, Portal bis Ergebnis, Bilder angesehen, keine Fehler:

| Lauf | Zeichenaufrufe (Spitze) | Dreiecke (Spitze) |
|---|---|---|
| Land im Morgen, quer | 97 und 93 | 170.000 und 166.000 |
| Land im Morgen, hoch | 93 | 143.000 |
| Valtheris am frühen Morgen, hoch | 91 | 140.000 |
| zum Vergleich: Frostkrone, quer | 75 | 192.000 |

  Ziel des Projekts sind höchstens 150 Aufrufe und 250.000 Dreiecke auf Mittel.
- **Laden:** Aufbau der Szene im Entwicklungsmodus 5,5 bis 5,9 s, Frostkrone 5,9 bis 6,3 s (Software-Grafik, nur im Vergleich aussagekräftig). Eine Karte rechnet sich in rund 95 ms, wie dort.
- **Paketgröße:** alle Skripte zusammen gepackt 3.826 statt 3.580 KB (+246 KB).
- **Spielstände:** Die vorhandenen Lade- und Reparaturtests sind mit Schalter aus und an grün; neue Felder sind freiwillig.

Die Läufe der Tabelle stammen vom Stand vor dem Einmischen von Fassung 40. Auf dem gemischten Stand lief noch einmal ein ganzer Lauf hochkant durch das Land im Morgen: keine Fehler, Spitze 77 Aufrufe und 129.000 Dreiecke.

## Nebenbei behoben
- Begleiter sagten auch nach der Frostkrone „Wir haben den Splitter“. Nebengebiete haben jetzt eigene Sätze.
- Die Zuflucht zählte den Boss der Frostkrone als Kapitel mit (Folge der Zusammenführung).

- Der Stofftest (`tests/figures.clothbody.test.ts`) schwankte: Bewohner begannen manchmal mitten in der gemessenen Ruhe zu arbeiten. Der Zufall steht jetzt über die ganze Messung still, die Grenzwerte sind gleich.

**Letzter Stand** (nach Umzug, Gast und Texten): ganze Suite mit eingeschalteter Etappe grün (5.738 Tests), mit ausgeschalteter in der CI grün.

## Zu zweit gespielt
`node e2e/morgen-zuzweit.mjs --shots <ordner>`: zwei echte Browser, echter Spieldienst mit Datenbank, Kapitel an. Astra (Handy quer) steht vor Albrecht, Boreas (Handy hoch) hat ihn hinter sich.
Den Kampf führt der Laufbot im Dienst, Gespräche und Segen beantwortet jeder Browser selbst.

| Schritt | Ergebnis |
|---|---|
| Gemeinsame Zuflucht | Jeder sieht seinen eigenen Stand: Reesa bittet nur Astra, Wendel wohnt nur bei Boreas |
| Astra allein, mit Auftrag vom Jagdbrett | zwei helle Plätze, ein Gartentor offen |
| Boreas kommt mitten hinein | Der Lauf zieht auf den Server um; helle Plätze, Gezählte, Tor und Auftrag sind auf beiden Geräten gleich |
| Trennung und Rückkehr | Astra sieht, dass Boreas getrennt ist; er kehrt in dieselbe Figur und dasselbe Licht zurück |
| Mechthild, Albrecht, Heimkehr | Sieg bei beiden, „Erster Sieg“ nur bei Astra; danach wohnt Wendel auch bei ihr |
| Die Wälder am frühen Morgen | Der Gast aus Kapitel 2 darf mit und sieht dieselbe Karte und Aufgabe |
| Gast aus Kapitel 2 besiegt Albrecht mit | In seiner Zuflucht bleibt es Nacht, niemand spricht mit ihm über das Ende |

Dabei gefunden und behoben, je mit Test:
- **Gast aus einem frühen Kapitel** erfuhr nach dem Sieg das Ende der Geschichte: Gespräche, Bild am Feuer, Wendel und der frühe Morgen hingen nur an Albrecht. Jetzt gehört das Herz der Eclipse dazu.
- **Funde unter dem Chat-Knopf:** Zu zweit auf dem Handy quer lag die dritte Beutezeile unter dem Knopf. Zeilen auf seiner Höhe rücken jetzt daneben. Das betraf alle Gebiete.
- **Schlusstafel:** „Albrecht, der Haushofmeister ist besiegt“ fehlte das zweite Komma, ebenso bei Edda und in der Bibliothek.

Während des Kampfes hört auch ein Gast aus einem frühen Kapitel, was Albrecht sagt. Das ist bei jedem Boss so und bleibt es.

## Umzug eines allein begonnenen Laufs
| Was | Vorher | Jetzt | Herkunft |
|---|---|---|---|
| Brennende Schalen, Kälte | gingen aus, die Kälte fing neu an | brennen weiter, Kälte bleibt | R |
| Vereiste Türen, Aufträge | begannen neu | Offenes bleibt offen, der Auftrag zählt weiter | J |
| Begonnene Jagd | begann neu und verschwand bei zu wenig freien Räumen | dieselben Räume, gelesene Spuren bleiben gelesen, der Hauptmann wartet am selben Ort | neu |

- Hinter einer vereisten Tür, die sich erst nach dem Kampf öffnet, und auf der Verfolgung eines Hauptmanns zieht niemand um: Der Dienst wartet, bis es ruhig ist.
- Was ein Browser schickt, prüft der Server. Räume, die es nicht gibt oder in denen nichts stehen darf, nimmt er nicht an.
- Bei I und L gab es zum Umzug nichts, doppelt gebaut wurde nichts.
- **Fürs Zusammenführen:** `src/sim/world/cold.ts` und `data/events/frost.ts` sind wortgleich von R, `quiet.ts` und `hunts/jobs.ts` von J. Bei `src/sim/world/carry.ts` gilt J's Fassung (mit Hitze), dazu die Zeilen mit `giveHunt` und `takeHunt`;
  diese beiden stehen in `src/sim/world/hunts/index.ts`. Tests: `tests/hunts.move.test.ts`, `tests/handover.test.ts`.

## Texte
Gegen `SCHREIBSTIL.md` und `GESCHICHTE.md` gelesen. Geändert:
- Ysolde wusste aus dem Burgbuch, was Albrecht niemandem erzählt hat. Sie weiß es jetzt nicht mehr.
- Albrechts Rufe gaben zwei falsche Hinweise für den Kampf. Sie passen jetzt zu dem, was er tut.
- Einzelne Wirkungstexte (Schiffchen, Schlüsselbund, Sommergarten) und ein Ziel sagen genauer, was geschieht.

Der Vorschlag für die Patchnotes steht am Ende von `../MORGENLAND.md`.

## Offen
- **Eigene Klänge** fehlen, vorhandene Dateien springen ein. Liste: `../INHALTE.md`, Abschnitt 6, E8.
- **Echtes iPhone** und echte Grafikkarte: nicht gemessen.
- **Anschluss:** Solange E4 bis E7 fehlen, hängt das Gebiet am Herz der Eclipse. Sobald E7 fertig ist, gehören deren Schalter in `MORNING_READY` und deren Boss in `REGION_GATE`.
- **E4 (Wüste)** auf `claude/eclipse-j-inhalte` ist nicht eingemischt: Rund 100 gemeinsame Tabellen bekommen auf beiden Seiten neue Zeilen. Das betrifft alle parallelen Etappen und sollte in einem Zug geschehen.
- **`tests/app.real.test.ts`**, „scheitert das Aufstellen beim Server …“, war auf diesem Rechner mehrmals rot, auch auf der Basis allein. Im letzten Lauf und in der CI ist er grün; der Test schwankt also hier.
- Wendel hat wie die acht Geretteten kein eigenes Bildnis.

## Einschalten
Zum Ausprobieren `VITE_ETAPPEN=8` (oder `alle`) setzen, für Seite und Dienst. Zum Freigeben `morning` in `src/data/stages.ts` auf `true`. Danach einmal die ganze Suite und zwei Browserläufe:
`node e2e/gebiet.mjs <ordner> --region morningland --level 26` (für alte Gebiete `--region woods --early --level 28`) und `node e2e/morgen-zuzweit.mjs`.
