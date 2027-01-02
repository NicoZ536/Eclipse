/** Messwerkzeug für den Sitz getragener Stücke am Körper aus der Datei (figures.sitz*.test.ts) */
import { readFileSync } from 'node:fs';
import type { FigureLook, GearSlot } from '../src/contracts/sim';
import { describe, expect, it } from 'vitest';
import { CLASS_WEAPONS, type ClassId } from '../src/contracts/ids';
import { ITEM_BASES } from '../src/data/items';
import { bakeNow, Sculpt, withoutBody } from '../src/render/figures/core/sculpt';
import type { Rig, V3 } from '../src/render/figures/core/rig';
import { BodyFit, type Build, type Limb } from '../src/render/figures/gear/frames';
import { BUILDS, fitting, outfit, wearBack, wearBoots, wearChest, wearCrest, wearGloves, wearLegs, wearShoulders, type Fitted } from '../src/render/figures/gear/wear';
import { HERO_MODELS } from '../src/render/figures/models';
import { drawItem, shiftMesh } from '../src/render/imported/build';
import { drawSolids } from '../src/render/figures/gear/forge';
import type { Solid } from '../src/data/items/looks/solids';
import { fitRig } from '../src/render/imported/fit';
import { decodeModel, type MeshData } from '../src/render/imported/format';
import { wide } from '../src/render/figures/wide';

export const body = (id: string): MeshData => { const b = readFileSync(new URL(`../src/render/imported/data/${id}.bin`, import.meta.url)); return decodeModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer); };
export const looks = (id: ClassId, slot: GearSlot, item: string): FigureLook => ({ weapon: CLASS_WEAPONS[id][0]!, armorTier: 2, weaponTier: 2, tint: '#5a3fa0', gear: { [slot]: item } });
export interface Piece { P: Float32Array; index: ArrayLike<number>; tris: number; skin: ArrayLike<number>; weight: ArrayLike<number> }
export type Draw = (s: Sculpt, g: Fitted, b: BodyFit) => void;
/** Plätze mit eigenem Sitz: wer zeichnet, an welchem Glied gemessen wird */
export const PLACES: { name: string; slot: GearSlot; limb: Limb; draw: Draw; two: boolean }[] = [
  { name: 'Helm', slot: 'helm', limb: 'head', draw: (s, g, b) => wearCrest(s, g, b), two: false },
  { name: 'Brust', slot: 'chest', limb: 'trunk', draw: (s, g, b) => wearChest(s, g, b, { y: 0, z: 0 }), two: false },
  { name: 'Rücken', slot: 'chest', limb: 'trunk', draw: (s, g, b) => wearBack(s, g, b, { y: 0, z: 0 }), two: false },
  { name: 'Schulter', slot: 'chest', limb: 'shoulder', draw: (s, g, b) => wearShoulders(s, g, b), two: true },
  { name: 'Hand', slot: 'gloves', limb: 'fore', draw: (s, g, b) => wearGloves(s, g, b), two: true },
  { name: 'Bein', slot: 'legs', limb: 'thigh', draw: (s, g, b) => wearLegs(s, g, b), two: true },
  { name: 'Fuß', slot: 'boots', limb: 'shin', draw: (s, g, b) => wearBoots(s, g, b), two: true },
];
export function put(id: ClassId, d: MeshData, slot: GearSlot, item: string, draw: Draw, /** Bauplanstufe; unter 0,85 kommt aus Dateien das gröbere Netz */ detail = 0.95): { piece: Piece; rig: Rig; fit: BodyFit } {
  const look = looks(id, slot, item), rig = HERO_MODELS[id]!({ ...look, gear: undefined }, 0.95).rig, g = outfit(look)[slot]!;
  const s = withoutBody(new Set(), d, () => { const q = new Sculpt(rig, detail); draw(q, g, fitting(q, BUILDS[id])!); return q; }), geo = s.finish(); bakeNow(geo);
  const fit = new BodyFit(d, HERO_MODELS[id]!({ ...look, gear: undefined }, 0.95).rig, BUILDS[id]); if (!geo.index?.count) return { piece: { P: new Float32Array(0), index: [], tris: 0, skin: [], weight: [] }, rig, fit };
  shiftMesh(geo, fitRig(rig, d.fit!));
  return { piece: { P: geo.getAttribute('position').array as Float32Array, index: geo.index.array, tris: (geo.userData.body as number) / 3, skin: geo.getAttribute('skinIndex').array, weight: wide(geo).getAttribute('skinWeight').array }, rig, fit };
}

