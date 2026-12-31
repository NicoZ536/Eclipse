# Das ganze Spiel in Safari mit Adressleiste (Paket Q3)

Grundlage: `fehler-webkit-2.md`. Auf dem iPhone 15 Pro quer bleiben mit Adressleiste 852 × 283 Punkte (`leiste` in den Werkzeugen), davon sind links und rechts je 59 und unten 21 gesperrt. Nach der Kopfzeile bleiben rund 205 Punkte für den Inhalt. Geprüft in WebKitGTK 2.52.6. **Auf einem echten iPhone ist nichts geprüft.**

Alles, was nur für flache Fenster gilt, steht in `src/ui/styles/flat.css`. Die Oberfläche trägt dafür die Klasse `shallow` (Telefon quer, höchstens 312 Punkte hoch), bei großer Schrift zusätzlich `dense`; gesetzt werden beide in `UI.measure`. Größere Bildschirme sind davon unberührt.

## Bekannte Punkte

| Nr. | Fund | Ursache | Behebung | Nachweis |
|---|---|---|---|---|
| 1 | Händler „Kaufen“: Tuch über der Ware, zweizeilige Namen unten abgeschnitten | Karten für 393 Punkte Höhe, das Tuch lag mit negativem Rand darüber | Bild links, Name, Art und Gewinn rechts; das Tuch ist schmal und hängt über der Reihe | Bild `market-ware`, Schrift 1 und 1,3 |
| 2a | Schmiede „Verstärken“: Zeile am Rollbalken, Bild der Esse flach | Titel und Bild übereinander in 41 % der Höhe | Bild links in voller Kopfhöhe (vorher gut halb so hoch), Name rechts; Abstand zum Rollbalken, auch in den anderen Stationen | Bilder `smithy`, `smithy-herstellen`, `smithy-zerlegen` |
| 2b | „Eigenschaft ersetzen“: von der zweiten Eigenschaft nur ein Stück | Kosten und Knopf nahmen zwei Zeilen | eine Zeile; zwei Eigenschaften stehen ganz da, die übrigen durch Rollen | Bild `smithy-umschmieden` |
| 3 | Zielmeldungen lagen auf Reitern und Überschriften | fester Platz in der Mitte der Kopfzeile | Die Meldung misst, was im Fenster steht, und nimmt den ersten Platz ohne Schrift und Knöpfe: neben dem Titel, sonst schmaler, sonst im Streifen neben dem Strich der Home-Geste, zuletzt auf einem Bild. Ändert sich das Fenster darunter, rückt sie nach. Ist nirgends Platz, wartet ein erreichtes Ziel bis zu 12 s; Antworten auf einen Tipp kommen immer sofort. Gilt für alle Fenster und Größen (`core/spot.ts`, `UI.seat`) | `tests/ui.spot.test.ts`; Bilder aus Händler, Schmiede, Heiligtum, Gepäck, Talenten, Pause, Einstellungen, Konto, Auswertung |
| 4 | Zu viert liefen die Funde über den Joystick | Die Spalte begann unter der Gruppe, also schon neben dem Joystick; die Begrenzung griff nur, wenn sie darüber begann | Die Funde stehen neben der Gruppe, bei Linkshändern spiegelbildlich | Bilder `hudParty`, `hudParty3`, `hudPartyMirror` |
| 5 | „Vorräte tauschen“: Regler unter der Kante | Altarbild zu hoch | kleineres Bild, engere Zeilen; bei Schrift 1,3 weicht das Bild | Bild `sanctuary-tausch` |
| 6 | Punkte 22 und 23 aus `fehler-oberflaeche.md` | siehe unten | siehe unten | siehe unten |

**Zu 6.** Die Nummern kommen dort in zwei Tabellen vor, geprüft sind alle vier. Heldenfigur (22): besteht nicht mehr, alle vier Klassen stehen im Gepäck ganz im Bild (`leiste`, je eine Ausrüstung mit der Anfangswaffenart). Rollkanten (23): Zeilen werden nicht mehr zerschnitten, es blieben aber zwei Reste. Von Zeichen ohne Rahmen stand eine Spitze am Rand (Rauten der nächsten Reihe), und am oberen Rand schimmerte die weggerollte Zeile durch, weil die Maske dort mit 13 % statt 0 begann. Beides ist behoben (`core/edges.ts`, `base.css`). Schnellchat-Rad (22) und Einladungskarte (23): bestehen nicht mehr, Bilder `soc_rad` und `soc_aufbruch`.

## Neue Funde

