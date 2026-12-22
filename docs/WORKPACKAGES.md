# Arbeitspakete und Zuständigkeiten

Integrationszweig: `claude/kind-ptolemy-tos089` (Lead-Session `session_01Dd6NovdAqJm7wqABPb8Wvf`).

## Regeln für alle
1. **Nur eigene Dateien ändern** (Tabelle). Braucht ihr etwas aus einem fremden Paket: am Integrationszweig prüfen, sonst dem Lead melden und bis dahin gegen den Vertrag bauen.
2. `src/contracts/**` ist additiv: neue optionale Felder, neue Union-Glieder oder IDs sind erlaubt, wenn nötig (eigener Commit mit Präfix `contract:`). Nichts umbenennen oder entfernen. Fehlt anderen Paketen dafür die Umsetzung, im Bericht nennen.
3. Auf dem eigenen Zweig arbeiten, kleine Commits, **mindestens nach jedem Meilenstein pushen**. Vor jedem Meilenstein `git fetch origin claude/kind-ptolemy-tos089 && git merge origin/claude/kind-ptolemy-tos089`. Kein Force-Push, kein Pull Request, nicht auf fremde Zweige pushen.
4. Vor jedem Push: `npm run typecheck && npm test && npx vite build` grün. Eigene Tests unter `tests/<paket>.*.test.ts`.
5. Sichtbares wird angesehen: `node e2e/shot.mjs` macht Screenshots im echten Browser (Optionen im Dateikopf). Bilder mit Read öffnen, ehrlich bewerten, nachbessern. SwiftShader ist langsam: Bildraten dort sagen nichts über echte Geräte; Drawcalls und Dreiecke schon.
6. Keine Platzhalter, keine toten Knöpfe, keine TODOs in Fertigem. Was nicht geht, im Bericht klar benennen.
7. Code lesbar halten, Dateien möglichst unter 500 Zeilen, keine neuen Laufzeitabhängigkeiten ohne Rückfrage beim Lead. Texte im Spiel: Deutsch, knapp, stimmungsvoll. Eigene Namen und Ideen, nichts aus fremden Spielen.
8. Der Auftraggeber wünscht Ultracode-Arbeitsweise: gründlich arbeiten, innerhalb des Pakets parallele Agenten/Workflows für unabhängige Teile und für unabhängige Gegenprüfung einsetzen, wo das die Qualität hebt. Jede Datei hat dabei genau einen Bearbeiter; ihr prüft Ergebnisse selbst. Keine Modellbezeichnung in Commits oder Dateien.
9. Meldung an den Lead per `send_message` genau dann: (a) erster nutzbarer Meilenstein gepusht, (b) Paket fertig, (c) blockiert. Kurz: Zweig, was funktioniert, wie geprüft, was offen ist.
10. Leistungsziel iPhone: ≤ 150 Drawcalls, ≤ 250 000 Dreiecke im Bild (Mittel), Simulation mit 40 Akteuren < 3 ms je Tick auf dem Entwicklungsrechner, keine Allokationsflut pro Bild.

| Paket | Zweig | Eigene Dateien |
|---|---|---|
| A Kampf & Klassen | `claude/eclipse-a-combat` | `src/sim/combat/**`, `src/data/{abilities,classes,statuses,talents,effects,boons,synergies}*` (auch als Ordner) |
| B Gegner, KI & Bosse | `claude/eclipse-b-ai` | `src/sim/ai/**`, `src/data/{enemies,bosses,companions,elites}*` |
| C Welt & Geschichte | `claude/eclipse-c-world` | `src/sim/world/**`, `src/data/{regions,events,lore,npcs}*` |
| D Fortschritt & Beute | `claude/eclipse-d-meta` | `src/meta/**`, `src/sim/loot.ts`, `src/data/{items,affixes,legendaries,sanctuary,goals,specials}*` |
| E Figuren & Animation | `claude/eclipse-e-figures` | `src/render/figures/**` |
| F Umgebung, Effekte & Performance | `claude/eclipse-f-environment` | `src/render/**` außer `figures/` |
| G UI & Eingabe | `claude/eclipse-g-ui` | `src/ui/**`, `src/input/**`, `index.html`, `public/**` |
| Lead | Integrationszweig | alles übrige: `src/{core,contracts,app,net,audio}`, `src/sim/{World,movement,spatial,registry,content}.ts`, `server`, `e2e`, `docs`, CI |

