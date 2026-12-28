# Gesichter, Paket 2: Gäste und Leute aus dem Grenzland

Stand 28.12.2026, Zweig `claude/figuren-gesichter-2`. Auftrag: `gesichter-auftrag.md`. Alle 16 Figuren haben jetzt eigene Augen mit Weiß, Iris, Pupille, Lichtpunkt, Lid und Wimpernkante. Sie blinzeln und blicken umher; wo der Mund zu sehen ist, lächelt und spricht er.

## Je Figur

| Figur | Charakter | Augen | Mund |
|---|---|---|---|
| Jost (`npc_jost`) | Stallknecht, pfeift auf zwei Fingern | offen, grünbraun, außen hochgezogen | schiefes Grinsen |
| Lore (`npc_lore`) | Zimmermädchen, hört lieber zu | groß, graublau, lange Wimpern | klein, klarer Bogen |
| Ruprecht (`npc_nameless`) | alter Dachdecker, sucht seinen Namen | hellgrau, außen gesenkt, schwere Lider, Tränensäcke | schmal, Winkel leicht gesenkt |
| Der Kräftige (`npc_woodcutter`) | ruhig, zuverlässig | dunkelbraun, breit, kantig | gerade im Bart |
| Der Alte (`npc_woodcutter1`) | heiter, wettergegerbt | graugrün, vom Lachen schmal | lächelt im Bart |
| Der Rotschopf (`npc_woodcutter2`) | jung, aufgeweckt | leuchtend grün, steil angesetzt | ein Winkel schon oben |
| Kind (`npc_kid`) | neugierig | rund und braun, größer als bei Erwachsenen, ohne Puppenblick | klein, Zähne blitzen |
| Henrike (`npc_guest_archive`) | Schreiberin, genau und begeistert | tintengrün, wach, hinter der erhaltenen Brille | fein, etwas spitz |
| Mirja (`npc_guest_bath`) | herzliche Bademeisterin | blaugrün, weit offen, Wimpern | breit, warm |
| Anselm (`npc_guest_belfry`) | schwerhöriger Glöckner | groß, himmelblau, weit offen, Tränensäcke | vom Bart verdeckt, daher keiner |
| Peer (`npc_guest_boathouse`) | Fischer, redet wenig | blasses Seegrau, zusammengekniffen | gerade im Bart |
| Ragna (`npc_guest_chainforge`) | geradlinige Schmiedin | stahlblau, kantig, fester Blick | gerade, ein Winkel minimal höher |
| Bruna (`npc_guest_kiln`) | herzliche alte Köhlerin | dunkelgrün, außen gesenkt, schwere Lider, Tränensäcke | schmale Lippen, lächelt viel |
| Jorid (`npc_guest_lodge`) | Jägerin, misstrauisch | hellgrün, schräg, halb gesenktes Lid, unruhiger Blick | gerade, streng |
| Bertil (`npc_guest_mill`) | kugelrunder, fröhlicher Müller | klein, rund, haselbraun | unter dem Schnurrbart verdeckt, daher keiner |
| Wendel (`npc_guest_shepherd`) | gut gelaunter Hirte | moosgrün, vom Wetter schmal | breites Lächeln im Bart |

Die Berufsvarianten der drei Körper und des Kindes nutzen dieselben Dateien und haben die Züge ohne Weiteres. In der Unterstadt deckt die Binde die Augen weiter ab.

## Umsetzung

- **Zwölf Figuren mit Kopf in der Modelldatei:** Züge in `tools/modelle/nachbesserungen.mjs`, Mienen in den Bauplänen.
- **Mirja, Ragna, Bruna, Jorid:** Ihr Kopf steht im Bauplan. Der neue Baustein `src/render/figures/parts/livevisage.ts` legt bewegliche Züge auf denselben Schädel. Nase, Brauen, Haar und Rußflecken sind unverändert. Die Mundfalten weichen jetzt dem Lächeln aus, und Jorids Narbe beginnt unter dem Auge statt darüber.

