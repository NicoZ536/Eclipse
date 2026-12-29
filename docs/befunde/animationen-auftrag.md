# Auftrag: Bewegungen der Helden und Bosse auf Spitzenniveau

Der Auftraggeber: „du sollst in alle animationen von den spieler charakteren und von den bossen extrem viel arbeit stecken damit die richtig triple A aussehen“. Das ist die Messlatte. Dazu gilt: Fehler selbst merken und beheben, nicht darauf warten, dass er sie findet.

## Pakete

| Paket | Figuren | Eigene Dateien |
| --- | --- | --- |
| A1 | Wächter, Schattenläufer; dazu Gang, Lauf, Stand, Ausweichen, Treffer, Sturz und Aufstehen aller vier Helden | `strikes.ts`, `timing.ts`, `gaits.ts`, `locomotion.ts`, `reactions.ts`, in `repertoire.ts` und `clips.ts` die Stile dieser zwei |
| A2 | Arkanist, Seelenrufer | in `repertoire.ts` und `clips.ts` die Stile dieser zwei |
| A3 | hollow_stag, fallen_guardian, drowned_oracle, ash_tyrant, eclipse_heart, raven_hunter, wall_captain, chain_smith, high_priest, chain_master | deren `*_moves.ts`/`*_clips.ts` und Baupläne, `quad.ts` |
| A4 | snow_warden, frost_nurse, town_crier, bath_warden, boat_warden, forge_warden, kiln_warden, mill_warden, lodge_warden, archive_warden, belfry_warden | ebenso |
| A5 | cap_powder, cap_chainer, cap_watcher, cap_twins, cap_quarter, cap_houndmaster, cap_banner, cap_shield, cap_drummer, cap_ferryman, cap_surgeon | ebenso |
| A6 | councilman, chain_marshal, chain_daughter, chain_father, cloth_weaver, house_steward, light_keeper, net_master, fog_ringer, wreck_bosun, fleet_captain | ebenso |

Gemeinsame Dateien (`weight.ts`, `biped.ts`, `body.ts`, `motion.ts`, `pose.ts`, `figure.ts`) nur additiv ändern: neue Angabe mit Vorgabe, die alles andere unverändert lässt. Wer dort einen echten Fehler findet, behebt ihn klein und nennt ihn im Bericht.

## Was eine Spitzenbewegung ausmacht

1. **Kraftkette.** Die Hüfte dreht zuerst, dann Brust, Oberarm, Hand, zuletzt die Waffe. Gemessen am Ausgangsstand haben Hüfte, Brust, Hand und Waffe ihr Höchsttempo bei etwa der Hälfte der Handlungen im selben Bild: Der Körper schnappt als Ganzes. Das ist der wichtigste Fund und der größte Gewinn. Ein erster Schritt ist gemacht: `strike()` und `heavy()` lassen die Hüfte jetzt rund 50 bis 90 ms vorausgehen. Bewegungen, die nicht über diese beiden laufen (etwa die des Kettenführers), schnappen noch, ebenso viele Schläge, bei denen nur gebeugt statt gedreht wird. Vierbeiner sind ausgenommen, bei ihnen kostete es Wucht.
2. **Ausholen mit Absicht.** Gewicht geht sichtbar aufs hintere Bein, der Umriss sagt schon in der ersten Hälfte, welcher Schlag kommt. Das Ausholen kriecht bis zur größten Spannung weiter, statt einzufrieren.
3. **Wucht.** Kurze, schnelle Beschleunigung, klarer Treffer, danach trägt die Masse den Körper weiter: Schritt, Einsinken, Gegenbewegung der freien Hand. Schwere Waffen ziehen den Träger mit.
4. **Ausklang.** Nach dem Schlag setzt sich die Figur in zwei, drei abklingenden Bewegungen; Kopf, freie Hand, Stoff und Haar kommen später zur Ruhe als die Hüfte.
5. **Füße.** Sie stehen, wo sie stehen. Gewicht wird mit einem Schritt verlagert, nie durch Gleiten.
6. **Umriss.** Jede Schlüsselhaltung ist aus der Spielkamera (rund 30 Bildpunkte je Meter auf dem Telefon) als schwarze Fläche lesbar. Arme lösen sich vom Leib.
7. **Persönlichkeit.** Zwei Figuren mit gleicher Waffe schlagen verschieden: Alter, Beruf, Gemüt und Geschichte (Texte der Figur lesen). Eine Ansammlung gleicher Bewegungen mit anderen Zahlen genügt nicht.
8. **Übergänge.** Aus Lauf, Ausweichen und vorigem Schlag in die nächste Handlung ohne Sprung; Schlagketten fließen.
9. **Bosse:** Auftritt, jede Fähigkeit in jeder Phase, Phasenwechsel, Taumeln, Tod, dazu Stand und Gang. Spätere Phasen bewegen sich erkennbar anders als die erste.
10. **Helden:** jede Waffe mit leichter Kette, schwerem Schlag, allen Fähigkeiten, beiden Ultimates, dazu Blocken, Parieren, Ausweichen, Treffer, Sturz, Aufstehen, Trinken, Jubel und Ruhe.