/** Körperpunkte in Zellen, für den nächsten Abstand */
export class Cloud {
  private cells = new Map<number, number[]>(); private readonly size = 0.05;
  constructor(d: MeshData) {
    const P = d.position, put3 = (x: number, y: number, z: number) => { const k = this.key(Math.floor(x / this.size), Math.floor(y / this.size), Math.floor(z / this.size)); let l = this.cells.get(k); if (!l) this.cells.set(k, (l = [])); l.push(x, y, z); };
    for (let t = 0; t < d.lists[0].length; t += 3) { const [a, b, c] = [0, 1, 2].map((e) => d.lists[0][t + e]! * 3) as [number, number, number], span = Math.max(...[[a, b], [b, c], [c, a]].map(([p, q]) => Math.hypot(P[p!]! - P[q!]!, P[p! + 1]! - P[q! + 1]!, P[p! + 2]! - P[q! + 2]!))), n = Math.max(1, Math.ceil(span / 0.012)); for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, w = 1 - u - v; put3(P[a]! * u + P[b]! * v + P[c]! * w, P[a + 1]! * u + P[b + 1]! * v + P[c + 1]! * w, P[a + 2]! * u + P[b + 2]! * v + P[c + 2]! * w); } }
  }
  private key(x: number, y: number, z: number) { return ((x + 512) * 1024 + y + 512) * 1024 + z + 512; }
  /** Abstand zur Oberfläche, höchstens zwei Zellen weit gesucht */
  near(x: number, y: number, z: number): number {
    const s = this.size, cx = Math.floor(x / s), cy = Math.floor(y / s), cz = Math.floor(z / s); let best = (2 * s) ** 2;
    for (let ring = 0; ring <= 2 && best > ((ring - 1) * s) ** 2 * +(ring > 0); ring++) for (let i = -ring; i <= ring; i++) for (let j = -ring; j <= ring; j++) for (let k = -ring; k <= ring; k++) {
      if (Math.max(Math.abs(i), Math.abs(j), Math.abs(k)) !== ring) continue; const l = this.cells.get(this.key(cx + i, cy + j, cz + k)); if (l) for (let e = 0; e < l.length; e += 3) { const q = (l[e]! - x) ** 2 + (l[e + 1]! - y) ** 2 + (l[e + 2]! - z) ** 2; if (q < best) best = q; }
    }
    return Math.sqrt(best);
  }
}
/** Einzelteile eines Netzes: Dreiecke, die Orte teilen */
export function parts({ P, index, tris }: Piece): number[][] {
  const spot = new Map<string, number>(), up: number[] = [], id = (v: number) => { const k = `${Math.round(P[v * 3]! * 2000)},${Math.round(P[v * 3 + 1]! * 2000)},${Math.round(P[v * 3 + 2]! * 2000)}`; let s = spot.get(k); if (s === undefined) { spot.set(k, (s = up.length)); up.push(s); } return s; };
  const root = (a: number): number => { while (up[a] !== a) a = up[a] = up[up[a]!]!; return a; }, corner: number[] = []; for (let i = 0; i < tris * 3; i++) corner.push(id(index[i]!));
  for (let i = 0; i < corner.length; i += 3) { const a = root(corner[i]!); up[root(corner[i + 1]!)] = a; up[root(corner[i + 2]!)] = a; }
  const out = new Map<number, number[]>(); for (let t = 0; t < tris; t++) { const r = root(corner[t * 3]!); let l = out.get(r); if (!l) out.set(r, (l = [])); l.push(t); } return [...out.values()];
}
export const at = (P: Float32Array, v: number): V3 => [P[v * 3]!, P[v * 3 + 1]!, P[v * 3 + 2]!];

