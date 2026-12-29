# Fehlersuche P2: Begleiter, Bewohner, Gäste, Filmfiguren, Filme

Auftrag: `fehlersuche-auftrag.md`. Zweig `claude/fehler-leute`. „Nachgeprüft“ heißt hier: dasselbe Bild nach der Änderung noch einmal angesehen. Seit der Nachprüfung (Abschnitt weiter unten) stehen in der Spalte die Ergebnisse der zweiten Session.

## Gefunden und behoben

| Nr. | Wo | Was | Ursache und Behebung | Nachgeprüft |
|---|---|---|---|---|
| L1 | `k_woods` bis `k_citadel`, `m_close` | Tallas Schwertübung ging durch Brannoc und den Wächter, Brannocs Hammerschläge durch den Nachbarn | Bewohner spielten im Film zufällige Ruhegesten aus der Zuflucht. `filmRests` in `puppet.ts` lässt ausholende weg, volle Hände behalten ihre Haltung | ja |
| L2 | `k_sanctum` 11–16 s, `m_close` | Maeras Feuerschale stand vor ihrem Gesicht | wie L1, dazu hält sie die Schale im Film tiefer (`lowBowl`) | ja |
| L3 | `k_citadel` 36–38 s, `m_close`, `f_sands` | Der Wächter hielt dem Nachbarn die Klinge vor den Leib | Gruppe stand kampfbereit; jetzt gesenkte Waffe wie in der Zuflucht (`ease`) | ja |
| L4 | `kette` 64–65,5 s | Klinge und Parierstange verdeckten das Gesicht des Gefallenen Wächters | Gruß führt das Schwert jetzt neben den Kopf | ja |
| L5 | `kette` 68–71 s, `k_sanctum` 19–25 s | Karhaz schloss die Hand um den Splitter, hielt darin aber den Hammer; der Splitter schwebte neben der Faust | Hammer entfällt auf dem Thron, der Splitter hängt am Griffpunkt | ja |
| L6 | `f_open` 19–23 s, `f_close` 1–3 s | Eddas Laterne stand vor ihrem Gesicht | Sie trägt den Stab weiter außen | ja |
| L7 | `f_close` 3,5–5 s | Eddas Kopf oben angeschnitten | Blickpunkt der Kamera höher | ja |
| L8 | `m_close` 7,5–16 s | Albrecht stand in der Bank, die Latte ging durch ihn; „setzt er sich dazu“ war nicht zu sehen, niemand rückte | Edda und Halvar sitzen und rücken mit gesetzten Schritten, dann setzt sich Albrecht; Reihenfolge der Untertitel angepasst | ja |
| L9 | `m_close` 35 s | Untertitel nannte Decken, die nicht zu sehen sind | Text angepasst | ja |
| L10 | `f_sands` 17 s | Untertitel nannte einen Koffer, zu sehen sind Kisten und Krug | „Tarik hat schon gepackt.“ | ja |
| L11 | `b_valtheris` 20–26 s | Der tote Hauptmann soll hundert Jahre still stehen, wiegte sich aber | Ein leerer Schlag in der Bewegungsspur hält nichts fest; Werte jetzt ausgeschrieben, Test dazu | ja |
| L12 | `s_joren` 9–12 s | Maeras Kerzenkrone oben angeschnitten | Kamera führt sie mit | ja |
| L13 | `h_kater` 3–12 s | Zwischen Theke und Platte klaffte ein Spalt | Bretter reichen bis unter die Platte | ja |
| L14 | `b_ashlands` 24 s und jeder andere Schnitt | Bis zu drei Bilder lang stand die Figur nach dem Schnitt in der alten Haltung | `awake()`: Wer gleich ins Bild kommt, rechnet sofort jedes Bild. Test dazu | ja |
| L15 | `b_citadel` 27 s und Gang am Feuer | Kopf mit Kapuze oben angeschnitten | Endpunkt der Kamera höher | ja |
| L16 | `b_woods` 11–20 s | Zwei Tannen standen auf dem Weg der Soldaten | versetzt | ja |
| L17 | `b_ashlands` 24–27 s | Vorhangkante lag neben der Faust | Griffpunkt an der Kante | ja |
| L18 | `f_open`, `f_close` | Eddas Schürze und Rock stachen durch die Kinderdecke, schwarze Zacken in der Decke | Der Arm hält die Decke weiter vor dem Rock | ja |
| L19 | `n_close` 20 s, 28 s, 30–36 s | In Runas Weste waren Löcher, durch die man den Himmel sah; durch den Gehschlitz hinten im Mantel sah man hindurch; Scheitel bei 27 s angeschnitten | Wo der Schlüssel entfällt, rückten nur seine eigenen Punkte, nicht die der Nachbarfläche. Hinter dem Gehschlitz liegt jetzt eine Fläche, er selbst bleibt sichtbar; gilt auch im Bosskampf. Test dazu | ja |
| L20 | Gesprächskamera, z. B. Osric, Albrecht | Stand die Kamera halb in einem Banner, färbte sich fast das ganze Bild dunkelviolett | Die Umrisslinie für Verdeckendes (`sightContour.ts`) füllte Flächen vor der vorderen Bildebene, dort fehlt ihr die Maske. Sie lässt diesen Bereich jetzt aus | ja, Osric dreimal mit der Kamera dicht am Banner |
| L21 | Osric, Greta, Frauke, Arnulf, Albrecht, Berta nach ihrem Kapitel | Standen sekundenlang als grober Bauplan da und wechselten dann sichtbar die Gestalt | Die Modelldatei wird bei der Ankunft im Gebiet nebenher geholt; wer noch keine hat, erscheint erst mit ihr. Test `figures.spaet` | ja, Test `figures.spaet` grün |
| L22 | Mirja (Badehaus) im Gespräch | Dampf aus der Schüssel stand vor ihrem Gesicht | Dampf endet unter dem Kinn | ja |
| L23 | Brannoc, zweite Redegeste | Hammer vor dem Gesicht | Er wippt ihn neben dem Kopf | ja |
| L24 | Onno, Ruhehaltung | Löffel vor dem Auge | weiter außen | ja |
| L25 | Corvin, Ruhehaltung | linker Ellbogen stach hinten durch den Federmantel | Arm weiter vorn | ja |
| L26 | Ysolde | Ärmelreste ragten aus der Hüfte, darunter ein Riss zwischen Ärmel und Kleid | Sie hingen am Bein; eingezogen, umgefärbt, Riss auf beiden Seiten geschlossen. Test dazu | ja |
| L27 | Onno, Joren, Arnulf (auch als Kettenvater), Wanderhändler, Jorid, Ragna, Wendel, Swantje, Holzfäller, der Junge, Kind | Farbreste der Vorlage: Hemdfarbe auf der Hose, Grau auf Schuhen, Grün am Saum, Ocker auf der Haut, Blau, das beim Umfärben stehen blieb | in Spiel- und Nahdatei umgefärbt, Tests dazu | ja |
| L28 | Brannoc | Haut schaute durch die Eisenhand | Stahlgrau | ja |
| L29 | Frauke (auch als Kettentochter), Lore | Kerben in der Schürze, durch die Hose und Kleid schauten | geglättet | ja |
| L30 | Dorfleute in Gewerbekleidung | Der kräftige Leib stach durch Weste, Schürze, Umhang und Seil | Kleidung liegt weiter außen; Schürze im Sitzen kürzer | ja, dabei weitere Fehler gefunden: N14 |
| L31 | Wendel | schwarzer Punkt über dem linken Auge, helle Splitter am Nasenrücken | umgefärbt, geglättet | ja |
| L32 | Der Alte (`npc_woodcutter1`) | brauner Fleck neben der Nase | umgefärbt | ja |
| L33 | Ilvara, Ruhehaltung | dunkler Fleck hinten am Mantel | Es war die Wade: Das zurückgestellte Bein stach durch den Mantel. Schmalerer Stand | ja |

