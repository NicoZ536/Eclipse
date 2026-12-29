# Fehlersuche P8: Mehrspieler

Zweig `claude/fehler-mehrspieler`, abgezweigt von 9cb81dd3 (Fassung 79). Geprüft mit echten Chromium-Fenstern (Softwarezeichnung) am echten Dienst auf demselben Rechner, nie an einem fremden Server. „Gut“ steht nur, wo es mit mindestens zwei echten Fenstern gesehen wurde; reine Rechenprüfungen heißen „Test“. Kein echtes Telefon war beteiligt.

Stand der Spalte „Befund“: offen · gut · Fehler (siehe F-Nummer unten) · nicht prüfbar (mit Grund).

## 1. Prüfliste

| # | Gegenstand | Geprüft womit | Befund | Behoben in | Nachgeprüft |
|---|---|---|---|---|---|
| **Konto** | | | | | |
| K1 | Konto anlegen, Wiederherstellungscode, Leitung steht danach | `coop`, `gesamt`, zwei bis vier Fenster | gut | | N8: `coop`, `gesamt`, `miteinander` |
| K2 | Zweites Gerät: anmelden, gleicher Stand | `gesamt`, `altar-zuzweit`, drei Fenster | gut | | N8: `gesamt` |
| K3 | Dasselbe Konto in zwei Fenstern: Das zweite übernimmt, das erste sagt es | `dinge-zuzweit fenster`, drei Fenster | gut: Das zweite steht sofort in der Mission, das erste sagt „Du spielst jetzt in einem anderen Fenster weiter“ und holt sie sich bei der nächsten Taste zurück | | N8: `dinge-zuzweit` |
| K4 | Abmelden: Gemeinsames ist fort, Spiel geht allein weiter | `coop` | gut | | N8: `coop`, `gesamt`, `miteinander` |
| K5 | Alte Spielstände: gemeinsam spielen mit einem Stand aus früheren Fassungen | `dinge-zuzweit alt`, drei Fenster: Stände aus Fassung 44, zwei mitten in einem Auftrag, einer noch ohne Kapitel | gut: je genau eine Reise mehr, kein Stück fehlt | | N8: `dinge-zuzweit` |
| K6 | Verschiedene Baustände: veraltetes Fenster lädt neu | `dinge-zuzweit fassung` | gut: Im Titelbild lädt es sich von selbst neu, in der Zuflucht stört es nicht | | N8: `dinge-zuzweit` und Bild, Fehler NN4 |
| **Freunde** | | | | | |
| F1 | Anfrage in der Zuflucht (Kennung) und per Kontoname, annehmen | `coop`, `miteinander`, `dinge-zuzweit freunde` | gut | | N8: `coop`, `gesamt`, `miteinander` |
| F2 | Ablehnen, zurückziehen, entfernen | `dinge-zuzweit freunde`, drei Fenster | gut; zweite Anfrage an dieselbe Person erst nach zehn Minuten, mit Meldung | | N8: `dinge-zuzweit` |
| F3 | Blockieren, Freigeben, der andere merkt nichts | `dinge-zuzweit freunde` | gut | | N8: `dinge-zuzweit` |
| F4 | Freund kommt, geht, wechselt den Ort: Anzeige stimmt | `dinge-zuzweit freunde` | gut: Zuflucht, Mission, Menü, fort, wieder da | | N8: `dinge-zuzweit` |
| F5 | Stumm, Melden | `dinge-zuzweit freunde` | gut | | N8: `dinge-zuzweit` |
| **Einladen** | | | | | |
| E1 | Aus Freundesliste und im Vorbeigehen, annehmen, ablehnen | `coop`, `aufbruch` | gut | | N8: `coop`, `gesamt`, `miteinander` |
| E2 | Einladungslink, neues Konto über den Link | `coop`, vier Fenster | gut | | N8: `coop`, `gesamt`, `miteinander` |
| E3 | Link oder Einladung mitten in einer eigenen Mission | `coop`, `dinge-zuzweit einladung` | gut: Die Gruppe steht, die eigene Mission läuft weiter | | N8: `dinge-zuzweit` |
| E4 | Link mitten in einer **gemeinsamen** Mission einer anderen Gruppe | `dinge-zuzweit einladung`, vier Fenster | gut: Abrechnung der alten Mission zuerst, dahinter wartet die neue geschützt; beide Spielstände stimmen | | N8: `dinge-zuzweit` |
| E5 | Fünfter, abgelaufener, eigener Link: verständliche Meldung | `coop`, `dinge-zuzweit abriss` | gut | | N8: `dinge-zuzweit` |
| E6 | Gruppe verlassen, entfernen, Leitung geht über | `dinge-zuzweit gruppe`, vier Fenster | gut | | N8: `dinge-zuzweit` |
| **Aufbruch und Warten** | | | | | |
| W1 | Wartetafel: alle Stände, Zusage, Absage, Rücknahme, Abbrechen, sofort los | `aufbruch`, vier Fenster | gut | | N8: `aufbruch`, vier Fenster |
| W2 | Frage im Gespräch, im Fenster, im Film, in eigener Mission | `aufbruch` | gut | | N8: `aufbruch`, vier Fenster |
| W3 | Abriss während der Frage | `dinge-zuzweit abriss`, Test `social.party` | gut, auch wenn der Aufbrechende selbst abreißt | | N8: `dinge-zuzweit` |
| W4 | Verschlossener Kampf wartet, Anzeige bei beiden | `warten-zuzweit` | gut | | N8: `warten-zuzweit` |
| W5 | Segenswahl: Solange einer wählt, beginnt nichts; beide wählen gleichzeitig | `warten-zuzweit`, `dinge-zuzweit haendler` | gut | | N8: `warten-zuzweit` |
| W6 | Heimkehr am Portal wartet, zählt herunter | `dinge-zuzweit heimkehr`, Bilder | gut | | N8: `dinge-zuzweit`, Bilder der Jagd und des Morgens |
| **In der Mission** | | | | | |
| M1 | Dazukommen in eine allein begonnene Mission ohne Ladebild | `coop`, `miteinander` | gut | | N8: `coop`, `gesamt`, `miteinander` |
| M2 | Dazukommen, während gekämpft wird: Warten, Anzeige, Zurücknehmen | `dinge-zuzweit warten`, Bilder | Fehler N6 | `src/app/social.ts`, `src/ui/social/logic.ts` | N8: `dinge-zuzweit`, zwei Fenster |
| M3 | Gleiche Klasse zwei-, drei- und viermal: Farbsätze in Bild, Gruppe, Zuflucht | `miteinander` (zweimal), `dinge-zuzweit gruppe` (viermal Hüter) | gut | | N8: `miteinander`, vier Fenster, Bilder |
| M4 | Bewegung, Treffer, Gegnerleben bei allen gleich | `coop` | gut | | N8: `coop`, `gesamt`, `miteinander` |
| M5 | Händler: Jeder kauft für sich, Gold und Ware stimmen, Fenster bei beiden offen | `dinge-zuzweit haendler`, Bilder | gut | | N8: `dinge-zuzweit` |
| M6 | Truhen: Wer öffnet, wer bekommt, Bild bei beiden | `dinge-zuzweit beute`, Bilder | gut: auch wenn beide zugleich öffnen | | N8: `dinge-zuzweit` |
| M7 | Beute am Boden: eigene Funde, fremde unsichtbar, Anlegen eines Funds | `dinge-zuzweit beute` | gut: Das angelegte Stück gibt es nach der Abrechnung genau einmal | | N8: `dinge-zuzweit` |
| M8 | Fallen, Aufrichten, Verbluten, alle gefallen | `coop`, `dinge-zuzweit heimkehr`, Bilder | gut | | N8: `coop`, `gesamt`, `miteinander` |
| M9 | Gehen, Wiederkommen, Neuladen in dieselbe Figur | `coop` | gut | | N8: `coop`, `gesamt`, `miteinander` |
| M10 | Abgerissene Leitung: kurz, lang, beide zugleich | `coop` (einer), `dinge-zuzweit absturz` (beide zugleich) | gut | | N8: `dinge-zuzweit` |
| M11 | Sieg, Niederlage, Abrechnung je einmal, auch für Getrennte | `coop`, `gesamt`, `dinge-zuzweit heimkehr` | gut | | N8: `coop`, `gesamt`, `miteinander` |
| M12 | Neuladen direkt nach einer Mission | `dinge-zuzweit neuladen` | gut, siehe N7 | | N8: `dinge-zuzweit` |
| M13 | Kapitel mit verschiedenen Ständen, Gäste, vier Spieler | `kapitel-gemeinsam`: 13 Aufträge und Bosse der fünf Kapitel, mit Dazukommen und Neuladen; dazu als Gast (3), zu viert (4) | gut | | N8: Dazukommen, Neuladen, Gast (3) und vier Fenster (4) an Meer, Jagd, Wüste und Morgen; die 13 Aufträge nicht noch einmal |
| M14 | Gleich noch eine Mission vom Ergebnis aus | `dinge-zuzweit heimkehr` | gut: Der andere sagt noch vom Ergebnis aus zu | | N8: `dinge-zuzweit` |
| M15 | Sonderwege zu zweit: Frostkrone, Türen, Wüste, Kette, Nebelmeer, Unterstadt, Land im Morgen | `kapitel-gemeinsam`: 22 Aufträge und Bosse aller späteren Etappen zu zweit; `kette-zuzweit`, `tueren_koop` (alle Türen), `unterstadt.koop` zu zweit und zu viert | gut | | N8: `meer`, `jagd-zuzweit` mit und ohne `--wueste`, `morgen-zuzweit` von Anfang bis Ende; Türen, Kette, Unterstadt und Frostkrone nicht noch einmal |
| **Chat** | | | | | |
| C1 | Umgebung, Gruppe, Freund; Schnellnachricht; Sprechblase | `coop`, `miteinander` | gut | | N8: `coop`, `gesamt`, `miteinander` |
| C2 | In der Mission zu mehreren, während gekämpft wird | `dinge-zuzweit chat` | gut | | N8: `dinge-zuzweit` |
| C3 | Nachricht an einen Freund, der gerade nicht da ist | `dinge-zuzweit chat` | gut: steht bei der Rückkehr ungelesen da | | N8: `dinge-zuzweit` |
| C4 | Schutz: Wortfilter, Tempo, Wiederholung, HTML bleibt Text | `dinge-zuzweit chat` | gut | | N8: `dinge-zuzweit` |
| **Zuflucht** | | | | | |
| Z1 | Sehen, laufen, ansprechen, jeder in der eigenen Zuflucht | `coop`, `miteinander` | gut | | N8: `miteinander`, vier Fenster, Bilder |
| Z2 | Altar: Klassenwechsel, beim anderen sofort zu sehen, gesperrt beim Aufbruch | `altar-zuzweit` | gut | | N8: `altar-zuzweit` |
| Z3 | 16 in einer Instanz, der 17. in der zweiten, leere verschwindet | `miteinander`: vier Fenster, dazu Leitungen ohne Bild | gut | | N8: `miteinander`, vier Fenster, Bilder |
| Z4 | Gruppe zieht in dieselbe Instanz | `miteinander` | gut | | N8: `miteinander`, vier Fenster, Bilder |
| Z5 | Einstellung „Andere Spieler zeigen“ | `dinge-zuzweit gruppe` | gut | | N8: `dinge-zuzweit` |
| **Filme** | | | | | |
| V1 | Gleicher Beginn, Warten auf den Langsamen | `filme-gemeinsam`, drei Fenster | gut: 0,60 / 0,60 / 0,60 s | | N8: `filme-gemeinsam`, zu zweit und zu dritt |
| V2 | Überspringen nur, wenn alle zustimmen; Rücknahme | `filme-gemeinsam` | gut: Ende 3 ms auseinander | | N8: `filme-gemeinsam`, zu zweit und zu dritt |
| V3 | Verlassen, Trennung während des Films | `filme-gemeinsam` | gut | | N8: `filme-gemeinsam`, zu zweit und zu dritt |
| V4 | Verdeckte Seite: zählt nicht mit, zählt danach wieder | `filme-gemeinsam --weg`; das Verdecken ist nachgestellt (Meldung des Browsers, keine Bilder) | gut | | N8: `filme-gemeinsam --weg`: Ende 40 ms auseinander, unter voller Last 1,3 s |
| V5 | Hochkant gehaltenes Telefon: steht still, zählt nicht, zählt danach wieder | `filme-gemeinsam --weg`, Fenster wirklich hochkant | gut | | N8: `filme-gemeinsam --weg`: Ende 40 ms auseinander, unter voller Last 1,3 s |
| V6 | Kapitelende zu dritt mit verschiedenen Ständen | `kapitelende`, drei Fenster | gut | | N8: `kapitelende`, drei Fenster |
| V7 | Alle 20 Filme zu zweit: Beginn, Lauf, Ende, danach Spielwelt | `filme-gemeinsam --alle`, zwei Fenster, alle 21 Filme bis zum Ende, Bilder | gut: Beginn höchstens 0,3 s auseinander, danach steht überall die Spielwelt | | N8: `filme-gemeinsam --alle`, alle 21: Beginn höchstens 0,1 s, Ende höchstens 0,26 s auseinander |
| **Leitung und Dienst** | | | | | |
| L1 | Versatz der eigenen Figur bei 200 ± 50 ms | `netzprobe` zu zweit, Test `net.leitung` | Fehler N1 bis N5, N9 | `src/net/{HostLink,ClientSession,protocol}.ts`, `src/sim/{World,movement}.ts`, `src/sim/combat/{actions,control,kit}.ts`, `server/rooms/RoomWorld.ts` | N8: eigene Messung, Fehler NN3, NN5, NN6; danach `netzprobe` zu zweit und zu viert |
| L2 | Aussetzer, 250 ± 60 ms mit 2 % | `netzprobe` zu zweit, Test `net.leitung` | Fehler N1, N9 | `src/net/{HostLink,ClientSession,protocol}.ts`, `src/sim/{World,movement}.ts`, `src/sim/combat/{actions,control,kit}.ts`, `server/rooms/RoomWorld.ts` | N8: eigene Messung, Fehler NN3, NN5, NN6; danach `netzprobe` zu zweit und zu viert |
| L3 | Mitspieler laufen glatt | `netzprobe` | gut bei 200 ± 50 ms (0 bis 6 % der Bilder stocken, wie vorher). Bei Aussetzern stehen Mitspieler kurz und holen auf (bis 20 % statt bis 10 %), siehe „Für den Lead“ | | N8: `netzprobe`: im Kampf stocken 3 bis 11 % der Bilder, beim Laufen 0 bis 3 % |
| L4 | Dienst startet mitten in der Mission neu (geordnet) | `gesamt` | gut | | N8: `gesamt` |
| L5 | Dienst stürzt mitten in der Mission ab | `dinge-zuzweit absturz` (Dienst hart beendet) | gut: Funde bis zum letzten Zwischenstand, einmal verbucht | | N8: `dinge-zuzweit` |
| L6 | Neustart mit Gruppe in der Zuflucht: Gruppe steht wieder | `gesamt`, `dinge-zuzweit absturz` | gut | | N8: `gesamt` |
| L7 | Bleibt nach vielen Umläufen etwas liegen (Speicher, Zeichenlast) | `umlauf-zuzweit`, fünf Umläufe | gut: Speicher pendelt sich bei 220 MB ein | | N8: Dienst unter Last (`last`), 16 Runden; der Browser nicht noch einmal |

