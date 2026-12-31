import type { Ctx } from '../core/module';
import * as L from '../core/layout';
import type { MenuItem } from '../ui/menu';
import { LINE } from '../ui/menu';

const KEY = 'eclipse-editor-fenster';
/** Vorlagen; Fenster, deren Modul fehlt, fallen beim Prüfen heraus. */
const side = (...extra: string[]) => L.tabs(['inspector', ...extra, 'history'], 'right'), mid = L.tabs(['viewport'], 'center');
export const PRESETS: Record<string, { label: string; layout: L.Layout; /** nur für eigene Spiele */ own?: true }> = {
  scene: { label: 'Szene', layout: { root: L.split('row', [0.18, 0.6, 0.22], L.tabs(['hierarchy'], 'left'), L.split('col', [0.7, 0.3], mid, L.tabs(['console', 'assets'], 'bottom')), side()), floats: [] } },
  world: { label: 'Welt', layout: { root: L.split('row', [0.2, 0.58, 0.22], L.tabs(['world', 'hierarchy'], 'left'), L.split('col', [0.74, 0.26], mid, L.tabs(['assets', 'console'], 'bottom')), side('materials')), floats: [] } },
  motion: { label: 'Animation und Film', layout: { root: L.split('row', [0.16, 0.62, 0.22], L.tabs(['hierarchy'], 'left'), L.split('col', [0.55, 0.45], mid, L.tabs(['animation', 'cutscene'], 'bottom')), side()), floats: [] } },
  effects: { label: 'Effekte', layout: { root: L.split('row', [0.19, 0.55, 0.26], L.tabs(['effects', 'hierarchy'], 'left'), L.split('col', [0.62, 0.38], mid, L.tabs(['effects.layers', 'console'], 'bottom')), L.tabs(['effects.values', 'inspector', 'history'], 'right')), floats: [] } },
  workshop: { label: 'Werkstatt', layout: { root: L.split('row', [0.2, 0.55, 0.25], L.tabs(['workshop'], 'left'), mid, L.tabs(['workshop.cards', 'history'], 'right')), floats: [] } },
  logic: { label: 'Verhalten', layout: { root: L.split('row', [0.18, 0.56, 0.26], L.tabs(['hierarchy'], 'left'), L.split('col', [0.55, 0.45], mid, L.tabs(['scripting', 'console'], 'bottom')), L.tabs(['ai', 'gameplay', 'physics', 'inspector'], 'right')), floats: [] } },
  game: { label: 'Eigenes Spiel', own: true, layout: { root: L.split('row', [0.72, 0.28], L.tabs(['game', 'game.menus', 'scripting', 'game.motions', 'game.texts'], 'center'), L.tabs(['game.thing', 'game.rules', 'game.controls', 'game.export', 'history'], 'right')), floats: [] } },
  story: { label: 'Geschichte und Gebiete', layout: { root: L.split('col', [0.82, 0.18], L.tabs(['story', 'viewport'], 'center'), L.tabs(['console', 'history', 'inspector'], 'bottom')), floats: [] } },
  forge: { label: 'Kampf und Figuren', layout: { root: L.split('row', [0.42, 0.58], mid, L.tabs(['forge', 'inspector', 'history'], 'right')), floats: [] } },
  analyse: { label: 'Untersuchen', layout: { root: L.split('row', [0.76, 0.24], L.split('col', [0.55, 0.45], mid, L.tabs(['profiler', 'network', 'recorder', 'console', 'tests'], 'bottom')), L.tabs(['inspector', 'history'], 'right')), floats: [] } },
};
/** Fensteranordnung: Vorlagen, eigene Anordnungen, und die letzte kommt beim nächsten Öffnen wieder. */
export class Layouts {
  private own: { id: string; name: string }[] = []; /** zuletzt gewählte Vorlage */ current = ''; /** Anordnung vor dem letzten Wechsel, damit keiner etwas kostet */ private before: { layout: L.Layout; current: string } | null = null; private timer = 0;
  /** Anordnung, die nach einem Film wiederkommt. Solange sie wartet, bleibt sie auch die gespeicherte: Wer mitten im Film neu lädt, findet seine Fenster wieder. */ private held: { layout: L.Layout; big: string | null } | null = null;
  constructor(private ctx: Ctx) { ctx.arrange = (l, without) => this.lend(l, without); }
  private lend(to: L.Layout | null, without?: string) {
    const { dock } = this.ctx; if (to) { const l = this.sound(to); if (!l) return; this.held ??= { layout: structuredClone(dock.layout), big: dock.big }; dock.use(l); return; }
    const h = this.held; if (!h) return; this.held = null; const l = this.sound(without ? L.tidy(L.without(h.layout, without)) : h.layout); if (l) dock.use(l); if (h.big && L.isOpen(dock.layout, h.big)) dock.maximize(h.big);
  }
  start() {
    const { dock } = this.ctx; let raw: unknown = null; try { raw = JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { /* unlesbar: Vorlage nehmen */ } const last = this.sound(raw); if (last && L.isOpen(last, 'viewport')) dock.use(last); else this.preset('scene');
    const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(this.held?.layout ?? dock.layout)); } catch { /* Speicher voll: Die Anordnung gilt nur bis zum Schließen */ } }; dock.changed.add(() => { clearTimeout(this.timer); this.timer = window.setTimeout(keep, 300); }); addEventListener('pagehide', keep); void this.refresh();
  }
  private sound(raw: unknown) { return L.sound(raw, (id) => this.ctx.dock.has(id)); }
  /** Ausgangszustand, passend zu dem, was offen ist */ get home() { return this.ctx.dock.only ? 'game' : 'scene'; }
  preset(id: string) { const l = this.sound(structuredClone(PRESETS[id]!.layout)); if (l) this.use(l, id); }
  private use(l: L.Layout, current = '') { /* Wer mitten im Film selbst eine Anordnung wählt, behält sie */ this.held = null; this.before = { layout: structuredClone(this.ctx.dock.layout), current: this.current }; this.current = current; this.ctx.dock.use(l); }
  get canReturn() { return !!this.before; } /** Zurück zur Anordnung vor dem letzten Wechsel */ back() { const b = this.before, l = b && this.sound(b.layout); if (l) this.use(l, b!.current); }
  private async refresh() { this.own = (await this.ctx.docs.list('layout').catch(() => [])).map((d) => ({ id: d.id, name: d.name })); }
  async saveAs() { const { dialogs, docs, dock } = this.ctx, name = await dialogs.prompt({ title: 'Fensteranordnung speichern', label: 'Name', ok: 'Speichern' }); if (!name) return; const old = this.own.find((o) => o.name === name); await docs.save(old?.id ?? `layout-${Date.now().toString(36)}`, 'layout', name, dock.layout, { force: true }); await this.refresh(); dialogs.toast('Anordnung gespeichert', 'good'); }
  menu(): MenuItem[] {
    const { docs, dialogs } = this.ctx; return [...Object.entries(PRESETS).filter(([, p]) => !!p.own === !!this.ctx.dock.only).map(([id, p]) => ({ label: p.label, icon: 'layout', checked: this.current === id, run: () => this.preset(id) })), ...(this.own.length ? [LINE] : []), ...this.own.map((o) => ({ label: o.name, items: [{ label: 'Anwenden', icon: 'check', run: async () => { const d = await docs.read(o.id), l = d && this.sound(d.body); if (l) this.use(l); else dialogs.toast('Diese Anordnung passt nicht mehr.', 'bad'); } }, { label: 'Löschen', icon: 'trash', danger: true, run: async () => { if (!(await dialogs.confirm({ title: `„${o.name}“ löschen?`, text: 'Die gespeicherte Anordnung verschwindet. Deine Fenster bleiben, wie sie gerade stehen.', ok: 'Löschen', danger: true }))) return; await docs.remove(o.id); await this.refresh(); } }] })), LINE, { label: 'Vorherige Anordnung', icon: 'undo', disabled: !this.canReturn, run: () => this.back() }, { label: 'Zurücksetzen', icon: 'reload', hint: 'Anordnung wie beim ersten Start', run: () => this.preset('scene') }, LINE, { label: 'Speichern unter …', run: () => void this.saveAs() }];
  }
}
