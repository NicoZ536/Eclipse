import type { Ctx } from '../../core/module';
import type { Layout } from '../../core/layout';
import type { NodeSource, SceneNode, Transform } from '../../core/scene';
import type { HeroId } from './figures';
import type { RegionId } from '../../../contracts/ids';
import { type MoveKey, type ObjectDoc, type ObjectsData, type Op, type PartDoc, type PartKind, type V3, checkObject, kindOf, locked, newObjectId, shape, still } from '../../../pack/shape/objects';
import { DRAFTS, type WorkshopData, shape as drafts } from '../../../pack/shape/workshop';
import { Bus } from '../../core/bus';
import { options, setOptions } from '../scene/options';
import type { Brush, Tool, WorkshopPart } from './game';
import * as L from './lays';
import { LAYOUT } from './layout';

/** Was in der Werkstatt offen ist: `prop:barrel/1`, `item:w_…`, `own:<kennung>` oder `figure:<id>` */
export interface Target { key: string; name: string; /** Vorlage eines eigenen Gegenstands, der gerade erst entsteht */ seed?: string }
const PRE = 'werk:', POINTS = `${PRE}#punkte`, PIN = `${PRE}#drehpunkt`, clone = <T>(v: T): T => structuredClone(v), refOf = (id: string) => PRE + id;
export const ICON: Record<PartKind, string> = { mesh: 'cube', group: 'folder', light: 'light', fire: 'effect', smoke: 'effect', sparks: 'effect', sound: 'audio' };
/** Alles, was den Körper am Boden ändern kann; Farbe und Namen gehören nicht dazu */
const build = (d: ObjectDoc) => JSON.stringify(d.order.map((k) => { const { name: _n, look: _l, move: _m, lock: _k, ops, p: _p, ...rest } = d.parts[k]!; return [k, rest, ops?.filter((o) => o.do !== 'paint' && o.do !== 'dye')]; }));

export class Desk {
  readonly objects; readonly drafts; readonly bus = new Bus<{ /** anderer Gegenstand oder zu */ open: void; /** Rezept geändert */ doc: void; /** Auswahl, Werkzeug, Punkte */ view: void }>();
  target: Target | null = null; private fresh = new Map<string, ObjectDoc>(); tool: Tool = 'move'; marked = 0; region: RegionId = 'woods'; hour: number | null = null; hero = false; busy = ''; /** Schlüsselbilder aufnehmen: Verschieben ändert dann das Bild an dieser Zeit */ clip: { part: string; t: number; on: boolean } | null = null;
  private before: { layout: Layout; options: typeof options } | null = null; private shut: (() => void)[] = []; private chain: Promise<unknown> = Promise.resolve(); figure: HeroId | null = null;
  constructor(readonly ctx: Ctx) {
    this.objects = ctx.project.section<ObjectsData>(shape); this.drafts = ctx.project.section<WorkshopData>(drafts); this.objects.watch(() => this.tell()); this.drafts.watch(() => this.renew()); ctx.project.bus.on('state', () => this.bus.emit('view', undefined));
    ctx.scene.add(this.source); ctx.selection.bus.on('change', () => { if (this.open) { this.part.bench.select(this.ids); this.bus.emit('view', undefined); } }); ctx.game.bus.on('gone', () => { if (this.target) this.away(); }); ctx.game.on('world', () => { if (this.open) return; });
  }
  get part(): WorkshopPart { return this.ctx.game.need().part<WorkshopPart>('workshop'); } get open() { return !!this.target && (this.isFigure || !!this.doc); } get isFigure() { return !!this.target?.key.startsWith('figure:'); } get isItem() { return !!this.target?.key.startsWith('item:'); }

