# Durchspielprüfung der Kapitel 1 bis 5

Geprüft am 23. und 24.12.2026 mit eingeschalteten Kapiteln (`?debug&kapitel`) auf dem Zweig `claude/eclipse-i-leistung`, Grundlage Fassung 38 und 39. Gespielt im Browserbild: iPhone hoch 393×852, iPhone quer 852×393, PC 1280×720, Bildqualität „Niedrig“, Software-Grafik. Portal, Gespräche und Ergebnis mit echten Tipps oder Klicks, Weg und Kampf mit dem Laufbot im Zeitraffer.

## Muss vor dem Einschalten der Kapitel behoben sein

### 1. Vorhandene Spielstände stehen vor viel zu starken Aufträgen
- **Was passiert:** Beim ersten Laden mit Kapiteln gelten in jedem schon offenen Gebiet alle Etappen als geschafft, auch wenn der Boss dort noch steht (`adoptChapters`, `src/meta/chapters.ts`). Übrig bleiben der Boss und zwei freiwillige Aufträge, alle drei auf dem Level des Kapitelendes. Das Portal schreibt selbst „tödlich“ dazu.
- **Wen es trifft:** jeden, der ein Gebiet offen, aber den Boss dort noch nicht besiegt hat. Die Geschichte dieses Kapitels sieht er nie. Im frühesten Fall hat jemand mit einem einzigen Lauf und Level 3 das ganze Kapitel 1 „geschafft“.
- **Gemessen** mit Helden, wie sie heute in dem Gebiet ankommen, je Klasse vier Karten, zusammen 16 je Gebiet:

| Gebiet | Heldenlevel | Auftragslevel | Siege heute, ganze Expedition | Boss nach dem Umschalten | freiwilliger Auftrag |
|---|---:|---:|---:|---:|---:|
| Valtheris | 4 | 11 | 13 von 16 | 2 von 16 | 2 von 16 |
| Heiligtum | 7 | 17 | 12 von 16 | 5 von 16 | 4 von 16 |
| Aschelande | 9 | 21 | 5 von 16 | 1 von 16 | 1 von 16 |
| Zitadelle | 11 bis 12 | 26 | 6 von 16 | 3 von 16 | 1 von 16 |

- **Ausweg heute:** freie Expeditionen in den schon besiegten Gebieten, um Level nachzuholen. Das Portal weist nicht darauf hin; es markiert das zu schwere Gebiet mit „Als Nächstes“.

- **Vorschlag:** Nur Gebiete mit besiegtem Boss gelten als abgeschlossen. Ein offenes Gebiet ohne Sieg beginnt bei der Etappe, deren Level zum Helden passt, mindestens bei Etappe 1. Das Gebiet bleibt dabei offen, niemand verliert etwas. Nicht selbst geändert: „Offenes behält den Weg zum Boss“ ist im Code und im Test ausdrücklich so festgelegt (`tests/meta.chapters.test.ts`, „alte Stände“), das ist eine Entscheidung der Leitung.

**Sonst nichts.** In allen fünf Kapiteln gibt es keinen hängenden Schritt, keinen falschen Wegweiser, keinen Text an der falschen Stelle und keinen fehlenden Lohn mehr. Die Heldenlevel in Kapitel 3 bis 5 (Punkt 2) sollte die Leitung vor dem Einschalten bewusst entscheiden, sie versperren aber nichts.

## Behoben, je ein Commit

| Fehler | Wo gesehen | Prüfung |
|---|---|---|
| **Kampf ohne Ende.** „Blutdurstig“ heilte einen Koloss schneller, als ein Held Schaden macht. Der Raub ist jetzt auf den Schaden des Treffers und bei großen Gegnern auf 1 % des Lebens je Sekunde begrenzt. Dazu hat jeder Gegner einen endlichen Heilvorrat über alle Quellen: das Einfache seines Lebens, Elite das 0,6-Fache, Große das 0,3-Fache. | Aschelande 4037 und 6111, Zitadelle 2111 zweimal | `tests/ai.elites.test.ts`; alle vier Fälle enden jetzt, siehe unten |
| **Geleit konnte hängen.** Der Schützling wartete bei 11 bis 12 m Abstand, der Pfeil zeigte aber schon zum nächsten Ziel. Jetzt zeigt er zurück zum Wartenden. | „Brannoc sucht Werkzeug“ (`valtheris_tools`), `v_koenig`, Startwert 332 | `tests/world.quests.test.ts`, „Geleit“ |
| **Seitenfehler und danach fehlender Klang**, wenn Vorrat und Wiedergabe dieselbe Klangdatei zugleich holten. | Kapitel 4, Etappe 4, PC | `tests/audio.shared.test.ts` |
| **Heimkehrsatz bei jeder Rückkehr**, rund 16-mal je Kapitel, auch „Fragen wir sie, wo wir hier sind“ nach der ersten Etappe. Er kommt nur noch, solange Reesas Gespräch dazu aussteht. | alle Kapitel | `tests/world.story.test.ts` |
| **Ankunftssatz des Gebiets bei jedem Auftrag.** Jetzt nur beim ersten Besuch. | alle Kapitel | `tests/world.quests.test.ts` |
| **Meldung über der Überschrift der Segenswahl** | iPhone quer, „Ein Lager in der Stadt“ (`valtheris_camp`), `v_tor`, Startwert 568587174 | Szene `hudGiftToast` |
| **Zweizeiliger Auftrag über den Beutemeldungen** | iPhone hoch, „Das Tor der Splitter“ (`cit_gate`) | Szene `hudLongGoal` |

