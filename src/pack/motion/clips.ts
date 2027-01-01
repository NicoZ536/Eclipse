/**
 * Clips im laufenden Spiel. Sie setzen sich zwischen die gelöste Haltung einer Figur und ihren Stoff: `ChainSim.step` ist der erste Aufruf danach.
 * Ohne Clips bleibt alles unberührt; erst der erste Clip hängt sich ein, der letzte nimmt sich wieder heraus.
 */
import * as THREE from 'three';
import type { Actor, SimEvent } from '../../contracts/sim';
import { ChainSim } from '../../render/figures/anim/chains';
import type { BoneState } from '../../render/figures/anim/biped';
import type { Clip, Pose } from '../../render/figures/anim/pose';
import { signatureOf } from '../../render/figures/anim/people';
import { nameOf } from '../../render/figures/anim/gaits';
import { RiggedFigure } from '../../render/figures/figure';
import type { ViewHost } from '../section';
import { type ClipData, type ClipDoc, type When, forbidden } from '../shape/clips';
import { valuesAt } from '../shape/keys';
import { isKept } from '../shape/kept';
import { takeIndex } from './moves';
import { Local, ORDER, pose } from './skeleton';
import type { FigureParts } from '../shape/parts';
import { type Course, PartRig } from './parts/play';

/** Innenteile einer Figur, die der Clip liest. Eine Umbenennung dort fällt im Test `pack.clips.test.ts` auf. */
interface Inner { clip: Clip | null; clipName: string; u: number; inserted: boolean; loco: { phase: number }; gait4: { phase: number }; pacing: { x: number }; quad: boolean; stance: Pose; gesture: Clip | null; gestT: number; kind: string; doing?: string }
const inner = (f: RiggedFigure) => f as unknown as Inner;
interface Live { w: number; t: number; /** Zeit im letzten Bild, für Ereignisse */ was: number; on: boolean; born: number }
/** Vorgabe von außen (Vorschau, Film): dieser Clip an dieser Stelle, unabhängig von der Bewegung des Spiels */
export interface Forced { doc: ClipDoc; t: number; w: number }
const DEG = Math.PI / 180, e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(), col = new THREE.Color();

type FigureTarget = Extract<ClipDoc['target'], { kind: 'figure' }>;
/** Läuft diese Bewegung an dieser Figur gerade? Liefert ihre Zeit in der Einheit von `clock`, sonst null */
export function momentOf(f: RiggedFigure, a: Actor, doc: ClipDoc, /** Fassungen, die ein eigener Clip führt */ taken?: ReadonlySet<number>): number | null {
  const t = doc.target; if (t.kind !== 'figure' || !t.move) return null; const m = inner(f); return moveTime(f, m, a, t.move, t.take, doc.clock, taken);
}
/** `idle`, `gait`, `walk`, `run`, `sprint`, `always` · `clip:<Name>` · `act:<Fähigkeit>`, auch `act:<Fähigkeit>:<Clip>` für einen eingeschobenen · `stir:<Lage>` und `do:<Handlung>` für Gesten */
function moveTime(f: RiggedFigure, m: Inner, a: Actor, move: string, take: number | undefined, clock: ClipDoc['clock'], taken?: ReadonlySet<number>): number | null {
  if (move === 'always') return -1; const strolls = !m.clip && m.pacing.x >= 0.12; if (move === 'idle') return !m.clip && !strolls ? -1 : null; if (move === 'gait') return strolls ? (clock === 'gait' ? (m.quad ? m.gait4.phase : m.loco.phase) % 1 : -1) : null; /* nur eine Gangart; auf Zuruf und im Film gibt es keine */ if (move === 'walk' || move === 'run' || move === 'sprint') return strolls && a.anim.clip === move ? (clock === 'gait' ? (m.quad ? m.gait4.phase : m.loco.phase) % 1 : -1) : null;
  const at = move.indexOf(':'), kind = move.slice(0, at), name = move.slice(at + 1), fits = (c: Clip | null) => (take === undefined ? !taken || !taken.has(takeIndex(f.model, move, c, m.stance)) : takeIndex(f.model, move, c, m.stance) === take);
  if (kind === 'stir' || kind === 'do') { if (!m.gesture || (kind === 'do' ? m.kind !== 'act' || m.doing !== name : m.kind !== name) || !fits(m.gesture)) return null; return clock === 'move' ? Math.min(1, m.gestT / m.gesture.dur) : -1; }
  if (!m.clip) return null; if (kind === 'act') { const [id, slipped] = name.split(':'); if (a.action?.id !== id || m.inserted !== !!slipped || (slipped && slipped !== m.clipName)) return null; } else if (m.clipName !== name || (a.action && !m.inserted && ownMove(f, a.action.id))) return null; return fits(m.clip) ? (clock === 'move' ? m.u : -1) : null;
}
const ownMove = (f: RiggedFigure, id: string) => !!(f.model.moves ?? signatureOf(f.model.key))?.[id];