  // ---- Rezept
  savedOf(key: string): { id: string; doc: ObjectDoc } | null { const l = this.objects.data.objects; if (key.startsWith('own:')) { const id = key.slice(4), doc = l[id]; return doc ? { id, doc } : null; } const e = Object.entries(l).find(([, d]) => d.of === key); return e ? { id: e[0], doc: e[1] } : null; }
  get saved() { return this.target ? this.savedOf(this.target.key) : null; } get draft(): ObjectDoc | null { return this.target ? this.drafts.data.drafts[this.target.key] ?? null : null; }
  get doc(): ObjectDoc | null { const t = this.target; return !t || this.isFigure ? null : this.draft ?? this.saved?.doc ?? this.fresh.get(t.key) ?? null; } get need(): ObjectDoc { const d = this.doc; if (!d) throw new Error('Öffne zuerst einen Gegenstand.'); return d; }
  /** Entwurf, der noch nicht im Spiel ist */ get dirty() { const d = this.draft; return !!d && JSON.stringify(d) !== JSON.stringify(this.saved?.doc); }
  /** Weicht der Gegenstand vom Spiel ab? */ get changed() { return !!this.draft || !!this.saved; }
  /** Ändert das Rezept als einen Schritt im Verlauf. Körper am Boden, Lichter und Klänge rechnet die Werkstatt dabei nach. */
  edit(label: string, fn: (d: ObjectDoc) => void, merge?: string): void {
    const t = this.target; if (!t) throw new Error('Öffne zuerst einen Gegenstand.'); const was = this.need, d = clone(was); fn(d); d.order = [...d.order.filter((k) => d.parts[k]), ...Object.keys(d.parts).filter((k) => !d.order.includes(k))]; const next = checkObject(this.part.finish(d, build(d) !== build(was)), t.key); if (JSON.stringify(next) === JSON.stringify(was)) { this.show(); return; }
    this.drafts.edit(`${next.name}: ${label}`, (s) => { s.drafts[t.key] = next; const l = Object.keys(s.drafts); for (const k of l.slice(0, Math.max(0, l.length - DRAFTS))) if (k !== t.key) delete s.drafts[k]; }, merge && `${t.key}/${merge}`);
  }
  /** Nur zeigen, noch nichts merken (Regler, Ziehen) */ preview(fn: (d: ObjectDoc) => void): void { const d = clone(this.need); fn(d); this.part.bench.show(d, true); }
  /** Änderung an den gewählten Teilen */ editParts(label: string, fn: (p: PartDoc, id: string, d: ObjectDoc) => void, merge?: string, live = false): void { const ids = this.ids; if (!ids.length) return; const go = (d: ObjectDoc) => { for (const i of ids) if (d.parts[i]) fn(d.parts[i]!, i, d); }; if (live) this.preview(go); else this.edit(ids.length > 1 ? `${ids.length} Teile, ${label}` : `${this.need.parts[ids[0]!]!.name}, ${label}`, go, merge); }

  // ---- Auswahl
  private last: string[] = [];
  /** Gewählte Teile; sind Punkte gewählt, das Teil, zu dem sie gehören */
  get ids(): string[] { const d = this.doc, l = this.ctx.selection.all.filter((r) => r.startsWith(PRE)); if (!d) return []; if (l.some((r) => r === POINTS || r === PIN)) return this.last.filter((i) => d.parts[i]); this.last = l.map((r) => r.slice(PRE.length)).filter((i) => d.parts[i]); return this.last; }
  get main(): string | null { return this.ids[this.ids.length - 1] ?? null; } get mainPart(): PartDoc | null { const d = this.doc, m = this.main; return d && m ? d.parts[m] ?? null : null; }
  select(ids: readonly string[]) { this.last = [...ids]; this.ctx.selection.set(ids.map(refOf)); }
  use(t: Tool) {
    if (!this.open || this.isFigure) return; const d = this.need, meshy = t !== 'move' && t !== 'floor' && t !== 'paint'; if (meshy && t !== 'pin' && d.parts[this.main ?? '']?.kind !== 'mesh') { const inside = this.main && L.family(d, [this.main]).find((k) => d.parts[k]!.kind === 'mesh'), one = inside ?? d.order.find((k) => d.parts[k]!.kind === 'mesh'); if (!one) { this.ctx.dialogs.toast('Dafür braucht es ein Teil mit einer Form.'); return; } this.select([one]); } else if (t === 'pin' && !this.main) { const one = d.order[0]; if (!one) return; this.select([one]); }
    const ids = [...this.ids]; this.tool = t; this.part.bench.use(t); this.part.bench.setFloor(t === 'floor' || this.floorSeen ? this.floor : null); if (t === 'pin') this.ctx.selection.set(PIN); else if (ids.length) this.ctx.selection.set(ids.map(refOf)); this.part.bench.select(ids); this.bus.emit('view', undefined); if (t === 'floor' && !this.floor) this.ctx.dialogs.toast('Hier hält nichts auf. Rechts unter „Kollision“ lässt sich ein Körper berechnen oder anlegen.');
  }
  setBrush(b: Partial<Brush>) { Object.assign(this.part.bench.brush, b); this.bus.emit('view', undefined); }

  // ---- Körper am Boden
  floorSeen = false; get floor(): number[][] | null { const d = this.doc; if (!d) return null; return d.body?.forms ?? this.part.usualFloor(d); }
  showFloor(on: boolean) { this.floorSeen = on; this.part.bench.setFloor(on || this.tool === 'floor' ? this.floor : null); this.bus.emit('view', undefined); }

