/** Übersetzt zwischen den Aufrufen der Zeichenwerkzeuge (render/fx) und den Schichten eines Effekts. Reine Rechnung, ohne Bild. */
import type { Burst, Debris, Decal, Range, Rise, SolidShape } from '../../../render/fx/types';
import type { Form, FormKind, Rise as Solid, SolidKind } from '../../../render/fx/forms';
import type { Pal } from '../../../render/fx/zonesGl';
import { type Layer, type LayerKind, type Param, type Value, type Whole, KINDS, hi, recolor, shaped } from '../../shape/effects';

const DEG = 180 / Math.PI;
/** Stelle und Richtung einer Auslösung. `r`: verlangte Größe, `x2`/`z2`: Ziel */
export interface At { x: number; y?: number; z: number; dir?: number; r?: number; x2?: number; z2?: number; /** Faktor statt `r` */ size?: number }
export interface Beam { x1: number; y1: number; z1: number; x2: number; y2: number; z2: number; color: string; width: number; life: number; jag?: number }
export interface Lance { x: number; y: number; z: number; dir: number; len: number; width: number; color: string; life: number; hdr?: number }
export interface Slash { x: number; y: number; z: number; dir: number; r: number; arc: number; color: string; life: number; side?: number; tilt?: number; width?: number; hdr?: number; linger?: number }
export interface Pillar { x: number; z: number; h: number; r: number; color: string; life: number; hdr?: number }
export interface Light { x: number; y: number; z: number; color: string; power: number; range: number; life: number }
export interface Sound { name: string; db: number; rate: number; x: number; z: number }
/** Fläche und Geschoss wie aus der Simulation, aber nur fürs Bild */
export interface Ground { look: string; form: string; x: number; z: number; dir: number; r: number; hole: number; arc: number; w: number; life: number }
export interface Shot { look: string; x: number; y: number; z: number; dir: number; len: number; speed: number; r: number; lift: number }
/** Ein Aufruf je Art, mit benannten Angaben */
export interface Calls { burst: Burst; debris: Debris; rise: Rise; decal: Decal; pillar: Pillar; beam: Beam; lance: Lance; slash: Slash; form: Form; solid: Solid; light: Light; shake: { x: number; z: number; power: number }; kick: { dir: number; amount: number }; flash: { color: string; power: number; life: number }; shock: { x: number; z: number; power: number }; sound: Sound; zone: Ground; shot: Shot }
export type Call = { [K in LayerKind]: { kind: K; c: Calls[K] } }[LayerKind];

/** Weltrichtung als Winkel im Bild, wie `onScreen` in recipes/util.ts */
export const onScreen = (dir: number) => { const x = Math.sin(dir), z = Math.cos(dir); return Math.atan2(-(x + z) * 0.58, (x - z) * 0.707); };
const wrap = (d: number) => { const x = ((d + 180) % 360 + 360) % 360 - 180; return Math.round(x * 10) / 10; }, r3 = (v: number) => Math.round(v * 1000) / 1000;
const pair = (r: Range | undefined, d: number): [number, number] => (r === undefined ? [d, d] : typeof r === 'number' ? [r3(r), r3(r)] : [r3(r[0]), r3(r[1])]);
/** Verzug eines Aufrufs → Beginn und Zeitraum */ const spell = (r: Range | undefined): [from: number, over: number] => { const [a, b] = pair(r, 0); return [Math.min(a, b), Math.abs(b - a)]; };

/** Richtung einer Auslösung: ausdrücklich, sonst zum Ziel */
export const facing = (a: At): number => (a.x2 !== undefined && a.z2 !== undefined && Math.hypot(a.x2 - a.x, a.z2 - a.z) > 0.05 ? Math.atan2(a.x2 - a.x, a.z2 - a.z) : a.dir ?? 0);
export const distance = (a: At): number | undefined => (a.x2 === undefined || a.z2 === undefined ? undefined : Math.hypot(a.x2 - a.x, a.z2 - a.z));

