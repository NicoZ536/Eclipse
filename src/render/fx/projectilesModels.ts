/** Körper der Geschosse, Flugrichtung +z, Schwerpunkt nahe dem Ursprung. */
import { finishSteps, type Steps } from '../figures/core/tables';
import type * as THREE from 'three';
import { Geo, SURF, type Paint } from '../geo/Geo';
import { box, ico, lathe, plate, rock, tube } from '../geo/Part';
import { arrowGeo } from './zonesModels';
import { frostShots } from './frostModels';
import { doorShots } from './doorModels';
import { huntShots } from './huntModels';
import { lightShots } from './lightModels';
import { morningFoeShots } from './morningFoeModels';
import { underShots } from './underModels';

export const SHOT = { arrow: 0, heavy: 1, thorn: 2, bone: 3, ice: 4, dagger: 5, boulder: 6, lance: 7, meteor: 8, bolt: 9, needle: 10, snowball: 11, /** Wärter, siehe doorModels.ts */ harpoon: 12, wheel: 13, trap: 14, soot: 15, glob: 16, net: 17, coal: 18, clapper: 19, /** Jagd, siehe huntModels.ts */ heavybolt: 20, hook: 21, bolas: 22, board: 23, mallet: 24, syringe: 25, watchbolt: 26, mirror: 27, barrel: 28, cuff: 29, vial: 30, flask: 31, pennant: 32, crate: 33, cheese: 34, sausage: 35, anchor: 36, bandage: 37, /** Wüste, siehe lightModels.ts */ linkhook: 38, disc: 39, jug: 40, blob: 41, /** Land im Morgen, siehe morningFoeModels.ts */ crow: 42, crowmid: 43, crowup: 44, shuttle: 45, housekey: 46, keyring: 47, veil: 48, /** Unterstadt */ bowl: 49, decree: 50 } as const;
/** Alle Geschosse, eines je Schritt */
export function* shotSteps(): Steps<THREE.BufferGeometry[]> {
  const iron: Paint = { c: '#c9d2e0', lo: '#2a2d36', vary: 0.1, edge: 0.9, surf: SURF.metal, gloss: 0.7 }, wood: Paint = { c: '#96714c', lo: '#3a2818', surf: SURF.wood }, feather: Paint = { c: '#efe6d2', lo: '#8a7f6c', vary: 0.2 }, bone: Paint = { c: '#e9dfc6', lo: '#6a5f48', edge: 0.5 };
  const front = (g: Geo, z: number) => { for (let i = 2; i < g.pos.length; i += 3) g.pos[i]! += z; return g; };
  const arrow = front(arrowGeo(1.15, 0.034, iron, wood, feather), 0.45), heavy = front(arrowGeo(1.6, 0.05, { ...iron, c: '#ffd98a', vivid: true }, { c: '#5a4a5e', lo: '#1d1622', surf: SURF.wood }, { c: '#8a2f3f', lo: '#3a1018', vivid: true }), 0.6);
  heavy.add(tube([[0, 0, 0.1], [0, 0, -0.5]], [0.062, 0.062], 6), { c: '#ffdf9a', glow: 1 });
  const thorn = new Geo(4), tk: Paint = { c: '#a9c46a', lo: '#2c3d16', vivid: true, edge: 0.8 }; thorn.add(tube([[0, 0.05, -0.42], [0, 0, -0.1], [0, -0.02, 0.18], [0, 0.03, 0.55]], [0.05, 0.12, 0.085, 0.004], 6, 0.2, 2), tk); for (const [z, a] of [[-0.2, 0.6], [-0.05, 2.7], [0.08, 4.4]] as const) thorn.add(lathe([[0.045, 0], [0.003, 0.24]], 4, 0, false).rotX(-0.7).move(0, 0.08, 0).rotZ(a).move(0, 0, z), tk);
  const bn = new Geo(5); bn.add(tube([[0, 0, -0.34], [0, 0.02, 0], [0, 0, 0.34]], [0.065, 0.048, 0.065], 7), bone); for (const z of [-0.38, 0.38]) for (const x of [-0.065, 0.065]) bn.add(ico(0.095, 1).move(x, 0, z), bone);
  const ice = new Geo(6), ik: Paint = { c: '#d8f3ff', lo: '#6fb4e2', vivid: true, vary: 0.25, edge: 0.9, gloss: 0.9, glow: 0.45 }; ice.add(lathe([[0.004, -0.5], [0.12, -0.12], [0.15, 0.06], [0.004, 0.75]], 6, 0, false).rotX(Math.PI / 2), ik); for (let i = 0; i < 3; i++) ice.add(lathe([[0.004, -0.2], [0.06, 0], [0.003, 0.34]], 5, 0, false).rotX(Math.PI / 2 - 0.2).move(0, 0.14, -0.18).rotZ(i * 2.094 + 0.4), ik); ice.add(tube([[0, 0.05, -0.3], [0, 0.1, 0.2]], [0.02, 0.012], 4), { c: '#eafaff', glow: 1 });
  const dag = new Geo(7), bl: [number, number][] = [[0, 0.62], [-0.085, 0.36], [-0.07, 0], [0.07, 0], [0.085, 0.36]]; dag.add(plate(bl, 0.05, 0.024).rotX(Math.PI / 2), iron); dag.add(box(0.32, 0.07, 0.08, 0.02).move(0, -0.035, -0.02), { c: '#d8a94a', lo: '#5a3a12', vivid: true, surf: SURF.metal }); dag.add(tube([[0, 0, -0.05], [0, 0, -0.32]], [0.04, 0.036], 6), wood); dag.add(plate([[0, 0.52], [-0.012, 0.05], [0.012, 0.05]], 0.06, 0.002).rotX(Math.PI / 2), { c: '#ffffff', glow: 1 });
  const bo = new Geo(8); bo.add(rock(0.62, 0.62, 0.62, 5, 2, 8), { c: '#9a93a0', lo: '#2a2732', vary: 0.2, edge: 0.7, surf: SURF.stone }); bo.add(rock(0.3, 0.26, 0.3, 9, 1, 5).move(0.42, 0.18, 0.1), { c: '#8a8490', lo: '#2a2732', vary: 0.2, edge: 0.7, surf: SURF.stone });
  const la = new Geo(9), wk: Paint = { c: '#9fdcf2', lo: '#2d7ba8', vivid: true, vary: 0.2, edge: 0.6, gloss: 1, glow: 0.4 }; la.add(lathe([[0.004, -0.7], [0.05, -0.35], [0.13, 0.05], [0.11, 0.3], [0.004, 0.72]], 8, 0, false).twist(2.2).rotX(Math.PI / 2), wk); for (const s of [0, Math.PI]) { const path: [number, number, number][] = []; for (let i = 0; i <= 12; i++) { const t = i / 12, a = s + t * 9; path.push([Math.sin(a) * (0.2 - 0.12 * t), Math.cos(a) * (0.2 - 0.12 * t), -0.6 + t * 1.1]); } la.add(tube(path, [0.012, 0.026, 0.03, 0.03, 0.028, 0.026, 0.024, 0.022, 0.02, 0.016, 0.014, 0.01, 0.005], 5), { c: '#eafcff', glow: 0.9 }); }
  // Fallender Stern: schroffer, verkohlter Brocken mit glühenden Bruchstellen
  const me = new Geo(10); me.add(rock(0.6, 0.66, 0.6, 11, 1, 7), { c: '#6a4a40', lo: '#1c1216', vary: 0.25, edge: 0.9, surf: SURF.stone }); me.add(rock(0.3, 0.3, 0.28, 4, 1, 5).move(-0.4, 0.16, 0.12), { c: '#5a4038', lo: '#1c1216', vary: 0.2, edge: 0.9, surf: SURF.stone }); for (let i = 0; i < 4; i++) { const a = i * 1.7; me.add(tube([[Math.sin(a) * 0.5, -0.38, Math.cos(a) * 0.5], [Math.sin(a + 0.25) * 0.64, -0.05, Math.cos(a + 0.25) * 0.64], [Math.sin(a - 0.1) * 0.52, 0.34, Math.cos(a - 0.1) * 0.52]], [0.02, 0.06, 0.012], 4), { c: '#ff8a1e', glow: 1 }); }
  yield; const out: THREE.BufferGeometry[] = []; for (const g of [arrow, heavy, thorn, bn, ice, dag, bo, la, me, ...frostShots(), ...doorShots(), ...huntShots(), ...lightShots(), ...morningFoeShots(), ...underShots()]) { out.push(g.build(false)); yield; }
  return out;
}
export const shotGeometries = (): THREE.BufferGeometry[] => finishSteps(shotSteps());
