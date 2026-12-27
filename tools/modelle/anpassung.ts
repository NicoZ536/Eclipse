/**
 * Passt das Spielskelett an die Proportionen eines Modells an. Der Löser der Bewegungen verlangt eine feste Grundhaltung (Beine lotrecht, Arme 18° abgespreizt), die Längen darin sind frei:
 * Das Skelett behält also die Grundhaltung und übernimmt Gelenke und Längen des Modells; das Netz dreht sich Glied für Glied aus der Haltung der GLB dorthin.
 */
import { Matrix3, Quaternion, Vector3 } from 'three';
import { BoneState } from '../../src/render/figures/anim/biped';
import { C } from '../../src/render/figures/anim/pose';
import { Q4, quadStance, solveQuad, type QuadSpec } from '../../src/render/figures/anim/quad';
import { ARM_OUT, Rig, type V3 } from '../../src/render/figures/core/rig';
import type { FigureModel } from '../../src/render/figures/model';
import type { Fit } from '../../src/render/imported/fit';
import type { Vec3 } from './angaben';
import type { Bone, Weights } from './gewichte';
import type { Joint } from './haltung';
import { LIMBS, coreCount, mirrored, sided, type Side } from './namen';
import type { Assignment } from './zuordnung';

/** Was am Netz gemessen wird, je Spielknochen */
export interface Measures {
  /** tiefster Punkt eines Fußes */ sole(side: Side, pair: 'fore' | 'hind'): number | null;
  /** Mitte der Punkte eines Knochens */ center(bone: string): Vec3 | null; /** weitester Punkt vor dem Gelenk, waagerecht */ reach(bone: string, from: Vec3): number | null;
  /** Größe des Kopfs gegen den bisherigen */ head: number;
}
export interface Fitted {
  rig: Rig; joints: Joint[]; fit: Fit | null; /** Länge neu : bisher */ ratios: Record<string, number>;
}
/** Neigung der Mittelfüße, mit der ein Vierbeiner im Spiel steht (solveQuad) */
const PITCH = { fore: 0.1, hind: 0.42 };
const DOWN = new Vector3(0, -1, 0), v3 = (p: ArrayLike<number>, i = 0) => new Vector3(p[i], p[i + 1], p[i + 2]), IDLE = new Quaternion();
const mean = (l: number[]) => l.reduce((s, x) => s + x, 0) / l.length;

/** Wie ein Vierbeiner im Spiel dasteht: Drehung je Knochen von Rumpf und Hals, Versatz des Beckens in Beinlängen. So stellt ihn auch der Generator hin, beides darf sich darum nicht addieren. */
export interface Standing { turn: Quaternion[]; shift: Vector3 }
export function standingOf(m: FigureModel): Standing | undefined {
  if (!m.quad) return undefined; const P = quadStance(m.key, m.stance).slice(), S = new BoneState(m.rig);
  for (const c of [C.hip, C.hipR + 1, C.hipR + 2, C.spine + 1, C.spine + 2, C.chest + 1, C.chest + 2, C.head + 1, C.head + 2]) P[c] = 0; // Vorlagen stehen gerade
  solveQuad(S, P, m.quad); return { turn: S.q.slice(0, Q4.jaw), shift: new Vector3(P[C.hip], P[C.hip + 1], P[C.hip + 2]) };
}

