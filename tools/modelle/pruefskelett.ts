/**
 * Prüfskelette: stellt ein vorhandenes Modell in die Haltung, in der ein Generator es liefert, und hängt ein Skelett nach dessen Art daran (andere Namen, andere Zahl an Knochen, auf Wunsch lückenhaft).
 * So lässt sich der Weg eines Modells mit Skelett prüfen, ohne eines zu erzeugen.
 */
import * as THREE from 'three';
import { BoneState } from '../../src/render/figures/anim/biped';
import { quadStance, solveQuad } from '../../src/render/figures/anim/quad';
import { ARM_OUT, B, type Rig } from '../../src/render/figures/core/rig';
import { fitModel } from '../../src/render/imported/fit';
import type { FigureModel } from '../../src/render/figures/model';
import type { Vec3 } from './angaben';
import { SLOTS, strongest, type Skeleton } from './glb';
import { coreCount, onItsSide } from './namen';

export interface RigProbe {
  /** Winkel der Arme gegen das Lot (Zweibeiner), Standard 45 */ arms?: number;
  /** Länge gegen das Vorbild */ legs?: number; reach?: number;
  /** Glieder ohne Knochen, z. B. `frontL`, `armR`, `tail` */ missing?: string[];
  /** Glieder mit einem namenlosen Knochen in der Mitte */ unnamed?: string[]; /** Knochen umbenennen */ rename?: Record<string, string>;
}
export interface Posed { /** Lage je Punkt */ position: Float64Array; skeleton: Skeleton; /** Knochen je Punkt, `SLOTS` Paare */ skin: [number, number][][]; /** Gelenke des Spielskeletts in dieser Haltung */ joints: Map<string, Vec3> }

const MIXAMO: Record<string, string> = { hips: 'Hips', neck: 'Neck', head: 'Head', sh: 'Shoulder', arm: 'Arm', fore: 'ForeArm', hand: 'Hand', leg: 'UpLeg', shin: 'Leg', foot: 'Foot', toe: 'ToeBase' };