/** Punkte auf den Kanten eines Teils, höchstens 1,5 cm auseinander */
export function dotted({ P, index }: Piece, tris: number[]): V3[] {
  const out = new Map<string, V3>(); for (const t of tris) for (let e = 0; e < 3; e++) { const a = at(P, index[t * 3 + e]!), b = at(P, index[t * 3 + ((e + 1) % 3)]!), n = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 0.015)); for (let i = 0; i < n; i++) { const p = a.map((v, k) => v + ((b[k]! - v) * i) / n) as V3; out.set(p.map((v) => Math.round(v * 100)).join(), p); } } return [...out.values()];
}
/** Jeder Punkt hat eine Stelle und Knochen, denen er folgt; sonst reißt er in Bewegung ab */
function hangs({ P, weight }: Piece): boolean { for (let v = 0; v < P.length / 3; v++) { const all = weight[v * 4]! + weight[v * 4 + 1]! + weight[v * 4 + 2]! + weight[v * 4 + 3]!; if (!(all > 0) || !Number.isFinite(P[v * 3]! + P[v * 3 + 1]! + P[v * 3 + 2]!)) return false; } return true; }
/** weitester Abstand, in dem ein Einzelteil von Körper und Nachbarteilen steht (m); was höchstens `close` entfernt ist, gilt als angelegt */
export function loosest(piece: Piece, cloud: Cloud, close: number): number {
  const list = parts(piece).map((tris) => { const v = dotted(piece, tris); let gap = 1; for (const p of v) { gap = Math.min(gap, cloud.near(...p)); if (gap < close) break; } return { v, gap }; });
  const held = list.filter((p) => p.gap < close), open = list.filter((p) => p.gap >= close);
  // Teile, die an anderen hängen: Schleife am Riemen, Kerze auf dem Teller
  for (let q = 0; q < held.length && open.length; q++) for (const p of [...open]) if (held[q]!.v.some((a) => p.v.some((b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 < 0.025 ** 2))) { held.push(p); open.splice(open.indexOf(p), 1); }
  return Math.max(0, ...open.map((p) => p.gap));
}
const ROWS = 60, TURN = 48;
/** Anteil der umschlossenen Fläche, an der der Körper weiter außen liegt als das Stück */
export function shows(piece: Piece, fit: BodyFit, limb: Limb, side: 1 | -1, slack: number): number {
  const shell = fit.shell(limb, side); let all = 0, bad = 0;
  for (const tris of parts(piece)) {
    const outer = new Float32Array(ROWS * TURN), seen = new Set<number>(); let mine = false;
    for (const t of tris) { const [a, b, c] = [0, 1, 2].map((e) => at(piece.P, piece.index[t * 3 + e]!)) as [V3, V3, V3]; if (a[0] * side < -0.02 && limb !== 'head' && limb !== 'trunk') continue; mine = true;
      const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(ny) > 0.85 * Math.hypot(nx, ny, nz)) continue; // Deckel im Inneren
      const n = Math.max(1, Math.ceil(Math.max(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]), Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2])) / 0.008)); for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, w = 1 - u - v, [x, y, z] = shell.toLocal(a[0] * u + b[0] * v + c[0] * w, a[1] * u + b[1] * v + c[1] * w, a[2] * u + b[2] * v + c[2] * w), row = Math.round((y + 0.55) / 0.0125), turn = ((Math.round((Math.atan2(x, z) / (2 * Math.PI)) * TURN) % TURN) + TURN) % TURN; if (row < 0 || row >= ROWS) continue; seen.add(turn); const k = row * TURN + turn; outer[k] = Math.max(outer[k]!, Math.hypot(x, z)); } }
    if (!mine || seen.size < TURN * 0.92) continue; // nur was ganz herumreicht, deckt auch
    for (let row = 1; row < ROWS - 1; row++) for (let turn = 0; turn < TURN; turn++) {
      const r = outer[row * TURN + turn]!; if (!r || !outer[(row - 1) * TURN + turn] || !outer[(row + 1) * TURN + turn]) continue;
      const a = (turn / TURN) * 2 * Math.PI, x = Math.sin(a), z = Math.cos(a), y = row * 0.0125 - 0.55; if ((limb === 'shoulder' || limb === 'thigh' || fit.build.skirt) && limb !== 'fore' && limb !== 'head' && x < 0.1) continue; // zur Körpermitte hin liegen Rumpf und anderes Bein
      if ((limb === 'head' || limb === 'shoulder') && y > 0) continue; // Kuppel: dort zählt der Abstand vom Ursprung
      all++; if (shell.reach(x, y, z) > r + slack) bad++;
    }
  }
  return all ? bad / all : 0;
}

