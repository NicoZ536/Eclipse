/** Messstand für Griff und Haltung am echten Modell: Steckt die Waffe im eigenen Körper? Bleiben die Hände am Griff? Springt oder überdehnt sich ein Glied? Rutschen Füße? */
import * as THREE from 'three';
import type { Actor, FigureLook } from '../src/contracts/sim';
import type { ClassId } from '../src/contracts/ids';
import { Abilities, Classes } from '../src/sim/registry';
import { createFigure, figureModel } from '../src/render/figures';
import { bakeMove } from '../src/render/figures/anim/clips';
import { C } from '../src/render/figures/anim/pose';
import { B } from '../src/render/figures/core/rig';
import { FOLK_ACTS, MANNERS, laden, type FolkAct, type Held } from '../src/render/figures/anim/folk';
import { nameOf } from '../src/render/figures/anim/gaits';
import { actsOf, stirsFor } from '../src/render/figures/anim/stir';
import { TRADES } from '../src/render/figures/anim/trades';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import type { FigureModel } from '../src/render/figures/model';
import type { Move } from '../src/render/figures/anim/strikes';
import { madeOrder } from '../src/render/figures/core/order';
import { filesOfFigure } from '../src/render/figures/imported';
import { importedFile } from '../src/render/imported';
import { qualityFor } from '../src/render/quality';
import { Solid } from '../tools/modelle/gewichte';

const CELL = 0.018, FPS = 60, HOLD = 6, /** Halbmesser (m) des dicksten Ärmels */ ARM = 0.13;
/** Knochen, in denen nichts stecken darf; die Hände und der Unterarm der Waffenhand umschließen den Griff */
const TRUNK = [B.hips, B.spine, B.chest, B.neck, B.head, B.armL, B.foreL, B.armR, B.foreR, B.legL, B.shinL, B.legR, B.shinR];

