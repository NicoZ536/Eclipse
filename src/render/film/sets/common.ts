/** Gemeinsames der Schauplätze: Rahmen eines Bildes, Bau in Schritten, Zufall, Darsteller. */
import * as THREE from 'three';
import type { FigureLook } from '../../../contracts/sim';
import type { FilmCast } from '../../../contracts/film';
import { Rng } from '../../../core/rng';
import { THEMES, type Theme } from '../../environment/theme';
import { figureModelSteps } from '../../figures';
import { releaseModel } from '../../figures/core/release';
import { bakeSteps } from '../../figures/core/sculpt';
import { buildImported } from '../../figures/imported';
import { awaitClose } from '../../imported';
import type { Steps } from '../../figures/core/tables';
import type { FigureModel } from '../../figures/model';
import { Geo } from '../../geo/Geo';
import { Kit } from '../../props/kit';
import { propGeometry } from '../../props';
import { Puppet, type Role } from '../puppet';
import type { FilmStage } from '../stage';

/** Ein Bild: laufender Schnitt, Zeit im Schnitt, Zeit im Schauplatz, immer laufende Zeit */
export interface Shot { cut: string; t: number; dt: number; live: number; /** Beginn des Hebens in die Spielsicht in Schnittzeit */ lift: number }
export interface FilmSet { group: THREE.Group; /** Schnitt beginnt: Aufstellung herstellen */ enter(cut: string): void; update(s: Shot): void; dispose(): void }
export abstract class SetBase implements FilmSet {
  readonly group = new THREE.Group(); protected cast: Puppet[] = [];
  /** Die Bühne kennt den Schauplatz ab dem ersten Bauschritt: Bricht der Film mitten im Vorbau ab, räumt sie auch den halben weg. */
  constructor(protected readonly st: FilmStage) { this.group.visible = false; st.scene.add(this.group); st.own(this); }
  protected puppet(m: FigureModel, role: Role, parent: THREE.Object3D = this.group): Puppet { if (FILM_ONLY.has(m)) this.st.own({ dispose: () => releaseModel(m) }); const p = new Puppet(m, this.st.d.q, role); p.root.matrixAutoUpdate = true; parent.add(p.root); this.cast.push(p); return p; }
  protected prop(kind: string, variant: number, x: number, y: number, z: number, ry = 0, s = 1, theme: Theme = THEMES.woods, parent: THREE.Object3D = this.group): THREE.Mesh { const m = new THREE.Mesh(propGeometry(kind, variant, theme), this.st.mat); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
  abstract enter(cut: string): void; abstract update(s: Shot): void;
  dispose() { for (const p of this.cast) p.dispose(); this.cast.length = 0; this.st.scene.remove(this.group); }
}
/** Modelle, die nur der Film kennt. Im Vorrat der Figuren stehen sie nicht, darum gehen sie mit der Bühne. */ const FILM_ONLY = new WeakSet<FigureModel>();
/** eigenes Modell des Films in Schritten; mit `file` kommt der Körper aus der feinen Modelldatei, ohne sie gilt der Bauplan */
export function* own(make: () => FigureModel, file?: string): Steps<FigureModel> {
  yield;
  const body = file ? yield* awaitClose(file) : null, m = (body && (yield* buildImported(body, make, 1, WHOLE, WHOLE))) ?? make();
  FILM_ONLY.add(m); yield; yield* bakeSteps(m.geometry); return m;
}
/** Der Film zeigt immer das volle Netz, gröbere Stufen entstehen nicht */ const WHOLE = { body: 0.09, keep: 0.5, drop: 0.006 };
const LOOK: FigureLook = { weapon: 'none', armorTier: 1, weaponTier: 1, tint: '#5a3fa0' };
export const named = (id: string, detail: number, look: FigureLook | null = LOOK): Steps<FigureModel> => figureModelSteps(id, look, detail);
export const kit = (theme: Theme, seed: number): Kit => new Kit(new Geo(seed), theme, seed, 0);
export const rng = (n: number) => new Rng(n);
export type { FilmCast };
export const TAU = Math.PI * 2, PI = Math.PI;
export const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
