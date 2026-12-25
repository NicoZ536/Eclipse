# Die Unterstadt von Valtheris – Arbeitsblatt für Etappe 7

Verbindlich für alles, was zu E7 gehört. Plan: `INHALTE.md` Abschnitt 3. Stil der Texte: `SCHREIBSTIL.md`, Stil der Bilder: `GRAFIKSTIL.md`.
Kennung des Gebiets: `undercity`. Schalter: `UNDERCITY_READY` in `src/data/stages.ts` (Etappe 7), bleibt bis zur Freigabe aus. Sie öffnet sich nach Runas Sieg im Nebelmeer; der Schlüssel zur Kellertür kommt von ihr.

## Geschichte in fünf Sätzen
1. Als Karhaz die Stadt angriff, flohen vierhundert Leute durch die Keller hinaus (Miras Wachbuch). Sechzig weitere kamen zu spät und versteckten sich in den tieferen Kellern, weil Wenzel ausgerufen hatte, dort sei es sicher.
2. Dann standen die Toten auf. Der Rat schloss die große Kellertür ab, damit keine Verlorenen den vierhundert nachlaufen, und sagte niemandem, dass noch sechzig Leute unten waren.
3. Die Leute unten sind verhungert und wissen nicht, dass sie tot sind und dass oben wieder Tag ist.
4. Ratsherr Osric hat damals den Schlüssel umgedreht. Er bereute es, ging selbst hinunter und hält die Tür seitdem von innen zu, weil er sich vor der Rache der Leute fürchtet.
5. Die Helden schließen auf. Die Leute wollen keine Rache, sie wollen nur hinaus.

- **Warum jetzt:** Der Rat hat einen zweiten Schlüssel zur Kellertür mit Runas Schiffen aufs Meer geschickt. Nach dem Nebelmeer (E6) bringen die Helden ihn mit, und Ysolde findet heraus, wozu er gehört (`talk_ysolde_underway`).
- **Danach:** Maera verabschiedet die Toten. Ysolde schreibt die Namen auf, und damit ist ihr Buch fertig.
- **Öffnet:** die Gänge. Die Leute haben hundert Jahre lang gegraben, um hinauszukommen.

## Regel Stille (`src/sim/world/noise.ts`)
Alle Gegner hier sind blind. Sie hören, und was sie berühren, spüren sie.

| Geräusch | Reichweite |
|---|---|
| stehen, langsam gehen, Deckung halten | 0 bis 2 m |
| laufen auf Moos und Erde | 3 m |
| laufen auf Stein | 7 m |
| laufen durch Wasser | 11 m |
| ausweichen | 8 m |
| leichter Angriff | 9 m |
| schwerer Angriff, Fähigkeit | 13 m |
| Glocke läuten | 26 m |

- **Ruhige Gegner** gehen zum Geräusch und tasten dort. Erst wer in ihrer Nähe noch einmal zu hören ist, wird angegriffen.
- **Im Kampf** verliert ein Gegner jeden, der 2 s lang still ist und weiter als 2,2 m weg steht. Er schlägt dann dorthin, wo er zuletzt etwas gehört hat.
- **Glocken** (`chime`, 6 je Karte und mehr) kann man läuten. 6 s lang laufen alle Gegner in Hörweite dorthin, auch mitten im Kampf. Danach ist die Glocke 14 s still.
- **Anzeige:** Zustand `loud` (Stufe 1 bis 3) am Helden und ein Ring am Boden, so weit wie das Geräusch reicht. Er erscheint nur, wenn ihn jemand hören könnte.
- **Begleiter** gelten als still, solange die Helden nicht kämpfen.

## Gegner (Material: fahle Haut, Lumpen, Kerzenwachs, Erde, Messing)
| ID | Name | Gestalt | Bewegungen |
|---|---|---|---|
| `cellar_dweller` | Kellerbewohner | hager, tastet mit langen Armen voraus, Binde über den Augen, Decke um die Schultern | attack1, slam |
| `wall_listener` | Horcherin | dünn, Kopf schief, hält ein Trichterohr aus Blech an den Kopf, Schal | cast, roar |
| `tunnel_digger` | Stollengräber | breit, gebückt, Spitzhacke, Helm mit erloschener Kerze, taucht in die Erde ab | attack1, slam, dash, spawn |
| `bell_bearer` | Schellenträger | Joch über den Schultern, daran Handglocken, langer Mantel | cast, castGround |
| `cave_bat` | Stollenfledermaus | große Ohren, zerrissene Flughäute, klein | attack1, leap |
| `beam_carrier` | Balkenträger | Riese, trägt einen Stützbalken quer über dem Nacken | slam, sweep, throw, roar |

