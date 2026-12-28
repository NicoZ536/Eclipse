/** Setzt eine Requisite aus Teilen einer oder mehrerer Vorlagen zusammen. Der Generator liefert Bauteile (Esse, Turm, Dach) sauberer als ganze Gebäude, und Ausbaustufen können sich Teile teilen. */
import type { Block, Settings, Vec3 } from './angaben';
import { readGlb, type Soup } from './glb';
import { boxOf } from './netz';
import { largestFaces, pieceFaces, windowFaces } from './stueck';
import { AXIS, cross, pickFaces, trimmed } from './umwandler';

/** Dreht um x, y, z (Grad), in dieser Reihenfolge */
function turn(P: Float64Array, degrees: Vec3 = [0, 0, 0]): void {
  degrees.forEach((deg, axis) => {
    if (!deg) return;
    const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180), a = (axis + 1) % 3, b = (axis + 2) % 3;
    for (let i = 0; i < P.length; i += 3) { const p = P[i + a]!, q = P[i + b]!; P[i + a] = p * c - q * s; P[i + b] = p * s + q * c; }
  });
}
function placed(source: Soup, block: Block, s: Settings): Soup {
  let soup = source;
  if (block.piece) soup = pickFaces(soup, Uint32Array.from(pieceFaces(soup.position, block.piece, s.facing, s.up)));
  if (block.window) soup = pickFaces(soup, Uint32Array.from(windowFaces(soup.position, block.window, s.facing, s.up)));
  if (block.least) soup = pickFaces(soup, Uint32Array.from(largestFaces(soup.position, block.least)));
  const z = AXIS[s.facing ?? '+z'], y = AXIS[s.up ?? '+y'], x = cross(y, z), P = Float64Array.from(soup.position);
  for (let i = 0; i < P.length; i += 3) { const p = [P[i]!, P[i + 1]!, P[i + 2]!]; [x, y, z].forEach((axis, k) => { P[i + k] = axis[0] * p[0]! + axis[1] * p[1]! + axis[2] * p[2]!; }); }
  turn(P, block.rotate);
  const { min, max } = boxOf(P), high = block.size[1] / (max[1]! - min[1]!), by = block.size.map((v, k) => (v ? v / (max[k]! - min[k]!) : high)), foot = [(min[0]! + max[0]!) / 2, min[1]!, (min[2]! + max[2]!) / 2];
  for (let i = 0; i < P.length; i++) P[i] = (P[i]! - foot[i % 3]!) * by[i % 3]!;
  turn(P, block.lean);
  for (let i = 0; i < P.length; i++) P[i]! += block.at[i % 3]!;
  soup = { ...soup, position: P };
  return block.drop ? trimmed(soup, block.drop) : soup;
}
export async function assemble(main: Soup, s: Settings, others: Record<string, Uint8Array>): Promise<Soup> {
  const read = new Map<string, Soup>(), parts: Soup[] = [];
  for (const block of s.build!) {
    let source = main;
    if (block.from) {
      const bytes = others[block.from]; if (!bytes) throw new Error(`\`build\`: Vorlage ${block.from} fehlt`);
      source = read.get(block.from) ?? await readGlb(bytes); read.set(block.from, source);
    }
    parts.push(placed(source, block, s));
  }
  // Jedes Teil bringt seine Stoffe mit; gleiche Vorlagen teilen sie sich
  const materials: Soup['materials'] = [], first = new Map<Soup['materials'], number>();
  for (const p of parts) if (!first.has(p.materials)) { first.set(p.materials, materials.length); materials.push(...p.materials); }
  const join = <T extends Float64Array | Float32Array | Uint16Array>(lists: T[]): T => { const out = new (lists[0]!.constructor as new (n: number) => T)(lists.reduce((n, l) => n + l.length, 0)); let at = 0; for (const l of lists) { out.set(l, at); at += l.length; } return out; };
  return { position: join(parts.map((p) => p.position)), uv: join(parts.map((p) => p.uv)), tone: join(parts.map((p) => p.tone)), material: join(parts.map((p) => p.material.map((m) => m + first.get(p.materials)!))), materials };
}
