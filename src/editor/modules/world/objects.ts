import type { Ctx, PanelView } from '../../core/module';
import type { ViewPointer } from '../../game/view';
import { numberInput, selectInput } from '../../ui/controls';
import { clear, h, iconButton } from '../../ui/dom';
import { icon } from '../../ui/icons';
import type { MadeKind, Value } from '../../../pack/shape/scene';
import { type Creation, createAt, flatCreations } from '../scene/create';
import type { ScenePart } from '../scene/game';
import type { Library } from '../scene/library';
import { scatter, snapTo } from '../scene/math';
import { noScene } from './empty';
import { CATEGORIES, propCategory, propName } from '../scene/names';
import { options } from '../scene/options';
import { type Store, split } from '../scene/store';

export interface Put { kind: string; x: number; z: number; turn: number; scale: number; variant: number }
type How = 'one' | 'brush' | 'erase';
const DEG = 180 / Math.PI;

/** Setzt Requisiten: einzeln mit Vorschau unter dem Zeiger, gestreut mit dem Pinsel oder als Radiergummi. */
export class Placer {
  kind: string | null = null; how: How = 'one'; variant = -1; turn = 0; anyTurn = true; scale = 1; spread = 0.15; radius = 4; density = 3; gap = 1; open = true; taken: () => void = () => {}; readonly changed = new Set<() => void>(); private next: Put | null = null; private stroke: Put[] = []; private gone = new Set<string>(); private last: { x: number; z: number } | null = null; private busy = false; private lastDrop: { x: number; z: number } | null = null;
  constructor(private ctx: Ctx, private store: Store) { ctx.game.bus.on('gone', () => { this.kind = null; this.busy = false; }); ctx.game.on('frame', () => this.ghost()); }
  private get part() { return this.ctx.game.need().part<ScenePart>('scene'); }
  get active() { return this.busy; }
  private tell() { for (const f of this.changed) f(); this.ctx.refreshTools?.(); }
  /** Nimmt eine Art in die Hand */
  start(kind: string | null, how: How = this.how === 'erase' ? 'one' : this.how) {
    this.store.need(); this.taken(); if (kind) this.kind = kind; this.how = how; if (how !== 'erase' && !this.kind) { this.tell(); return; } this.busy = true; this.next = null; this.ctx.game.mode = 'edit'; if (how !== 'one') this.part.redraw.ghost(null);
    this.part.brush.host = { radius: () => (this.how === 'one' ? 0.4 : this.radius), color: () => (this.how === 'erase' ? '#ff7a6a' : '#7fe08a'), down: (p) => this.down(p), move: (p) => this.move(p), hover: (p) => this.hover(p), up: () => this.up(), cancel: () => this.cancel() }; this.tell();
  }
  stop() { if (!this.busy) return; this.busy = false; this.next = null; const k = this.ctx.game.kit; if (k) { const p = k.part<ScenePart>('scene'); p.brush.host = null; p.redraw.ghost(null); } this.tell(); }
  /** Lage des nächsten Stücks; steht schon vor dem Klick fest, damit die Vorschau stimmt */
  private roll(x: number, z: number): Put { const n = Math.max(1, this.count), v = this.variant >= 0 ? this.variant : Math.floor(Math.random() * n); return { kind: this.kind!, x, z, turn: this.anyTurn ? Math.round(Math.random() * 360) : this.turn, scale: Math.max(0.05, Math.round(this.scale * (1 + (Math.random() * 2 - 1) * this.spread) * 100) / 100), variant: v }; }
  count = 1; private at: { x: number; z: number } | null = null;
  private ghost() { if (!this.busy || this.how !== 'one' || !this.kind || !this.at || !this.ctx.game.kit?.world) return; this.next ??= this.roll(this.at.x, this.at.z); const g = options.snap ? options.grid : 0; this.next.x = g ? snapTo(this.at.x, g) : this.at.x; this.next.z = g ? snapTo(this.at.z, g) : this.at.z; this.part.redraw.ghost(this.placement(this.next)); }
  hover(p: ViewPointer) { this.at = p.ground; }
  private placement(p: Put) { return { kind: p.kind, x: p.x, z: p.z, rot: p.turn / DEG, scale: p.scale, variant: p.variant, collide: this.part.collide(p.kind) * p.scale } as never; }
  private free(x: number, z: number) { const c = this.part.cell(Math.floor(x), Math.floor(z)); return !!c && (!this.open || !c.fill); }
  private down(p: ViewPointer) { this.stroke = []; this.gone.clear(); this.last = null; this.lastDrop = null; if (this.how === 'one') { this.at = p.ground; this.ghost(); if (this.next) this.stroke.push(this.next); this.next = null; this.flush(); } else this.move(p); }
  private move(p: ViewPointer) {
    const g = p.ground; if (!g) return; this.at = g; if (this.how === 'one') return; if (this.last && Math.hypot(g.x - this.last.x, g.z - this.last.z) < Math.max(0.4, this.radius * 0.35)) return; this.last = g; const { part, store } = this;
    if (this.how === 'erase') { for (const { ref, p: q } of part.pickable()) if (!this.gone.has(ref) && Math.hypot(q.x - g.x, q.z - g.z) <= this.radius) { this.gone.add(ref); part.redraw.drag(ref, q, { ...q, scale: 0.0001 }); } return; }
    const near = [...part.pickable().filter(({ p: q }) => Math.hypot(q.x - g.x, q.z - g.z) < this.radius + this.gap), ...this.stroke.map((q) => ({ p: q }))].map(({ p: q }) => ({ x: q.x, z: q.z })), want = Math.max(1, Math.round((this.density * Math.PI * this.radius ** 2) / 50)); for (const q of scatter(g.x, g.z, this.radius, want, this.gap, near, Math.random)) if (this.free(q.x, q.z)) { const o = this.roll(q.x, q.z); this.stroke.push(o); part.redraw.drag(`stroke:${this.stroke.length}`, { ...(this.placement(o) as object), hidden: true } as never, this.placement(o)); } void store;
  }
  private up() { if (this.how === 'erase') { const l = [...this.gone]; this.part.redraw.drop(); if (l.length) this.store.remove(l); this.gone.clear(); } else if (this.how === 'brush') { this.part.redraw.drop(); this.flush(); } }
  private cancel() { this.stroke = []; this.gone.clear(); this.part.redraw.drop(); }
  private flush() { const l = this.stroke.splice(0); if (l.length) this.ctx.selection.set(this.put(l)); }
  /** Setzt fertige Stücke in die Karte: ein Schritt im Verlauf */
  put(l: readonly Put[]): string[] { const out: string[] = [], { store } = this; store.need(); store.together(l.length > 1 ? `${l.length} × ${propName(l[0]!.kind)} streuen` : `${propName(l[0]!.kind)} setzen`, () => { for (const p of l) out.push(store.add('prop', [p.x, 0, p.z], { kind: p.kind, variant: p.variant, collide: this.part.collide(p.kind) }, { more: { rot: [0, p.turn, 0], size: [p.scale, p.scale, p.scale] } })); }); return out; }
}

