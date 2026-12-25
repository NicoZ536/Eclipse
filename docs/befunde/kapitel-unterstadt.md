# Kapitel Unterstadt (Etappe 7)

Gebaut auf `claude/eclipse-i-leistung`, nach der gemeinsamen Form in `kapitel-frostkrone.md`, Teil 1. Ohne Etappe 7 ist davon nichts zu sehen.

## Stand: ruht
Das Kapitel ist spielbar und geprüft, wartet aber auf den Umbau der Missionen im Grundspiel (`docs/MISSIONEN.md` auf `claude/kind-ptolemy-tos089`). Danach gelten dieselben Regeln auch hier.

**Rückmeldungen der Leitung, erledigt:** Der Kartenhelfer bleibt unter der alten Grenze von 400 kB. Die Merker der Unterstadt stehen mit Grund in `tests/carry.tables.ts`, der Umzug mitten im Lauf ist getestet. Kerzenwand und Handglocke sind Requisiten, keine Flächen oder Geschosse, und stehen darum in der Liste der Requisiten in `tests/render.fx.test.ts`. Es gilt Kurve 2, gebremst wird nur über `LATE_XP` und `QUEST_GRIT`.

**Vor der Freigabe noch zu tun:**
1. Jeder Auftrag bekommt einen eigenen Abschnitt `q_<auftrag>` statt der sechs geteilten Ausschnitte (Regel 1).
2. Die Wege führen nach vorn. Heute enden Siegel, Befreiung, Geleit, Bergung und Der Glocke nach auf allen sechs Schauplätzen im Nachbarraum des Starts (Regeln 2 bis 4).
3. An jedem Ziel ein anderer Ablauf (`beats`). `sleepers` und `lure` passen besonders gut zur Stille (Regel 5).
4. Der Faktor 0,06 für die Erfahrung stammt aus der Rechnung in `tests/meta.after.ts`. Nach dem Umbau mit `e2e/etappenkurve.mjs` und dem Laufbot neu messen; die Läufe dort liefen noch mit 0,13.
5. Die Probe für Etappe 1 auf dem Frostkrone-Kapitel ist nicht wiederholt.

![Portal, Der Glocke nach, Film](kapitel-unterstadt.jpg)

## Die Geschichte in fünf Sätzen
1. Maera hört nachts ein Klopfen von tief unten, und Runas Schlüssel passt zur Kellertür: Ihr klopft an die alten Rohre, und jemand klopft zurück.
2. Niemand kommt heraus, weil Wenzel, der Ausrufer, noch immer alle in den Keller schickt. Also bringt ihr ihn zum Schweigen.
3. Auf Gretas Essensglocke haben früher alle sechzig gehört. Der Dauerläuter hat sie und gibt sie nicht her.
4. Wer so tief schläft, dass ihn keine Glocke weckt, wacht von frischem Brot auf.
5. Mit der Glocke führt ihr die blinden Leute bis vor die große Tür, und die hält Osric zu, weil er sich vor ihrer Rache fürchtet. Dabei wollen sie nur nach Hause.

## Abschnitte
| Nr. | Abschnitt, Level | Schritt | Art | Belohnung, nur in der Unterstadt |
|---:|---|---|---|---|
| 1 | Die Weberstraße, 31 | Dreimal kurz (Maera) | Spurensuche | **Maeras dicke Socken:** Schritte ein Viertel leiser |
| 2 | Wenzels Treppe, 31 | Der lauteste Mann der Stadt (Talla) | Siegel, am dritten Ort Wenzel | **Tallas Trick:** Gegner verlieren dich doppelt so schnell, wenn du still bist |
| 3 | Der lange Tisch, 32 | Wer hat die Essensglocke? (Ysolde) | Jagd | **Gretas Klöppel:** große Glocken klingen 3 s länger |
| 4 | Gretas Backkeller, 32 | Frisches Brot (Maera) | Feuer halten, mit einem Ofen | **Gretas Brot:** Stehst du still, heilst du 1 % je Sekunde |
| 5 | Der Weg zur großen Tür, 32 | Alle an die Hand (Reesa) | **Der Glocke nach** (neu) | **Der Mantel der Weberinnen:** Ausweichen hört man halb so weit |
| – | Die große Kellertür, 32 | Osric, der Ratsherr (Ysolde) | Boss | Film, danach die Gänge wie bisher |

Vor jedem Schritt stehen zwei freie Aufträge. Das sind 16 Läufe und 16 Auftragstexte.

## Freie Aufträge
| Auftrag | Wer | Art |
|---|---|---|
| Dreimal dieselbe Karte | Corvin | Befreiung |
| Akten, Akten, Akten | Ysolde | Bergung |
| Drei Türen quietschen | Brannoc | Spurensuche |
| Der Balkendieb | Brannoc | Jagd |
| Dunkler als dunkel | Maera | Dunkle Stunde |
| Besuch für Familie Lindner | Reesa | Der Glocke nach |
| Fledermäuse in den Glocken | Talla | Siegel |
| Wunsch: Urgroßvaters Schlösser | Brannoc | Geleit |
| Rückweg Wälder: Moos unter den Sohlen | Talla | Bergung |
| Rückweg Valtheris: Frische Luft | Ysolde | Spurensuche |

