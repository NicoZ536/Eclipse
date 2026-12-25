# Das Jagdbrett – Arbeitsblatt für Etappe 3

Verbindlich für alle, die an E3 bauen. Geschichte: `INHALTE.md`, Abschnitt 3, E3. Texte: `SCHREIBSTIL.md` und `GESCHICHTE.md`. Stil: `GRAFIKSTIL.md`.
Keine Umfärbungen, keine Platzhalter, kein Rot außer an Angriffen. Alle Fassungen gelten allein mit Begleiter bis zu viert.

## Worum es geht
Zwölf Hauptleute haben für Karhaz die Kette zur Sonne hinaufgezogen. Jeder behielt ein Glied als Lohn. Solange er es trägt, kann er nicht sterben; darum sind sie nach
hundert Jahren noch da. Jorid (gerettet aus dem Jägerhaus) kennt ihre Gesichter und zeichnet sie auf. Brannoc schmilzt jedes Glied ein, damit niemand daraus eine neue
Kette schmieden kann. Elf Hauptleute sind in den bekannten Gebieten. Vom zwölften, Kasimir, findet man am Ende nur das leere Lager: Er ist in die Wüste geflohen (E4).

## Ablauf für den Spieler
1. **Freischaltung:** Jorid lebt im Hof (`door_lodge`) und hat erzählt, was sie gesehen hat (`talk_guest_lodge`). Dann steht im Hof das Jagdbrett. Vorher ist es nicht da.
2. **Wahl am Brett:** höchstens **eine Jagd** und **ein Auftrag** zugleich; beides lässt sich jederzeit tauschen oder abhängen. Beides steht im Spielstand der Welt.
3. **Jagd im Lauf:** Jede Jagd ist ein eigener Auftrag (`captain`) in einem eigenen Abschnitt des Gebiets: erste Spur hinter einem Ablauf → Wachen und zweite Spur → Lager →
   bei halbem Leben rennt der Hauptmann sichtbar den Weg entlang, wirft hinter sich, was zu ihm passt, und macht bei seinen Leuten Halt → letzter Kampf im Versteck mit
   eigenem Höhepunkt → Kettenglied, Truhe, Erfahrung. Danach öffnet sich dort der Heimweg. Das Gebiet bleibt für freie Expeditionen offen, darin steht aber kein Hauptmann mehr.
4. **Auftrag im Lauf:** ändert den ganzen Lauf für alle (Regel unten) und zählt für den, der ihn trägt. Abgerechnet wird beim Sieg über den Gebietsboss oder mit dem Kettenglied.
   Auf einer Jagd genügen weniger starke Gegner und Trupps (`huntNeed`), eilige Aufträge bekommen drei Minuten mehr (`HUNT_TIME`).
5. **Danach:** Jedes Glied sieht man am Brett neben der Schmiede: Dort hängt eine Kette mit elf Haken, je Glied ein Barren mehr. Brannoc macht aus jedem Glied außerdem ein kleines
   Stück, das nur auf Jagden hilft (`data/hunts/perks.ts`). Ab 3 und 6 Gliedern zeichnet Jorid neue Gesichter.
6. **Der letzte Zettel:** Nach elf Gliedern dreht Jorid den zwölften Zettel um und geht selbst mit an den Waldrand (`hunt_last`, Merker `hunt_last_camp`). Ihr Gespräch danach öffnet Etappe 4.

In der Gruppe gilt die Jagd des ersten Spielers (Reihenfolge der Plätze), dessen Ziel in diesem Gebiet liegt; der Sieg zählt für alle. Jeder Auftrag gilt für alle, belohnt wird, wer ihn trägt.

## Technik
- `contracts/ids.ts`: `CAPTAIN_IDS`, `SOLDIER_IDS` (der Kriegshund heißt `war_hound`). `data/hunts/captains.ts` (`CAPTAINS`), `data/hunts/jobs.ts` (`JOBS`), Werte in `data/stages.ts` (`HUNT`).
- Wahl: `StorySave.board?: { hunt?, job? }`, geht als `PlayerSetup.board` in die Simulation. Am Portal ist die Jagd vorgewählt (`meta/board`, `huntSpec`), daneben steht die freie Expedition.
- `data/quests/captain.ts` führt die Jagd (`w.mem.hunt`), `data/hunts/flights.ts` die Einlagen auf der Flucht, `data/quests/moments/hunts.ts` die Höhepunkte, `data/hunts/quests.ts` Texte und Abläufe je Zettel.
  Karten: `sim/world/gen/sections/hunts.ts` (Grundrisse) und `sim/world/gen/regions/hunts/` (Räume). `sim/world/hunts/jobs.ts` führt die Aufträge.