`src/sim/content.ts` darf jedes Paket um eigene Importzeilen ergänzen.

## A – Kampf & Klassen
Das Herzstück: direkt, reaktionsschnell, befriedigend.
- Vier deutlich verschiedene Klassen. Je Klasse 3 Waffentypen mit eigener leichter Kette (3–4 Schläge) und eigenem schweren Angriff (Reichweite, Tempo, Wucht, bei Fernwaffen Geschosse), 8 aktive Fähigkeiten (die 4 vorhandenen IDs plus 4 weitere, gestaffelte Freischaltlevel bis 20), 2 Ultimates. Fähigkeiten tun genau, was ihr Text sagt.
- Blocken/Parieren (Schild besser), Ausweichen (Puffer, Abbruchfenster, kein Spammen), Haltung/Taumeln, Trefferstopp-Hinweise über Events, Eingabepuffer. Special-Taste führt `setup.special` (Fähigkeit mit slot `special`) aus; Paket D liefert die Liste in `data/specials`, ihr die Fähigkeiten `sp_firebomb`, `sp_smoke`, `sp_ward`, `sp_frostflask`, `sp_soulbell` (Ladungen über `cooldown`).
- Elemente und Status vollständig: Verbrennung, Unterkühlung→Einfrieren→Zerschmettern, Blitzketten (stärker bei nass/elektrisiert), Schatten schwächt, Gift, Seelenbindung teilt Schaden, Spott, Unsichtbarkeit.
- Synergien als Daten (mindestens 12), darunter: Zerschmettern (Frost+schwer), Schattenbrand (Markierung/Schatten+Feuer), Bollwerk-Aufladung (Schutzfeld+Magie), Kollaps (Sog+Fläche), Seelengewitter (Seelenbindung+Blitz), Gewitterregen (nass+Blitz), Toxische Explosion (Gift+Feuer). Auch mit Begleiter auslösbar. Spürbar, aber nicht dominant (Richtwert +15–25 % Gruppenschaden).
- Talentbäume: je Klasse 3 Spezialisierungen à mindestens 9 Talente (passiv, Verbesserung, alternativer Effekt, Synergie, Schlüsseltalent). Genannte Builds müssen möglich sein: Krit-/Gift-Schattenläufer, defensiver/offensiver Wächter, Feuer-/Frost-Arkanist, Beschwörer/Unterstützer.
- Segen für den Lauf (`Boons`, mindestens 24, teils klassenspezifisch) und Hilfsfunktion `rollBoons(w, playerId, n)` in `sim/combat/boons.ts`; Paket C bietet sie an.
- Legendäre Effekte (Verhalten) für die IDs in `src/data/legendaryIds.ts` (vom Lead angelegt); Paket D erzeugt die Gegenstände dazu.
- Tests: Schadensformel, Status, Fähigkeiten aller Klassen (jede wirkt messbar), Synergien, Talente, Ausweichen/Parieren, Wiederbelebung.