## 2. Funde

| Nr. | Wo | Was | Ursache | Behebung | Test |
|---|---|---|---|---|---|
| N1 | Eigene Figur, schlechte Leitung (200 ± 50 ms) | Der Server versetzte den Helden im Kampf um 8 bis 19 m in sechs Sekunden, auch beim Laufen bis 3 m. | Der Server rechnete ohne Eingabe weiter, wenn sie sich verspätete, und verwarf sie, wenn mehrere zugleich kamen. | Ein Schritt je Eingabe: Die Figur wartet kurz und holt nach (`World.held`, `World.catchUp`, `HostLink`). | `net.leitung` |
| N2 | dieselbe | Vorstoß und Zielfähigkeiten endeten auf beiden Seiten an verschiedenen Orten. Das war der größte Teil des Versatzes. | Der Server zielte auf den heutigen Ort des Gegners, das Gerät auf den aus dem letzten Bild. | Der Server nimmt den Ort aus dem Bild, das der Spieler sah (`World.seenBy`). Die Trefferquote ist gleich geblieben (1,5 bis 1,9 Treffer je Schlag, vorher und nachher). | `net.leitung` |
| N3 | dieselbe | Schlagketten und gepufferte Tasten liefen nach einem Aussetzer verschieden weiter. | Sie hingen an der Weltzeit. | Eigene Uhr je Figur (`ownTime`). | `net.leitung` |
| N4 | dieselbe | Eile und Verlangsamung galten in der Vorhersage zu spät und zu lange. | Sie wurden erst mit dem verspäteten Bild übernommen. | Sie gelten ab dem Eintreffen bis zu der Zeit, zu der die Eingabe wirkt (`ClientSession.syncStates`). | `net.leitung` |
| N5 | Schattenstoß | Das Gerät zeigte den Sprung in den Rücken stets an die falsche Seite. | Die Abbilder der Gegner in der Vorhersage hatten keine Blickrichtung. | Blickrichtung ergänzt (`ClientSession.bodies`). | `net.leitung` |
| N6 | Dazukommen zu jemandem, der noch allein spielt | „Du kommst zu Deine Gruppe, sobald …“: Name fehlt, falsch gebeugt. | Gesucht wurde nur unter denen, die schon in der gemeinsamen Mission stehen. | Der Name des Gastgebers; ohne Namen „deiner Gruppe“. | `social`, `ui.social`, `dinge-zuzweit warten` |
| N7 | Bekannter Punkt „Neuladen nach einer Mission hängt“ | Kein Fehler des Spiels: Es lädt normal (0,6 bis 6 s). | Der Einladungslink nimmt die Zusätze aus der Adresse, auch `?debug`; danach fand die Prüfung `window.__app` nicht mehr. | Die Prüfung liest den Bildschirm. | `dinge-zuzweit neuladen` |
| N9 | Eigene Figur beim Laufen, selten (etwa jeder 14. Abschnitt von 8 s) | Sprung um 1,3 bis 2,2 m ohne Anlass. | Die Laufrichtung geht auf Tausendstel gerundet über die Leitung, das Gerät rechnete ungerundet. An einer Ecke führte der winzige Unterschied auf die andere Seite. | Das Gerät rechnet mit der Eingabe, wie sie ankommt (`asSent`). | `net.leitung` |
| N8 | Prüfwerkzeug `netzprobe` | Die nachgestellte Leitung vertauschte Nachrichten (Folge: „reading 'length'“ in jedem Bild, falsche Messwerte). | Zwei Zeitgeber überholten sich. TCP vertauscht nie. | Strenge Reihe. Ältere Messwerte der Probe sind dadurch etwas zu schlecht. | – |

