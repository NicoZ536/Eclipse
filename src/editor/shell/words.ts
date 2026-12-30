import type { PanelDef } from '../core/module';

/** Zu jedem Fenster das Fachwort aus anderen Editoren und ein Satz, wozu es da ist. Beides steht im Hinweistext, und die Suche findet das Fenster auch unter dem Fachwort. */
export const WORDS: Readonly<Record<string, { term: string; what: string; /** weitere Suchwörter */ also?: string }>> = {
  start: { term: 'Welcome Page', what: 'fertige Wege für häufige Aufgaben, Rundgang und letzte Projekte', also: 'hilfe anfang rundgang tutorial einstieg' },
  viewport: { term: 'Scene Editor, Game Viewport', what: 'das laufende Spiel: spielen, Objekte wählen und verschieben', also: 'bild ansicht szene' },
  inspector: { term: 'Object Inspector', what: 'alle Werte des gewählten Objekts ansehen und ändern', also: 'eigenschaften details' },
  history: { term: 'Undo History', what: 'jede Änderung einzeln, mit Sprung an jede Stelle', also: 'rückgängig' },
  hierarchy: { term: 'Hierarchy, Outliner', what: 'alles, was in der Szene steht, als Baum', also: 'objekte liste' },
  world: { term: 'World Editor', what: 'Objekte setzen, Gelände formen, Licht und Wetter einstellen', also: 'karte level terrain wetter requisiten' },
  animation: { term: 'Animation Editor', what: 'Bewegungen ansehen, ändern und neu anlegen', also: 'keyframe schlüsselbild kurve' },
  cutscene: { term: 'Cutscene Editor, Sequencer', what: 'Zwischensequenzen mit Kamera, Darstellern, Text und Ton drehen', also: 'zwischensequenz timeline regie' },
  physics: { term: 'Physics Editor', what: 'Körper, Treffer und Stöße sichtbar machen und ändern', also: 'collider hitbox kollision' },
  ai: { term: 'AI & Entity Editor', what: 'Gegner setzen, steuern und ihre Entscheidungen verstehen', also: 'gegner wesen verhalten npc' },
  forge: { term: 'Ability, Item & Creature Editor', what: 'Fähigkeiten, Gegenstände, Gegner, Bosse und Klassen ansehen, anpassen und neu bauen', also: 'werkbank fähigkeit waffe rüstung gegner boss klasse talent zauber skill enemy weapon class begleiter segen' },
  gameplay: { term: 'Gameplay Editor', what: 'Held, Gepäck, Können, Aufträge und Fortschritt im laufenden Spiel ändern', also: 'cheats inventar talente quest god' },
  audio: { term: 'Audio Editor', what: 'Klänge anhören, tauschen, mischen und Musik steuern', also: 'ton sound musik mischpult' },
  interface: { term: 'UI Editor', what: 'Anzeigen und Menüs des Spiels im Bild umgestalten', also: 'hud menü ui' },
  assets: { term: 'Asset Browser', what: 'alle Bilder, Modelle und Klänge des Spiels und deine eigenen', also: 'modelle bilder import' },
  saves: { term: 'Savegame Editor', what: 'Kopien von Spielständen ansehen, ändern und im Sandkasten laden', also: 'speicherstand' },
  states: { term: 'Save States, Test States', what: 'eine Lage im Spiel festhalten und jederzeit dorthin zurück', also: 'schnellplatz quicksave' },
  network: { term: 'Network Debugger', what: 'Zusammenspiel mit nachgebauten Mitspielern und schlechten Leitungen prüfen', also: 'mehrspieler koop ping' },
  profiler: { term: 'Performance Profiler', what: 'Bilder je Sekunde, Ruckler und Speicher messen', also: 'fps geschwindigkeit ruckeln' },
  console: { term: 'Debug Console', what: 'Meldungen lesen und Befehle eingeben', also: 'fehler log' },
  recorder: { term: 'Event Recorder, Bug Recorder', what: 'das Spiel aufzeichnen und genau so noch einmal ablaufen lassen', also: 'fehler nachstellen replay' },
  'recorder.guards': { term: 'Bug Detection', what: 'Regeln, die im laufenden Spiel von selbst auf Fehler achten', also: 'warnung' },
  tests: { term: 'Test & Simulation Center', what: 'Abläufe selbsttätig prüfen und Berichte vergleichen', also: 'simulation' },
  scripting: { term: 'Visual Scripting Editor (Blueprints)', what: 'Verhalten aus Bausteinen oder in Sätzen bauen, ohne Programmieren', also: 'visuelle skripte knoten blueprint trigger logik verhaltensbaum zustand automat funktion' },
  workshop: { term: 'Object Editor, Prefab Mode', what: 'einen Gegenstand allein auf leerer Bühne umbauen oder neu bauen', also: 'werkstatt objekt modell bauen formen teile blender mesh' },
  'workshop.cards': { term: 'Object Properties', what: 'Form, Farbe, Licht, Klang, Kollision und Verhalten des Teils in der Werkstatt', also: 'werkstatt eigenschaften' },
  materials: { term: 'Material Editor', what: 'Farben, Schraffur und Texturen von Figuren und Welt ändern', also: 'farbe textur bildstil' },
  'materials.shader': { term: 'Shader Editor', what: 'den Grafikcode eines Materials bearbeiten', also: 'glsl' },
  balance: { term: 'Game Balancing', what: 'Werte aller Klassen, Gegner und Gegenstände als Tabelle, dazu Kampfrechnung', also: 'balance schaden leben tabelle' },
  settings: { term: 'Project Settings', what: 'Projekt, Stände, Tastenkürzel, Vorlieben und Einspielen', also: 'einstellungen optionen snapshot' },
  release: { term: 'Publish, Release Manager', what: 'dein Projekt prüfen, mit eigenem Spielstand ausprobieren, als Update zu allen Spielern bringen und zurücknehmen', also: 'update hochladen testfassung patchnotes neuigkeiten fassung version live zurücknehmen' },
  dependencies: { term: 'Dependency Viewer, Reference Viewer', what: 'was womit verbunden ist und was kaputt oder unbenutzt ist', also: 'verweise' },
};
/** Ergänzt den Hinweistext eines Fensters. */
export function explained(p: PanelDef): PanelDef { const w = WORDS[p.id]; return w && !p.hint ? { ...p, hint: `${p.title} (${w.term}): ${w.what}` } : p; }