## B – Gegner, KI & Bosse
- Alle Gegner aus `ids.ts` mit eigener Rolle, eigenen Angriffen (je 2–4 `AbilityDef`), fairen Telegraphen (leicht ≥ 0,45 s, schwer ≥ 0,8 s, `unblockable` rot). Verhalten: Wahrnehmung, Aggro/Bedrohung (`mem.threat`, Status `taunt`, `invisible`), Umkreisen, Flankieren, Abstand halten, Rückzug, Ausweichen, Zielwechsel, Angriffsplätze (nicht alle zugleich), Heiler schützt Gruppe, Hexe beschwört Schattlinge, Ritter blockt frontal, Seelenfresser entzieht Energie und regeneriert, Koloss mit Flächenschaden.
- Wegfindung auf dem Kartenraster (`sim/ai/nav.ts`, z. B. geteilte Flussfelder), kein Festhängen an Wänden oder Toren.
- 10 Elite-Modifikatoren mit echtem Verhalten (`EliteMods`).
- Vier Begleiter mit eigenen Fähigkeiten und klugem Verhalten: folgen, nicht im Weg stehen, Telegraphen und Zonen ausweichen, Fokusziel des Spielers unterstützen, Synergien vorbereiten, wiederbeleben (`mem.reviving`), bei Bossen Abstand halten, teleportieren wenn abgehängt. Zuverlässig, aber schwächer als ein guter Mitspieler (~60 % Schaden eines Spielers).
- Beschwörungen (Hirn `summon_melee`, weitere nach Bedarf).
- Fünf Bosse, je mindestens 5 Angriffe und 3 Phasen mit unverwechselbarer Mechanik, `bossIntro`/`bossPhase`-Events, `mood`-Änderungen (Arena/Finsternis), Übergangsphasen, Aufrufe über `bark`. Gefallener Wächter exakt nach Beschreibung: P1 langsame Schwerthiebe, Bodenwellen; P2 schneller, Schattenangriffe, mehrere Bodenbereiche; P3 Arena verändert sich, Eclipse-Energie, Zusammenarbeit nötig (z. B. zwei Siegel gleichzeitig halten; solo übernimmt der Begleiter eines). Hohler Hirsch: Sturmläufe, Geweihranken, Nebel. Orakel: Flutwellen, Spiegelbilder, sichere Zonen. Karhaz: Lavaspalten, Ascheregen, Schmiedehammer. Herz der Eclipse: kombiniert, Finsternisphase, beide Helden nötig.
- Balance: normaler Kampf 15–30 s, Boss auf passendem Level 2–4 Min. Tests mit simulierten Kämpfen (Bot-Spieler), keine Endlosschleifen, alle Bossphasen erreichbar.

## C – Welt & Geschichte
- `generateLevel`: fünf unverwechselbare Regionen aus handgefertigten Bausteinen (Räume, Übergänge, Wahrzeichen) plus kontrollierter Generierung: größere verbundene Gebiete mit Hauptweg, Abzweigungen, Schleifen und Geheimräumen, 12–18 Räume, 10–15 Min. Laufzeit, steigende Schwierigkeit, Bossarena am Ende. Karten um 160–220 m. Organische Ränder, breite Wege (≥ 4 m), keine Sackgasse ohne Belohnung. Requisiten in sinnvollen Szenen (Lager, Friedhof, Prozessionsweg), nicht zufällig verstreut; Wege frei halten. `fill`/`ground`/`lights` je Region passend. Begehbarkeit jedes Raums im Test nachweisen (viele Startwerte), Erzeugung < 150 ms.
- Heimatbasis „Die Letzte Glut“: gestalteter Ort um das Feuer, sechs Gebäude mit Ausbaustufen 0–3 (verfallen → prächtig, sichtbar auch an Requisiten und Lichtern), NPCs mit Dialogen, Trainingsplatz mit Puppen.
- Director: Begegnungen mit Budget und Wellen, gemischte Rollen, Hinterhalte, Eliten mit 1–3 Modifikatoren, Arena-Sperre (`gates`), Räume geräumt, Ziele/Wegweiser (`run.objective`, `run.goal`), Segen-Auswahl nach Schlüsselkämpfen, Bossauftritt und Abschluss mit Belohnungstruhe und Portal, Bonus für zwei Spieler.
- Ereignisse modular (`data/events`): verlassener Händler (ungewöhnlicher Preis), verfluchter Schrein (Segen + Nachteil), verlorene Seele (Begleitung/Hilfe), Blutprüfung (Wellen), versiegeltes Tor (mehrere Mechanismen, zu zweit gleichzeitig; Begleiter hilft solo), dazu mindestens vier weitere sowie Rätsel (Runenplatten), Schreine, Geheimwände, Rohstoffe, Lagerfeuer (Rast), Zerbrechliches.
- Geschichte: Wer sind die Wanderer, was war die Eclipse, warum können sie zurückkehren? Eigene Handlung über fünf Regionen mit Wendung und Ende, erzählt durch kurze Dialoge, Fundstücke (`lore`, mindestens 30), NPCs, Bossworte. Fortschritt über `story`-Events mit Flags. Keine Textwände (max. ~50 Wörter je Dialogschritt).
- Dialog-Handler nur über `w.openDialog` + `DialogHandlers`.