## Änderungen an gemeinsamen Werkzeugen

Alles ist abwärtsverträglich: Ohne die neuen Angaben gelten die bisherigen Werte. Andere Modelldateien wurden nicht neu gerechnet.

- `nachbessern.mjs`
  - Neue Form `level`: ebnet vorstehende Knopfaugen (bis 2 cm) und alte Mundkerben ein.
  - Höhenabfrage über ein Raster: vorher Minuten, jetzt etwa 8 s je Figur, Ergebnis bytegleich (an Jost geprüft).
  - Skelett je Figur nur einmal geladen; ein Neuladen nach der ersten Datei ließ Läufe abbrechen.
  - Eine Nase, die in die Augenfläche ragt, hebt das Auge nicht mehr an.
- `gesicht.mjs`: `sockets` für beide Augen; `lips` mit `tooth`, `row` (Zahnreihe) und `steep` (vorspringender Bart).
- `fineface.ts`, `rig.ts`, `character.ts`: `lean` neigt den Weg des Lids. Wo das Gesicht nach unten vortritt, stand das Lid sonst bis zu 1 cm ab. Dazu `tempered` für ganze Baupläne.
- `face.ts`: `visage` kann Augen und Mund weglassen (`bare`).
- `tests/figures.blick.test.ts`: Bei Figuren mit Augenbinde zählt der helle Stoff nicht als Augenweiß. Die Grenze selbst ist unverändert.

Nebenbei behoben: Die Binde des Rotschopfs der Unterstadt saß auf der Stirn und sitzt nun vor den Augen.

## Geprüft

- **Vergrößert angesehen:** alle 16 in Ruhe und mit geschlossenen Lidern aus mehreren Winkeln; alle 14 sichtbaren Münder in Ruhe, beim Lächeln und beim Sprechen (Ausschnitt 13 bis 24 cm). Den Seitenblick habe ich im Bild an Jost, dem Kind, Henrike, Mirja, Ragna, Bruna und Jorid geprüft, bei allen anderen nur über `figures.blick`.
- **Mittlere Netzstufe** (`net=near`): alle 16, dazu neun Berufsvarianten in der Nahstufe.
- **Im Spiel:** Gesprächskamera bei Peer, Jorid, Bertil und Henrike. Film `u_close` (Unterstadt) mit den Binden. In den Standbildern aus `m_close` war keine der geänderten Figuren von vorn zu sehen.
- **Tests:** `tests/modelle` 278, `figures.alle` und `figures.sitz` 94, `figures.guests`, `figures.folk`, `figures.morning` und `audio.coverage` 168, alle grün. `figures.blick`: alle Figuren dieses Pakets grün (sechs fremde rot, siehe unten). `tsc --noEmit` ohne Fehler.
- **Zweiter Lauf** von `nachbessern.mjs`: „nichts zu tun“ für alle zwölf. Größte Spieldatei 123,7 kB.
- **Bildnisse:** die acht vorhandenen (`npc_guest_*` ohne Wendel) neu gezeichnet und angesehen. Für die übrigen Figuren gibt es keine.
- **Zerlegen** entfällt: Bewohner bleiben laut `figuren-module.md` weich.

## Offen

- `figures.blick` ist für sechs fremde Figuren rot, schon im Ausgangsstand 95ed299f: `c_hunter`, `chain_daughter`, `chain_father`, `npc_arnulf`, `npc_frauke`, `npc_merchant`. Nicht angefasst.
- Svea (bei Bertil) und Finn (bei Bruna) haben Augen mit Weiß, Iris und Lichtpunkt, blinzeln aber nicht: Die Mimikknochen gibt es je Figur nur einmal, und die gehören dem Erwachsenen.
- Farbflecken der Vorlage abseits der Züge blieben stehen, etwa der rötliche Streifen in Peers Schnurrbart und ein brauner Fleck neben der Nase des Alten.
- Im äußersten Halbprofil (etwa 45°) steht das abgewandte Lid bei Jost noch wenige Millimeter vor.
