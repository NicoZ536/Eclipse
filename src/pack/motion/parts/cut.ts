/**
 * Schneidet Teile aus dem Netz einer Figur und schließt die Stellen auf beiden Seiten. Das Ausgangsnetz bleibt unberührt.
 * Ränder entstehen nur dort, wo das Teil mit dem Körper verwachsen war; Löcher, die es bisher verdeckte, werden mit geschlossen.
 */
import * as THREE from 'three';
import type { Parted } from './find';

const NAMES = ['position', 'normal', 'color', 'hatchDir', 'aMat', 'skinIndex', 'skinWeight'] as const;
/** So nah (m) am Teil muss ein offenes Loch liegen, um zu ihm zu gehören */ const UNDER = 0.03, /** Schnittflächen sind etwas dunkler als die Haut daneben */ SHADE = 0.82;
export interface Cut { /** Körper ohne die Teile */ body: THREE.BufferGeometry; /** je Teilnummer ihr Netz, gebunden an die Knochen der Figur */ pieces: Map<number, THREE.BufferGeometry>; /** geschlossene Ränder, zum Prüfen */ caps: number }

/** Nummer des Teils je Dreieck der Umrisshülle: Sie hat eigene Punkte, darum zählt das nächste Hautdreieck am selben Knochen */
function hullOf(l: Parted, wanted: ReadonlySet<number>): Int16Array {
  const g = l.geometry, ix = g.index!.array, P = g.getAttribute('position').array, body = l.of.length * 3, n = (ix.length - body) / 3, out = new Int16Array(n).fill(-1); if (!n || !wanted.size) return out;
  const cell = 0.03, grid = new Map<number, number[]>(), key = (x: number, y: number, z: number) => (Math.floor(x / cell) + 512) * 1048576 + (Math.floor(y / cell) + 512) * 1024 + (Math.floor(z / cell) + 512), box = new THREE.Box3(), v = new THREE.Vector3();
  for (let t = 0; t < l.of.length; t++) if (wanted.has(l.of[t]!)) for (let k = 0; k < 3; k++) box.expandByPoint(v.fromArray(P as never, ix[t * 3 + k]! * 3)); box.expandByScalar(0.03); const c = [0, 0, 0], mid = (t: number) => { for (let k = 0; k < 3; k++) c[k] = (P[ix[t * 3]! * 3 + k]! + P[ix[t * 3 + 1]! * 3 + k]! + P[ix[t * 3 + 2]! * 3 + k]!) / 3; return c; };
  for (let t = 0; t < l.of.length; t++) for (let k = 0; k < 3; k++) { const q = ix[t * 3 + k]! * 3; v.set(P[q]!, P[q + 1]!, P[q + 2]!); if (!box.containsPoint(v)) continue; const id = key(v.x, v.y, v.z), a = grid.get(id); if (a) a.push(ix[t * 3 + k]!, t); else grid.set(id, [ix[t * 3 + k]!, t]); }
  for (let h = 0; h < n; h++) { const m = mid(l.of.length + h).slice(); if (!box.containsPoint(v.set(m[0]!, m[1]!, m[2]!))) continue; const votes = new Map<number, number>(); for (let k = 0; k < 3; k++) { const q = ix[body + h * 3 + k]! * 3, x = P[q]!, y = P[q + 1]!, z = P[q + 2]!; let best = 1e-3, who = -1; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let d = -1; d < 2; d++) for (const e = grid.get(key(x + a * cell, y + b * cell, z + d * cell)) ?? [], i = { n: 0 }; i.n < e.length; i.n += 2) { const p = e[i.n]! * 3, far = Math.hypot(P[p]! - x, P[p + 1]! - y, P[p + 2]! - z); if (far < best) { best = far; who = l.of[e[i.n + 1]!]!; } } votes.set(who, (votes.get(who) ?? 0) + 1); } const [w, k] = [...votes].sort((a, b) => b[1] - a[1])[0]!; if (k > 1 && wanted.has(w)) out[h] = w; }
  return out;
}

