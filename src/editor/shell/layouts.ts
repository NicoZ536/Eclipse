import type { Ctx } from '../core/module';
import * as L from '../core/layout';
import type { MenuItem } from '../ui/menu';
import { LINE } from '../ui/menu';

const KEY = 'eclipse-editor-fenster';
/** Vorlagen; Fenster, deren Modul fehlt, fallen beim Prüfen heraus. */
const side = (...extra: string[]) => L.tabs(['inspector', ...extra, 'history'], 'right'), mid = L.tabs(['viewport'], 'center');
const PRESETS: Record<string, { label: string; layout: L.Layout }> = {
  scene: { label: 'Szene', layout: { root: L.split('row', [0.18, 0.6, 0.22], L.tabs(['hierarchy'], 'left'), L.split('col', [0.7, 0.3], mid, L.tabs(['console', 'assets'], 'bottom')), side()), floats: [] } },
  world: { label: 'Welt', layout: { root: L.split('row', [0.2, 0.58, 0.22], L.tabs(['world', 'hierarchy'], 'left'), L.split('col', [0.74, 0.26], mid, L.tabs(['assets', 'console'], 'bottom')), side('materials')), floats: [] } },
  motion: { label: 'Animation und Film', layout: { root: L.split('row', [0.16, 0.62, 0.22], L.tabs(['hierarchy'], 'left'), L.split('col', [0.55, 0.45], mid, L.tabs(['animation', 'cutscene'], 'bottom')), side()), floats: [] } },
  logic: { label: 'Verhalten', layout: { root: L.split('row', [0.18, 0.56, 0.26], L.tabs(['hierarchy'], 'left'), L.split('col', [0.55, 0.45], mid, L.tabs(['scripting', 'console'], 'bottom')), L.tabs(['ai', 'gameplay', 'physics', 'inspector'], 'right')), floats: [] } },
  analyse: { label: 'Untersuchen', layout: { root: L.split('row', [0.76, 0.24], L.split('col', [0.55, 0.45], mid, L.tabs(['profiler', 'network', 'recorder', 'console', 'tests'], 'bottom')), L.tabs(['inspector', 'history'], 'right')), floats: [] } },
};
/** Fensteranordnung: Vorlagen, eigene Anordnungen, und die letzte kommt beim nächsten Öffnen wieder. */
export class Layouts {
  private own: { id: string; name: string }[] = []; private timer = 0;
  constructor(private ctx: Ctx) {}
  start() {
    const { dock } = this.ctx; let raw: unknown = null; try { raw = JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { /* unlesbar: Vorlage nehmen */ } const last = this.sound(raw); if (last && L.isOpen(last, 'viewport')) dock.use(last); else this.preset('scene');
    dock.changed.add(() => { clearTimeout(this.timer); this.timer = window.setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(dock.layout)); } catch { /* Speicher voll: Die Anordnung gilt nur bis zum Schließen */ } }, 300); }); void this.refresh();
  }
  private sound(raw: unknown) { return L.sound(raw, (id) => this.ctx.dock.has(id)); }
  preset(id: string) { const l = this.sound(structuredClone(PRESETS[id]!.layout)); if (l) this.ctx.dock.use(l); }
  private async refresh() { this.own = (await this.ctx.docs.list('layout').catch(() => [])).map((d) => ({ id: d.id, name: d.name })); }
  async saveAs() { const { dialogs, docs, dock } = this.ctx, name = await dialogs.prompt({ title: 'Fensteranordnung speichern', label: 'Name', ok: 'Speichern' }); if (!name) return; const old = this.own.find((o) => o.name === name); await docs.save(old?.id ?? `layout-${Date.now().toString(36)}`, 'layout', name, dock.layout, { force: true }); await this.refresh(); dialogs.toast('Anordnung gespeichert', 'good'); }
  menu(): MenuItem[] {
    const { dock, docs, dialogs } = this.ctx; return [...Object.entries(PRESETS).map(([id, p]) => ({ label: p.label, icon: 'layout', run: () => this.preset(id) })), ...(this.own.length ? [LINE] : []), ...this.own.map((o) => ({ label: o.name, items: [{ label: 'Anwenden', icon: 'check', run: async () => { const d = await docs.read(o.id), l = d && this.sound(d.body); if (l) dock.use(l); else dialogs.toast('Diese Anordnung passt nicht mehr.', 'bad'); } }, { label: 'Löschen', icon: 'trash', danger: true, run: async () => { await docs.remove(o.id); await this.refresh(); } }] })), LINE, { label: 'Speichern unter …', run: () => void this.saveAs() }];
  }
}