## Unantastbar

- Die Simulation führt: Zeiten (`windup`, `active`, `recover`), Reichweiten, Treffer und Warnflächen bleiben unverändert. Beim Auslösen steht die Waffe am Ziel (`CONTACT`). Die Steuerung wird nicht träger.
- Griff und Hände: Die Waffe sitzt in der Hand, die zweite Hand am Schaft, nichts steckt im Leib, keine gebrochenen Gelenke, keine langgezogene Haut.
- Leistung: Rechenzeit der Bewegung je Figur höchstens so hoch wie vorher, gemessen über 30 gleiche Figuren, bester Lauf von vier. Keine Zuteilungen je Bild. Gepackte Figurenpakete je unter 85 kB (`tests/laden.test.ts`, Grenzen nicht anheben).
- Werte aus der Geschichte bleiben: Joren sitzt, Masken bleiben Masken, Hannos Bilder sind absichtlich nicht wach.
- Tests nie abschwächen, überspringen oder löschen.

## Werkzeuge

- `node tools/modelle/schwung.mjs <kennung …> [--nur <handlung,…>] [--auffaellig] [--json ziel]` misst jede Handlung: Ausholweg, Höchsttempo der Waffe, Reihenfolge der Kraftkette, längste Starre, größter Ruck, Fußgleiten, Ausklang. Vorher einmal für alle eigenen Figuren laufen lassen und die Werte sichern. Die Schwellen sind Hinweise, kein Ziel: Eine Bewegung ohne Meldung kann schlecht aussehen, eine mit Meldung gewollt sein. Es misst nur Phase 1 und nur aus dem Stand.
- `node tools/modelle/bewegung.mjs <ordner> <id …> --clips @<handlung>,… --n 12 --groesse 2400x1600` zeichnet Bildfolgen.
- `figures.html?id=<id>&act=<handlung>,intro,phase,stagger,death&at=-0.3,-0.15,-0.08,-0.04,0,0.04,0.08,0.15,0.3` zeigt Zeitpunkte um das Auslösen, `&view=game` aus der Spielkamera, `&yaw=` von allen Seiten.
- `tests/figures.motion.kit.ts` (Gleiten, Ruck, Umkehr), `tests/figures.griff*`, `tests/figures.waffe.boden*`.

## Ablauf je Figur

1. Texte und Fähigkeiten lesen, alle Bewegungen messen und als Bildfolge von mindestens zwei Seiten ansehen, vergrößert.
2. In zwei Sätzen festhalten, wie sich genau diese Figur bewegt und warum.
3. Bewegungen neu aufbauen, nicht nur nachregeln, wo die Haltungen schwach sind.
4. Wieder messen und ansehen: enge Zeitschritte um den Treffer (alle 1/60 s), aus der Spielkamera und nah, von vorn, seitlich und hinten, jede Phase. Jeden Fehler selbst suchen und beheben, bevor die Figur als fertig gilt.
5. Im laufenden Spiel ansehen, mindestens eine Bildfolge je Figur.
6. Committen und pushen. Nächste Figur.

Danach alle eigenen Figuren noch einmal unvoreingenommen durchsehen, die schwächsten fünf Bewegungen je Paket ein zweites Mal überarbeiten.

## Prüfungen vor jedem Push

`npx tsc --noEmit`; `npx vitest run tests/figures tests/render.motion tests/modelle.spannung tests/laden`; bei Helden zusätzlich `tests/render.fx`. Der Rechner hat vier Kerne: nicht mehrere schwere Läufe zugleich.

## Bericht

`docs/befunde/animationen-<paket>.md`: je Figur die zwei Sätze zur Bewegungsidee, was sich geändert hat, Messwerte vorher und nachher, ein Bogen vorher/nachher (`.jpg`, unter 600 kB), was im laufenden Spiel angesehen wurde und was offen oder ungeprüft ist. Ehrlich, auch wenn etwas nicht gelungen ist.