/** `keep`: Maße des Spiels behalten und das Netz darauf strecken; `ownHead`: Kopf aus dem Bauplan, alles an ihm bleibt in dessen Größe */
export function fitTo(rig: Rig, spec: QuadSpec | undefined, standing: Standing | undefined, a: Assignment, given: Record<string, Vec3>, m: Measures, keep = false, ownHead = false): Fitted {
  const n = rig.names.length, core = coreCount(rig.kind), old = rig.names.map((_, i) => v3(rig.pos, i * 3)), id = (name: string) => rig.id(name);
  const posed: (Vector3 | undefined)[] = rig.names.map(() => undefined), rest: Vector3[] = old.map((p) => p.clone()), turn = old.map(() => IDLE), along = old.map(() => new Vector3(0, 1, 0)), stretch = new Float64Array(n).fill(1), size = new Float64Array(n).fill(1), grow = new Float64Array(n).fill(1);
  for (const [name, p] of [...a.at, ...Object.entries(given)]) posed[id(name)] = new Vector3(...p);
  // Fehlt ein Glied, gilt das der Gegenseite, an der Mittelebene gespiegelt
  for (let i = 0; i < core; i++) { const other = mirrored(rig.names[i]!), q = other === rig.names[i] ? undefined : posed[id(other)]; if (!posed[i] && q) posed[i] = new Vector3(2 * a.mid - q.x, q.y, q.z); }
  const far = (l: readonly (Vector3 | undefined)[], p: string, q: string) => l[id(p)]!.distanceTo(l[id(q)]!), trunk = far(posed, 'hips', 'neck') / far(old, 'hips', 'neck');
  const offset = (i: number) => old[i]!.clone().sub(old[rig.parent[i]!]!);
  if (!posed[0]) throw new Error('Skelett ohne Becken');

  // Der Kopf misst sich grob, denn alte Köpfe bestehen aus Einzelteilen: Nur ein deutlicher Unterschied zum Rumpf zählt
  const skull = ownHead ? 1 : Math.abs(Math.log(m.head / trunk)) > 0.35 ? m.head : trunk, ratios: Record<string, number> = { Rumpf: trunk, Kopf: skull }, hooves = { fore: 0, hind: 0 }, soles: Record<'fore' | 'hind', number[]> = { fore: [], hind: [] }, tops = {} as Record<'fore' | 'hind', (s: Side) => Vector3>;
  if (rig.kind === 'quad') quad(); else biped();
  hang();
  const next = copyOf(rig, rest.flatMap((p) => p.toArray())); if (rig.kind === 'biped') next.body = { ...rig.body, armU: far(rest, 'armL', 'foreL'), armL: far(rest, 'foreL', 'handL'), legU: far(rest, 'legL', 'shinL'), legL: far(rest, 'shinL', 'footL') };
  next.chains = rig.chains.map((c) => { const last = c.first + c.count - 1, tip = c.name === 'tail' && a.tailTip ? new Vector3(...a.tailTip).sub(posed[0]!).applyQuaternion(turn[0]!.clone().invert()).add(rest[0]!) : v3(c.tip).sub(old[last]!).multiplyScalar(size[last]!).add(rest[last]!); return { ...c, tip: tip.toArray() as V3 }; });
  return { rig: next, ratios, fit: keep ? null : record(), joints: rest.map((r, i) => ({ rest: r, posed: posed[i]!, turn: turn[i]!, along: along[i]!, stretch: stretch[i]!, old: old[i]!, grow: grow[i]!, size: i < core ? 1 : size[i]! })) };

  /** Glied aus drei Gelenken: Längen beider Seiten mitteln, Drehung Gelenk für Gelenk */
  function limb(pair: 'fore' | 'hind', top: (side: Side) => Vector3, direction: (side: Side) => Vector3): [number, number] {
    const bones = LIMBS[rig.kind][pair].bones, sides = ['L', 'R'] as const, lengths = [0, 1].map((k) => mean(sides.map((s) => far(posed, sided(bones[k]!, s), sided(bones[k + 1]!, s))))), was = [0, 1].map((k) => far(old, sided(bones[k]!, 'L'), sided(bones[k + 1]!, 'L'))), goal = keep ? was : lengths;
    for (const s of sides) {
      const ids = bones.map((b) => id(sided(b, s))), d = direction(s); let spin = IDLE; rest[ids[0]!] = top(s);
      for (const k of [0, 1] as const) {
        const i = ids[k]!, j = ids[k + 1]!, to = posed[j]!.clone().sub(posed[i]!), length = to.length() || 1e-6; to.divideScalar(length);
        spin = new Quaternion().setFromUnitVectors(d.clone().applyQuaternion(spin), to).multiply(spin); turn[i] = spin; along[i] = d; stretch[i] = goal[k]! / length; grow[i] = length / was[k]!; rest[j] = rest[i]!.clone().addScaledVector(d, goal[k]!);
      }
      turn[ids[2]!] = spin; along[ids[2]!] = d;
    }
    ratios[LIMBS[rig.kind][pair].name] = (goal[0]! + goal[1]!) / (was[0]! + was[1]!); return [goal[0]!, goal[1]!];
  }
  /** Rumpf und Hals behalten ihre Lage, nur auf die Mittelebene gerückt */
  function upright(names: string[], lift = 0) { for (const b of names) { const i = id(b), parent = rig.parent[i]!; posed[i] ??= posed[parent]!.clone().add(offset(i).multiplyScalar(trunk)); if (keep) continue; rest[i] = new Vector3(posed[i]!.x - a.mid, posed[i]!.y + lift, posed[i]!.z); size[i] = trunk; } if (!keep) rest[id('hips')]!.x = 0; }
  /** Gelenk am Rumpf, beide Seiten zur Mittelebene gleich */
  function wide(name: string) { const [l, r] = (['L', 'R'] as const).map((s) => posed[id(sided(name, s))]!); return (s: Side, lift = 0) => (keep ? old[id(sided(name, s))]!.clone() : new Vector3(((s === 'L' ? 1 : -1) * Math.abs(l!.x - r!.x)) / 2, (l!.y + r!.y) / 2 + lift, (l!.z + r!.z) / 2)); }

  function quad() {
    upright(['hips', 'spine', 'chest', 'neck', 'neck2', 'head']); fillLimbs(trunk); measureHooves(); if (!keep) unbend();
    for (const pair of ['fore', 'hind'] as const) {
      const [first, , foot] = LIMBS.quad[pair].bones; limb(pair, (s) => (keep ? wide(first)(s) : tops[pair](s)), () => DOWN.clone());
      // Die Füße stehen im Spiel mit fester Neigung; das ist die Haltung, in der sie das Modell zeigt. So bleibt die Sohle flach.
      const heights = soles[pair], hoof = hooves[pair], was = spec![pair === 'fore' ? 'front' : 'back'][2];
      for (const [k, s] of (['L', 'R'] as const).entries()) { const i = id(sided(foot, s)); turn[i] = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -PITCH[pair]); along[i] = DOWN.clone(); const own = heights[k]! / Math.cos(PITCH[pair]); stretch[i] = (keep ? was : hoof) / own; grow[i] = own / was; }
    }
  }
  function measureHooves() { for (const pair of ['fore', 'hind'] as const) { soles[pair] = (['L', 'R'] as const).map((s) => Math.max(0.01, posed[id(sided(LIMBS.quad[pair].bones[2], s))]!.y - (m.sole(s, pair) ?? 0))); hooves[pair] = mean(soles[pair]) / Math.cos(PITCH[pair]); } }
  /** Nimmt die Neigung heraus, mit der das Tier im Spiel ohnehin steht: In dieser Haltung gibt der Löser genau die Haltung der Vorlage wieder. */
  function unbend() {
    const { turn: bent, shift } = standing!, leg = mean((['L', 'R'] as const).map((s) => far(posed, 'back' + s + 'U', 'back' + s + 'M') + far(posed, 'back' + s + 'M', 'back' + s + 'F'))) + hooves.hind, back = (child: Vector3, parent: number) => rest[parent]!.clone().add(child.sub(posed[parent]!).applyQuaternion(bent[parent]!.clone().invert()));
    const flat = (i: number) => new Vector3(a.mid, posed[i]!.y, posed[i]!.z), one = id('spine');
    rest[one] = flat(one).sub(new Vector3(a.mid, 0, 0)).addScaledVector(shift, -leg); rest[0] = rest[one]!.clone().add(flat(0).sub(flat(one)).applyQuaternion(bent[0]!.clone().invert()));
    for (const b of ['chest', 'neck', 'neck2', 'head']) { const i = id(b), p = rig.parent[i]!; rest[i] = rest[p]!.clone().add(flat(i).sub(flat(p)).applyQuaternion(bent[p]!.clone().invert())); }
    bent.forEach((q, i) => { turn[i] = q; });
    for (const pair of ['fore', 'hind'] as const) { const [first] = LIMBS.quad[pair].bones, l = back(posed[id(sided(first, 'L'))]!.clone(), rig.parent[id(sided(first, 'L'))]!), r = back(posed[id(sided(first, 'R'))]!.clone(), rig.parent[id(sided(first, 'R'))]!); tops[pair] = (s) => new Vector3(((s === 'L' ? 1 : -1) * Math.abs(l.x - r.x)) / 2, (l.y + r.y) / 2, (l.z + r.z) / 2); }
  }
  function biped() {
    fillLimbs(trunk); upright(['hips', 'spine', 'chest', 'neck', 'head']); const hips = ['L', 'R'].map((s) => posed[id('leg' + s)]!);
    const legs = [['leg', 'shin'], ['shin', 'foot']].map(([p, q]) => mean((['L', 'R'] as const).map((s) => far(posed, p! + s, q! + s)))), ankle = mean((['L', 'R'] as const).map((s) => Math.max(0.02, posed[id('foot' + s)]!.y - (m.sole(s, 'hind') ?? 0))));
    // Gestreckt sind gespreizte oder leicht gebeugte Beine länger: Becken und alles darüber heben sich so weit, dass die Sohlen am Boden bleiben
    const hipY = ankle + legs[0]! + legs[1]!, lift = hipY - mean(hips.map((p) => p.y)), top = wide('leg'); if (!keep) for (const b of ['hips', 'spine', 'chest', 'neck', 'head']) rest[id(b)]!.y += lift;
    limb('hind', (s) => top(s, lift), () => DOWN.clone()); if (!keep) { rest[0]!.y = hipY; rest[0]!.z = rest[id('legL')]!.z; }
    const collar = wide('sh'), shoulder = wide('arm'); for (const s of ['L', 'R'] as const) { rest[id('sh' + s)] = collar(s, lift); size[id('sh' + s)] = trunk; }
    limb('fore', (s) => shoulder(s, lift), (s) => new Vector3((s === 'L' ? 1 : -1) * Math.sin(ARM_OUT), -Math.cos(ARM_OUT), 0));
    const steps = (['L', 'R'] as const).map((s) => { // Fuß: nur die Drehung nach außen, die Sohle bleibt flach
      const f = posed[id('foot' + s)]!, i = id('toe' + s), tip = m.reach('foot' + s, f.toArray() as Vec3), ahead = posed[i] ?? null, d = ahead ? new Vector3(ahead.x - f.x, 0, ahead.z - f.z) : new Vector3(0, 0, 0); const length = d.length(), use = length > 0.02 ? length : Math.max(0.04, (tip ?? 0.17) * 0.62);
      const yaw = length > 0.02 ? Math.max(-0.9, Math.min(0.9, Math.atan2(d.x, d.z))) : 0; turn[id('foot' + s)] = turn[i] = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw); along[id('foot' + s)] = new Vector3(0, 0, 1);
      posed[i] = new Vector3(f.x + Math.sin(yaw) * use, ahead?.y ?? f.y - ankle * 0.65, f.z + Math.cos(yaw) * use); return { use, y: f.y - posed[i]!.y, i, s };
    });
    const reach = mean(steps.map((s) => s.use)), drop = mean(steps.map((s) => s.y)); for (const { i, s, use } of steps) { const f = id('foot' + s); if (!keep) rest[i] = rest[f]!.clone().add(new Vector3(0, Math.max(0.02 - ankle, -drop), reach)); stretch[f] = rest[i]!.clone().sub(rest[f]!).setY(0).length() / use; grow[f] = use / offset(i).setY(0).length(); }
  }
  /** Gelenke, die auf beiden Seiten fehlen: Lage aus dem Bauplan, auf die Größe des Rumpfs gebracht */
  function fillLimbs(k: number) { for (let i = 1; i < core; i++) if (!posed[i] && !/^(spine|chest|neck2?|head|jaw|toe[LR]|wpn[LR])$/.test(rig.names[i]!)) posed[i] = above(i).add(offset(i).multiplyScalar(k)); }
  function above(i: number): Vector3 { const p = rig.parent[i]!; return (posed[p] ??= above(p).add(offset(p).multiplyScalar(trunk))).clone(); }
  /** Kiefer, Waffen, Tuch, Haare, bewegte Teile: gehen mit ihrem Elternknochen, im Maßstab des Körperteils */
  function hang() {
    const loose = rig.names.map(() => false); // hängt an einem bewegten Teil des Bauplans: Dessen Form wird verschoben, nicht vergrößert, also gilt für alles daran der Abstand aus dem Bauplan
    for (let i = 0; i < n; i++) {
      const name = rig.names[i]!, p = rig.parent[i]!, weapon = name.startsWith('wpn'); if (i < core && !weapon && name !== 'jaw') continue;
      if (name.startsWith('tail') && a.at.has('tail0')) { rest[i] = keep ? old[i]! : posed[i]!.clone().sub(posed[0]!).applyQuaternion(turn[0]!.clone().invert()).add(rest[0]!); turn[i] = turn[0]!; continue; }
      if (name.startsWith('s_')) { rest[i] = old[i]!; posed[i] = old[i]!.clone(); turn[i] = turn[p]!; size[i] = 1; continue; } // eigenes Tier neben der Figur: bleibt, wo es steht
      loose[i] = p >= core && (loose[p]! || rig.names[p]!.startsWith('x_')); const k = keep || weapon || loose[i] || /^(hand|wpn)/.test(rig.names[p]!) ? 1 : rig.names[p] === 'head' ? skull : size[p]!, by = offset(i).multiplyScalar(k); size[i] = weapon ? 1 : k;
      if (weapon && !keep) palm(i, p, by);
      if (!weapon && given[name]) by.copy(v3(given[name]!)).sub(posed[p]!).applyQuaternion(turn[p]!.clone().invert()); // von Hand gesetzt, etwa Lider auf die Augen oder Haarketten in das Haar des Modells
      turn[i] = turn[p]!; if (keep) rest[i] = old[i]!; else rest[i] = rest[p]!.clone().add(by);
      posed[i] = posed[p]!.clone().add(by.clone().applyQuaternion(turn[p]!));
    }
  }
  /** Griff in die Mitte der Hand legen: So hält die Figur die Waffe auch mit größeren oder kleineren Händen */
  function palm(i: number, hand: number, by: Vector3) {
    const s = rig.names[i]!.slice(-1) as Side, c = m.center('hand' + s); if (!c) return; const d = along[hand]!, reach = new Vector3(...c).sub(posed[hand]!).applyQuaternion(turn[hand]!.clone().invert()).dot(d), was = by.dot(d); by.addScaledVector(d, Math.max(was * 0.6, Math.min(was * 1.8, reach)) - was);
  }
  function record(): Fit {
    const bones: string[] = [], pos: number[] = [], tips: Record<string, V3> = {}, round = (v: number) => Math.round(v * 1e5) / 1e5;
    rest.forEach((r, i) => { const p = rig.parent[i]!, by = p >= 0 ? rest[p]!.clone().sub(old[p]!) : new Vector3(); if (p < 0 || r.clone().sub(old[i]!).distanceTo(by) > 1e-4) { bones.push(rig.names[i]!); pos.push(...r.toArray().map(round)); } });
    next.chains.forEach((c, k) => { const last = c.first + c.count - 1, by = rest[last]!.clone().sub(old[last]!); if (v3(c.tip).sub(v3(rig.chains[k]!.tip)).distanceTo(by) > 1e-4) tips[c.name] = c.tip.map(round) as V3; });
    return { bones, pos, ...(Object.keys(tips).length ? { tips } : {}), ...(rig.kind === 'quad' ? { hoof: [round(hooves.fore), round(hooves.hind)] as [number, number] } : {}) };
  }
}