- Neue Objekte: `hunt_board` (Hof), `hunt_track` (Spur, `data.captain`, `data.k`), `hunt_camp` (Lager, nicht benutzbar), `hunt_find` (Fund eines Auftrags, `data.job`).
- Hauptleute sind Zwischenbosse über `defineBoss` mit Arena `mem.den` (Vorbild: `mill_warden`), eine Kampfphase je Begegnung. Die Flucht führt das Jagdgerüst, nicht der Hauptmann.
- Fliehen: Bei halbem Leben wechselt der Hauptmann in Phase 2 (Übergang von `defineBoss`), dann führt ihn das Gerüst (`captain_flee`): Er läuft höchstens 15 m voraus und wartet sonst, verliert unterwegs höchstens
  ein Zehntel seines Lebens und behält im Versteck seine Wunden. Was er im Lager aufgestellt hat (Zonen, Helfer), verschwindet. Dazukommen darf man bis zum Lager und wieder, sobald er im Versteck wartet.
- `HUNTS_READY` (`data/hunts/captains.ts`) bleibt `false`, bis alles fertig und geprüft ist.

## Die elf Hauptleute
Alle tragen das Kettenglied sichtbar am Körper, jeder anders. Dazu Reste des Dienstpanzers von Karhaz: kantig, geschwärzt, Sonnenzeichen herausgekratzt.
| id (Gebiet) | Name | Gestalt, Glied | Gewohnheit (Regel des Kampfs) | Flucht und Spuren |
|---|---|---|---|---|
| `cap_houndmaster` (Wälder) | Rurik, der Hundeführer | sehnig, Pelzkragen, drei Leinen; Glied als Halsband seines ersten Hundes am Gürtel | Pfeift drei Hunde herbei; jeder tote Hund macht ihn 4 s verwundbar, weil er hinsieht | folgt der Meute; Pfotenspuren, abgenagte Knochen |
| `cap_banner` (Wälder) | Gerlind, die Fahnenträgerin | groß, zerfetzte Fahne auf langer Stange; Glied als Spitze der Stange | Rammt die Fahne ein: im Kreis sind ihre Leute stärker. Die Fahne lässt sich umschlagen | nimmt die Fahne mit; Stofffetzen, Loch der Stange |
| `cap_shield` (Valtheris) | Baldur, der Schildherr | massig, Turmschild aus einem Stadttor; Glied als Griff des Schildes | Von vorn unverwundbar. Rennt er gegen eine Wand oder dreht er sich nach dem Köder, liegt der Rücken frei | schleift den Schild; Schleifspur, zerbrochene Türangel |
| `cap_drummer` (Valtheris) | Tjark, der Trommler | rundlich, große Kesseltrommel vor dem Bauch; Glied als Trommelring | Schlägt einen Takt: Jeder vierte Schlag ist eine Ringwelle mit Lücke. Treffer im Takt bringen ihn heraus | trommelt beim Laufen; verlorener Schlägel, Trommelfell |
| `cap_ferryman` (Heiligtum) | Imke, die Flößerin | breitschultrig, Stakstange, Tangumhang; Glied als Anker am Seil | Zieht mit dem Anker Bahnen durch den Raum, die 5 s nass bleiben; auf nassen Bahnen rutscht sie weit und Helden auch | geht durchs Wasser; nasse Tritte, Seilstück |
| `cap_surgeon` (Heiligtum) | Doktor Veit, der Feldscher | dürr, Lederschürze, Glasflaschen; Glied als Klammer an seiner Tasche | Stellt drei Flaschen auf, die ihn und seine Leute heilen. Zerschlagen verletzen sie ihn | verbindet sich unterwegs; Verbände, leere Flasche |
| `cap_powder` (Aschelande) | Alma, die Sprengmeisterin | klein, Brille, Fässer auf dem Rücken; Glied als Zündring am Finger | Legt Fässer mit Lunte. Helden können sie mit einem Schlag wegstoßen, auch zu ihr | sprengt hinter sich; Lunte, verkohltes Fass |
| `cap_chainer` (Aschelande) | Bodo, der Kettenknecht | riesig, Ketten um beide Arme; Glied verbindet die beiden Ketten | Kettet zwei Helden (allein: Held und Begleiter) aneinander: Zu weit auseinander tut es weh; spannen sie die Kette über ihn, fällt er | Kette schleift; Rostspur, gesprengte Schelle |
| `cap_watcher` (Zitadelle) | Selma, die Turmwache | schlank, Fernrohr, Armbrust auf Dreibein; Glied als Ring des Fernrohrs | Zielt lange auf einen Helden, Schanzkörbe fangen den Schuss ab. Nach drei Fehlschüssen lädt sie 5 s nach | wechselt die Stellung; Bolzen, Fernrohrdeckel |
| `cap_twins` (Zitadelle) | Hanno, der Doppelgänger | elegant, halbe Spiegelmaske; Glied zu zwei Hälften gebogen | Stellt zwei Spiegelbilder auf. Nur der echte wirft einen Schatten. Wer das falsche trifft, bekommt eine Splitterwelle | Spiegelscherben, ein einzelner Handschuh |
| `cap_quarter` (Frostkrone) | Ottmar, der Quartiermeister | dick, Pelz über Pelz, Schlüsselbund; Glied als größter Schlüsselring | Trägt drei Pelze: jeder schützt ihn ganz vor einer Art Angriff (leicht, schwer, Fähigkeit), bis man ihn herunterschlägt. Zuletzt friert er selbst | verliert Vorräte; Brotrinde, Schlüssel |