**Endlose Kämpfe, nachgespielt nach der Änderung**

| Startwert | Gebiet, Held | vorher | jetzt |
|---|---|---|---|
| 4037 | Aschelande, Wächter Level 9 | Zeitlimit 30 Minuten | Sieg nach 17 Minuten |
| 6111 | Aschelande, Seelenrufer Level 16 | Zeitlimit | Sieg nach 7 Minuten |
| 2111 | Zitadelle, Wächter, Stand ab Level 14 | Zeitlimit | Sieg nach 16 Minuten |
| 2111 | Zitadelle, Wächter, Stand ab Level 13 | Zeitlimit | Niederlage nach 3 Minuten |

Geprüft sind auch Schamanen, Seelenfresser, Phasen von Zwischengegnern und Merkmale in Kombination: Alle Heilung an Gegnern läuft durch denselben Vorrat. 174 weitere Läufe in Aschelande und Zitadelle blieben ohne Zeitüberschreitung; die ganze Reihe von 576 Läufen ist nicht wiederholt.

## Nur gemeldet

### 2. Helden bleiben ab Kapitel 3 hinter den Aufträgen zurück (Leitung, R für 3, S für 4 und 5)
Durchgehender Spielstand vom neuen Spiel an, Seelenrufer, jeder Auftrag einmal, keine Wiederholungen. Plan: `docs/FORTSCHRITT.md`, Zeitplan.

| | Ankunft: Held | Ankunft: Plan | Boss: Held | Boss: Auftrag |
|---|---:|---:|---:|---:|
| Kapitel 1 | 2 | 2 | 6 | 5 |
| Kapitel 2 | 6 | 6 | 11 | 11 |
| Kapitel 3 | 11 | 12 | 15 | 17 |
| Kapitel 4 | 15 | 18 | 19 | 21 |
| Kapitel 5 | 19 | 24 | 21 | 26 |

Das Portal nennt die Aufträge dann „gewagt“. Schaffbar bleiben sie: Ohne Hilfe gab es in Kapitel 3 bis 5 je Durchgang null bis zwei Niederlagen, der Lauf danach gelang (mit Hilfe, siehe Grenzen). Der Laufbot geht geradewegs zum Ziel und lässt Räume und Truhen am Rand aus; ein Mensch sammelt mehr Erfahrung. Vorschlag, nicht erprobt: Erfahrung der Aufträge ab Kapitel 3 leicht anheben oder die Auftragslevel in Kapitel 4 und 5 um zwei senken.

**Gegenprobe zur Schwierigkeit:** Helden mit selbst erspielter Ausrüstung und verteilten Talenten, ein Level unter dem Auftrag, alle vier Klassen, jeder Auftrag aus Kapitel 4 und 5 auf jedem Schauplatz: 455 von 456 gewonnen. Einziger Verlust: ein Schattenläufer auf der Flucht zum Portal nach dem letzten Siegel (Aschelande). In den Durchgängen oben fielen auch die hergerichteten Helden bei „Siegel brechen“ immer in dieser Phase (`ash_arsenal` 635787577 und 1383104253, `ash_links` 1498084457). Einen Eingriff braucht es dafür nicht.