## Bosse
- `town_crier` **Wenzel, der Ausrufer** (Zwischenboss, zwei Phasen): Er rief damals aus, dass alle in den Keller sollen, dort sei es sicher. Er ruft es noch immer.
  Regelprobe: Er ist selbst laut. Blinde Verlorene, die er herbeiruft, laufen zum lautesten Geräusch, und wer still ist, bringt sie dazu, auf Wenzel loszugehen.
- `councilman` **Osric, der Ratsherr** (Boss, drei Phasen): Robe, Amtskette, riesiger Schlüsselbund, hinter ihm die Kellertür.
  1. **„Ruhe im Saal!“** Er hebt den Hammer und lauscht. Wer sich dann bewegt oder angreift, wird getroffen.
  2. **Die Tür bebt.** Die Leute drängen durch eine Bahn herein und laufen zur nächsten läutenden Glocke. Wer eine Glocke so läutet, dass die Bahn durch Osric geht, bricht seine Deckung.
  3. **Er schließt sich ein.** Hinter Ketten ist er unverwundbar. Alle Glocken müssen kurz nacheinander läuten (allein 2, zu zweit 3, sonst 4), dann öffnen die Leute ihm die Ketten.

## Funde (`src/data/items/undercity.ts`)
17 Stücke, die es nur bei eingeschalteter Etappe gibt: Grubenzeug (schwer) und Leisetreter (Gewand) zu je fünf Teilen, Kellerschlüssel, Letzte Kerze, Gräberring, Glockenring und drei Einzelstücke, die von der Regel leben.
| Stück | Wirkung |
|---|---|
| Filzsohlen (Stiefel) | Wer 1 s still stand, trifft mit dem nächsten Angriff 60 % härter. Schritte sind in der Unterstadt halb so weit zu hören. |
| Wenzels Federhut (Helm) | Eine Fähigkeit ruft durch 6 m: 130 % Geistschaden und 2 s Schweigen, höchstens alle 6 s. |
| Osrics Schlüsselbund (Amulett) | Ein schwerer Treffer sperrt den Gegner 2 s ein und verursacht 160 % Schaden, höchstens alle 6 s. |

## Karte
Keller, Gewölbe und gegrabene Gänge. Füllung `SOLID.wall` um gemauerte Räume, `SOLID.cliff` um Gänge. Böden: `tile` und `stone` (laut), `dirt` und `moss` (leise), `shallow` (sehr laut).
Durch jeden Kampfraum führt ein leiser Weg aus Moos oder Erde. `thing('chime', …, { prompt: 'Glocke läuten', hold: 0.3, radius: 0.9, state: 0 })`: ein bis zwei je Kampf- und Siegelraum, vier im Bossraum.
Neue Requisiten: `cellar_door`, `prop_beam`, `bunk`, `candle_wall`, `chalk_wall`, `dug_earth`.

## Ereignisse
| ID | Name | Worum es geht |
|---|---|---|
| `under_sleepers` | Der Schlafsaal | an Schlafenden vorbei zur Truhe, ohne sie zu wecken |
| `under_knock` | Klopfzeichen | drei Rohre in der richtigen Reihenfolge anschlagen |
| `under_bread` | Das letzte Brot | teilen, essen oder dem Wächter der Kammer abkaufen |
| `under_names` | Die Namenswand | Namen lesen, Kerze anzünden, eine Seele geht |
| `under_dig` | Der verschüttete Gang | freigraben ist laut, solange kommen Gegner |
| `under_well` | Der Brunnenschacht | ein Stein im Brunnen lockt alle Gegner der Umgebung an |
| `under_socks` | Die Strickerin | sie schenkt Filzsohlen: Schritte sind bis zum Laufende halb so laut |
| `under_vote` | Das Ratsbuch | nachträglich fürs Aufschließen stimmen oder die Ratskasse mitnehmen |