function copyOf(rig: Rig, pos: number[]): Rig { const r = new Rig(rig.body, rig.kind); r.names = rig.names; r.parent = rig.parent; for (const [k, v] of rig.index) r.index.set(k, v); r.chains = rig.chains; r.pos = pos; return r; }

/** Knochen für die eigene Bindung, in der Haltung und mit den Längen des Modells */
export function posedBones(bones: Bone[], f: Fitted, tip?: Vec3): Bone[] {
  return bones.map((b) => {
    const j = f.joints[b.id]!, own = /^(x_|wpn)/.test(b.name), end = own ? new Vector3(...(tip && b.name === 'wpnR' ? tip : [0, 0, 0])) : v3(f.rig.tail(b.id)).sub(j.rest);
    end.addScaledVector(j.along, end.dot(j.along) * (1 / j.stretch - 1)).applyQuaternion(j.turn).add(j.posed); return { ...b, a: j.posed.toArray() as Vec3, b: end.toArray() as Vec3 };
  });
}

/**
 * Bringt die Punkte aus der Haltung der GLB in die Grundhaltung. Mischgewichte drücken Gelenke beim Drehen zusammen; entscheidend ist, wo man das sähe:
 * `standing` (Vierbeiner) stellt die Beine so um, dass das Netz in der Haltung der GLB genau die Vorlage ergibt, denn so steht das Tier auch im Spiel. Sonst bleibt der Rauminhalt in der Grundhaltung erhalten, in der die Arme hängen.
 */
