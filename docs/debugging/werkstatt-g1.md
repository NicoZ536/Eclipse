# Paket G1: Schlüsselbilder und Umfang des Animation Editors

## Was jetzt geht

**Öffnen genügt.** Jede eingebaute Bewegung zeigt nach dem Anklicken ihre Schlüsselposen mit Namen: Anfang, Ausholen, Treffer, Zurück, bei Gängen „Linker Fuß setzt auf“. Meist sind es sieben oder acht Haltungen, im Stand meist drei. Solange nichts geändert ist, läuft im Spiel weiter die berechnete Bewegung. Die erste Änderung legt den eigenen Clip an, als ein Schritt im Verlauf. „Zurück zum Original“ steht dann oben in der Leiste.

**Bedienung kurz**
1. Links eine Bewegung anklicken, auf der Zeitleiste eine Haltung anklicken: Die Figur nimmt sie ein.
2. Im Bild an einem Gelenk ziehen. Mit `Umschalt` weitere Knochen dazu wählen, sie bewegen sich mit.
3. Zeile „Haltungen“: ziehen verschiebt die ganze Haltung, Doppelklick setzt eine neue, `Strg+C`/`Strg+V` kopiert, `Entf` löscht, Rechtsklick benennt um.
4. Darunter Kopf, Gesicht, Rumpf, Arme, Beine, Waffe, aufklappbar bis zum Knochen. Große Rauten gehören zu einer Haltung, kleine verfeinern nur einen Knochen.

| Wo | Was |
| --- | --- |
| Zeile über der Zeitleiste | Haltung setzen, kopieren, einfügen, spiegeln, löschen; Übergang weich, hart, Schwung, Nachfedern; Füße am Boden, Geisterbilder, Bahn eines Gelenks, „Selbst festhalten“ (in schmalen Fenstern unter „Hilfen“) |
| Seitenfeld | Name, Zeit und Dauer bis zur nächsten Haltung (Tempo des Abschnitts), Körperteile, Gesicht, Ebenen mit Stärke, Haltungsbibliothek mit Bild |
| Menü „…“ | mit anderer Bewegung mischen (durchgehend oder als Übergang), Schlüsselposen neu bestimmen, spiegeln, übertragen |

`K` hält fest: eine wartende Änderung, sonst den gewählten Knochen, sonst die ganze Haltung. Alles steht auch in der Suche (`Strg+P`).

## Schnittstelle für G2

`src/pack/motion/keyfit.ts`: `keyPoses(s, o)` wie abgesprochen, dazu `fitting(s, o)` als Generator für kleine Rechenschritte. Zusätzliche Angaben, alle freiwillig: `min`, `max` (Zahl der Haltungen), `strict` (engere Grenze je Knochen), `dur` (Länge einer Schleife). Film-Längen werden stückweise gerechnet.

## Entscheidungen

- **Ein vollständiger Clip statt einer Abweichung.** Die erste Änderung übernimmt alle Haltungen. Frühere Abweichungen (`layer`) laufen unverändert; „Schlüsselposen dazu zeigen“ legt sie als Zusatz über die Haltungen.
- **Gehen, Laufen und Sprinten sind getrennt.** Sonst liefe die Figur nach einer Änderung am Gehen auch beim Rennen so. Alte Clips für „alle Gangarten“ gelten weiter.
- **Griffe je Haltung sind unabhängig**, darum folgt die Kurve genau und eine neue Haltung ändert die Bewegung zunächst nicht.
- **Länge und Treffer gibt das Spiel vor.** Bei Angriffen verteilt „Bis zur nächsten“ die Zeit um; nur Clips in Sekunden werden länger.
- **Haar, Stoff, Lidschlag** rechnet weiter das Spiel, solange niemand sie anfasst. Ein Regler im Gesicht setzt Schlüssel; die übrigen Haltungen behalten ihre berechnete Miene.
- **Schwebende und lange Bosszustände zählen in Sekunden.** Wer keine Schritte macht, hat keinen Schritttakt; und wo die Clipuhr vor dem Ende abläuft, regt sich der Leib noch weiter.
- **Der Stand kehrt nie genau wieder.** Gesucht wird die Länge zwischen 2,6 und 7 s, nach der er sich am nächsten kommt, bei langsamen Bossen bis 14 s; der Rest verteilt sich je zur Hälfte auf das erste und das letzte Viertel.
- **Kater:** Alles bisherige bleibt. Mischen und Verdoppeln weisen Bewegungen ab, bei denen ihnen etwas zustößt.

## Abweichung gegen die Rechnung

Gemessen an Rumpf, Kopf, Händen, Füßen und Waffen im Raum, an allen Bewegungen der genannten Figuren (`Bench` gegen die Abtastung). „95 %“: So viele Bewegungen liegen darunter.

| Figuren | Bewegungen | Haltungen (Stand) | Schlüssel je Knochen | Mitte | 95 % | Stand |
| --- | --- | --- | --- | --- | --- | --- |
| Helden (4) | 283 | 8, von 4 bis 8 (3) | 8,4 | 9 mm | 16 mm | 15 mm |
| Zweibeinige Gegner (7) | 356 | 8, von 4 bis 9 (3) | 8,1 | 8 mm | 17 mm | 19 mm |
| Vierbeiner (4) | 95 | 8, von 4 bis 8 (3) | 8,4 | 10 mm | 15 mm | 13 mm |
| Bosse (6) | 335 | 8, von 4 bis 12 (7) | 8,5 | 12 mm | 22 mm | 134 mm |
| Bewohner, Kater (4) | 136 | 7, von 4 bis 8 (3) | 7,1 | 6 mm | 13 mm | 9 mm |

