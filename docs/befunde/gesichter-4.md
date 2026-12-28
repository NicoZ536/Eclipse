# Gesichter, Paket G4

Stand 28.12. Zweig `claude/figuren-gesichter-4`, Auftrag: `gesichter-auftrag.md`.

![Übersicht: Reesa (unverändert), Maera, Talla, Ysolde, Swantje · Seraphe, Ilvara, Renn, Aldric, Arkanistin · Karhaz, Sonnenhüter, Sonnenhüterin, Linn, Karhaz im Film](gesichter-4/uebersicht.jpg)

## Je Figur

| Figur | Charakter → Augen und Mund |
|---|---|
| `npc_maera` | gütig und müde → große, schwere Lider, außen gesenkt, Tränensäcke, tiefbraune Iris; volle Unterlippe, sanft gehobene dünne Brauen |
| `npc_talla` | laut und herzlich → schmale Lachaugen, von unten hochgeschoben, graugrün mit Goldkranz, kurze helle Wimpern; breiter Mund mit hohen Winkeln, dicke gerade Brauen |
| `npc_ysolde` | hager, genau, neugierig → runde, wache Augen mit blasser Iris und kleiner Pupille, tiefe Säcke; kleiner gespitzter Mund, hoch gebogene Brauen |
| `npc_swantje` | geradeheraus, wettergegerbt → weit auseinander, Schlupflid, graue Iris mit dunklem Rand; gerader Mund, ein Winkel höher |
| `c_healer` Seraphe | besorgt, sanft → große runde Augen, außen weich gesenkt, viele Wimpern, helles Türkis; kleiner Herzmund, innen gehobene Brauen |
| `c_arcanist` Ilvara | weiß alles besser → Katzenaugen mit Lidstrich, eisblau mit hellem Sternenkranz; spitzer Amorbogen, ein Winkel spöttisch hoch |
| `c_hunter` Renn | Schalk → schmale Männeraugen ohne Wimpern, grün mit Bernstein; breiter schiefer Mund unter dem Bart |
| `c_guardian` Aldric | brummig, treu → kleine stahlblaue Augen unter schwerem Lid statt schwarzer Punkte, Tränensäcke; schmaler Mund im Bart, beim Sprechen dunkel |
| `arcanist` (Heldin) | gelassen, überlegen → ansteigende Mandelaugen, leuchtend violett; voller Mund. War starr aufgemalt, blinzelt, blickt und spricht jetzt |
| `film_karhaz` | trauernder Vater → tiefliegende graublaue Augen, außen gesenkt; Mundwinkel unten. Die aufgesetzten Lidkugeln sind weg |
| `film_keeper_b` | streng → schmale gerade Augen, glühendes Bernstein; gerader Mund |
| `film_keeper_s` | mild → große gesenkte Augen, helles Gold; kleiner Mund mit leichtem Lächeln |
| `film_linn` | erfroren → geschlossene Lider mit feinen Wimpern, blasse, bläuliche Lippen statt ausgefranster Goldstriche |

`film_linn` hat entgegen der Auftragsliste keinen `fineFace`-Kopf, sondern einen aus der Modelldatei. Sie ist deshalb wie die übrigen Filmfiguren in `nachbesserungen.mjs` gezeichnet.
`guardian`, `shade`, `soulcaller`: Helm, Maske, Schädel, unverändert.

## Änderungen an Gemeinsamem, alle abwärtsverträglich

- `fineface.ts`: `FaceBuild` kennt freiwillig `eye`, `mouth`, `brow` (Kommentare dort). `faceBones` überspringt Knochen, die es schon gibt.
- `character.ts`: `Temper.smirk` (ohne Angabe 0,2 wie bisher).
- `gesicht.mjs`: `shut` für geschlossene Augen, `cover` für den Weg des Lids.
- `nachbessern.mjs`: `flush` lässt Augen tiefer in die Haut sinken. Suche über ein Gitter statt über das ganze Netz, dadurch Sekunden statt Minuten. `--inseln` liest auch die Filmfiguren.
- `figures/dev.ts`: `figures.html` und `tools/bilder/gesichter.mjs` zeigen jetzt auch `film_…`.
- Film: Karhaz bekommt seine Miene über `mien`. Sein zweites Blinzeln in Einstellung 2a entfällt, weil der Kopf dort weit im Nacken liegt.

## Geprüft

- **Reesa:** Alle Netze in drei Detailstufen und Reesa als Kind sind Byte für Byte gleich dem Ausgangsstand, der Bilderbogen ebenso. Auch Händler, Brannoc, Onno, `fog_ringer`, `fleet_captain` sind gleich.
- Bögen mit Ruhe, Lider halb und zu, Seitenblick, Lächeln, Sprechen vergrößert angesehen, dazu die mittlere Netzstufe.
- Im Spiel: Gespräch mit Maera, Talla, Ysolde. Im Film: Hof, Turm, Sonnenhüter in Ketten (Einstellungen 2a, 3c, 3d).
- `figures.blick`, `modelle*`, `figures.alle*`, `figures.sitz*`: 640 von 645 grün, `c_hunter` ist jetzt grün. Filmtests grün, `tsc` ohne Fehler.
- Rot bleiben fünf Fälle in `figures.blick`, die auch auf dem Ausgangsstand rot sind und nicht zu diesem Paket gehören: `npc_merchant`, `npc_frauke`, `npc_arnulf`, `chain_daughter`, `chain_father`.
- Bildnisse von `npc_ysolde`, `npc_maera`, `npc_talla`, `npc_swantje`, `c_healer`, `c_arcanist`, `c_hunter`, `c_guardian`, `hero_arcanist` neu gezeichnet.

## Offen

- Blickt man die Arkanistin oder Karhaz von deutlich unten an, bleibt beim Lidschlag kurz ein schmaler heller Spalt am Unterlid. Von vorn und von oben schließt das Lid.
- In der mittleren Netzstufe verlieren gezeichnete Köpfe feine Lidstriche, bei Ilvara auch die Pupille. Das war vorher ebenso; im Gespräch gilt die Nahstufe.
- `figures.blick` prüft die Filmfiguren nur am Bauplan, nicht an ihrer Modelldatei. Sie sind nur mit dem Auge geprüft.
- Swantje, Seraphe, Ilvara, Renn und Aldric sind im Bogen und im Bildnis geprüft, nicht in ihrer eigenen Gesprächsszene.
- Die Modelldateien von Aldric und der Arkanistin entstanden aus einem früheren Stand: Aldric aus der Fassung vor dem Zerlegen (`4aade312~1`), danach neu zerlegt; bei der Arkanistin wurden die alten starren Augen und Lippen einmalig als lose Teile entfernt. Beim Neuumwandeln aus der Rohvorlage ist das nicht nötig.