const MIME = 'text/eclipse-create';
/** Setzt etwas Neues auf den Boden in der Bildmitte und wählt es. */
export function createInView(ctx: Ctx, store: Store, c: { kind: Creation['kind']; p?: Creation['p'] }): void { try { const v = ctx.game.need().view, s = v.size, g = v.groundAt(s.w / 2, s.h / 2) ?? { x: store.need().spawn.x, z: store.need().spawn.z }; ctx.selection.set(createAt(store, c.kind, [g.x, 0, g.z], c.p)); } catch (e) { ctx.log('error', (e as Error).message); } }
/** Fenster „Objekte“: oben eigene Objekte, darunter alle Requisiten mit Vorschaubild */
export function objectsTab(host: HTMLElement, view: PanelView, ctx: Ctx, store: Store, lib: Library, placer: Placer): void {
  let only = 'Alle'; const find = h<HTMLInputElement>('input.ed-in', { type: 'search', placeholder: 'Suchen: Baum, Fackel, Kiste …', 'aria-label': 'Requisiten suchen' }), cats = selectInput(() => ['Alle', ...CATEGORIES.filter((c) => lib.kinds.some((k) => propCategory(k.kind) === c))].map((v) => ({ value: v, label: v })), () => only, (v) => { only = v; draw(); }, 'Kategorie'), grid = h('div.wo-grid', { role: 'listbox', 'aria-label': 'Requisiten' }), empty = h('div.ed-empty'), how = h('div.wo-how'), thumbs = new Map<Element, string>();
  const eye = new IntersectionObserver((l) => { for (const e of l) { const kind = thumbs.get(e.target); if (!e.isIntersecting || !kind || !ctx.game.kit?.world) continue; eye.unobserve(e.target); void ctx.game.kit.part<ScenePart>('scene').thumb(kind, 0).then((src) => { if (src) (e.target.querySelector('img') as HTMLImageElement).src = src; }); } }, { root: host.closest('.ed-panel') ?? null, rootMargin: '160px' }); view.tidy.add(() => eye.disconnect());
  const drawn = () => { for (const b of grid.children) b.setAttribute('aria-selected', String(placer.active && placer.how !== 'erase' && (b as HTMLElement).dataset.kind === placer.kind)); };
  const draw = () => { const q = find.value.trim().toLowerCase(), l = lib.kinds.filter(({ kind }) => (only === 'Alle' || propCategory(kind) === only) && (!q || `${propName(kind)} ${kind} ${propCategory(kind)}`.toLowerCase().includes(q))).sort((a, b) => CATEGORIES.indexOf(propCategory(a.kind)) - CATEGORIES.indexOf(propCategory(b.kind)) || propName(a.kind).localeCompare(propName(b.kind), 'de')); thumbs.clear(); eye.disconnect(); const world = !!ctx.game.kit?.world;
    clear(grid, ...(world ? l.map(({ kind, n }) => { const b = h('button.wo-tile', { type: 'button', role: 'option', draggable: 'true', 'data-kind': kind, title: `${propName(kind)}${n > 1 ? ` · ${n} Spielarten` : ''}\nKlicken, dann ins Bild klicken. Oder gleich ins Bild ziehen.`, onclick: () => { if (placer.active && placer.kind === kind && placer.how !== 'erase') placer.stop(); else { placer.count = n; if (placer.variant >= n) placer.variant = -1; placer.start(kind); } }, ondragstart: (e: DragEvent) => { e.dataTransfer!.setData(MIME, JSON.stringify({ kind: 'prop', p: { kind } })); e.dataTransfer!.effectAllowed = 'copy'; document.documentElement.classList.add('ed-dragging'); }, ondragend: () => document.documentElement.classList.remove('ed-dragging') }, h('img', { alt: '', draggable: 'false', src: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==' }), h('span', propName(kind))); thumbs.set(b, kind); eye.observe(b); return b; }) : []));
    empty.hidden = world && l.length > 0; if (!world) clear(empty, noScene(ctx, 'Sobald eine Szene läuft, stehen hier alle Requisiten bereit.')); else empty.textContent = !lib.kinds.length ? 'Requisiten laden …' : `Nichts gefunden zu „${find.value}“.`; drawn(); };
  const n = (label: string, hint: string, get: () => number, set: (v: number) => void, o: { min: number; max: number; step: number; unit?: string }) => { const c = numberInput({ get, set: (v) => { set(v); }, label, ...o }), l = h('span', { title: hint }, label); c.handle(l); return h('label.wo-num', { title: hint }, l, c.el); }, check = (label: string, hint: string, get: () => boolean, set: (v: boolean) => void) => { const i = h<HTMLInputElement>('input', { type: 'checkbox' }); i.checked = get(); i.onchange = () => { set(i.checked); settings(); }; return h('label.wo-check', { title: hint }, i, label); };
  const settings = () => { const b = (id: How, i: string, t: string) => iconButton(i, t, () => { if (placer.active && placer.how === id) placer.stop(); else if (id === 'erase' || placer.kind) placer.start(null, id); else { placer.how = id; settings(); ctx.dialogs.toast('Wähle zuerst unten eine Requisite.'); } }, { active: placer.active ? placer.how === id : false }), one = placer.how === 'one', erase = placer.how === 'erase', variants = placer.count;
    clear(how, h('div.ed-row', h('div.ed-seg', b('one', 'pin', 'Einzeln setzen'), b('brush', 'effect', 'Pinsel: viele auf einmal streuen'), b('erase', 'trash', 'Radiergummi: Requisiten unter dem Kreis löschen')), h('span.wo-hint', placer.active ? (erase ? 'Über das Bild ziehen löscht' : one ? `${propName(placer.kind!)}: ins Bild klicken` : `${propName(placer.kind!)}: über das Bild ziehen`) : 'Requisite wählen oder ins Bild ziehen'), h('span.ed-grow'), placer.active ? iconButton('close', 'Fertig (Esc)', () => placer.stop()) : null),
      h('div.wo-set', ...(erase ? [] : [n('Größe', 'Größe der Requisite', () => placer.scale, (v) => { placer.scale = v; }, { min: 0.05, max: 20, step: 0.05, unit: '×' }), n('± Größe', 'Zufällige Abweichung', () => Math.round(placer.spread * 100), (v) => { placer.spread = v / 100; }, { min: 0, max: 90, step: 5, unit: '%' }), check('Zufällig drehen', 'Jedes Stück bekommt eine eigene Richtung', () => placer.anyTurn, (v) => { placer.anyTurn = v; }), ...(placer.anyTurn ? [] : [n('Drehung', 'Richtung in Grad', () => placer.turn, (v) => { placer.turn = v; }, { min: -180, max: 180, step: 5, unit: '°' })]), ...(variants > 1 ? [h('label.wo-num', { title: 'Welche Fassung des Modells' }, 'Spielart', selectInput([{ value: '-1', label: 'zufällig' }, ...Array.from({ length: variants }, (_, i) => ({ value: String(i), label: String(i + 1) }))], () => String(placer.variant), (v) => { placer.variant = Number(v); }, 'Spielart').el)] : [])]),
        ...(one ? [] : [n('Pinsel', 'Halbmesser des Kreises', () => placer.radius, (v) => { placer.radius = v; }, { min: 0.5, max: 30, step: 0.5, unit: 'm' })]), ...(placer.how === 'brush' ? [n('Dichte', 'Stück je 50 m² und Tupfer', () => placer.density, (v) => { placer.density = v; }, { min: 0.5, max: 40, step: 0.5 }), n('Abstand', 'Mindestabstand zu allem, was schon steht', () => placer.gap, (v) => { placer.gap = v; }, { min: 0.1, max: 12, step: 0.1, unit: 'm' }), check('Nur begehbarer Boden', 'Aus: auch in Fels, Wald und Wasser', () => placer.open, (v) => { placer.open = v; })] : []))); drawn(); };
  const made = h('div.wo-made', ...flatCreations().map((c) => h('button', { type: 'button', draggable: 'true', title: `${c.label}\n${c.hint ?? ''}\nKlicken setzt es in die Bildmitte, Ziehen an eine Stelle.`, onclick: () => createInView(ctx, store, c), ondragstart: (e: DragEvent) => { e.dataTransfer!.setData(MIME, JSON.stringify({ kind: c.kind, p: c.p ?? {} })); e.dataTransfer!.effectAllowed = 'copy'; document.documentElement.classList.add('ed-dragging'); }, ondragend: () => document.documentElement.classList.remove('ed-dragging') }, icon(c.icon), h('span', c.label))));
  host.append(h('details.wo-fold', h('summary', 'Truhen, Tore, Lichter, Auslöser, Spawnpunkte …'), made), how, h('div.ed-bar-row.wo-find', find, cats.el), h('div.ed-scroll', grid, empty)); find.addEventListener('input', draw);
  const again = () => { cats.refresh(); draw(); }; placer.changed.add(settings); lib.ready.add(again); view.tidy.add(() => { placer.changed.delete(settings); lib.ready.delete(again); }); view.tidy.add(ctx.game.on('world', () => { again(); settings(); })); if (ctx.game.kit?.world) void lib.load(); settings(); draw();
  drops(ctx, store, placer); 
}
const wired = new WeakSet<Ctx>();
/** Ablegen aus der Palette im Bild. Während des Ziehens lässt der Rahmen des Spiels die Ereignisse an die Bühne durch. */
function drops(ctx: Ctx, store: Store, placer: Placer) {
  const { stage } = ctx.viewport!; if (wired.has(ctx)) return; wired.add(ctx); const at = (e: DragEvent) => { const r = ctx.game.frame.getBoundingClientRect(), k = ctx.game.frame.clientWidth / r.width; return ctx.game.kit?.view.groundAt((e.clientX - r.left) * k, (e.clientY - r.top) * k) ?? null; };
  stage.addEventListener('dragover', (e) => { if (e.dataTransfer?.types.includes(MIME) && ctx.game.kit?.world) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
  stage.addEventListener('drop', (e) => { const raw = e.dataTransfer?.getData(MIME), g = raw ? at(e) : null; document.documentElement.classList.remove('ed-dragging'); if (!raw || !g) return; e.preventDefault(); const c = JSON.parse(raw) as { kind: MadeKind; p: Record<string, Value> }; try { ctx.selection.set(c.kind === 'prop' ? placer.put([{ kind: String(c.p.kind), x: g.x, z: g.z, turn: 0, scale: 1, variant: 0 }]) : createAt(store, c.kind, [g.x, 0, g.z], c.p)); } catch (x) { ctx.log('error', (x as Error).message); } });
  void split;
}