export class Motion {
  /** Vorgaben je Figur, stärker als alles aus dem Projekt */ readonly forced = new WeakMap<RiggedFigure, Forced[]>(); /** während der Bearbeitung ausgesetzte Clips */ readonly paused = new Set<string>(); /** Figuren der Vorschau: Clips gelten sofort ganz, ohne Einblendung */ readonly eager = new WeakSet<RiggedFigure>(); /** … und lösen dort keine Ereignisse in der Welt aus */ readonly silent = new WeakSet<RiggedFigure>();
  /** Figuren der Vorschau: Clips, die in Sekunden zählen, stehen immer an der Stelle, die der Editor zeigt, auch wenn sie eben erst entstanden sind */ readonly lead = new WeakMap<RiggedFigure, () => number>();
  /** Vorschau freier Clips: Kennung → feste Zeit statt der eigenen Uhr */ readonly held = new Map<string, number>(); /** Der Editor sieht hier die Haltung, ehe der bearbeitete Clip darüberkommt */ probe: { fig: RiggedFigure; id: string; /** … oder ehe diese Ebene des Clips darüberkommt */ layer?: string; q: THREE.Quaternion[]; p: THREE.Vector3[]; s: Float32Array } | null = null;
  /** Rechnet nach allen Clips auf der fertigen Haltung weiter: Haltungen, Mimik und Blick des Films (./limbs.ts) */ readonly late = new WeakMap<RiggedFigure, (L: Local, f: RiggedFigure, dt: number) => void>(); /** Rechnet diese Figur gerade ihre Haltung aus? */ running(f: RiggedFigure) { return this.now === f; }
  /** Clip für alle Fassungen → Fassungen, für die es einen genaueren gibt: Der geht vor */ private taken = new Map<string, Set<number>>();
  private byFigure = new Map<string, [string, ClipDoc][]>(); private free: [string, ClipDoc][] = []; private live = new WeakMap<RiggedFigure, Map<string, Live>>(); private locals = new WeakMap<object, Local>(); private off: (() => void)[] = []; private users = 0; private now: RiggedFigure | null = null; private who: Actor | null = null; private figs = new Set<RiggedFigure>();
  /** Eigener Maßstab der Knochen, solange ein Clip ihn verändert hat. Das Spiel schreibt ihn nicht jedes Bild neu; ohne Zurückgeben wüchse die Figur Bild für Bild weiter. */ private sized = new Map<RiggedFigure, { S: BoneState; own: Float32Array }>();
  /** Auf Zuruf laufende Clips je Figur (Kennung des Wesens) */ private asked = new Map<number, { doc: ClipDoc; s: Live; left: number; all: number }>();
  /** Zeit der freien Clips (Objekte, Kamera) */ private clocks = new Map<string, Live>(); private called = new Map<string, number>(); private roots = new Map<string, { o: THREE.Object3D; base: Base }[]>(); private looked = 0; private rigged: { update: (...a: never[]) => void } | null = null;
  constructor(private host: ViewHost, private noise: (e: { name: string; gain: number; rate: number; x: number; z: number }) => void) {}

