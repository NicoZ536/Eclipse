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
  logic: { label: 'Verhalten', layout: { root: L.split('row', [0.18, 0.56, 0.26], L.tabs(['hierarchy'], 'left'), L.split('col', [0.55, 0.45], mid, L.tabs(['scripting', 'console'], 'bottom')), L.tabs(['ai', 'gameplay', 'physics', 'inspector'], 'right')), floats: [] } },
  game: { label: 'Eigenes Spiel', own: true, layout: { root: L.split('row', [0.72, 0.28], L.tabs(['game', 'game.menus', 'scripting', 'game.texts'], 'center'), L.tabs(['game.thing', 'game.rules', 'game.controls', 'game.export', 'history'], 'right')), floats: [] } },
  analyse: { label: 'Untersuchen', layout: { root: L.split('row', [0.76, 0.24], L.split('col', [0.55, 0.45], mid, L.tabs(['profiler', 'network', 'recorder', 'console', 'tests'], 'bottom')), L.tabs(['inspector', 'history'], 'right')), floats: [] } },
};
/** Fensteranordnung: Vorlagen, eigene Anordnungen, und die letzte kommt beim nächsten Öffnen wieder. */
export class Layouts {
  private own: { id: string; name: string }[] = []; /** zuletzt gewählte Vorlage */ current = ''; /** Anordnung vor dem letzten Wechsel, damit keiner etwas kostet */ private before: { layout: L.Layout; current: string } | null = null; private timer = 0;
  constructor(private ctx: Ctx) {}
  start() {
    const { dock } = this.ctx; let raw: unknown = null; try { raw = JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { /* unlesbar: Vorlage nehmen */ } const last = this.sound(raw); if (last && L.isOpen(last, 'viewport')) dock.use(last); else this.preset('scene');
    dock.changed.add(() => { clearTimeout(this.timer); this.timer = window.setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(dock.layout)); } catch { /* Speicher voll: Die Anordnung gilt nur bis zum Schließen */ } }, 300); }); addEventListener('pagehide', () => { try { localStorage.setItem(KEY, JSON.stringify(dock.layout)); } catch { /* wie oben */ } }); void this.refresh();
  }
  private sound(raw: unknown) { return L.sound(raw, (id) => this.ctx.dock.has(id)); }
  /** Ausgangszustand, passend zu dem, was offen ist */ get home() { return this.ctx.dock.only ? 'game' : 'scene'; }
  preset(id: string) { const l = this.sound(structuredClone(PRESETS[id]!.layout)); if (l) this.use(l, id); }
  private use(l: L.Layout, current = '') { this.before = { layout: structuredClone(this.ctx.dock.layout), current: this.current }; this.current = current; this.ctx.dock.use(l); }
  get canReturn() { return !!this.before; } /** Zurück zur Anordnung vor dem letzten Wechsel */ back() { const b = this.before, l = b && this.sound(b.layout); if (l) this.use(l, b!.current); }
  private async refresh() { this.own = (await this.ctx.docs.list('layout').catch(() => [])).map((d) => ({ id: d.id, name: d.name })); }
  async saveAs() { const { dialogs, docs, dock } = this.ctx, name = await dialogs.prompt({ title: 'Fensteranordnung speichern', label: 'Name', ok: 'Speichern' }); if (!name) return; const old = this.own.find((o) => o.name === name); await docs.save(old?.id ?? `layout-${Date.now().toString(36)}`, 'layout', name, dock.layout, { force: true }); await this.refresh(); dialogs.toast('Anordnung gespeichert', 'good'); }
  menu(): MenuItem[] {
    const { docs, dialogs } = this.ctx; return [...Object.entries(PRESETS).filter(([, p]) => !!p.own === !!this.ctx.dock.only).map(([id, p]) => ({ label: p.label, icon: 'layout', checked: this.current === id, run: () => this.preset(id) })), ...(this.own.length ? [LINE] : []), ...this.own.map((o) => ({ label: o.name, items: [{ label: 'Anwenden', icon: 'check', run: async () => { const d = await docs.read(o.id), l = d && this.sound(d.body); if (l) this.use(l); else dialogs.toast('Diese Anordnung passt nicht mehr.', 'bad'); } }, { label: 'Löschen', icon: 'trash', danger: true, run: async () => { if (!(await dialogs.confirm({ title: `„${o.name}“ löschen?`, text: 'Die gespeicherte Anordnung verschwindet. Deine Fenster bleiben, wie sie gerade stehen.', ok: 'Löschen', danger: true }))) return; await docs.remove(o.id); await this.refresh(); } }] })), LINE, { label: 'Vorherige Anordnung', icon: 'undo', disabled: !this.canReturn, run: () => this.back() }, { label: 'Zurücksetzen', icon: 'reload', hint: 'Anordnung wie beim ersten Start', run: () => this.preset('scene') }, LINE, { label: 'Speichern unter …', run: () => void this.saveAs() }];
  }
}