## Karhaz' Soldaten (acht Gegnerarten)
Trupps begleiten die Hauptleute und stehen danach selten in jedem Gebiet. Verlorene in Resten von Rüstungen, menschlich, aufrecht, anders als die wilden Verlorenen.
| id | Name | Rolle | Was er tut |
|---|---|---|---|
| `sol_pike` | Pikenier | skirmisher | langer Stich in gerader Bahn, hält Abstand |
| `sol_shield` | Schildknecht | tank | geht vor den Schützen, blockt von vorn, Schildstoß |
| `sol_crossbow` | Armbrustschütze | ranged | zielt sichtbar, ein harter Bolzen, lädt lange nach |
| `sol_drum` | Trommlerin | support | treibt Verbündete an, solange sie trommelt |
| `sol_medic` | Feldhelfer | support | richtet einen gefallenen Soldaten nach 4 s wieder auf, wenn man ihn lässt |
| `sol_hook` | Kettenwerfer | drainer | zieht einen Helden mit Haken heran |
| `sol_sapper` | Schanzgräber | bruiser | schlägt Pfähle ein, die Wege 8 s sperren und zerschlagen werden können |
| `war_hound` | Kriegshund | swarm | schnell, umkreist, beißt von hinten |

## Aufträge der Bewohner
Vierundzwanzig Aufträge: acht Regeln, je drei Gebiete oder Stufen. Jede Regel ändert, wie man spielt; der Auftraggeber sagt in einem Satz, warum.
| Regel | Was sich ändert | Auftraggeber |
|---|---|---|
| `parcel` Zerbrechliche Fracht | Paket mit 5 Rissen; jeder Sturz und jeder schwere Treffer macht einen Riss. Heil ans Ziel | Corvin, Peer, Ysolde |
| `gather` Sammeln | sechs Funde liegen verstreut in den Räumen des Gebiets, vier genügen, alle sechs geben mehr | Bruna, Bertil, Maera |
| `dry` Ohne Tränke | keine Tränke, dafür heilt jeder geräumte Raum | Mirja, Maera, Talla |
| `swift` Eilig | der Boss muss vor Ablauf der Zeit fallen; jeder Raum gibt Zeit dazu | Talla, Corvin, Anselm |
| `elites` Die Starken | jeder Kampf hat einen Elitegegner mehr, der doppelte Beute lässt | Brannoc, Talla, Ragna |
| `patrol` Gesucht | alle 75 s sucht ein Trupp Soldaten die Gruppe; drei Trupps besiegen | Jorid, Reesa, Ragna |
| `standing` Alle bleiben stehen | niemand darf zu Boden gehen; einmal verzeiht der Auftrag | Maera, Mirja, Reesa |
| `pages` Verlorene Seiten | drei versteckte Seiten hinter Geheimwänden und in Nebenräumen | Ysolde, Henrike, Anselm |

Belohnung: Rohstoffe nach Schwere (`HUNT.jobs`). Erfüllte Aufträge bleiben wiederholbar mit halber Belohnung.

## Abnahme
Jeder Hauptmann allein und mit zwei bis vier Spielern in der Simulation; jede Jagd auf ihrer Karte vollständig erreichbar (`tests/missions.shape`, `missions.hunts`, `world.hunts.play`); alle Aufträge erfüllbar und
scheiterbar; alter Spielstand ohne Brett lädt unverändert; Browserlauf quer und hochkant.
