import type { Ctx, PanelDef } from '../core/module';
import { prefs } from '../core/prefs';
import { searchSources } from '../core/search';
import type { Command } from '../core/commands';
import { button, clear, h } from '../ui/dom';
import { icon } from '../ui/icons';
import { Coach } from './coach';
import type { Layouts } from './layouts';
import { TOUR, WAYS, type Way } from './ways';

/** Startseite, Rundgang und fertige Wege. Alles davon ist jederzeit über das Menü „Hilfe“, F1 und die Suche wieder da. */
export class Welcome {
  readonly coach: Coach;
  constructor(private ctx: Ctx, private layouts: Layouts) {
    this.coach = new Coach(ctx); this.coach.ended.add((g) => { if (g.id === TOUR.id) this.seen(); });
    searchSources.set('ways', () => WAYS.map((w) => ({ label: w.title, note: `Anleitung · ${w.note}`, icon: w.icon, words: w.words, lead: 3.5, run: () => this.go(w) })));
    // Die Startseite macht dem Bild Platz, sobald dort etwas geschieht: Eine Szene beginnt, oder ein Werkzeug öffnet sich, das im Bild arbeitet.
    const makeRoom = () => { if (document.querySelector('[data-panel=start]')?.isConnected && ctx.dock.has('viewport')) ctx.dock.open('viewport'); }; ctx.game.on('world', (w) => { if (w) makeRoom(); }); ctx.dock.opened.add((d) => { if (d.home !== 'center') makeRoom(); });
  }
  /** Erster Blick nach dem Öffnen des Editors. `editor.html?ruhig` öffnet ohne Startseite, für Browserläufe. */
  greet() { if (prefs.now.welcome && !new URLSearchParams(location.search).has('ruhig')) this.ctx.dock.open('start'); }
  private seen() { if (!prefs.now.toured) prefs.set({ toured: true }); }
  tour() { void this.coach.start(TOUR); }
  async go(w: Way) { try { this.coach.stop(); if (!this.ctx.dock.has('viewport')) throw new Error('Diese Anleitung gehört zu Eclipse. Öffne dafür ein Projekt, das Eclipse ändert.'); if (this.layouts.current !== w.layout) this.layouts.preset(w.layout); this.ctx.dock.open('viewport'); await this.coach.start(w); } catch (e) { this.ctx.log('error', e instanceof Error ? e.message : String(e), e); } }

