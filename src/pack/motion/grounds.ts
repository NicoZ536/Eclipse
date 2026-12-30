/** Leere Bühnen für eigene Filme: ein Boden mit etwas Bewuchs, Weite und Licht. Alles Weitere stellt der Film selbst hin. */
import * as THREE from 'three';
import { noise3 } from '../../render/core/noise';
import * as MOODS from '../../render/film/moods';
import type { FilmSet } from '../../render/film/sets/common';
import type { FilmStage, Mood } from '../../render/film/stage';
import type { Steps } from '../../render/figures/core/tables';
import { Geo, SURF, type Paint } from '../../render/geo/Geo';

interface Look { mood: Mood; paint: Paint | null; bump: number; flat: number }
const LOOKS: Record<string, Look> = {
  meadow: { mood: MOODS.MORNING, paint: { c: '#5f7a3c', lo: '#33421f' }, bump: 0.5, flat: 7 }, snow: { mood: { ...MOODS.WINTER, far: 90, drift: null }, paint: { c: '#dfe8f4', lo: '#8fa0c4' }, bump: 0.6, flat: 7 }, sand: { mood: MOODS.SANDS_DAWN, paint: { c: '#d8b27a', lo: '#8a6238' }, bump: 0.8, flat: 7 },
  stone: { mood: MOODS.COURT, paint: { c: '#83788e', lo: '#443a54' }, bump: 0.12, flat: 9 }, ash: { mood: MOODS.THRONE, paint: { c: '#5a4c54', lo: '#2a2028' }, bump: 0.55, flat: 7 }, night: { mood: MOODS.FIELD, paint: { c: '#3f5038', lo: '#1c2620' }, bump: 0.5, flat: 7 }, void: { mood: MOODS.DARK, paint: null, bump: 0, flat: 0 },
};
export function* groundSet(st: FilmStage, id: string): Steps<FilmSet> {
  const l = LOOKS[id] ?? LOOKS.meadow!, group = new THREE.Group(); group.visible = false; st.scene.add(group);
  if (l.paint) { /* In der Mitte eben, damit Figuren stehen; außen eine Mulde aus sanften Hängen. Flach auslaufender Boden stünde am Horizont so schräg zur Kamera, dass der Tuschestil ihn für eine Kante hielte und vergoldete. */ const h = (x: number, z: number) => { const d = Math.max(0, Math.hypot(x, z) - l.flat), k = Math.min(1, d / 5), slope = d < 19 ? 0.25 * d : Math.max(-6, 4.75 - (d - 19) * 0.5); return k * k * slope + k * l.bump * 2.6 * (noise3(x * 0.13, 0.3, z * 0.13) - 0.45) * Math.min(1, d / 9); }; yield; st.mesh(st.land(h, -42, 42, -42, 42, 64, 64, { surf: SURF.leaf, vary: 0.14, ...l.paint }), group, false); }
  yield; return { group, enter: () => st.reach(0, 1, 0, 7), update: () => st.mood(l.mood), dispose: () => { st.scene.remove(group); } };
}
