/** Gerüst eines Films, der noch nicht gebaut ist: eine ruhige Einstellung, damit Vorschau und Werkzeuge schon laufen. Im Spiel kommt es nie vor (live.ts). */
import type { LateFilmId } from '../contracts/film';
import type { CamPath } from './camera';
import { cutList } from './cuts';
import type { Script } from './script';

export function draft(id: LateFilmId): { SCRIPT: Script; CAMS: Record<string, CamPath> } {
  const cut = `${id}_1`, dur = 8;
  return {
    SCRIPT: { id, cuts: cutList([[cut, 1, id, dur]]), dur, hold: 6.4, handover: 7.6, bars: 0.4, soft: 1, voice: [], captions: [{ from: 1, to: 6, text: `Gerüst: ${id}` }], cues: [], score: [], beds: [], veils: [{ color: 'black', keys: [[0, 1], [0.2, 1], [1, 0], [6.5, 0], [7.5, 1], [dur, 1]] }] },
    CAMS: { [cut]: { hand: 0.01, wide: [{ t: 0, p: [0.6, 1.7, 6.4], l: [0, 1.1, 0], fov: 34 }, { t: dur, p: [-0.4, 1.6, 5.6], l: [0, 1.1, 0] }], tall: [{ t: 0, p: [0.4, 1.8, 8.4], l: [0, 1.1, 0], fov: 42 }, { t: dur, p: [-0.3, 1.7, 7.6], l: [0, 1.1, 0] }] } },
  };
}
