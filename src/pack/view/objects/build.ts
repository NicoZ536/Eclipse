/** Aus dem Rezept eines Gegenstands wird sein Netz: Vorlage, Arbeitsschritte, Gestalt, Aussehen, Lage. */
import * as THREE from 'three';
import type { Theme } from '../../../render/environment/theme';
import { Geo, SURF, washColor } from '../../../render/geo/Geo';
import { Kit } from '../../../render/props/kit';
import { MOVE } from '../../../render/core/move';
import { type Lamp, type MoveKey, type Noise, type ObjectDoc, type PartDoc, type PartLook, type PartMove, type V3, still, unpack } from '../../shape/objects';
import { Body, bendMesh } from './body';
import { type M34, type Mesh, ONE, SURF_STEP, airy, boxOf, cloneMesh, emptyMesh, faces, inverse, joinMesh, layMatrix, moveKind, moveMesh, mul, pickMesh, points, through } from './mesh';

/** Liefert die unveränderte Vorlage; null = noch nicht geladen. `own` = genau die Fassung, an der bearbeitet wurde */
export type SourceOf = (from: string, theme: Theme, ink?: readonly number[][], own?: boolean) => Mesh | null;

/** Liest ein Netz des Spiels in die Einheiten der Grafikkarte */
export function readGeometry(g: THREE.BufferGeometry): Mesh {
  const p = g.getAttribute('position'), n = p.count, idx = g.index, out = emptyMesh(n, (idx?.count ?? n) / 3), read = (name: string, to: Float32Array, w: number, k = 1) => { const a = g.getAttribute(name); if (!a) return; for (let i = 0; i < n; i++) for (let c = 0; c < w; c++) to[i * w + c] = a.getComponent(i, c) * k; };
  read('position', out.pos, 3); read('normal', out.nor, 3); read('aCol', out.col, 4); read('aMat', out.mat, 4); read('aMove', out.mov, 4); read('aUv', out.uv, 2, 32); for (let i = 0; i < out.idx.length; i++) out.idx[i] = idx ? idx.getX(i) : i; return out;
}
/** Netz mit den gewohnten Feldern (render/geo/Geo, `build`) */
export function toGeometry(m: Mesh): THREE.BufferGeometry {
  const n = points(m), g = new THREE.BufferGeometry(), nr = new Int8Array(n * 4), bytes = (a: Float32Array) => { const o = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) o[i] = Math.round(Math.min(1, Math.max(0, a[i]!)) * 255); return o; }, uv = new Int16Array(n * 2);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) nr[i * 4 + k] = Math.round(m.nor[i * 3 + k]! * 127); for (let k = 0; k < 2; k++) uv[i * 2 + k] = Math.max(-32767, Math.min(32767, Math.round((m.uv[i * 2 + k]! / 32) * 32767))); }
  g.setAttribute('position', new THREE.BufferAttribute(m.pos.slice(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 4, true)); g.setAttribute('aCol', new THREE.BufferAttribute(bytes(m.col), 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(bytes(m.mat), 4, true)); g.setAttribute('aMove', new THREE.BufferAttribute(bytes(m.mov), 4, true)); g.setAttribute('aUv', new THREE.BufferAttribute(uv, 2, true));
  g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(m.idx) : new Uint16Array(m.idx), 1)); g.computeBoundingSphere(); const b = boxOf(m); g.boundingBox = b.min[0] <= b.max[0] ? new THREE.Box3(new THREE.Vector3(...b.min), new THREE.Vector3(...b.max)) : new THREE.Box3(new THREE.Vector3(), new THREE.Vector3()); if (!n) g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.01); return g;
}