## D – Fortschritt & Beute
- Speichern: IndexedDB mit Fallback localStorage, Versionsnummer, Migrationskette, Prüfsumme, rotierende Sicherungskopie, Validierung/Reparatur beschädigter Daten, Export/Import. Als `SaveStore`; den Abgleich mit dem Konto übernimmt `src/app/account.ts`.
- Gegenstände: 10 Slots, 6 Seltenheiten (Wertebereich, Affixzahl, Dropchance), Basisgegenstände für alle 12 Waffentypen, Nebenhände je Klasse und Rüstungsteile, sprechende deutsche Namen, Affixe auf alle Attribute der Spezifikation, Gegenstandslevel, `generateItem(rng, opts)`. Legendäre und mythische Gegenstände zu allen IDs in `src/data/legendaryIds.ts`, dazu 3 Sets oder mythische Doppel-Effekte.
- `rollDrops` je Spieler (Gegner, Elite, Boss, Truhe – dafür zusätzlich `rollChest(w, playerId, tier, x, z)`), regionale Rohstoffe, Heilkugeln, Schutz gegen Pechsträhnen.
- `buildSetup`: Attribute → Werte (Stärke, Geschick, Intelligenz, Vitalität mit klarer Wirkung), Ausrüstung, Talente, Heiligtum, Schmiedestufe, Trankzahl.
- Level 1–30: Erfahrungskurve, Attribut-/Talentpunkte, Fähigkeitsfreischaltungen, Schwierigkeitsgrade, Regionen über Bosse, Ziele/Erfolge mit Belohnung.
- Alle Funktionen in `meta/actions.ts` echt umsetzen (Signaturen bleiben; Ergänzungen erlaubt): Schmiede (aufwerten, herstellen, Affix neu würfeln, zerlegen), Händler (Angebot je Gebäudestufe, kaufen/verkaufen, erneuern), Heiligtum (dauerhafte Verbesserungen `data/sanctuary`, Tausch), Archiv (Fähigkeiten freischalten), Gebäudeausbau. Vorschau-/Kostenfunktionen für die UI, `compareItem`, `describeItem`, `statSheet`.
- Tod: `applyRunResult` – Sieg behält alles plus Bonus; Niederlage behält Erfahrung und Freischaltungen, Teil der Ressourcen (abhängig vom Fortschritt) und einen Teil der Gegenstände (seltenste zuerst). Gleiche Regeln in beiden Modi.
- Tests: Lootverteilung, Werte, Migration, Beschädigung, jede Aktion, Laufabrechnung.

