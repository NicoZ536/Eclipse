import type { Ctx, PanelView } from '../../core/module';
import type { Section } from '../../core/project';
import type { ViewPointer } from '../../game/view';
import { numberInput } from '../../ui/controls';
import { button, clear, h, iconButton } from '../../ui/dom';
import { keysOf, sceneKey } from '../../../pack/shape/scene';
import { type TerrainData, at, brush, cellOf, fillOf, groundOf, inside, region } from '../../../pack/shape/terrain';
import type { ScenePart } from '../scene/game';
import { noScene } from './empty';
import { FILLS, GROUNDS } from '../scene/names';
import { createAt } from '../scene/create';
import { type Store, split } from '../scene/store';

/** Was der Pinsel aufträgt: Bodenart (macht begehbar), Füllung (macht fest), nur begehbar, Original */
export type Paint = { kind: 'ground'; id: number } | { kind: 'fill'; id: number } | { kind: 'open' } | { kind: 'origin' } | { kind: 'area'; id: keyof typeof AREAS };
/** Bereiche, die man im Bild aufzieht */ const AREAS = { trigger: { name: 'Auslöser', color: '#7fe08a', hint: 'Lässt beim Betreten etwas geschehen' }, collider: { name: 'Kollision', color: '#ff8f7a', hint: 'Unsichtbare Sperre' }, spawn: { name: 'Gegner', color: '#ffb060', hint: 'Spawnpunkt, der im Bereich streut' } } as const;
type Form = 'round' | 'square' | 'bucket' | 'box';

export class Ground {
  paint: Paint | null = null; form: Form = 'round'; radius = 2; taken: () => void = () => {}; readonly changed = new Set<() => void>(); private busy = false; private stroke = new Map<string, number | null>(); private from: { x: number; z: number } | null = null; private last: { x: number; z: number } | null = null;
  constructor(private ctx: Ctx, private store: Store, readonly section: Section<TerrainData>) { ctx.game.bus.on('gone', () => { this.busy = false; }); section.watch(() => { for (const f of this.changed) f(); }); }
  private get part() { return this.ctx.game.need().part<ScenePart>('scene'); }
  get active() { return this.busy; }
  private tell() { for (const f of this.changed) f(); this.ctx.refreshTools?.(); }
  colors(): string[] { const t = this.ctx.game.kit?.part<ScenePart>('scene').theme() as { ground?: string[][] } | null; return GROUNDS.map((_, i) => t?.ground?.[i]?.[1] ?? '#888888'); }
  start(p: Paint | null = this.paint, form: Form = this.form) {
    this.store.need(); this.taken(); this.paint = p; this.form = form; if (!p) return this.tell(); this.busy = true; this.ctx.game.mode = 'edit'; const color = p.kind === 'area' ? AREAS[p.id].color : p.kind === 'ground' ? '#7fe08a' : p.kind === 'fill' ? '#ff9a6a' : '#8fd0ff';
    this.part.brush.host = { radius: () => (this.shape === 'bucket' || this.shape === 'box' ? 0.5 : this.radius), square: () => this.shape === 'square' || this.shape === 'box', color: () => color, cells: true, down: (q) => this.down(q), move: (q) => this.move(q), up: () => this.up(), cancel: () => { this.stroke.clear(); this.show(); } }; this.tell();
  }
  stop() { if (!this.busy) return; this.busy = false; const k = this.ctx.game.kit; if (k) k.part<ScenePart>('scene').brush.host = null; this.tell(); }