  // ---- Öffnen und schließen
  private say(text: string) { this.busy = text; this.bus.emit('view', undefined); }
  /** Reihenfolge wahren: Zwei schnelle Klicks öffnen nacheinander, nicht durcheinander */ private queue<T>(work: () => Promise<T>): Promise<T> { const p = this.chain.catch(() => {}).then(work); this.chain = p.catch(() => {}); return p; }
  show() { const d = this.doc; if (!d || !this.open) return; const miss = this.part.bench.show(d); if (miss.length) void this.fetch(d).then(() => { if (this.doc === d) { this.part.bench.show(d); /* Maße und Dreiecke stehen erst jetzt fest */ this.bus.emit('doc', undefined); } }).catch((e) => this.ctx.log('error', e.message)); this.part.bench.setFloor(this.floorSeen || this.tool === 'floor' ? this.floor : null); }
  private renew() { if (this.target && !this.isFigure) { if (!this.doc) { /* anderes Projekt oder zurückgenommen: Hier gibt es nichts mehr zu zeigen */ this.close(); return; } const d = this.doc, ids = this.ctx.selection.all, alive = ids.filter((r) => !r.startsWith(PRE) || r.startsWith(`${PRE}#`) || d.parts[r.slice(PRE.length)]); if (alive.length !== ids.length) this.ctx.selection.set(alive); this.show(); this.ctx.scene.changed(); } this.tell(); }
  private tell() { this.ctx.scene.changed(); this.bus.emit('doc', undefined); }
  private async fetch(d: ObjectDoc) { const from = new Set(Object.values(d.parts).flatMap((p) => (p.src && p.src.from !== 'text' ? [p.src.from] : []))); await Promise.all([...from].flatMap((f) => [...new Set([d.region, this.region])].map((r) => this.part.load(f, r)))); }
  /** Öffnet einen Gegenstand allein auf der Bühne. Es braucht dafür keine Szene. */
  start(t: Target): Promise<void> {
    return this.queue(async () => {
      const { ctx } = this; if (locked(t.key)) throw new Error(`„${t.name}“ ist gesperrt und bleibt, wie es ist.`); await ctx.game.ready(); ctx.game.mode = 'edit'; if (this.target?.key === t.key && !t.seed) { ctx.dock.open('viewport'); return; } this.say(`„${t.name}“ wird geholt …`);
      try {
        const { part } = this; let base = this.drafts.data.drafts[t.key] ?? this.savedOf(t.key)?.doc ?? null; const world = ctx.game.kit!.world?.map.regionId; this.region = (base?.region as RegionId | undefined) ?? (world && world !== 'hub' ? world : 'woods');
        if (!base) { if (t.key.startsWith('own:') && !t.seed) base = { name: t.name, of: null, region: this.region, order: [], parts: {} }; else base = await part.begin(t.seed ?? t.key, t.name, this.region, t.key.startsWith('own:') ? null : t.key); base = checkObject(base, t.key); this.fresh.set(t.key, base); } else await this.fetch(base);
        this.leaveFigure(); this.enter(); this.target = t; this.clip = null; this.tool = 'move'; this.last = []; ctx.selection.set(null); part.bench.use('move'); part.bench.stage.light(this.region, this.hour); this.show(); part.bench.first(t.key); if (t.key.startsWith('own:') && !base.order.length) part.bench.frame(undefined, true);
      } finally { this.busy = ''; } ctx.scene.changed(); this.bus.emit('open', undefined);
    });
  }
  leaveFigure() { if (this.figure) { this.figure = null; this.part.bench.showFigure(null); } }
  /** Fenster, Werkzeugschritte und Bühne einrichten; beim Schließen kommt alles zurück */
  enter() {
    const { ctx, part } = this; if (!this.before) { this.before = { layout: clone(ctx.dock.layout), options: { ...options, marks: { ...options.marks } } }; ctx.dock.use(clone(LAYOUT)); setOptions({ mode: options.mode === 'select' ? 'move' : options.mode, grid: 0.05, turn: 15, scale: 0.05, local: false }); part.hold(true); document.documentElement.classList.add('ws-on'); }
    ctx.dock.open('viewport'); part.untry(); part.bench.enter(); part.bench.host = {
      pick: (ref, add) => { if (ref) (add ? ctx.selection.toggle(ref) : ctx.selection.set(ref)); }, marked: (n) => { if (n === this.marked) return; this.marked = n; const now = ctx.selection.main; if (n && now !== POINTS) { void this.ids; ctx.selection.set(POINTS); } else if (!n && now === POINTS) ctx.selection.set(this.last.map(refOf)); this.bus.emit('view', undefined); },
      op: (id, op) => { try { this.push(id, op); } catch (e) { this.show(); ctx.log('error', e instanceof Error ? e.message : String(e)); } }, doc: () => this.doc, gone: () => this.away(),
      floor: (forms, end) => { if (end) this.edit('Kollision ziehen', (d) => { d.body = { auto: false, cover: d.body?.cover ?? true, forms }; }); },
    };
  }
  /** Formschritt an einem Teil. Verschobene Punkte in Folge werden ein Schritt. */
  push(id: string, op: Op, label = OPS[op.do]): void {
    this.edit(`${this.need.parts[id]?.name ?? 'Teil'}, ${label}`, (d) => { const p = d.parts[id]!; if (p.bend && op.do !== 'paint' && op.do !== 'dye') { (p.ops ??= []).push({ do: 'bend', ...p.bend }); delete p.bend; } const l = (p.ops ??= []), last = l[l.length - 1]; const plain = (o: Op) => o.do === 'lay' && o.rot.every((v) => !v) && o.size.every((v) => v === 1); if (op.do === 'lay' && last?.do === 'lay' && last.pts === op.pts && plain(op) && plain(last)) { last.at = last.at.map((v, k) => Math.round((v + op.at[k]! - op.pin[k]!) * 1e5) / 1e5) as V3; return; } l.push(op); });
  }
  close(): void { if (!this.target) return; const { part } = this; this.leaveFigure(); part.bench.leave(); this.away(); }
  private away() { const b = this.before; this.target = null; this.figure = null; this.before = null; this.clip = null; this.marked = 0; this.fresh.clear(); for (const f of this.shut.splice(0)) f(); document.documentElement.classList.remove('ws-on'); this.ctx.selection.set(this.ctx.selection.all.filter((r) => !r.startsWith(PRE))); if (this.ctx.game.kit) this.part.hold(false); if (b) { this.ctx.dock.use(b.layout); setOptions(b.options); } this.ctx.scene.changed(); this.bus.emit('open', undefined); }