export function posed(m: FigureModel, geometry: THREE.BufferGeometry, o: RigProbe): Posed {
  const old = m.rig.pos.slice(), rig: Rig = Object.assign(Object.create(Object.getPrototypeOf(m.rig) as object) as Rig, m.rig, { pos: m.rig.pos.slice(), chains: m.rig.chains.map((c) => ({ ...c })) }), figure = { ...m, rig }, quad = rig.kind === 'quad', core = coreCount(rig.kind);
  const { names } = rig, at = (l: number[], i: number) => new THREE.Vector3(l[i * 3], l[i * 3 + 1], l[i * 3 + 2]); stretch();
  const S = new BoneState(rig), along = names.map((n) => (quad ? /^(front|back)[LR][UMF]$/.test(n) : /^(arm|fore|leg|shin)[LR]$/.test(n)) ? n : '');
  if (quad) solveQuad(S, quadStance(m.key, m.stance), figure.quad!); else stand();
  for (let i = core; i < S.n; i++) S.follow(i);

  // Punkte mit ihren Knochen bewegen, Glieder in ihrer Richtung strecken
  const P = geometry.getAttribute('position'), J = geometry.getAttribute('skinIndex'), W = geometry.getAttribute('skinWeight'), position = new Float64Array(P.count * 3), v = new THREE.Vector3(), d = new THREE.Vector3(), boneAt = (k: number, s: number) => rig.id(onItsSide(names[J.getComponent(k, s)]!, P.getX(k)));
  const axis = names.map((n, i) => (along[i] ? (quad ? new THREE.Vector3(0, -1, 0) : /^(arm|fore)/.test(n) ? new THREE.Vector3((n.endsWith('L') ? 1 : -1) * Math.sin(ARM_OUT), -Math.cos(ARM_OUT), 0) : new THREE.Vector3(0, -1, 0)) : null)), scale = names.map((_, i) => { if (!along[i]) return 1; const c = m.rig.parent.findIndex((p, j) => p === i && j < core); return c < 0 ? (o.legs ?? 1) : at(rig.pos, c).distanceTo(at(rig.pos, i)) / at(old, c).distanceTo(at(old, i)); });
  for (let k = 0; k < P.count; k++) {
    const sum = new THREE.Vector3();
    for (let s = 0; s < 4; s++) { const w = W.getComponent(k, s); if (!w) continue; const b = boneAt(k, s); v.fromBufferAttribute(P, k).sub(at(old, b)); if (axis[b]) v.addScaledVector(axis[b]!, v.dot(axis[b]!) * (scale[b]! - 1)); sum.addScaledVector(d.copy(v).applyQuaternion(S.q[b]!).add(S.p[b]!), w); }
    sum.toArray(position, k * 3);
  }

  // Skelett nach Art des Generators
  const sk = { names: [] as string[], parent: [] as number[], pos: [] as number[] }, add = (name: string, parent: number, p: THREE.Vector3) => { sk.names.push(o.rename?.[name] ?? name); sk.parent.push(parent); sk.pos.push(...p.toArray()); return sk.names.length - 1; };
  const pre = quad ? 'tripo::' : 'mixamorig:', J1 = (n: string) => S.p[rig.id(n)]!, end = quad ? 2 : 1, a = J1('hips'), z = J1('neck'), spineCount = quad ? 5 : 4, spine: number[] = [], root = add(quad ? pre + 'Root' : pre + 'Hips', -1, a);
  if (!quad) spine.push(root); for (let i = quad ? 0 : 1; i < spineCount; i++) spine.push(add(quad ? `${pre}Spine_${i}` : `${pre}Spine${i > 1 ? i - 1 : ''}`, spine[spine.length - 1] ?? root, trunkPoint(i / spineCount)));
  const heads = (quad ? ['neck', 'neck2', 'head'] : ['neck', 'head']).reduce<number[]>((l, b, i) => [...l, add(quad ? `${pre}Head_${i}` : pre + MIXAMO[b], l[l.length - 1] ?? spine[spine.length - 1]!, J1(b))], []);
  /** Spielknochen → Knochen der GLB; der zweite Wert teilt ein Glied an einer Stelle seiner Länge */
  const to = new Map<string, { bones: number[]; cuts: number[] }>(); const gone = (n: string) => (o.missing ?? []).includes(n);
  (quad ? ['neck', 'neck2', 'head'] : ['neck', 'head']).forEach((b, i) => to.set(b, { bones: [heads[i]!], cuts: [] }));
  if (quad) for (const [k, front] of [[0, 'front'], [1, 'back']] as const) for (const s of ['L', 'R'] as const) {
    if (gone(front + s)) continue; const n = `${pre}${k}_${s === 'L' ? 'Left' : 'Right'}_Limb_`, [u, h, f] = ['U', 'M', 'F'].map((p) => rig.id(front + s + p)) as [number, number, number], hoof = figure.quad!.spec[front][2];
    const j0 = add(n + 0, k ? root : spine[3]!, S.p[u]!), j1 = add(n + 1, j0, S.p[h]!); let up = j1; const mid = o.unnamed?.includes(front + s) ? (up = add(`bone_${sk.names.length}`, j1, S.p[h]!.clone().lerp(S.p[f]!, 0.5))) : -1;
    const j2 = add(n + 2, up, S.p[f]!), j3 = add(n + 3, j2, S.p[f]!.clone().add(new THREE.Vector3(0, -hoof * 0.7, 0).applyQuaternion(S.q[f]!)));
    to.set(front + s + 'U', { bones: [j0], cuts: [] }); to.set(front + s + 'M', mid < 0 ? { bones: [j1], cuts: [] } : { bones: [j1, mid], cuts: [0.5] }); to.set(front + s + 'F', { bones: [j2, j3], cuts: [0.7] });
  }
  else for (const s of ['L', 'R'] as const) for (const [limb, from] of [[['sh', 'arm', 'fore', 'hand'], spine[spine.length - 1]!], [['leg', 'shin', 'foot', 'toe'], root]] as const) {
    if (gone(limb[1] === 'arm' ? 'arm' + s : 'leg' + s)) continue; let up: number = from;
    for (const b of limb) { up = add(pre + (s === 'L' ? 'Left' : 'Right') + MIXAMO[b], up, J1(b + s)); const e = { bones: [up], cuts: [] as number[] }; to.set(b + s, e); if ((b === 'fore' && o.unnamed?.includes('arm' + s)) || (b === 'shin' && o.unnamed?.includes('leg' + s))) { up = add(`bone_${sk.names.length}`, up, J1(b + s).clone().lerp(J1((b === 'fore' ? 'hand' : 'foot') + s), 0.5)); e.bones.push(up); e.cuts.push(0.5); } }
  }
  if (rig.has('tail0') && !gone('tail')) { let up = root; for (let i = 0; rig.has('tail' + i); i++) { up = add(`${pre}Tail_${i}`, up, J1('tail' + i)); to.set('tail' + i, { bones: [up], cuts: [] }); } }

  const skin = Array.from({ length: P.count }, (_, k) => {
    const list: [number, number][] = []; v.fromArray(position, k * 3);
    for (let s = 0; s < 4; s++) {
      const w = W.getComponent(k, s); if (!w) continue; let b = boneAt(k, s); while (!to.has(names[b]!) && !/^(hips|spine|chest)$/.test(names[b]!)) b = rig.parent[b]!;
      const e = to.get(names[b]!); if (!e) { list.push(...onSpine(v).map(([j, x]): [number, number] => [j, x * w])); continue; }
      const t = e.cuts.length ? at([v.x, v.y, v.z], 0).sub(S.p[b]!).applyQuaternion(S.q[b]!.clone().invert()).dot(axis[b]!) / lengthOf(b) : 0; let part = 0; while (part < e.cuts.length && t > e.cuts[part]!) part++; list.push([e.bones[part]!, w]);
    }
    return strongest(list).slice(0, SLOTS);
  });
  return { position, skin, skeleton: { names: sk.names, parent: sk.parent, pos: Float64Array.from(sk.pos) }, joints: new Map(names.map((n, i) => [n, S.p[i]!.toArray() as Vec3])) };

  function lengthOf(b: number) { const c = rig.parent.findIndex((p, j) => p === b && j < core); return c >= 0 ? at(rig.pos, c).distanceTo(at(rig.pos, b)) : figure.quad!.spec[names[b]!.startsWith('front') ? 'front' : 'back'][2]; }
  function trunkPoint(t: number) { return a.clone().lerp(z, t); }
  /** Anteile an den Rückenknochen nach der Lage entlang des Rumpfs */
  function onSpine(p: THREE.Vector3): [number, number][] {
    const k = end, t = ((p.getComponent(k) - a.getComponent(k)) / (z.getComponent(k) - a.getComponent(k))) * spineCount - 0.5, i = Math.max(0, Math.min(spineCount - 1, Math.floor(t))), f = Math.max(0, Math.min(1, t - i)); return i === spineCount - 1 || !f ? [[spine[i]!, 1]] : [[spine[i]!, 1 - f], [spine[i + 1]!, f]];
  }
  /** Beine und Arme verlängern; der Rumpf hebt sich mit */
  function stretch() {
    const legs = o.legs ?? 1, reach = o.reach ?? 1; if (legs === 1 && reach === 1) return;
    const hip = quad ? Math.min(at(old, rig.id('frontLU')).y, at(old, rig.id('backLU')).y) : at(old, rig.id('legL')).y, bones: string[] = ['hips'], pos: number[] = at(old, 0).add(new THREE.Vector3(0, hip * (legs - 1), 0)).toArray(); if (!quad) pos[1] = hip * legs;
    const place = (n: string, k: number) => { const i = rig.id(n), p = rig.parent[i]!, q = bones.indexOf(names[p]!), base = q >= 0 ? new THREE.Vector3().fromArray(pos, q * 3) : at(old, p).add(new THREE.Vector3(0, pos[1]! - at(old, 0).y, 0)); bones.push(n); pos.push(...base.add(at(old, i).sub(at(old, p)).multiplyScalar(k)).toArray()); };
    for (const s of ['L', 'R']) { if (quad) for (const f of ['front', 'back']) { place(f + s + 'U', 1); place(f + s + 'M', legs); place(f + s + 'F', legs); } else { place('arm' + s, 1); place('fore' + s, reach); place('hand' + s, reach); place('leg' + s, 1); place('shin' + s, legs); place('foot' + s, legs); } }
    fitModel(figure, { bones, pos, ...(quad ? { hoof: [m.quad!.spec.front[2] * legs, m.quad!.spec.back[2] * legs] as [number, number] } : {}) });
  }
  /** Zweibeiner: aufrecht, Arme abgespreizt, Beine leicht auseinander */
  function stand() {
    const turn = new THREE.Quaternion(), out = new THREE.Vector3(0, 0, 1); for (let i = 1; i < core; i++) { S.follow(i); const n = names[i]!, side = n.endsWith('L') ? 1 : -1; const by = /^arm[LR]$/.test(n) ? ((o.arms ?? 45) * Math.PI) / 180 - ARM_OUT : /^leg[LR]$/.test(n) ? 0.07 : /^foot[LR]$/.test(n) ? -0.07 : 0; if (by) S.q[i]!.multiply(turn.setFromAxisAngle(out, by * side)); }
    const lift = at(rig.pos, B.footL).y - S.p[B.footL]!.y; for (const p of S.p.slice(0, core)) p.y += lift;
  }
}