  /** Bereiche zieht man immer als Rechteck auf */ private get shape(): Form { return this.paint?.kind === 'area' ? 'box' : this.form; }
  private down(p: ViewPointer) { this.stroke.clear(); this.from = p.ground; this.last = null; if (p.alt && p.ground) return; if (this.shape === 'bucket' && p.ground) { const b = this.store.need(), x = Math.floor(p.ground.x), z = Math.floor(p.ground.z); if (!inside(b, x, z)) return; this.dab(region(b.w, b.h, x, z, (i) => { const c = this.part.cell(i % b.w, Math.floor(i / b.w))!; return cellOf(c.fill ? 0 : c.ground, c.fill); })); } else this.move(p); }
  private move(p: ViewPointer) {
    const g = p.ground; if (!g || this.shape === 'bucket') return; if (this.shape === 'box') { const a = this.from ?? g; this.last = g; const l: [number, number][] = []; for (let z = Math.floor(Math.min(a.z, g.z)); z <= Math.floor(Math.max(a.z, g.z)); z++) for (let x = Math.floor(Math.min(a.x, g.x)); x <= Math.floor(Math.max(a.x, g.x)); x++) l.push([x, z]); this.stroke.clear(); this.dab(l.slice(0, 12000)); return; }
    // Schnelle Züge lassen keine Lücken
    const a = this.last ?? g, d = Math.hypot(g.x - a.x, g.z - a.z), n = Math.max(1, Math.ceil(d / Math.max(0.5, this.radius * 0.5))), l: [number, number][] = []; for (let i = this.last ? 1 : n; i <= n; i++) l.push(...brush(a.x + ((g.x - a.x) * i) / n, a.z + ((g.z - a.z) * i) / n, this.radius, this.form === 'square')); this.last = g; this.dab(l);
  }
  private dab(l: readonly [number, number][]) {
    const b = this.store.need(), p = this.paint!; for (const [x, z] of l) { if (!inside(b, x, z)) continue; const k = at(x, z); if (this.stroke.has(k)) continue; const c = this.part.cell(x, z)!; this.stroke.set(k, p.kind === 'ground' ? cellOf(p.id, 0) : p.kind === 'fill' ? cellOf(c.ground, p.id) : p.kind === 'open' ? cellOf(c.fill === 5 ? 4 : c.ground, 0) : null); } this.show();
  }
  /** Bis der Boden neu gezeichnet ist, liegen die gemalten Zellen farbig darüber */
  private show() { const colors = this.colors(); this.part.brush.cells([...this.stroke].map(([k, v]) => { const [x, z] = k.split(',').map(Number) as [number, number]; return [x, z, this.paint?.kind === 'area' ? AREAS[this.paint.id].color : v === null ? '#8fd0ff' : fillOf(v) ? FILLS.find((f) => f.id === fillOf(v))!.color : colors[groundOf(v)]!] as const; })); }
  private up() {
    if (this.paint?.kind === 'area') return this.area(this.paint.id); const l = [...this.stroke]; if (!l.length) return; const b = this.store.need(), spec = b.spec, key = sceneKey(spec, this.store.scope === 'seed'), all = keysOf(spec), { part } = this, p = this.paint!, name = p.kind === 'ground' ? `${GROUNDS[p.id]} malen` : p.kind === 'fill' ? `${FILLS.find((f) => f.id === p.id)!.name} malen` : p.kind === 'open' ? 'Begehbar machen' : 'Gelände wiederherstellen';
    this.section.edit(name, (d) => { for (const [k, v] of l) { const [x, z] = k.split(',').map(Number) as [number, number], o = part.origin(x, z)!; for (const q of all) if (d.scenes[q]) delete d.scenes[q]![k]; if (v !== null && v !== cellOf(o.ground, o.fill)) (d.scenes[key] ??= {})[k] = v; } for (const q of Object.keys(d.scenes)) if (!Object.keys(d.scenes[q]!).length) delete d.scenes[q]; });
    this.stroke.clear(); const wait = part.redraw.builds; const off = this.ctx.game.on('frame', () => { if (part.redraw.builds !== wait || !part.redraw.working) { off(); if (!this.stroke.size) this.show(); } });
  }
  private area(kind: 'trigger' | 'collider' | 'spawn') {
    const a = this.from, b = this.last ?? a; this.stroke.clear(); this.show(); if (!a || !b) return; const w = Math.max(1, Math.abs(b.x - a.x)), d = Math.max(1, Math.abs(b.z - a.z)), tiny = Math.hypot(b.x - a.x, b.z - a.z) < 1; let ref = '';
    this.store.together(`${AREAS[kind].name}: Bereich aufziehen`, () => { ref = createAt(this.store, kind, [(a.x + b.x) / 2, 0, (a.z + b.z) / 2], kind === 'spawn' ? {} : { form: 'box' })[0]!; if (!tiny) this.store.setMade([split(ref)[1]], '', (m) => { if (kind === 'spawn') m.p.radius = Math.round(Math.max(w, d) * 5) / 10; else m.size = [w, m.size[1], d]; }); }); this.stop(); this.ctx.selection.set(ref); this.ctx.dock.open('inspector');
  }
  count(): number { const b = this.store.base; return b ? keysOf(b.spec).reduce((n, k) => n + Object.keys(this.section.data.scenes[k] ?? {}).length, 0) : 0; }
  reset() { const b = this.store.need(); this.section.edit('Gelände zurücksetzen', (d) => { for (const k of keysOf(b.spec)) delete d.scenes[k]; }); }
}

