import type { Ctx } from '../../core/module';
import type { Section } from '../../core/project';
import type { Transform, Vec3 } from '../../core/scene';
import { type About, MADE, type Made, type MadeKind, type SceneData, type SceneEdits, type State, type Value, type Vec, below, childrenOf, editsOf, emptyEdits, keysOf, make, sceneKey, shape, stateOf } from '../../../pack/shape/scene';
import type { Base, ScenePart } from './game';
import { type Freedom, type Axis, FREE, follow } from './math';

const DEG = 180 / Math.PI;
export type Source = 'prop' | 'light' | 'gate' | 'room' | 'spot' | 'use' | 'made';
export type Row = Record<string, Value> & { x: number; z: number };
export const split = (ref: string): [Source, string] => { const i = ref.indexOf(':'); return [ref.slice(0, i) as Source, ref.slice(i + 1)]; };
export const newId = (kind: string, taken: (id: string) => boolean): string => { for (;;) { const id = `${kind}-${Math.random().toString(36).slice(2, 8)}`; if (!taken(id)) return id; } };
export const vec = (v: Vec): Vec3 => ({ x: v[0], y: v[1], z: v[2] }), list = (v: Vec3): Vec => [v.x, v.y, v.z];

const FREEDOM: Record<Exclude<Source, 'made'>, Freedom> = { prop: { move: ['x', 'z'], rotate: ['y'], scale: 'uniform' }, light: { move: ['x', 'y', 'z'], rotate: [], scale: 'none' }, gate: { move: ['x', 'z'], rotate: ['y'], scale: 'none' }, use: { move: ['x', 'z'], rotate: ['y'], scale: 'none' }, room: { move: ['x', 'z'], rotate: [], scale: 'none' }, spot: { move: ['x', 'z'], rotate: ['y'], scale: 'none' } };
export const freedomOf = (source: Source, m?: Made): Freedom => { if (source !== 'made') return FREEDOM[source]; if (!m) return FREE; const k = MADE[m.kind]; return { move: [...k.move] as Axis[], rotate: [...k.rotate] as Axis[], scale: k.scale }; };
/** Lage eines Dings der Karte: Winkel im Spiel sind Bogenmaß, im Editor Grad */
export function rowTransform(s: Source, r: Row): Transform { const turn = s === 'spot' ? r.facing : r.rot, k = s === 'prop' ? Number(r.scale) : 1; return { position: { x: r.x, y: Number(r.y ?? 0), z: r.z }, rotation: { x: 0, y: Math.round(Number(turn ?? 0) * DEG * 1000) / 1000, z: 0 }, scale: { x: k, y: k, z: k } }; }
export function rowChange(s: Source, t: Transform): Record<string, Value> { const o: Record<string, Value> = { x: t.position.x, z: t.position.z }; if (s === 'light') o.y = t.position.y; if (s === 'prop' || s === 'gate' || s === 'use') o.rot = t.rotation.y / DEG; if (s === 'spot') o.facing = t.rotation.y / DEG; if (s === 'prop') o.scale = t.scale.x; return o; }

/** Alles, was der Szenen-Editor weiß und ändert. Eine Stelle für beide Module, damit jeder Weg denselben Verlaufsschritt und dieselbe Prüfung nimmt. */
export class Store {
  readonly section: Section<SceneData>; /** Neues gilt für jede Karte dieser Szene oder nur für diese */ scope: 'all' | 'seed' = 'seed'; private draft: SceneData | null = null; private cached: { data: unknown; base: number; e: SceneEdits } | null = null; private rows = new Map<string, { row: Row; from: Row }>(); private rowsFor: unknown = null; private states = new Map<string, State>(); version = 0;
  constructor(readonly ctx: Ctx) { this.section = ctx.project.section(shape); this.section.watch(() => { this.version++; ctx.scene.changed(); }); ctx.game.on('world', () => { this.version++; const b = this.base; if (b) this.scope = b.region === 'hub' ? 'all' : 'seed'; ctx.scene.changed(); }); ctx.game.bus.on('gone', () => { this.version++; ctx.scene.changed(); }); }
  get part(): ScenePart { return this.ctx.game.need().part<ScenePart>('scene'); }
  get base(): Base | null { const k = this.ctx.game.kit; return k?.world ? k.part<ScenePart>('scene').base() : null; }
  get data(): Readonly<SceneData> { return this.draft ?? this.section.data; }
  need(): Base { const b = this.base; if (!b) throw new Error('Dafür muss eine Szene laufen. Starte oben eine.'); return b; }