/** Offene Ränder einer Menge von Dreiecken als geschlossene Umläufe, so herum, dass eine Kappe die Fläche schließt */
function loopsOf(tris: readonly number[], ix: ArrayLike<number>, place: Int32Array, fits: (a: number, b: number) => boolean): number[][] {
  const E = 1 << 21, seen = new Map<number, number>(); for (const t of tris) for (let k = 0; k < 3; k++) { const a = ix[t * 3 + k]!, b = ix[t * 3 + ((k + 1) % 3)]!, key = place[a]! * E + place[b]!; seen.set(key, (seen.get(key) ?? 0) + 1); }
  const next = new Map<number, [vertex: number, to: number][]>(); let open = 0; for (const t of tris) for (let k = 0; k < 3; k++) { const a = ix[t * 3 + k]!, b = ix[t * 3 + ((k + 1) % 3)]!, pa = place[a]!, pb = place[b]!; if (pa === pb || seen.has(pb * E + pa) || !fits(a, b)) continue; const l = next.get(pb); if (l) l.push([b, pa]); else next.set(pb, [[b, pa]]); open++; }
  const out: number[][] = []; for (const from of [...next.keys()]) for (;;) {
    const l = next.get(from); if (!l?.length) break; const path: number[] = [], at = new Map<number, number>(); let p = from;
    for (let guard = 0; guard <= open; guard++) { const e = next.get(p); if (!e?.length) break; /* Berührt sich der Rand in einem Punkt, ist jede Schleife für sich ein Umlauf */ const was = at.get(p); if (was !== undefined) { const ring = path.splice(was); if (ring.length > 2) out.push(ring); for (const [q, i] of [...at]) if (i >= was) at.delete(q); } const [v, to] = e.pop()!; at.set(p, path.length); path.push(v); p = to; if (at.has(p) && at.get(p) === 0) break; }
    /* Läuft der Rand in einer Naht aus, die schon offen war, schließt ihn die gerade Verbindung */ if (path.length > 2) out.push(path);
  } return out;
}

interface Grown { pos: number[]; nor: number[]; col: number[]; hat: number[]; mat: number[]; bone: number[]; wei: number[]; idx: number[] }
/** Füllt einen Rand. Flache Ränder werden in ihrer Ebene in Dreiecke zerlegt, räumliche laufen in der Mitte zusammen. */
function cap(g: THREE.BufferGeometry, loop: readonly number[], out: Grown, base: number): void {
  const read = (name: string, w: number, v: number) => { const a = g.getAttribute(name).array; return Array.from({ length: w }, (_, k) => a[v * w + k]!); }, P = loop.map((v) => new THREE.Vector3(...(read('position', 3, v) as [number, number, number]))), n = new THREE.Vector3(), mid = new THREE.Vector3(); P.forEach((a, i) => { const b = P[(i + 1) % P.length]!; n.x += (a.y - b.y) * (a.z + b.z); n.y += (a.z - b.z) * (a.x + b.x); n.z += (a.x - b.x) * (a.y + b.y); mid.add(a); }); mid.divideScalar(P.length); if (n.lengthSq() < 1e-14) return; n.normalize();
  const x = new THREE.Vector3(Math.abs(n.x) < 0.8 ? 1 : 0, Math.abs(n.x) < 0.8 ? 0 : 1, 0).cross(n).normalize(), y = new THREE.Vector3().crossVectors(n, x), wide = Math.max(...P.map((p) => p.distanceTo(mid))), off = Math.max(...P.map((p) => Math.abs(p.clone().sub(mid).dot(n)))), flat = P.map((p) => { const d = p.clone().sub(mid); return new THREE.Vector2(d.dot(x), d.dot(y)); });
  // Rundet sich die Haut ringsum in dieselbe Richtung, übernimmt die Kappe ihre Wölbung; sonst ist sie eine ebene Schnittfläche
  const N = loop.map((v) => read('normal', 3, v)), soft = N.reduce((s, q) => s + q[0]! * n.x + q[1]! * n.y + q[2]! * n.z, 0) / N.length > 0.45, tint = [0, 0, 0]; for (const v of loop) read('color', 3, v).forEach((c, k) => { tint[k]! += (c / loop.length) * (soft ? 1 : SHADE); });
  const put = (p: THREE.Vector3, nor: readonly number[], v: number, uv: THREE.Vector2, bones?: { b: number[]; w: number[] }) => { out.pos.push(p.x, p.y, p.z); out.nor.push(...nor); out.col.push(...tint); out.hat.push(uv.x, uv.y, read('hatchDir', 3, v)[2]! % 100); const m = g.getAttribute('aMat').array; out.mat.push(m[v * 4]!, Math.min(255, m[v * 4 + 1]!), 0, m[v * 4 + 3]!); out.bone.push(...(bones?.b ?? read('skinIndex', 4, v))); out.wei.push(...(bones?.w ?? read('skinWeight', 4, v))); return base + out.pos.length / 3 - 1; };
  const rim = loop.map((v, i) => put(P[i]!, soft ? N[i]! : [n.x, n.y, n.z], v, flat[i]!)); let faces = off < wide * 0.3 ? THREE.ShapeUtils.triangulateShape(flat, []) : []; if (faces.length < loop.length - 2) faces = [];
  if (faces.length) { for (const [a, b, c] of faces as [number, number, number][]) { const turn = (flat[b]!.x - flat[a]!.x) * (flat[c]!.y - flat[a]!.y) - (flat[b]!.y - flat[a]!.y) * (flat[c]!.x - flat[a]!.x); out.idx.push(rim[a]!, rim[turn > 0 ? b : c]!, rim[turn > 0 ? c : b]!); } return; }
  const sum = new Map<number, number>(); for (const v of loop) { const b = read('skinIndex', 4, v); read('skinWeight', 4, v).forEach((w, k) => { if (w > 0) sum.set(b[k]!, (sum.get(b[k]!) ?? 0) + w); }); } const top = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4), all = top.reduce((s, [, w]) => s + w, 0), hub = put(mid, [n.x, n.y, n.z], loop[0]!, new THREE.Vector2(), { b: [0, 1, 2, 3].map((k) => top[k]?.[0] ?? 0), w: [0, 1, 2, 3].map((k) => (top[k]?.[1] ?? 0) / all) });
  for (let i = 0; i < rim.length; i++) out.idx.push(rim[i]!, rim[(i + 1) % rim.length]!, hub);
}