## 3. Leitung in Zahlen

`netzprobe` mit zwei Fenstern, je sechs Sekunden, vorher (9cb81dd3) und nachher mit derselben berichtigten Probe. Summe der Versetzungen der eigenen Figur in Metern, Astra / Boreas:

| Leitung | Laufen vorher | Laufen nachher | Kampf vorher | Kampf nachher |
|---|---|---|---|---|
| 200 ± 50 ms | 0,5 / 0,2 und 0,2 / 0 | 0 / 0 und 0,2 / 0 | 9,2 / 6,9 und 12,0 / 6,8 | 0 / 0 und 0 / 0 |
| 150 ± 40 ms, 1 % Aussetzer | 1,9 / 1,3 | 2,7 / 2,9, nach N9 in 56 Abschnitten 0 | 11,7 / 6,8 | 0 / 0 |
| 250 ± 60 ms, 2 % Aussetzer | 2,0 / 0,3 | 0 / 0 | 9,0 / 14,7 | 0 / 0 |

Datenmenge und Speicher des Dienstes sind gleich geblieben (31 kB/s je Spieler im Kampf, 266 und 277 MiB). Treffer der Gegner, Stöße und Taumeln versetzen den Helden weiterhin: Das weiß erst der Server.

## 4. Was gelaufen ist

