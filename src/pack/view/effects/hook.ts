/**
 * Eingriff ins Effektsystem des Spiels (render/fx): Er weiß bei jedem Zeichenaufruf, zu welchem Effekt er gehört, auch bei verzögerten.
 * So lassen sich die Rezepte des Spiels mitschneiden, regeln und ersetzen, ohne dass das Spiel davon weiß. Angemeldet ist er nur, solange ihn jemand braucht.
 */
import type * as T from 'three';
import type { GameSession } from '../../../contracts/app';
import type { Projectile, Shape, SimEvent, Zone } from '../../../contracts/sim';
import { FORM } from '../../../render/fx/zonesUpright';
import { ZONE_SOLID } from '../../../render/fx/zonesModels';
import { Stage } from '../../../render/fx/recipes/util';
import type { FxKit } from '../../../render/fx/types';
import { type Layer, type Whole, LIMITS, NORMAL, countOf, flightOf, isNormal } from '../../shape/effects';
import { type At, type Call, type Ground, type Shot, type Sound, distance, fitOf, toCall, turned } from './calls';

/** Eine Auslösung: was mit ihren Aufrufen geschieht */
export interface Run { at: At; all: Whole; /** nichts davon zeichnen */ mute?: boolean; /** Mitschnitt; `t` = Zeit seit Beginn */ tape?(call: Call, t: number): void; born: number }
interface Raw { emit: FxKit['emit']; debris: FxKit['debris']; rise: FxKit['rise']; decal: FxKit['decal']; pillar: FxKit['pillar']; beam: FxKit['beam']; lance: FxKit['lance']; slash: FxKit['slash'] }

let now: Run | null = null, users = 0, undo: (() => void) | null = null; const watches = new Map<object, Watch>();
/** Führt etwas im Namen einer Auslösung aus. */
export function within<R>(run: Run | null, work: () => R): R { const was = now; now = run; try { return work(); } finally { now = was; } }

/** So viele Flächen und so viele Geschosse eigener Effekte zugleich; das Spiel selbst hat Platz für 72 */ const GHOSTS = 16;
const shapeOf = (g: Ground): Shape => (g.form === 'rect' ? { k: 'rect', l: g.r, w: g.w } : g.form === 'cone' ? { k: 'cone', r: g.r, arc: g.arc } : g.form === 'ring' ? { k: 'ring', r: g.r, inner: g.r * g.hole } : { k: 'circle', r: g.r });
/** Flächen und Geschosse, die nur das Bild kennt. Sie stehen nie im Zustand der Simulation: Die Zeichner bekommen eine Sicht darauf, in der sie dazugehören. */
class Ghosts {
  private zones: { z: Zone; born: number }[] = []; private shots: { p: Projectile; c: Shot; born: number }[] = []; private next = -1e6;
  ground(c: Ground, now: number) { if (this.zones.length < GHOSTS) this.zones.push({ born: now, z: { id: this.next--, look: c.look, element: 'physical', team: 'heroes', ownerId: 0, x: c.x, z: c.z, rot: c.dir, shape: shapeOf(c), t: 0, arm: 0, life: c.life, followId: 0, tags: [], mem: {} } }); }
  shot(c: Shot, now: number) { if (this.shots.length < GHOSTS) this.shots.push({ born: now, c, p: { id: this.next--, look: c.look, element: 'physical', team: 'heroes', ownerId: 0, x: c.x, z: c.z, px: c.x, pz: c.z, y: c.y, dir: c.dir, speed: c.speed, radius: c.r, life: flightOf(c.len, c.speed), pierce: 0, homing: 0, targetId: 0, mem: {} } }); }
  clear() { this.zones.length = this.shots.length = 0; }
  view(s: GameSession, now: number): GameSession {
    if (!this.zones.length && !this.shots.length) return s; this.zones = this.zones.filter((g) => now - g.born < g.z.life); this.shots = this.shots.filter((g) => now - g.born < g.p.life);
    for (const { z, born } of this.zones) z.t = now - born; for (const { p, c, born } of this.shots) { const t = now - born, k = t / p.life, far = Math.min(c.len, t * c.speed); p.x = p.px = c.x + Math.sin(c.dir) * far; p.z = p.pz = c.z + Math.cos(c.dir) * far; p.y = Math.max(0.05, c.y + 4 * c.lift * k * (1 - k)); }
    const state = Object.create(s.state, { zones: { value: [...s.state.zones, ...this.zones.map((g) => g.z)] }, projectiles: { value: [...s.state.projectiles, ...this.shots.map((g) => g.p)] } }) as GameSession['state']; return Object.create(s, { state: { value: state } }) as GameSession;
  }
}

