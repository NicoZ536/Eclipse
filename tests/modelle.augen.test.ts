/** Leuchtende Augen bleiben in jeder Netzstufe: Am Telefon zeigt das Spiel fast nur die beiden gröberen, dort waren viele Gesichter leer. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodeModel } from '../src/render/imported/format';
// @ts-expect-error Werkzeug ohne Typen
import { FIXES } from '../tools/modelle/nachbesserungen.mjs';

interface Marks { marks?: string | string[]; box: [number, number][] }
const LIST = Object.entries(FIXES as Record<string, Marks[]>).flatMap(([name, l]) => l.filter((f) => f.marks).map((f) => [name, f] as const));
const hex = (c: readonly number[]) => c.map((x) => Math.round(Math.min(1, Math.max(0, x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)) * 255).toString(16).padStart(2, '0')).join('');

describe('Leuchtende Augen', () => {
  it('sind für alle betroffenen Gegner eingetragen', () => { expect(LIST.length).toBeGreaterThanOrEqual(24); });
  it.each(LIST)('%s: beide Augen sind von vorn in jeder Stufe zu sehen', (name, { marks, box }) => {
    const d = decodeModel(new Uint8Array(readFileSync(`src/render/imported/data/${name}.bin`)).slice().buffer), P = d.position, tones = [marks!].flat(), glows = d.looks.map((l) => tones.includes(hex(l.c)));
    const [[x0, x1], [y0, y1], [z0, z1]] = box as [[number, number], [number, number], [number, number]], N = 150, M = Math.ceil((N * (y1 - y0)) / (x1 - x0)), step = (x1 - x0) / N;
    /** sichtbare Augenpunkte rechts und links der Kopfmitte */
    const seen = d.lists.map((T) => {
      const depth = new Float32Array(N * M).fill(-9), eye = new Uint8Array(N * M);
      for (let t = 0; t < T.length; t += 3) {
        const [ax, ay, az, bx, by, bz, cx, cy, cz] = [0, 1, 2].flatMap((k) => [0, 1, 2].map((a) => P[T[t + k]! * 3 + a]!)) as [number, number, number, number, number, number, number, number, number], D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (D < 1e-10) continue;
        const own = glows[d.look[T[t]!]!] && (az + bz + cz) / 3 > z0 && (az + bz + cz) / 3 < z1 ? 1 : 0, i0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - x0) / step)), i1 = Math.min(N - 1, Math.ceil((Math.max(ax, bx, cx) - x0) / step)), j0 = Math.max(0, Math.floor((Math.min(ay, by, cy) - y0) / step)), j1 = Math.min(M - 1, Math.ceil((Math.max(ay, by, cy) - y0) / step));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = x0 + (i + 0.5) * step, y = y0 + (j + 0.5) * step, u = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / D, v = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / D, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue; const z = u * az + v * bz + w * cz, q = j * N + i; if (z > depth[q]!) { depth[q] = z; eye[q] = own; } }
      }
      let left = 0, right = 0; eye.forEach((e, q) => { if (e) { if (x0 + ((q % N) + 0.5) * step < (x0 + x1) / 2) right++; else left++; } }); return { left, right };
    });
    expect(Math.min(seen[0]!.left, seen[0]!.right), 'volles Netz').toBeGreaterThan(0);
    for (const s of [1, 2]) for (const side of ['left', 'right'] as const) expect(seen[s]![side], `Stufe ${s}, ${side}`).toBeGreaterThanOrEqual(seen[0]![side] * 0.8);
  });
  // Liegt die Haut am Auge doppelt, bekommt die Kehrseite eine eigene Tuschehülle, und die kann von nah schwarz vor dem Leuchten stehen
  it.each(Object.entries(FIXES as Record<string, (Marks & { single?: boolean })[]>).flatMap(([name, l]) => l.filter((f) => f.single).map((f) => [name, f.box] as const)))('%s: die Haut um die Augen liegt nicht doppelt', (name, box) => {
    const d = decodeModel(new Uint8Array(readFileSync(`src/render/imported/data/${name}.bin`)).slice().buffer), P = d.position;
    for (const T of d.lists) { const often = new Map<string, number>(); for (let t = 0; t < T.length; t += 3) { const v = [T[t]!, T[t + 1]!, T[t + 2]!]; if (!box.every(([lo, hi], k) => { const m = v.reduce((n, q) => n + P[q * 3 + k]!, 0) / 3; return m >= lo && m <= hi; })) continue; const key = v.map((q) => d.place[q]!).sort((a, b) => a - b).join(); often.set(key, (often.get(key) ?? 0) + 1); } expect(Math.max(...often.values())).toBe(1); }
  });
});
