/** Messgerät für alle Gegner, Hauptleute, Wärter und Bosse: spielt jede Bewegung in jeder Fassung mit dem echten Modell und misst Sprünge, Gelenke, Füße, Griffe und Durchdringungen. */
import './packs.all';
import './modelle.dateien';
import * as THREE from 'three';
import type { Actor } from '../src/contracts/sim';
import { MIDBOSS_IDS } from '../src/contracts/ids';
import '../src/sim/content';
import { Abilities, Enemies } from '../src/sim/registry';
import { importedIds } from '../src/render/imported/table';
import { createFigure, figureModel } from '../src/render/figures';
import { bakeMove } from '../src/render/figures/anim/clips';
import { C } from '../src/render/figures/anim/pose';
import type { Side } from '../src/render/figures/anim/reactions';
import { B } from '../src/render/figures/core/rig';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import type { FigureModel } from '../src/render/figures/model';
import { qualityFor } from '../src/render/quality';

/** Alle Kennungen dieses Bereichs, die ein Modell aus der Tabelle tragen */
export const FOES: readonly string[] = importedIds('figures').filter((id) => !/^(npc_|c_|film_)/.test(id) && !['guardian', 'shade', 'arcanist', 'soulcaller'].includes(id)).sort();
const FPS = 240, DT = 1 / FPS, DEG = 180 / Math.PI;

/** Ein Messwert mit dem Ort, an dem er auftrat */
export interface Peak { value: number; at: string }
export interface Report { [what: string]: Peak }

/** Ein Ablauf: Name und was die Simulation dabei meldet */
interface Scene { name: string; clip: string; act?: string; windup: number; active: number; recover: number; dur?: number; run?: number; side?: Side; dead?: boolean; phase: number; /** so lange läuft die Messung */ end: number }

function scenes(id: string, m: FigureModel): Scene[] {
  const def = Enemies.find(id) ?? Enemies.find(id === 'twin_image' ? 'cap_twins' : id === 'mirror_image' ? 'drowned_oracle' : id), phases = process.env.SCHNELL ? 1 : def?.boss ? def.boss.phases.length + 1 : def?.midboss ? 2 : 1, list: Scene[] = [];
  const own = Object.keys(m.moves ?? {}).filter((a) => Abilities.find(a)), acts = [...new Set([...(def?.abilities ?? []), ...own])];
  for (let phase = 1; phase <= phases; phase++) for (const a of acts) { const d = Abilities.find(a); if (d) list.push({ name: a, clip: d.anim, act: a, windup: d.windup, active: d.active, recover: d.recover, phase, end: d.windup + d.active + d.recover + 0.4 }); }
  const plain = (name: string, clip: string, dur: number, more: Partial<Scene> = {}): void => { list.push({ name, clip, windup: 0, active: 0, recover: 0, dur, phase: 1, end: dur + 0.3, ...more }); };
  plain('idle', 'idle', 0, { end: 2 }); for (const [name, v] of [['walk', 1.7], ['run', 4.6], ['sprint', 7]] as const) plain(name, name, 0, { run: v, end: 1.8 });
  for (const side of ['front', 'back', 'left', 'right'] as const) { plain(`hit ${side}`, 'hit', 0.35, { side }); plain(`stagger ${side}`, 'stagger', 1.1, { side }); plain(`death ${side}`, 'death', 1.2, { side, dead: true, end: 2 }); }
  plain('stun', 'stun', 1.5, { end: 1.6 }); plain('spawn', 'spawn', 0.9); plain('guard', 'guard', 1, { end: 1.2 });
  if (def?.boss || def?.midboss) for (const [act, dur] of [['intro', 2.6], ['phase', 3.2], ['turn', 2.2], ['stagger', 2]] as const) if (m.moves?.[act]) for (const phase of act === 'intro' ? [1] : Array.from({ length: phases }, (_, i) => i + 1)) plain(act, act === 'stagger' ? 'stagger' : 'roar', dur, { act, recover: dur, phase });
  return list;
}