/** Ein Zeichenkasten des Spiels samt eigener Uhr für Schichten, die später beginnen */
export class Watch {
  time = 0; private ghosts = new Ghosts(); private raw: Raw; private queue: { t: number; fn(): void }[] = []; private live: { until: number; n: number }[] = []; private restore: (() => void)[] = []; /** spielt einen Klang; ohne Ton bleibt er aus */ sound: (s: Sound) => void = () => {};
  constructor(readonly kit: FxKit) {
    const k = kit as unknown as Raw & Record<string, unknown>, ctx = kit.ctx as unknown as Record<string, (...a: never[]) => void> & { lights: { flash(...a: unknown[]): void } }; this.raw = { emit: k.emit, debris: k.debris, rise: k.rise, decal: k.decal, pillar: k.pillar, beam: k.beam, lance: k.lance, slash: k.slash };
    const swap = (o: Record<string, unknown>, key: string, fn: unknown) => { const was = o[key], own = Object.hasOwn(o, key); o[key] = fn; this.restore.push(() => { if (o[key] === fn) { if (own) o[key] = was; else delete o[key]; } }); };
    const pass = (call: Call) => { const r = now; if (!r) return true; r.tape?.(call, this.time - r.born); if (r.mute) return false; if (isNormal(r.all)) return true; this.draw(turned(call, r.all, r.at)); return false; }, { raw } = this;
    swap(k, 'emit', (b: Parameters<Raw['emit']>[0]) => { if (pass({ kind: 'burst', c: b })) raw.emit(b); }); swap(k, 'debris', (b: Parameters<Raw['debris']>[0]) => { if (pass({ kind: 'debris', c: b })) raw.debris(b); }); swap(k, 'rise', (b: Parameters<Raw['rise']>[0]) => { if (pass({ kind: 'rise', c: b })) raw.rise(b); }); swap(k, 'decal', (d: Parameters<Raw['decal']>[0]) => { if (pass({ kind: 'decal', c: d })) raw.decal(d); });
    swap(k, 'pillar', ((x, z, h, r, color, life, hdr) => { if (pass({ kind: 'pillar', c: { x, z, h, r, color, life, hdr } })) raw.pillar(x, z, h, r, color, life, hdr); }) as Raw['pillar']); swap(k, 'beam', ((x1, y1, z1, x2, y2, z2, color, width, life, jag) => { if (pass({ kind: 'beam', c: { x1, y1, z1, x2, y2, z2, color, width, life, jag } })) raw.beam(x1, y1, z1, x2, y2, z2, color, width, life, jag); }) as Raw['beam']);
    swap(k, 'lance', ((x, y, z, dir, len, width, color, life, hdr) => { if (pass({ kind: 'lance', c: { x, y, z, dir, len, width, color, life, hdr } })) raw.lance(x, y, z, dir, len, width, color, life, hdr); }) as Raw['lance']); swap(k, 'slash', ((x, y, z, dir, r, arc, color, life, o) => { if (pass({ kind: 'slash', c: { x, y, z, dir, r, arc, color, life, ...o } })) raw.slash(x, y, z, dir, r, arc, color, life, o); }) as Raw['slash']);
    const { forms } = kit, add = forms.add.bind(forms), solid = forms.solid.bind(forms); this.form = add; this.solid = solid; swap(forms as unknown as Record<string, unknown>, 'add', (f: Parameters<typeof add>[0]) => { if (pass({ kind: 'form', c: f })) add(f); }); swap(forms as unknown as Record<string, unknown>, 'solid', (f: Parameters<typeof solid>[0]) => { if (pass({ kind: 'solid', c: f })) solid(f); });
    swap(k, 'seen', (s: GameSession) => this.ghosts.view(s, this.time));
    // Licht, Beben und Bildeffekte: Das Licht teilt sich das Effektsystem mit der Umgebung, deshalb bekommt es hier nur eine eigene Hülle
    const c = kit.ctx, lights = c.lights, shine = lights.flash.bind(lights), shake = c.shake, kick = c.kick, flash = c.flash, shock = c.shock; this.scene = { shine, shake, kick, flash, shock };
    swap(ctx as unknown as Record<string, unknown>, 'lights', Object.create(lights, { flash: { value: (x: number, y: number, z: number, color: string | T.Color, power: number, range = 9, life = 0.3) => { if (typeof color !== 'string' || pass({ kind: 'light', c: { x, y, z, color, power, range, life } })) shine(x, y, z, color, power, range, life); } } }));
    swap(ctx as unknown as Record<string, unknown>, 'shake', (x: number, z: number, power: number) => { if (pass({ kind: 'shake', c: { x, z, power } })) shake(x, z, power); }); swap(ctx as unknown as Record<string, unknown>, 'kick', (dir: number, amount: number) => { if (pass({ kind: 'kick', c: { dir, amount } })) kick(dir, amount); });
    swap(ctx as unknown as Record<string, unknown>, 'flash', (color: string, power: number, life: number) => { if (pass({ kind: 'flash', c: { color, power, life } })) flash(color, power, life); }); swap(ctx as unknown as Record<string, unknown>, 'shock', (x: number, z: number, power: number) => { if (pass({ kind: 'shock', c: { x, z, power } })) shock(x, z, power); });
  }
  private form: FxKit['forms']['add']; private solid: FxKit['forms']['solid']; private scene: { shine: FxKit['ctx']['lights']['flash']; shake: FxKit['ctx']['shake']; kick: FxKit['ctx']['kick']; flash: FxKit['ctx']['flash']; shock: FxKit['ctx']['shock'] };
  /** Zeichnet einen Aufruf, ohne ihn noch einmal zu prüfen. */
  draw({ kind, c }: Call): void {
    const { raw, scene } = this;
    switch (kind) {
      case 'burst': return raw.emit(c); case 'debris': return raw.debris(c); case 'rise': return raw.rise(c); case 'decal': return raw.decal(c); case 'pillar': return raw.pillar(c.x, c.z, c.h, c.r, c.color, c.life, c.hdr); case 'beam': return raw.beam(c.x1, c.y1, c.z1, c.x2, c.y2, c.z2, c.color, c.width, c.life, c.jag);
      case 'lance': return raw.lance(c.x, c.y, c.z, c.dir, c.len, c.width, c.color, c.life, c.hdr); case 'slash': return raw.slash(c.x, c.y, c.z, c.dir, c.r, c.arc, c.color, c.life, c); case 'form': if (c.kind in FORM) this.form(c); return; case 'solid': if (c.kind in ZONE_SOLID) this.solid(c); return;
      case 'light': scene.shine(c.x, c.y, c.z, c.color, c.power, c.range, c.life); return; case 'shake': return scene.shake(c.x, c.z, c.power); case 'kick': return scene.kick(c.dir, c.amount); case 'flash': return scene.flash(c.color, c.power, c.life); case 'shock': return scene.shock(c.x, c.z, c.power); case 'sound': if (c.name) this.sound(c); return; case 'zone': return this.ghosts.ground(c, this.time); case 'shot': return this.ghosts.shot(c, this.time);
    }
  }
  /** Teilchen eigener Effekte, die gerade leben */ get alive(): number { return this.live.reduce((s, l) => s + (l.until > this.time ? l.n : 0), 0); }
  /** Spielt Schichten an einer Stelle. Höchstens so viele Teilchen, wie der Vorrat des Spiels neben den Kämpfen verträgt; darüber wird die Menge kleiner. */
  play(e: { layers: readonly Layer[]; all?: Whole; r?: number; reach?: number }, at: At): void {
    const own = e.all ?? NORMAL, most = Math.min(LIMITS.total, Math.max(0, 1100 * Math.min(1, this.kit.ctx.q.particles + 0.15) - this.alive)), wish = countOf(e.layers) * own.amount; if (wish > 0 && most < 12) return; const all = wish > most ? { ...own, amount: own.amount * (most / wish) } : own, fit = fitOf(e, at);
    for (const l of e.layers) if (!l.off) for (let i = 0; i < (l.times ?? 1); i++) this.later((l.t + i * (l.gap ?? 0)) * own.life, () => { const c = toCall(l, at, all, fit); if (c.kind === 'burst') this.live.push({ until: this.time + most2(c.c.life) + most2(c.c.delay), n: c.c.n }); this.draw(c); });
  }
  private later(t: number, fn: () => void) { if (t <= 0.004) fn(); else if (this.queue.length < 400) this.queue.push({ t: this.time + t, fn }); }
  update(dt: number) { this.time += dt; const { queue: q } = this; for (let i = 0; i < q.length; ) { const e = q[i]!; if (e.t > this.time) { i++; continue; } q[i] = q[q.length - 1]!; q.pop(); e.fn(); } if (this.live.length > 40) this.live = this.live.filter((l) => l.until > this.time); }
  stop() { this.ghosts.clear(); this.queue.length = 0; this.live.length = 0; }
  free() { this.stop(); for (const f of this.restore.reverse()) f(); this.restore.length = 0; }
}
const most2 = (r: number | [number, number] | undefined) => (r === undefined ? 0 : typeof r === 'number' ? r : Math.max(r[0], r[1]));

