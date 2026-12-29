/** Mantel der Kapitänin: Das Futter hängt an denselben Ketten wie das Segeltuch und liegt spürbar darunter, sonst stößt es beim Ausschreiten als dunkler Fleck hindurch (tools/modelle/nachbesserungen.mjs). */
import { readFileSync } from 'node:fs';
import { Triangle, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { decodeModel } from '../src/render/imported/format';

const SAIL = 'f4ecd4', LINING = 'd6c8a0';
const hex = (c: readonly number[]) => c.map((x) => Math.round(255 * Math.min(1, x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0')).join('');

it('Futter der Kapitänin folgt dem Stoff darüber', () => {
  const d = decodeModel(new Uint8Array(readFileSync('src/render/imported/data/fleet_captain.bin')).slice().buffer), P = d.position, T = d.lists[0], tone = d.looks.map((l) => hex(l.c)), of = (v: number) => tone[d.look[v]!];
  const at = (v: number) => new Vector3(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]), low = (v: number) => P[v * 3 + 1]! > 0.15 && P[v * 3 + 1]! < 0.95, share = (v: number) => { const m = new Map<number, number>(); for (let k = 0; k < 4; k++) m.set(d.skinIndex[v * 4 + k]!, (m.get(d.skinIndex[v * 4 + k]!) ?? 0) + d.skinWeight[v * 4 + k]!); return m; };
  const sail: [number[], Triangle][] = [], edge = new Set<number>(); for (let t = 0; t < T.length; t += 3) { const v = [T[t]!, T[t + 1]!, T[t + 2]!]; if (of(v[0]!) === SAIL) { sail.push([v, new Triangle(at(v[0]!), at(v[1]!), at(v[2]!))]); for (const x of v) edge.add(d.place[x]!); } }
  const p = new Vector3(), q = new Vector3(), b = new Vector3(), n = new Vector3(), seen = new Set<number>(); let count = 0, tight = 0, all = 0;
  for (const v of T) {
    if (seen.has(d.place[v]!) || edge.has(d.place[v]!) || of(v) !== LINING || !low(v)) continue; seen.add(d.place[v]!); p.copy(at(v)); let near = 9, best = sail[0]!; for (const s of sail) { s[1].closestPointToPoint(p, q); const l = q.distanceTo(p); if (l < near) { near = l; best = s; } }
    best[1].closestPointToPoint(p, q); best[1].getBarycoord(q, b); best[1].getNormal(n); const want = new Map<number, number>(); best[0].forEach((x, k) => share(x).forEach((w, bone) => want.set(bone, (want.get(bone) ?? 0) + w * b.getComponent(k)))); const own = share(v);
    count++; if (q.sub(p).dot(n) < 0.03) tight++; let sum = 0; for (const k of new Set([...want.keys(), ...own.keys()])) sum += Math.abs((want.get(k) ?? 0) - (own.get(k) ?? 0)); all += sum;
  }
  expect(count).toBeGreaterThan(40); expect(all / count, 'hängt an anderen Ketten als der Stoff').toBeLessThan(0.25); expect(tight / count, 'zu dicht am Stoff').toBeLessThan(0.1);
});
