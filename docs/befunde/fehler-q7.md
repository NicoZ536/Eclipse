# Fehlersuche im Bild: gemeinsames Spiel, Filme in allen Größen, freier Aufstieg, Angriffsbögen (Paket Q7)

@OFFEN@

Zweig `claude/fehler-q7`, Grundlage Stand nach Q6. Auf echten Geräten ist nichts geprüft.

## Funde

| Nr. | Wo | Was | Ursache | Behebung | Nachweis |
|---|---|---|---|---|---|
| 1 | Kapitelfilm Valtheris, 10,5 bis 13,3 s | **Ein Verlorener lief rückwärts durch einen Felsblock**, Rumpf und Kopf steckten bis 0,57 m darin | Der Fels stand auf seinem Rückweg | Der Fels liegt daneben (`film/sets/court.ts`) | `tests/film.scenes.test.ts` („niemand steckt …“), scheiterte vorher; Bild danach |
| 2 | Anfangsfilm, 71,6 bis 73,6 s | Zwei Verlorene standen mit den Füßen in Grabsteinen | Ihr Rückweg führte hindurch | Sie weichen daneben aus, der hintere Stein steht weiter außen (`sets/dark.ts`) | derselbe Test, Bild danach |
| 3 | Ende der Unterstadt, 0 bis 8 s | Osrics rechte Hand steckte in der Kerzenwand | Er stand zu dicht davor | ein halber Schritt davor (`sets/cellar.ts`) | derselbe Test |
| 4 | Ende der Unterstadt, breites Telefon (852 × 283) | **Die Halle hörte rechts auf, daneben stand blauer Himmel** | Die Kulisse war nur so breit wie ein Bild in 16:9 | Seitenwände und breiterer Boden (`sets/cellar.ts`) | Bild vorher |
| 5 | Film „Joren“, Hand in Hand, 26 s | Der Ring der Laterne stach durch Maeras Handrücken | Ihre Hand lag in Höhe des Rings | Sie liegt darüber (`sets/s_joren.ts`) | Bild vorher |
| 6 | Schlussfilm, Veyras Großaufnahme, mit großem Helden | Neben ihr stand ein Held ohne Kopf im Bild | Er überragt den Bildausschnitt | Er steht in dieser Einstellung einen Schritt weiter hinten (`sets/court.ts`) | Bild vorher |
| 7 | Kapitelfilme am Feuer, zu viert | **Der Stab des ersten Helden lag genau auf dem Gesicht des vierten** | Der vierte Platz lag hinter dem ersten | Er steht in der Lücke zwischen Talla und Brannoc (`sets/court.ts`) | Bild vorher |
| 8 | Schlussfilm am Morgen, 36 bis 44 s | **Der zweite Held verschwand ganz hinter Corvin, seine Stabspitze ragte aus dessen Hut** | Sein Platz lag während der Kamerafahrt genau hinter Corvin | Für diese Fahrt stehen die Helden in den Lücken der Reihe, die übrigen Einstellungen bleiben (`sets/garden.ts`) | Bild vorher und nachher |
| 9 | Film „Laterne“, 7 bis 8,9 s | Ein fliehender Verlorener lief durch den Zaun, sein Schädel ragte aus einer Tanne | Er wich geradewegs nach außen, dort steht beides | Er weicht am Straßenrand zurück (`sets/road.ts`) | Bild vorher und nachher, Suchlauf ohne Treffer im Bild |
| 10 | Jagd auf einen Zwischengegner, gesehen zu zweit beim Kettenschmied | „Alle Gegner besiegt“ stand mitten in seinem zweiten Kampf | Nur sein erster Auftritt räumte wartende Siegesmeldungen ab, beim Wiedersehen gibt es keinen | Sie entfallen, sobald er wieder im Bild ist (`moments.ts`) | `tests/ui.intro.test.ts` |
| 11 | Zu viert, Telefon mit Leisten (852 × 283) | **Die Namen der Funde liefen oben und unten aus ihren Karten und lagen auf den nächsten** („Richterrobe des Lebens“) | Die Spalte bekam eine Oberkante, behielt aber die Unterkante vom PC; dazwischen schrumpften die Karten unter ihre Schrift. Ebenso in der gespiegelten Ansicht für Linkshänder | Unterkante frei (`flat.css`, `hud.css`); in der schmalen Spalte steht „stärker“ nur als Pfeil, und sie endet vor dem Bildrand (`feed.ts`) | `tests/ui.base.test.ts`, `tests/ui.intro.test.ts`, Ansicht `hudPartyFinds` (`shots.mjs`), Bild vorher und nachher |
| 12 | „Kommst du mit?“ am Telefon | **Das Ziel war abgeschnitten**: „Ein Portal am Marktplatz“, Die… | Höchstens drei Zeilen, der Knopf nahm den Platz | Mehr Breite, schmalerer Knopf, so viele Zeilen wie nötig (`social.css`, `flat.css`) | Ansicht `soc_frage` mit dem längsten Auftrag, Bild vorher und nachher |
| 13 | Abrechnung zu dritt und zu viert, 852 × 283 | Wer auf Platz drei oder vier stand, sah unter „Eure Taten“ nur die anderen, seine eigene Zeile erst nach dem Blättern | Reihenfolge nach Platz, sichtbar sind zwei Zeilen | Die eigene Zeile steht oben (`screens/result.ts`) | `tests/ui.social.test.ts`, Bild vorher |