  /** alle Clips des Projekts, auch die nur auf Zuruf laufen */ docs: Readonly<ClipData['clips']> = {};
  set(data: Readonly<ClipData>): void {
    this.docs = data.clips; this.byFigure.clear(); this.free = []; for (const [id, d] of Object.entries(data.clips)) { if (forbidden(d)) continue; if (d.target.kind === 'figure') { if (!d.target.move) continue; const l = this.byFigure.get(d.target.figure); if (l) l.push([id, d]); else this.byFigure.set(d.target.figure, [[id, d]]); } else this.free.push([id, d]); }
    this.taken.clear(); for (const l of this.byFigure.values()) for (const [id, d] of l) { const t = d.target as FigureTarget; if (t.take !== undefined) continue; const own = l.flatMap(([, x]) => { const y = x.target as FigureTarget; return y.move === t.move && y.take !== undefined ? [y.take] : []; }); if (own.length) this.taken.set(id, new Set(own)); }
    for (const id of [...this.clocks.keys()]) if (!this.free.some(([i]) => i === id)) this.clocks.delete(id); this.release(); this.hook(this.byFigure.size > 0 || this.free.length > 0, 'data');
  }
  private wants = new Set<string>();
  /** Hängt sich ein, solange ihn jemand braucht. */
  hook(on: boolean, by: string) { if (on) this.wants.add(by); else this.wants.delete(by); if (this.wants.size && !this.users) this.install(); else if (!this.wants.size && this.users) { for (const f of this.off.splice(0)) f(); this.users = 0; this.release(); } }
  private install() {
    this.users = 1; const self = this, F = RiggedFigure.prototype, update = F.update, step = ChainSim.prototype.step;
    F.update = function (this: RiggedFigure, a, dt, s) { const was = self.now, wasWho = self.who; self.now = this; self.who = a; self.unscale(this); try { update.call(this, a, dt, s); } finally { self.now = was; self.who = wasWho; } self.surface(this); };
    ChainSim.prototype.step = function (this: ChainSim, ...args) { const f = self.now, a = self.who; if (f && a) self.run(f, a, args[1]); return step.apply(this, args); };
    this.off.push(() => { F.update = update; ChainSim.prototype.step = step; for (const f of [...this.sized.keys()]) this.unscale(f); }); const rig = (this.host.render as unknown as { rig?: { update: (s: unknown, dt: number) => void; cam: THREE.PerspectiveCamera } }).rig;
    if (rig) { const before = rig.update; rig.update = (s, dt) => { before.call(rig, s, dt); self.around(rig.cam, dt); }; this.off.push(() => { rig.update = before; }); }
  }