// ---------------------------------------------------------------- Gestalt und Aussehen
export function paintMesh(m: Mesh, l: PartLook): Mesh {
  m = cloneMesh(m); const n = points(m); let sum = 0, many = 0; const light = (i: number) => m.col[i * 4]! ** 2 * 0.3 + m.col[i * 4 + 1]! ** 2 * 0.55 + m.col[i * 4 + 2]! ** 2 * 0.15; for (let i = 0; i < n; i++) if (!airy(moveKind(m, i))) { sum += light(i); many++; }
  const mean = sum / (many || 1) || 1, c = l.color ? washColor(l.color, true) : null, mix = l.mix ?? 1, glowing = l.glow !== undefined && l.color ? new THREE.Color(l.color).toArray() : null;
  for (let i = 0; i < n; i++) {
    if (c) { const f = Math.min(1.25, Math.max(0.75, light(i) / mean)), t = (l.glow ?? 0) > 0.5 && glowing ? glowing : c; for (let k = 0; k < 3; k++) m.col[i * 4 + k] = Math.min(1, Math.sqrt(m.col[i * 4 + k]! ** 2 * (1 - mix) + t[k]! * f * mix)); if (mix > 0.5) m.tone[i] = 0; }
    if (l.shade !== undefined) m.col[i * 4 + 3] = Math.min(1, m.col[i * 4 + 3]! * l.shade); if (l.glow !== undefined) { m.mat[i * 4] = l.glow; if (l.glow > 0.5) m.col[i * 4 + 3] = 0.8; m.tone[i] = 0; } if (l.gloss !== undefined) m.mat[i * 4 + 3] = l.gloss * 0.88;
    if (l.stuff && !airy(moveKind(m, i))) { m.mat[i * 4 + 2] = SURF[l.stuff] * SURF_STEP; if (l.stuff !== 'foliage' && l.stuff !== 'leaf') m.mat[i * 4 + 1] = 0; if (l.gloss === undefined) m.mat[i * 4 + 3] = l.stuff === 'metal' ? 0.6 : 0; }
  }
  return m;
}
/** Bildkoordinaten eines aufgelegten Bilds, je Punkt zwei Werte */
export function pictureUv(m: Mesh, p: NonNullable<PartLook['picture']>): Float32Array {
  const b = boxOf(m), out = new Float32Array(points(m) * 2), s = b.max.map((x, k) => Math.max(1e-4, x - b.min[k]!)) as V3; for (let i = 0; i < points(m); i++) {
    const q = [0, 1, 2].map((k) => m.pos[i * 3 + k]! - b.min[k]!) as V3, n = m.nor.subarray(i * 3, i * 3 + 3), side = p.side === 'top' ? 1 : p.side === 'front' ? 2 : Math.abs(n[1]!) > Math.abs(n[0]!) && Math.abs(n[1]!) > Math.abs(n[2]!) ? 1 : Math.abs(n[0]!) > Math.abs(n[2]!) ? 0 : 2, [u, v, w, h] = side === 1 ? [q[0], s[2] - q[2], s[0], s[2]] : side === 0 ? [n[0]! > 0 ? s[2] - q[2] : q[2], q[1], s[2], s[1]] : [n[2]! < 0 && p.side === 'all' ? s[0] - q[0] : q[0], q[1], s[0], s[1]]; out[i * 2] = u / (p.tile || w); out[i * 2 + 1] = v / (p.tile || h);
  } return out;
}

// ---------------------------------------------------------------- Teile
/** Netz einer Vorlage, auf die gewählten Dreiecke beschränkt. Zählt die Vorlage im Gebiet `theme` anders als beim Bearbeiten, springt die des Bearbeitungsgebiets ein. */
export function rawPart(p: PartDoc, source: SourceOf, theme: Theme, home: Theme): Mesh | null {
  const s = p.src; if (!s) return emptyMesh(); let m = source(s.from, theme, s.ink); if (!m) return null; if (s.n !== undefined && faces(m) !== s.n) { const own = source(s.from, home, s.ink, true); if (!own) return null; m = own; }
  return s.tris === undefined ? m : pickMesh(m, unpack(s.tris, faces(m)));
}
/** Netz nach den ersten `steps` Arbeitsschritten, noch bearbeitbar */
export function bodyOf(raw: Mesh, p: Pick<PartDoc, 'ops'>, steps = Infinity): Body { const b = Body.from(raw); for (const o of (p.ops ?? []).slice(0, steps)) b.apply(o); return b; }
const parts = new WeakMap<Mesh, Map<string, Mesh>>();
/** Fertiges Teil in seinen eigenen Maßen, vor der Lage. Gleiche Vorlage und gleiche Schritte rechnet nur das erste Mal. */
export function shapePart(raw: Mesh, p: PartDoc): Mesh {
  if (!p.ops?.length && !p.bend && !p.look) return raw; const key = JSON.stringify([p.ops ?? 0, p.bend ?? 0, { ...p.look, picture: 0 }]); let by = parts.get(raw); if (!by) parts.set(raw, (by = new Map())); let m = by.get(key); if (m) return m;
  const shapeKey = JSON.stringify([p.ops ?? 0]); m = by.get(shapeKey) ?? raw; if (m === raw && p.ops?.length) { m = bodyOf(raw, p).mesh(); by.set(shapeKey, m); } if (p.bend) m = bendMesh(m, p.bend); if (p.look) m = paintMesh(m, p.look); if (by.size > 40) by.delete(by.keys().next().value!); by.set(key, m); return m;
}
/** Kette von der äußersten Gruppe bis zum Teil */
export function lineage(d: Pick<ObjectDoc, 'parts'>, id: string): string[] { const out = [id]; for (let u = d.parts[id]?.up; u && d.parts[u] && !out.includes(u); u = d.parts[u]!.up) out.unshift(u); return out; }
export const visible = (d: Pick<ObjectDoc, 'parts'>, id: string) => lineage(d, id).every((k) => !d.parts[k]!.off);
export const worldOf = (d: Pick<ObjectDoc, 'parts'>, id: string): M34 => lineage(d, id).reduce<M34>((m, k) => mul(m, layMatrix(d.parts[k]!, d.parts[k]!.flip)), ONE);

