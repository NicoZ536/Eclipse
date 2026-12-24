# Kapitel Nebelmeer (Etappe 6)

Gebaut auf `claude/eclipse-l-pruefung`, ausgeschaltet wie alle Etappen. Form nach `kapitel-frostkrone.md`, Teil 1. Eingemischt sind `j-inhalte` (Fassung 43), Rs Prüfung der Etappen 5 und 6 und Hs Kapitel zur Frostkrone.

## Ergebnis
- **15 Läufe, 17 Aufträge:** 5 Schritte, der Boss, 8 freie, 1 Wunsch, 2 Rückwege.
- **2,8 bis 3,8 Stunden** je nach Klasse, gerechnet wie in `fortschritt-etappen.md` (Botminuten mal 1,5 und 4 Minuten Zuflucht je Lauf). Vorher waren es zwei Läufe und rund 40 Minuten. An Menschen ist das nicht gemessen.
- **Neue Auftragsart:** die Lotsenfahrt.
- **Eigene Inselkarten:** sechs Grundrisse zu Fuß, zwei je Insel, dazu die Seekarte mit dem Boot.
- **Schluss:** Die ersten Boote legen in der Zuflucht an, ohne neue Sprachaufnahme.

## Die Geschichte in fünf Sätzen
1. Vor der Küste fahren drei Laternen jede Nacht im Kreis; ihr lotst sie heim und findet ein ganzes Dorf.
2. Niemand darf hinaus, denn der tote Sönke fängt jeden mit dem Netz.
3. Auf dem Riff locken Gesches Glocken die Boote auf die Felsen, bis ihr sie still macht.
4. Harm hat alle Boote zerlegt, und Swantje braucht sein Holz, um neue zu bauen.
5. Das dritte Feuer sagt allen, dass sie heimdürfen; nur Kapitänin Runa glaubt es noch nicht.

## Abschnitte
| Nr. | Abschnitt, Level | Schritt | Art | Belohnung |
|---:|---|---|---|---|
| 1 | Lichter im Nebel, 30 | Lichter im Nebel (Reesa) | **Lotsenfahrt** | **Onnos Suppenkanne:** ein Trank mehr |
| 2 | Heringsholm, 30 | Der Netzmeister (Swantje) | Jagd auf Sönke | **Sönkes Messer:** Netze und Fesseln halten nur halb so lange |
| 3 | Das Glockenriff, 31 | Die Nebelglocken (Swantje) | Siegel, am dritten Gesche | **Gesches Glöckchen:** 12 % Leben bei jedem Wechsel von Ebbe und Flut |
| 4 | Der Wrackstrand, 31 | Holz für die Heimfahrt (Swantje) | Bergung, am Ende Harm | **Swantjes neuer Kiel:** Boot 15 % schneller, Stöße kosten die Hälfte |
| 5 | Das dritte Feuer, 31 | Das dritte Feuer (Reesa) | Feuer halten | **Licht der drei Feuer:** einmal je Lauf sofort wieder aufstehen |
| – | Runas Wacht, 31 | Kapitänin Runa (Reesa) | Boss | wie bisher |

Vor den Schritten liegen 0, 2, 2, 3 und 2 freie Aufträge. Der erste Schritt kommt sofort, weil vorher niemand auf den Inseln die Helden kennt. Alle Belohnungen gelten nur im Nebelmeer und nur für den, der sie hat. Allein das Boot gehört allen.

## Freie Aufträge
| Auftrag | Wer | Art | ab Abschnitt |
|---|---|---|---:|
| Onnos Neffen | Onno | Befreiung | 2 |
| Flaschenpost | Ysolde | Spurensuche | 2 |
| Einmal nicht nur Hering | Onno | Geleit | 2 |
| Der alte Zwicker | Onno | Jagd | 2 |
| Umzug mit Hühnern | Reesa | Lotsenfahrt | 3 |
| Falsche Laternen | Swantje | Siegel | 3 |
| Schon ausgepreist | Corvin | Bergung | 3 |
| Nacht über dem Riff | Talla | Dunkle Stunde | 3 |
| Wunsch: Elskes Herzen | Swantje | Spurensuche | 3 |
| Rückweg Valtheris: Stoff für neue Segel | Swantje | Befreiung | 2 |
| Rückweg Heiligtum: Wohin das Wasser fließt | Ysolde | Spurensuche | 2 |

## Die Lotsenfahrt (`pilot`)
**In einem Satz:** Holt drei Boote zusammen und rudert sie am Seil in den Hafen, denn wer anstößt, verliert das letzte.
- Zwei Mannschaften sitzen auf ihren Inseln fest, bewacht von Gegnern. Ein drittes Boot treibt auf offenem Wasser.
- Die Boote fahren genau der eigenen Spur nach.
- Ein harter Stoß reißt das letzte Seil. Leichte Rempler und Stöße am Anleger zählen nicht.
- Ein losgerissenes Boot treibt aus Strudeln und von Felsen weg ins ruhige Wasser. So kentert niemand immer wieder an derselben Stelle.
- Im Hafen kommt der letzte Angriff, danach das Portal. Verloren ist der Auftrag nur, wenn alle fallen.
- **Umzug auf den Server:** Gerettete Boote hängen drüben wieder am Seil.

## Kapitelende
Beim ersten Besuch der Zuflucht nach dem Sieg stehen die Helden am Alten Steg. Zwei Boote legen an, dann erzählt ein kurzes Gespräch vom alten Mann, der den Sand küsst, und von Runas letzter Laterne. Das ist eine Szene im Spiel und kein Film: `src/render/film` ist unberührt.