- Vollständige Testreihe (rund 10 560 Tests) nach dem Umbau der Leitung: bestanden bis auf den fehlenden Eintrag `clock` in `tests/carry.tables.ts`, der ergänzt ist. Nach den letzten Änderungen (N9, Wartezeit) die 62 Testdateien zu Netz, Gruppe, Kampf, Übergabe und Mission noch einmal: bestanden.
- Neu: `e2e/dinge-zuzweit.mjs` (14 Teile), `filme-gemeinsam --weg` und `--alle`, `tests/net.leitung.test.ts`. Alle 14 Teile liefen mit dem Endstand noch einmal durch.
- Angepasst, weil das Spiel sich seither gewollt geändert hat: `unterstadt.koop` (Osrics Gespräch, Stärke im zweiten Gebiet, Bosssieg nur im eigenen Kapitel), `kapitel-gemeinsam` (nach der Frostkrone folgt ein Kapitel ohne Gebiet).

## 5. Für andere Bereiche

- **P9 oder Lead:** `e2e/meer.mjs`, `e2e/morgen-zuzweit.mjs` und `e2e/jagd-zuzweit.mjs` (auch `--wueste`) scheitern früh. Am unveränderten Ausgangsstand scheitern sie an derselben Stelle, sind also veraltet. Dieselben Etappen sind über `kapitel-gemeinsam` zu zweit geprüft.
- **P7:** Liefert der Dienst eine neue Fassung aus, während jemand in der Zuflucht steht, steht seine Leitung auf „offline“, bis er ins Titelbild geht. Ob die Anzeige ihm das deutlich genug sagt, habe ich nicht beurteilt.