/** Der Zeichenkasten einer Szene; da, sobald sie nach dem Anmelden ein Bild gezeichnet hat */
export const watchOf = (scene: unknown): Watch | null => watches.get(scene as object) ?? null;
/** Eigener Zeichenkasten für eine Szene ohne Effektsystem (Filme) */
export function adopt(kit: FxKit): Watch { const w = new Watch(kit); watches.set(kit.ctx.scene, w); return w; }
export function drop(scene: object) { watches.get(scene)?.free(); watches.delete(scene); }

/** Meldet den Eingriff an; die Rückgabe meldet ihn wieder ab. Ohne Benutzer arbeitet das Spiel mit seinem eigenen Code. */
export function engage(): () => void {
  if (users++ === 0) {
    const p = Stage.prototype, { update, later, at, beats } = p;
    /** Folgeaufrufe laufen im Namen der Auslösung, die sie bestellt hat; das Tempo des Effekts gilt auch für ihren Verzug */
    const bind = <A extends unknown[]>(fn: (...a: A) => void) => { const r = now; return r ? (...a: A) => within(r, () => fn(...a)) : fn; };
    p.update = function (dt) { const { scene } = this.k.ctx; let w = watches.get(scene); if (!w || w.kit !== this.k) { w?.free(); w = new Watch(this.k); watches.set(scene, w); } w.update(dt); update.call(this, dt); };
    p.later = function (d, fn) { later.call(this, d * (now?.all.life ?? 1), bind(fn)); }; p.at = function (g, t, fn) { at.call(this, g, t, bind(fn)); }; p.beats = function (g, from, end, gap, fn) { beats.call(this, g, from, end, gap, bind(fn)); };
    undo = () => { Object.assign(p, { update, later, at, beats }); for (const w of watches.values()) w.free(); watches.clear(); };
  }
  let on = true; return () => { if (!on) return; on = false; if (--users === 0) { undo?.(); undo = null; } };
}

