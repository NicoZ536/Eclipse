/**
 * Clips auf dem Skelett: rechnet die fertig gelöste Haltung einer Figur in örtliche Drehungen um, legt Spuren darüber und setzt sie wieder zusammen.
 * Jeder Knochen hängt danach wieder starr an seinem Elternknochen, darum kann kein Glied abreißen. Stoff und Haar rechnen erst im Anschluss.
 */
import * as THREE from 'three';
import type { BoneState } from '../../render/figures/anim/biped';
import { PROPS, type ClipDoc, type Track } from '../shape/clips';
import { valuesAt } from '../shape/keys';

const DEG = Math.PI / 180, e = new THREE.Euler(), q = new THREE.Quaternion(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), v = new THREE.Vector3(), a = new THREE.Vector3(), upper = new THREE.Vector3(), lower = new THREE.Vector3(), whole = new THREE.Vector3(), aim = new THREE.Vector3(), axis = new THREE.Vector3(), bent = new THREE.Vector3(), tip = new THREE.Vector3(), ONE = new THREE.Quaternion(), buf: number[] = [];
/** Reihenfolge wie im Spiel: erst Gier, dann Nick, dann Roll */ export const ORDER = 'YXZ' as const;
export const turnOf = (x: number, y: number, z: number, out: THREE.Quaternion) => out.setFromEuler(e.set(x * DEG, y * DEG, z * DEG, ORDER));

/** Haltung in örtlichen Werten: Drehung, Lage und Maßstab jedes Knochens gegen seinen Elternknochen */
export class Local {
  readonly q: THREE.Quaternion[]; readonly p: THREE.Vector3[]; readonly s: Float32Array; /** Ruhelage gegen den Elternknochen */ readonly rel: THREE.Vector3[]; /** Knochen, die sich in diesem Bild ändern (samt allem, was daran hängt) */ readonly hot: Uint8Array;
  constructor(readonly S: BoneState) { const r = S.rig; this.q = S.q.map(() => new THREE.Quaternion()); this.p = S.p.map(() => new THREE.Vector3()); this.s = new Float32Array(S.n).fill(1); this.hot = new Uint8Array(S.n); this.rel = S.rest.map((x, i) => { const up = r.parent[i]!; return up < 0 ? x.clone() : x.clone().sub(S.rest[up]!); }); }
  /** liest die gelöste Haltung ein */
  read() { const { S } = this, up = S.rig.parent; this.hot.fill(0); for (let i = 0; i < S.n; i++) { const j = up[i]!; if (j < 0) { this.q[i]!.copy(S.q[i]!); this.p[i]!.copy(S.p[i]!); this.s[i] = S.s[i]!; continue; } q.copy(S.q[j]!).invert(); this.q[i]!.copy(q).multiply(S.q[i]!); const k = S.s[j]! || 1e-6; this.p[i]!.copy(S.p[i]!).sub(S.p[j]!).applyQuaternion(q).divideScalar(k); this.s[i] = S.s[i]! / k; } }
  /** setzt sie wieder zusammen; nur, was sich geändert hat */
  write() { const { S, hot } = this, up = S.rig.parent; for (let i = 0; i < S.n; i++) { const j = up[i]!; if (j >= 0 && hot[j]) hot[i] = 1; if (hot[i]) this.join(i, j); } }
  private join(i: number, j: number) { const { S } = this; if (j < 0) { S.q[i]!.copy(this.q[i]!); S.p[i]!.copy(this.p[i]!); S.s[i] = this.s[i]!; return; } S.q[i]!.copy(S.q[j]!).multiply(this.q[i]!); S.p[i]!.copy(this.p[i]!).multiplyScalar(S.s[j]!).applyQuaternion(S.q[j]!).add(S.p[j]!); S.s[i] = S.s[j]! * this.s[i]!; }
}

/** Legt eine Spur mit Gewicht `w` auf die örtliche Haltung. `full`: Der Wert gilt selbst, sonst ist er eine Abweichung. */
export function lay(L: Local, t: Track, at: number, w: number, full: boolean): void {
  const roots = L.S.rig.parent, k = t.bone ? L.S.rig.index.get(t.bone) : -1; if (k === undefined || !t.keys.length || w <= 0) return; const x = valuesAt(t.keys, at, PROPS[t.prop].n, buf);
  if (k < 0) { for (let i = 0; i < roots.length; i++) if (roots[i]! < 0) { L.hot[i] = 1; if (t.prop === 'rot') { turnOf(x[0]! * w, x[1]! * w, x[2]! * w, q); L.q[i]!.premultiply(q); L.p[i]!.applyQuaternion(q); } else if (t.prop === 'pos') L.p[i]!.add(v.set(x[0]! * w, x[1]! * w, x[2]! * w)); else if (t.prop === 'scale') { const s = 1 + (Math.max(0, x[0]!) - 1) * w; L.s[i] = L.s[i]! * s; L.p[i]!.multiplyScalar(s); } } return; }
  L.hot[k] = 1; if (t.prop === 'rot') { turnOf(x[0]!, x[1]!, x[2]!, q); if (full) L.q[k]!.slerp(q, w); else L.q[k]!.multiply(w < 1 ? qa.copy(ONE).slerp(q, w) : q); }
  else if (t.prop === 'pos') { if (full) L.p[k]!.lerp(v.copy(L.rel[k]!).add(a.set(x[0]!, x[1]!, x[2]!)), w); else L.p[k]!.add(v.set(x[0]! * w, x[1]! * w, x[2]! * w)); }
  else if (t.prop === 'scale') { const s = Math.max(0.001, x[0]!); L.s[k] = full ? L.s[k]! + (s - L.s[k]!) * w : L.s[k]! * (1 + (s - 1) * w); }
}