## Die neue Auftragsart: Der Glocke nach (`bell`)
**In einem Satz:** Führt blinde Leute mit einer Handglocke, denn sie folgen nur dem Klang, und die Gegner hören ihn auch.
- **Läuten:** Wer die Glocke trägt, läutet beim Laufen. Wer schleicht, die Deckung hebt oder steht, ist still, und die Leute warten.
- **Die Gegner:** Der Klang reicht 12 m und lockt unterwegs Rudel an. Eine große Glocke an der Wand lenkt sie ab.
- **Die Schlange:** An drei Orten warten je zwei Leute. Erst wird gekämpft, dann nimmt man sie an die Hand. Am Ende gehen sieben Leute bis zum Portal.
- **Zu mehreren:** Steht der Träger, kann ein anderer die Glocke übernehmen. Fällt er oder geht er, liegt sie am Boden.
- **Keine Sackgasse:** Wer stürzt, lässt sich beliebig oft aufrichten. Verloren ist der Auftrag nur, wenn alle Helden fallen.
- **Umzug:** Die Schlange, geschlagene Kämpfe, ihr Leben und die Glocke gehen mit, wenn jemand dazukommt.

## Kapitelende
Der neue Film `u_close` (24 s) kommt nach dem ersten Sieg über Osric, ohne Stimme, mit Untertiteln: Die Tür geht auf, die Leute steigen in den Morgen, und Greta wartet, bis Osric sich hinaustraut. Danach gelten die vorhandenen Gespräche; bei Reesa ist ein Satz angepasst, weil sie jetzt vorher von den Leuten weiß.

## Was sonst neu ist
- Dritter Grundriss „Alte Stollen“, nur für Aufträge, dazu sechs Ausschnitte und drei Wege zu Osric. So kommt nie zweimal hintereinander dieselbe Karte.
- Kleidung für die Leute aus dem Keller, auch für ein Kind: Decken, Flicken, Leinenbinde über den Augen.
- **Fehler behoben, der auch freie Expeditionen betraf:** Blinde Gegner konnten die Helden mitten im Kampf verlieren und irgendwo stehen bleiben. Der Kampf endete nicht, und nichts im Raum ließ sich benutzen. Wer sechs Sekunden nichts hört, tastet sich jetzt zum nächsten Helden vor. An ruhigen Wachen schleicht man weiter vorbei.
- Schützlinge im Geleit sind in der Unterstadt jetzt zu hören wie Helden. Vorher haben die Gegner sie nie bemerkt.

## Geprüft
| Was | Ergebnis |
|---|---|
| Alle 16 Aufträge auf allen Schauplätzen mit dem Laufbot, allein | 42 von 43 Läufen geschafft, im Mittel 5,6 Minuten. Im verlorenen ist der Held gefallen |
| Dieselben zu viert | 43 von 43 geschafft, im Mittel 3,9 Minuten |
| Karten | alles erreichbar, richtige Räume, Wenzel nur dort, wo er hingehört |
| Dauer | 16 Läufe brauchen rund 3 bis 4 Stunden (Botminuten mal 1,5 und 4 Minuten Zuflucht je Lauf). Ein Wächter mit erspielter Ausrüstung kommt auf gut 4, weil er am langsamsten kämpft |
| Erfahrung | Aufträge dieses Kapitels bringen 6 % der üblichen Erfahrung. Damit steigt der Held im ganzen Kapitel um rund 0,4 Level, so wie in den Etappen 4 bis 6. Mit dem Wert der Frostkrone (13 %) wären es 0,75, und Etappe 8 brächte keinen Fortschritt mehr (`tests/stages.curve.test.ts`) |
| Über den echten Dienst, `cellar_walk` und Osric | Später dazukommen samt Neuladen, früher gehen, zu viert mit abgerissener Leitung: alle sechs Läufe geschafft |
| Umzug mitten im Lauf | Schlange, Glocke und geschlagene Kämpfe bleiben |
| Bilder hoch und quer | Zielorte, die Schlange unterwegs und der Film. Dabei fiel auf, dass die wartenden Leute in der Kerzenwand steckten; behoben |

Werkzeuge: `VITE_ETAPPEN=alle node e2e/auftragsarten.mjs <ordner> --nur cellar_family`, `e2e/kapitel-gemeinsam.mjs --nur cellar_walk,cellar_osric`, `e2e/film.mjs <bild> --film u_close`. Tests: `tests/stages.underchapter.test.ts`, `tests/world.quests.bell.test.ts`.

## Klänge
Alle Geräusche sind vorhanden, eigene Aufnahmen wären schöner. Es fehlen:
| Klang | Bis dahin |
|---|---|
| Handglocke beim Laufen, hell und kurz, vier Fassungen | `fg_ring`, höher und leiser |
| Klopfen am Rohr, dreimal kurz, und die Antwort von unten | der Klang für gefundene Spuren |
| Ofen anheizen, Brot nachschieben | die Klänge vom Feuerhalten |
| Große Kellertür im Film | Fallgitter, tiefer |

## Aus dem Anfängerbericht von S (`anfaenger-etappe78.md`)
| Hinweis | Umgesetzt |
|---|---|
| Letzte Worte von Wenzel, Osrics Ketten, Glocken und Ausruf erklärt, Hinweis beim ersten Geräusch, Reihenfolge der Gespräche | Korrekturen von S übernommen, sie gelten auch im Kapitel: Wenzel im zweiten Schritt, Osric am Ende |
| „Überlebt – Welle 1 von 3“ statt des Ortes | In Aufträgen steht, wen man gerade besiegt: „Wächter des ersten Aushangs“, „Wächter der ersten Glocke“ |
| Viel Text auf einmal nach Osric | Vorher verteilen sich zehn Gespräche auf fünf Abschnitte, höchstens zwei je Abschnitt. Nach Osric bleibt es bei den vorhandenen |
| Die Wege wiederholen sich | Neun Auftragsarten vor dem Boss, eine davon neu, und ein dritter Grundriss |

## Offen
- An echten Spielern ist die Dauer nicht gemessen, nur mit dem Laufbot.
