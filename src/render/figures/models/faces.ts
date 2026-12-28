/**
 * Mienen der Bosse, Wärter und Hauptleute mit offenem Menschengesicht. Augen und Mund zeichnet die Modelldatei (tools/modelle/gesichter-bosse.mjs); hier bekommen sie Mimikknochen, Lidschlag, Blick und Stimme.
 */
import type { FigureLook } from '../../../contracts/sim';
import type { FigureModel } from '../model';
import { live, type Temper } from '../parts/character';
import { faceBones } from '../parts/fineface';

/** `seed` je Figur anders, sonst blinzeln alle zugleich. Runa, Gesche, Arnulf und Frauke haben ihre Miene schon im eigenen Bauplan. */
export const FACES: Record<string, Temper> = {
  house_steward: { seed: 0.31, smile: 0, beam: 0.12, lids: 0.12, gaze: 0.6 }, npc_albrecht: { seed: 0.31, smile: 0.12, beam: 0.5, lids: 0.08, gaze: 0.8 },
  cloth_weaver: { seed: 1.17, smile: 0.08, beam: 0.3, lids: 0.12, gaze: 0.5 }, snow_warden: { seed: 2.43, smile: 0, beam: 0.2, lids: 0.12, gaze: 0.6 }, frost_nurse: { seed: 3.29, smile: 0.12, beam: 0.45, lids: 0.08 },
  mill_warden: { seed: 4.61, smile: 0.1, beam: 0.6, lids: 0.1, gaze: 1.2 }, light_keeper: { seed: 6.83, smile: 0.06, beam: 0.25, lids: 0.1, gaze: 0.3 },
  net_master: { seed: 7.37, smile: 0, beam: 0.1, lids: 0.1, gaze: 0.7 }, wreck_bosun: { seed: 8.53, smile: 0, beam: 0.15, lids: 0.04 }, chain_marshal: { seed: 9.11, smile: 0, beam: 0.2, lids: 0.1, gaze: 0.8 },
  town_crier: { seed: 11.23, smile: 0.1, beam: 0.4, lids: 0, gaze: 1.3 }, councilman: { seed: 12.59, smile: 0, beam: 0.15, lids: 0.04, gaze: 1.3 },
  ash_tyrant: { seed: 15.41, smile: 0, beam: 0.1, lids: 0.04, gaze: 0.5 }, drowned_oracle: { seed: 16.67, smile: 0, beam: 0.15 }, mirror_image: { seed: 17.93, smile: 0, beam: 0.15 },
  cap_houndmaster: { seed: 18.31, smile: 0, beam: 0.12, lids: 0.06, gaze: 1.2 }, cap_banner: { seed: 19.57, smile: 0, beam: 0.3, lids: 0.02, gaze: 0.6 }, cap_drummer: { seed: 20.83, smile: 0.1, beam: 0.6, lids: 0.08 },
  cap_ferryman: { seed: 21.29, smile: 0.2, beam: 0.8, lids: 0.06 }, cap_powder: { seed: 22.49, smile: 0.35, beam: 1 }, cap_chainer: { seed: 23.71, smile: 0, beam: 0.1, lids: 0.12, gaze: 0.5 },
  cap_watcher: { seed: 24.13, smile: 0, beam: 0.08, lids: 0.04, gaze: 0.4 }, cap_twins: { seed: 25.37, smile: 0.15, beam: 0.6, lids: 0.08 }, twin_image: { seed: 25.37, smile: 0.15, beam: 0.6, lids: 0.08 }, cap_quarter: { seed: 26.91, smile: 0.12, beam: 0.6, lids: 0.08, gaze: 1.2 },
  bath_warden: { seed: 27.53, smile: 0, beam: 0.3, lids: 0.08 }, boat_warden: { seed: 28.77, smile: 0, beam: 0.3, lids: 0.08 }, belfry_warden: { seed: 29.41, lids: 0.08, gaze: 0.7 }, forge_warden: { seed: 30.19, smile: 0, beam: 0.15, lids: 0.06 }, lodge_warden: { seed: 31.63, lids: 0.08, gaze: 1.2 },
};
type Builder = (look: FigureLook, detail: number) => FigureModel;
/** Gibt allen Figuren aus `FACES` ihre Miene, auch denen, deren Bauplan nur die Knochen mitbringt */
export function faced(all: Record<string, Builder>): Record<string, Builder> {
  const o = { ...all };
  for (const [id, mood] of Object.entries(FACES)) {
    const build = o[id]; if (!build) continue;
    o[id] = (look, detail) => { const m = build(look, detail), own = m.extra; if (!m.rig.has('x_lid')) faceBones(m.rig); m.extra = (c) => { own?.(c); live(c, mood); }; return m; };
  }
  return o;
}
