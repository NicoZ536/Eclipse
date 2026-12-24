# Missionen V1: Wagen, Geleit, Befreiung, Feuer, Ende vorn

Zweig `claude/eclipse-v1-wagen`. Vertrag: `docs/MISSIONEN.md`; dort steht unter „Schnittstelle“, was die Gebiete beim Zeichnen beachten.

## Gebaut
- **Bergung:** Der Wagen fährt auf dem Hauptweg mit, von Halt zu Halt bis in den letzten Raum. Ein neues Maultier zieht ihn, bei Linn den Schlitten; Räder drehen sich, Verladenes fährt sichtbar mit. Laufen die Helden voraus, trabt er hinterher, außer Sicht galoppiert er. Zwischen zwei Halten kommt ein Überfall, am Ende verteidigt man den Wagen in drei Wellen. Er hat eigenes Leben und lässt sich zweimal aufrichten.
- **Niemand klemmt fest:** Der Wagen schiebt Stehende zur Seite. Wer dagegenläuft, wird langsamer und kommt hindurch.
- **Geleit:** Der Schützling geht voraus und sagt auf jedem Stück einen Satz (`talk`, sonst Vorgaben). Sind die Helden schneller, holt er auf, statt zu warten.
- **Befreiung:** Befreite bleiben bei den Helden und werfen mit Steinen. Am Ausgang warten zwei Wellen Kerkerwachen, danach geht dort das Portal auf.
- **Feuer halten:** Der Vorrat steht neben dem Feuer. Jede Welle bricht sichtbar an der angezeigten Stelle hervor.
- **Ende vorn:** Bei eigenen Abschnitten öffnet jede Auftragsart das Portal im `end`-Raum. In den alten Ausschnitten enden Bergung, Geleit und Befreiung am letzten Ziel.
- **Schauplatzwahl:** Gibt es `q_<auftrag>`, spielt der Auftrag genau dort, `long` entfällt. Alte Kennungen bleiben gültig.
- **Hauptweg als Linie** (`sim/world/quests/lane.ts`) und Wagen (`wagon.ts`) sind für weitere Aufträge nutzbar.

- **Karten-Helfer:** Er lud alle Gegenstände samt Bildern mit und lag über seiner Grenze von 400 kB. Die Gegenstände melden sich jetzt über `sim/content.ts` an; der Helfer ist rund 70 kB kleiner.

## Geprüft
- Bot auf dem Probe-Abschnitt (220 bis 290 m), alle fünf Gebiete, vier Auftragsarten, ein Startwert: zu viert 20 von 20 Läufen gewonnen, 2,6 bis 4,7 Minuten. Allein 57 von 60 gewonnen, 2,9 bis 10,6 Minuten: Bergung 28 von 30 (vier Klassen, dazu ein zweiter Startwert), Geleit 9 von 10, Befreiung und Feuer je 10 von 10. Ein Mensch braucht laut `docs/FORTSCHRITT.md` rund das 2,2-Fache.
- Die drei Niederlagen: Wächter in der Zitadelle und Seelenruferin in den Aschelanden bei der Bergung, Schattenläufer in Valtheris beim Geleit. Jedes Mal fiel der Held, keiner blieb stecken.
- Mit den Abläufen von V2, je Auftragsart drei verschiedene am Stück: alle elf außer `guard` kommen vor, 19 von 21 Läufen gewonnen, in den beiden anderen fiel der Held. Ein Hänger mit `clues` ist behoben und nachgeprüft.
- `tests/world.wagon.test.ts`: Trageweg höchstens 25 m, Wagen fährt nur nach vorn, Fahrlinie überall mindestens 0,65 m frei, Vorauslaufen ohne Warten, kein Einklemmen, Umzug, Ziel nie weit hinter dem Erledigten.
- `tests/meta.sections.test.ts`: Schauplatzwahl mit Abschnitten für alle Aufträge, alte Spielstände.
- Volle Suite lokal: 7413 bestanden, 17 rot (6 aus V1, 11 aus den Abläufen). Nach den Korrekturen beider Pakete laufen die betroffenen Dateien durch.
- Bilder im Browser, iPhone hoch und quer: `missionen-v1-hoch.jpg`, `missionen-v1-quer.jpg`; Werkzeug `e2e/wagen.mjs`.

## Offen
- Die Kapitel 2 bis 5 brauchen je 20 freie Aufträge, haben aber 18 bis 19 eigene. Mit einem Abschnitt je Auftrag kommt deshalb frühestens nach acht Läufen einer an denselben Ort zurück.
- Texte wie „Bringt sie zurück zum Portal“ in den einzelnen Aufträgen ändern die Gebiete.
- Auf einem echten iPhone nicht gemessen. Klang des rollenden Wagens (vorhandenes Knarren) nicht angehört.
- Die Lead-Session war von hier nicht erreichbar (Dienst verlangt ein vertrauenswürdiges Gerät); der Meilenstein steht deshalb nur hier.