## Prüfliste

„Bogen“ = Nahbogen mit Brust, Hüfte und Beinen aus vier Richtungen. „Gesten“ = alle Ruhe-, Rede- und Reaktionsgesten in je neun Bildern, bei Begleitern auch Wachsamkeit, Trinken, Jubel und Helfen. „Gespräch“ = echtes Spiel, Zuflucht, Stufe niedrig, 852×393. Alles ohne Fund ist mit „gut“ vermerkt.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| Aldric (`c_guardian`) | Bogen, Gesten, Gespräch | gut | – | ja |
| Ilvara (`c_arcanist`) | Bogen, Gesten, Gespräch | Wade stach durch den Mantel | L33 | ja |
| Renn (`c_hunter`) | Bogen, Gesten, Gespräch | gut | – | ja |
| Seraphe (`c_healer`) | Bogen, Gesten, Gespräch | gut | – | ja |
| Reesa | Bogen, Gesten, Gespräch | gut, nicht verändert | – | ja |
| Brannoc | Bogen, Gesten, Gespräch | Haut in der Eisenhand, Hammer | L23, L28 | ja |
| Ysolde | Bogen, Gesten, Gespräch | Ärmelreste, Riss | L26 | ja |
| Maera | Bogen, Gesten, Gespräch | gut | – | ja |
| Corvin | Bogen, Gesten, Gespräch | Ellbogen | L25 | ja |
| Talla | Bogen, Gesten, Gespräch | gut | – | ja |
| Bertil mit Svea | Bogen, Gesten und Umgangsformen, Gespräch | gut | – | ja |
| Jorid | Bogen, Gesten, Gespräch | Farbreste | L27 | ja |
| Schreiberin (Archiv) | Bogen, Gesten, Gespräch | gut | – | ja |
| Glöckner | Bogen, Gesten, Gespräch | gut | – | ja |
| Mirja | Bogen, Gesten, Gespräch | Dampf | L22 | ja |
| Fischer (Bootshaus) | Bogen, Gesten, Gespräch | gut | – | ja |
| Ragna | Bogen, Gesten, Gespräch | Farbreste | L27 | ja |
| Bruna mit Finn | Bogen, Gesten, Gespräch | gut | – | ja |
| Wendel mit Schaf | Bogen, Gesten, sechs Mienen, Gespräch | Gürtel, Punkt, Splitter | L27, L31 | ja |
| Tarik | Bogen, Gesten und Umgangsformen, Gespräch | gut | – | ja |
| Swantje | Bogen, Gesten, Gespräch | Farbrest | L27 | ja |
| Onno | Bogen, Gesten, Gespräch | Farbreste, Löffel | L24, L27 | ja |
| Wanderhändler | Bogen, Gesten, Gespräch | Farbreste | L27 | ja |
| Verlorene Seele | Bogen, Gesten, Gespräch | gut | – | ja |
| Joren | Bogen, Gesten und Umgangsformen, Gespräch | Farbreste | L27 | ja |
| Greta | Bogen, Gesten, Gespräch | gut | – | ja |
| Osric | Bogen, Gesten, Gespräch | kam als Bauplan | L20, L21 | ja |
| Frauke | Bogen, Gesten, Gespräch | Schürze | L29 | ja |
| Arnulf | Bogen, Gesten, Gespräch | Farbrest | L27 | ja |
| Albrecht | Bogen, Gesten, Gespräch | dunkle Fläche | L20 | ja |
| Berta | Bogen, Gesten, Gespräch | gut | – | ja |
| Jost | Bogen, Gesten, Gespräch | gut | – | ja |
| Lore | Bogen, Gesten, Gespräch | Schürze | L29 | ja |
| Ruprecht | Bogen, Gesten und Umgangsformen, Gespräch | gut | – | ja |
| Holzfäller, der Alte, der Junge | Bogen, Gesten und Umgangsformen, Mienen (der Alte), Gespräch | Farbreste, Fleck | L27, L32 | ja |
| Dorfleute in zehn Gewerben, je drei | Bogen | Leib stach durch | L30 | ja |
| Sitzende Dorfleute | Bogen | Schürze | L30 | ja |
| Kinder (drei Fassungen) | Bogen, Gesten und Umgangsformen, sechs Mienen, Gespräch | Fleck am Schienbein, Umhang; Mundwinkel gut | L27, L30 | ja |
| Maultier | Bogen | gut | – | ja |
| Karhaz, Linn, Sonnenhüter (Film) | Bogen, alle Filme | gut | – | ja |
| Kuschel, Gizmo | Bogen, `h_kater`, `b_citadel` | gut, nicht verändert, nie in Gefahr | – | ja |
| Film `b_woods` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L16 | ja, quer (mittel) alle 0,5 s, hochkant (niedrig) alle 1,5 s |
| Film `h_kater` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L13 | ja, quer (mittel) alle 0,5 s, hochkant (niedrig) alle 1,5 s |
| Film `b_valtheris` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L11 | ja, quer (mittel) alle 0,5 s, hochkant (niedrig) alle 1,5 s |
| Film `s_joren` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L12 | ja, quer (mittel) alle 0,5 s, hochkant (niedrig) alle 1,5 s |
| Film `b_ashlands` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L14, L17 | ja, quer (mittel) alle 0,5 s, hochkant (niedrig) alle 1,5 s |
| Film `b_citadel` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L15 | ja, quer (mittel) alle 0,5 s, hochkant (niedrig) alle 1,5 s |
| Film `j_open` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | gut | – | ja, quer (mittel) alle 0,5 s, hochkant (niedrig) alle 1,5 s |
| Film `c_close` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L29 | ja, quer (mittel) alle 0,5 s, hochkant (niedrig) alle 1,5 s |
| Film `n_close` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L19 | ja, quer (mittel) alle 0,5 s, hochkant (niedrig) alle 1,5 s |
| Film `kette` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L4, L5 | ja, quer (mittel) alle 0,5 s, hochkant (niedrig) alle 1,5 s |
| Film `laterne` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | gut | – | ja, quer (mittel) alle 0,5 s, hochkant (niedrig) alle 1,5 s |
| Film `k_woods` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L1 | ja, quer (mittel) alle 0,5 s, hochkant (niedrig) alle 1,5 s |
| Film `k_valtheris` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L1 | ja, quer (mittel) alle 0,5 s, hochkant (niedrig) alle 1,5 s |
| Film `k_sanctum` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L1, L2, L5 | ja, quer (mittel) alle 0,5 s, hochkant (niedrig) alle 1,5 s |
| Film `k_ashlands` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L1 | ja, quer (mittel) alle 0,5 s, hochkant (niedrig) alle 1,5 s |
| Film `k_citadel` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L1, L3 | ja, quer (mittel) alle 0,5 s, hochkant (niedrig) alle 1,5 s |
| Film `f_open` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L6, L18 | ja, quer (mittel) alle 0,5 s, hochkant (niedrig) alle 1,5 s |
| Film `f_close` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L6, L7, L18 | ja, quer (mittel) alle 0,5 s, hochkant (niedrig) alle 1,5 s |
| Film `f_sands` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L3, L10 | ja, quer (mittel) alle 0,5 s, hochkant (niedrig) alle 1,5 s |
| Film `u_close` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | gut | – | ja, quer (mittel) alle 0,5 s, hochkant (niedrig) alle 1,5 s |
| Film `m_close` | alle 0,5 s ein Bild: Telefon quer (mittel und niedrig), PC (hoch, vier Helden); Untertitel gegen Bild gelesen | siehe rechts | L1–L3, L8, L9 | ja, quer (mittel) alle 0,5 s, hochkant (niedrig) alle 1,5 s |
| Grobe Netzstufen (Spielansicht, Ferne) | 40 Figuren von vorn und hinten, Stufe mittel | gut | – | ja |
| Bildnisse in den Menüs | alle 26 angesehen; elf geänderte neu gezeichnet | gut | – | ja |
| Auslöser der Filme, echtes Spiel, Stufe niedrig | Aufbruch, Sieg, Rückkehr und Gespräch für alle Gebiete: `b_*`, `h_kater`, `k_*`, `s_joren`, `c_close`, `n_close`, `u_close`, `f_*`, `m_close`, `j_open`. Der Sieg wurde gesetzt, nicht erkämpft | jeder im richtigen Augenblick, danach steht das Bild hell; `b_woods` beim zweiten Aufbruch und `j_open` beim zweiten Gespräch nicht noch einmal | – | ja: `kette` und `laterne` im echten Spiel mit `e2e/prolog.mjs` (Arkanistin, niedrig), die übrigen über die Tests `film.chapters` und `film.late` |
| Alte Spielstände, Gäste, abgebrochene Filme | Tests `film.chapters`, `film.late` | gut | – | ja, Tests grün |
| Wartezeit zwischen `k_sanctum` und `s_joren` | gemessen mit Softwaregrafik, übersprungener erster Film | 3,4 s „Einen Moment …“; wer `k_sanctum` ganz sieht, gibt dem Vorbau 20 s mehr Zeit | – | offen, nicht neu gemessen |

