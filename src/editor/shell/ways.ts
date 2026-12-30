import type { Ctx } from '../core/module';
import type { Guide, Step } from './coach';

/** Fertiger Weg der Startseite: richtet die Fenster ein, öffnet das Werkzeug und führt durch die ersten Schritte. */
export interface Way extends Guide { icon: string; note: string; /** groß auf der Startseite */ main?: boolean; /** Anordnung der Fenster (shell/layouts.ts) */ layout: string; /** Fenster, zu dem der Weg gehört */ panel: string; /** weitere Suchwörter */ words?: string }

/** Ohne Szene gäbe es nichts zu sehen: Läuft keine, beginnt die erste. */
export async function needScene(ctx: Ctx): Promise<void> { ctx.dock.open('viewport'); ctx.game.mode = 'edit'; const kit = await ctx.game.ready(); if (!kit.world) await ctx.game.start({ place: 'run', region: 'woods', difficulty: 'wanderer' }); }
const foes = (ctx: Ctx) => ctx.scene.list().filter((n) => n.branch === 'enemies').length, project = (ctx: Ctx, id: string) => JSON.stringify(ctx.project.raw(id)), changed = (id: string) => (ctx: Ctx) => { const was = project(ctx, id); return () => project(ctx, id) !== was; };
const play: Step = { title: 'Ausprobieren', text: 'F5 wechselt ins Spiel: Dann steuern Maus und Tasten den Helden. Noch einmal F5, und du bearbeitest weiter.', at: '.ed-mode', keys: 'F5', watch: (ctx) => () => ctx.game.mode === 'play' };
const save: Step = { title: 'Speichern', text: 'Strg+S speichert alle Änderungen als Projekt. Das Spiel der anderen bleibt unberührt, bis du das Projekt einspielst.', at: '.ed-status-project', keys: 'Strg+S', enter: (ctx) => { ctx.game.mode = 'edit'; }, watch: (ctx) => { const was = ctx.project.savedAt; return () => ctx.project.savedAt !== was && !ctx.project.dirty; } };
const run = (ctx: Ctx, id: string, ...a: unknown[]) => ctx.commands.run(id, ...a), press = (sel: string, text = '') => { for (const e of document.querySelectorAll<HTMLElement>(sel)) if (!text || e.textContent!.includes(text)) { e.click(); return; } };