  // ---- Figuren
  /** fertig gelöste Haltung der Vorschaufigur, ehe ein Clip darüberkam */ private solved = new WeakMap<RiggedFigure, { S: BoneState; q: THREE.Quaternion[]; p: THREE.Vector3[]; s: Float32Array; a: Actor }>();
  /** Legt die Clips noch einmal auf dieselbe Haltung, ohne dass Zeit vergeht. Ein winziger Rechenschritt täte es nicht: Griffe und Füße nehmen ihre Geschwindigkeit aus der Schrittweite und sprängen. Liefert `false`, wenn es noch nichts zu wiederholen gibt. */
  again(f: RiggedFigure, by?: Actor): boolean {
    const k = this.solved.get(f), a = by ?? k?.a as Actor, F = f as unknown as { chains: ChainSim; onChain: number[]; skel: { boneMatrices: Float32Array; touch(): void }; effects(a: Actor, dt: number, s: null): void }, { S } = f; if (!k || k.S !== S || !this.users) return false; this.unscale(f); k.q.forEach((x, i) => S.q[i]!.copy(x)); k.p.forEach((x, i) => S.p[i]!.copy(x)); S.s.set(k.s); F.effects(a, 1e-5, null);
    const was = this.now, wasWho = this.who; this.now = f; this.who = a; try { f.root.updateWorldMatrix(true, false); F.chains.step(f.root.matrixWorld, 1e-5, f.root.scale.x); } finally { this.now = was; this.who = wasWho; } for (const i of F.onChain) { const s = S.s[i]!; S.follow(i); S.s[i] = s; } S.toMatrices(F.skel.boneMatrices); F.skel.touch(); this.surface(f); return true;
  }
  /** örtliche Haltung einer Figur, wie sie der Clip zuletzt gelesen hat */ localOf(f: RiggedFigure): Local { let L = this.locals.get(f.S); if (!L) this.locals.set(f.S, (L = new Local(f.S))); return L; }
  /** Lässt die Clips einer Figur von vorn beginnen. */ restart(f: RiggedFigure) { this.live.delete(f); this.rigs.get(f)?.reset(); }
  // ---- Teile, die unabhängig von der Figur stehen (./parts)
  private rigs = new WeakMap<RiggedFigure, PartRig>(); private outfits: Readonly<Record<string, FigureParts>> = {}; /** Teile einer Rolle im Film */ readonly staged = new WeakMap<RiggedFigure, Course>();
  /** dauerhafte Änderungen aus dem Projekt */ outfit(data: Readonly<Record<string, FigureParts>>) { this.outfits = data; this.hook(Object.keys(data).length > 0, 'teile'); }
  outfitOf(f: RiggedFigure): FigureParts | null { const id = nameOf(f.model.key); return Object.hasOwn(this.outfits, id) ? this.outfits[id]! : null; }
  /** Teile dieser Figur; `make` legt sie an, wenn sie noch niemand gebraucht hat */ partsOf(f: RiggedFigure): PartRig | null; partsOf(f: RiggedFigure, make: true): PartRig; partsOf(f: RiggedFigure, make = false): PartRig | null { let r = this.rigs.get(f); if (r?.stale) { const keep = [...r.wanted], { other } = r; r.dispose(); this.rigs.set(f, (r = new PartRig(f))); r.other = other; for (const x of keep) r.wanted.add(x); } if (!r && make) this.rigs.set(f, (r = new PartRig(f))); return r ?? null; }
  private holding(f: RiggedFigure) { return this.rigs.has(f) || this.staged.has(f) || !!this.outfitOf(f); }
  private hang(f: RiggedFigure, L: Local, l: Course[], dt: number) { const film = this.staged.get(f), look = this.outfitOf(f); if (film) l.push(film); if (!l.length && !look && !this.rigs.has(f)) return; const r = this.partsOf(f, true); r.setLook(look); r.run(L, l, dt); }
  /** Zeit eines Clips an dieser Figur, falls er gerade wirkt */ timeOf(f: RiggedFigure, id: string): number | null { const s = this.live.get(f)?.get(id); return s && s.w > 0 ? s.t : null; }
  private unscale(f: RiggedFigure) { const x = this.sized.get(f); if (!x) return; this.sized.delete(f); if (x.S === f.S) f.S.s.set(x.own); }
  private run(f: RiggedFigure, a: Actor, dt: number) {
    const given = this.forced.get(f), own = this.ask(a, f, dt), force = own ? [...(given ?? []), own] : given, docs = this.byFigure.get(nameOf(f.model.key)); const late = this.late.get(f); if (!force && !docs && !late && this.probe?.fig !== f && !this.holding(f)) return; const parts: Course[] = []; let L = this.locals.get(f.S); if (!L) this.locals.set(f.S, (L = new Local(f.S))); this.figs.add(f); const spy = this.probe?.fig === f ? this.probe : null, peek = () => { L.q.forEach((x, i) => spy!.q[i]!.copy(x)); L.p.forEach((x, i) => spy!.p[i]!.copy(x)); spy!.s.set(L.s); }, look = () => { L.read(); peek(); }, stop = spy?.layer ? { layer: spy.layer, look: peek } : undefined;
    const sizes = f.S.s.slice(); if (this.lead.has(f) || this.staged.has(f)) { let k = this.solved.get(f); if (k?.S !== f.S) this.solved.set(f, (k = { S: f.S, q: f.S.q.map((x) => x.clone()), p: f.S.p.map((x) => x.clone()), s: sizes, a })); else { f.S.q.forEach((x, i) => k!.q[i]!.copy(x)); f.S.p.forEach((x, i) => k!.p[i]!.copy(x)); k.s = sizes; k.a = a; } }
    if (docs) { let map = this.live.get(f); if (!map) this.live.set(f, (map = new Map())); for (const [id, d] of docs) { if (spy?.id === id) look(); if (this.paused.has(id)) continue; let s = map.get(id); if (!s) map.set(id, (s = { w: 0, t: 0, was: -1, on: false, born: 0 })); this.advance(s, d, momentOf(f, a, d, this.taken.get(id)), dt); if (this.eager.has(f)) s.w = s.on ? 1 : 0; const lead = d.clock === 'sec' && s.on && d.target.kind === 'figure' && d.target.move !== 'always' ? this.lead.get(f) : undefined; if (lead) s.t = Math.min(d.dur, lead()); if (s.w > 0) { pose(L, d, s.t, s.w, spy?.id === id ? stop : undefined); if (d.parts) parts.push({ id, tracks: d.parts, t: s.t, w: s.w }); if (s.on && !this.silent.has(f)) this.events(d, s, a, f.root.position); } } }
    if (spy && !docs?.some(([id]) => id === spy.id)) look(); if (force) for (const x of force) pose(L, x.doc, x.t, x.w, x === force[0] ? stop : undefined); if (force) force.forEach((x, i) => { if (x.doc.parts) parts.push({ id: `forced${i}`, tracks: x.doc.parts, t: x.t, w: x.w }); }); late?.(L, f, dt); this.hang(f, L, parts, dt); if (sizes.some((x, i) => x !== f.S.s[i])) this.sized.set(f, { S: f.S, own: sizes });
  }
  /** Gewicht und Zeit eines Clips weiterführen. `at` null = die Bewegung läuft nicht, −1 = sie zählt in Sekunden */
  private advance(s: Live, d: ClipDoc, at: number | null, dt: number) {
    const on = at !== null; if (on && !s.on && s.w <= 0.001) { s.t = 0; s.was = -1; s.born = 0; } s.on = on; if (on) { s.was = at! >= 0 && at! < s.was ? -1 : s.t; if (s.born === 0) s.was = -1; s.born++; if (at! >= 0) s.t = Math.min(at!, d.dur); else if (s.born > 1) { s.t += dt; if (s.t > d.dur) { if (d.loop) { s.t %= d.dur; s.was = -1; } else s.t = d.dur; } } }
    // ein einmaliger Clip, der in Sekunden zählt, blendet an seinem Ende von selbst aus
    const over = on && at! < 0 && !d.loop && s.t >= d.dur - d.fadeOut, goal = on && !over ? 1 : 0, len = goal ? d.fadeIn : d.fadeOut; s.w = len <= 0 ? goal : Math.min(1, Math.max(0, s.w + (goal ? dt : -dt) / len));
  }
  private events(d: ClipDoc, s: Live, a: Actor | null, at: { x: number; z: number }) { for (const x of d.events) if (x.t > s.was && x.t <= s.t) this.fire(x, a, at); }
  /** Löst ein Ereignis aus; auch für die Vorschau */
  fire(x: ClipDoc['events'][number], a: Actor | null, at: { x: number; z: number }) {
    const { host } = this, s = host.app.session, send = (ev: SimEvent) => { if (s) host.render.handle(ev, s); }; if (x.kind === 'sound' && x.name) this.noise({ name: x.name, gain: x.gain ?? 1, rate: x.rate ?? 1, x: at.x, z: at.z }); else if (x.kind === 'step') { if (s && a) host.audio.handle({ type: 'step', actorId: a.id }, s); }
    else if (x.kind === 'effect' && x.name) send({ type: 'fx', fx: x.name, x: at.x, z: at.z, r: 1.4 * (x.gain ?? 1), element: 'physical' }); else if (x.kind === 'hit') { const rig = (host.render as unknown as { rig?: { shake(x: number, z: number, p: number): void } }).rig; rig?.shake(at.x, at.z, 0.35 * (x.gain ?? 1)); send({ type: 'fx', fx: 'impact_physical', x: at.x, z: at.z, r: 1.2 * (x.gain ?? 1), element: 'physical' }); }
  }
  /** Farbe, Deckkraft und Sichtbarkeit: nach `effects`, das sie in jedem Bild neu setzt */
  private surface(f: RiggedFigure) {
    this.rigs.get(f)?.finish();
    const given = this.forced.get(f), q = this.askedOf(f), own = q && { doc: q.doc, t: q.s.t, w: q.s.w }, force = own ? [...(given ?? []), own] : given, map = this.live.get(f), docs = this.byFigure.get(nameOf(f.model.key)); if (!force && !map) return; const all: Forced[] = []; if (docs && map) for (const [id, d] of docs) { const s = map.get(id); if (s && s.w > 0 && !this.paused.has(id)) all.push({ doc: d, t: s.t, w: s.w }); } if (force) all.push(...force);
    for (const x of all) for (const t of x.doc.tracks) { if (t.bone || t.mute || !t.keys.length) continue; const u = f.mat.u; if (t.prop === 'opacity') { const k = 1 + (Math.min(1, Math.max(0, valuesAt(t.keys, x.t)[0]!)) - 1) * x.w; if (k < 1) { u.uFade.value = Math.min(u.uFade.value, k); f.mat.cut(true); if (k < 0.03) f.mesh.visible = false; if (f.shadow && k < 0.4) f.shadow.visible = false; } } else if (t.prop === 'visible') { if (valuesAt(t.keys, x.t)[0]! < 0.5 && x.w >= 0.5) { f.mesh.visible = false; if (f.shadow) f.shadow.visible = false; } } else if (t.prop === 'color') { const [r, g, b, k] = valuesAt(t.keys, x.t) as [number, number, number, number], s = Math.min(1, Math.max(0, k)) * x.w; if (s > u.uFlash.value.w) { col.setRGB(r, g, b, THREE.SRGBColorSpace); u.uFlash.value.set(col.r, col.g, col.b, s); } } }
  }