/** Körper als Würfel: je Würfel der Knochen der nächsten Haut und die Tiefe unter ihr (m) */
interface Flesh { solid: Solid; bone: Uint8Array; deep: Float32Array }
const fleshes = new Map<string, Flesh>();
function fleshOf(name: string, m: FigureModel): Flesh {
  const old = fleshes.get(name); if (old) return old;
  const d = importedFile(name)!.data, T = d.lists[0], names = d.bones!, id = names.map((n) => m.rig.id(n)), solid = new Solid({ P: Float64Array.from(d.position), T } as never, CELL), n = solid.full.length, bone = new Uint8Array(n).fill(255), deep = new Float32Array(n), queue: number[] = [];
  const main = (v: number) => { let b = 0, w = -1; for (let k = 0; k < 4; k++) if (d.skinWeight[v * 4 + k]! > w) { w = d.skinWeight[v * 4 + k]!; b = id[d.skinIndex[v * 4 + k]!]!; } return b; };
  const P = d.position, mark = (q: number, b: number) => { if (bone[q] === 255) { bone[q] = b; queue.push(q); } };
  for (let t = 0; t < T.length; t += 3) { // Haut: Farbe der nächsten Ecke
    const v = [T[t]!, T[t + 1]!, T[t + 2]!], b = v.map(main), k = 8;
    for (let i = 0; i <= k; i++) for (let j = 0; j <= k - i; j++) { const u = i / k, w = j / k, r = 1 - u - w, c = r >= u && r >= w ? 0 : u >= w ? 1 : 2, at = [0, 1, 2].map((e) => P[v[0]! * 3 + e]! * r + P[v[1]! * 3 + e]! * u + P[v[2]! * 3 + e]! * w); mark(solid.at(at[0]!, at[1]!, at[2]!), b[c]!); }
  }
  for (let h = 0; h < queue.length; h++) { const q = queue[h]!; for (const { by, length } of solid.around) { const to = q + by; if (solid.full[to] !== 2) continue; if (bone[to] === 255) { bone[to] = bone[q]!; deep[to] = deep[q]! + length; queue.push(to); } } }
  // Wo ein Ärmel mit dem Rock verschmolzen ist, läuft die Farbe des Arms bis in die Hüfte. Was innen weiter als `ARM` von der Achse des Arms liegt, gehört zum Rumpf und dreht sich nicht mit dem Arm
  const joint = (b: number) => new THREE.Vector3().fromArray(m.rig.pos, b * 3), core = [B.hips, B.spine, B.chest].map((b) => ({ b, at: joint(b) })), limb = new Map([[B.armL, B.foreL], [B.foreL, B.handL], [B.armR, B.foreR], [B.foreR, B.handR]].map(([b, to]) => [b!, new THREE.Line3(joint(b!), joint(to!))] as const)), p = new THREE.Vector3(), near = new THREE.Vector3();
  for (const q of queue) {
    const line = limb.get(bone[q]! as never); if (!line || solid.full[q] !== 2) continue;
    p.fromArray(solid.center(q));
    if (line.closestPointToPoint(p, true, near).distanceTo(p) > ARM) bone[q] = core.reduce((x, y) => (y.at.distanceToSquared(p) < x.at.distanceToSquared(p) ? y : x)).b;
  }
  const f = { solid, bone, deep }; fleshes.set(name, f); return f;
}
/** Punkte auf den Flächen, die an einer Hand hängen, in der Lage ihres Knochens */
interface Load { bone: number; x: number; y: number; z: number }
const loads = new WeakMap<object, Map<number, Load[]>>();
export function loadOf(m: FigureModel, root: number): Load[] {
  const g = m.geometry; let by = loads.get(g); if (!by) loads.set(g, (by = new Map())); const old = by.get(root); if (old) return old;
  const on = new Set([root]); m.rig.parent.forEach((p, i) => { if (on.has(p) && !m.rig.chains.some((c) => i >= c.first && i < c.first + c.count)) on.add(i); });
  const p = g.getAttribute('position'), s = g.getAttribute('skinIndex'), x = madeOrder(g), seen = new Set<string>(), out: Load[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < (g.userData.body as number); t += 3) {
    const i = [x[t]!, x[t + 1]!, x[t + 2]!] as const, k = s.getX(i[0]); if (!on.has(k)) continue; a.fromBufferAttribute(p, i[0]); b.fromBufferAttribute(p, i[1]); c.fromBufferAttribute(p, i[2]);
    const n = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / 0.03));
    for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) { const q = [0, 1, 2].map((e) => (a.getComponent(e) * (n - u - v) + b.getComponent(e) * u + c.getComponent(e) * v) / n - m.rig.pos[k * 3 + e]!) as [number, number, number], key = k + ':' + q.map((e) => Math.round(e / 0.025)).join(); if (!seen.has(key)) { seen.add(key); out.push({ bone: k, x: q[0], y: q[1], z: q[2] }); } }
  }
  by.set(root, out); return out;
}

export interface Task { name: string; /** Clip wie in der Simulation */ clip?: string; act?: string; /** Ausholen, Wirken, Erholen */ time?: [number, number, number]; /** m/s, Richtung gegen den Blick */ speed?: number; dir?: number; gesture?: Move; dead?: boolean; downed?: boolean; dur?: number; /** so lange zusehen (s), wenn die Bewegung danach liegen bleibt */ watch?: number; guard?: boolean }
export interface Finding { what: string; value: number; at: number; bone: string }
export interface Report { [what: string]: Finding }
export interface Hero { id: string; look: FigureLook | null }

export const heroActor = (h: Hero): Actor => ({ ...IDLE_ACTOR, kind: h.look ? 'player' : 'companion', team: 'heroes', defId: h.id, look: h.look, stats: { maxHp: 100 }, hp: 100, statuses: [], anim: { clip: 'idle', t: 0, dur: 0, seq: 1 } }) as unknown as Actor;