/** Rauminhalt des Körpers in Ruhe: je Zelle der tragende Knochen und die Tiefe unter der Oberfläche (m) */
class Solid {
  readonly cell: number; private nx: number; private ny: number; private nz: number; private lo: THREE.Vector3; private depth: Float32Array; private owner: Int16Array;
  constructor(m: FigureModel, part: (bone: number) => boolean) {
    const g = m.geometry, P = g.getAttribute('position'), J = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), I = g.index!, end = (g.userData.body as number | undefined) ?? I.count, box = new THREE.Box3(), v = new THREE.Vector3(), tris: number[] = [];
    const lead = (i: number) => { let best = 0; for (let k = 1; k < 4; k++) if (W.getComponent(i, k) > W.getComponent(i, best)) best = k; return J.getComponent(i, best); };
    for (let t = 0; t < end; t += 3) { const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2); if (!part(lead(a)) || !part(lead(b)) || !part(lead(c))) continue; tris.push(a, b, c); for (const i of [a, b, c]) box.expandByPoint(v.fromBufferAttribute(P, i)); }
    this.cell = Math.max(0.018, m.height / 90); const s = this.cell; this.lo = box.min.clone().subScalar(s * 2); this.nx = Math.ceil((box.max.x - this.lo.x) / s) + 3; this.ny = Math.ceil((box.max.y - this.lo.y) / s) + 3; this.nz = Math.ceil((box.max.z - this.lo.z) / s) + 3; if (!tris.length) { this.nx = this.ny = this.nz = 1; }
    const n = this.nx * this.ny * this.nz, votes = new Uint8Array(n); this.depth = new Float32Array(n); this.owner = new Int16Array(n).fill(-1); const dims = [this.nx, this.ny, this.nz], lo = [this.lo.x, this.lo.y, this.lo.z];
    // Drei Richtungen stimmen ab, ob eine Zelle innen liegt: Die Netze sind nicht überall geschlossen
    for (let ax = 0; ax < 3; ax++) {
      const u = (ax + 1) % 3, w = (ax + 2) % 3, hits = new Map<number, number[]>(), at = (i: number, k: number) => P.getComponent(i, k);
      for (let t = 0; t < tris.length; t += 3) { const [a, b, c] = [tris[t]!, tris[t + 1]!, tris[t + 2]!] as const, U = [at(a, u), at(b, u), at(c, u)], V = [at(a, w), at(b, w), at(c, w)], D = [at(a, ax), at(b, ax), at(c, ax)], area = (U[1]! - U[0]!) * (V[2]! - V[0]!) - (U[2]! - U[0]!) * (V[1]! - V[0]!); if (Math.abs(area) < 1e-12) continue;
        const i0 = Math.max(0, Math.ceil((Math.min(...U) - lo[u]!) / s - 0.5)), i1 = Math.min(dims[u]! - 1, Math.floor((Math.max(...U) - lo[u]!) / s - 0.5)), j0 = Math.max(0, Math.ceil((Math.min(...V) - lo[w]!) / s - 0.5)), j1 = Math.min(dims[w]! - 1, Math.floor((Math.max(...V) - lo[w]!) / s - 0.5));
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const x = lo[u]! + (i + 0.5) * s, y = lo[w]! + (j + 0.5) * s, p = ((x - U[0]!) * (V[2]! - V[0]!) - (U[2]! - U[0]!) * (y - V[0]!)) / area, q = ((U[1]! - U[0]!) * (y - V[0]!) - (x - U[0]!) * (V[1]! - V[0]!)) / area; if (p < 0 || q < 0 || p + q > 1) continue; const key = i * 4096 + j, l = hits.get(key), d = D[0]! + p * (D[1]! - D[0]!) + q * (D[2]! - D[0]!); if (l) l.push(d); else hits.set(key, [d]); } }
      for (const [key, l] of hits) { const i = Math.floor(key / 4096), j = key % 4096; l.sort((a, b) => a - b); const e = l.filter((d, k) => k === 0 || d - l[k - 1]! > 1e-5); for (let k = 0; k + 1 < e.length; k += 2) { const a = Math.max(0, Math.ceil((e[k]! - lo[ax]!) / s - 0.5)), b = Math.min(dims[ax]! - 1, Math.floor((e[k + 1]! - lo[ax]!) / s - 0.5)); for (let z = a; z <= b; z++) { const c = [0, 0, 0]; c[ax] = z; c[u] = i; c[w] = j; votes[this.id(c[0]!, c[1]!, c[2]!)]!++; } } }
    }
    // Tiefe: Abstand zur nächsten äußeren Zelle
    const D = this.depth, { nx, ny, nz } = this; for (let i = 0; i < n; i++) D[i] = votes[i]! >= 2 ? 9 : 0;
    for (let pass = 0; pass < 2; pass++) for (let z = pass ? nz - 2 : 1; pass ? z > 0 : z < nz - 1; z += pass ? -1 : 1) for (let y = pass ? ny - 2 : 1; pass ? y > 0 : y < ny - 1; y += pass ? -1 : 1) for (let x = pass ? nx - 2 : 1; pass ? x > 0 : x < nx - 1; x += pass ? -1 : 1) { const i = this.id(x, y, z); if (!D[i]) continue; let d = D[i]!; const f = pass ? 1 : -1; for (let c = 0; c <= 1; c++) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!c && (b > 0 || (!b && a >= 0))) continue; const k = this.id(x + a * f, y + b * f, z + c * f); d = Math.min(d, D[k]! + s * Math.sqrt(a * a + b * b + c * c)); } D[i] = d; }
    // nächster Knochen: Oberfläche auf die Zellen, dann nach innen wachsen
    let edge: number[] = []; for (const i of new Set(tris)) { const x = Math.floor((P.getX(i) - lo[0]!) / s), y = Math.floor((P.getY(i) - lo[1]!) / s), z = Math.floor((P.getZ(i) - lo[2]!) / s), k = this.id(x, y, z); if (this.owner[k]! < 0) { this.owner[k] = lead(i); edge.push(k); } }
    const steps = [1, -1, nx, -nx, nx * ny, -nx * ny]; while (edge.length) { const next: number[] = []; for (const k of edge) for (const d of steps) { const e = k + d; if (e >= 0 && e < n && this.owner[e]! < 0) { this.owner[e] = this.owner[k]!; next.push(e); } } edge = next; }
  }
  private id(x: number, y: number, z: number) { return x + this.nx * (y + this.ny * z); }
  /** Tiefe an der Ruhelage p, wenn dort der Knochen b trägt */
  at(x: number, y: number, z: number, b: number): number {
    const s = this.cell, i = Math.floor((x - this.lo.x) / s), j = Math.floor((y - this.lo.y) / s), k = Math.floor((z - this.lo.z) / s); if (i < 0 || j < 0 || k < 0 || i >= this.nx || j >= this.ny || k >= this.nz) return 0; const c = this.id(i, j, k); return this.owner[c] === b ? this.depth[c]! : 0;
  }
}
const solids = new WeakMap<object, { solid: Solid; held: { bone: number; p: THREE.Vector3; side: 'R' | 'L' }[]; bones: number[]; low: { bone: number; p: THREE.Vector3 }[] }>();
/** Was sich durchdringen kann: Rumpf, Kopf und Beine gegen Punkte beider Waffen */
function solidOf(m: FigureModel) {
  let o = solids.get(m); if (o) return o; const rig = m.rig, quad = rig.kind === 'quad', under = (root: number) => { const s = new Set([root]); rig.parent.forEach((p, i) => { if (s.has(p)) s.add(i); }); return s; }, right = quad ? new Set<number>() : under(B.wpnR), left = quad ? new Set<number>() : under(B.wpnL);
  const core = quad ? [] : [B.hips, B.spine, B.chest, B.neck, B.head, B.legL, B.legR, B.shinL, B.shinR], solid = new Solid(m, (b) => core.includes(b as never)), held: { bone: number; p: THREE.Vector3; side: 'R' | 'L' }[] = [], g = m.geometry, P = g.getAttribute('position'), J = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), seen = new Set<string>(), low: { bone: number; p: THREE.Vector3 }[] = [], step = 0.05 * m.height / 1.8;
  for (let i = 0; i < P.count; i++) {
    const b = J.getX(i); if (W.getX(i) < 0.6) continue; const side = right.has(b) ? 'R' : left.has(b) ? 'L' : null; if (!side) continue; const p = new THREE.Vector3().fromBufferAttribute(P, i), grip = new THREE.Vector3(...rig.at('wpn' + side)); if (p.distanceTo(grip) < 0.1 * m.height) continue; const key = side + [p.x, p.y, p.z].map((v) => Math.round(v / step)).join(); if (seen.has(key)) continue; seen.add(key); held.push({ bone: b, p, side });
  }
  const every = Math.ceil(held.length / 160); solids.set(m, (o = { solid, held: held.filter((_, i) => i % every === 0), bones: core, low })); return o;
}

