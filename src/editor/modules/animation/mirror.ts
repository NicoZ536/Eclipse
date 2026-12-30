/** Spiegelt links und rechts. Reine Zahlen, für Fenster und Spielteil gleich. */
import type { PoseDoc, Track } from '../../../pack/shape/clips';
import type { Handle } from '../../../pack/shape/keys';

/** Gegenstück eines Knochens auf der anderen Seite; ohne Seite er selbst */
export const otherSide = (b: string): string => b.replace(/([LR])([UMF]?)$/, (_, s: string, x: string) => (/^(sh|arm|fore|hand|wpn|leg|shin|foot|toe|front|back|x_(mouth|brow|eye|lid|low|ear))/.test(b) ? (s === 'L' ? 'R' : 'L') : s) + x);
const rot = (v: readonly number[]) => [v[0]!, -v[1]! + 0, -v[2]! + 0], pos = (v: readonly number[]) => [-v[0]! + 0, v[1]!, v[2]!];
export function mirrorTracks(tracks: readonly Track[]): Track[] {
  return tracks.map((t) => { const turn = t.prop === 'rot', move = t.prop === 'pos', grip = (l: Handle[]) => l.map((h, c): Handle => [h[0], (turn ? c > 0 : move && c === 0) ? -h[1] + 0 : h[1]]); return { ...t, bone: otherSide(t.bone), keys: t.keys.map((k) => ({ ...k, v: turn ? rot(k.v) : move ? pos(k.v) : [...k.v], ...(k.i ? { i: grip(k.i) } : {}), ...(k.o ? { o: grip(k.o) } : {}) })) }; });
}
export const mirrorBones = (b: PoseDoc['bones']): PoseDoc['bones'] => Object.fromEntries(Object.entries(b).map(([n, x]) => [otherSide(n), { ...(x.rot ? { rot: rot(x.rot) } : {}), ...(x.pos ? { pos: pos(x.pos) } : {}) }]));
