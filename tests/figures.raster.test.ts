/** Bewegungen liegen verdichtet im Speicher: Stehende Kanäle nur einmal. Jede Pose muss auf das letzte Bit die des vollen Rasters sein. */
import { describe, expect, it } from 'vitest';
import { STATES } from '../src/render/figures/anim/reactions';
import { stancePose } from '../src/render/figures/anim/clips';
import { QUAD_GESTURES, quadStance } from '../src/render/figures/anim/quad';
import { C, bakeClip, newPose, sampleClip, type Clip, type ClipOpt, type Key, type Pose } from '../src/render/figures/anim/pose';

/** Abfrage auf dem vollen Raster, wie sie vor der Verdichtung war */
function plain(c: Clip, d: Float32Array, u: number): Pose {
  const out = newPose(), n = c.frames, f = Math.min(n, Math.max(0, (u / c.end) * n)), i = Math.min(n - 1, Math.floor(f)), t = f - i, N = C.N, t2 = t * t, t3 = t2 * t;
  const b = i * N, a = i > 0 ? b - N : c.loop ? (n - 1) * N : b, e = b + N, g = i < n - 1 ? e + N : c.loop ? N : e, wa = -0.5 * t3 + t2 - 0.5 * t, wb = 1.5 * t3 - 2.5 * t2 + 1, we = -1.5 * t3 + 2 * t2 + 0.5 * t, wg = 0.5 * t3 - 0.5 * t2;
  for (let j = 0; j < N; j++) out[j] = d[a + j]! * wa + d[b + j]! * wb + d[e + j]! * we + d[g + j]! * wg; return out;
}
const same = (stance: Pose, k: Key[], o: ClipOpt | undefined, paws: boolean) => {
  let full: Float32Array | null = null; const c = bakeClip(stance, k, { ...o, post: (r) => { o?.post?.(r); full = r.data; } }, paws); expect(c.data).toEqual(full); expect(c.vary.length).toBe((c.frames + 1) * c.ways.length);
  const out = newPose(); for (let i = -2; i <= 402; i++) { const u = (i / 400) * c.end; sampleClip(c, u, out); expect(out).toEqual(plain(c, full!, u)); } return c.vary.length / full!.length;
};
describe('verdichtetes Raster', () => {
  it('Zustände in drei Stilen', () => { for (const style of ['shield', 'staff', 'focus'] as const) for (const l of Object.values(STATES)) for (const m of l ?? []) same(stancePose(style), m.k, m.o, false); });
  it('Vierbeiner', () => { for (const m of QUAD_GESTURES) expect(same(quadStance('wolf'), m.k, m.o, true)).toBeLessThan(1); });
  it('Schleife, Haltepose und nichts Bewegtes', () => { const s = stancePose('shield'); same(s, [{ u: 0, hip: [0, 0, 0] }, { u: 0.5, hip: [0, 0.1, 0] }, { u: 1, hip: [0, 0, 0] }], { phased: false, loop: true }, false); same(s, [{ u: 0.4, head: [0, 0.4, 0] }], { hold: true }, false); expect(same(s, [], {}, false)).toBe(0); });
});