## Nachprüfung

Zweite Session (N2), Zweig `claude/nach-leute`, Auftrag `nachpruefung/N2.md`. Eigene Bilder mit anderen Blickwinkeln, anderen Klassen im Film und anderen Zeitpunkten als beim ersten Mal, vergrößert angesehen. Ein „ja“ in der Spalte „nachgeprüft“ heißt ab jetzt: hier gesehen oder gemessen.

### Bekannte Punkte aus dem Auftrag

| Punkt | Ergebnis | Commit |
|---|---|---|
| 13 Dateien mit verlorenen harten Kanten | Wiederhergestellt: Datei vor dem Verlust genommen, alle Schritte mit dem heutigen Werkzeug wiederholt, zuletzt `rueckseiten.mjs`. Dreiecke, Farben und Gewichte gegen den vorigen Stand verglichen, vorher und nachher im Bild: gleiche Form, klarere Striche. Test „Harte Kanten“ für Spiel- und Nahdatei. `fleet_captain` steht auf dem Stand von P4 | `606de092`, `ab6c9b22` |
| Josts abgewandtes Lid im Halbprofil | behoben, siehe N3 und N4 | `fd3b1b6d` |
| Peers rötliche Strähne | umgefärbt, auch graue Splitter daneben; Test | `fd3b1b6d` |
| Svea und Finn blinzeln nicht | Sie haben jetzt eigene Mimikknochen, blinzeln und blicken für sich; Test | `ab6c9b22` |
| Mienen, sechs je Figur | bei allen Figuren mit Gesicht angesehen, je vier Winkel | siehe N2 bis N4 |
| Gespräche mit Sätzen aus der Geschichte | alle 1.057 Texte automatisch auf Platzhalter, Zeichenfehler und Anrede durchsucht (nicht einzeln gelesen); die neun längsten je Bewohner samt ihren echten Antworten (174 Texte) im Fenster 852×393 auf Überlauf gemessen: kein Fund. Dazu je Figur ein echtes Bild mit ihrem Satz, Stufe niedrig | – |