export function groundTab(host: HTMLElement, view: PanelView, ctx: Ctx, g: Ground): void {
  const tools = h('div.wo-how'), list = h('div.ed-scroll'), is = (p: Paint) => g.active && JSON.stringify(p) === JSON.stringify(g.paint);
  const chip = (p: Paint, label: string, color: string, hint: string) => h('button.wo-chip', { type: 'button', 'aria-pressed': String(is(p)), title: `${hint}\nKlicken, dann über das Bild ziehen`, onclick: () => { if (is(p)) g.stop(); else try { g.start(p); } catch (e) { ctx.log('error', (e as Error).message); } } }, h('i', { style: `background:${color}` }), h('span', label));
  const size = numberInput({ get: () => g.radius, set: (v) => { g.radius = v; }, min: 0.5, max: 20, step: 0.5, unit: 'm', label: 'Pinselgröße' });
  const draw = () => {
    const world = !!ctx.game.kit?.world, form = (f: Form, i: string, t: string) => iconButton(i, t, () => { g.form = f; if (g.active) g.start(); else draw(); }, { active: g.form === f }), name = g.paint?.kind === 'area' ? AREAS[g.paint.id].name : g.paint?.kind === 'ground' ? GROUNDS[g.paint.id] : g.paint?.kind === 'fill' ? FILLS.find((f) => f.id === (g.paint as { id: number }).id)!.name : g.paint?.kind === 'open' ? 'Begehbar' : 'Original'; size.refresh();
    clear(tools, h('div.ed-row', h('div.ed-seg', form('round', 'record', 'Runder Pinsel'), form('square', 'stop', 'Eckiger Pinsel'), form('box', 'maximize', 'Rechteck aufziehen'), form('bucket', 'material', 'Zusammenhängende Fläche füllen')), h('span.wo-hint', g.active ? `${name}: ${g.paint?.kind === 'area' ? 'Rechteck aufziehen' : g.form === 'bucket' ? 'Fläche anklicken' : 'über das Bild ziehen'}` : 'Unten wählen, dann ins Bild malen'), h('span.ed-grow'), g.active ? iconButton('close', 'Fertig (Esc)', () => g.stop()) : null), g.form === 'round' || g.form === 'square' ? h('div.wo-set', h('label.wo-num', 'Pinsel', size.el)) : null);
    if (!world) { clear(list, noScene(ctx, 'Sobald eine Szene läuft, lässt sich ihr Boden bemalen.')); return; } const colors = g.colors(), n = g.count();
    clear(list, h('h3.wo-h', 'Boden (begehbar)'), h('div.wo-chips', ...GROUNDS.map((label, id) => chip({ kind: 'ground', id }, label, colors[id]!, id === 4 ? 'Knöcheltiefes Wasser, durch das man watet' : `Boden: ${label}`))), h('h3.wo-h', 'Hindernis (nicht begehbar)'), h('div.wo-chips', ...FILLS.map((f) => chip({ kind: 'fill', id: f.id }, f.name, f.color, f.hint))), h('h3.wo-h', 'Bereich aufziehen'), h('div.wo-chips', ...(Object.entries(AREAS) as [keyof typeof AREAS, (typeof AREAS)[keyof typeof AREAS]][]).map(([id, q]) => chip({ kind: 'area', id }, q.name, q.color, q.hint))), h('h3.wo-h', 'Zurücknehmen'), h('div.wo-chips', chip({ kind: 'open' }, 'Begehbar machen', '#8fd0ff', 'Entfernt Fels, Wald und Wasser; die Bodenart bleibt'), chip({ kind: 'origin' }, 'Original', '#6a6474', 'Stellt die Zellen wieder her, wie das Spiel sie baut')),
      h('p.wo-note', n ? `${n} Zellen geändert. ` : 'Noch nichts geändert. ', 'Kollision und Wege der Gegner folgen von selbst.'), n ? h('div.wo-pad', button('Gelände dieser Szene zurücksetzen', () => g.reset())) : null);
  };
  host.append(tools, list); g.changed.add(draw); view.tidy.add(() => g.changed.delete(draw)); view.tidy.add(ctx.game.on('world', () => draw())); draw();
}