export const TOUR: Guide = { id: 'tour', title: 'Rundgang', go: 'Los geht’s', steps: [
  { title: 'Willkommen im Editor', text: 'Hier änderst du das echte Spiel, während es läuft. Der Rundgang zeigt dir in zwei Minuten das Wichtigste. Alles läuft in einem Sandkasten: Kaputt machen kannst du nichts.' },
  { title: 'Das Spiel', text: 'In der Mitte läuft das Spiel. Klicke jetzt eine Figur an, zum Beispiel den Helden.', at: 'game', enter: async (ctx) => { await needScene(ctx); ctx.game.need().clock.paused = false; ctx.selection.set(null); }, watch: (ctx) => () => !!ctx.selection.main },
  { title: 'Hierarchie', text: 'Links steht alles, was es in der Szene gibt. Ein Klick wählt ein Objekt, ein Doppelklick rückt es ins Bild, die rechte Maustaste zeigt, was damit geht.', at: '[data-panel=hierarchy]', enter: (ctx) => ctx.dock.open('hierarchy') },
  { title: 'Inspektor', text: 'Rechts stehen die Werte des gewählten Objekts. Tippe eine Zahl ein oder ziehe am Namen des Felds. Die Änderung wirkt sofort im Spiel.', at: '[data-panel=inspector]', enter: (ctx) => { ctx.dock.open('inspector'); if (!ctx.selection.main) { const hero = ctx.scene.list().find((n) => n.branch === 'player'); if (hero) ctx.selection.set(hero.ref); } }, watch: (ctx) => { const was = ctx.history.entries.length; return () => ctx.history.entries.length !== was; } },
  { title: 'Rückgängig', text: 'Strg+Z nimmt jede Änderung zurück, Strg+Umschalt+Z stellt sie wieder her. Das gilt in allen Fenstern. Der Verlauf zeigt jeden Schritt einzeln.', at: '[data-panel=history]', keys: 'Strg+Z', enter: (ctx) => ctx.dock.open('history') },
  { title: 'Werkzeuge', text: 'Auswählen, verschieben, drehen, Größe ändern. Darunter stecken Gruppen für Welt, Figuren und Aussehen. Das Etikett ganz unten blendet die Namen ein.', at: '.ed-toolbar' },
  { ...play, title: 'Spielen und Bearbeiten', enter: (ctx) => { ctx.game.mode = 'edit'; } },
  { title: 'Alles finden', text: 'Die Suche kennt jedes Fenster, jeden Befehl, jeden Gegner und jeden Gegenstand. Wenn du nicht weißt, wo etwas ist: Strg+P und lostippen.', at: '.ed-find', keys: 'Strg+P', enter: (ctx) => { ctx.game.mode = 'edit'; } },
  { title: 'Fenster anordnen', text: 'Ziehe Fenster an ihren Reitern, wohin du willst; ein Doppelklick stellt eines groß. „Anordnung“ hält fertige Aufteilungen bereit und stellt den Ausgangszustand wieder her.', at: '.ed-arrange' },
  { title: 'Und jetzt?', text: 'Auf der Startseite stehen fertige Wege für häufige Aufgaben. Du findest sie jederzeit unter Hilfe oder mit F1.', at: '[data-panel=start]', keys: 'F1', enter: (ctx) => ctx.dock.open('start') },
] };