const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), qi = new THREE.Quaternion();
/** Spielt einen Ablauf und hält je Art den schlimmsten Wert fest (cm, Grad, rad/s) */
export function inspect(h: Hero, task: Task): Report {
  const a = heroActor(h) as any, f: any = createFigure(a, qualityFor('high')), m: FigureModel = f.model ?? figureModel(h.id, h.look, 1), S = f.S, R = m.rig, name = filesOfFigure(h.id, h.look ?? ({ weapon: 'none', armorTier: 1, weaponTier: 1, tint: '' } as FigureLook))[0]!, flesh = fleshOf(name, m);
  const out: Report = {}, note = (what: string, value: number, at: number, bone: number | string) => { const o = out[what]; if (!o || value > o.value) out[what] = { what, value, at, bone: typeof bone === 'number' ? R.names[bone]! : bone }; };
  /** Was im Schwung nur ein, zwei Bilder lang geschieht, sieht niemand: gezählt wird, was `HOLD` Bilder anhält, mit seinem kleinsten Wert darin */
  const lane: THREE.Vector3[] = [], lasting = new Map<string, number[]>(), last = (what: string, value: number, at: number, bone: number) => { let l = lasting.get(what); if (!l) lasting.set(what, (l = [])); l.push(value); if (l.length > HOLD) l.shift(); if (l.length === HOLD) note(what, Math.min(...l), at, bone); };
  const dt = 1 / FPS, right = loadOf(m, B.wpnR), left = loadOf(m, B.wpnL), board = left.length ? shellOf(m) : null;
  const inv = Array.from({ length: S.n }, () => new THREE.Quaternion()), palm = [S.rest[B.wpnR].distanceTo(S.rest[B.handR]), S.rest[B.wpnL].distanceTo(S.rest[B.handL])], rest = [[B.foreR, B.handR], [B.foreL, B.handL]].map(([e, k]) => (S.rest[k!] as THREE.Vector3).clone().sub(S.rest[e!]).normalize());
  /** Tiefe eines Weltpunkts im posierten Körper, in cm */
  const inside = (p: THREE.Vector3, own: readonly number[]): [number, number] => { let most = 0, where = 0; for (const b of TRUNK) { if (own.includes(b)) continue; if (p.distanceToSquared(S.p[b]) > 0.36) continue; w.copy(p).sub(S.p[b]).applyQuaternion(inv[b]!).add(S.rest[b]); const g = flesh.solid, i = g.at(w.x, w.y, w.z); if (i < 0 || i >= g.full.length || !g.full[i] || flesh.bone[i] !== b) continue; const d = flesh.deep[i]!; if (d > most) { most = d; where = b; } } return [most * 100, where]; };
  const joints = [B.hips, B.chest, B.head, B.armL, B.foreL, B.handL, B.armR, B.foreR, B.handR, B.wpnR, B.legL, B.shinL, B.legR, B.shinR], was = joints.map(() => new THREE.Quaternion()), vel = joints.map(() => new THREE.Vector3()); let n = 0, z = 0, x = 0; const toes = [B.toeR, B.toeL].map(() => ({ on: false, x: 0, z: 0, d: 0 }));
  const step = (t: number, watch: boolean, sub: number) => {
    a.anim.t += dt / sub; if (a.action) { a.action.t += dt / sub; a.action.phase = a.action.t < a.action.windup ? 'windup' : a.action.t < a.action.windup + a.action.active ? 'active' : 'recover'; } if (a.dead) a.deadT += dt / sub;
    const sp = task.speed ?? 0; x += Math.sin(task.dir ?? 0) * sp * (dt / sub); z += Math.cos(task.dir ?? 0) * sp * (dt / sub); f.root.position.set(x, 0, z); f.update(a, dt / sub, null); if (!watch) { joints.forEach((b, i) => { was[i]!.copy(S.q[b]); }); return; }
    // Rucke: Sprung der Winkelgeschwindigkeit
    joints.forEach((b, i) => { q.copy(was[i]!).invert().premultiply(S.q[b]); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const l = Math.hypot(q.x, q.y, q.z); v.set(q.x, q.y, q.z).multiplyScalar(l > 1e-9 ? ((2 * Math.atan2(l, q.w)) / l) * FPS * sub : 0); if (n > 2) note(b === B.wpnR || b === B.handR || b === B.handL ? 'ruck_hand' : 'ruck', v.distanceTo(vel[i]!), t, b); vel[i]!.copy(v); was[i]!.copy(S.q[b]); }); n++;
    toesOf(t);
    if (n % sub) return;
    for (let i = 0; i < S.n; i++) inv[i]!.copy(S.q[i]).invert();
    // Handgelenke und Ellbogen
    [[B.armR, B.foreR, B.handR, 0], [B.armL, B.foreL, B.handL, 1]].forEach(([o, e, k, s]) => { v.copy(rest[s!]!).applyQuaternion(S.q[k!]); w.copy(S.p[k!]).sub(S.p[e!]); last('handgelenk' + 'RL'[s!], (v.angleTo(w) * 180) / Math.PI, t, k!); v.copy(S.p[o!]).sub(S.p[e!]); note('ellbogen_spitz', 180 - (v.angleTo(w) * 180) / Math.PI, t, e!); });
    if (task.speed && right.length && t > 0.7) { v.set(0, 0, 1).applyQuaternion(S.q[B.wpnR]); lane.push(v.clone()); if (lane.length > 1) note('waffe_pendelt', (Math.max(...lane.map((d) => d.angleTo(v))) * 180) / Math.PI, t, B.wpnR); }
    // Griff: Waffe in der rechten Faust, zweite Hand am Schaft
    note('griff', Math.abs(S.p[B.wpnR].distanceTo(S.p[B.handR]) - palm[0]!) * 100, t, B.wpnR);
    const both = f.P[C.two] > 0.95 && !(S.loose > 0); if (!both) { last('zweite_hand', 0, t, B.wpnL); last('zweite_leer', 0, t, B.wpnL); }
    if (f.P[C.two] > 0.95 && !(S.loose > 0)) { v.copy(S.rest[B.wpnL]).sub(S.rest[B.handL]).applyQuaternion(S.q[B.handL]).add(S.p[B.handL]).sub(S.p[B.wpnR]).applyQuaternion(inv[B.wpnR]!); last('zweite_hand', Math.hypot(v.x, v.y) * 100, t, B.wpnL); if (right.length) { let near = 9; for (const o of right) near = Math.min(near, Math.hypot(o.x - v.x, o.y - v.y, o.z - v.z)); last('zweite_leer', near * 100, t, B.wpnL); } }
    // Beidhändig geführt: Die zweite Hand bleibt am Schaft, auch wenn die Waffe über den Kopf geht
    { let off = 0; if (f.P[C.two] > 0.95) { v.copy(S.rest[B.wpnL]).sub(S.rest[B.handL]).applyQuaternion(S.q[B.handL]).add(S.p[B.handL]).sub(S.p[B.wpnR]).applyQuaternion(inv[B.wpnR]!); off = Math.hypot(v.x, v.y) * 100; } last('zweite_los', off, t, B.wpnL); }
    // Waffe im Körper, Waffe in der Nebenhand
    for (const [load, own, hand] of [[right, [B.foreR], B.wpnR], [left, [B.foreL], B.wpnL]] as const) {
      let most = 0, where = 0, cross = 0, low = 0;
      for (const o of load) {
        if (S.s[o.bone] < 0.05 || (o.bone === hand && Math.hypot(o.x, o.y, o.z) < 0.13)) continue; v.set(o.x, o.y, o.z).multiplyScalar(S.s[o.bone]).applyQuaternion(S.q[o.bone]).add(S.p[o.bone]);
        const [d, b] = inside(v, own); if (d > most) { most = d; where = b; } if (hand === B.wpnR && board) { w.copy(v).sub(S.p[B.wpnL]).applyQuaternion(inv[B.wpnL]!); cross = Math.max(cross, board(w) * 100); } low = Math.max(low, -v.y * 100);
      }
      last(hand === B.wpnR ? 'waffe_im_leib' : 'nebenhand_im_leib', most, t, where); if (hand === B.wpnR) last('waffe_in_nebenhand', cross, t, B.wpnL); last('waffe_im_boden' + (hand === B.wpnR ? 'R' : 'L'), low, t, hand);
    }
  };
  const toesOf = (t: number) => [B.toeR, B.toeL].forEach((b, i) => { v.copy(S.p[b]); if (v.y < -0.005) note('fuss_im_boden', -v.y * 100, t, b); const s = toes[i]!, on = v.y < S.rest[b].y + 0.022; v.applyMatrix4(f.root.matrixWorld); s.d = on && s.on ? s.d + Math.hypot(v.x - s.x, v.z - s.z) : 0; if (!task.dead && !task.downed) note('fuss_gleitet', s.d * 100, t, b); s.on = on; s.x = v.x; s.z = v.z; });
  for (let i = 0; i < 40; i++) step(0, false, 1);
  const [wi, ac, re] = task.time ?? [0, 0, 0], L = task.dur ?? (task.time ? wi + ac + re : 1.6);
  if (task.gesture) Object.assign(f, { gesture: bakeMove(task.gesture, f.stance), gestT: 0, kind: 'act', doing: undefined });
  else { a.dead = !!task.dead; a.deadT = 0; a.downed = !!task.downed; a.guarding = !!task.guard; a.anim = { clip: task.clip ?? 'idle', t: 0, dur: task.time ? L : task.dur ?? 0, seq: 2 }; a.action = task.time ? { id: task.act ?? 'x', phase: 'windup', t: 0, windup: wi, active: ac, recover: re, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } : null; }
  const SUB = 4, end = task.watch ?? Math.min(L, 6) + (task.time ? 0.35 : 0); for (let i = 1; i <= end * FPS * SUB; i++) { const t = i / FPS / SUB; if (a.action && t > L) { a.action = null; a.anim = { clip: 'idle', t: 0, dur: 0, seq: 3 }; } step(t, true, SUB); }
  f.dispose(); return out;
}
/** Gerät an der linken Hand als Würfel: Tiefe eines Punkts darin (m) */
const shells = new WeakMap<object, ((p: THREE.Vector3) => number) | null>();
function shellOf(m: FigureModel) {
  const g = m.geometry, old = shells.get(g); if (old !== undefined) return old; const cells = new Set<string>(), key = (x: number, y: number, z: number) => `${Math.round(x / 0.03)},${Math.round(y / 0.03)},${Math.round(z / 0.03)}`; for (const o of loadOf(m, B.wpnL)) if (o.bone === B.wpnL) cells.add(key(o.x, o.y, o.z));
  const f = cells.size ? (p: THREE.Vector3) => (cells.has(key(p.x, p.y, p.z)) ? 0.03 : 0) : null; shells.set(g, f); return f;
}
/** Alle Fähigkeiten einer Klasse mit dieser Waffe */
export const abilitiesOf = (classId: ClassId, weapon: string): Task[] => {
  const c = Classes.get(classId), own = new Set([...c.abilities, ...c.ultimates].map((a) => a.id).concat(c.ultimate, c.startAbilities)); // manche Fähigkeit nennt ihre Klasse nicht selbst
  return Abilities.all().filter((d) => own.has(d.id) || d.slot === 'special' || (d.classId === classId && d.weapon === weapon)).map((d) => ({ name: '@' + d.id, clip: d.anim, act: d.id, time: [d.windup, Math.min(d.active, 2.5), d.recover] as [number, number, number] }));
};
/** Alles, was ein Begleiter oder Bewohner von sich aus tut: Gesten in Ruhe, Gefecht und Gespräch, Handlungen, Tagwerk */
export function actsOfFolk(id: string): Task[] {
  const m = figureModel(id, null, 1), held = createFigure(heroActor({ id, look: null }), qualityFor('high')) as unknown as { held(): Held }, full = held.held(), s = stirsFor(m), who = nameOf(m.key), t = TRADES[who], one = (name: string, l: readonly Move[]): Task[] => l.map((gesture, i) => ({ name: `${name}:${i}`, gesture, dur: gesture.o?.dur ?? 2 }));
  return [...one('calm', s.calm), ...one('talk', s.talk), ...one('alert', id.startsWith('c_') ? s.alert : []), ...(id.startsWith('c_') ? (['drink', 'cheer', 'help'] as const).flatMap((k) => one(k, actsOf(who, m.style, k))) : []), ...(Object.keys(FOLK_ACTS) as FolkAct[]).flatMap((k) => one(k, actsOf(who, m.style, k, full))), ...Object.entries(MANNERS).filter(([k]) => k !== 'load' && k !== 'caged').flatMap(([k, l]) => one(k, l.map((x) => laden(x, full))).map((t) => ({ ...t, name: '~' + t.name, dur: t.dur! - 0.05 }))), ...(t ? [{ name: 'trade', gesture: { ...t.k, o: { ...t.k.o, loop: false } }, dur: Math.min(8, t.k.o!.dur!) }] : [])];
}

