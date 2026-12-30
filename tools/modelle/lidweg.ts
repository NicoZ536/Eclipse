/**
 * Weg gezeichneter Lider: Ein gerader Weg muss halb offen vor der gewölbten Iris bleiben und steht geschlossen dann im Profil vor dem Gesicht. Deshalb sinkt das Lid zum Schluss an das Auge zurück.
 * Gesucht sind Vorschub und Rücksinken (`Rig.lidWay`), bei denen das Lid geschlossen und halb offen so eng wie möglich anliegt und doch in jedem Lidschlag vor Iris, Augenweiß und Haut bleibt.
 */
import { Quaternion, Vector3 } from 'three';
import type { ExtraCtx } from '../../src/render/figures/model';
import type { Rig } from '../../src/render/figures/core/rig';
import { setMien, type Mien } from '../../src/render/figures/parts/fineface';
import type { MeshData } from '../../src/render/imported/format';

/** Weg des Lidknochens (`OPEN` in fineface.ts) und kleinster Abstand des Lids vor Iris, Weiß und Haut, in Kopfhöhen */
const WAY = 0.11, GAP = 0.0016;
const BLINKS = [0.25, 0.5, 0.75, 1];
type P3 = [number, number, number];
/** Eine Stelle, an der das Lid vor etwas liegt: Abstand ohne Vorschub, Stand des Lidschlags, Anteil am Lidknochen */
export interface Spot { gap: number; shut: number; share: number }

/** Alle Stellen einer Datei; leer, wenn sie kein gezeichnetes Lid hat */
export function spotsOf(d: MeshData, rig: Rig): Spot[] {
  const bones = d.bones ?? [], lid = bones.indexOf('x_lid'), gaze = bones.indexOf('x_gaze'), H = rig.body.head; if (lid < 0 || gaze < 0) return [];
  const share = (v: number, bone: number) => { let sum = 0; for (let k = 0; k < 4; k++) if (d.skinIndex[v * 4 + k] === bone) sum += d.skinWeight[v * 4 + k]!; return sum; };
  const seat = rig.at('head').map((x, k) => x - d.rest![bones.indexOf('head') * 3 + k]!), at = (v: number): P3 => [0, 1, 2].map((k) => d.position[v * 3 + k]! + seat[k]!) as P3;
  const T = d.lists[0], tris = Array.from({ length: T.length / 3 }, (_, t) => [T[t * 3]!, T[t * 3 + 1]!, T[t * 3 + 2]!] as const);
  const lids = tris.filter((t) => t.some((v) => share(v, lid) > 0.05)), iris = tris.filter((t) => t.some((v) => share(v, gaze) > 0.1)); if (!lids.length || !iris.length) return [];
  const mids = iris.map((t) => at(t[0])), near = (v: number, r: number) => { const p = at(v); return mids.some((m) => Math.abs(m[0] - p[0]) < r * H && Math.abs(m[1] - p[1]) < r * H && Math.abs(m[2] - p[2]) < 0.12 * H); };
  const still = tris.filter((t) => !lids.includes(t) && !iris.includes(t) && t.every((v) => d.normal[v * 3 + 2]! > 0.1 && near(v, 0.2)));
  const names = [...new Set([...lids, ...iris].flat())], rest = rig.names.map((n) => new Vector3(...rig.at(n))), was = rig.lidWay, out: Spot[] = []; rig.lidWay = [0, 0];
  const pose = (mien: Mien) => {
    const p = rest.map((v) => v.clone()), q = rest.map(() => new Quaternion()), v = new Vector3(), spots = new Map<number, P3>(); setMien({ S: { p, q }, rig } as unknown as ExtraCtx, mien);
    for (const i of names) { const sum = new Vector3(); for (let k = 0; k < 4; k++) { const w = d.skinWeight[i * 4 + k]!, b = rig.id(bones[d.skinIndex[i * 4 + k]!]!); if (w) sum.addScaledVector(v.set(...at(i)).sub(rest[b]!).applyQuaternion(q[b]!).add(p[b]!), w); } spots.set(i, [sum.x, sum.y, sum.z]); }
    return (i: number) => spots.get(i) ?? at(i);
  };
  /** vorderste Stelle der Dreiecke bei x, y samt Anteil am Lidknochen */
  const front = (list: readonly (readonly [number, number, number])[], where: (v: number) => P3, x: number, y: number) => {
    let z = -Infinity, w = 0;
    for (const t of list) {
      const [a, b, c] = t.map(where) as [P3, P3, P3], D = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(D) < 1e-12) continue;
      const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / D, s = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / D, r = 1 - u - s; if (u < -1e-6 || s < -1e-6 || r < -1e-6) continue;
      const deep = u * a[2] + s * b[2] + r * c[2]; if (deep > z) { z = deep; w = u * share(t[0], lid) + s * share(t[1], lid) + r * share(t[2], lid); }
    }
    return { z, w };
  };
  try {
    for (const shut of BLINKS) for (const look of [-0.55, 0, 0.55]) {
      const where = pose({ lids: shut, look: [look, 0] }), add = ([x, y, z]: P3) => { const hit = front(lids, where, x, y); if (hit.z > -Infinity) out.push({ gap: (hit.z - z) / H, shut, share: hit.w }); };
      for (const t of iris) { const c = t.map(where) as [P3, P3, P3]; c.forEach(add); add([0, 1, 2].map((k) => (c[0][k]! + c[1][k]! + c[2][k]!) / 3) as P3); }
      if (look) continue; // Weiß und Haut stehen still
      for (const v of new Set(lids.flat())) { if (share(v, lid) < 0.3) continue; const [x, y, z] = where(v), hit = front(still, where, x, y); if (hit.z > -Infinity) out.push({ gap: (z - hit.z) / H, shut, share: share(v, lid) }); }
      for (const v of new Set(still.flat())) add(at(v)); // Augenweiß und Buckel der Haut
    }
  } finally { if (was) rig.lidWay = was; else delete rig.lidWay; }
  return out;
}