  // ---- Objekte und Kamera
  /** Startet einen Clip mit dem Auslöser „auf Zuruf“ */ call(id: string) { this.called.set(id, 1); }
  /** Lässt ein Wesen `sec` Sekunden lang einen eigenen Clip machen. Ist er kürzer, wiederholt er sich, sofern er es soll; sonst blendet er aus. */
  perform(actorId: number, id: string, sec: number) { const doc = Object.hasOwn(this.docs, id) ? this.docs[id] : undefined; if (!doc || doc.target.kind !== 'figure' || forbidden(doc)) return; this.asked.set(actorId, { doc, s: { w: 0, t: 0, was: -1, on: false, born: 0 }, left: sec, all: Math.max(0.01, sec) }); this.hook(true, 'ask'); }
  /** Führt den zugerufenen Clip eines Wesens weiter; null = es hat keinen */
  private ask(a: Actor, f: RiggedFigure, dt: number): Forced | null {
    const q = this.asked.get(a.id); if (!q || this.silent.has(f)) return null; q.left -= dt; /* Zählt der Clip nicht in Sekunden, füllt er die ganze Zeit einmal */ this.advance(q.s, q.doc, q.left <= q.doc.fadeOut || a.dead ? null : q.doc.clock === 'sec' ? -1 : (1 - q.left / q.all) * q.doc.dur, dt); if (q.left <= 0 || (!q.s.on && q.s.w <= 0)) { this.asked.delete(a.id); return null; } if (q.s.on) this.events(q.doc, q.s, a, f.root.position); return { doc: q.doc, t: q.s.t, w: q.s.w };
  }
  private askedOf(f: RiggedFigure) { if (!this.asked.size) return null; for (const [id, x] of (this.host.render as unknown as { stage?: { figs: Map<number, unknown> } }).stage?.figs ?? []) if (x === f) return this.asked.get(id) ?? null; return null; }
  private due(w: When, id: string, at: { x: number; z: number } | null): boolean {
    if (w.on === 'always') return true; if (w.on === 'call') return this.called.has(id); if (w.on === 'near') { const s = this.host.app.session, me = s?.state.actors.find((a) => a.id === s.localId); return !!me && !!at && Math.hypot(me.x - at.x, me.z - at.z) <= w.radius; }
    const s = this.host.app.session; if (!s) return false; for (const f of this.figs) { if (nameOf(f.model.key) !== w.figure) continue; const a = s.state.actors.find((x) => (this.host.render as unknown as { stage?: { figs: Map<number, unknown> } }).stage?.figs.get(x.id) === f); if (a && moveTime(f, inner(f), a, w.move, undefined, 'sec') !== null) return true; } return false;
  }
  private around(cam: THREE.PerspectiveCamera, dt: number) {
    if (this.free.some(([, d]) => (d.target.kind === 'camera' || d.target.kind === 'object') && d.target.when.on === 'move')) for (const f of this.stageFigures()) this.figs.add(f);
    for (const [id, d] of this.free) {
      if (this.paused.has(id)) continue; const t = d.target; if (t.kind === 'figure') continue; let s = this.clocks.get(id); if (!s) this.clocks.set(id, (s = { w: 0, t: 0, was: -1, on: false, born: 0 })); const list = t.kind === 'object' ? this.find(t.object, id) : []; const at = list[0]?.o.position ?? null, near = t.kind === 'camera' ? cam.position : at;
      const fixed = this.held.get(id); if (fixed !== undefined) { s.t = fixed; s.w = 1; s.on = false; } else this.advance(s, d, this.due(t.when, id, near) ? -1 : null, dt); if (t.when.on === 'call' && !d.loop && s.t >= d.dur) this.called.delete(id); if (s.on) this.events(d, s, null, near ?? cam.position); if (t.kind === 'camera') { if (!(this.host as unknown as { view?: { free: boolean } }).view?.free) camera(cam, d, s.t, s.w); } else for (const x of list) object(x.o, x.base, d, s.t, s.w);
    }
  }
  private stageFigures(): RiggedFigure[] { const st = (this.host.render as unknown as { stage?: { figs: Map<number, unknown> } }).stage; return st ? [...st.figs.values()].filter((f): f is RiggedFigure => f instanceof RiggedFigure) : []; }
  /** Bildobjekte zu `thing:<Art>` oder `node:<Kennung>`; gesucht wird höchstens viermal je Sekunde */
  find(ref: string, id = ref): { o: THREE.Object3D; base: Base }[] {
    const have = this.roots.get(id), now = performance.now(); if (have?.length && have.every((x) => x.o.parent) && now - this.looked < 1500) return have; if (have && now - this.looked < 250) return have; this.looked = now; const scene = (this.host.render as unknown as { scene?: THREE.Scene }).scene, out: THREE.Object3D[] = [], key = ref.slice(ref.indexOf(':') + 1);
    if (scene) { if (ref.startsWith('thing:')) { const l = this.host.app.session?.state.interactables.filter((i) => (i.kind === key || String(i.id) === key) && !isKept(i.kind)) ?? []; if (l.length) scene.traverse((o) => { if ((o as THREE.Group).isGroup && o.children.length && l.some((i) => Math.abs(o.position.x - i.x) < 1e-3 && Math.abs(o.position.z - i.z) < 1e-3)) out.push(o); }); } else scene.traverse((o) => { if (o.name === key || o.userData.ref === key || o.userData.id === key) out.push(o); }); }
    for (const x of have ?? []) if (!out.includes(x.o)) restore(x.o, x.base); const next = out.map((o) => have?.find((x) => x.o === o) ?? { o, base: remember(o) }); this.roots.set(id, next); return next;
  }
  /** Stellt alle Objekte wieder so hin, wie das Spiel sie kennt. */
  private release() { for (const l of this.roots.values()) for (const x of l) restore(x.o, x.base); this.roots.clear(); this.figs.clear(); }
  world() { for (const f of [...this.sized.keys()]) this.unscale(f); this.clocks.clear(); this.called.clear(); this.asked.clear(); this.hook(false, 'ask'); this.release(); }
}