## E – Figuren & Animation
- Hochwertige prozedurale 3D-Figuren mit klarem Stil: stilisierter Dark-Fantasy-Look, starke Silhouetten, facettierte Formen mit gebackenen Vertexfarben (Verläufe, Kantenaufhellung, Schmutz), Emissivakzente. Keine Kapseln und Kästen: anatomische Proportionen, geschichtete Rüstung, Kapuzen, Umhänge, Hörner, Knochen.
- Ein Skelettsystem (THREE.Skeleton, je Figur möglichst 1–2 Drawcalls) mit prozeduralen, gewichteten Animationen für alle `AnimClip`: Überblendung, Antizipation–Schlag–Ausklang passend zu `action.windup/active/recover`, Fuß-/Hüftbewegung zur echten Geschwindigkeit, Kopf-/Oberkörperausrichtung, Nachschwingen von Umhang und Haaren (billige Federn).
- 4 Klassen × 3 Waffen, Rüstungsstufen 0–5, Waffenleuchten, Farbton; 4 Begleiter; 14 Gegner, Trainingspuppe, 3 Beschwörungen (geisterhaft); 5 Bosse als Schaustücke (der Gefallene Wächter: massiv, beschädigte Rüstung, riesiges Schwert, violette Risse, dunkle Energie; Phase sichtbar über `actor.boss.phase`), Vierbeiner (Dornenbestie, Hirsch). NPC-Figuren `createNpcFigure(npcId)` für brannoc (Schmied), ysolde (Archivarin), maera (Priesterin), corvin (Händler), talla (Ausbilderin), veyra (Portalwächterin), merchant (Wanderhändler), lost_soul.
- Treffer-Aufblitzen, Statusdarstellung (gefroren, brennend, vergiftet, unsichtbar, Schild, Elite-Aura in Modifikatorfarbe), Sterben (Auflösen), Auftauchen.
- Geometrie/Material je Typ teilen und zwischenspeichern, 40 Figuren gleichzeitig flüssig, LOD oder verringerte Aktualisierungsrate für ferne Figuren, `castShadow` nach Qualität.
- Eigene Vorschauseite `figures.html` + `src/render/figures/dev.ts` zum Betrachten aller Figuren und Clips (nur Entwicklung).

## F – Umgebung, Effekte & Performance
- `environment/`: aus `LevelMap` eine dichte, stimmungsvolle Welt: Bodenshader mit Übergängen zwischen `GROUND`-Arten, Pfaden und Details; Ränder je `SOLID` (Wald, Klippe, Mauer, Ruine, Wasser, Lava, Leere mit Tiefe); alle `PropKind` als hochwertige prozedurale Modelle (Varianten, Instancing in Kacheln, Culling); Gras/Farn/Nebelschwaden; Wasser- und Lavashader; Tore (`gates`), Interaktionsobjekte (Truhe öffnet sich, Schreine, Hebel, Runenplatten, Portal, Fundstücke …) je `state`; Gebäude `b_*` mit Ausbaustufen 0–3. NPC-Interaktionen (`kind:'npc'|'merchant'|'lost_soul'`) über `createNpcFigure` aus Paket E (bis dahin Rückfall).
- Licht: Mondlicht mit Schatten (Kaskade nicht nötig, Schattenkamera folgt Fokus), farbige Punktlichter aus `map.lights` über begrenzten Pool, warme Feuer gegen kaltes Mondlicht, Lichtkegel um den Helden, `mood.eclipse/danger/arena` live umsetzen, je Region eigene Farbwelt und Wetter. Lesbar bleiben: Helden und Gegner heben sich immer ab.
- `fx/`: gepoolte, instanzierte Partikel; Schwung-Spuren, Treffer je Element, Krit, Projektile (`look`), Zonen, Telegraphen (Füllstand, rot bei unblockbar), Synergien, Fähigkeiten, Heilung, Tod, Beutesäulen in Seltenheitsfarbe, Pings, Portal, Bodenrisse. Unbekannte IDs fallen auf einen Elementeffekt zurück. Kameraimpulse und kurzer Trefferstopp (nur Darstellung).
- Nachbearbeitung schlank selbst gebaut: Bloom, Farbkorrektur, Vignette; auf Niedrig aus. Tonemapping passend abgestimmt.
- Kamera: isometrisch, sanft, dreh-/zoombar in Grenzen, Bosskamera, beide Helden im Bild mit Höchstabstand, ohne Springen; verdeckende Objekte und Wände ausblenden statt clippen.
- Menühintergründe `setBackdrop` (Titelszene; Klassenauswahl mit `createPreviewFigure`).
- `quality.ts`: Niedrig/Mittel/Hoch/Automatisch (Gerätetest, Bildzeitmessung, dynamische Auflösung mit Hysterese), `perf` füllen, `window.__renderPerf` setzen. Kontextverlust behandeln. Shader vorwärmen.
- Während E noch arbeitet, Figuren-Platzhalter hinnehmen.