/** Bringt eine Zahl in den Bereich des Reglers; Mitgeschnittenes liegt fast immer darin */
function tame(kind: LayerKind, p: Record<string, Value | undefined>): Record<string, Value> {
  const lim = (q: Param, v: number) => ('min' in q ? Math.min(q.max, Math.max(q.min, v)) : v);
  return Object.fromEntries(KINDS[kind].params.map((q) => { const v = p[q.key]; return [q.key, v === undefined ? (Array.isArray(q.of) ? [...q.of] as [number, number] : q.of) : Array.isArray(v) ? [lim(q, v[0]), lim(q, v[1])] as [number, number] : typeof v === 'number' && q.type === 'num' ? r3(lim(q, v)) : v]; }));
}
/** Mitgeschnittener Aufruf → Schicht. `t` = Zeit seit der Auslösung */
export function toLayer({ kind, c }: Call, t: number, at: At): Layer {
  const th = facing(at), sin = Math.sin(th), cos = Math.cos(th), local = (x: number, y: number, z: number): Layer['at'] => { const dx = x - at.x, dz = z - at.z; return [r3(dx * cos - dz * sin), r3(y - (at.y ?? 0)), r3(dx * sin + dz * cos)]; }, turn = (dir: number) => wrap((dir - th) * DEG);
  const make = (p: Record<string, Value | undefined>, pos: Layer['at'] = [0, 0, 0], later = 0): Layer => ({ id: '', kind, t: r3(t + later), at: pos, p: tame(kind, p) });
  const heading = (b: { dir?: number; spread?: number }) => (b.dir === undefined ? { aim: 'around' } : { aim: 'ahead', turn: turn(b.dir), spread: r3((b.spread ?? 0) * DEG) });
  switch (kind) {
    case 'burst': { const [from, over] = spell(c.delay), fixed = c.rot !== undefined && Math.abs(Math.sin((c.rot - onScreen(th)) / 2)) < 0.02 ? 'hit' : c.rot !== undefined ? 'fix' : c.spin === 0 ? 'up' : 'free'; return make({ img: c.sprite, n: c.n, size: pair(c.size, 0.3), grow: c.grow ?? 1, life: pair(c.life, 0.4), over, c1: c.color, c2: c.color2 ?? c.color, hdr: c.hdr ?? 1, alpha: c.alpha ?? 1, add: c.add ?? 0, ...heading(c), speed: pair(c.speed, 0), up: pair(c.up, 0), gravity: c.gravity ?? 0, drag: c.drag ?? 0, r: c.r ?? 0, rim: !!c.rim, stretch: c.stretch ?? 0, pose: fixed, rot: fixed === 'fix' ? wrap(c.rot! * DEG) : 0, spin: c.spin ?? 0, keep: !!c.keep }, local(c.x, c.y, c.z), from); }
    case 'debris': { const [from, over] = spell(c.delay); return make({ shape: c.shape, n: c.n, size: pair(c.size, 0.2), life: pair(c.life, 0.8), over, c1: c.color, c2: c.lo, hdr: c.hdr ?? 1, ...heading(c), speed: pair(c.speed, 2), up: pair(c.up, 4), gravity: c.gravity ?? 14, r: c.r ?? 0, rim: !!c.rim }, local(c.x, c.y, c.z), from); }
    case 'rise': { const [from, over] = spell(c.delay), lean = pair(c.lean, 0.25); return make({ shape: c.shape, n: c.n, size: pair(c.size, 0.8), width: c.width ?? 0.2, life: pair(c.life, 0.8), time: c.time ?? 0.09, over, c1: c.color, c2: c.lo, hdr: c.hdr ?? 1, lean: [r3(lean[0] * DEG), r3(lean[1] * DEG)], travel: c.travel ?? 0, even: !!c.even, r: c.r ?? 0, rim: !!c.rim }, local(c.x, at.y ?? 0, c.z), from); }
    case 'decal': return make({ img: c.sprite, r: c.r, from: c.from ?? (c.sprite === 4 ? 0.12 : 0.85), life: c.life, c1: c.color, hdr: c.hdr ?? 1, alpha: c.alpha ?? 1, turn: c.rot === undefined ? 0 : turn(-c.rot), form: c.form ?? 0.3 }, local(c.x, at.y ?? 0, c.z));
    case 'pillar': return make({ h: c.h, r: c.r, life: c.life, c1: c.color, hdr: c.hdr ?? 1.6 }, local(c.x, at.y ?? 0, c.z));
    case 'beam': { const from = local(c.x1, c.y1, c.z1), to = local(c.x2, c.y2, c.z2); return make({ tx: to[0], ty: to[1], tz: to[2], w: c.width, jag: c.jag ?? 0, life: c.life, c1: c.color }, from); }
    case 'lance': return make({ len: c.len, w: c.width, turn: turn(c.dir), life: c.life, c1: c.color, hdr: c.hdr ?? 2 }, local(c.x, c.y, c.z));
    case 'slash': return make({ r: c.r, arc: c.arc * DEG, turn: turn(c.dir), tilt: (c.tilt ?? 0) * DEG, side: (c.side ?? 1) < 0 ? 'left' : 'right', w: c.width ?? 1, life: c.life, linger: c.linger ?? 0.6, c1: c.color, hdr: c.hdr ?? 1.8 }, local(c.x, c.y, c.z));
    case 'form': { const vx = c.vx ?? 0, vz = c.vz ?? 0; return make({ form: c.kind, pal: c.pal, w: c.w, h: c.h, turn: turn(c.yaw ?? 0), life: c.life, rise: c.rise ?? 0.12, grow: c.grow ?? 1, vx: r3(vx * cos - vz * sin), vz: r3(vx * sin + vz * cos), hdr: c.hdr ?? 1, alpha: c.alpha ?? 1, drop: c.drop ?? 0 }, local(c.x, (at.y ?? 0) + (c.y ?? 0), c.z), c.delay ?? 0); }
    case 'solid': return make({ form: c.kind, s: c.s, sy: c.sy ?? c.s, turn: turn(c.yaw ?? 0), tilt: (c.tilt ?? 0) * DEG, from: (c.from ?? c.tilt ?? 0) * DEG, life: c.life, rise: c.rise ?? 0.14 }, local(c.x, (at.y ?? 0) + (c.y ?? 0), c.z), c.delay ?? 0);
    case 'light': return make({ c1: c.color, power: c.power, range: c.range, life: c.life }, local(c.x, c.y, c.z));
    case 'shake': case 'shock': return make({ power: c.power }, kind === 'shock' ? local(c.x, at.y ?? 0, c.z) : undefined);
    case 'kick': return make({ amount: c.amount, turn: turn(c.dir) });
    case 'flash': return make({ c1: c.color, power: c.power, life: c.life });
    case 'zone': return make({ look: c.look, form: c.form, r: c.r, hole: c.hole, arc: c.arc * DEG, w: c.w, turn: turn(c.dir), life: c.life }, local(c.x, at.y ?? 0, c.z));
    case 'shot': return make({ look: c.look, len: c.len, speed: c.speed, turn: turn(c.dir), size: c.r, lift: c.lift }, local(c.x, c.y, c.z));
    case 'sound': return make({ name: c.name, db: c.db, rate: c.rate });
  }
}
/** Größe, in der ein Effekt verlangt wird, gegenüber der, für die er gebaut ist */
export interface Fit { /** Größe */ k: number; /** Länge nach vorn */ far: number }
export function fitOf(e: { r?: number; reach?: number }, at: At): Fit { const lim = (v: number) => Math.min(5, Math.max(0.2, v)), k = at.size ? lim(at.size) : at.r && e.r ? lim(at.r / e.r) : 1, L = distance(at); return { k, far: L !== undefined && e.reach ? lim(L / e.reach) : k }; }