  /** Ereignisse und Händler, die in das laufende Gebiet passen */
  events(): { id: string; name: string; shop: boolean }[] { const b = this.base; if (!b) return []; if (this.near?.id !== b.id) this.near = { id: b.id, l: this.part.events().sort((x, y) => x.name.localeCompare(y.name, 'de')) }; return this.near.l; }
  /** Läuft vor jedem Eintrag in den Verlauf über den neuen Stand; Vorlagen halten so alle Stellen gleich. */ readonly after = new Set<(before: Readonly<SceneData>, now: SceneData) => void>();
  /** Arbeitsstand innerhalb von `together` */ get working(): SceneData { if (!this.draft) throw new Error('Nur innerhalb von together.'); this.half = null; return this.draft; }
  private near: { id: number; l: { id: string; name: string; shop: boolean }[] } | null = null;

  // ---- Lesen
  get edits(): SceneEdits { const b = this.base; if (!b) return emptyEdits(); const d = this.data; if (!this.draft && this.cached?.data === d && this.cached.base === b.id) return this.cached.e; if (this.draft) { if (!this.half) this.half = editsOf(d, b.spec); return this.half; } const e = editsOf(d, b.spec); this.cached = { data: d, base: b.id, e }; return e; }
  /** Zwischenstand während `together`; jedes Schreiben verwirft ihn */ private half: SceneEdits | null = null;
  about(ref: string): About { return this.edits.about[ref] ?? {}; }
  state(ref: string): State { if (this.draft) return stateOf(this.edits, this.data.layers, ref); if (this.rowsFor !== this.edits) this.forget(); let s = this.states.get(ref); if (!s) this.states.set(ref, (s = stateOf(this.edits, this.data.layers, ref))); return s; }
  made(id: string): Made | undefined { return this.edits.made[id]; }
  private forget() { this.rowsFor = this.edits; this.states.clear(); this.rows.clear(); const b = this.base; if (!b) return; const put = (s: Source, l: readonly ({ key: string } & object)[]) => { for (const q of l) this.rows.set(`${s}:${q.key}`, { row: null as never, from: q as unknown as Row }); }; put('prop', b.props); put('light', b.lights); put('gate', b.gates); put('room', b.rooms); put('use', b.uses); put('spot', [{ key: 'start', ...b.spawn }, ...(b.arena ? [{ key: 'arena', ...b.arena }] : [])]); }
  /** Ding der Karte samt Änderungen */
  row(ref: string): Row | null { const e = this.edits; if (this.draft) { const f = this.origin(ref); return f && { ...f, ...e.changed[ref] }; } if (this.rowsFor !== e) this.forget(); const q = this.rows.get(ref); if (!q) return null; return (q.row ??= e.changed[ref] ? { ...q.from, ...e.changed[ref] } : q.from); }
  origin(ref: string): Row | null { if (!this.rows.size || (!this.draft && this.rowsFor !== this.edits)) this.forget(); return this.rows.get(ref)?.from ?? null; }
  exists(ref: string) { const [s, k] = split(ref); return s === 'made' ? !!this.made(k) : !!this.row(ref); }
  transform(ref: string): Transform | null { const [s, k] = split(ref); if (s === 'made') { const m = this.made(k); return m ? { position: vec(this.placed(m)), rotation: vec(m.rot), scale: vec(m.size) } : null; } const r = this.row(ref); if (!r) return null; const t = rowTransform(s, r); if (s === 'prop') t.position.y = this.part.stand(r as never); return t; }
  /** Verankerte Objekte stehen auf dieser Karte an ihrem Ort, nicht an den gespeicherten Koordinaten */
  placed(m: Made): Vec { if (!m.anchor || !m.from) return m.at; const a = this.part.anchor(m.anchor); return a ? [m.at[0] - m.from[0] + a.x, m.at[1], m.at[2] - m.from[1] + a.z] : m.at; }
  freedom(ref: string): Freedom { const [s, k] = split(ref); if (ref === 'spot:arena') return { ...FREEDOM.room }; return freedomOf(s, s === 'made' ? this.made(k) : undefined); }
  kids(ref: string): string[] { const e = this.edits; if (this.tree?.e !== e) this.tree = { e, kids: childrenOf(e) }; return this.tree.kids.has(ref) ? below(this.tree.kids, ref) : []; }
  private tree: { e: SceneEdits; kids: Map<string, string[]> } | null = null;