- **Prüfzeit:** `tests/handover.test.ts`, „Blutprüfung zwischen zwei Runden …“, braucht allein rund 30 s, schon am Ausgangsstand. Laufen Browser nebenher, reißt er die Grenze von 60 s. Er sucht passende Startwerte und baut dafür viele Karten.

## 6. Für den Lead

- **Abwägung bei Aussetzern:** Der Server lässt eine Figur jetzt bis 0,75 s auf ihre Eingaben warten, statt sie weiterlaufen zu lassen. Der Spieler selbst merkt nichts mehr, seine Mitspieler sehen ihn dafür kurz stehen und dann aufholen. Verfliegen kann damit nichts, schneller wird niemand.
- **Nicht prüfbar hier:** echte Telefone, echtes Mobilfunknetz, Safari und Firefox. Eine verdeckte Seite ist nachgestellt (der Browser meldet es und zeichnet nicht), nicht durch wirklichen Wechsel der App.
- **Blick von außen:** Ich habe behoben und selbst nachgeprüft. Die Bestätigung durch eine zweite Session nach Punkt 5 des Auftrags steht aus.

## 7. Nachprüfung (Session N8)

Zweig `claude/nach-mehrspieler`. Andere Startwerte, Karten und Zeitpunkte als oben, eigene Messungen vor dem Lesen des Berichts.