/** Netz aus Hautdreiecken, Kappen und Hülldreiecken mit genau den Punkten, die es braucht */
function build(g: THREE.BufferGeometry, tris: readonly number[], hull: readonly number[], loops: readonly number[][]): THREE.BufferGeometry {
  const ix = g.index!.array, map = new Int32Array(g.getAttribute('position').count).fill(-1), from: number[] = [], idx: number[] = [], take = (t: number) => { for (let k = 0; k < 3; k++) { const v = ix[t * 3 + k]!; if (map[v]! < 0) { map[v] = from.length; from.push(v); } idx.push(map[v]!); } }; for (const t of tris) take(t); const skin = idx.length; const tail: number[] = []; for (const t of hull) { const at = idx.length; take(t); tail.push(...idx.splice(at)); }
  const add: Grown = { pos: [], nor: [], col: [], hat: [], mat: [], bone: [], wei: [], idx: [] }; for (const l of loops) cap(g, l, add, from.length); const n = from.length, extra = add.pos.length / 3, out = new THREE.BufferGeometry(), more: Record<(typeof NAMES)[number], number[]> = { position: add.pos, normal: add.nor, color: add.col, hatchDir: add.hat, aMat: add.mat, skinIndex: add.bone, skinWeight: add.wei };
  for (const name of NAMES) { const a = g.getAttribute(name) as THREE.BufferAttribute, w = a.itemSize, src = a.array, arr = new (src.constructor as new (n: number) => Float32Array)((n + extra) * w); for (let i = 0; i < n; i++) for (let k = 0; k < w; k++) arr[i * w + k] = src[from[i]! * w + k]!; arr.set(more[name], n * w); out.setAttribute(name, new THREE.BufferAttribute(arr, w, a.normalized)); }
  const all = [...idx, ...add.idx, ...tail]; out.setIndex(new THREE.BufferAttribute(n + extra > 65535 ? new Uint32Array(all) : new Uint16Array(all), 1)); out.userData.body = skin + add.idx.length; return out;
}

/** Löst die Teile mit diesen Nummern heraus. */
export function cutOut(l: Parted, wanted: readonly number[]): Cut {
  const g = l.geometry, ix = g.index!.array, P = g.getAttribute('position').array, set = new Set(wanted), hull = hullOf(l, set), lists = new Map<number, number[]>([[-1, []], ...wanted.map((w): [number, number[]] => [w, []])]), hulls = new Map<number, number[]>([[-1, []], ...wanted.map((w): [number, number[]] => [w, []])]); for (let t = 0; t < l.of.length; t++) lists.get(set.has(l.of[t]!) ? l.of[t]! : -1)!.push(t); hull.forEach((w, h) => hulls.get(w)!.push(l.of.length + h));
  // Offen war schon vorher, was in keinem Nachbardreieck eine Gegenkante hat
  const E = 1 << 21, whole = new Set<number>(); for (let t = 0; t < l.of.length; t++) for (let k = 0; k < 3; k++) whole.add(l.place[ix[t * 3 + k]!]! * E + l.place[ix[t * 3 + ((k + 1) % 3)]!]!); const fresh = (a: number, b: number) => whole.has(l.place[b]! * E + l.place[a]!), boxes = wanted.map((w) => l.parts[w]!), under = (v: number) => boxes.some((b) => [0, 1, 2].every((k) => P[v * 3 + k]! > b.lo[k]! - UNDER && P[v * 3 + k]! < b.hi[k]! + UNDER));
  let caps = 0; const make = (w: number, fits: (a: number, b: number) => boolean) => { const loops = loopsOf(lists.get(w)!, ix, l.place, fits); caps += loops.length; return build(g, lists.get(w)!, hulls.get(w)!, loops); };
  const pieces = new Map(wanted.map((w) => [w, make(w, fresh)] as const)); return { body: make(-1, (a, b) => fresh(a, b) || (under(a) && under(b))), pieces, caps };
}