/** Senkt den oberen Rand des Lids und den Außenrand der Augenfassung in die Haut (`DEEP` m), sonst sieht man von der Seite durch den Spalt zu Braue und Nase. Liefert die Zahl der bewegten Orte */
export function seatFold(d: MeshData, /** Anteil des Wegs für die Falte: Über einer weit vorstehenden Iris muss sie höher bleiben */ part = 1): number {
  const DEEP = 0.0006, MOST = 0.02, bones = d.bones ?? [], lid = bones.indexOf('x_lid'); if (lid < 0) return 0;
  const P = d.position, share = (v: number) => { let sum = 0; for (let k = 0; k < 4; k++) if (d.skinIndex[v * 4 + k] === lid) sum += d.skinWeight[v * 4 + k]!; return sum; };
  const T = d.lists[0], tris = Array.from({ length: T.length / 3 }, (_, t) => [T[t * 3]!, T[t * 3 + 1]!, T[t * 3 + 2]!] as const), looks = new Set(tris.flat().filter((v) => share(v) > 0.05 && d.looks[d.look[v]!]!.stipple).map((v) => d.look[v]!));
  // Fassung: unbewegte Flächen im Ton der Wimpernkante; am Rand gehört jede Kante nur zu einem Dreieck
  const ink = new Set(tris.flat().filter((v) => share(v) > 0.05 && !looks.has(d.look[v]!)).map((v) => d.look[v]!)), sides = new Map<string, number[]>();
  const pale = new Set(d.looks.flatMap((l, i) => (!l.stipple && Math.min(...l.c) > 0.42 ? [i] : [])));
  const flap = tris.filter((t) => t.every((v) => looks.has(d.look[v]!)) && t.some((v) => share(v) > 0.05)), edge = new Set(flap.flat().filter((v) => share(v) < 0.02)), skin = tris.filter((t) => t.every((v) => !looks.has(d.look[v]!) && !ink.has(d.look[v]!) && !pale.has(d.look[v]!) && !bones[d.skinIndex[v * 4]!]!.startsWith('x_')));
  for (const t of tris) if (t.every((v) => ink.has(d.look[v]!) && share(v) < 0.001)) for (let q = 0; q < 3; q++) { const a = t[q]!, b = t[(q + 1) % 3]!, key = [d.place[a]!, d.place[b]!].sort((x, y) => x - y).join(), l = sides.get(key); if (l) l.push(-1); else sides.set(key, [a, b]); }
  const fold = new Set(edge); for (const l of sides.values()) if (l.length === 2) for (const v of l) edge.add(v);
  const goal = new Map<number, number>();
  for (const v of edge) {
    const x = P[v * 3]!, y = P[v * 3 + 1]!; let z = -Infinity;
    for (const [a, b, c] of skin.map((t) => t.map((q) => q * 3) as [number, number, number])) {
      const D = (P[b + 1]! - P[c + 1]!) * (P[a]! - P[c]!) + (P[c]! - P[b]!) * (P[a + 1]! - P[c + 1]!); if (Math.abs(D) < 1e-12) continue;
      const u = ((P[b + 1]! - P[c + 1]!) * (x - P[c]!) + (P[c]! - P[b]!) * (y - P[c + 1]!)) / D, s = ((P[c + 1]! - P[a + 1]!) * (x - P[c]!) + (P[a]! - P[c]!) * (y - P[c + 1]!)) / D; if (u < 0 || s < 0 || u + s > 1) continue;
      z = Math.max(z, u * P[a + 2]! + s * P[b + 2]! + (1 - u - s) * P[c + 2]!);
    }
    const over = P[v * 3 + 2]! - z + DEEP; if (over > 1e-4 && over < (fold.has(v) ? 0.008 : MOST)) goal.set(d.place[v]!, P[v * 3 + 2]! - over * (fold.has(v) ? part : 1));
  }
  for (let v = 0; v < d.n; v++) { const z = goal.get(d.place[v]!); if (z !== undefined) P[v * 3 + 2] = z; }
  return goal.size;
}