### Neue Funde

| Nr. | Wo | Was | Ursache | Behebung | Test |
|---|---|---|---|---|---|
| NN1 | Neue Leitungsrechnung (N1) | Wer seine Eingaben absichtlich zurückhielt, blieb mitten in Rolle oder Parade unverwundbar: 63 % statt 29 % der Zeit bei einer Eingabe alle 45 Schritte, mit einer einzigen Rolle bis 13 s. | Die Figur wartet, die Welt nicht; der Schutz zählt in eigenen Schritten. | Beim Warten schützt eine Rolle oder Parade höchstens 20 Schritte (ein Funkloch), das Guthaben wächst langsam nach (`HostLink.grace`, `World.bare`, `rolls` in `combat/guard`). Jetzt 6 %. Ehrliche schlechte Leitungen merken davon nichts, die Figur bleibt an ihrem Ort. | `net.leitung` |
| NN2 | dieselbe, Blick auf ältere Bilder | Ein Gerät durfte bei jeder Eingabe ein beliebiges Bild der letzten 1,5 s nennen und so dorthin zielen, wo ein Gegner einmal stand. | Die Angabe wurde ungeprüft übernommen. | Es zählt nie ein älteres Bild als das zuletzt genannte. | `net.leitung` |
| NN3 | Eigene Figur, Wächter | Sprünge auch ohne Aussetzer, oben als „0“ gemeldet: 12 m in 30 s bei 120 ± 30 ms, 13 m bei 80 ± 10 ms mit wenigen Aussetzern. Er muss dafür erschöpft sein; die übrigen Klassen betraf es nicht. | Seine Hiebe geben Ausdauer. Das weiß der Server eine Leitungslänge früher als das Gerät: Es verweigerte die Rolle, der Server rollte trotzdem. | Das Gerät vermerkt an der Eingabe, dass ihm die Ausdauer für Rolle oder Sprint fehlte (`TIRED`, `WINDED`), der Server hält sich daran. | `net.leitung` |
| NN4 | Neue Fassung, während jemand in der Zuflucht steht | „Keine Verbindung. Es geht von selbst weiter.“ und „Einen Moment bitte.“, obwohl es erst nach dem Hauptmenü weitergeht. Der Hinweis auf das Update kam bis zu fünf Minuten später oder gar nicht. | Die Leitung unterschied Störung und veraltete Fassung nicht. | Am Rand, im Fenster der Freunde und bei jedem Wunsch steht jetzt, dass es eine neue Fassung gibt und dass sie im Hauptmenü lädt; der Hinweis erscheint sofort (`Line.stale`, `SocialApi.outdated`). | `line`, `social`, `dinge-zuzweit fassung` |
| NN5 | Eigene Figur, Ende einer Abklingzeit | Gerät und Server setzten verschiedene Fähigkeiten ein, danach 5 bis 7 m Versatz in 30 s. | Abklingzeiten gingen auf Zehntelsekunden gerundet über die Leitung und wurden nach geschätzter Uhr übernommen. | Verglichen wird wie bei Ort und Energie nach derselben Eingabe, auf Hundertstel (`ClientSession.coolDown`). Jetzt 0,1 m. | `net.leitung` |
| NN6 | Eigene Figur neben Wänden, nach Stößen und Funklöchern über 0,75 s | Zittern gut eine Sekunde lang: 44 Rucke mit zusammen 11,3 m nach einer Sekunde Funkloch, in der die Figur 5 m läuft. | Eine Korrektur verschob den schon vorhergesagten Weg starr, auch in Wände hinein. Jeder Schritt danach war wieder falsch. | Der Weg wird vom berichtigten Ort aus noch einmal gegangen, an denselben Wänden (`ClientSession.replay`). Jetzt eine weiche Korrektur von 1,3 m. | `net.leitung` |
| NN7 | Eigene Figur, wenn der Dienst kurz nicht nachkommt | Sprung zurück für alle zugleich: 0,7 m nach 0,2 s, 2,9 m nach 0,7 s. Aufgefallen mit vier Fenstern auf überlasteter Maschine. | Über 100 ms Rückstand lässt der Takt verfallen. Die Eingaben dieser Zeit galten als überzählig und verfielen mit. | Der Takt meldet verfallene Schritte, jede Figur darf die ihren nachholen (`Clock.late`, `HostLink.credit`). Jetzt 0. Auslösen kann es nur der Dienst selbst. | `net.leitung` |
| NN8 | Eigene Figur an Ecken | Aus wenigen Millimetern Abweichung wurde irgendwann ein Sprung, im Versuch 0,07 m. | Der Ort ging auf Zentimeter gerundet hinaus, und Abweichungen unter 3 cm blieben stehen. | Jeder bekommt seinen eigenen Ort ungerundet, das Gerät gleicht auch Millimeter aus (`stampAck`, `EXACT`). Kostet 160 Byte je Sekunde. | `net.leitung` |