  setLight(region: RegionId, hour: number | null) { this.region = region; this.hour = hour; const d = this.doc; if (!d) { this.part.bench.stage.light(region, hour); this.bus.emit('view', undefined); return; } void this.fetch(d).then(() => { this.part.bench.stage.light(region, hour); this.show(); this.bus.emit('view', undefined); }).catch((e) => this.ctx.log('error', e.message)); }
  setHero(on: boolean) { this.hero = on; void this.part.bench.compare(on).catch((e) => this.ctx.log('error', e.message)); this.bus.emit('view', undefined); }

  // ---- Speichern
  /** „Überall im Spiel ändern“ oder ein eigener Gegenstand auf seinen neuen Stand */
  save(): string {
    const t = this.target!, d = this.need, id = this.saved?.id ?? (t.key.startsWith('own:') ? t.key.slice(4) : newObjectId(d.name, (x) => Object.hasOwn(this.objects.data.objects, x))); if (!d.order.some((k) => d.parts[k]!.kind !== 'group')) throw new Error('Der Gegenstand ist noch leer. Füge links ein Teil hinzu.');
    this.ctx.history.batch(d.of ? `„${d.name}“ überall ändern` : `„${d.name}“ speichern`, () => { this.objects.edit(`„${d.name}“ speichern`, (s) => { s.objects[id] = clone(d); }); if (this.draft) this.drafts.edit('Entwurf übernehmen', (s) => { delete s.drafts[t.key]; }); }, 'workshop'); shape.check(this.objects.data); this.names(); return id;
  }
  /** Der jetzige Stand als eigener Gegenstand. Er steht mit der Unterkante auf dem Boden; das Vorbild bleibt, wie es war. */
  async saveAs(name: string): Promise<string> {
    const t = this.target!, d = clone(this.need), id = newObjectId(name, (x) => Object.hasOwn(this.objects.data.objects, x) || `own:${x}` in this.drafts.data.drafts); if (!d.order.some((k) => d.parts[k]!.kind !== 'group')) throw new Error('Der Gegenstand ist noch leer. Füge links ein Teil hinzu.'); d.name = name; d.of = null; const low = this.part.compiled(d).box.min[1]; if (low < -0.02 && Number.isFinite(low)) for (const p of Object.values(d.parts)) if (!p.up) p.at[1] = Math.round((p.at[1] - low) * 1e4) / 1e4;
    delete d.body; const doc = checkObject(this.part.finish(d, true), id); this.ctx.history.batch(`„${name}“ als neuen Gegenstand speichern`, () => { this.objects.edit(`„${name}“ speichern`, (s) => { s.objects[id] = doc; }); if (this.draft) this.drafts.edit('Entwurf übernehmen', (s) => { delete s.drafts[t.key]; }); }, 'workshop'); shape.check(this.objects.data); this.names(); await this.start({ key: `own:${id}`, name }); return id;
  }
  /** Nimmt Entwurf und gespeicherte Änderung zurück */
  async restore(): Promise<void> { const t = this.target!, saved = this.saved, own = t.key.startsWith('own:'), { name, region } = this.need; if (!own && !this.fresh.has(t.key)) this.fresh.set(t.key, checkObject(await this.part.begin(t.key, t.name, region, t.key), t.key)); this.ctx.history.batch(`„${name}“: Original wiederherstellen`, () => { if (this.draft) this.drafts.edit('Entwurf verwerfen', (s) => { delete s.drafts[t.key]; }); if (saved && !own) this.objects.edit('Änderung zurücknehmen', (s) => { delete s.objects[saved.id]; }); }, 'workshop'); this.select([]); this.show(); this.bus.emit('open', undefined); }
  /** Löscht einen eigenen Gegenstand samt allem, was davon in den Szenen steht; ein Schritt */
  drop(id: string): number {
    const kind = kindOf(id), d = this.objects.data.objects[id]; if (!d) return 0; let n = 0; const scenes = this.ctx.project.raw<{ scenes: Record<string, { made: Record<string, { kind: string; p: Record<string, unknown> }>; about: Record<string, unknown> }> }>('scene'); if (this.target?.key === `own:${id}`) this.close();
    this.ctx.history.batch(`„${d.name}“ löschen`, () => { if (Object.values(scenes.scenes).some((s) => Object.values(s.made).some((m) => m.p.kind === kind))) this.ctx.project.edit('scene', `„${d.name}“ aus den Szenen nehmen`, (raw) => { for (const s of Object.values((raw as typeof scenes).scenes)) for (const [k, m] of Object.entries(s.made)) if (m.kind === 'prop' && m.p.kind === kind) { delete s.made[k]; delete s.about[`made:${k}`]; n++; } }); this.objects.edit(`„${d.name}“ löschen`, (s) => { delete s.objects[id]; }); if (`own:${id}` in this.drafts.data.drafts) this.drafts.edit('Entwurf löschen', (s) => { delete s.drafts[`own:${id}`]; }); }, 'workshop'); this.names(); return n;
  }
  /** wird gerufen, wenn sich die Liste eigener Gegenstände ändert */ names: () => void = () => {};

