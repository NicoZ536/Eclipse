/**
 * Findet die Teile einer Figur in ihrem Netz: Waffen, Stücke an eigenen Knochen, Stoff und Haar an Ketten, einzeln aufgesetzte Stücke und Farbflächen der Haut.
 * Dieselbe Figur liefert immer dieselben Teile mit denselben Kennungen; darauf bauen Schlüssel, Lösen und Austauschen auf.
 */
import type * as THREE from 'three';
import type { Rig } from '../../../render/figures/core/rig';
import type { FigureModel } from '../../../render/figures/model';
import { untouchable } from '../../shape/parts';

/** `bone`: bewegt sich mit einem eigenen Knochen · `piece`: Stück der Haut, das erst herausgelöst wird */
export interface FoundPart {
  id: string; kind: 'weapon' | 'gear' | 'cloth' | 'hair' | 'piece'; way: 'bone' | 'piece'; /** Knochen, dem das Teil gehorcht oder an dem es hängt */ bone: string;
  /** Schwerpunkt in der Ruhelage; dort sitzt der Anfasser */ at: [number, number, number]; lo: [number, number, number]; hi: [number, number, number]; /** Oberfläche (m²) */ area: number; /** Dreiecke des Körpers */ tris: number; /** mittlere Farbe, linear */ color: [number, number, number]; /** mit dem Körper verwachsen: Lösen schneidet */ grown: boolean;
}
export interface Parted { /** Netz, das zerlegt wurde */ geometry: THREE.BufferGeometry; parts: FoundPart[]; /** je Dreieck des Körpers die Nummer in `parts`, −1 = Leib */ of: Int16Array; /** je Punkt die Nummer seines Orts */ place: Int32Array; places: number }

/** Knochen des Gesichts: Augen, Lider, Mund und Brauen gehören zum Kopf */ const FACE = /^x_(lid|gaze|squint|mouth|jaw|teeth|brow|eye|pupil|tongue|lip)/i, HAIR = /haar|hair|zopf|bart|beard|braid|strand|str[aä]hn|mane|m[aä]hne|schopf|fringe|lock/i;
/** Kleineres zählt nicht als eigenes Teil (m²) */ const SMALL = 0.0035, /** größerer Anteil der ganzen Haut ist der Leib selbst */ MOST = 0.3, /** so ähnlich ist dieselbe Farbe */ NEAR = 0.075, MAX = 60;
/** Netz, an dem gearbeitet wird: das volle, sonst das einzige */ export const meshOf = (m: Pick<FigureModel, 'solid' | 'geometry'>): THREE.BufferGeometry => m.solid ?? m.geometry;

/** Punkte am selben Ort bekommen dieselbe Nummer */
export function weld(P: ArrayLike<number>): { place: Int32Array; n: number } {
  const count = P.length / 3, place = new Int32Array(count), size = 1 << Math.max(4, 33 - Math.clz32(count)), first = new Int32Array(size).fill(-1), k = new Int32Array(count * 3); let n = 0; const rep = new Int32Array(count);
  for (let i = 0; i < count * 3; i++) k[i] = Math.round(P[i]! * 5000);
  for (let i = 0; i < count; i++) { let h = Math.imul(Math.imul(k[i * 3]!, 73856093) ^ Math.imul(k[i * 3 + 1]!, 19349663) ^ Math.imul(k[i * 3 + 2]!, 83492791), 0x9e3779b1); h = (h ^ (h >>> 15)) & (size - 1); let q = first[h]!; while (q >= 0) { const r = rep[q]!; if (k[r * 3] === k[i * 3] && k[r * 3 + 1] === k[i * 3 + 1] && k[r * 3 + 2] === k[i * 3 + 2]) break; h = (h + 1) & (size - 1); q = first[h]!; } if (q < 0) { q = first[h] = n; rep[n++] = i; } place[i] = q; }
  return { place, n };
}
const root = (up: Int32Array, i: number) => { while (up[i] !== i) { up[i] = up[up[i]!]!; i = up[i]!; } return i; }, join = (up: Int32Array, a: number, b: number) => { const x = root(up, a), y = root(up, b); if (x !== y) up[Math.max(x, y)] = Math.min(x, y); };

