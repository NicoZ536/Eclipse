# Paket G1: Schlüsselbilder und Umfang des Animation Editors

## Was jetzt geht

**Öffnen genügt.** Jede eingebaute Bewegung zeigt nach dem Anklicken ihre Schlüsselposen mit Namen: Anfang, Ausholen, Treffer, Zurück, bei Gängen „Linker Fuß setzt auf“. Im Schnitt sind es sieben Haltungen, im Stand drei. Solange nichts geändert ist, läuft im Spiel weiter die berechnete Bewegung. Die erste Änderung legt den eigenen Clip an, als ein Schritt im Verlauf. „Zurück zum Original“ steht dann oben in der Leiste.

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
- **Der Stand kehrt nie genau wieder.** Gesucht wird die Länge zwischen 2,6 und 7 s, nach der er sich am nächsten kommt; der Rest verteilt sich auf das letzte Viertel.
- **Kater:** Alles bisherige bleibt. Mischen und Verdoppeln weisen Bewegungen ab, bei denen ihnen etwas zustößt.

## Abweichung gegen die Rechnung

%%TABELLE%%

## Nebenbei behoben

- Fähigkeiten ohne eigene Bewegung (Waffenkombos) zeigten in der Vorschau bei jedem Sprung eine zufällige Fassung. Jetzt immer dieselbe, und alle Fassungen stehen in der Liste.
- Nach einer Änderung sprangen Waffe und Hand in schnellen Schlägen, weil die Vorschau einen winzigen Zeitschritt rechnete. Sie legt den Clip jetzt auf dieselbe Haltung.
- Clips in Sekunden zeigten nach der ersten Änderung ihren Anfang statt der Stelle des Abspielkopfs.

## Geänderte fremde Dateien

`src/editor/ui/timeline.ts` (Namen an Schlüsseln, kleine Schlüssel), `src/pack/motion/{clips,skeleton,moves,subject}.ts`, `src/pack/shape/clips.ts` (freiwillige Felder `poses`, `weight`, `layers`, `library`). `animation/game/handles.ts` ist unberührt; `Umschalt` fängt `game.ts` davor ab.

`e2e/editor-animation.mjs`: Drei Stellen folgen der neuen Vorgabe. Das Ziehen an der Hand prüft jetzt den vollständigen Clip und dass sich genau drei Knochen ändern, statt drei Spuren einer Abweichung; davor werden „Arme“ und „Oberarm rechts“ aufgeklappt; das Gummiband beginnt in einer freien Lücke.

## Grenzen

- Geisterbilder zeigen Haar und Stoff starr, Farben dienen nur der Unterscheidung.
- Ein Clip ohne Angabe der Fassung gilt für alle Fassungen einer Bewegung.
- Mischen legt die Haltungen neu an; Namen bleiben, wo sie auf dieselbe Stelle fallen.
- Lange Auftritte großer Bosse brauchen viele Zwischenschlüssel, weil jedes Bein für sich stampft.

## Geprüft

%%PRUEFUNG%%