/** Stand einer Bewegung zur Zeit `t` in Sekunden */
export function poseAt(m: PartMove, t: number, clamped = false): MoveKey {
  const D = m.dur; let q = t; if (clamped) q = Math.max(0, Math.min(D, t)); else if (m.back) { q = ((t % (2 * D)) + 2 * D) % (2 * D); if (q > D) q = 2 * D - q; } else q = ((t % D) + D) % D;
  const k = m.keys, i = k.findIndex((x) => x.t > q); if (i < 0) return k[k.length - 1] ?? still(); if (i === 0) return k[0]!; const a = k[i - 1]!, b = k[i]!; let f = (q - a.t) / (b.t - a.t || 1); if (m.soft) f = f * f * (3 - 2 * f); const mix = (x: V3, y: V3): V3 => x.map((v, j) => v + (y[j]! - v) * f) as V3; return { t: q, at: mix(a.at, b.at), rot: mix(a.rot, b.rot), size: mix(a.size, b.size) };
}
/** Lage eines Teils mitten in der Bewegung; `time` je Teil, das sich bewegt */
export const movingAt = (d: Pick<ObjectDoc, 'parts'>, id: string, at: (part: string, m: PartMove) => MoveKey): M34 => lineage(d, id).reduce<M34>((m, k) => { const p = d.parts[k]!; return mul(m, layMatrix(p, p.flip, p.move ? at(k, p.move) : undefined)); }, ONE);

/** Stück, das im Spiel ein eigenes Netz bleibt: Es bewegt sich oder trägt ein Bild */
export interface Live { id: string; mesh: Mesh; /** Lage in Ruhe, schon eingerechnet */ rest: M34; back: M34; moves: boolean; picture?: NonNullable<PartLook['picture']>; pic?: Float32Array }
export interface Compiled { mesh: Mesh; live: Live[]; missing: string[] }
/** Feuer, Rauch und Funken aus dem Baukasten */
export function airMesh(p: PartDoc, at: M34, theme: Theme): Mesh {
  const geo = new Geo(11), kit = new Kit(geo, theme, 3, 0), q = p.p ?? {}, [x, y, z] = through(at, p.pin), k = Math.cbrt(Math.abs(at[0]! * (at[5]! * at[10]! - at[6]! * at[9]!) - at[1]! * (at[4]! * at[10]! - at[6]! * at[8]!) + at[2]! * (at[4]! * at[9]! - at[5]! * at[8]!))) || 1, n = (key: string) => Number(q[key]), c = String(q.color);
  if (p.kind === 'fire') { kit.flame(x, y, z, n('size') * k, c); if (n('size') * k > 0.24) kit.flame(x + 0.18 * n('size') * k, y, z + 0.14 * n('size') * k, n('size') * k * 0.62, c); } else if (p.kind === 'smoke') kit.smoke(x, y, z, Math.min(4, n('height') * k), n('size') * k, c); else kit.sparks(Math.round(n('count')), x, y, z, { r: 0.12 * k, h: Math.min(4, n('height') * k), s: n('size') * k, c }); return readGeometry(geo.build(false));
}
/** `flat`: alles in ein Netz, für Dinge, die das Spiel als Ganzes zeichnet (Ausrüstung, benutzbare Dinge) */
export function compile(d: ObjectDoc, source: SourceOf, theme: Theme, home: Theme, flat = false): Compiled {
  const list: Mesh[] = [], live: Live[] = [], missing: string[] = [];
  for (const id of d.order) {
    const p = d.parts[id]!; if (p.kind === 'group' || p.kind === 'light' || p.kind === 'sound' || !visible(d, id)) continue; const at = worldOf(d, id); if (p.kind !== 'mesh') { list.push(airMesh(p, at, theme)); continue; }
    const raw = rawPart(p, source, theme, home); if (!raw) { missing.push(p.src!.from); continue; } const own = shapePart(raw, p), m = moveMesh(own, at), moves = lineage(d, id).some((k) => d.parts[k]!.move), picture = p.look?.picture; if ((moves || picture) && !flat) live.push({ id, mesh: m, rest: at, back: inverse(at), moves, ...(picture ? { picture, pic: pictureUv(own, picture) } : {}) }); else list.push(m);
  }
  return { mesh: joinMesh(list), live, missing };
}

