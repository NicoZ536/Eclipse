/** Teile einer Figur für den Film weglassen: Werkzeuge, die der Film selbst führt. Die Tuschekontur steht im Netz hinter dem Körper, ihre Grenze (`userData.body`) wandert mit. */
import type * as THREE from 'three';
import type { FigureModel } from '../../figures/model';
import { releaseModel } from '../../figures/core/release';
import type { FilmStage } from '../stage';

/** Baut die Dreiecksliste neu: `drop` bekommt die drei Ecken; `extra` und `rim` kommen ans Ende von Körper und Kontur */
export function reindex(g: THREE.BufferGeometry, drop: (a: number, b: number, c: number) => boolean, extra: readonly number[] = [], rim: readonly number[] = []) {
  const idx = g.index!, edge = (g.userData.body as number | undefined) ?? idx.count, parts: [number[], number[]] = [[], []];
  for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2); if (!drop(a, b, c)) parts[i < edge ? 0 : 1].push(a, b, c); }
  const body = [...parts[0], ...extra]; g.setIndex([...body, ...parts[1], ...rim]); g.userData = { ...g.userData, body: body.length };
}
/** Knochen, an dem ein Punkt am stärksten hängt */
export function boneAt(m: FigureModel): (i: number) => string {
  const J = m.geometry.getAttribute('skinIndex'), W = m.geometry.getAttribute('skinWeight') as THREE.BufferAttribute | undefined, names = m.rig.names;
  return (i) => { let b = 0; if (W) for (let k = 1; k < J.itemSize; k++) if (W.getComponent(i, k) > W.getComponent(i, b)) b = k; return names[J.getComponent(i, b)]!; };
}
/** Eigene Fassung eines geteilten Modells ohne die Teile an den Knochen `gone`; sie geht mit der Bühne. `key` mit `film_` heißt: Der Film führt Hände und Beine selbst, nichts weicht aus. */
export function without(st: FilmStage, m: FigureModel, gone: RegExp, key = m.key): FigureModel {
  const { close: _c, far: _f, solid: _s, finer: _n, limits: _l, ...rest } = m, of = boneAt(m), geometry = m.geometry.clone();
  reindex(geometry, (a, b, c) => gone.test(of(a)) && gone.test(of(b)) && gone.test(of(c)));
  return filmOnly(st, { ...rest, key, geometry });
}
export const filmOnly = (st: FilmStage, m: FigureModel): FigureModel => { st.own({ dispose: () => releaseModel(m) }); return m; };