  // ---- Teile als Objekte des Editors: Anfasser, Umbenennen, Löschen, Ausblenden und Sperren kommen damit von selbst
  private node(id: string): SceneNode | null { const d = this.doc, p = d?.parts[id]; return p ? { ref: refOf(id), name: p.name, branch: 'decorations', parent: p.up ? refOf(p.up) : null, icon: ICON[p.kind], hidden: !!p.off, locked: !!p.lock } : null; }
  private plainId = (ref: string) => ref.slice(PRE.length);
  private held: { ref: string; from: Transform } | null = null;
  readonly source: NodeSource = {
    id: 'werk', list: () => (this.open ? (this.doc?.order ?? []).flatMap((k) => this.node(k) ?? []) : []), get: (ref) => { if (!this.open) return null; if (ref === POINTS || ref === PIN) return { ref, name: ref === PIN ? 'Drehpunkt' : `${this.marked} gewählt`, branch: 'decorations', parent: null }; return this.node(this.plainId(ref)); }, fields: () => [],
    transform: (ref) => { const d = this.doc; if (!d) return null; if (ref === POINTS || ref === PIN) { const id = ref === PIN ? this.main : this.part.bench.target, c = ref === PIN ? (id ? d.parts[id]!.pin : null) : this.part.bench.centre(); if (!id || !c || !d.parts[id]) return null; const [x, y, z] = L.toStage(d, id, c); return { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }; } const id = this.plainId(ref); if (!d.parts[id] || (this.tool !== 'move' && this.tool !== 'pin')) return null; return this.clip?.on && this.clip.part === id ? this.clipLay(d, id) : L.stageLay(d, id); },
    freedom: (ref) => { const p = this.doc?.parts[this.plainId(ref)]; return ref === PIN ? { move: ['x', 'y', 'z'], rotate: [], scale: 'none' } : p && p.kind !== 'mesh' && p.kind !== 'group' ? { move: ['x', 'y', 'z'], rotate: [], scale: 'none' } : { move: ['x', 'y', 'z'], rotate: ['x', 'y', 'z'], scale: 'free' }; },
    setTransform: (ref, t, phase) => this.lay(ref, t, phase),
    bounds: (ref) => { if (!this.open || this.isFigure) return null; /* Umriss der gewählten Stellen; der Drehpunkt hat keinen */ const b = ref === POINTS ? this.part.bench.markedBox() : ref === PIN ? null : this.part.bench.box([this.plainId(ref)]); if (!b || b.min[0] > b.max[0]) return null; const s = b.max.map((x, k) => Math.max(0.001, x - b.min[k]!)) as V3, k = 0.08; return { size: { x: s[0] + 0.01 - k, y: s[1] + 0.01 - k, z: s[2] + 0.01 - k }, center: { x: (b.min[0] + b.max[0]) / 2, y: (b.min[1] + b.max[1]) / 2, z: (b.min[2] + b.max[2]) / 2 }, radius: Math.max(0.05, Math.hypot(...s) / 2) }; },
    rename: (ref, name) => this.edit('umbenennen', (d) => { d.parts[this.plainId(ref)]!.name = name.slice(0, 60); }), remove: (refs) => this.remove(refs.map(this.plainId)), duplicate: (refs) => this.duplicate(refs.map(this.plainId)).map(refOf), setHidden: (ref, on) => this.edit(on ? 'ausblenden' : 'einblenden', (d) => { const p = d.parts[this.plainId(ref)]!; if (on) p.off = true; else delete p.off; }), setLocked: (ref, on) => this.edit(on ? 'sperren' : 'entsperren', (d) => { const p = d.parts[this.plainId(ref)]!; if (on) p.lock = true; else delete p.lock; }),
    setParent: (ref, parent) => { const id = this.plainId(ref), up = parent ? this.plainId(parent) : null; this.edit('umhängen', (d) => { if (up && (d.parts[up]?.kind !== 'group' || L.family(d, [id]).includes(up))) throw new Error('Teile lassen sich nur in eine Gruppe hängen.'); L.rehang(d, id, up); }); },
    copy: (ref) => { const d = this.doc!, l = L.family(d, [this.plainId(ref)]); return { werk: 1, parts: l.map((k) => [k, clone(d.parts[k]!)]) }; }, paste: (data) => { const l = (data as { werk?: number; parts?: [string, PartDoc][] } | null)?.parts; if (!this.open || !this.doc || !Array.isArray(l)) return null; return refOf(this.insert('einfügen', l, true)[0]!); },
    together: (label, work) => this.ctx.history.batch(label, work, 'workshop'),
  };
  private lay(ref: string, t: Transform, phase: 'live' | 'end') {
    const d = this.need, r5 = (v: number) => Math.round(v * 1e5) / 1e5; if (ref === PIN) { const id = this.main!; const go = (x: ObjectDoc) => L.movePin(x.parts[id]!, L.toPart(x, id, [t.position.x, t.position.y, t.position.z])); if (phase === 'live') this.preview(go); else this.edit('Drehpunkt setzen', go); return; }
    if (ref === POINTS) { const b = this.part.bench, id = b.target!, c = b.centre(); if (!c) return; const at = L.toPart(d, id, [t.position.x, t.position.y, t.position.z]).map(r5) as V3, rot = L.innerTurn(d, id, [t.rotation.x, t.rotation.y, t.rotation.z]), size: V3 = [t.scale.x, t.scale.y, t.scale.z], op: Op = { do: 'lay', pts: setOf(b.points()), at, rot, size, pin: c.map(r5) as V3 }; if (phase === 'live') this.preview((x) => { const p = x.parts[id]!; p.ops = [...(p.ops ?? []), ...(p.bend ? [{ do: 'bend' as const, ...p.bend }] : []), op]; delete p.bend; }); else this.push(id, op); return; }
    const id = this.plainId(ref); if (!d.parts[id]) return; const l = L.partLay(d, id, t); if (this.clip?.on && this.clip.part === id) { this.record(id, l, phase); return; } if (phase === 'live') { this.held = this.held?.ref === ref ? this.held : { ref, from: t }; this.preview((x) => { Object.assign(x.parts[id]!, l); for (const o of this.pending) if (o.id !== id) Object.assign(x.parts[o.id]!, o.l); }); this.pending = [...this.pending.filter((o) => o.id !== id), { id, l }]; clearTimeout(this.wipe); this.wipe = window.setTimeout(() => { this.pending = []; }, 0); return; }
    this.held = null; this.edit('verschieben, drehen oder Größe', (x) => { Object.assign(x.parts[id]!, l); });
  }
  /** Mehrere gewählte Teile kommen beim Ziehen einzeln an; gezeigt werden sie zusammen */ private pending: { id: string; l: Pick<PartDoc, 'at' | 'rot' | 'size'> }[] = []; private wipe = 0;