// ---------------------------------------------------------------- Was die Regeln brauchen
const r3 = (x: number) => Math.round(x * 1000) / 1000 || 0;
export function lampsOf(d: ObjectDoc): Lamp[] { return d.order.flatMap((id) => { const p = d.parts[id]!; if (p.kind !== 'light' || !visible(d, id)) return []; const [x, y, z] = through(worldOf(d, id), p.pin), q = p.p!; return [{ x: r3(x), y: r3(y), z: r3(z), color: String(q.color), intensity: Number(q.intensity), range: Number(q.range), flicker: Number(q.flicker) }]; }); }
export function noisesOf(d: ObjectDoc): Noise[] { return d.order.flatMap((id) => { const p = d.parts[id]!; if (p.kind !== 'sound' || !visible(d, id)) return []; const [x, y, z] = through(worldOf(d, id), p.pin), q = p.p!; return [{ x: r3(x), y: r3(y), z: r3(z), name: String(q.name), db: Number(q.db), range: Number(q.range), every: Number(q.every) }]; }); }
/** Zwischen Knie und Kopf stößt man an */ const LOW = 0.25, HIGH = 1.7;
/**
 * Körper am Boden aus dem Netz: Grundriss dessen, was zwischen Knie und Kopf im Weg ist, bedeckt mit wenigen Kapseln. Bewegtes Laub, Feuer und Rauch halten niemanden auf.
 * Dasselbe Verfahren wie tools/colliders.ts, nur gröber.
 */
