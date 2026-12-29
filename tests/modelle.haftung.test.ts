/** Schädel, Ohren und Geweih drehen sich als ein Stück; eine Hand, die eine Waffe führt, hängt an ihrem Handknochen. */
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodeModel, type MeshData } from '../src/render/imported/format';

const DIRS = ['src/render/imported/data', 'src/render/imported/close'];
const figures = DIRS.flatMap((dir) => readdirSync(dir).filter((f) => f.endsWith('.bin')).map((f) => ({ name: `${dir.split('/').at(-1)}/${f}`, m: decodeModel(Uint8Array.from(readFileSync(`${dir}/${f}`)).buffer) }))).filter((f) => f.m.kind === 'figure');
/** Anteil der Kopfregion, der an anderen Knochen als denen des Kopfes hängt */
function loose(m: MeshData): number {
  const names = m.bones!, head = names.indexOf('head'); if (head < 0) return 0;
  const [hx, hy, hz] = [0, 1, 2].map((k) => m.rest![head * 3 + k]!) as [number, number, number], quad = names.includes('neck2'), own = names.map((b) => /^(head|jaw|x_|ear|hair|zopf|braid)/.test(b)); let n = 0, off = 0;
  for (let i = 0; i < m.n; i++) {
    const x = m.position[i * 3]!, y = m.position[i * 3 + 1]!, z = m.position[i * 3 + 2]!; if (quad ? z <= hz + 0.03 || y <= hy - 0.3 : y <= hy + 0.06 || Math.abs(x - hx) >= 0.16 || Math.abs(z - hz) >= 0.2) continue;
    let all = 0, held = 0; for (let k = 0; k < 4; k++) { const w = m.skinWeight[i * 4 + k]!; all += w; if (own[m.skinIndex[i * 4 + k]!]) held += w; } n++; off += 1 - held / all > 0.08 ? 1 - held / all : 0;
  }
  return n ? off / n : 0;
}
/** Fläche des feinsten Netzes, die überwiegend an diesem Knochen hängt (m²) */
function area(m: MeshData, bone: string): number {
  const id = m.bones!.indexOf(bone), T = m.lists[0], P = m.position; let sum = 0;
  for (let t = 0; t < T.length; t += 3) {
    let on = 0; for (let c = 0; c < 3; c++) { let w = 0; for (let k = 0; k < 4; k++) if (m.skinIndex[T[t + c]! * 4 + k] === id) w += m.skinWeight[T[t + c]! * 4 + k]!; if (w > 0.5) on++; } if (on < 2) continue;
    const at = (c: number, k: number) => P[T[t + c]! * 3 + k]!, u = [0, 1, 2].map((k) => at(1, k) - at(0, k)), v = [0, 1, 2].map((k) => at(2, k) - at(0, k)); sum += Math.hypot(u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!) / 2;
  }
  return sum;
}

/** Hier liegt neben dem Schädel anderes im Messfeld: Schulterfels, Panzer und Flügeldecken, Rückenpelz, Schulterplatten, Mantelkragen (in Bildern geprüft) */
const BESIDE: Record<string, number> = { 'data/glacier.bin': 0.26, 'data/glass_beetle.bin': 0.55, 'data/snow_lurker.bin': 1, 'data/sol_shield.bin': 0.19, 'close/film_keeper_s.bin': 0.15 };

describe('Köpfe und Hände der Modelldateien', () => {
  it('Schädel, Ohren und Geweih hängen am Kopf, nicht am Hals', () => { expect(figures.length).toBeGreaterThan(100); expect(figures.map((f) => [f.name, +loose(f.m).toFixed(3)] as const).filter(([name, k]) => k > (BESIDE[name] ?? 0.12))).toEqual([]); });
  it('beide Hände hängen an ihren Handknochen', () => {
    /** Klauen und Fäuste kommen hier vom Bauplan */ const DRAWN = ['data/snow_lurker.bin', 'data/high_priest.bin', 'close/film_karhaz.bin'];
    const thin = figures.filter((f) => ['handL', 'handR'].every((b) => f.m.bones!.includes(b)) && !DRAWN.includes(f.name)).map((f) => { const l = area(f.m, 'handL'), r = area(f.m, 'handR'); return [f.name, +(Math.min(l, r) / Math.max(l, r, 1e-9)).toFixed(2)] as const; }); expect(thin.filter(([, k]) => k < 0.45)).toEqual([]);
  });
});