/** Schicht → Aufruf an einer Stelle der Welt */
export function toCall(l: Layer, at: At, all: Whole, fit: Fit = { k: 1, far: 1 }): Call {
  const th = facing(at), sin = Math.sin(th), cos = Math.cos(th), { k, far } = fit, p = shaped(l.kind, l.p, all), big = all.size, oy = at.y ?? 0;
  const place = (v: Layer['at']) => { const x = v[0] * k * big, y = v[1] * (k > 1 ? Math.sqrt(k) : k) * big, z = v[2] * far * big; return { x: at.x + x * cos + z * sin, y: oy + y, z: at.z - x * sin + z * cos }; }, pos = place(l.at);
  const n = (key: string) => hi(p[key]), s = (key: string) => String(p[key]), b = (key: string) => p[key] === true, two = (key: string, by = 1): [number, number] => { const v = p[key]; return Array.isArray(v) ? [v[0] * by, v[1] * by] : [hi(v) * by, hi(v) * by]; }, rad = (key: string) => hi(p[key]) / DEG;
  /** Große Auslösungen bekommen größere Teilchen, aber nicht im gleichen Maß */ const grain = Math.sqrt(k), ahead = p.aim === 'ahead', way = ahead ? { dir: th + rad('turn'), spread: rad('spread') } : {}, fast = ahead ? far : k, over: [number, number] = [0, n('over')];
  switch (l.kind) {
    case 'burst': return { kind: 'burst', c: { sprite: n('img'), n: n('n'), ...pos, r: n('r') * k, rim: b('rim'), ...way, speed: two('speed', fast), up: two('up', grain), gravity: n('gravity') * grain, drag: n('drag'), life: two('life'), delay: over, size: two('size', grain), grow: n('grow'), color: s('c1'), color2: s('c2'), alpha: n('alpha'), add: n('add'), hdr: n('hdr'), stretch: n('stretch'), ...(p.pose === 'fix' ? { rot: rad('rot') } : p.pose === 'hit' ? { rot: onScreen(th) } : p.pose === 'up' ? { spin: 0 } : n('spin') > 0 ? { spin: n('spin') } : {}), ...(b('keep') ? { keep: true } : {}) } };
    case 'debris': return { kind: 'debris', c: { shape: s('shape') as SolidShape, n: n('n'), ...pos, r: n('r') * k, rim: b('rim'), ...way, speed: two('speed', fast), up: two('up', grain), gravity: n('gravity') * grain, life: two('life'), delay: over, size: two('size', grain), color: s('c1'), lo: s('c2'), hdr: n('hdr') } };
    case 'rise': return { kind: 'rise', c: { shape: s('shape') as SolidShape, n: n('n'), x: pos.x, z: pos.z, r: n('r') * k, rim: b('rim'), even: b('even'), lean: two('lean', 1 / DEG), time: n('time'), travel: n('travel'), delay: over, life: two('life'), size: two('size', grain), width: n('width'), color: s('c1'), lo: s('c2'), hdr: n('hdr') } };
    case 'decal': return { kind: 'decal', c: { sprite: n('img'), x: pos.x, z: pos.z, r: n('r') * k, rot: -(th + rad('turn')), color: s('c1'), life: n('life'), from: n('from'), alpha: n('alpha'), hdr: n('hdr'), ...(n('img') >= 16 && n('img') <= 18 ? { form: n('form') } : {}) } };
    case 'pillar': return { kind: 'pillar', c: { x: pos.x, z: pos.z, h: n('h') * grain, r: n('r') * k, color: s('c1'), life: n('life'), hdr: n('hdr') } };
    case 'beam': { const to = place([n('tx'), n('ty'), n('tz')]); return { kind: 'beam', c: { x1: pos.x, y1: pos.y, z1: pos.z, x2: to.x, y2: to.y, z2: to.z, color: s('c1'), width: n('w'), life: n('life'), jag: n('jag') } }; }
    case 'lance': return { kind: 'lance', c: { ...pos, dir: th + rad('turn'), len: n('len') * far, width: n('w') * grain, color: s('c1'), life: n('life'), hdr: n('hdr') } };
    case 'slash': return { kind: 'slash', c: { ...pos, dir: th + rad('turn'), r: n('r') * k, arc: rad('arc'), color: s('c1'), life: n('life'), side: p.side === 'left' ? -1 : 1, tilt: rad('tilt'), width: n('w'), hdr: n('hdr'), linger: n('linger') } };
    case 'form': { const vx = n('vx') * k, vz = n('vz') * far; return { kind: 'form', c: { kind: s('form') as FormKind, x: pos.x, y: pos.y, z: pos.z, w: n('w') * k, h: n('h') * grain, yaw: th + rad('turn'), pal: s('pal') as Pal, life: n('life'), rise: n('rise'), vx: vx * cos + vz * sin, vz: -vx * sin + vz * cos, grow: n('grow'), hdr: n('hdr'), alpha: n('alpha'), drop: n('drop') } }; }
    case 'solid': return { kind: 'solid', c: { kind: s('form') as SolidKind, x: pos.x, y: pos.y, z: pos.z, yaw: th + rad('turn'), tilt: rad('tilt'), from: rad('from'), s: n('s') * grain, sy: n('sy') * grain, life: n('life'), rise: n('rise') } };
    case 'light': return { kind: 'light', c: { ...pos, color: s('c1'), power: n('power'), range: n('range') * grain, life: n('life') } };
    case 'shake': return { kind: 'shake', c: { x: at.x, z: at.z, power: Math.min(1, n('power')) } };
    case 'shock': return { kind: 'shock', c: { x: pos.x, z: pos.z, power: n('power') } };
    case 'kick': return { kind: 'kick', c: { dir: th + rad('turn'), amount: n('amount') } };
    case 'flash': return { kind: 'flash', c: { color: s('c1'), power: Math.min(0.3, n('power')), life: n('life') } };
    case 'zone': return { kind: 'zone', c: { look: s('look'), form: s('form'), x: pos.x, z: pos.z, dir: th + rad('turn'), r: n('r') * (p.form === 'rect' ? far : k), hole: n('hole'), arc: rad('arc'), w: n('w') * k, life: n('life') } };
    case 'shot': return { kind: 'shot', c: { look: s('look'), ...pos, dir: th + rad('turn'), len: n('len') * far, speed: n('speed') * far * big, r: n('size') * grain, lift: n('lift') * grain } };
    case 'sound': return { kind: 'sound', c: { name: s('name'), db: n('db'), rate: n('rate'), x: at.x, z: at.z } };
  }
}