export function toStance(P: Float64Array, w: Weights, joints: readonly Joint[], standing: boolean): void {
  const n = P.length / 3, bone = joints.map((j) => {
    const { x, y, z } = j.along, k = 1 / j.stretch - 1, pull = new Matrix3().set(1 + k * x * x, k * x * y, k * x * z, k * x * y, 1 + k * y * y, k * y * z, k * x * z, k * y * z, 1 + k * z * z), e = rotation(j.turn).multiply(pull), back = j.turn.clone().invert();
    const t = j.rest.clone().sub(j.posed.clone().applyQuaternion(back)), axis = j.along.clone().applyQuaternion(j.turn); // Verschiebung der umgekehrten Drehung
    return { fore: e.elements, at: j.posed.clone().sub(j.rest.clone().applyMatrix3(e)), back, dual: new Quaternion(t.x / 2, t.y / 2, t.z / 2, 0).multiply(back), axis, stretch: j.stretch - 1, posed: j.posed };
  });
  const M = new Matrix3(), at = new Vector3(), p = new Vector3(), d = new Vector3(), q = new Quaternion(), u = new Quaternion();
  for (let v = 0; v < n; v++) {
    p.fromArray(P, v * 3);
    const list = [0, 1, 2, 3].map((k) => [w.index[v * 4 + k]!, w.weight[v * 4 + k]!] as const).filter(([, s]) => s > 0), main = bone[list[0]![0]]!;
    if (standing) {
      M.elements.fill(0); at.set(0, 0, 0); for (const [b, s] of list) { const e = bone[b]!; for (let k = 0; k < 9; k++) M.elements[k]! += e.fore[k]! * s; at.addScaledVector(e.at, s); }
      if (Math.abs(M.determinant()) > 0.25) { p.sub(at).applyMatrix3(M.invert()).toArray(P, v * 3); continue; }
    }
    at.copy(p); for (const [b, s] of list) { const e = bone[b]!; at.addScaledVector(e.axis, d.copy(p).sub(e.posed).dot(e.axis) * e.stretch * s); }
    q.set(0, 0, 0, 0); u.set(0, 0, 0, 0); for (const [b, s] of list) { const e = bone[b]!, k = e.back.dot(main.back) < 0 ? -s : s; q.set(q.x + e.back.x * k, q.y + e.back.y * k, q.z + e.back.z * k, q.w + e.back.w * k); u.set(u.x + e.dual.x * k, u.y + e.dual.y * k, u.z + e.dual.z * k, u.w + e.dual.w * k); }
    const l = Math.hypot(q.x, q.y, q.z, q.w); q.set(q.x / l, q.y / l, q.z / l, q.w / l); u.set(u.x / l, u.y / l, u.z / l, u.w / l).multiply(q.clone().conjugate());
    at.applyQuaternion(q); d.set(u.x * 2, u.y * 2, u.z * 2); at.add(d).toArray(P, v * 3);
  }
}
/** Matrix einer Drehung */
function rotation(q: Quaternion): Matrix3 { const [a, b, c] = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)].map((v) => v.applyQuaternion(q)) as [Vector3, Vector3, Vector3]; return new Matrix3().set(a.x, b.x, c.x, a.y, b.y, c.y, a.z, b.z, c.z); }