// ---------------------------------------------------------------- Ereignisse
const actor = (s: GameSession, id: number) => s.state.actors.find((a) => a.id === id);
/** Kennung des Effekts, den ein Ereignis auslöst; null = kein sichtbarer */
export function keyOf(e: SimEvent): string | null {
  switch (e.type) {
    case 'fx': return e.fx; case 'hit': return e.dot ? `tick.${e.element}` : `${e.crit ? 'crit' : 'hit'}.${e.element}`; case 'heal': case 'miss': case 'parry': case 'dodge': case 'stagger': case 'downed': case 'revived': case 'reward': case 'boon': case 'ping': return e.type;
    case 'cast': return `cast.${e.ability}.${e.phase}`; case 'status': return e.on ? `status.${e.status}` : null; case 'death': return e.boss ? 'death.boss' : 'death'; case 'spawn': return e.look === 'none' ? null : `spawn.${e.look}`; case 'synergy': return `syn.${e.id}`; case 'bossIntro': case 'bossPhase': case 'bossDown': return e.type;
    case 'midboss': return `midboss.${e.what}`; case 'pickup': return `pickup.${e.kind}`; case 'interact': return `interact.${e.kind}`; case 'gate': return e.closed ? 'gate.close' : 'gate.open'; case 'room': return e.what === 'cleared' ? 'room.cleared' : null; default: return null;
  }
}
/** Ort und Richtung eines Ereignisses */
export function placeOf(e: SimEvent, s: GameSession): At | null {
  if (e.type === 'fx') return { x: e.x, z: e.z, r: e.r, dir: e.dir, x2: e.x2, z2: e.z2 }; if (e.type === 'hit') return { x: e.x, z: e.z, dir: e.dir }; if (e.type === 'gate') { const g = s.state.gates.find((q) => q.id === e.gateId); return g ? { x: g.x, z: g.z, dir: g.rot } : null; }
  if (e.type === 'interact') { const i = s.state.interactables.find((q) => q.id === e.interactableId); if (i) return { x: i.x, z: i.z }; } if ('x' in e && 'z' in e && typeof e.x === 'number' && typeof e.z === 'number') return { x: e.x, z: e.z };
  const id = 'dstId' in e ? e.dstId : 'actorId' in e ? e.actorId : 'playerId' in e ? e.playerId : s.state.run?.bossId ?? s.localId, a = actor(s, id ?? s.localId) ?? actor(s, s.localId); return a ? { x: a.x, z: a.z, dir: a.facing } : null;
}
export { distance };