const q = new THREE.Quaternion(), v = new THREE.Vector3(), w = new THREE.Vector3(), z = new THREE.Vector3();
/** Knochen, an denen Fläche hängt: Nur ihre Bewegung ist zu sehen */
function wornBones(m: FigureModel): Set<number> { const J = m.geometry.getAttribute('skinIndex'), W = m.geometry.getAttribute('skinWeight'), on = new Set<number>(); for (let i = 0; i < J.count; i++) for (let k = 0; k < 4; k++) if (W.getComponent(i, k) > 0.15) on.add(J.getComponent(i, k)); return on; }
/** Spielt alle Abläufe einer Figur; je Größe bleibt der schlimmste Wert, `all` sammelt sie je Ablauf */
export function measure(id: string, all?: (scene: string, r: Report) => void, only?: RegExp): Report {
  const def = Enemies.find(id), kind = { kind: 'enemy', team: 'foes', defId: id, look: null, stats: { maxHp: 100 }, hp: 100, statuses: [] }, sum: Report = {}, quality = qualityFor('medium'), full = figureModel(id, null, 1), list = scenes(id, full).filter((s) => !only || only.test(s.name)), body = solidOf(full), worn = wornBones(full);
  for (const s of list) for (let nr = 0, fans = 1; nr < fans; nr++) {
    const r: Report = {}, label = `${s.name}${fans > 1 || nr ? `:${nr}` : ''}${s.phase > 1 ? ` P${s.phase}` : ''}`, peak = (what: string, value: number, at: string, t: number) => { if (!(value <= (r[what]?.value ?? -Infinity))) r[what] = { value, at: `${label} ${at} ${(t - s.windup).toFixed(2)}s` }; };
    const a = { ...IDLE_ACTOR, ...kind, boss: def?.boss ? { id, phase: s.phase, phases: 3, transition: 0 } : null, midboss: MIDBOSS_IDS.includes(id as never) ? { id, phase: s.phase, phases: 2, transition: 0 } : undefined, anim: s.clip === 'spawn' ? { clip: 'spawn', t: 0, dur: s.dur, seq: 2 } : { clip: 'idle', t: 0, dur: 0, seq: 1 } } as unknown as Actor & { action: Actor['action'] };
    const f = createFigure(a, quality) as any, M = f.model as FigureModel, quad = M.rig.kind === 'quad', N = quad ? 19 : B.COUNT, S = f.S as { p: THREE.Vector3[]; q: THREE.Quaternion[]; rest: THREE.Vector3[] }, LL = f.LL as number, big = M.height; f.time = 10; f.gestAt = 1e9; f.stirAt = 1e9;
    f.pick = (key: string, l: readonly never[]) => { if (key !== 'x') fans = Math.max(fans, l.length); return bakeMove(l[nr % l.length]!, f.stance, f.quad); };
    if (s.clip !== 'spawn') for (let i = 0; i < FPS * 0.6; i++) { a.anim.t += DT; f.gestAt = f.stirAt = 1e9; f.update(a, DT, null); }
    if (s.side) f.struck = s.side; const L = s.windup + s.active + s.recover || s.dur || 0;
    a.dead = !!s.dead; if (s.act) a.action = { id: s.act, phase: 'windup', t: 0, windup: s.windup, active: s.active, recover: s.recover, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } as Actor['action']; a.anim = { clip: s.clip as never, t: 0, dur: L, seq: 2 };
    /** Zählt nur, was ein Zehntel einer Sekunde anhält: Ein Schwung darf kurz über die Grenze gehen, das sieht niemand */
    const runs = new Map<string, number[]>(), held = (what: string, value: number, at: string, t: number, frames = 6) => { let l = runs.get(what); if (!l) runs.set(what, (l = [])); l.push(value); if (l.length > frames) l.shift(); if (l.length < frames) return -Infinity; const least = Math.min(...l); if (at) peak(what, least, at, t); return least; };
    const was = Array.from({ length: N }, (_, i) => S.q[i]!.clone()), vel = was.map(() => new THREE.Vector3()), feet = quad ? [9, 12, 15, 18] : [B.toeR, B.toeL], foot = feet.map(() => ({ x: 0, z: 0, on: false, d: 0 })); let low = -Infinity, n = 0, twoN = 0, offN = 0, seen = 0; const deepN = { R: 0, L: 0, aR: 0, aL: 0 };
    for (let t = DT; t < s.end; t += DT, n++) {
      a.anim.t = t; if (a.action) { a.action.t = t; a.action.phase = t < s.windup ? 'windup' : t < s.windup + s.active ? 'active' : 'recover'; if (t > L) { a.action = null; a.anim = { clip: 'idle', t: 0, dur: 0, seq: 3 }; } } else if (!s.run && !s.dead && s.clip !== 'idle' && t > L && a.anim.clip !== 'idle') a.anim = { clip: 'idle', t: 0, dur: 0, seq: 3 }; if (a.dead) (a as { deadT: number }).deadT = t;
      if (s.run) f.root.position.z += s.run * DT * Math.min(1, t * 6); f.gestAt = f.stirAt = 1e9; if (s.side) f.struck = s.side; f.update(a, DT, null);
      for (let i = 0; i < N; i++) { // Sprung der Winkelgeschwindigkeit
        q.copy(was[i]!).invert().premultiply(S.q[i]!); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const l = Math.hypot(q.x, q.y, q.z); v.set(q.x, q.y, q.z).multiplyScalar(l > 1e-9 ? (2 * Math.atan2(l, q.w)) / l / DT : 0); if (worn.has(i) && n > (s.clip === 'spawn' ? 14 : 2) /* der Auftritt beginnt aufgelöst */) peak(M.rig.names[i]!.startsWith('wpn') && (f.opts.empty?.[M.rig.names[i]!.slice(-1)]) ? 'leer' : 'sprung', v.distanceTo(vel[i]!), M.rig.names[i]!, t); vel[i]!.copy(v); was[i]!.copy(S.q[i]!);
      }
      if (n % 4 || (s.clip === 'spawn' && n < 14)) continue; const lying = Math.abs(f.P[C.root + 1]) + Math.abs(f.P[C.root + 2]) > 0.3;
      if (quad) { feet.forEach((b, i) => { tip4(S, M, b, v); low = Math.max(low, held('Huf ' + b, -v.y / big, '', t)); peak('boden', low, M.rig.names[b]!, t); slip(foot[i]!, v, f, t); }); continue; }
      joints(S, M, f, worn, (what, value, at) => (what.startsWith('handgelenk') || what === 'knie' || what === 'ellbogen' ? held : peak)(what, value, at, t));
      feet.forEach((b, i) => { v.copy(S.p[b]!); if (worn.has(b)) { low = Math.max(low, held('Zehe ' + b, (S.rest[b]!.y - v.y) / big, '', t)); peak('boden', low, M.rig.names[b]!, t); } if (!lying && !M.opts?.hover) slip(foot[i]!, v, f, t); });
      let under = 0, which = ''; const T = f.skel.boneMatrices as Float32Array, now = { R: 0, L: 0, aR: 0, aL: 0 }; seen++; for (const h of body.held) { apply(T, h.bone, h.p, v); if (-v.y / big > under) { under = -v.y / big; which = M.rig.names[h.bone]!; } for (const b of body.bones) { unapply(S, b, v, w); const d = body.solid.at(w.x, w.y, w.z, b); now[h.side] = Math.max(now[h.side], d / big); if (d > 0) peak('waffe im leib ' + h.side, d / big, `${M.rig.names[b]}`, t); } }
      held('waffe unter', under, which, t);
      for (const side of ['R', 'L'] as const) for (const from of ['fore', 'hand'] as const) { const b0 = S.p[M.rig.id(from + side)]!, b1 = S.p[M.rig.id((from === 'fore' ? 'hand' : 'wpn') + side)]!; for (const k of [0.35, 0.7, 1]) { z.copy(b0).lerp(b1, k); for (const b of body.bones) { unapply(S, b, z, w); const d = body.solid.at(w.x, w.y, w.z, b); if (from === 'hand' || k === 1) now[`a${side}`] = Math.max(now[`a${side}`], d / big); if (d > 0) peak('arm im leib ' + side, d / big, `${from} ${M.rig.names[b]}`, t); } } }
      for (const k of ['R', 'L', 'aR', 'aL'] as const) if (now[k] > 0.045) deepN[k]++;
      if (f.P[C.two] > 0.95) { twoN++; if (f.S.loose > 0.5) offN++; } if (f.P[C.two] > 0.95 && f.S.loose < 0.02) { apply(T, B.wpnL, new THREE.Vector3(...M.rig.at('wpnL')), v); unapply(S, B.wpnR, v, w); w.sub(z.set(...M.rig.at('wpnR'))); peak('zweite hand', Math.hypot(w.x, w.y) / big, 'wpnL', t); }
    }
    function slip(o: { x: number; z: number; on: boolean; d: number }, p: THREE.Vector3, g: any, t: number) { const on = p.y < 0.022 * big + (quad ? 0 : S.rest[feet[0]!]!.y); z.copy(p).applyMatrix4(g.root.matrixWorld); if (on && o.on) o.d += Math.hypot(z.x - o.x, z.z - o.z); else o.d = 0; o.on = on; o.x = z.x; o.z = z.z; if (s.clip === 'idle' || s.run) peak(s.run ? 'rutscht im Lauf' : 'rutscht im Stand', o.d / LL, '', t); }
    if (seen) for (const k of ['R', 'L', 'aR', 'aL'] as const) peak((k[0] === 'a' ? 'hand steckt ' : 'waffe steckt ') + k.slice(-1), deepN[k] / seen, '', s.windup);
    if (twoN > 30) peak('losgelassen', offN / twoN, '', s.windup); f.dispose(); all?.(label, r); for (const [k, p] of Object.entries(r)) if (!(p.value <= (sum[k]?.value ?? -Infinity))) sum[k] = p;
  }
  return sum;
}
function apply(T: Float32Array, b: number, p: THREE.Vector3, out: THREE.Vector3) { const o = b * 12, { x, y, z } = p; out.set(T[o]! * x + T[o + 1]! * y + T[o + 2]! * z + T[o + 3]!, T[o + 4]! * x + T[o + 5]! * y + T[o + 6]! * z + T[o + 7]!, T[o + 8]! * x + T[o + 9]! * y + T[o + 10]! * z + T[o + 11]!); }
const qi = new THREE.Quaternion();
function unapply(S: { p: THREE.Vector3[]; q: THREE.Quaternion[]; rest: THREE.Vector3[] }, b: number, p: THREE.Vector3, out: THREE.Vector3) { out.copy(p).sub(S.p[b]!).applyQuaternion(qi.copy(S.q[b]!).invert()).add(S.rest[b]!); }
/** Hufspitze */
function tip4(S: any, m: FigureModel, b: number, out: THREE.Vector3) { const hoof = (b < 13 ? m.quad!.spec.front : m.quad!.spec.back)[2]; out.set(0, -hoof, 0).applyQuaternion(S.q[b]).add(S.p[b]); }
const a1 = new THREE.Vector3(), a2 = new THREE.Vector3(), a3 = new THREE.Vector3();
/** Winkel der Gelenke in Grad */
function joints(S: any, m: FigureModel, f: any, worn: ReadonlySet<number>, peak: (what: string, value: number, at: string) => void) {
  const rig = m.rig, dir = (from: number, to: number, out: THREE.Vector3) => out.copy(S.p[to]).sub(S.p[from]).normalize(), rest = (from: number, to: number, out: THREE.Vector3) => out.copy(S.rest[to]).sub(S.rest[from]).normalize();
  for (const s of ['L', 'R'] as const) {
    const id = (n: string) => rig.id(n + s), arm = id('arm'), fore = id('fore'), hand = id('hand'), leg = id('leg'), shin = id('shin'), foot = id('foot');
    dir(fore, hand, a1); rest(fore, hand, a2).applyQuaternion(S.q[hand]); peak('handgelenk ' + s, a1.angleTo(a2) * DEG, 'hand' + s);
    // Verdrehung der Hand um die Achse des Unterarms (Elle und Speiche schaffen zusammen rund 170°)
    dir(arm, fore, a3); peak('ellbogen', a3.angleTo(a1) * DEG, 'fore' + s); dir(leg, shin, a2); dir(shin, foot, a3); if (worn.has(shin)) peak('knie', a2.angleTo(a3) * DEG, 'shin' + s);
    // Knie knickt nur nach hinten (digi: nach vorn)
    a3.sub(a2); if (!worn.has(shin)) continue; const back = new THREE.Vector3(0, 0, -1).applyQuaternion(S.q[0]); if (!m.opts?.digi && a2.angleTo(dir(shin, foot, a1)) > 0.25) peak('knie verkehrt', -a3.normalize().dot(back), 'shin' + s);
  }
  a1.set(0, 1, 0).applyQuaternion(S.q[B.chest]); a2.set(0, 1, 0).applyQuaternion(S.q[B.head]); peak('kopf kippt', a1.angleTo(a2) * DEG, 'head');
  a1.set(0, 0, 1).applyQuaternion(q.copy(S.q[B.chest]).invert().multiply(S.q[B.head])); peak('kopf dreht', Math.abs(Math.atan2(a1.x, Math.hypot(a1.z, a1.y) * Math.sign(a1.z || 1))) * DEG, 'head');
  a1.set(0, 0, 1).applyQuaternion(q.copy(S.q[0]).invert().multiply(S.q[B.chest])); peak('rumpf dreht', Math.abs(Math.atan2(a1.x, a1.z)) * DEG, 'chest'); a1.set(0, 1, 0).applyQuaternion(S.q[0]); a2.set(0, 1, 0).applyQuaternion(S.q[B.chest]); peak('rumpf beugt', a1.angleTo(a2) * DEG, 'chest'); void f;
}