### 3. Letzte Meldung des Laufs steht am Telefon noch über dem Ergebnis (Leitung, Q)
„Das Tor des Orakels ist offen. Sie weiß jetzt, dass ihr kommt.“ liegt für etwa zwei Sekunden auf der Finsternis über „Auftrag erfüllt!“ (`sanctum_bells`, iPhone hoch); ebenso über dem Etappennamen (`sanctum_blackwater` 365029087 und `sanctum_pearls` 2071694736, iPhone quer) und kurz auf einer Zahl bei `ash_links` 1498084457 am PC. Nur Schönheit.

### Kapitelinhalte für R (2 und 3) und S (4 und 5)
Außer Punkt 2 nichts. Alle Sätze aller fünf Kapitel sind in ihrer Reihenfolge gelesen: Begründung, Zwischenmeldungen, Ergebnis und Gespräche danach passen zum jeweiligen Auftrag. Der Schluss nach dem Herz der Eclipse kommt.

## Durchgespielt

| Kapitel | Klasse | Bild | Aufträge erfüllt | Niederlagen |
|---|---|---|---:|---:|
| 1 (neues Spiel) | Wächter | hoch | 11 | 0 |
| 2 | Schattenläufer | quer | 19 | 0 |
| 3 | Arkanist | quer | 19 | 0 |
| 3 | Wächter | hoch | 19 | 0 |
| 4 | Arkanist | PC | 19 | 2 |
| 4 | Wächter | hoch | 19 | 1 |
| 5 | Seelenrufer | hoch | 19 | 1 |
| 5, in zwei Teilen: Etappe 1 und 2, dann ab Etappe 3 | Schattenläufer | quer | 19 | 1 |
| 1 bis 5 am Stück, neues Spiel, mit Hilfe | Seelenrufer | PC | 87 | 1 (Maera fiel, `ash_blessing` 1032212968) | |

Kapitel 1 hat 11 Läufe, die anderen je 19, wie geplant. Der durchgehende Lauf brach in Kapitel 5, Etappe 3 am Fehlalarm des Prüfers ab (siehe Grenzen); der Rest ist ab dieser Etappe mit gleicher Klasse, gleichem Bild und Level 20 nachgespielt, aber mit hergerichteter Ausrüstung. Zwei Läufe durch Etappe 1 und 2 quer endeten ebenso.

**Je Durchgang geprüft**
- **Schritte und Wegweiser:** Ein Wächter meldet jeden Schritt ohne Ziel, ohne Weg oder mit springendem Pfeil. Nach der Korrektur am Geleit kein Fund.
- **Lohn und Buchung:** nach jedem Auftrag Etappe, Zähler, Erfahrung, Gold, Rohstoffe und Funde gegen den Spielstand.
- **Neuladen** nach Auftrag 2 und 7: Stand Zeichen für Zeichen gleich.
- **Neuladen mitten im Lauf:** Der Lauf gilt als unterbrochen, ein Fenster sagt es, der Auftrag steht wieder am Portal. War er beim Neuladen schon erledigt, zählt er. Teilfortschritt eines Hauptauftrags bleibt („1 von 3 … Das bleibt erledigt“).
- **Umstieg** alter Stände in drei Fassungen: ein Lauf ohne Boss, zwei Bosse, Handlung abgeschlossen. Nach abgeschlossener Handlung stimmt alles, freie Expeditionen wie bisher. Die beiden anderen: Punkt 1.

## Grenzen

- Nicht geprüft: echtes iPhone, Safari, Gamepad, Klang nach Gehör, Kapitel zu mehreren im Raum.
- „Hilfe“ heißt: Held unverwundbar. Der durchgehende Lauf nutzt sie immer, die anderen nach der ersten Niederlage bis zum Ende des Kapitels. Schwierigkeit misst `e2e/schwierigkeit.mjs`.
- Spätere Kapitel begannen mit einem hergerichteten Stand auf dem Level des Bosses davor und seltener Ausrüstung; nur der durchgehende Lauf hat sich alles selbst erspielt.
- Fehlalarme des Prüfers, kein Fehler im Spiel: „Aufbrechen ohne Wirkung“ bei „Gift für unseren Brunnen“ (der Prüfer tippte auf die Karte, weil dort „aufbrechen“ im Text steht; behoben), Ortsnamen der verschiebbaren Karte unter dem Blatt, Titelmenü unter dem Hinweis „Expedition unterbrochen“, gesperrte Gesprächsknöpfe im Moment des Schließens.

Nachspielen: `node e2e/kapitellauf.mjs <bildordner> --kapitel citadel --klasse shade --size 852x393`, mitten im Kapitel mit `--etappe 3 --level 21`. Alle Sätze stehen danach in `texte.txt`, alle Auffälligkeiten in `befunde.json`.