// ---- einzelne Objekte
export interface Base { auto: boolean; rot: THREE.Quaternion; scale: THREE.Vector3; y: number; visible: boolean; skins: { m: THREE.Mesh; own: THREE.Material | THREE.Material[]; copy: THREE.Material[] | null }[] }
export function remember(o: THREE.Object3D): Base { const skins: Base['skins'] = []; o.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) skins.push({ m, own: m.material, copy: null }); }); return { auto: o.matrixAutoUpdate, rot: o.quaternion.clone(), scale: o.scale.clone(), y: o.position.y, visible: o.visible, skins }; }
export function restore(o: THREE.Object3D, b: Base) { o.matrixAutoUpdate = b.auto; o.visible = b.visible; o.updateMatrix(); for (const s of b.skins) if (s.copy) { s.m.material = s.own; for (const m of s.copy) m.dispose(); s.copy = null; } }
/** Bewegt ein Objekt gegen seine Lage im Spiel. Ort und Drehung selbst bleiben unberührt; nur die Matrix trägt den Clip, damit Regeln und Umgebung weiter dieselben Werte sehen. */
export function object(o: THREE.Object3D, b: Base, d: ClipDoc, t: number, w: number) {
  const at = v.copy(o.position), rot = q.copy(o.quaternion); let size = 1, seen = true; const tint: number[] = []; let clear = 1;
  for (const k of d.tracks) { if (k.mute || !k.keys.length) continue; const x = valuesAt(k.keys, t); if (k.prop === 'pos') { at.x += x[0]! * w; at.y += x[1]! * w; at.z += x[2]! * w; } else if (k.prop === 'rot') rot.multiply(new THREE.Quaternion().setFromEuler(e.set(x[0]! * DEG * w, x[1]! * DEG * w, x[2]! * DEG * w, ORDER))); else if (k.prop === 'scale') size *= 1 + (Math.max(0, x[0]!) - 1) * w; else if (k.prop === 'visible') seen = seen && (x[0]! >= 0.5 || w < 0.5); else if (k.prop === 'opacity') clear = 1 + (Math.min(1, Math.max(0, x[0]!)) - 1) * w; else if (k.prop === 'color') tint.push(...x); }
  o.matrixAutoUpdate = false; /* Ob ein Objekt der Karte zu sehen ist, setzt die Umgebung danach selbst: Ausblenden heißt darum verschwindend klein */ if (!seen) size = 1e-5; o.matrix.compose(at, rot, new THREE.Vector3(size, size, size).multiply(o.scale)); o.matrixWorldNeedsUpdate = true; const dress = clear < 1 || (tint[3] ?? 0) > 0; if (!dress && !b.skins.some((s) => s.copy)) return;
  for (const s of b.skins) { const own = Array.isArray(s.own) ? s.own : [s.own]; if (!s.copy) { s.copy = own.map((m) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; return c; }); s.m.material = Array.isArray(s.own) ? s.copy : s.copy[0]!; } s.copy.forEach((c, i) => { const from = own[i] as THREE.MeshLambertMaterial, to = c as THREE.MeshLambertMaterial; if (to.transparent !== (clear < 1 || from.transparent)) { to.transparent = clear < 1 || from.transparent; to.needsUpdate = true; } to.opacity = from.opacity * clear; if (from.color && to.color) to.color.copy(from.color).lerp(col.setRGB(tint[0] ?? 1, tint[1] ?? 1, tint[2] ?? 1, THREE.SRGBColorSpace), Math.min(1, Math.max(0, (tint[3] ?? 0) * w))); }); }
}
/** Verschiebt die Kamera entlang ihrer eigenen Achsen: rechts, oben, zurück */
export function camera(cam: THREE.PerspectiveCamera, d: ClipDoc, t: number, w: number) {
  if (w <= 0) return; for (const k of d.tracks) { if (k.mute || !k.keys.length) continue; const x = valuesAt(k.keys, t); if (k.prop === 'pos') cam.position.add(v.set(x[0]! * w, x[1]! * w, x[2]! * w).applyQuaternion(cam.quaternion)); else if (k.prop === 'rot') cam.quaternion.multiply(q.setFromEuler(e.set(x[0]! * DEG * w, x[1]! * DEG * w, x[2]! * DEG * w, ORDER))); else if (k.prop === 'roll') cam.rotateZ(x[0]! * DEG * w); else if (k.prop === 'fov') { const f = Math.min(110, Math.max(8, cam.fov + x[0]! * w)); if (f !== cam.fov) { cam.fov = f; cam.updateProjectionMatrix(); } } } cam.updateMatrixWorld();
}
/** Klangname an die Klangausgabe; leise ohne freigegebenen Ton */
export const speaker = (host: ViewHost) => (x: { name: string; gain: number; rate: number; x: number; z: number }) => { const a = host.audio as unknown as { ctx?: AudioContext | null; play?(c: object): void }; if (a.ctx) a.play?.({ name: x.name, bus: 'world', prio: 2, db: 20 * Math.log10(Math.max(0.01, x.gain)), rate: x.rate, at: { x: x.x, z: x.z } }); };