| Nr. | Fund | Ursache | Behebung | Nachweis |
|---|---|---|---|---|
| 7 | **Segenswahl: Beschreibungen unten abgeschnitten**, man wählte, ohne alles zu lesen | großes Zeichen über dem Namen, 20 Punkte Rahmen | Zeichen neben Namen und Art, schmaler Rahmen; auch bei Schrift 1,3 steht alles da | Bilder `dBoon`, `dBoonShort`, `hudGiftToast` |
| 8 | **Kurzinfo zu Gegenständen ragte unten aus dem Bild**, sie lässt sich nicht rollen | „zu hoch“ rechnete mit dem ganzen Bildschirm statt mit dem sicheren Bereich; zwei Spalten | rechnet mit dem sicheren Bereich, drei Spalten (`tip.ts`) | Bilder `resultTip`, `resultTipMyth` |
| 9 | „Deine Antwort kommt nicht an“: Vom Text des Gesprächs war nichts mehr zu sehen | Hinweis und zweiter Knopf untereinander | Hinweis neben seinem Knopf | Bild `dLost` |
| 10 | Zu mehreren lagen die Zähler der Zustände auf der eigenen Levelzahl | Zeile begann unter dem Wappen | Sie steht neben dem Wappen; das gibt der Gruppe zugleich Abstand zum Joystick | Bilder `hudPartyDown`, `hudParty` |
| 11 | Linkshänder zu mehreren: Die Sprechtaste lag auf der Lebensleiste des ersten Gefährten | Ausnahme aus Q2 galt nur für Rechtshänder | gilt für beide | Bild `hudPartyMirror` |
| 12 | Eine Ansage rutschte auf die Laufzeitanzeige („38 ms“) | War neben den Funden kein Platz, nahm sie die ganze Breite | Funde zählen dann nicht, feste Teile schon (`hud/space.ts`) | `tests/ui.herald.test.ts` |
| 13 | Pause: „Einladen und zusammen spielen“ ragte aus der Kachel | Zeichen und drei Zeilen in 75 Punkten | engere Kachel | Bild `pause` |
| 14 | Gepäck, „Mehrere“: Knopf am Rollbalken, Seltenheiten bis auf ihre Oberkante verdeckt | vier Blöcke in 141 Punkten | Seltenheiten in einer Zeile mit „Alle bis“; die Aufzählung darunter entfällt | Bild `bag-sammeln` |
| 15 | Gepäck: Im Blatt eines Stücks war von den Prägungen nur eine Zeile zu sehen | großes Bild | kleineres Bild | Bild `bag-platz` |
| 16 | Wegweiser: Unter dem Bild stand kein Eintrag ganz | Bild fest 128 Punkte hoch | 84 Punkte | Bilder `guide-abwehr`, `g_haven` |
| 17 | Wegweiser: Die Goldlinie über den Reitern erschien in Stücken | Leiste schaltete den Rahmen ab, der die Linie trägt | Rahmen bleibt (`talk.css`), auch in anderen Größen | Bild `g_status` |
| 18 | Anmelden: Die Fehlermeldung zum Passwort lag unter der Kante | Abstände | enger, Rollbalken neben den Feldern | Bild `accLoginErrors` |
| 19 | „Zwei Spielstände“: Der Rollbalken lag auf den Levelzahlen | kein Innenrand | Innenrand | Bild `accConflict` |
| 20 | Ladebild: „Neu laden“ ragte in den Bereich der Home-Geste | Bild richtet sich nach der kurzen Seite | kleineres Bild, sobald der Knopf da ist (`index.html`) | Bild `bootSlow` |
| 21 | Karten der Gruppe („Kommst du mit?“, Wartetafel) lagen am Rand auf den Fähigkeiten | Breite für 393 | enden vor den Tasten | Bild `soc_tafel` |
| 22 | Talente: Der Strahlenkranz der ersten Reihe war oben gekappt | kein Rand | Innenrand | Bild `hero-talente` |

| 23 | **Gepäck, Filter: Die letzte Zeile („Gefährten“) lag unerreichbar unter der Kante**, von der Ware war nichts zu sehen | vier Reihen Knöpfe in 155 Punkten, ohne Rollen | Die Filter füllen die Spalte und rollen; ein Tipp auf „Filter“ zeigt wieder die Ware | Bild `invFilter` |
| 24 | Portal, wenn die Gruppe schon unterwegs ist: vom Gebiet nur die Überschrift | zwei Knöpfe und ein Satz untereinander | Knöpfe nebeneinander | Bild `soc_portal` |
| 25 | Pause zu mehreren: Von Karte, Wegweiser und Einstellungen waren nur die Zeichen zu sehen | „Die Welt läuft weiter“ nimmt der Liste die Höhe | niedrigere Kacheln | Bild `pauseFour` |
| 26 | Eine lange Meldung lag zu viert auf den Funden | beide in derselben Spalte | Die Funde rücken so lange darunter (`hud/feed.ts`) | `tests/ui.herald.test.ts`, Bild `rush` |
| 27 | „Herstellen“ ragte mit vier Baustoffen auf die Home-Leiste | vier Zeilen | ab drei Baustoffen zwei Spalten mit Zeichen und Zahl, ohne Namen | Bild `smithy-herstellen` |
| 28 | Das Zeichen „Nicht gesichert“ lag auf dem Rand des Joysticks | feste Höhe | neben dem Joystick | Bild `sysUnsaved` |

### Nur bei Schriftgröße 1,3

