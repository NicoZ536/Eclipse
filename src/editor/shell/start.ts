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
    this.coach = new Coach(ctx); this.coach.ended.add((g) => { if (g.id === TOUR.id && !prefs.now.toured) prefs.set({ toured: true }); });
    searchSources.set('ways', () => WAYS.map((w) => ({ label: w.title, note: `Anleitung · ${w.note}`, icon: w.icon, words: w.words, lead: 3.5, run: () => this.go(w) })));
    // Beginnt eine Szene, will man sie sehen: Die Startseite macht dem Bild Platz, und die Begrüßung drängt sich nicht weiter auf.
    ctx.game.on('world', (w) => { if (!w) return; if (document.querySelector('[data-panel=start]')?.isConnected && this.coach.running === null) ctx.dock.open('viewport'); else if (this.coach.running === TOUR.id && this.coach.step === 0) { this.coach.stop(); ctx.dock.open('viewport'); } });
  }
  /** Erster Blick nach dem Öffnen des Editors */
  greet() { if (prefs.now.welcome) this.ctx.dock.open('start'); if (!prefs.now.toured) void this.coach.start(TOUR).then(() => this.yield()); }
  /** Wer statt des Rundgangs gleich etwas anderes tut, will ihn nicht: Die Begrüßung geht ihm aus dem Weg. */
  private yield() {
    const { dock, commands } = this.ctx, off = () => { removeEventListener('pointerdown', away, true); dock.changed.delete(other); commands.heard.delete(other); this.coach.ended.delete(off); }, other = () => { if (this.coach.running === TOUR.id && this.coach.step === 0) this.coach.stop(); else off(); }, away = (e: Event) => { if (!(e.target as Element).closest?.('.ed-coach')) other(); };
    addEventListener('pointerdown', away, true); dock.changed.add(other); commands.heard.add(other); this.coach.ended.add(off);
  }
  tour() { void this.coach.start(TOUR); }
  async go(w: Way) { try { this.coach.stop(); if (this.layouts.current !== w.layout) this.layouts.preset(w.layout); this.ctx.dock.open('viewport'); await this.coach.start(w); } catch (e) { this.ctx.log('error', e instanceof Error ? e.message : String(e), e); } }

  readonly commands = (): Command[] => [
    { id: 'help.start', title: 'Startseite', group: 'Hilfe', key: 'F1', always: true, run: () => { this.ctx.game.mode = 'edit'; this.ctx.dock.open('start'); } }, { id: 'help.tour', title: 'Rundgang durch den Editor', group: 'Hilfe', run: () => this.tour() },
    { id: 'help.way', title: 'Anleitung öffnen', group: 'Hilfe', args: [{ name: 'weg', type: 'string', options: WAYS.map((w) => w.id), strict: true }], run: (id: string) => { void this.go(WAYS.find((w) => w.id === id)!); } },
  ];
  panel(): PanelDef {
    const { ctx } = this, run = (id: string, ...a: unknown[]) => () => void ctx.commands.run(id, ...a).catch((e) => ctx.log('error', e.message)), card = (w: Way) => h('button.st-way', { type: 'button', 'data-way': w.id, onclick: () => void this.go(w) }, icon(w.icon), h('div', h('b', w.title), h('small', w.note)));
    return { id: 'start', title: 'Startseite', icon: 'info', group: 'project', home: 'center', mount: (host, view) => {
      const show = h<HTMLInputElement>('input', { type: 'checkbox', onchange: () => prefs.set({ welcome: show.checked }) }), recent = h('ul.st-list'), when = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' }), row = (sign: string, label: string, note: string, act: () => void) => h('li', h('button', { type: 'button', onclick: act }, icon(sign), h('span', label), note ? h('small', note) : null));
      host.append(h('div.ed-start-page', h('div',
        h('div.st-top', h('div', h('h1', 'Was möchtest du tun?'), h('p', 'Wähle eine Aufgabe: Der Editor öffnet das passende Werkzeug und zeigt dir die ersten Schritte.')), button('Rundgang, 2 Minuten', () => this.tour(), { icon: 'play' })),
        h('div.st-ways', ...WAYS.filter((w) => w.main).map(card)), h('div.st-ways.more', ...WAYS.filter((w) => !w.main).map(card)),
        h('button.st-find', { type: 'button', onclick: run('editor.search') }, icon('search'), h('span', 'Oder suche: Gegner, Gegenstand, Befehl, Fenster …'), h('kbd', 'Strg+P')),
        h('div.st-cols', h('section', h('h2', 'Szene'), h('ul.st-list', row('play', 'Szene starten …', 'Gebiet, Auftrag, Schwierigkeit', run('scene.choose')), row('world', 'Zuflucht öffnen', '', run('scene.hub')), row('plus', 'Neue leere Karte …', '', run('map.new')))), h('section', h('h2', 'Projekt'), recent)),
        h('label.st-foot', show, 'Beim Öffnen des Editors zeigen'))));
      const draw = async () => {
        show.checked = prefs.now.welcome; const l = await ctx.docs.list('project').catch(() => []), fresh = row('plus', 'Neues Projekt', '', run('project.new'));
        clear(recent, ...l.filter((d) => d.id !== ctx.project.id).slice(0, 4).map((d) => row('open', d.name, when.format(d.savedAt), run('project.openOne', d.id))), l.length > 5 ? row('more', 'Alle Projekte …', '', run('project.open')) : null, ctx.project.savedAt || ctx.project.dirty ? fresh : null, row('import', 'Projekt aus Datei laden …', '', run('project.import')));
      };
      view.onVisible((on) => { if (on) void draw(); }); view.tidy.add(ctx.project.bus.on('state', () => { if (view.visible) void draw(); }));
    } };
  }
}