export function footing(m: Mesh, most = 10): number[][] {
  const b = boxOf(m); if (b.min[0] > b.max[0]) return []; const long = Math.max(b.max[0] - b.min[0], b.max[2] - b.min[2]), low = Math.min(LOW, b.min[1] + (b.max[1] - b.min[1]) * 0.6), cell = Math.min(0.25, Math.max(0.05, long / 44)), w = Math.ceil((b.max[0] - b.min[0]) / cell) + 3, h = Math.ceil((b.max[2] - b.min[2]) / cell) + 3, ox = b.min[0] - cell, oz = b.min[2] - cell, full = new Uint8Array(w * h); if (b.max[1] < 0.3 || b.min[1] > HIGH) return [];
  const put = (x: number, y: number, z: number) => { if (y >= low && y <= HIGH) full[Math.floor((z - oz) / cell) * w + Math.floor((x - ox) / cell)] = 1; };
  for (let f = 0; f < m.idx.length; f += 3) {
    const v = m.idx[f]!, k = moveKind(m, v); if (airy(k) || k === MOVE.flame || k === MOVE.cloth || Math.round((m.mat[v * 4 + 2]! / SURF_STEP) * 10) === 33) continue; const [a, c, d] = [0, 1, 2].map((i) => [0, 1, 2].map((j) => m.pos[m.idx[f + i]! * 3 + j]!) as V3) as [V3, V3, V3]; if (Math.min(a[1], c[1], d[1]) > HIGH || Math.max(a[1], c[1], d[1]) < low) continue;
    const n = Math.min(160, Math.ceil(Math.max(Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), Math.hypot(d[0] - c[0], d[1] - c[1], d[2] - c[2])) / cell) + 1); for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const s = i / n, t = j / n; put(a[0] + (c[0] - a[0]) * s + (d[0] - a[0]) * t, a[1] + (c[1] - a[1]) * s + (d[1] - a[1]) * t, a[2] + (c[2] - a[2]) * s + (d[2] - a[2]) * t); }
  }
  // Hohles füllen: Was vom Rand her nicht erreichbar ist, gehört dazu
  const out = new Uint8Array(w * h), todo = [0]; out[0] = 1; while (todo.length) { const i = todo.pop()!, x = i % w, z = (i - x) / w; for (const [q, r] of [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]] as const) if (q >= 0 && r >= 0 && q < w && r < h && !out[r * w + q] && !full[r * w + q]) { out[r * w + q] = 1; todo.push(r * w + q); } } for (let i = 0; i < full.length; i++) if (!out[i]) full[i] = 1;
  const cells: [number, number][] = []; for (let i = 0; i < full.length; i++) if (full[i]) cells.push([ox + ((i % w) + 0.5) * cell, oz + (Math.floor(i / w) + 0.5) * cell]); if (!cells.length) return [];
  // Abstand jeder belegten Zelle zum Freien; daraus wachsen Kapseln, die nirgends hinausragen
  const free: [number, number][] = []; for (let i = 0; i < full.length; i++) if (!full[i]) { const x = i % w, z = (i - x) / w; if ([[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]].some(([q, r]) => q! >= 0 && r! >= 0 && q! < w && r! < h && full[r! * w + q!])) free.push([ox + (x + 0.5) * cell, oz + (z + 0.5) * cell]); }
  const room = cells.map(([x, z]) => Math.min(...free.map(([a, c]) => Math.hypot(a - x, c - z))) - cell * 0.35), left = new Uint8Array(cells.length).fill(1), at = new Map(cells.map(([x, z], i) => [`${Math.round((x - ox) / cell - 0.5)},${Math.round((z - oz) / cell - 0.5)}`, i])), forms: number[][] = []; const spread = (x: number, z: number): number => { const i = at.get(`${Math.round((x - ox) / cell - 0.5)},${Math.round((z - oz) / cell - 0.5)}`); return i === undefined ? 0 : room[i]!; };
  while (forms.length < most) {
    let best: { f: number[]; n: number } | null = null; const order = cells.map((_, i) => i).filter((i) => left[i]).sort((a, c) => room[c]! - room[a]!), tries = order.filter((_, i) => i % Math.max(1, Math.floor(order.length / 26)) === 0); if (!tries.length) break;
    for (const i of tries) for (const share of [1, 0.72, 0.5]) { const [x, z] = cells[i]!, r = Math.max(cell * 0.5, room[i]! * share); for (let a = 0; a < 12; a++) { const dx = Math.cos((a * Math.PI) / 12), dz = Math.sin((a * Math.PI) / 12), reach = (s: number) => { let d = 0; while (d < long && spread(x + dx * s * (d + cell), z + dz * s * (d + cell)) >= r - cell * 0.3) d += cell; return d; }, p = reach(1), q = reach(-1), f = p + q < cell ? [x, z, r] : [x - dx * q, z - dz * q, r, x + dx * p, z + dz * p]; let n = 0; for (let c = 0; c < cells.length; c++) if (left[c] && within(f, cells[c]!, cell * 0.4)) n++; if (!best || n > best.n) best = { f, n }; if (p + q < cell && a) break; } }
    if (!best || best.n < Math.max(1, cells.length * 0.02)) break; forms.push(best.f.map(r2)); for (let c = 0; c < cells.length; c++) if (within(best.f, cells[c]!, cell * 0.7)) left[c] = 0; if (left.reduce((s, v) => s + v, 0) < cells.length * 0.04) break;
  } return forms;
}
const r2 = (x: number) => Math.round(x * 100) / 100 || 0;
function within(f: readonly number[], [x, z]: readonly [number, number], slack: number): boolean { const dx = (f[3] ?? f[0]!) - f[0]!, dz = (f[4] ?? f[1]!) - f[1]!, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - f[0]!) * dx + (z - f[1]!) * dz) / l)) : 0; return Math.hypot(x - f[0]! - dx * t, z - f[1]! - dz * t) <= f[2]! + slack; }