### Neu gefunden und behoben

| Nr. | Ort | Was | Ursache und Behebung | Commit |
|---|---|---|---|---|
| N1 | `c_hunter`, Arnulf, Brannoc, Frauke, Greta, Joren, Onno, Osric, Tarik, `chain_daughter`, `chain_father`, `councilman` | Auch diese zwölf Dateien hatten ihre harten Kanten verloren, die Liste war unvollständig | dieselbe alte Fassung von `nachbessern.mjs`; gleich behandelt wie die 13 | `606de092` |
| N2 | `tools/bilder/gesichter.mjs` | Der Mienenbogen zeigte in allen Zeilen nur das Ruhegesicht. Damit war die Prüfung der Mienen wertlos | `figures.html` las die Miene in einem anderen Format, als das Werkzeug sie schickte. Beide Formen gelten jetzt | `fd3b1b6d` |
| N3 | Lider von Brannoc, Corvin, Onno, Tarik, Osric, Arnulf, Joren, Berta, Jost | Das geschlossene Lid stand von der Seite vor der Wange | Das Lid fuhr senkrecht, das Gesicht tritt nach unten vor. Neigung des Lidwegs je Figur (`lidLean`) | `fd3b1b6d` |
| N4 | Augen- und Mundwinkel von Jost, Berta, Tarik | standen im Halbprofil von der Haut ab | neue Angabe `hug` beim Zeichnen des Gesichts | `fd3b1b6d` |
| N5 | Der Junge, Hirte, Ragna, Frauke und `chain_daughter`, Renn, Maultier, der Alte, Jost, Onno | Farbreste der Vorlage auf Wange, Hose, Stiefeln, Kruppe und Hemd | umgefärbt, Tests für Peer, den Jungen und den Hirten | `fd3b1b6d`, `b4058d9e` |
| N6 | Der Alte als Dorfmann: Hut, Strohhut, Kapuze, Augenbinde | Das Haar stach durch Hut und Kapuze, die Binde lag darunter | Kopfbedeckung größer und weiter hinten, Binde über dem Haar | `b4058d9e` |
| N7 | `b_woods` 0–20 s, `b_valtheris` 6–26 s | Geweih und Hörner oben angeschnitten | Kamera höher | `b4058d9e` |
| N8 | `laterne` | Ein Verlorener stand im Begleiter | anderer Platz im Ring (`road.ts`) | `b4058d9e` |
| N9 | `f_open` 18,5–20 s | Eddas Laterne zog beim Umdrehen vor ihrem Gesicht vorbei, genau bei „Es ist Edda“ (L6 hatte nur das Ende des Bilds behoben) | Sie dreht sich über die andere Seite, die Kamera steht etwas höher | `7a79ba21` |
| N10 | `b_citadel` 9–15 s und 20–28 s, Seelenrufer | Spitze der Kapuze oben angeschnitten | Kamera höher und etwas weiter | `7a79ba21` |
| N11 | `u_close` 9–15 s | Das Türloch, aus dem die Leute kommen, war eine glatte graue Wand; hochkant endete es oben frei in der Luft | Die Morgensonne beleuchtete die dunkle Rückwand; ihre Normalen zeigen jetzt nach unten. Türsturz auch von außen | `7a79ba21`, `737242c9` |
| N12 | Werkzeug der Bildnisse | Wer gerade blinzelte, bekam ein Bildnis mit geschlossenen Augen | wartet auf offene Lider; 16 Bildnisse geänderter Figuren neu gezeichnet und angesehen | `238fa663` |
| N13 | Osric und `councilman`, Lider | standen im Profil wie ein Visier ab, außen blieb der Augapfel sichtbar | Neigung kleiner, Lid deckt auch die Winkel | `56c3a636` |
| N14 | Dorfleute mit Umhang (Keller, Pilger, Späher, Kellerkind) | Die Arme gingen mitten durch den Umhang, im Stand und im Gehen, auch in `u_close` | Der Umhang lag rundum; er hängt jetzt hinter den Armen. Test | `56c3a636` |
| N15 | Dorfleute als Fischer | Das Seil schwebte vorn eine Handbreit vor der Brust und versank hinten im Rücken | Es folgt jetzt dem Leib von der Schulter zur Hüfte. Test | `56c3a636` |
| N16 | Holzfäller als Spielmann, sitzend | Das gelbe Hemd stach hinten durch die Weste | Weste unten weiter | `56c3a636` |
| N17 | `fleet_captain` | In Bewegung blickte man an einer Stelle durch das mittlere Netz, der Test `figures.durchblick` war auf dem Hauptzweig rot | `rueckseiten.mjs` erneut gerechnet | `fc4acf52` |
| N18 | Frauke und `chain_daughter`, Brauen | Unterkante gezackt, heller Splitter an der Schläfe, dunkler Zacken innen (Hinweis des Leads) | Farbkanten der Vorlage. Haut darüber, Brauen neu gezeichnet; sie folgen Punkt für Punkt der Stirn (neue Angabe `tight` in `nachbessern.mjs`). Alle übrigen Gesichter angesehen: keine weitere Figur betroffen. Test | `23775e73` |
| N19 | Lore; Holzfäller | helle Splitter um Lores Brauen und orange Flecken am Haubenrand; rote Splitter an Wange und Braue des Holzfällers | umgefärbt, Tests | `23775e73` |
| N20 | Maera (Umhang), Seraphe (Rock), Runa (Mantelschöße) | Der Saum klappte bei manchen Startwerten um, bei Runa bis 168°, bei Maera 64°, bei Seraphe 61° (N3, Fund F4) | Kettenspitzen lagen bis 16 cm unter dem Boden; Eintrag `hem`. Danach höchstens 44°. `figures.saum` prüft die drei mit | `23775e73` |

