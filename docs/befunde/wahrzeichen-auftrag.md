# Auftrag: Wahrzeichen für die neuen Karten (O6)

Bericht `docs/befunde/wahrzeichen.md`, Zweig `claude/objekte-wahrzeichen`, Kürzel `wz`. Es gelten Vorgehen, Erzeugen, Leistung und Regeln aus `docs/befunde/objekte-auftrag.md`; hier steht nur, was dazukommt oder anders ist. Vorher lesen: `docs/NEUGESTALTUNG.md`, `docs/GRAFIKSTIL.md`, die Lehren in `objekte-gebaeude.md` und `objekte-gebiete.md`.

Die Karten sind Raum für Raum neu gezeichnet. An einigen Orten steht noch ein Stellvertreter, wo die Geschichte ein bestimmtes Ding verlangt. Diese Dinge bekommen eigene Objektarten.

## Schritt 1: Platz schaffen

`worldParts` liegt bei 378,6 von 380 kB (gepackt, `tests/laden.test.ts`); die Grenze bleibt. Neue Baupläne dürfen deshalb nicht einfach dazu. Die Baupläne der Requisiten, die nur in einem Teil der Gebiete vorkommen (`src/render/props/`: ashworks, ashworks2, frost, valley, morning, undercity, desert, sea …), werden nach Gebiet aufgeteilt und zusammen mit der Karte geladen.
- Keine Karte darf dadurch ein Objekt verspätet, leer oder gar nicht zeigen, auch nicht im Requisiten-Helfer (`props.worker.ts`), beim Gebietswechsel, bei Türen in andere Gebiete, in Filmen, in der Zuflucht (Ausbauten und Mitbringsel aus vielen Gebieten) und beim Dazukommen im Mehrspieler.
- Zählt eine Art zu mehreren Gebieten, gehört sie in den gemeinsamen Teil. Ermittle das aus den Karten selbst (alle Aufträge, freie Expeditionen mit vielen Startwerten, Ereignisse, Szenen), nicht aus dem Gefühl. Ein Dauertest hält fest, dass jede Karte ihre Arten hat.
- Schlägt das Nachladen fehl, greift derselbe Weg wie bei anderen Programmteilen (`src/core/late.ts`).
- Lässt sich die Aufteilung nicht sicher lösen: abbrechen, im Bericht begründen und nur so viele Wahrzeichen einbauen, wie unter die Grenze passen.

## Schritt 2: Die Wahrzeichen

Obergrenze Credits: **240** (höchstens sechs Erzeugungen zu 40, Fehlversuche zählen). Im privaten Briefkasten ist nur noch Platz für **drei Dateien mit zusammen 4 MB**: also genau drei Sätze zu fünf Stücken bestellen und erst exportieren, wenn die Vorschau überzeugt.

| Satz | Stücke |
|---|---|
| a, Handwerk (gut 2 m) | Druckerpresse mit Spindel, Hebel und halb gezogenem Bogen (`valtheris_printers`) · Weinpresse als Korbpresse mit Holzschraube und Becken (`valtheris_wine`) · große Kesselpauke auf Gestell mit zwei kleineren davor (Tjarks Probenraum, `hunt_drummer`) · Richterstuhl, erhöhtes Pult mit drei hohen Lehnen, die mittlere gespalten (`valtheris_court`) · gemauerter Brotofen mit runder Lehmkuppel und Öffnung nach vorn (Küche der Zuflucht, `cit_bread`) |
| b, Hohes | der große Nagel, geschmiedeter Vierkantnagel mit drei Kettenwindungen, Hammerspuren und dem Zeichen Hammer und Sonne (`chain_home`, `chain_nail`; im Spiel sehr groß) · Kohleturm aus Balken mit Schütte (Aschelande) · Salzberg mit kristalliner Kante (`ash_salt`) · Pfahl mit Vogelscheuche und Krähe (`morning_scarecrow`) · Gedenkstein der Fortgegangenen, schlanke Stele mit eingeritzten Zeilen und Ablage für Kerzen (Friedhof der Zuflucht) |
| c, Leben | Esel stehend · Esel liegend (Karawanserei der Aschelande) · Kutsche mit Verdeck (Land im Morgen) · großes Lesepult mit aufgeschlagenem Buch (Halle der Zuflucht) · Holzhund auf Rädern neben Kinderschuhen (Land im Morgen) |

Aus dem Baukasten, ohne Generator, weil dünne Tücher, Gitter und offene Bauten dort besser gelingen: Bühnenportal mit gerafftem Vorhang (6 m für Theater und Puppenbühne, 12 m offen für das Felsentheater), großes Zolltor mit zwei Türmen und 8 m Durchfahrt (Alte Zollstraße), Kuppelgerippe der Sternwarte aus drei bis vier Bögen (14 m), halb herabgelassenes Fallgitter (`valtheris_gate`), Hängematte.

Ebenfalls aus dem Baukasten, Wünsche der letzten beiden Kartenpakete (Orte in `karten-wueste.md` und `karten-frei-2.md`): Tür des Leuchtturms mit Freitreppe (Nesrins Arena, etwa 5 m breit, 4 m hoch), aufgerissener Schiffsrumpf auf dem Trockenen (`sands_traders`, etwa 14 m), verhängter Standspiegel (Nesrins Haus), Sänfte und leeres Gerüst des Henkers (freie Karte Valtheris), offene Bodenklappe (freie Karte Unterstadt), Lastenkorb am Seil (freie Karte Himmelskette).

Je Stück: neue Art im Vertrag (nur anfügen), Bauplan (darf schlicht sein, muss aber als Notlösung gut aussehen), Umriss, Stoßkörper nur für dieses Stück (`fit(kind, v)` aus `tools/colliders.ts`), Ferndarstellung. Danach den Stellvertreter am Ort ersetzen: Raum in Spielansicht ansehen, 852×393 und 1600×900, vorher und nachher. Wege, Ausgänge, Kampffläche und Auftragsziele bleiben frei. Die Esel stehen nicht starr: Ohren, Schweif oder Kopf bewegen sich leicht, sofern der vorhandene Weg für bewegte Requisiten das hergibt.

Alle Karten sind eingemischt; keine andere Session zeichnet gerade daran.

## Prüfen

`npx tsc --noEmit`; Tests `tests/modelle`, `tests/laden`, `tests/render`, `tests/world`, `tests/overlap`, `tests/missions`, `tests/quests`, `tests/core.exact`; `node e2e/karten-gleich.mjs`; je ein Browserlauf durch jedes Gebiet mit gedrosselter Leitung (`e2e/nachladen.mjs`) nach der Aufteilung. Die Stoßkörper bestehender Arten bleiben, wie sie sind.
