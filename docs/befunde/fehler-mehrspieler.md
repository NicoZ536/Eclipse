# Fehlersuche P8: Mehrspieler

Zweig `claude/fehler-mehrspieler`, abgezweigt von 9cb81dd3 (Fassung 79). Geprüft mit echten Chromium-Fenstern (Softwarezeichnung) am echten Dienst auf demselben Rechner, nie an einem fremden Server. „Gut“ steht nur, wo es mit mindestens zwei echten Fenstern gesehen wurde; reine Rechenprüfungen heißen „Test“. Kein echtes Telefon war beteiligt.

Stand der Spalte „Befund“: offen · gut · Fehler (siehe F-Nummer unten) · nicht prüfbar (mit Grund).

## 1. Prüfliste

| # | Gegenstand | Geprüft womit | Befund | Behoben in | Nachgeprüft |
|---|---|---|---|---|---|
| **Konto** | | | | | |
| K1 | Konto anlegen, Wiederherstellungscode, Leitung steht danach | `coop`, `gesamt`, zwei bis vier Fenster | gut | | |
| K2 | Zweites Gerät: anmelden, gleicher Stand | `gesamt`, `altar-zuzweit`, drei Fenster | gut | | |
| K3 | Dasselbe Konto in zwei Fenstern: Das zweite übernimmt, das erste sagt es | `dinge-zuzweit fenster`, drei Fenster | gut: Das zweite steht sofort in der Mission, das erste sagt „Du spielst jetzt in einem anderen Fenster weiter“ und holt sie sich bei der nächsten Taste zurück | | |
| K4 | Abmelden: Gemeinsames ist fort, Spiel geht allein weiter | `coop` | gut | | |
| K5 | Alte Spielstände: gemeinsam spielen mit einem Stand aus früheren Fassungen | `dinge-zuzweit alt`, drei Fenster: Stände aus Fassung 44, zwei mitten in einem Auftrag, einer noch ohne Kapitel | gut: je genau eine Reise mehr, kein Stück fehlt | | |
| K6 | Verschiedene Baustände: veraltetes Fenster lädt neu | `dinge-zuzweit fassung` | gut: Im Titelbild lädt es sich von selbst neu, in der Zuflucht stört es nicht | | |
| **Freunde** | | | | | |
| F1 | Anfrage in der Zuflucht (Kennung) und per Kontoname, annehmen | `coop`, `miteinander`, `dinge-zuzweit freunde` | gut | | |
| F2 | Ablehnen, zurückziehen, entfernen | `dinge-zuzweit freunde`, drei Fenster | gut; zweite Anfrage an dieselbe Person erst nach zehn Minuten, mit Meldung | | |
| F3 | Blockieren, Freigeben, der andere merkt nichts | `dinge-zuzweit freunde` | gut | | |
| F4 | Freund kommt, geht, wechselt den Ort: Anzeige stimmt | `dinge-zuzweit freunde` | gut: Zuflucht, Mission, Menü, fort, wieder da | | |
| F5 | Stumm, Melden | `dinge-zuzweit freunde` | gut | | |
| **Einladen** | | | | | |
| E1 | Aus Freundesliste und im Vorbeigehen, annehmen, ablehnen | `coop`, `aufbruch` | gut | | |
| E2 | Einladungslink, neues Konto über den Link | `coop`, vier Fenster | gut | | |
| E3 | Link oder Einladung mitten in einer eigenen Mission | `coop`, `dinge-zuzweit einladung` | gut: Die Gruppe steht, die eigene Mission läuft weiter | | |
| E4 | Link mitten in einer **gemeinsamen** Mission einer anderen Gruppe | `dinge-zuzweit einladung`, vier Fenster | gut: Abrechnung der alten Mission zuerst, dahinter wartet die neue geschützt; beide Spielstände stimmen | | |
| E5 | Fünfter, abgelaufener, eigener Link: verständliche Meldung | `coop`, `dinge-zuzweit abriss` | gut | | |
| E6 | Gruppe verlassen, entfernen, Leitung geht über | `dinge-zuzweit gruppe`, vier Fenster | gut | | |
| **Aufbruch und Warten** | | | | | |
| W1 | Wartetafel: alle Stände, Zusage, Absage, Rücknahme, Abbrechen, sofort los | `aufbruch`, vier Fenster | gut | | |
| W2 | Frage im Gespräch, im Fenster, im Film, in eigener Mission | `aufbruch` | gut | | |
| W3 | Abriss während der Frage | `dinge-zuzweit abriss`, Test `social.party` | gut, auch wenn der Aufbrechende selbst abreißt | | |
| W4 | Verschlossener Kampf wartet, Anzeige bei beiden | `warten-zuzweit` | gut | | |
| W5 | Segenswahl: Solange einer wählt, beginnt nichts; beide wählen gleichzeitig | `warten-zuzweit`, `dinge-zuzweit haendler` | gut | | |
| W6 | Heimkehr am Portal wartet, zählt herunter | `dinge-zuzweit heimkehr`, Bilder | gut | | |
| **In der Mission** | | | | | |
| M1 | Dazukommen in eine allein begonnene Mission ohne Ladebild | `coop`, `miteinander` | gut | | |
| M2 | Dazukommen, während gekämpft wird: Warten, Anzeige, Zurücknehmen | `dinge-zuzweit warten`, Bilder | Fehler N6 | `src/app/social.ts`, `src/ui/social/logic.ts` | ja, zwei Fenster und Bild |
| M3 | Gleiche Klasse zwei-, drei- und viermal: Farbsätze in Bild, Gruppe, Zuflucht | `miteinander` (zweimal), `dinge-zuzweit gruppe` (viermal Hüter) | gut | | |
| M4 | Bewegung, Treffer, Gegnerleben bei allen gleich | `coop` | gut | | |
| M5 | Händler: Jeder kauft für sich, Gold und Ware stimmen, Fenster bei beiden offen | `dinge-zuzweit haendler`, Bilder | gut | | |
| M6 | Truhen: Wer öffnet, wer bekommt, Bild bei beiden | `dinge-zuzweit beute`, Bilder | gut: auch wenn beide zugleich öffnen | | |
| M7 | Beute am Boden: eigene Funde, fremde unsichtbar, Anlegen eines Funds | `dinge-zuzweit beute` | gut: Das angelegte Stück gibt es nach der Abrechnung genau einmal | | |
| M8 | Fallen, Aufrichten, Verbluten, alle gefallen | `coop`, `dinge-zuzweit heimkehr`, Bilder | gut | | |
| M9 | Gehen, Wiederkommen, Neuladen in dieselbe Figur | `coop` | gut | | |
| M10 | Abgerissene Leitung: kurz, lang, beide zugleich | `coop` (einer), `dinge-zuzweit absturz` (beide zugleich) | gut | | |
| M11 | Sieg, Niederlage, Abrechnung je einmal, auch für Getrennte | `coop`, `gesamt`, `dinge-zuzweit heimkehr` | gut | | |
| M12 | Neuladen direkt nach einer Mission | `dinge-zuzweit neuladen` | gut, siehe N7 | | |
| M13 | Kapitel mit verschiedenen Ständen, Gäste, vier Spieler | `kapitel-gemeinsam` | offen | | |
| M14 | Gleich noch eine Mission vom Ergebnis aus | `dinge-zuzweit heimkehr` | gut: Der andere sagt noch vom Ergebnis aus zu | | |
| M15 | Sonderwege zu zweit: Frostkrone, Türen, Wüste, Kette, Nebelmeer, Unterstadt, Land im Morgen | `*-zuzweit`, `*koop`, `meer` | offen | | |
| **Chat** | | | | | |
| C1 | Umgebung, Gruppe, Freund; Schnellnachricht; Sprechblase | `coop`, `miteinander` | gut | | |
| C2 | In der Mission zu mehreren, während gekämpft wird | `dinge-zuzweit chat` | gut | | |
| C3 | Nachricht an einen Freund, der gerade nicht da ist | `dinge-zuzweit chat` | gut: steht bei der Rückkehr ungelesen da | | |
| C4 | Schutz: Wortfilter, Tempo, Wiederholung, HTML bleibt Text | `dinge-zuzweit chat` | gut | | |
| **Zuflucht** | | | | | |
| Z1 | Sehen, laufen, ansprechen, jeder in der eigenen Zuflucht | `coop`, `miteinander` | gut | | |
| Z2 | Altar: Klassenwechsel, beim anderen sofort zu sehen, gesperrt beim Aufbruch | `altar-zuzweit` | gut | | |
| Z3 | 16 in einer Instanz, der 17. in der zweiten, leere verschwindet | `miteinander`: vier Fenster, dazu Leitungen ohne Bild | gut | | |
| Z4 | Gruppe zieht in dieselbe Instanz | | offen | | |
| Z5 | Einstellung „Andere Spieler zeigen“ | `dinge-zuzweit gruppe` | gut | | |
| **Filme** | | | | | |
| V1 | Gleicher Beginn, Warten auf den Langsamen | `filme-gemeinsam`, drei Fenster | gut: 0,60 / 0,60 / 0,60 s | | |
| V2 | Überspringen nur, wenn alle zustimmen; Rücknahme | `filme-gemeinsam` | gut: Ende 3 ms auseinander | | |
| V3 | Verlassen, Trennung während des Films | `filme-gemeinsam` | gut | | |
| V4 | Verdeckte Seite: zählt nicht mit, zählt danach wieder | `filme-gemeinsam --weg`; das Verdecken ist nachgestellt (Meldung des Browsers, keine Bilder) | gut | | |
| V5 | Hochkant gehaltenes Telefon: steht still, zählt nicht, zählt danach wieder | `filme-gemeinsam --weg`, Fenster wirklich hochkant | gut | | |
| V6 | Kapitelende zu dritt mit verschiedenen Ständen | `kapitelende`, drei Fenster | gut | | |
| V7 | Alle 20 Filme zu zweit: Beginn, Lauf, Ende, danach Spielwelt | `filme-gemeinsam --alle`, zwei Fenster, alle 21 Filme bis zum Ende, Bilder | gut: Beginn höchstens 0,3 s auseinander, danach steht überall die Spielwelt | | |
| **Leitung und Dienst** | | | | | |
| L1 | Versatz der eigenen Figur bei 200 ± 50 ms | `netzprobe`, Test | Fehler F1 | | |
| L2 | Aussetzer, 250 ± 60 ms mit 2 % | `netzprobe`, Test | Fehler F1 | | |
| L3 | Mitspieler laufen glatt | `netzprobe` | offen | | |
| L4 | Dienst startet mitten in der Mission neu (geordnet) | `gesamt` | gut | | |
| L5 | Dienst stürzt mitten in der Mission ab | `dinge-zuzweit absturz` (Dienst hart beendet) | gut: Funde bis zum letzten Zwischenstand, einmal verbucht | | |
| L6 | Neustart mit Gruppe in der Zuflucht: Gruppe steht wieder | `gesamt`, `dinge-zuzweit absturz` | gut | | |
| L7 | Bleibt nach vielen Umläufen etwas liegen (Speicher, Zeichenlast) | `umlauf-zuzweit`, fünf Umläufe | gut: Speicher pendelt sich bei 220 MB ein | | |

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
| N8 | Prüfwerkzeug `netzprobe` | Die nachgestellte Leitung vertauschte Nachrichten (Folge: „reading 'length'“ in jedem Bild, falsche Messwerte). | Zwei Zeitgeber überholten sich. TCP vertauscht nie. | Strenge Reihe. Ältere Messwerte der Probe sind dadurch etwas zu schlecht. | – |

## 3. Für andere Bereiche

## 4. Für den Lead