### Gemessen

**Vorteil durch verspätete Eingaben** (Wächter, 15 bis 60 s, ein Hieb je Schritt):

| Eingaben | Schutz durch Rollen vorher | jetzt | Schutz durch Paraden vorher | jetzt | Schaden in 60 s |
|---|---|---|---|---|---|
| lückenlos | 29 % | 29 % | 17 % | 17 % | 5025 |
| alle 10 bis 12 Schritte | 34 % | 7 % | 40 % | 10 % | 4993 |
| alle 45 Schritte | 64 % | 6 % | 60 % | 6 % | 4983 |
| alle 90 Schritte | | | | | 3295 |

Schneller handelt damit niemand, bei keiner Klasse.

**Reichweite mit altem Bild.** Hier stand zuerst, niemand treffe damit weiter. Das war nicht gemessen und stimmt nicht ganz. Nachgemessen am Server (alle 40 Fähigkeiten, Gegner 3 m entfernt gesehen und dann um 0, 4, 8 und 20 m versetzt, einmal mit neuem, einmal mit altem Bild):

- `chain_lightning` und `soul_bind` treffen das gewählte Ziel sofort und prüfen die Reichweite nur am gesehenen Ort. Mit altem Bild trafen sie auch den um 20 m versetzten Gegner, mit neuem nur bis 8 m Versatz. `markprey` wählt sein Ziel genauso, macht aber keinen Schaden und fällt deshalb in dieser Messung nicht auf.
- `shadowstrike`, `execution` und `dance_of_darkness` treffen mit altem Bild seltener. Alle übrigen, die in der Messung Schaden machten, treffen gleich weit.
- Ohne Aussage: `starfall`, `eclipse_nova` und `night_of_knives` trafen in diesem Aufbau auch den nicht versetzten Gegner nicht. Fähigkeiten ohne Schaden misst er nicht.

Der Gewinn ist höchstens der Weg, den der Gegner seit dem genannten Bild gelaufen ist, und das Bild darf höchstens 1,5 s alt sein (`SIGHT`). Nicht geändert, siehe „Für den Lead“.