## Was sich sonst geändert hat
- **Ebbe und Flut** wechseln auch auf den Inselkarten zu Fuß; die Leiste oben zeigt es.
- **Heimportal:** Es öffnet sich nicht mehr direkt neben Bewohnern, sonst sprach man mit ihnen, statt heimzukehren.
- **Ziele:** „Trockene Füße“ zählt nur Läufe mit Boot, „Leuchtfeuer“ nur selbst entzündete Feuer.
- **Freie Aufträge** können jetzt erst ab einem Abschnitt erscheinen (`from`). Ein benannter Gegner (`foe`) kann auch bei Siegeln und Bergungen im letzten Kampf stehen. Beides nützt auch der Wüste.

## Erfahrung
Es gilt die gemeinsame Regel: Kurve 2 bleibt, `LATE_XP` und `QUEST_GRIT` in `src/data/stages.ts` bremsen. **Wert für das Nebelmeer: `{ xp: 0.13, hp: 1.2 }`,** derselbe wie für die Frostkrone. Gemessen mit `e2e/etappenkurve.mjs`, je Klasse ein Held über die Etappen 1 bis 6, Grad Wanderer:

| Klasse | Level vor dem Kapitel | Level danach | Läufe | verloren | Stunden |
|---|---:|---:|---:|---:|---:|
| Wächter | 28,8 | 29,5 | 16 | 1 | 3,5 |
| Arkanist | 28,9 | 29,6 | 15 | 0 | 3,4 |
| Schattenläufer | 29,0 | 29,7 | 15 | 0 | 2,8 |
| Seelenrufer | 28,8 | 29,5 | 15 | 0 | 3,8 |

Level 30 bleibt damit den Etappen 7 und 8 vorbehalten.

## Geprüft
| Was | Ergebnis |
|---|---|
| Jeder Auftrag an jedem Ort mit dem Laufbot | 72 Läufe, 60 gewonnen. 2 hingen am Portal neben Onno (behoben), 8 der 10 Niederlagen lagen auf den Rückwegen |
| Ablauf des Kapitels | 40 gewürfelte Verläufe mit Niederlagen, immer bis zum Boss |
| Level über alle Etappen | steigt in jeder Etappe |
| Ausgeschaltet | kein Auftrag, kein Gespräch, kein Schauplatz; ein Stand, der das Kapitel kennt, bleibt unverändert |
| Dazukommen und neu laden, echter Dienst mit zwei Browsern | bestanden: Lotsenfahrt, Runa, Nebelglocken, Kielholz, Netzmeister |
| Gastgeber geht mittendrin | bestanden: Lotsenfahrt, Runa, Nebelglocken |
| Zu viert mit Leitungsabriss | bestanden: Lotsenfahrt, Runa, Nebelglocken |
| Bilder | Portal, Lotsenfahrt, Glocken, Feuer und Heimkehr angesehen, hochkant und quer (Heimkehr und Portal nur hochkant). Der Netzmeister und das Kielholz sind nicht im Bild geprüft |

Der Bot spielt dabei im Dienst, die Helden fallen nicht: Geprüft ist das Zusammenspiel, nicht die Schwierigkeit.

### Dabei gefunden und behoben
- **Dazukommen auf den Inselkarten scheiterte ganz:** Der Umzug auf den Server erwartete dort eine Seekarte. Jetzt prüft ein Test jede der sechs Karten.
- **Eine Niederlage gegen Runa zählte oft nicht.** Man erreicht sie meist ohne Kampf, also ohne Erfahrung, und der Lauf galt als nie versucht. Das Anlegen an ihrer Wacht bringt jetzt einmal 40 Erfahrung.
- **Kisten neben Onno** ließen sich nicht aufheben, weil das Gespräch vorging. Jetzt geht die Auftragslast vor.

Neue Tests: `tests/chapter.sea.test.ts`, `tests/world.chapter.sea.test.ts`. Koop nachstellen: `node e2e/kapitel-gemeinsam.mjs --etappe 6 --nur sea_pilot,sea_runa,sea_bells`.

## Stand: ruht
Das Kapitel ist spielbar und ausgeschaltet. Es wartet, bis die Missionen des Grundspiels nach `docs/MISSIONEN.md` (Zweig `kind-ptolemy-tos089`) umgebaut sind. Danach ist hier zu tun:
- **Eigener Abschnitt je Auftrag** (Regel 1): Heute teilen sich die Aufträge sechs Inselkarten und eine Seekarte.
- **Weg nach vorn** (Regeln 2 bis 4): Bergungen tragen noch zum festen Boot am Ende. Das Boot könnte am Ufer mitfahren wie der Wagen. Die Lotsenfahrt führt ihrer Art nach hinaus und zurück; ob das eine Ausnahme wird, ist zu entscheiden.
- **Verschiedene Abläufe je Ziel** (Regel 5): Heute steht an fast jedem Ziel ein Wachkampf.
- Bleiben können Geschichte, Gespräche, Belohnungen, Heimkehr, Lotsenfahrt und Umzug auf den Server.

## Offen
- **Rückwege:** Der Bot verliert sie öfter als die Inselaufträge. Er trägt dort schwächere Ausrüstung als ein erspielter Held; ob sie zu schwer sind, zeigt erst ein echter Spieler.
- **Handy hochkant:** Bei der Heimkehr liegen die Boote teilweise hinter den Kampfknöpfen.
- **Klang:** Die Boote benutzen vorhandene Geräusche.
