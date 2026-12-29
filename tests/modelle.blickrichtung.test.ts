/** Köpfe schauen in der Ruhelage geradeaus: Ein schief modellierter Kopf sieht am Helden vorbei und kippt beim Nicken schräg weg. Gemessen wird die Spiegelachse des Gesichts von vorn. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { figureModel } from '../src/render/figures';
// @ts-expect-error Werkzeug ohne Typen
import { FIXES } from '../tools/modelle/nachbesserungen.mjs';

const TURNED = Object.entries(FIXES as Record<string, { straight?: number }[]>).filter(([, l]) => l.some((f) => f.straight)).map(([name]) => name), N = 32, FAR = -9;

/** Winkel (Grad), um den das Gesicht zu seiner linken Seite schaut */
function facing(id: string): number {
  const m = figureModel(id as never, null, 1) as any, g = m.solid ?? m.geometry, P = g.getAttribute('position'), I = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), T = g.index!.array, rig = m.rig, h = rig.id('head'), hx = rig.pos[h * 3], hz = rig.pos[h * 3 + 2];
  const under = new Set([h]); rig.names.forEach((_: string, i: number) => { if (under.has(rig.parent[i])) under.add(i); });
  const own = (v: number) => { let s = 0; for (let k = 0; k < 4; k++) if (under.has(I.getComponent(v, k))) s += W.getComponent(v, k); return s; };
  let y0 = 9, y1 = -9; for (let v = 0; v < P.count; v++) if (own(v) > 0.9) { y0 = Math.min(y0, P.getY(v)); y1 = Math.max(y1, P.getY(v)); }
  const eyes = rig.has('x_gaze') ? rig.pos[rig.id('x_gaze') * 3 + 1] : NaN, lo = eyes ? eyes - 0.14 : y0 + (y1 - y0) * 0.2, hi = eyes ? eyes + 0.05 : y0 + (y1 - y0) * 0.75, half = 0.1 * (y1 - y0 > 0.525 ? 1.5 : 1), faces: number[][] = [];
  for (let t = 0; t < T.length; t += 3) { const v = [T[t]!, T[t + 1]!, T[t + 2]!]; if (v.every((q) => own(q) > 0.6) && v.some((q) => P.getY(q) > lo && P.getY(q) < hi)) faces.push(v.flatMap((q) => [P.getX(q) - hx, P.getY(q), P.getZ(q) - hz])); }
  /** mittlerer Tiefenunterschied zwischen linker und rechter Hälfte, wenn das Gesicht um `a` zurückgedreht und um `off` verschoben von vorn gesehen wird */
  const uneven = (a: number, off: number) => {
    const c = Math.cos(a), s = Math.sin(a), map = new Float32Array(N * N).fill(FAR);
    for (const f of faces) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = [0, 3, 6].flatMap((k) => [f[k]! * c - f[k + 2]! * s - off, f[k + 1]!, f[k]! * s + f[k + 2]! * c]) as [number, number, number, number, number, number, number, number, number], D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (D < 1e-10) continue;
      const px = (x: number) => ((x + half) / (2 * half)) * N, py = (y: number) => ((y - lo) / (hi - lo)) * N;
      for (let j = Math.max(0, Math.floor(py(Math.min(ay, by, cy)))); j <= Math.min(N - 1, py(Math.max(ay, by, cy))); j++) for (let i = Math.max(0, Math.floor(px(Math.min(ax, bx, cx)))); i <= Math.min(N - 1, px(Math.max(ax, bx, cx))); i++) {
        const x = ((i + 0.5) / N) * 2 * half - half, y = lo + ((j + 0.5) / N) * (hi - lo), u = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / D, v = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / D, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue;
        map[j * N + i] = Math.max(map[j * N + i]!, u * az + v * bz + w * cz);
      }
    }
    let sum = 0, n = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N / 2; i++) { const l = map[j * N + i]!, r = map[j * N + N - 1 - i]!; if (l === FAR && r === FAR) continue; n++; sum += Math.min(0.03, Math.abs(l - r)); } return n ? sum / n : 1;
  };
  let best = 1, angle = 0; for (let a = -24; a <= 32; a += 2) for (let off = -0.05; off <= 0.0501; off += 0.01) { const s = uneven((a * Math.PI) / 180, off); if (s < best) { best = s; angle = a; } } return angle;
}

describe('Blickrichtung', () => {
  it.each(TURNED)('%s schaut geradeaus', (id) => { expect(Math.abs(facing(id)), 'Grad neben der Vorwärtsrichtung').toBeLessThanOrEqual(4); }, 60_000);
});