/** Dreht die Regler des ganzen Effekts an einem Aufruf des Spiels, ohne ihn umzuwandeln. Orte wandern dabei vom Ursprung weg oder zu ihm hin. */
export function turned<C extends Call>({ kind, c }: C, w: Whole, o: At): C {
  const out = { ...c } as Record<string, unknown>, many = (key: string, k: number) => { const v = out[key]; if (k === 1 || v === undefined) return; out[key] = Array.isArray(v) ? v.map((x: number) => x * k) : typeof v === 'number' ? v * k : v; }, tint = (key: string) => { if (typeof out[key] === 'string') out[key] = recolor(out[key] as string, w); };
  if (kind === 'shake' || kind === 'shock' || kind === 'kick') { many(kind === 'kick' ? 'amount' : 'power', w.shake); return { kind, c: out } as unknown as C; }
  if (kind !== 'sound') { for (const q of ['color', 'color2', 'lo']) tint(q); for (const q of ['life', 'delay', 'time']) many(q, w.life); many(kind === 'light' || kind === 'flash' ? 'power' : 'hdr', w.glow); if (kind === 'form' || kind === 'solid') many('rise', w.life); }
  if (kind === 'burst' || kind === 'debris' || kind === 'rise') { many('n', w.amount); many('speed', w.speed); many('up', w.speed); } if (kind === 'form') { many('vx', w.speed); many('vz', w.speed); }
  if (w.size !== 1) { for (const q of ['size', 'r', 'w', 'h', 's', 'sy', 'len', 'width', 'range']) if (!(q === 'width' && kind === 'rise')) many(q, w.size); for (const [x, z] of [['x', 'z'], ['x1', 'z1'], ['x2', 'z2']] as const) if (typeof out[x] === 'number') { out[x] = o.x + ((out[x] as number) - o.x) * w.size; out[z] = o.z + ((out[z] as number) - o.z) * w.size; } for (const y of ['y', 'y1', 'y2']) many(y, w.size); }
  return { kind, c: out } as unknown as C;
}