**Eigene Figur, echte Fenster** (`netzprobe` zu viert, Endstand, Laufen und Kampf je 6 s; 50 ± 10, 120 ± 30, 120 ± 30 mit 1 % und 250 ± 60 ms mit 1 % Aussetzern): In 28 von 32 Messungen keine einzige Korrektur. Die übrigen vier (0,8 bis 3,5 m) fallen alle mit einer Rettung zusammen: Wer in einer Nische feststeckt, wird vom Spiel befreit, allein genauso (`sim/world/rescue`). Der Prüfroboter läuft blind im Kreis und gerät oft hinein. Die Probe nennt solche Fälle jetzt (`rettungen`).

**Prüfstand** (24 Lagen auf zwei Karten, 30 s Kampf und Flucht): alle Klassen 0 bis 0,3 m, dazu eine Rettung.

**Was Mitspieler bei schlechter Leitung sehen:** Die Figur steht bis 0,45 s und holt dann mit höchstens dreifachem Tempo auf. Kein Versetzen, keine doppelten Schläge.

**Dienst unter Last** (`e2e/last.mjs`, der ausgelieferte Bau): 16 stehen in der Zuflucht 0,2 bis 3 % eines Kerns, 16 laufen und schreiben 2 bis 4 % und 2,7 kB/s je Spieler. Dazu zwei Missionen zu viert: 6 bis 14 % eines Kerns, 15 kB/s je Spieler, längste Lücke zwischen zwei Bildern 64 ms. 16 Missionsrunden mit Abriss und Gehen: 273 MB am Anfang, 325 MB am Ende, zweite Hälfte +1,3 MB. Leer 0 %.

**Verlust und Verdopplung** (`e2e/verlust.mjs`): 70 Runden zu dritt mit Funden, Anlegen, 163 Abrissen, doppelten Verbindungen, Gehen, 15 geordneten Neustarts und 10 harten Abstürzen des Dienstes zu zufälligen Zeitpunkten. In den letzten 28 Runden wurde auch die Herkunft jedes Stücks gezählt, denn ein doppelt verbuchtes bekäme eine neue Kennung. Kein Stück doppelt, keines bei einem anderen, keines verloren außer Funden der letzten 5 s vor einem harten Absturz (Abstand der Zwischenstände, so vorgesehen).

### Prüfläufe

- `e2e/meer.mjs`, `e2e/jagd-zuzweit.mjs` (auch `--wueste`) und `e2e/morgen-zuzweit.mjs` laufen wieder bis zum Ende durch. Sie scheiterten an gewollten Änderungen: Aufträge der Kapitel statt freier Fahrt, Türen vor dem Jagdbrett, Ankunft der Boote vor dem Hafen, Bosssieg als Gast zählt nicht als eigener. Ein Fehler des Spiels war nicht darunter. Neu: `morgen-zuzweit --gast` für die beiden letzten Teile allein.
- Neu: `e2e/last.mjs`, `e2e/verlust.mjs`, gemeinsame Spieler ohne Bild in `e2e/leitungen.mjs`.

### Für den Lead

- **Funkloch über 0,75 s:** Ab dann läuft die Figur auf dem Server aus, danach gibt es eine Korrektur: 1,3 m nach einer Sekunde, 3 bis 4 m nach anderthalb. Kürzere Löcher merkt der Spieler nicht.
- **Getrennt heißt geschützt:** Wer die Leitung kappt, ist bis zu 180 s unverwundbar. So ist es vorgesehen, ließe sich aber absichtlich nutzen. Unter Freunden halte ich das für richtig und habe nichts geändert.
- **Kettenblitz und Seelenbindung treffen, was man sah:** Ist der Gegner seitdem weggelaufen, reichen sie um diesen Weg weiter. Wer die Bildangabe fälscht, kann das bis 1,5 s ausreizen. Für ehrliche Spieler mit langsamer Leitung ist es der Sinn der Regel, eine engere Grenze ließe ihre Treffer bei Aussetzern ins Leere gehen. Deshalb nicht geändert.
- **Tests anderer Bereiche:** Auf dem zusammengeführten Stand scheitern 7 von 11 482, dieselben 7 auch auf `claude/kind-ptolemy-tos089` (4391e7ff) ohne meine Änderungen: `figures.durchblick.e` (fleet_captain, mist_witch), `figures.seabosses` (fc_fogstep), `meta.chapter.under` (Runas Schlüssel), `meta.chapters` und `meta.chapters23` (Text zu `valtheris_rifts` 157 statt 150 Zeichen), `missions.citadel` (cit_crystals). Nicht angefasst.
- **Nicht prüfbar hier:** echte Telefone, Mobilfunk, Safari und Firefox.