### Bleibt so

- Während die Lider zu sind (etwa 0,05 s), sieht man bei Onno, Corvin, Wendel und Osric steil von der Seite einen schmalen hellen Rand am äußeren Augenwinkel.
- Finns Rußfleck steht im Profil einen Hauch vor der Wange.
- Bei Onno ist hinten links an der Hüfte ein kleiner Streifen anders eingefärbt als das Hemd.
- Mit `outline=hull` zeigt `figures.html` schwarze Keile an manchen Figuren. Im Spiel gibt es sie nicht, dort entsteht der Umriss aus der Tiefe.

### Nachgemessen, ohne Befund

- **Saum bei `councilman` und Osric:** Die Ketten enden zwar 38 cm unter dem Boden, aber kein Punkt der Modelldatei hängt an ihnen. Der Rock ist fest und kann nicht umklappen. Ebenso bei Bruna, Henrike, Ysolde (Rock), Onno, Arnulf und der verlorenen Seele.
- **Augen in den groben Stufen (N3, Fund F2):** Bei allen Bewohnern, Begleitern und Hauptfiguren mit gezeichneten Augen bleiben mittlere und ferne Stufe bei mindestens 80 % der Augenfläche des vollen Netzes. `marks` ist hier nicht nötig.
- **`film_keeper_s`:** `figures.durchblick.e` meldet die Figur nicht mehr.

