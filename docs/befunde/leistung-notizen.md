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
