import type { Ctx } from '../core/module';
import { type SearchItem, searchSources } from '../core/search';

/** Wege, die man mit eigenen Worten sucht, mit dem, was wirklich dahintersteht. `open` = Fenster, `run` = Befehl, `tab` = Merkmal des Reiters darin */
interface Way { label: string; note: string; icon: string; words: string; open?: string; run?: string; args?: unknown[]; tab?: string }
const WAYS: readonly Way[] = [
  { label: 'Abstand messen', note: 'Strecke, Kreis, Fläche und Laufzeit im Bild', icon: 'wide', words: 'lineal maßband entfernung länge meter ruler', run: 'tool.measure' },
  { label: 'Was ist das? Hilfe zum Bedienelement', note: 'Anklicken und erklären lassen', icon: 'info', words: 'hilfe erklärung bedeutung fragezeichen help tooltip', run: 'help.what' },
  { label: 'Ebenen: ausblenden und sperren', note: 'Viele Objekte gemeinsam schalten; Menü Objekt › Ebenen', icon: 'folder', words: 'layer ebene sperre schloss verstecken ausblenden gruppe', run: 'layer.new' },
  { label: 'Vorlage aus der Auswahl machen', note: 'Oft setzen, an allen Stellen zugleich ändern', icon: 'copy', words: 'prefab baustein vorlage kopieren verbunden überall ändern', open: 'templates' },
  { label: 'Lichtstimmung für einen Raum', note: 'Licht einstellen, das beim Betreten einblendet', icon: 'light', words: 'raumlicht beleuchtung stimmung atmosphäre raum farbe nebel dunkel', run: 'world.roomAir' },
  { label: 'Prüfszene merken', note: 'Die ganze Lage sichern und jederzeit dorthin zurück', icon: 'pin', words: 'prüfszene testszene bookmark lesezeichen schnellspeichern quicksave zustand sichern', run: 'state.capture' },
  { label: 'Gemerkte Prüfszenen', note: 'Alle Testzustände ansehen und laden', icon: 'pin', words: 'prüfszene testszene laden zustand schnellplatz', open: 'states' },
  { label: 'Gegner aus Bausteinen bauen', note: 'Neue Art aus Körper, Werten, Verhalten und Fähigkeiten', icon: 'enemy', words: 'monster neu eigener gegner boss erstellen baukasten verhalten', open: 'ai', tab: 'kinds' },
  { label: 'Gespräche und Aufträge', note: 'Personen, die antworten, und Aufträge mit mehreren Wegen', icon: 'person', words: 'dialog unterhaltung reden sprechen npc quest mission aufgabe entscheidung verzweigung geschichte', open: 'story' },
  { label: 'Vorher und nachher als Bild vergleichen', note: 'Zwei Stände nebeneinander, vom selben Standpunkt', icon: 'layout', words: 'vergleich nebeneinander unterschied schieber vorher nachher', run: 'editor.compare' },
  { label: 'Zwei Stände als Text vergleichen', note: 'Projekteinstellungen › Stände und Vergleich', icon: 'grid', words: 'unterschied diff stand vergleichen version', run: 'project.settings' },
  { label: 'Alles wie im Spiel', note: 'Änderungen einzeln oder ganz zurücknehmen', icon: 'undo', words: 'zurücksetzen original reset verwerfen', run: 'project.settings' },
  { label: 'Ins Spiel übernehmen', note: 'Projekt prüfen und einspielen', icon: 'export', words: 'veröffentlichen einspielen export build publish fertigstellen', run: 'project.settings' },
];
/** Meldet die Wege bei der Suche an; was es in dieser Fassung nicht gibt, fehlt. */
export function everyday(ctx: Ctx): void {
  searchSources.set('everyday', () => WAYS.flatMap((w): SearchItem[] => { const cmd = w.run ? ctx.commands.get(w.run) : undefined; if (w.run ? !cmd : !ctx.dock.has(w.open!)) return []; return [{ label: w.label, note: w.note, icon: w.icon, words: w.words, lead: 5, run: () => { if (w.run) { void ctx.commands.run(w.run, ...(w.args ?? [])).catch((e) => ctx.dialogs.toast(e.message, 'bad')); return; } ctx.dock.open(w.open!); if (w.tab) document.querySelector<HTMLElement>(`[data-panel="${w.open}"] [data-tab="${w.tab}"]`)?.click(); } }]; }));
}