## G – UI & Eingabe
- Vollständige Oberfläche in Vanilla-TS/CSS, eigener Dark-Fantasy-Stil (kaltes Blau, Violett, Glut-Gold; eigene SVG-Ornamente und SVG-Icons für Fähigkeiten, Status, Ressourcen, Gegenstände; Systemschriften oder über npm beziehbare freie Schrift lokal gebündelt).
- Titel (Neues Spiel, Fortsetzen, Koop, Einstellungen, Spiel verlassen), Charakterauswahl/-erstellung mit Vorschau über `setBackdrop`, Lobby (Code, Link teilen/kopieren, Status, Bereit, Verbindungssymbol, Klassenwahl bei belegter Klasse), Spiel-HUD (LP, Schild, Energie, Ausdauer, Ultimate, Fähigkeiten mit Abklingzeit, Tränke, Spezial, Status, Segen, Partnerstatus, Gegnerbalken über Köpfen, Bossbalken mit Phasen, Minimap, Ziel mit Richtungsweiser, Aktionsanzeige mit Haltefortschritt, Schadenszahlen, Erfahrungsleiste, Meldungen, Bossauftritt, Gefallen/Wiederbeleben), Inventar (Slots, Filter, Vergleich, Details, Sperren, Zerlegen), Charakter (Attribute, Fähigkeiten, Talentbaum, Werte, Ziele), Karte (entdeckt, Ziel, Orte), Gebäude-Panels (Schmiede, Archiv mit Aufzeichnungen und Geschichte, Heiligtum, Händler, Training mit Klassen-/Begleiterwahl, Portal mit Region + Schwierigkeit), Dialoge/Segenauswahl, Ergebnis, Pause, Einstellungen (Grafik, Audio, Steuerung frei belegbar, Zielsystem, Touch-Layout, Barrierefreiheit, Spielstand export/import, Signalisierungsserver).
- Kurze Einführung: kontextbezogene Hinweise beim ersten Mal statt Textwand.
- Eingabe: Tastatur/Maus mit freier Belegung, Gamepad, Touch: schwebender Joystick links; rechts Angriff (Halten = schwer), Ausweichen, 4 Fähigkeiten (Ziehen zum Zielen, sonst Autoziel), Ultimate, Blocken, Trank, Interaktion erscheint kontextbezogen. Multitouch sauber über Pointer-IDs, Safe Areas/Dynamic Island, Quer- und Hochformat, Linkshänder, Skalierung. Kein versehentliches Auslösen, kein Scrollen/Zoomen in Safari. Kamera: Maus-Mitte/`,` `.` bzw. Zwei-Finger-Geste.
- Zielsystem `input/targeting.ts`: smart/nächstes/Blickrichtung/schwächstes/manuell, mit Zielmarkierung (UI) und `targetId`.
- Leistung: DOM pro Bild nur bei Änderungen anfassen, Zahlen/Balken poolen, Minimap auf Canvas mit reduzierter Rate.
- Testgrößen: 1920×1080, 1280×720, iPhone quer 844×390 und 932×430, hoch 390×844, kleines 667×375. Touch real per Playwright auslösen.