/**
 * Grenzen (cm, Grad, rad/s), je Wert das, was `HOLD` Bilder anhält. Messraster des Leibs: 1,8 cm, darum sind bis 10 cm erlaubt: So tief liegt ein Griff vor weiten Ärmeln und Röcken, ohne dass etwas auf der anderen Seite austritt.
 * Gekreuzte Klingen in Parade und Wache sowie Feder und Griffel auf dem Blatt (Ysolde, Jorid) sind gewollt und zählen nicht.
 */
const LIMITS: Record<string, number> = { waffe_pendelt: 45, waffe_im_leib: 10, nebenhand_im_leib: 10, handgelenkR: 78, handgelenkL: 78, ellbogen_spitz: 150, griff: 0.5, zweite_hand: 5, zweite_leer: 8, zweite_los: 6, ruck: 165, ruck_hand: 210, fuss_im_boden: 1, fuss_gleitet: 16, waffe_im_bodenR: 6.5, waffe_im_bodenL: 6.5 };
/** Im Knien, Wanken und Fallen liegt das Gewand über den Beinen: Dort steckt das Gerät im Stoff, nicht im Bein */
const KNEELS = new Set(['downed', 'interact', 'stun', 'stagger', 'death']), LEGS = new Set(['legL', 'legR', 'shinL', 'shinR']);
export function faults(h: Hero, tasks: readonly Task[]): string[] {
  const random = Math.random; Math.random = () => 0.5;
  try {
    return tasks.flatMap((t) => Object.values(inspect(h, t)).filter((f) => {
      const inside = f.what.endsWith('im_leib'); if (f.bone === (f.what === 'waffe_im_leib' ? 'armR' : 'armL') && inside) return false; // Schultern, Ärmel: Die Waffe liegt am eigenen Oberarm an, der Schild ist daran geschnallt
      return f.value > (inside && (KNEELS.has(t.name) || KNEELS.has(t.clip ?? '')) && LEGS.has(f.bone) ? 16 : t.name === 'death' && f.what.startsWith('waffe_im_boden') ? 16 /* liegt mit ihm im Gras; Schildrand und Totemkopf sinken ein */ : LIMITS[f.what] ?? Infinity);
    }).map((f) => `${h.id} ${h.look?.gear?.weapon ?? h.look?.gear?.offhand ?? h.look?.weapon ?? ''} ${t.name}: ${f.what} ${f.value.toFixed(1)} bei ${f.at.toFixed(2)} s (${f.bone})`));
  } finally { Math.random = random; }
}
/** Gang, Ausweichen, Treffer, Wanken, Fallen: für alle gleich */
export const MOVES: readonly Task[] = [
  { name: 'idle' }, { name: 'walk', clip: 'walk', speed: 1.7 }, { name: 'run', clip: 'run', speed: 4.8 }, { name: 'sprint', clip: 'sprint', speed: 7 }, { name: 'run_b', clip: 'run', speed: 3.4, dir: Math.PI }, { name: 'run_l', clip: 'run', speed: 3.6, dir: Math.PI / 2 }, { name: 'run_r', clip: 'run', speed: 3.6, dir: -Math.PI / 2 },
  { name: 'dodge', clip: 'dodge', dur: 0.42 }, { name: 'hit', clip: 'hit', dur: 0.35 }, { name: 'stagger', clip: 'stagger', dur: 1.1 }, { name: 'stun', clip: 'stun' }, { name: 'guard', clip: 'guard', guard: true }, { name: 'parry', clip: 'parry', time: [0.3, 0.18, 0.42] }, { name: 'downed', clip: 'downed', downed: true, dur: 3 }, { name: 'death', clip: 'death', dead: true, dur: 2 }, { name: 'revive', clip: 'revive', dur: 0.8 }, { name: 'interact', clip: 'interact' }, { name: 'victory', clip: 'victory', dur: 2.4 },
];