  // ---- Schreiben
  /** Mehrere Änderungen als eine: ein Schritt im Verlauf, ein Nachbau der Karte */
  together(label: string, work: () => void, merge?: string): void {
    if (this.draft) return work(); const d = (this.draft = structuredClone(this.section.data) as SceneData); this.half = null; try { work(); } finally { this.draft = null; this.half = null; } for (const f of this.after) f(this.section.data, d); tidy(d); this.section.edit(label, (t) => { t.scenes = d.scenes; t.layers = d.layers; if (d.templates && Object.keys(d.templates).length) t.templates = d.templates; else delete t.templates; }, merge);
  }
  /** Eintrag der Szene, in dem dieses Objekt steht; Neues kommt in den gewählten Geltungsbereich */
  private home(ref: string): SceneEdits { this.half = null; const d = this.draft!, spec = this.need().spec, [s, k] = split(ref), keys = keysOf(spec); for (const key of [...keys].reverse()) { const e = d.scenes[key]; if (e && (s === 'made' ? e.made[k] : e.changed[ref] ?? e.about[ref])) return e; } const key = sceneKey(spec, this.scope === 'seed'); return (d.scenes[key] ??= emptyEdits()); }
  scopeOf(ref: string): 'all' | 'seed' | null { const b = this.base; if (!b) return null; const [s, k] = split(ref), has = (key: string) => { const e = this.data.scenes[key]; return !!e && !!(s === 'made' ? e.made[k] : e.changed[ref] ?? e.about[ref]); }; return b.region !== 'hub' && has(sceneKey(b.spec, true)) ? 'seed' : has(sceneKey(b.spec)) ? 'all' : null; }
  /** Verschiebt ein Objekt zwischen „jede Karte“ und „nur diese“ */
  setScope(refs: readonly string[], to: 'all' | 'seed') { const spec = this.need().spec, a = sceneKey(spec, to !== 'seed'), b = sceneKey(spec, to === 'seed'); if (a === b) return; this.together('Geltungsbereich ändern', () => { this.half = null; const d = this.draft!, x = d.scenes[a], y = (d.scenes[b] ??= emptyEdits()); if (!x) return; for (const r of refs) { const [s, k] = split(r); if (s === 'made' && x.made[k]) { y.made[k] = x.made[k]!; delete x.made[k]; } if (x.changed[r]) { y.changed[r] = { ...x.changed[r], ...y.changed[r] }; delete x.changed[r]; } if (x.about[r]) { y.about[r] = { ...x.about[r], ...y.about[r] }; delete x.about[r]; } } }); }
  tell(refs: readonly string[], label: string, a: Partial<About>, merge?: string) { this.together(label, () => { for (const r of refs) { const e = this.home(r), o = { ...e.about[r], ...a } as Record<string, unknown>; for (const k of Object.keys(o)) if (o[k] === undefined || o[k] === false || o[k] === '' || (Array.isArray(o[k]) && !(o[k] as unknown[]).length)) delete o[k]; if (Object.keys(o).length) e.about[r] = o as About; else delete e.about[r]; } }, merge); }
  /** Ändert Werte eines Dings der Karte; was wieder dem Original gleicht, verschwindet aus dem Projekt. */
  change(refs: readonly string[], label: string, c: Record<string, Value>, merge?: string) { this.together(label, () => { for (const r of refs) { const from = this.origin(r); if (!from) continue; const e = this.home(r), o = { ...e.changed[r], ...c }; for (const k of Object.keys(o)) if (same(o[k]!, from[k] ?? null)) delete o[k]; if (Object.keys(o).length) e.changed[r] = o; else delete e.changed[r]; } }, merge); }
  setMade(ids: readonly string[], label: string, fn: (m: Made) => void, merge?: string) { this.together(label, () => { for (const id of ids) { const m = this.home(`made:${id}`).made[id]; if (m) fn(m); } }, merge); }
  /** Neue Lage samt allem, was daran hängt */
  put(items: readonly { ref: string; t: Transform }[], label: string, merge?: string) {
    // Erst alles lesen, dann schreiben: Nach jedem Schreiben müsste der Stand sonst neu zusammengesetzt werden
    const done = new Set(items.map((i) => i.ref)), all = [...items]; for (const { ref, t } of items) { const kids = this.kids(ref), was = kids.length ? this.transform(ref) : null; if (was) for (const k of kids) if (!done.has(k)) { done.add(k); const c = this.transform(k); if (c) all.push({ ref: k, t: follow(c, was, t, this.freedom(k)) }); } }
    this.together(label, () => { for (const { ref, t } of all) this.lay(ref, t); }, merge);
  }
  private lay(ref: string, t: Transform) { const [s, k] = split(ref); if (s === 'made') { const m = this.home(ref).made[k]; if (!m) return; const p = this.placed(m); m.at = [t.position.x - p[0] + m.at[0], t.position.y, t.position.z - p[2] + m.at[2]]; m.rot = list(t.rotation); m.size = list(t.scale); } else { const c = rowChange(s, t); if (ref === 'spot:arena') delete c.facing; this.change([ref], '', c); } }
  add(kind: MadeKind, at: Vec, p: Record<string, Value> = {}, o: { name?: string; parent?: string; more?: Partial<Made> } = {}): string { this.need(); const id = newId(kind, (x) => Object.values(this.data.scenes).some((e) => !!e.made[x])); this.together(`${o.name ?? MADE[kind].title} erstellen`, () => { const e = this.home(`made:${id}`), m = make(kind, at, p, o.more); if (this.scope === 'all' && this.need().region !== 'hub') this.fasten(m, this.nearest(at)); if (kind === 'room') m.p.no = this.roomNo(); e.made[id] = m; if (o.name || o.parent) e.about[`made:${id}`] = { ...(o.name ? { name: o.name } : {}), ...(o.parent ? { parent: o.parent } : {}) }; }); return `made:${id}`; }
  /** Nächste freie Raumnummer. Sie bleibt dem Raum, damit sein Stand im laufenden Spiel erhalten bleibt. */
  private roomNo(): number { let n = 0; for (const e of Object.values(this.data.scenes)) for (const m of Object.values(e.made)) if (m.kind === 'room') n = Math.max(n, Number(m.p.no ?? 0) + 1); return n; }
  /** Anker, der auf jeder Karte dieser Szene vorkommt: Start, Bossraum oder Raum nach Nummer */
  nearest(at: Vec): string { const b = this.need(), l = [{ name: 'start', ...b.spawn }, ...b.rooms.map((r, i) => ({ name: r.type === 'boss' ? 'boss' : `r${i}`, x: r.x, z: r.z }))]; return l.reduce((p, q) => (Math.hypot(q.x - at[0], q.z - at[2]) < Math.hypot(p.x - at[0], p.z - at[2]) ? q : p)).name; }
  fasten(m: Made, name: string | null) { const at = this.placed(m); m.at = [...at]; delete m.anchor; delete m.from; if (name) { const a = this.part.anchor(name); if (a) { m.anchor = name; m.from = [a.x, a.z]; } } }
  /** Löscht eigene Objekte ganz; Dinge der Karte gelten als entfernt und lassen sich zurückholen. */
  remove(refs: readonly string[]) { const all = new Set(refs); for (const r of refs) for (const k of this.kids(r)) all.add(k); this.together(refs.length > 1 ? `${refs.length} Objekte löschen` : 'Löschen', () => { for (const r of all) { const e = this.home(r), [s, k] = split(r); if (s === 'made') { delete e.made[k]; delete e.about[r]; } else if (s === 'prop' || s === 'light' || s === 'gate' || s === 'use') e.about[r] = { ...e.about[r], off: true }; } }); }
  /** Dinge der Karte wieder wie im Spiel */
  restore(refs: readonly string[]) { this.together('Original wiederherstellen', () => { this.half = null; const d = this.draft!; for (const key of keysOf(this.need().spec)) { const e = d.scenes[key]; if (e) for (const r of refs) { delete e.changed[r]; delete e.about[r]; } } }); }
  parent(refs: readonly string[], to: string | null) { const bad = (r: string) => to !== null && (r === to || this.kids(r).includes(to)); this.tell(refs.filter((r) => !bad(r)), 'Umhängen', { parent: to ?? undefined }); }
  /** Kopierfähige Fassung: Dinge der Karte werden dabei zu eigenen Objekten */
  copyOf(ref: string): Clip | null {
    const [s, k] = split(ref), a = this.about(ref), about = { ...(a.name ? { name: a.name } : {}), ...(a.tags ? { tags: [...a.tags] } : {}), ...(a.layer ? { layer: a.layer } : {}), ...(a.link ? { link: { ...a.link } } : {}) }; if (s === 'made') { const m = this.made(k); if (!m) return null; const { anchor: _a, from: _f, ...own } = structuredClone(m); own.at = [...this.placed(m)]; return { own, about, kids: this.kidsOf(ref) }; }
    const r = this.row(ref), t = this.transform(ref); if (!r || !t) return null; if (s === 'prop') return { own: { kind: 'prop', at: [t.position.x, 0, t.position.z], rot: list(t.rotation), size: list(t.scale), p: { kind: r.kind!, variant: r.variant!, collide: r.soft ? 0 : Number(r.collide) / (Number(r.scale) || 1), glow: true } }, about, kids: [] };
    if (s === 'light') return { own: { ...make('light', [0, 0, 0], { type: 'point', color: r.color!, intensity: r.intensity!, range: r.range!, flicker: r.flicker! }), at: list(t.position) }, about, kids: [] }; const own = (kind: MadeKind, p: Record<string, Value>): Clip => ({ own: { ...make(kind, [t.position.x, 0, t.position.z], p), rot: list(t.rotation) }, about, kids: [] }); if (s === 'gate') return own('gate', { look: r.look!, len: r.len!, opens: r.closed ? 'script' : 'open' }); const p = s === 'use' ? asThing(r) : null; return p && own('thing', p);
  }
  private kidsOf(ref: string): Clip[] { this.kids(ref); return (this.tree?.kids.get(ref) ?? []).map((r) => this.copyOf(r)).filter((c): c is Clip => !!c); }
  /** Setzt Kopien ein. `shift` = Versatz */
  insert(clips: readonly Clip[], shift: Vec3): string[] { const out: string[] = []; this.need(); this.together(clips.length > 1 ? `${clips.length} Objekte einfügen` : 'Einfügen', () => { const map = new Map<string, string>(), one = (c: Clip, parent?: string): string => { const ref = this.add(c.own.kind, [0, 0, 0], {}, {}), id = split(ref)[1], e = this.home(ref), m = structuredClone(c.own); m.at = [m.at[0] + shift.x, m.at[1] + shift.y, m.at[2] + shift.z]; const was = e.made[id]!; if (was.anchor) this.fasten(m, was.anchor); if (m.kind === 'room') m.p.no = was.p.no!; e.made[id] = m; if (parent || Object.keys(c.about).length) e.about[ref] = { ...c.about, ...(parent ? { parent } : {}) }; for (const k of c.kids) one(k, ref); return ref; }; for (const c of clips) out.push(one(c)); void map; }); return out; }
  layer(name: string, v: { hidden?: boolean; locked?: boolean } | null) { this.together(v ? 'Ebene ändern' : 'Ebene löschen', () => { this.half = null; const d = this.draft!; if (v) d.layers[name] = { ...d.layers[name], ...v }; else { delete d.layers[name]; for (const e of Object.values(d.scenes)) for (const a of Object.values(e.about)) if (a.layer === name) delete a.layer; } }); }
  get layers(): string[] { const l = new Set(Object.keys(this.data.layers)); for (const e of Object.values(this.data.scenes)) for (const a of Object.values(e.about)) if (a.layer) l.add(a.layer); return [...l].sort((a, b) => a.localeCompare(b, 'de')); }
  get tags(): string[] { const l = new Set<string>(); for (const e of Object.values(this.data.scenes)) for (const a of Object.values(e.about)) for (const t of a.tags ?? []) l.add(t); return [...l].sort(); }
}
export interface Clip { own: Made; about: About; kids: Clip[] }
/** Ding der Karte als eigenes; was an einem Auftrag oder Ablauf hängt, lässt sich nicht nachbauen */
function asThing(r: Row): Record<string, Value> | null { const d = (k: string) => r[`data.${k}`]; if (d('event')) return { what: 'event', event: d('event')! }; switch (r.kind) { case 'chest': return { what: 'chest', tier: String(d('tier') ?? 1) }; case 'shrine': return { what: 'shrine', blessing: d('blessing') ?? 'might' }; case 'campfire': return { what: 'campfire' }; case 'resource': return { what: 'resource', resource: d('resource')!, amount: d('amount') ?? 3 }; case 'lore': return { what: 'lore', page: d('form') ?? 'page' }; case 'breakable': return { what: 'breakable', break: d('look') ?? 'urn' }; case 'npc': return { what: 'npc', npc: d('npc')! }; case 'exit_portal': return { what: 'portal' }; default: return null; } }
const same = (a: Value, b: Value) => a === b || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-6);
/** Wirft leere Einträge fort, damit das Projekt nur echte Änderungen enthält */
export function tidy(d: SceneData) { for (const [k, e] of Object.entries(d.scenes)) { for (const m of ['changed', 'about'] as const) for (const [r, v] of Object.entries(e[m])) if (!Object.keys(v).length) delete e[m][r]; if (!e.blank && !Object.keys(e.changed).length && !Object.keys(e.made).length && !Object.keys(e.about).length) delete d.scenes[k]; } }

const stores = new WeakMap<Ctx, Store>();
export const storeOf = (ctx: Ctx): Store => { let s = stores.get(ctx); if (!s) stores.set(ctx, (s = new Store(ctx))); return s; };