/** Gelenkkette zu einem Endknochen (Hand, Fuß): Oberes und unteres Glied; null, wenn dort keine sitzt */
export function limbOf(S: BoneState, bone: string): { up: number; low: number; end: number } | null { const r = S.rig, end = r.index.get(bone); if (end === undefined) return null; const low = r.parent[end]!, up = low < 0 ? -1 : r.parent[low]!; return up < 0 || r.parent[up]! < 0 ? null : { up, low, end }; }
/**
 * Führt das Ende einer Kette zu `target` (Modellraum), indem beide Glieder sich drehen; die Beugeebene bleibt. Außer Reichweite streckt sie sich, ohne länger zu werden.
 * `hold`: Der Endknochen behält seine Drehung im Raum (ein Fuß bleibt flach stehen).
 */
export function reach(L: Local, bone: string, target: THREE.Vector3, hold: THREE.Quaternion | null): boolean {
  const { S } = L, k = limbOf(S, bone); if (!k) return false; const { up, low, end } = k, root = S.p[up]!; upper.copy(S.p[low]!).sub(root); whole.copy(S.p[end]!).sub(root); lower.copy(S.p[end]!).sub(S.p[low]!); aim.copy(target).sub(root);
  const l1 = upper.length(), l2 = lower.length(); if (l1 < 1e-5 || l2 < 1e-5 || aim.lengthSq() < 1e-10 || whole.lengthSq() < 1e-10) return false; const far = Math.min((l1 + l2) * 0.9995, Math.max(Math.abs(l1 - l2) + 1e-3, aim.length())); aim.normalize();
  // Achse der Beugung aus der jetzigen Haltung; ein gestrecktes Glied beugt sich am Knie nach vorn, am Ellbogen nach hinten
  axis.crossVectors(whole, upper); if (axis.lengthSq() < 1e-8) { axis.crossVectors(whole, v.set(0, 0, /hand/i.test(bone) ? -1 : 1)); if (axis.lengthSq() < 1e-8) axis.set(1, 0, 0); } axis.normalize();
  // 1. die ganze Kette aufs Ziel drehen, 2. im Dreieck beugen, 3. das untere Glied nachführen
  qa.setFromUnitVectors(whole.normalize(), aim); axis.applyQuaternion(qa); axis.addScaledVector(aim, -axis.dot(aim)).normalize(); const angle = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + far * far - l2 * l2) / (2 * l1 * far))));
  bent.copy(aim).applyAxisAngle(axis, angle); qa.premultiply(q.setFromUnitVectors(upper.normalize().applyQuaternion(qa), bent)); tip.copy(aim).multiplyScalar(far).addScaledVector(bent, -l1).normalize(); qb.setFromUnitVectors(lower.normalize().applyQuaternion(qa), tip).multiply(qa);
  const newUp = qa.multiply(S.q[up]!), newLow = qc.copy(qb).multiply(S.q[low]!), newEnd = hold ?? qb.multiply(S.q[end]!); L.q[end]!.copy(q.copy(newLow).invert()).multiply(newEnd); L.q[low]!.copy(q.copy(newUp).invert()).multiply(newLow); L.q[up]!.copy(q.copy(S.q[S.rig.parent[up]!]!).invert()).multiply(newUp);
  L.hot[up] = L.hot[low] = L.hot[end] = 1; L.write(); return true;
}

/** Wendet einen Clip an. `at` in der Zeit des Clips, `w` = Gewicht 0..1. `stop`: meldet die Haltung in `L`, ehe diese Ebene darüberkommt */
export function pose(L: Local, doc: ClipDoc, at: number, w: number, stop?: { layer: string; look(): void }): void {
  w *= doc.weight ?? 1; if (w <= 0 && !stop) return; const { S } = L; L.read(); const pins = doc.pin.flatMap((p) => { const i = S.rig.index.get(p); return i === undefined ? [] : [{ p, at: S.p[i]!.clone(), q: S.q[i]!.clone() }]; });
  for (const t of doc.tracks) if (!t.mute && (t.prop === 'rot' || t.prop === 'pos' || t.prop === 'scale')) lay(L, t, at, w, doc.mode === 'full' && t.bone !== '');
  for (const x of doc.layers ?? []) { if (stop?.layer === x.id) stop.look(); if (!x.mute && x.weight > 0) for (const t of x.tracks) if (!t.mute && (t.prop === 'rot' || t.prop === 'pos' || t.prop === 'scale')) lay(L, t, at, w * x.weight, false); } L.write(); for (const p of pins) reach(L, p.p, p.at, p.q);
}