## Offen

- Die Wartezeit zwischen `k_sanctum` und `s_joren` ist nicht neu gemessen: Mit Softwaregrafik und mehreren Läufen nebeneinander wäre die Zahl nicht vergleichbar.
- Die Auslöser der Kapitelfilme sind bei der Nachprüfung nur über Tests geprüft, nicht noch einmal im Spiel.
- Jost, Lore, Joren, Ruprecht und die Dorfleute haben in den Daten keinen Gesprächssatz, den die Suche fand; ihre Bilder zeigen einen Probesatz. Wer nicht in der Zuflucht lebt, stand dafür neben dem Feuer.
- Bewegung ist als Bildfolge geprüft (neun Bilder je Geste, Filme alle 0,5 s), nicht auf einem echten Telefon.

## Für andere Bereiche

- **Oberfläche, Umgebung:** Der Fehler L20 steckte in `sightContour.ts` und betraf jede Kamera, die halb in einem Hindernis steht, nicht nur Gespräche.
- **Bosse:** `fleet_captain`, `chain_father` und `chain_daughter` haben geänderte Modelldateien (L19, L27, L29). Mit der Nachprüfung auch `councilman` (N1, N13) und die Klasse `arcanist` (harte Kanten); G12 ist damit für alle bekannten Dateien erledigt.
- **Bosse, rot auf dem Hauptzweig auch ohne diesen Zweig:** `figures.seabosses`, „trifft im Bild der Auslösung nach vorn“: `fc_fogstep` reichte 1,27 m vor, verlangt sind 1,5 m (fünf von fünf Läufen).
- **Gegner, rot auf dem Hauptzweig auch ohne diesen Zweig:** `figures.durchblick.e`, `mist_witch`: 239 cm² offen in Bewegung, seit der Saum der Gewänder geändert ist (`242cc5b2`). Vermutlich fehlt der Lauf von `rueckseiten.mjs mist_witch`.
- **Helden:** `soulcaller` und `arcanist` haben Ketten bis 39 und 14 cm unter dem Boden; beim Seelenrufer klappten Umhang und Vorderbahn in 12 von 40 Proben über 60° um. Abhilfe: Eintrag `hem`.
- **Karten, rot auf dem Hauptzweig auch ohne diesen Zweig:** `render.kosten`, Dreiecke: Frostkrone 97.731, erlaubt sind 96.714 (Wald mal 1,1). Vermutlich seit den letzten Kartenänderungen.
- **Bosse, schwankt:** `figures.hoerner`, `fg_fade`, fiel einmal im großen Lauf durch und war danach sechsmal grün. Der Körper startet mit zufälliger Phase (`Math.random` in `anim/body.ts`), die Grenze von 5 % liegt wohl knapp.
- **Bosse:** Gemalte Gesichter einiger Bosse stehen von der Seite 15 bis 40 mm vor der Haut, z. B. `net_master` und `mill_warden` (gemessen, nicht angesehen). Abhilfe wäre `hug: 1` wie bei N4.
- **Oberfläche:** Ist der Begleiter oben außerhalb des Bilds, liegt seine Sprechblase über der Lebensleiste (Prolog, Rasthaus, 852×393).

## Für den Lead

- Reesa, Kuschel, Gizmo und das Holzschild sind nicht verändert.
- Neu erscheinen Osric und die anderen erst mit ihrer Modelldatei (L21). Bei sehr langsamem Netz sieht man sie also etwas später, dafür gleich richtig. Kommt die Datei nach mehreren Versuchen nicht, steht wie bisher der Bauplan da.
- Nach `nachbessern.mjs` muss immer `rueckseiten.mjs` laufen, sonst schlägt `figures.durchblick` an. Das Werkzeug maß bisher nur eine Fassung jedes Hiebs und übersah dadurch Lücken; es misst jetzt vier Durchgänge.
- `figures.durchblick` hängt von der Reihenfolge ab: Eine Figur kann allein grün und in der ganzen Datei rot sein. Immer die ganze Datei laufen lassen.