## Freischaltung und Lohn
Ein Level über dem Nebelmeer (32 mit Kapiteln, 27 ohne). Tor: Boss `fleet_captain`. Rohstoff `bellbrass` (Glockenmessing).
Werkzeug: keins. Die Gänge sind die neue Möglichkeit.

## Gänge (zwei Gebiete in einem Lauf)
Ist ein Gebietsboss besiegt und kennt man die Gänge (Osric einmal besiegt), öffnet sich neben dem Portal ein Gangeingang. Man wählt dort eines der verbundenen freien Gebiete.
Dahinter liegt das zweite Gebiet: Segen, Tränke, Leben und Funde bleiben, die Gegner sind dort ein Level stärker. Gebiete, die unter der Erde verbunden sind, stehen in `src/data/tunnels.ts`.

## Kapitel
Fünf Abschnitte und Osric, dazu acht freie Aufträge unten, zwei Rückwege nach oben und Brannocs Wunsch: 16 Aufträge, 15 Läufe bis zum Ende. Texte in `src/data/chapters/undercity.ts`, Karten in `gen/sections/undercity.ts` und `gen/regions/undercity_{story,free}.ts`, Höhepunkte in `src/data/quests/moments/undercity.ts`. Messwerte: `befunde/kapitel-unterstadt.md`.

**Was hier anders ist**
- **Überraschung** (`sim/combat/unheard.ts`): Der erste Treffer auf jemanden, der nichts gehört hat, zählt doppelt.
- **Vorbeischleichen** (`sim/world/stealth.ts`): Wer ungehört an einer Wache vorbeikommt, bekommt Erfahrung und eine Atempause.
- **Stillhalten** (`hush`): Knirscht die Decke, bleibt man stehen. Sie stürzt dort ein, wo es am lautesten ist.
- **Ansturm** (`rush`): Läutet eine Glocke, rennen die Leute hinter der Tür dorthin und alles um, was im Weg steht.
- **Der Glocke nach** (`bell`): Wer läuft, läutet, und die Leute folgen. Wer schleicht oder steht, schweigt, und sie warten. Vor jedem Treffpunkt ist etwas anderes zu tun.

**Was Osric prüft, wird vorher geübt**

| Osric | geübt in |
|---|---|
| „Ruhe im Saal!“: stehen bleiben | Dreimal kurz, Drei Türen quietschen, Fledermäuse in den Glocken (Stillhalten) |
| Die Leute rennen ihn um, wenn die Glocke richtig hängt | Frisches Brot, Urgroßvaters Schlösser (Ansturm) |
| Zwei Glocken zugleich | Fledermäuse in den Glocken und der Weg zu ihm |

**Lager am Start:** Mit jedem Abschnitt kommt am Abstieg etwas dazu: Kerzen, Wenzels Aushang, Gretas Glocke, der gedeckte Tisch mit Greta, die Bank mit den Leuten. Nach Osric sind sie oben.
**Schlussszene** (`sim/world/underEnd.ts`): Die Tür geht auf, zwölf Leute gehen an Osric vorbei. Zum Gespräch stehen er und Greta bei den Helden.

## Film
**Abschluss `u_close` (24 s)** kommt nach dem Ergebnis, wenn Osric für jemanden in der Gruppe zum ersten Mal gefallen ist (`run.firstWin`); alle sehen ihn. Ohne Stimme, die Untertitel erzählen.
| Bild | Text |
|---|---|
| Die Leute warten im Kerzenlicht, die große Tür geht auf | „Dann gehen beide Flügel der großen Tür auf.“ „Hundert Jahre haben sie darauf gewartet. Keiner drängelt.“ |
| Sie steigen die Treppe hinauf in den Morgen | „Oben geht gerade die Sonne auf.“ „Wer hundert Jahre im Keller war, bleibt da erst einmal stehen.“ |
| Greta wartet in der Tür, bis Osric nachkommt | „Osric traut sich als Letzter hinaus. Greta wartet auf ihn.“ „Die Tür lassen sie offen.“ |