/** oberster Knochen eines angehängten Stücks samt seiner Art; null = Leib */
function ownerOf(rig: Rig): (({ id: string; kind: FoundPart['kind']; way: FoundPart['way'] }) | null)[] {
  const base = rig.kind === 'quad' ? 19 : 23, chain = new Int16Array(rig.names.length).fill(-1); rig.chains.forEach((c, i) => { for (let k = 0; k < c.count; k++) chain[c.first + k] = i; }); /* `schurza` … `schurzf` und `drapeL`, `drapeR` sind Bahnen desselben Stücks; `zopf` allein heißt nur so */ const cut = (x: string) => x.replace(/[a-h]$|[LR]$/, ''), many = new Map<string, number>(); for (const c of rig.chains) if (c.name.length > 3) many.set(cut(c.name), (many.get(cut(c.name)) ?? 0) + 1); const out: ReturnType<typeof ownerOf> = [];
  rig.names.forEach((name, i) => {
    const up = rig.parent[i]!, over = up >= 0 ? out[up]! : null; if (over) { out.push(over); return; } if (/^wpn[RL]$/.test(name)) { out.push({ id: name, kind: 'weapon', way: 'bone' }); return; } if (i < base) { out.push(null); return; }
    if (chain[i]! >= 0) { const c = rig.chains[chain[i]!]!.name, stem = (many.get(cut(c)) ?? 0) > 1 ? cut(c) : c; out.push({ id: `c_${stem.replace(/[^\w-]/g, '')}`, kind: HAIR.test(stem) || rig.chains[chain[i]!]!.hair ? 'hair' : 'cloth', way: 'piece' }); return; }
    out.push(FACE.test(name) || /^k_/.test(name) || !/^[A-Za-z][\w-]*$/.test(name) ? null : { id: name, kind: 'gear', way: 'bone' });
  }); return out;
}
/** nächster Knochen des Leibs über einem Knochen: Daran hängt, was mit Ketten schwingt */
function anchorOf(rig: Rig, bone: number): number { const base = rig.kind === 'quad' ? 19 : 23; let i = bone; while (i >= base && rig.parent[i]! >= 0) i = rig.parent[i]!; return i; }