Kein Knochen dreht sich mehr als 1,2° daneben. Die 134 mm gehören dem Hirsch, dessen Kopf nie genau zum Anfang zurückkehrt. Die Spalte „Stand“ ist der Messstand von G1; seit E2 ist es die Hälfte oder weniger (Hirsch 67 mm, Gefallener Wächter 30 statt 89, Aschetyrann 28 statt 96, Wächter 5 statt 9).

## Nebenbei behoben

- Fähigkeiten ohne eigene Bewegung (Waffenkombos) zeigten in der Vorschau bei jedem Sprung eine zufällige Fassung. Jetzt immer dieselbe, und alle Fassungen stehen in der Liste.
- Nach einer Änderung sprangen Waffe und Hand in schnellen Schlägen, weil die Vorschau einen winzigen Zeitschritt rechnete. Sie legt den Clip jetzt auf dieselbe Haltung.
- Taumelnde Gegner wankten nach jedem Sprung auf der Zeitleiste anders, und Füße entschieden sich je nach Schrittweite der Rechnung verschieden. Dieselbe Stelle zeigt jetzt immer dieselbe Haltung.
- Clips in Sekunden zeigten nach der ersten Änderung ihren Anfang statt der Stelle des Abspielkopfs.

## Geänderte fremde Dateien

`src/editor/ui/timeline.ts` (Namen an Schlüsseln, kleine Schlüssel), `src/pack/motion/{clips,skeleton,moves,subject}.ts`, `src/pack/shape/clips.ts` (freiwillige Felder `poses`, `weight`, `layers`, `library`). `animation/game/handles.ts` ist unberührt; `Umschalt` fängt `game.ts` davor ab.

`e2e/editor-animation.mjs`: Drei Stellen folgen der neuen Vorgabe. Das Ziehen an der Hand prüft jetzt den vollständigen Clip und dass sich genau drei Knochen ändern, statt drei Spuren einer Abweichung; davor werden „Arme“ und „Oberarm rechts“ aufgeklappt; das Gummiband beginnt in einer freien Lücke.

## Grenzen

- Geisterbilder zeigen Haar und Stoff starr, Farben dienen nur der Unterscheidung.
- Ein Clip für alle Fassungen einer Bewegung sagt das oben im Seitenfeld; „Nur Fassung 2 ändern“ trennt die gezeigte ab. Der Clip einer bestimmten Fassung geht dem gemeinsamen vor.
- Mischen legt die Haltungen neu an; Namen bleiben, wo sie auf dieselbe Stelle fallen.
- Lange Bosszustände haben bis zu zwölf Haltungen (eine Fähigkeit von 14 s sechzehn) und mehr Zwischenschlüssel, weil jedes Bein für sich stampft.
- Clips für lange Bosszustände zählen in Sekunden und dehnen sich nicht, wenn das Spiel den Zustand kürzer oder länger hält.

## Geprüft

- **Rechnung:** `tests/editor.animation*.test.ts` (Haltungen, Übergänge, Ebenen, Mischen, Gesicht, Abtastung), `tests/pack.*.test.ts`, Typprüfung.
- **Bedienung mit echter Maus:** `npm run dev`, dann `node e2e/editor-werkstatt-g1.mjs [haltungen|umfang|gesicht|dauer|platz]`, samt Rückgängig, Speichern und Neuladen. Mehrere Knochen, Gesichts- und Stärkeregler sowie die Auswahl der Knochen setzt der Lauf teils über die Felder und die Schnittstelle.
- **Bildvergleich:** `FIGUREN=guardian ALLE=1 BILDER=<Ordner> node e2e/editor-werkstatt-g1.mjs vergleich`, sieben Stellen je Bewegung, berechnet gegen Schlüsselposen. Alle Bewegungen der vier Helden, zwölf Gegner (davon drei weitere Vierbeiner), sechs Bosse samt Hirsch, eine Bewohnerin und beide Kater: Helden höchstens 20 mm, Gegner 27 mm, Bosse 34 bis 69 mm bei zwei- bis dreifacher Größe. Siebzehn Paare vergrößert angesehen, kein Unterschied zu erkennen; die Differenzbilder zeigen nur Ränder, Haar und Stoff.
- Zwei Einschränkungen des Vergleichs: Springt eine Waffe von Bild zu Bild weit, zählt der Abstand zur Rechnung bis ein halbes Bild davor und danach. Bei Schleifen in Sekunden bleibt das letzte Viertel außen vor; seine Abweichung steht oben unter „Stand“.
- **Oberfläche:** Eine Bewegung ist in Software-Darstellung nach 0,7 bis 3,3 s zerlegt, die längste Pause dabei war 124 ms.
- **Bestehende Läufe:** `editor-animation.mjs` und `editor-abnahme-gestalten.mjs` waren auf diesem Zweig in allen Teilen grün. Nach dem Einmischen des gemeinsamen Stands (F1–F3, G2–G4, H1) sind drei Filmschritte nicht mehr verlässlich. Teil „film“ scheiterte beim Feld „Text“ des Untertitels, Teil „runde“ beim Verschieben der Kamera; beides trat im direkten Wechsel genauso am gemeinsamen Stand (`1fe36a10`) auf, mal ja, mal nein. Teil „probe“ scheitert immer: Er kommt jetzt über den Bézier-Knopf der Animation hinaus und findet dann den Suchdialog eines Klangs im Film nicht. Die Ursachen sind nicht untersucht. „spiel“ scheiterte zuvor gelegentlich, weil die Zufallskarte ein Ereignis ohne Modell als nächstes Objekt anbot; solche Ereignisse stehen nicht mehr in der Liste.