const push = ([lean, tuck]: readonly [number, number], s: Spot) => s.share * (lean * WAY * s.shut - tuck * s.shut * s.shut);
/** Kleinster Abstand je Stelle: `GAP`, wo das Lid bisher (Weg `now`) schon knapper lag, dieser */
export const needOf = (spots: readonly Spot[], now: readonly [number, number]) => spots.map((s) => Math.min(GAP, s.gap + push(now, s)));
/** Wie weit (Kopfhöhen) das Lid vorsteht, geschlossen und zur Hälfte gewichtet halb offen */
export const forward = ([lean, tuck]: readonly [number, number]) => lean * WAY - tuck + 0.5 * (lean * WAY * 0.5 - tuck * 0.25);
/** Engster Weg über alle Stellen, `null`, wenn keiner den nötigen Abstand hält */
export function bestWay(spots: readonly Spot[], need: readonly number[]): [number, number] | null {
  let way: [number, number] | null = null;
  for (let step = -60; step <= 200; step++) {
    const lean = step / 100; let tuck = 0.2;
    spots.forEach((s, i) => { const free = s.gap + s.share * lean * WAY * s.shut - need[i]! + 1e-7; if (s.share > 0.02) tuck = Math.min(tuck, free / (s.share * s.shut * s.shut)); else if (free < 0) tuck = -1; });
    if (tuck > -1e-5 && tuck < 0) tuck = 0; tuck = Math.floor(tuck * 1e4) / 1e4; if (tuck >= 0 && (!way || forward([lean, tuck]) < forward(way) - 1e-6)) way = [lean, tuck];
  }
  return way;
}