  // ---- Bewegung aufnehmen
  private keyAt(p: PartDoc, t: number): MoveKey { const m = p.move; if (!m) return still(t); const k = m.keys, i = k.findIndex((x) => x.t > t + 1e-6); if (i < 0) return k[k.length - 1]!; if (!i) return k[0]!; const a = k[i - 1]!, b = k[i]!; let f = (t - a.t) / (b.t - a.t || 1); if (m.soft) f = f * f * (3 - 2 * f); const mix = (x: V3, y: V3) => x.map((v, j) => v + (y[j]! - v) * f) as V3; return { t, at: mix(a.at, b.at), rot: mix(a.rot, b.rot), size: mix(a.size, b.size) }; }
  private clipLay(d: ObjectDoc, id: string): Transform { const x = clone(d), p = x.parts[id]!, k = this.keyAt(p, this.clip!.t); p.at = p.at.map((v, i) => v + k.at[i]!) as V3; p.rot = L.angles(mulTurn(p.rot, k.rot)); p.size = p.size.map((v, i) => v * k.size[i]!) as V3; return L.stageLay(x, id); }
  private record(id: string, l: Pick<PartDoc, 'at' | 'rot' | 'size'>, phase: 'live' | 'end') {
    const base = this.need.parts[id]!, t = this.clip!.t, r = (v: number, k = 1e4) => Math.round(v * k) / k, key: MoveKey = { t: r(t, 1e3), at: l.at.map((v, i) => r(v - base.at[i]!)) as V3, rot: L.angles(relTurn(base.rot, l.rot)).map((v) => r(v, 100)) as V3, size: l.size.map((v, i) => r(v / base.size[i]!)) as V3 };
    if (phase === 'live') { this.preview((d) => { Object.assign(d.parts[id]!, l); }); return; } this.edit('Schlüsselbild', (d) => { const m = d.parts[id]!.move; if (!m) return; const i = m.keys.findIndex((k) => Math.abs(k.t - key.t) < 0.02); if (i >= 0) m.keys[i] = { ...key, t: m.keys[i]!.t }; else m.keys = [...m.keys, key].sort((a, b) => a.t - b.t); }); this.seek(t);
  }
  /** Bringt den Abspielkopf an eine Zeit. Zum Aufnehmen steht das Teil dann in dieser Haltung. */
  seek(t: number, run = false) { const c = this.clip; if (c) c.t = t; this.part.bench.seek(t, run); if (!run) this.part.bench.play.t = Math.max(1e-6, t); this.bus.emit('view', undefined); }