| Nr. | Fund | Behebung |
|---|---|---|
| 29 | **Werte: Name und Zahl lagen auf den Knöpfen „+1“** | Die Säulen weichen, Zahl und Name bleiben |
| 30 | **Schmiede: „Herstellen“ am Rand gekappt, die Kosten liefen aus dem Bild**, „Zweihandham-mer“ ohne Trennstrich | Das Feuerbild weicht, Kosten in zwei Spalten mit Zeichen und Zahl |
| 31 | Gepäck „Mehrere“: Überschrift unter dem Knopf | kleinere Überschrift in einer Zeile |
| 32 | Pause: untere Reihe halb verdeckt | niedrigere Kacheln ohne Zusatz |
| 33 | Händler „Verkaufen“ und „Kaufen“: kaum Ware zu sehen | Hinweis in einer Zeile, Waage und Tuch weichen |
| 34 | Können, Archiv, Heiligtum: Beschreibung und Wirkung nicht zu sehen | kleinerer Kopf, Kosten und Knopf in einer Zeile |
| 35 | Pause unterwegs: Das Schild lag auf den Zahlen des Laufs | kleineres Schild |
| 36 | „Zwei Spielstände“: Die Knöpfe zur Wahl lagen unter der Kante | engere Karten |
| 37 | Wartetafel des Aufbruchs ragte unten aus dem Bild | kleinere Bildnisse und Knöpfe |
| 38 | Kurzinfo unten abgeschnitten | kleinere Schrift, nie unter 12 Punkten |
| 39 | „Anderswo weitergespielt“: letzte Zeile verdeckt | kleinere Überschrift |
| 40 | Zu viert endete die Gruppe auf dem Joystick | schmalere Zeilen |

Nachweis: `GROSS=1.3 KERN=webkit node src/ui/dev/panels.mjs <ordner> <ansichten> leiste`.

## Geprüft

- **Fenster und Stationen:** alle Ansichten aus `panels.mjs` in WebKit bei `leiste`, am Ende noch einmal auf dem fertigen Stand mit Messung. Es bleiben zwei Meldungen: die 32 Punkte großen Lichter im Seelenrad (den Tipp nimmt die ganze Scheibe an, siehe Q2) und Orte auf der Reisekarte, deren Tippflächen sich berühren (wie in den anderen Größen).
- **Szenen:** rund 175 aus `shots.mjs` in WebKit bei `leiste`: Titel, Konto, Einstellungen, Wegweiser, Auswertungen, Gespräche, Segen, Kampfanzeige allein, zu zweit, zu dritt, zu viert und für Linkshänder, Freunde, Chat, Störungen, Karten. Sie entstanden während der Arbeit, also nicht alle auf dem letzten Stand; geänderte Ansichten sind danach neu aufgenommen.
- **Schriftgröße 1,3 in `leiste`:** 45 Fenster und 32 Szenen.
- **Filme:** `untertitel.mjs` in WebKit, 21 Filme mit 163 Untertiteln, Schrift 1 und 1,3, alle Größen. **Bossansage:** `HOEHE=283 bossanzeige.mjs` für Wald und Heiligtum.
- **Gegenprobe:** 18 Fenster in `quer` und 13 am PC in WebKit angesehen.
- **Abschluss:** Typprüfung und Bau von Spiel, Server und Editor ohne Fehler. Volle Testreihe in sechs Teilen, `tests/laden.test.ts` einzeln: 14335 bestanden, 8 übersprungen, keiner gescheitert. An den übersprungenen wurde nichts geändert.
- **Angepasste Erwartung:** `tests/ui.account.test.ts` erwartet in der Fassungszeile ein geschütztes Leerzeichen vor dem Punkt, weil die Zeile sonst vor ihm umbricht. Sonst wurde kein bestehender Test geändert, nur ergänzt.

## Offen

- Listen zeigen in 283 Punkten oft nur eine bis zwei Reihen, der Rest kommt durch Rollen. Angeschnittene Karten am unteren Rand sind gewollt, sie zeigen, dass es weitergeht.
- Schriftgröße 1,3: Beim Wiederherstellungscode und bei Fehlern in der Anmeldung liegt der untere Teil unter der Kante und ist durch Rollen erreichbar.
- Extrem breite Namen („WWWWWWWWWWWWWWWW“) stoßen in der Kachel „Freunde“ der Pause an den Rand.
- Nicht gesondert aufgenommen: die Bossansagen der übrigen Gebiete bei 283 (vier davon in Q2), das Kurzinfo-Fenster zu Segen (`hudTip` setzt die Anzeige am PC voraus) und Heldenbilder mit allen Waffenarten.

## Nicht prüfbar

Echtes iPhone: Ein- und Ausfahren der Adressleiste, Home-Geste, Rollen mit Schwung. Der Strich der Home-Geste ist hier nicht zu sehen; seine Breite (270 Punkte in der Mitte) ist angenommen, nicht gemessen.

## Werkzeuge

- `panels.mjs`: `SAG='Ausdruck'` gibt je Ansicht aus, was er in der Seite ergibt.
- `shots.mjs`: `RUHEZEIT=1500` wartet vor der Aufnahme länger. WebKit ohne Grafikkarte braucht über eine halbe Sekunde, bis Rollkanten und Winkel stehen; frühere Bilder täuschen Fehler vor.