/** Punkte eines Stiefels, die durch den Rock darüber kommen */
export function outside(piece: Piece, fit: BodyFit, hem: number): number {
  let n = 0; for (let v = 0; v < piece.P.length / 3; v++) { const [x, y, z] = at(piece.P, v), shell = fit.shell('shin', x > 0 ? 1 : -1), q = shell.toLocal(x, y, z); if (y > hem + 0.01 && q[0] > 0.01 && Math.hypot(q[0], q[2]) > shell.reach(...q) + 0.002) n++; } return n;
}
/** Rückenteil auf Haar oder Mantel: Es liegt an deren Ebene an und reicht nicht hinein. Liefert die Abweichung (m), innerhalb von 1 cm null */
export function offDrape(piece: Piece, d: MeshData, { lid, over }: NonNullable<Build['drape']>): number {
  const c = d.bones!.indexOf('chest') * 3; let near = Infinity; for (let v = 0; v < piece.P.length / 3; v++) { const [, y, z] = at(piece.P, v); near = Math.min(near, d.rest![c + 2]! - z - (lid.at + over - lid.slope * (y - d.rest![c + 1]!))); } return Math.abs(near) > 0.01 ? near : 0;
}
/** jede Form einmal: Manche Stücke unterscheiden sich nur in den Farben */
export function own(slot: GearSlot, name: string) { const seen = new Set<string>(); return ITEM_BASES.filter((b) => { if (b.slot !== slot || !b.look) return false; const l = b.look(), k = JSON.stringify(name === 'Schulter' ? l.spots?.shoulder : name === 'Rücken' ? l.spots?.back : l.main); return k !== undefined && !seen.has(k) && !!seen.add(k); }); }
export const testFit = (ids: readonly ClassId[]) => { for (const id of ids) describe(`Sitz am ${id}`, () => {
  const d = body(id), cloud = new Cloud(d);
  for (const place of PLACES) if (place.name !== 'Rücken' || id !== 'guardian') /* dort sitzt der Strahlenkranz */ it(place.name, () => {
    const loose: string[] = [], bare: string[] = [], close = 0.028 + (place.name === 'Rücken' ? Math.max(BUILDS[id].cloak, BUILDS[id].drape ? 0.13 /* Haar oder Mantel dazwischen, genau misst offDrape */ : 0) : 0);
    for (const base of own(place.slot, place.name)) {
      const { piece, fit } = put(id, d, place.slot, base.id, place.draw); if (!piece.tris) continue;
      if (!hangs(piece)) loose.push(`${base.id} hängt an keinem Knochen`);
      const drape = place.name === 'Rücken' ? BUILDS[id].drape : undefined, skirt = place.limb === 'shin' ? BUILDS[id].skirt : undefined, gap = skirt ? 0 : (drape ? offDrape(piece, d, drape) : 0) || loosest(piece, cloud, close);
      if (gap) loose.push(`${base.id} ${(gap * 100).toFixed(1)} cm`);
      if (skirt) { const out = outside(piece, fit, skirt.hem); if (out) bare.push(`${base.id} ${out} Punkte durch den Rock`); }
      else if (place.limb !== 'trunk') for (const side of place.two ? [1, -1] as const : [1] as const) { const part = shows(piece, fit, place.limb, side, 0.002); if (part > 0.02) bare.push(`${base.id} ${(part * 100).toFixed(1)} %`); }
    }
    expect(loose, 'schwebt').toEqual([]); expect(bare, 'Körper schaut hervor').toEqual([]);
  }, 120_000);
}); };

/** Ein Stück so, wie es aus dem Generator käme: ein fertiges Netz im selben Rahmen wie der Bauplan */
export function asFile(id: ClassId, solids: readonly Solid[], g: Fitted): MeshData {
  const rig = HERO_MODELS[id]!({ weapon: CLASS_WEAPONS[id][0]!, armorTier: 2, weaponTier: 2, tint: '#5a3fa0' }, 0.95).rig, s = new Sculpt(rig, 0.95); drawSolids(s, 'hips', solids, g.P); const geo = s.finish(); bakeNow(geo);
  const all = geo.getAttribute('position').array as Float32Array, index = Uint32Array.from(geo.index!.array).slice(0, geo.userData.body as number), n = all.length / 3, one = Uint32Array.from({ length: n }, (_, i) => i);
  return { kind: 'item', n, places: n, origin: [0, 0, 0], step: 1, crease: 0.7, looks: [{ c: [0.5, 0.5, 0.5], chart: 0 }], charts: [], place: one, position: all, normal: wide(geo).getAttribute('normal').array as Float32Array, look: new Uint16Array(n), shade: new Uint8Array(n).fill(180), thick: new Uint8Array(n), hatch: new Float32Array(n * 2), skinIndex: new Uint8Array(0), skinWeight: new Float32Array(0), lists: [index, index, index] };
}
/** Modelldateien nehmen denselben Weg wie Baupläne */
export const testFile = (id: ClassId) => describe(`Modelldatei am ${id}`, () => {
  it('sitzt wie der Bauplan', () => {
    const d = body(id), look = looks(id, 'legs', 'a_legs_rampart'), g = outfit(look).legs!, file = asFile(id, g.look.main, g), rig = HERO_MODELS[id]!({ ...look, gear: undefined }, 0.95).rig, fit = new BodyFit(d, rig, BUILDS[id]);
    const s = withoutBody(new Set(), d, () => { const q = new Sculpt(rig, 0.95); q.keep(() => q.mold(() => drawItem(q, 'hips', file, g.P), fit.tube('thigh', 1), 0.005)); return q; }), geo = s.finish(); bakeNow(geo);
    const piece: Piece = { P: geo.getAttribute('position').array as Float32Array, index: geo.index!.array, tris: (geo.userData.body as number) / 3, skin: [], weight: [] }, measured = new BodyFit(d, HERO_MODELS[id]!({ ...look, gear: undefined }, 0.95).rig, BUILDS[id]);
    shiftMesh(geo, fitRig(rig, d.fit!));
    expect(piece.tris).toBeGreaterThan(100); expect(loosest(piece, new Cloud(d), 0.028)).toBe(0); expect(shows(piece, measured, 'thigh', 1, 0.002)).toBeLessThan(0.02);
  }, 60_000);
});