export const WAYS: readonly Way[] = [
  { id: 'enemy', title: 'Gegner setzen', icon: 'enemy', note: 'Art wählen, ins Bild klicken, gegen ihn kämpfen', main: true, layout: 'scene', panel: 'ai', words: 'monster feind boss spawn figur', begin: async (ctx) => { await needScene(ctx); ctx.dock.open('ai'); press('[data-panel=ai] [data-tab=spawn]'); }, steps: [
    { title: 'Art wählen', text: 'Wähle in der Liste, wer erscheinen soll. „Alle Gegner“ und „Bosse“ lassen sich aufklappen, die Suche darüber findet jeden.', at: '[data-panel=ai] .ai-kinds' },
    { title: 'Ins Bild klicken', text: 'Klicke im Bild auf die Stelle, an der er stehen soll. Mit Umschalt setzt du mehrere nacheinander.', at: 'game', enter: async (ctx) => { if (!document.querySelector('[data-panel=ai] .ai-tool, [data-panel=ai] .ed-btn[aria-pressed=true]')) await run(ctx, 'ai.spawnTool'); }, watch: (ctx) => { const was = foes(ctx), built = changed('scene')(ctx); return () => foes(ctx) > was || built(); } },
    { title: 'Einstellen', text: 'Was du gesetzt hast, ist gewählt. Im Inspektor änderst du Anzahl, Level, Elite und wann er erscheint.', at: '[data-panel=inspector]', enter: (ctx) => ctx.dock.open('inspector') }, { ...play, title: 'Kämpfen' },
    { title: 'Bleibt oder bleibt nicht', text: 'Unter „Bleibt“ entscheidest du: „Fest auf der Karte“ gehört zum Projekt, „Bis zum Neustart“ ist nur zum Ausprobieren.', at: '[data-panel=ai]', enter: (ctx) => { ctx.game.mode = 'edit'; ctx.dock.open('ai'); } }, save,
  ] },
  { id: 'map', title: 'Karte bauen', icon: 'world', note: 'Leere Karte anlegen, Boden formen, Räume und Dinge setzen', main: true, layout: 'world', panel: 'world', words: 'level welt gelände neu raum', begin: async (ctx) => { await ctx.game.ready(); ctx.game.mode = 'edit'; const was = Object.keys(ctx.project.raw<{ scenes?: object }>('scene').scenes ?? {}).length; await run(ctx, 'map.new'); if (Object.keys(ctx.project.raw<{ scenes?: object }>('scene').scenes ?? {}).length === was) return false; ctx.dock.open('world'); return true; }, steps: [
    { title: 'Boden malen', text: 'Wähle Boden, Wand, Wasser oder Höhe und male damit ins Bild. Die Größe des Pinsels steht darunter.', at: '[data-panel=world]', enter: (ctx) => run(ctx, 'world.ground'), watch: changed('terrain') },
    { title: 'Dinge setzen', text: 'Wähle eine Requisite und klicke ins Bild. Oben im Fenster stehen Truhen, Tore, Lichter, Auslöser und Spawnpunkte.', at: '[data-panel=world]', enter: async (ctx) => { await run(ctx, 'world.objects'); }, watch: changed('scene') },
    { title: 'Licht und Wetter', text: 'Hier stellst du Tageszeit, Nebel, Regen und Licht dieser Karte ein.', at: '[data-panel=world]', enter: () => press('[data-panel=world] .wo-tabs button', 'Licht'), watch: changed('environment') }, play, save,
  ] },
  { id: 'film', title: 'Szene filmen', icon: 'film', note: 'Neuer Film mit Bühne, Kamera, Text und Musik', main: true, layout: 'motion', panel: 'cutscene', words: 'cutscene zwischensequenz kamera dialog', begin: async (ctx) => { await ctx.game.ready(); ctx.game.mode = 'edit'; ctx.dock.open('cutscene'); await run(ctx, 'cutscene.new'); }, steps: [
    { title: 'Anfang wählen', text: 'Wähle eine leere Bühne oder die Kopie eines Films aus dem Spiel. Danach öffnet er sich im Bild.', at: '[data-panel=cutscene]', watch: () => () => !!document.querySelector('[data-panel=cutscene] .tl-ruler') && !document.querySelector('dialog[open]') },
    { title: 'Abspielen', text: 'Die Leertaste spielt den Film ab. Ziehst du oben auf der Zeitleiste, springst du an jede Stelle.', at: '[data-panel=cutscene] .tl', keys: 'Leertaste' },
    { title: 'Kamera festhalten', text: 'Stelle im Bild den Blick ein: rechte Maustaste zum Umsehen, dazu W A S D zum Fliegen. K hält den Blick als Kamerapunkt an der Marke fest.', at: 'game', keys: 'K', watch: changed('cutscenes') },
    { title: 'Text, Ton und Wirkung', text: 'Das Plus an einer Spur fügt hinzu, was dort hingehört: Satz, Musik, Klang, Blende, Partikel oder Licht.', at: '[data-panel=cutscene] .tl-names' }, save,
  ] },
  { id: 'values', title: 'Werte ändern', icon: 'grid', note: 'Leben, Schaden und Preise als Tabelle, sofort im Spiel', main: true, layout: 'scene', panel: 'balance', words: 'balancing schaden leben stärke tabelle klasse', begin: async (ctx) => { await needScene(ctx); ctx.dock.open('balance'); }, steps: [
    { title: 'Tabelle wählen', text: 'Klassen, Gegner, Fähigkeiten, Gegenstände: Hier wechselst du, was du siehst.', at: '[data-panel=balance] .pk-btn' },
    { title: 'Zahl ändern', text: 'Klicke eine Zahl an und tippe die neue ein. „*1,2“ macht sie ein Fünftel größer, „+10%“ geht auch. Die Eingabetaste übernimmt.', at: '[data-panel=balance] .bl-grid', watch: changed('balance') },
    { title: 'Folgen ansehen', text: 'Die Kampfrechnung zeigt, was die Änderung bedeutet: Wer gewinnt, und nach wie vielen Sekunden?', at: '[data-panel=balance] .ed-seg|Kampfrechnung' },
    { title: 'Zurück zum Spiel', text: 'Der Reiter „Spiel“ holt das Bild zurück. Geänderte Werte gelten dort schon.', at: '[data-tab=viewport]' }, save,
  ] },
  { id: 'bug', title: 'Fehler nachstellen', icon: 'warn', note: 'Letzte Sekunden sichern und genau so noch einmal ansehen', main: true, layout: 'analyse', panel: 'recorder', words: 'bug aufnehmen aufzeichnung replay test', begin: async (ctx) => { await needScene(ctx); ctx.dock.open('recorder'); }, steps: [
    { ...play, title: 'Spielen', text: 'Spiele, bis der Fehler auftritt. Die letzten Sekunden laufen immer mit, du musst nichts einschalten.' },
    { title: 'Fehler melden', text: 'Sobald etwas nicht stimmt: Klicke hier. Eingaben, Bild und Meldungen sind dann gesichert.', at: '[data-panel=recorder] .ed-btn|Das war ein Fehler', keys: 'Strg+Umschalt+B', watch: () => { const n = () => document.querySelectorAll('[data-panel=recorder] .rc-pick option').length, was = n(); return () => n() > was; } },
    { title: 'Noch einmal ansehen', text: 'Wähle die Aufzeichnung und spiele sie ab: Die Szene läuft Schritt für Schritt genau so noch einmal ab.', at: '[data-panel=recorder] .rc-transport' },
    { title: 'Prüfung daraus machen', text: 'Im Menü mit den drei Punkten wird aus der Aufzeichnung ein Bericht, eine Datei oder eine Prüfung, die sich beliebig oft wiederholen lässt.', at: '[data-panel=recorder] .ed-bar-row .ed-ib' },
  ] },
  { id: 'motion', title: 'Bewegung ändern', icon: 'animation', note: 'Animationen ansehen und anpassen', layout: 'motion', panel: 'animation', words: 'animation keyframe', begin: async (ctx) => { await needScene(ctx); ctx.dock.open('animation'); }, steps: [
    { title: 'Bewegung wählen', text: 'Klappe links eine Figur auf und klicke eine Bewegung an. Sie läuft dann im Bild.', at: '[data-panel=animation]', watch: () => () => !!document.querySelector('[data-panel=animation] .tl-ruler') },
    { title: 'Gelenk ziehen', text: 'Klicke im Bild ein Gelenk an und ziehe an den Ringen. Der Editor setzt dabei von selbst ein Schlüsselbild an der Marke.', at: 'game', watch: changed('clips') }, { title: 'Abspielen', text: 'Die Leertaste spielt ab und hält an. C zeigt statt der Zeitleiste die Kurven.', at: '[data-panel=animation] .tl', keys: 'Leertaste' }, save,
  ] },
  { id: 'sound', title: 'Klang tauschen', icon: 'audio', note: 'Anhören, ersetzen, lauter oder leiser', layout: 'scene', panel: 'audio', words: 'audio ton musik sound', begin: async (ctx) => { await needScene(ctx); ctx.dock.open('audio'); }, steps: [
    { title: 'Klang suchen', text: 'Tippe, was du hören willst: Feuer, Truhe, Schritt. Das Dreieck davor spielt es ab.', at: '[data-panel=audio] .au-split' }, { title: 'Klang ändern', text: 'Klicke einen Klang an. Hier stehen dann Lautstärke, Tonhöhe und Reichweite. Eine eigene Datei ziehst du einfach auf den Eintrag.', at: '[data-panel=audio]', watch: changed('sounds') },
    { title: 'Mischpult', text: 'Hier regelst du ganze Gruppen: Musik, Kampf, Stimmen, Umgebung.', at: '[data-panel=audio] .au-tabs' }, save,
  ] },
  { id: 'look', title: 'Aussehen ändern', icon: 'material', note: 'Farben und Texturen im Bild anklicken', layout: 'scene', panel: 'materials', words: 'material farbe textur shader', begin: async (ctx) => { await needScene(ctx); ctx.dock.open('materials'); }, steps: [
    { title: 'Material anklicken', text: 'Klicke im Bild auf eine Figur, den Boden oder ein Gebäude. Noch ein Klick auf dieselbe Stelle nimmt, was dahinter liegt.', at: 'game', enter: async (ctx) => { if (!document.querySelector('[data-panel=materials] .ed-ib[aria-pressed=true]')) await run(ctx, 'materials.pick'); } },
    { title: 'Farbe ändern', text: 'Schiebe an Einfärbung, Helligkeit und Sättigung. Links am Feld nimmt der goldene Pfeil den Wert wieder zurück.', at: '[data-panel=materials]', watch: changed('materials') }, save,
  ] },
  { id: 'logic', title: 'Ablauf bauen', icon: 'script', note: 'Auslöser, Türen und Ereignisse verbinden', layout: 'logic', panel: 'scripting', words: 'skript script trigger tür blueprint logik', begin: async (ctx) => { await needScene(ctx); ctx.dock.open('scripting'); }, steps: [
    { title: 'Vorlage wählen', text: '„Trigger öffnet Tür“ ist ein guter Anfang. Die Vorlage entsteht dort, wo der Held gerade steht.', at: '[data-panel=scripting]', watch: changed('scripts') }, { title: 'Bausteine verbinden', text: 'Ziehe von einem Ausgang rechts zu einem Eingang links. Ein Rechtsklick auf die leere Fläche fügt Bausteine hinzu.', at: '[data-panel=scripting]' }, { ...play, text: 'F5, dann mit dem Helden in den Auslöser laufen. Der laufende Baustein leuchtet auf.' }, save,
  ] },
  { id: 'hud', title: 'Anzeige umgestalten', icon: 'ui', note: 'Menüs und Leisten im Bild verschieben', layout: 'scene', panel: 'interface', words: 'ui oberfläche hud menü', begin: async (ctx) => { await needScene(ctx); ctx.dock.open('interface'); }, steps: [
    { title: 'Element anklicken', text: 'Klicke im Bild auf eine Leiste, einen Knopf oder einen Text. Ziehen verschiebt, die Griffe ändern die Größe.', at: 'game', enter: async (ctx) => { if (!document.querySelector('[data-panel=interface] .ed-ib[aria-pressed=true]')) await run(ctx, 'interface.edit'); }, watch: changed('interface') }, { title: 'Fein einstellen', text: 'Hier stehen Farben, Schrift und Abstände. „Bildschirm“ zeigt jedes Menü des Spiels, die Auswahl darunter jedes Gerät.', at: '[data-panel=interface]' }, save,
  ] },
  { id: 'speed', title: 'Leistung messen', icon: 'profiler', note: 'Ruckler finden und ihre Ursache sehen', layout: 'analyse', panel: 'profiler', words: 'fps ruckeln langsam performance', begin: async (ctx) => { await needScene(ctx); ctx.dock.open('profiler'); }, steps: [
    { title: 'Zahlen lesen', text: 'Bilder je Sekunde, Bildzeit und Speicher, gemessen am laufenden Spiel. Rot heißt: über dem Grenzwert.', at: '[data-panel=profiler]' }, { title: 'Aufnehmen', text: 'Nimm auf, während du spielst. Danach zeigt „Ruckler“, welche Bilder zu lange gebraucht haben und woran es lag.', at: '[data-panel=profiler] .rec', keys: 'Alt+R' },
  ] },
  { id: 'duo', title: 'Zu zweit prüfen', icon: 'network', note: 'Mitspieler und schlechte Leitung nachstellen', layout: 'analyse', panel: 'network', words: 'koop mehrspieler netzwerk ping', begin: async (ctx) => { await needScene(ctx); ctx.dock.open('network'); }, steps: [
    { title: 'Leitung wählen', text: 'Stelle ein, wie viele mitspielen und wie gut ihre Verbindung ist, und starte den Prüfstand. Andere Spieler merken davon nichts.', at: '[data-panel=network]' },
  ] },
];
