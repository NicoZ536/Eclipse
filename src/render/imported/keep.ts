/** Teile des Bauplans, die eine Requisite aus dem Generator behält: Feuer, Rauch, Wirbel, Sinnbilder. So bleiben Bewegung und Leuchten genau, wo das Spiel sie erwartet. */
import type { Geo } from '../geo/Geo';
import { MOVE } from '../core/move';
import type { Keep, ModelHead } from './format';

/** Alles, was eine Modelldatei vom Bauplan behält; `live` ist die Kurzform für ganze Bewegungsarten */
export const keptOf = (d: Pick<ModelHead, 'keep' | 'live'>): readonly Keep[] => [...(d.keep ?? []), ...(d.live ?? []).map((what): Keep => ({ what }))];

/** Welche Dreiecke des Bauplans bleiben; je Dreieck die Nummer der ersten passenden Angabe oder −1 */
function chosen(plan: Geo, keep: readonly Keep[]): Int16Array {
  const { pos, mat, mov, idx } = plan, out = new Int16Array(idx.length / 3).fill(-1);
  for (let f = 0; f < out.length; f++) {
    const tri = [idx[f * 3]!, idx[f * 3 + 1]!, idx[f * 3 + 2]!], mid = [0, 1, 2].map((k) => tri.reduce((sum, v) => sum + pos[v * 3 + k]!, 0) / 3);
    const glows = mat[tri[0]! * 4]! > 0.5, kind = Math.round(mov[tri[0]! * 4]! * 255);
    out[f] = keep.findIndex(({ what, box }) => (what === 'glow' ? glows : what === 'move' ? kind > 0 : !what || kind === MOVE[what]) && (!box || mid.every((m, k) => m >= box[0][k]! && m <= box[1][k]!)));
  }
  return out;
}
/** Hängt die behaltenen Teile an `to`. */
export function keepParts(plan: Geo, keep: readonly Keep[], to: Geo): void {
  const known = new Map<number, number>();
  chosen(plan, keep).forEach((n, f) => {
    if (n < 0) return;
    const shift = keep[n]!.shift ?? [0, 0, 0];
    for (let c = 0; c < 3; c++) {
      const v = plan.idx[f * 3 + c]!; let i = known.get(v);
      if (i === undefined) {
        known.set(v, (i = to.pos.length / 3));
        for (let k = 0; k < 3; k++) { to.pos.push(plan.pos[v * 3 + k]! + shift[k]!); to.nor.push(plan.nor[v * 3 + k]!); to.col.push(plan.col[v * 3 + k]!); }
        for (let k = 0; k < 4; k++) { to.mat.push(plan.mat[v * 4 + k]!); to.mov.push(plan.mov[v * 4 + k]!); }
        to.tone.push(plan.tone[v]!); to.uv.push(plan.uv[v * 2]!, plan.uv[v * 2 + 1]!);
      }
      to.idx.push(i);
    }
  });
}
/** Punkte aller Teile, die das neue Modell ersetzt: An ihnen misst der Umwandler Grundfläche und Höhe. */
export function replacedPoints(plan: Geo, keep: readonly Keep[]): Float32Array {
  const of = chosen(plan, keep);
  return Float32Array.from(plan.idx.flatMap((v, i) => (of[(i / 3) | 0]! < 0 ? [plan.pos[v * 3]!, plan.pos[v * 3 + 1]!, plan.pos[v * 3 + 2]!] : [])));
}