  readonly commands = (): Command[] => [
    { id: 'help.start', title: 'Startseite', group: 'Hilfe', key: 'F1', always: true, run: () => { this.ctx.game.mode = 'edit'; this.ctx.dock.open('start'); } }, { id: 'help.tour', title: 'Rundgang durch den Editor', group: 'Hilfe', run: () => this.tour() },
    { id: 'help.way', title: 'Anleitung öffnen', group: 'Hilfe', args: [{ name: 'weg', type: 'string', options: WAYS.map((w) => w.id), strict: true }], run: (id: string) => { void this.go(WAYS.find((w) => w.id === id)!); } },
  ];
  panel(): PanelDef {
    const { ctx } = this, run = (id: string, ...a: unknown[]) => () => void ctx.commands.run(id, ...a).catch((e) => ctx.log('error', e.message)), card = (w: Way) => h('button.st-way', { type: 'button', 'data-way': w.id, onclick: () => void this.go(w) }, icon(w.icon), h('div', h('b', w.title), h('small', w.note)));
    const own = (id: string, sign: string, title: string, note: string, ...a: unknown[]) => h('button.st-way', { type: 'button', 'data-own': a[0] ?? id, onclick: run(id, ...a) }, icon(sign), h('div', h('b', title), h('small', note))), ways = h('div.st-ways', ...WAYS.filter((w) => w.main).map(card)), more = h('div.st-ways.more', ...WAYS.filter((w) => !w.main).map(card));
    return { id: 'start', title: 'Startseite', icon: 'info', group: 'project', home: 'center', mount: (host, view) => {
      const show = h<HTMLInputElement>('input', { type: 'checkbox', onchange: () => prefs.set({ welcome: show.checked }) }), recent = h('ul.st-list'), when = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' }), row = (sign: string, label: string, note: string, act: () => void) => h('li', h('button', { type: 'button', onclick: act }, icon(sign), h('span', label), note ? h('small', note) : null));
      const hello = h('section.st-hello', h('div', h('b', 'Willkommen im Editor'), h('p', 'Hier änderst du das echte Spiel, während es läuft. Ein kurzer Rundgang zeigt dir das Wichtigste. Alles läuft in einem Sandkasten: Kaputt machen kannst du nichts.')), h('div.st-row', button('Überspringen', () => this.seen()), button('Rundgang starten', () => this.tour(), { primary: true, icon: 'play' }))), greet = () => { hello.hidden = prefs.now.toured; tour.hidden = !prefs.now.toured; }, tour = button('Rundgang, 2 Minuten', () => this.tour(), { icon: 'play' }); greet(); view.tidy.add(prefs.bus.on('change', greet));
      host.append(h('div.ed-start-page', h('div',
        hello, h('div.st-top', h('div', h('h1', 'Was möchtest du tun?'), h('p', 'Wähle eine Aufgabe: Der Editor öffnet das passende Werkzeug und zeigt dir die ersten Schritte.')), tour),
        ways,
        h('div.st-own', own('game.new', 'plus', 'Eigenes Spiel bauen …', 'Ein ganz anderes Spiel, ohne Programmieren: leer beginnen oder eine spielbare Vorlage umbauen'), h('div.st-ownmore', own('game.playAll', 'play', 'Spielen', 'Von Anfang an, wie ein Spieler es sieht'), own('window.open', 'ui', 'Menüs bauen', 'Titelbild, Anzeigen, Knöpfe und Fenster', 'game.menus'), own('window.open', 'gameplay', 'Regeln und Figur', 'Leben, Punkte, Zeit, Gewinnen und Verlieren', 'game.rules'), own('window.open', 'camera', 'Steuerung und Kamera', 'Tasten, Touch, Gamepad, Blickwinkel', 'game.controls'), own('window.open', 'export', 'Spiel ausgeben', 'Als ZIP für jede einfache Webseite', 'game.export'), own('game.leave', 'back', 'Zurück zu Eclipse', 'Dieses Spiel schließen; gespeichert findest du es unter „Projekt öffnen“'))),
        more,
        h('button.st-find', { type: 'button', onclick: run('editor.search') }, icon('search'), h('span', 'Oder suche: Gegner, Gegenstand, Befehl, Fenster …'), h('kbd', 'Strg+P')),
        h('div.st-cols', h('section', h('h2', 'Szene'), h('ul.st-list', row('play', 'Szene starten …', 'Gebiet, Auftrag, Schwierigkeit', run('scene.choose')), row('world', 'Zuflucht öffnen', '', run('scene.hub')), row('plus', 'Neue leere Karte …', '', run('map.new')), row('cube', 'Gegenstand bearbeiten …', 'Werkstatt, ohne Spiel', run('workshop.choose')), row('plus', 'Neuer Gegenstand …', '', run('workshop.new')))), h('section', h('h2', 'Projekt'), recent)),
        h('label.st-foot', show, 'Beim Öffnen des Editors zeigen'))));
      const draw = async () => {
        show.checked = prefs.now.welcome; const l = await ctx.docs.list('project').catch(() => []), fresh = row('plus', 'Neues Projekt', '', run('project.new'));
        clear(recent, ...l.filter((d) => d.id !== ctx.project.id).slice(0, 4).map((d) => row('open', d.name, when.format(d.savedAt), run('project.openOne', d.id))), l.length > 5 ? row('more', 'Alle Projekte …', '', run('project.open')) : null, ctx.project.savedAt || ctx.project.dirty ? fresh : null, row('import', 'Projekt aus Datei laden …', '', run('project.import')));
      };
      view.onVisible((on) => { if (on) void draw(); }); view.tidy.add(ctx.project.bus.on('state', () => { if (view.visible) void draw(); }));
    } };
  }
}
