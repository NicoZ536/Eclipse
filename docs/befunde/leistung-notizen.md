# Notizen für die große Optimierung

Sammelstelle bis zum Beginn. Ziel: auf dem iPhone 15 Pro dauerhaft flüssig, ohne dass es heiß wird, ohne sichtbaren Bildverlust. Zuerst Recherche in verlässlichen Quellen, dann messen, dann ändern, dann wieder messen, so lange es noch etwas bringt. Grundlage: `leistung-viele.md`.

## Messen
- Am Gerät: `?messen`, 15 bis 20 Minuten mit wildem Kampf. Im Prüfbrowser ohne Grafikkarte sind nur Rechenzeit, Aufrufe und Dreiecke aussagekräftig.

## Verdacht und offene Messungen
- Zuflucht mit vollem Gepäck und epischer Ausrüstung: lange Bildlücken ohne Rechenlast im Hauptfaden (Prüfbrowser, 72 und 73 gleich).
- Übungsplatz: einmal ein Rechenblock von 3 bis 5 s.
- Requisiten: nahe Stufe teils zwei- bis viermal so groß wie der frühere Bauplan (Liste in `objekte-natur.md`); O2 und O5 senken das gerade.
- Laubzeichnung rechnet je Bildpunkt anders als früher, am Gerät nicht gemessen.
- Heiligtum: Schattierung behaltener Bauplanteile entstand beim Laden auf dem Hauptfaden; seit der Rückkehr zum Bauplan voraussichtlich erledigt, prüfen.
- Helden: rund 4 µs mehr Rechenzeit je Figur seit den neuen Ausweichverfahren.
- Film „Die Laterne“ quer kurz 263.992 Dreiecke.
- Archiv mit 161 MB: Ladezeit prüfen.
- 30-Bilder-Hänger und Streifen am iPhone nach wilden Kämpfen: Ursache nie am Gerät bestätigt.
- Serverspeicher: nach Fassung 73 rund 306 MiB statt 217 MiB kurz nach dem Start, ohne Änderung am Servercode.
- Tote Knochen: Figuren mit Modelldatei rechnen und laden noch die Stoff- und Haarketten ihres alten gezeichneten Körpers mit, an denen kein Netz mehr hängt (Lichthüter 80 von 134, Frostpflegerin rund 80 von 129, Orakel rund 75 von 136 Knochen). Alle Figuren zählen, unbenutzte Ketten beim Bauen weglassen (Kinder und in `life`/`extra` angesprochene Knochen beachten). Zugleich prüfen, ob langes Haar dieser Figuren überhaupt noch schwingt.

## Recherche, erster Teil (29.12., nach Fassung 79)
Gelesen im Original: Apple „Tailor your apps for Apple GPUs and tile-based deferred rendering“ und der Vortrag WWDC20 10632 (das letzte Drittel nur als Zusammenfassung). Beide beschreiben Metal, die Übertragung auf WebGL ist unsere Folgerung. Die WebKit-Fehlerliste und MDN sind aus der Arbeitsumgebung nicht erreichbar, dazu liegen nur Suchauszüge vor.

**Drosselung durch Safari (Suchauszüge)**
- Stromsparmodus: Bildtakt fest 30 (WebKit 168837, 215745). Vom Spiel aus nicht zu umgehen.
- Hitze: WebKit streckt bei Hitzedruck Zeitgeber; eine Einstellung senkt zusätzlich den Bildtakt (Änderung 984773 zu 284586). Ob sie auf dem iPhone eingeschaltet ist, ist offen. Passt zum gemeldeten Bild „wie auf 30 begrenzt, bleibt so nach wildem Kampf“, belegt ist es nicht. Am Gerät mit `?messen` klären: Bildtakt fällt auf 30, obwohl die Rechenzeit klein bleibt.
- Safari zeichnet ab Werk mit rund 60 (Schalter „Prefer Page Rendering Updates near 60fps“), 120 nur bei ausgeschaltetem Schalter. Folgerung: 60 ist das Ziel für die Dauerlast; bei 120 verdoppelt sich die Last, Wärme beachten.
- `powerPreference: 'high-performance'` war auf dem iPhone mit eingebauter Kantenglättung sehr langsam (WebKit 276959, seit August 2024 als behoben geführt). Wir nutzen `antialias: false`. Trotzdem am Gerät gegen `default` messen, vor allem Wärme.

**Apple-Grafik (kachelweise, verdeckte Flächen fallen weg)**
1. Je Durchgang alles zu Beginn löschen, am Ende nur speichern, was später gelesen wird. Prüfen: Tiefe und Stencil des Hauptbilds, Stufen des Leuchthofs, Schattenkarte.
2. Durchgänge zusammenlegen, jeder kostet Laden und Speichern der ganzen Fläche. Prüfen: Leuchthof (verkleinern und aufsummieren) mit weniger Stufen bei gleichem Bild.
3. Reihenfolge: erst deckend, dann alles mit `discard`, zuletzt durchscheinend. Deckende Netze dürfen im Shader kein `discard` enthalten, auch kein ungenutztes. Prüfen: `figures/core/material.ts`, `environment/objects/materials.ts`, `core/world.ts` – das betrifft fast alles im Bild und ist der erste Kandidat.
4. Deckende Netze untereinander nach Material statt nach Entfernung sortieren; ein Tiefendurchgang vorab lohnt nicht.
5. Mehrfachabtastung im selben Durchgang auflösen (so gebaut, Speichern der Einzelwerte ist abgeschaltet).
6. Halbe Genauigkeit für Farben, Normalen und Schraffur, wo das Bild gleich bleibt (nur aus der Zusammenfassung, daher messen).
7. Puffer, die gerade gezeichnet werden, nicht im selben Bild überschreiben (Knochentextur, Teilchen): zwei oder drei im Wechsel, Wartezeit messen.

**Noch zu recherchieren:** Kosten von Knochenfiguren in three.js, Zusammenfassen gleicher Figuren, Texturformate und Speicher am iPhone, Pausen beim ersten Zeichnen eines Shaders, Müllabfuhr in Safari.