const known = new WeakMap<THREE.BufferGeometry, Parted>();
/** Zerlegt eine Figur. Kuschel und Gizmo haben keine Teile. */
export function partsOf(m: Pick<FigureModel, 'key' | 'solid' | 'geometry' | 'rig'>): Parted {
  const g = meshOf(m), had = known.get(g); if (had) return had; const P = g.getAttribute('position').array, C = g.getAttribute('color').array, B = g.getAttribute('skinIndex').array, W = g.getAttribute('skinWeight').array, ix = g.index!.array, n = (((g.userData.body as number | undefined) ?? ix.length) / 3) | 0, { place, n: places } = weld(P), { rig } = m, of = new Int16Array(n).fill(-1), out: Parted = { geometry: g, parts: [], of, place, places }; known.set(g, out); if (untouchable(m.key)) return out;
  const owner = ownerOf(rig), area = new Float32Array(n), bone = new Uint8Array(n), hue = new Float32Array(n * 3), mid = new Float32Array(n * 3), up = Int32Array.from({ length: places }, (_, i) => i); let whole = 0;
  for (let t = 0; t < n; t++) {
    const a = ix[t * 3]!, b = ix[t * 3 + 1]!, c = ix[t * 3 + 2]!, sum = new Map<number, number>(); for (const v of [a, b, c]) for (let k = 0; k < 4; k++) { const w = W[v * 4 + k]!; if (w > 0) { const q = B[v * 4 + k]!; sum.set(q, (sum.get(q) ?? 0) + w); } } let best = 0, most = -1; for (const [q, w] of sum) if (w > most) { most = w; best = q; } bone[t] = best;
    const e = (i: number, j: number, k: number) => P[j * 3 + k]! - P[i * 3 + k]!, x = e(a, b, 1) * e(a, c, 2) - e(a, b, 2) * e(a, c, 1), y = e(a, b, 2) * e(a, c, 0) - e(a, b, 0) * e(a, c, 2), z = e(a, b, 0) * e(a, c, 1) - e(a, b, 1) * e(a, c, 0); area[t] = Math.hypot(x, y, z) / 2; whole += area[t]!; for (let k = 0; k < 3; k++) { hue[t * 3 + k] = Math.sqrt(Math.max(0, (C[a * 3 + k]! + C[b * 3 + k]! + C[c * 3 + k]!) / 3)); mid[t * 3 + k] = (P[a * 3 + k]! + P[b * 3 + k]! + P[c * 3 + k]!) / 3; }
    join(up, place[a]!, place[b]!); join(up, place[a]!, place[c]!);
  }
  // Zusammenhängende Stücke; das größte ist der Leib
  const comp = new Int32Array(n), size = new Map<number, number>(); for (let t = 0; t < n; t++) { const r = root(up, place[ix[t * 3]!]!); comp[t] = r; size.set(r, (size.get(r) ?? 0) + area[t]!); } let trunk = -1, big = 0; for (const [r, a] of size) if (a > big) { big = a; trunk = r; }
  const groups: { id: string | null; kind: FoundPart['kind']; way: FoundPart['way']; list: number[]; grown: boolean }[] = [], byOwner = new Map<string, number>(), put = (t: number, g: number) => { groups[g]!.list.push(t); of[t] = g; }, owned = (o: NonNullable<(typeof owner)[number]>) => { let i = byOwner.get(o.id); if (i === undefined) byOwner.set(o.id, (i = groups.push({ id: o.id, kind: o.kind, way: o.way, list: [], grown: false }) - 1)); return i; };
  // 1. eigene Knochen und Ketten; ein loses Stück gehört ganz dazu, sobald ein guter Teil davon an der Kette hängt
  const share = new Map<number, Map<string, number>>(); for (let t = 0; t < n; t++) { const o = owner[bone[t]!]; if (o && comp[t] !== trunk) { const s = share.get(comp[t]!) ?? new Map<string, number>(); share.set(comp[t]!, s); s.set(o.id, (s.get(o.id) ?? 0) + area[t]!); } } const ownerById = new Map(owner.flatMap((o) => (o ? [[o.id, o] as const] : []))), whom = new Map<number, string>(); for (const [r, s] of share) { const [id, a] = [...s].sort((x, y) => y[1] - x[1])[0]!; if (a > size.get(r)! * 0.35) whom.set(r, id); }
  for (let t = 0; t < n; t++) { const o = comp[t] === trunk ? owner[bone[t]!] ?? null : whom.has(comp[t]!) ? ownerById.get(whom.get(comp[t]!)!)! : null; if (!o) continue; const i = owned(o); put(t, i); if (comp[t] === trunk) groups[i]!.grown = true; }
  // 2. einzeln aufgesetzte Stücke: Was am selben Körperteil sitzt und sich berührt, ist ein Teil (die Lagen einer Schulterplatte)
  interface Loose { list: number[]; bone: number; lo: number[]; hi: number[]; area: number; hue: number[] } const loose = new Map<number, Loose & { by: Map<number, number> }>();
  for (let t = 0; t < n; t++) { if (of[t]! >= 0 || comp[t] === trunk) continue; const r = comp[t]!; let q = loose.get(r); if (!q) loose.set(r, (q = { list: [], bone: 0, lo: [9e9, 9e9, 9e9], hi: [-9e9, -9e9, -9e9], area: 0, hue: [0, 0, 0], by: new Map() })); q.list.push(t); q.area += area[t]!; q.by.set(bone[t]!, (q.by.get(bone[t]!) ?? 0) + area[t]!); for (let k = 0; k < 3; k++) { q.lo[k] = Math.min(q.lo[k]!, mid[t * 3 + k]!); q.hi[k] = Math.max(q.hi[k]!, mid[t * 3 + k]!); q.hue[k]! += hue[t * 3 + k]! * area[t]!; } }
  const face = (b: number) => FACE.test(rig.names[b]!), headY = rig.index.has('head') ? rig.pos[rig.id('head') * 3 + 1]! : Infinity, H = rig.body.head, pool = [...loose.values()].map((q) => ({ ...q, bone: [...q.by].sort((a, b) => b[1] - a[1])[0]![0], hue: q.hue.map((v) => v / (q.area || 1)) })).filter((q) => { /* Augen, Zähne und Brauen: kleine Stücke vorn im Gesicht */ if (face(q.bone)) return false; const name = rig.names[q.bone]!; return !(name === 'head' && rig.kind === 'biped' && q.hi[2]! > H * 0.2 && q.area < 0.02 && q.lo[1]! > headY - 0.02 * H && q.hi[1]! < headY + H * 0.72 && q.hi[0]! - q.lo[0]! < H * 0.6); }).sort((a, b) => b.area - a.area);
  const touch = (a: Loose, b: Loose, pad: number) => [0, 1, 2].every((k) => a.lo[k]! - pad <= b.hi[k]! && b.lo[k]! - pad <= a.hi[k]!), sets: Loose[] = []; for (const q of pool) { const s = sets.find((x) => { if (!touch(x, q, 0.004)) return false; const near = x.bone === q.bone || rig.parent[x.bone] === q.bone || rig.parent[q.bone] === x.bone; if (!near) return false; /* kleine Beschläge gehen immer mit, große nur bei ähnlicher Farbe */ const inside = [0, 1, 2].reduce((v, k) => v * Math.max(0, Math.min(x.hi[k]!, q.hi[k]!) - Math.max(x.lo[k]!, q.lo[k]!) + 0.004), 1) / Math.max(1e-9, [0, 1, 2].reduce((v, k) => v * (q.hi[k]! - q.lo[k]! + 0.004), 1)); return inside > 0.5 || (inside > 0.12 && Math.hypot(...x.hue.map((v, k) => v - q.hue[k]!)) < 0.2); }); if (!s) { sets.push({ ...q, list: [...q.list] }); continue; } s.list.push(...q.list); s.area += q.area; for (let k = 0; k < 3; k++) { s.lo[k] = Math.min(s.lo[k]!, q.lo[k]!); s.hi[k] = Math.max(s.hi[k]!, q.hi[k]!); } }
  for (const s of sets) if (s.area >= SMALL * 0.6) { const i = groups.push({ id: null, kind: 'piece', way: 'piece', list: [], grown: false }) - 1; for (const t of s.list) put(t, i); }
  // 3. Farbflächen der Haut: wachsen über Kanten, solange die Farbe ähnlich bleibt
  const edge = new Map<number, number>(), pairs: number[] = []; for (let t = 0; t < n; t++) if (of[t]! < 0 && comp[t] === trunk) for (let k = 0; k < 3; k++) { const a = place[ix[t * 3 + k]!]!, b = place[ix[t * 3 + ((k + 1) % 3)]!]!, key = Math.min(a, b) * places + Math.max(a, b), o = edge.get(key); if (o === undefined) edge.set(key, t); else pairs.push(o, t); }
  const tone = (t: number) => { const r = hue[t * 3]!, g2 = hue[t * 3 + 1]!, b = hue[t * 3 + 2]!, l = Math.max(r, g2, b, 0.02); return [r / l, g2 / l, b / l, l] as const; }, T = Array.from({ length: n }, (_, t) => (of[t]! < 0 && comp[t] === trunk ? tone(t) : null)), like = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!) * 0.8 + Math.abs(a[3]! - b[3]!) * 0.35 < NEAR, set = Int32Array.from({ length: n }, (_, i) => i);
  for (let i = 0; i < pairs.length; i += 2) if (like(T[pairs[i]!]!, T[pairs[i + 1]!]!)) join(set, pairs[i]!, pairs[i + 1]!); const amount = new Map<number, number>(), sizeOf = () => { amount.clear(); for (let t = 0; t < n; t++) if (T[t]) { const r = root(set, t); amount.set(r, (amount.get(r) ?? 0) + area[t]!); } }; sizeOf();
  /* Splitter gehen zu dem Nachbarn, an den sie am längsten grenzen */ for (let pass = 0; pass < 6; pass++) { const best = new Map<number, Map<number, number>>(); let moved = false; for (let i = 0; i < pairs.length; i += 2) { const a = root(set, pairs[i]!), b = root(set, pairs[i + 1]!); if (a === b) continue; for (const [x, y] of [[a, b], [b, a]] as const) if (amount.get(x)! < SMALL) { const l = best.get(x) ?? new Map<number, number>(); best.set(x, l); l.set(y, (l.get(y) ?? 0) + 1); } } for (const [x, l] of [...best].sort((a, b) => amount.get(a[0])! - amount.get(b[0])!)) { const y = [...l].sort((p, q) => q[1] - p[1])[0]![0]; if (root(set, x) === root(set, y)) continue; join(set, x, y); moved = true; } sizeOf(); if (!moved) break; }
  const areas = new Map<number, number[]>(); for (let t = 0; t < n; t++) if (T[t]) { const r = root(set, t), l = areas.get(r); if (l) l.push(t); else areas.set(r, [t]); } const skins = [...areas.entries()].filter(([r]) => amount.get(r)! >= SMALL && amount.get(r)! <= whole * MOST).sort((a, b) => amount.get(b[0])! - amount.get(a[0])!);
  for (const [, l] of skins) { if (groups.length >= MAX) break; /* Gesicht und Mund bleiben am Kopf */ let front = 0; for (const t of l) if (face(bone[t]!)) front += area[t]!; if (front > 0.15 * l.reduce((s, t) => s + area[t]!, 0)) continue; const i = groups.push({ id: null, kind: 'piece', way: 'piece', list: [], grown: true }) - 1; for (const t of l) put(t, i); }
  // Zusammenstellen: Lage, Farbe, Knochen und Kennung
  const taken = new Set<string>(), parts: FoundPart[] = [], renum = new Int16Array(groups.length).fill(-1); groups.forEach((q, gi) => {
    if (!q.list.length) return; const by = new Map<number, number>(), at = [0, 0, 0], color = [0, 0, 0], lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; let a = 0; for (const t of q.list) { const w = area[t]! + 1e-12; a += w; by.set(bone[t]!, (by.get(bone[t]!) ?? 0) + w); for (let k = 0; k < 3; k++) { at[k]! += mid[t * 3 + k]! * w; color[k]! += hue[t * 3 + k]! ** 2 * w; for (let c = 0; c < 3; c++) { const v = P[ix[t * 3 + c]! * 3 + k]!; lo[k] = Math.min(lo[k]!, v); hi[k] = Math.max(hi[k]!, v); } } }
    for (let k = 0; k < 3; k++) { at[k]! /= a; color[k]! /= a; } const main = [...by].sort((x, y) => y[1] - x[1])[0]![0], body = new Map<number, number>(); for (const [b, w] of by) { const x = anchorOf(rig, b); body.set(x, (body.get(x) ?? 0) + w); } const anchor = q.way === 'bone' ? rig.id(q.id!) : [...body].sort((x, y) => y[1] - x[1])[0]![0]; void main;
    let id = q.id ?? `s_${rig.names[anchor]}_${at.map((v) => Math.round(v * 50)).join('_')}`.replace(/_-/g, '_m'); for (let k = 2; taken.has(id); k++) id = `${q.id ?? id.replace(/__\d+$/, '')}__${k}`; taken.add(id); renum[gi] = parts.length; parts.push({ id, kind: q.kind, way: q.way, bone: rig.names[anchor]!, at: at as FoundPart['at'], lo: lo as FoundPart['lo'], hi: hi as FoundPart['hi'], area: a, tris: q.list.length, color: color as FoundPart['color'], grown: q.grown });
  });
  for (let t = 0; t < n; t++) of[t] = of[t]! < 0 ? -1 : renum[of[t]!]!; out.parts = parts; return out;
}
/** Sucht ein Teil. Passt die Kennung nicht genau, weil das Modell eine neue Fassung hat, zählt das nächstgelegene Stück am selben Körperteil. */
export function findPart(l: Parted, id: string): number {
  const i = l.parts.findIndex((p) => p.id === id); if (i >= 0 || !id.startsWith('s_')) return i; const m = /^s_(.+?)_(m?\d+)_(m?\d+)_(m?\d+)(__\d+)?$/.exec(id); if (!m) return -1; const at = [m[2]!, m[3]!, m[4]!].map((x) => Number(x.replace('m', '-')) / 50); let best = -1, far = 0.07; l.parts.forEach((p, k) => { if (p.bone !== m[1] || !p.id.startsWith('s_')) return; const d = Math.hypot(...p.at.map((v, c) => v - at[c]!)); if (d < far) { far = d; best = k; } }); return best;
}