  // ---- Teile
  insert(label: string, l: [string, PartDoc][], renew = false): string[] {
    const ids = new Map(l.map(([k]) => [k, renew ? this.part.newId() : k])), kids = new Set(l.map(([k]) => k)), out: string[] = []; this.edit(label, (d) => { for (const [k, p] of l) { const q = clone(p), n = ids.get(k)!; if (q.up && kids.has(q.up)) q.up = ids.get(q.up)!; else if (q.up && !d.parts[q.up]) delete q.up; d.parts[n] = q; d.order.push(n); if (!q.up || !kids.has(p.up ?? '')) out.push(n); } }); this.select(out); this.part.bench.reveal(); return out;
  }
  remove(ids: readonly string[]) { this.edit(ids.length > 1 ? `${ids.length} Teile löschen` : 'löschen', (d) => { for (const k of L.family(d, ids)) delete d.parts[k]; d.order = d.order.filter((k) => d.parts[k]); }); }
  duplicate(ids: readonly string[]): string[] { const made: string[] = []; this.edit('verdoppeln', (d) => { for (const top of L.tops(d, ids)) { const l = L.family(d, [top]), to = new Map(l.map((k) => [k, this.part.newId()])); for (const k of l) { const q = clone(d.parts[k]!); if (q.up && to.has(q.up)) q.up = to.get(q.up)!; if (k === top) { q.name = copyName(q.name, d); made.push(to.get(k)!); } d.parts[to.get(k)!] = q; d.order.splice(d.order.indexOf(k) + 1, 0, to.get(k)!); } } }); this.select(made); return made; }
  group(ids: readonly string[]) { const d = this.need, l = L.tops(d, ids); if (!l.length) return; const g = this.part.newId(), b = this.part.bench.box(l), pin: V3 = [(b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2].map((v) => Math.round((Number.isFinite(v) ? v : 0) * 1e4) / 1e4) as V3, up = d.parts[l[0]!]!.up; this.edit('gruppieren', (x) => { x.parts[g] = { kind: 'group', name: copyName('Gruppe', x, true), at: pin, rot: [0, 0, 0], size: [1, 1, 1], pin: [...pin] }; x.order.splice(Math.min(...l.map((k) => x.order.indexOf(k))), 0, g); if (up && l.every((k) => x.parts[k]!.up === up)) L.rehang(x, g, up); for (const k of l) L.rehang(x, k, g); }); this.select([g]); }
  ungroup(ids: readonly string[]) { const out: string[] = []; this.edit('Gruppe auflösen', (d) => { for (const g of ids) { const p = d.parts[g]; if (p?.kind !== 'group') continue; for (const k of d.order.filter((q) => d.parts[q]!.up === g)) { if (p.flip) { const q = d.parts[k]!; q.flip = sameFlip(q.flip, p.flip); } if (p.move && !d.parts[k]!.move) d.parts[k]!.move = clone(p.move); L.rehang(d, k, p.up ?? null); out.push(k); } delete d.parts[g]; d.order = d.order.filter((k) => k !== g); } }); this.select(out); }
  /** Spiegelt die gewählten Teile an ihrer gemeinsamen Mitte */
  mirror(axis: 'x' | 'y' | 'z') { const d = this.need, l = L.tops(d, this.ids); if (!l.length) return; const b = this.part.bench.box(l), i = 'xyz'.indexOf(axis), mid = (b.min[i]! + b.max[i]!) / 2; this.edit(`spiegeln (${{ x: 'links und rechts', y: 'oben und unten', z: 'vorn und hinten' }[axis]})`, (x) => { for (const k of l) { const p = x.parts[k]!, t = L.stageLay(x, k), q = [t.position.x, t.position.y, t.position.z]; q[i] = 2 * mid - q[i]!; const r = t.rotation, turn = axis === 'x' ? { x: r.x, y: -r.y, z: -r.z } : axis === 'y' ? { x: -r.x, y: r.y, z: -r.z } : { x: -r.x, y: -r.y, z: r.z }; Object.assign(p, L.partLay(x, k, { ...t, position: { x: q[0]!, y: q[1]!, z: q[2]! }, rotation: turn })); p.flip = sameFlip(p.flip, axis); if (!p.flip) delete p.flip; } }); }
  /** Richtet an einer Kante oder Mitte aus: mehrere Teile aneinander, ein einzelnes am ganzen Gegenstand */
  align(axis: 0 | 1 | 2, edge: 'min' | 'mid' | 'max') { const d = this.need, l = L.tops(d, this.ids), { bench } = this.part, all = bench.box(l.length > 1 ? l : undefined), val = (b: { min: V3; max: V3 }) => (edge === 'min' ? b.min[axis] : edge === 'max' ? b.max[axis] : (b.min[axis] + b.max[axis]) / 2), to = val(all), by = new Map(l.map((k) => [k, to - val(bench.box([k]))])); this.edit('ausrichten', (x) => { for (const [k, v] of by) this.shift(x, k, axis, v); }); }
  toFloor() { const { bench } = this.part, l = L.tops(this.need, this.ids), by = new Map(l.map((k) => [k, -bench.box([k]).min[1]])); this.edit('auf den Boden setzen', (x) => { for (const [k, v] of by) if (Number.isFinite(v)) this.shift(x, k, 1, v); }); }
  nudge(x: number, y: number, z: number) { this.edit('verschieben', (d) => { for (const k of L.tops(d, this.ids)) [x, y, z].forEach((v, i) => this.shift(d, k, i as 0, v)); }, 'schieben'); }
  private shift(d: ObjectDoc, k: string, axis: 0 | 1 | 2, v: number) { const t = L.stageLay(d, k), a = (['x', 'y', 'z'] as const)[axis]; t.position[a] += v; d.parts[k]!.at = L.partLay(d, k, t).at; }
  /** Drehpunkt an eine Stelle des Teils */
  pin(where: 'mid' | 'low' | 'top' | 'left' | 'right' | 'back') { const { bench } = this.part, l = this.ids; this.edit('Drehpunkt setzen', (d) => { for (const k of l) { const b = bench.box([k]), m = b.min.map((x, i) => (x + b.max[i]!) / 2) as V3; if (!Number.isFinite(m[0])) continue; if (where === 'low') m[1] = b.min[1]; if (where === 'top') m[1] = b.max[1]; if (where === 'left') m[0] = b.min[0]; if (where === 'right') m[0] = b.max[0]; if (where === 'back') m[2] = b.min[2]; L.movePin(d.parts[k]!, L.toPart(d, k, m)); } }); }
  split(by: 'piece' | 'colour') { const id = this.main; if (!id) return; const d = this.need, r = this.part.split(d, id, by); if ('why' in r) { this.ctx.dialogs.toast(r.why); return; } const g = this.part.newId(), was = d.parts[id]!; this.edit(`in ${r.parts.length} Teile zerlegen`, (x) => { const at = x.order.indexOf(id); x.parts[g] = { kind: 'group', name: was.name, at: [...was.at], rot: [0, 0, 0], size: [1, 1, 1], pin: [...was.at], ...(was.up ? { up: was.up } : {}), ...(was.move ? { move: clone(was.move) } : {}) }; for (const [k, p] of r.parts) { delete p.move; x.parts[k] = { ...p, up: g }; } delete x.parts[id]; x.order.splice(at, 1, g, ...r.parts.map(([k]) => k)); }); this.select([g]); this.ctx.dialogs.toast(`${r.parts.length} Teile, zusammen in der Gruppe „${was.name}“.`, 'good'); }
}
export const OPS: Record<Op['do'], string> = { lay: 'Punkte bewegen', pull: 'Fläche herausziehen', bevel: 'abschrägen', round: 'glätten', dense: 'feiner unterteilen', bend: 'Gestalt festhalten', thin: 'vereinfachen', cut: 'Flächen löschen', dye: 'Flächen färben', paint: 'bemalen' };
const setOf = (l: readonly number[]): string => { const s = [...new Set(l)].sort((a, b) => a - b), out: string[] = []; for (let i = 0; i < s.length; ) { let j = i; while (s[j + 1] === s[j]! + 1) j++; out.push(j > i ? `${s[i]}-${s[j]}` : `${s[i]}`); i = j + 1; } return out.join(','); };
const sameFlip = (a = '', b = ''): string => [...'xyz'].filter((c) => a.includes(c) !== b.includes(c)).join('');
const copyName = (name: string, d: ObjectDoc, first = false): string => { const have = new Set(Object.values(d.parts).map((p) => p.name)), base = name.replace(/ \d+$/, ''); if (first && !have.has(base)) return base; for (let n = 2; ; n++) if (!have.has(`${base} ${n}`)) return `${base} ${n}`; };
const mulTurn = (a: V3, b: V3) => mul3(L.turn(a), L.turn(b)), relTurn = (a: V3, b: V3) => { const m = L.turn(a); return mul3([m[0]!, m[3]!, m[6]!, m[1]!, m[4]!, m[7]!, m[2]!, m[5]!, m[8]!], L.turn(b)); }, mul3 = (a: number[], b: number[]) => [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => a[i * 3]! * b[j]! + a[i * 3 + 1]! * b[3 + j]! + a[i * 3 + 2]! * b[6 + j]!));
