/**
 * Ende des Wüstenkapitels (Etappe 4): Nesrin kommt vom Turm herunter, die Lampen am Weg gehen wieder an, und über den Dünen wird es ein kleines bisschen heller.
 * Ohne Stimme, wie die Filme der Frostkrone: Die Untertitel erzählen allein, im Präsens und mit „ihr“. Schauplatz: render/film/sets/dunes.ts
 */
import type { CamPath } from './camera';
import { cutList } from './cuts';
import type { Script } from './script';

export const SANDS_SCRIPT: Script = {
  id: 'f_sands', cuts: cutList([['l1', 1, 'dunes', 8.4], ['l2', 2, 'dunes', 7.6], ['l3', 3, 'dunes', 8]]), dur: 24, hold: 22, handover: 23.4, bars: 0.4, soft: 1.1, voice: [],
  captions: [
    { from: 1.1, to: 4.3, text: 'Nesrin kommt vom Turm herunter, zum ersten Mal seit hundert Jahren.' }, { from: 4.35, to: 8, text: '„Ihr habt mir meine Lampen gebracht“, sagt sie. „Und ich habe euch Diebe genannt.“' },
    { from: 9.1, to: 12, text: 'Eine Lampe nach der anderen geht wieder an.' }, { from: 12.05, to: 15.4, text: 'Wer jetzt noch in der Wüste unterwegs ist, findet nach Hause.' },
    { from: 16.8, to: 19.5, text: 'Tarik packt schon seinen Koffer. Er kommt mit zu euch.' }, { from: 19.55, to: 22.8, text: 'Und ganz hinten über den Dünen wird es ein kleines bisschen heller.' },
  ],
  cues: [
    { at: 0.5, snd: 'wx_gust', gain: 0.45, rate: 0.8 }, { at: 2.2, snd: 'lever', gain: 0.3, rate: 0.8 }, { at: 5.6, snd: 'soul_release', gain: 0.5, rate: 0.7 },
    { at: 8.9, snd: 'imp_fire', gain: 0.5 }, { at: 9.8, snd: 'imp_fire', gain: 0.5, rate: 0.95 }, { at: 10.7, snd: 'imp_fire', gain: 0.45, rate: 0.9 }, { at: 11.6, snd: 'imp_fire', gain: 0.4, rate: 0.85 }, { at: 12.5, snd: 'imp_fire', gain: 0.35, rate: 0.8 }, { at: 13, snd: 'soul_release', gain: 0.4, rate: 0.8 },
    { at: 16.4, snd: 'wx_gust', gain: 0.35, rate: 0.7 }, { at: 19.4, snd: 'loot_beam', gain: 0.3, rate: 0.6, dur: 4 },
  ],
  score: [{ at: 0, to: 15.8, track: 'title', gain: 0.9, fade: 1.6, out: 1.2 }, { at: 16, to: 24, track: 'hub', gain: 1.1, fade: 1.2, out: 1 }],
  beds: [{ at: 0, to: 8.4, snd: 'bed_ashlands', gain: 0.25 }, { at: 8.4, to: 16, snd: 'em_fire', gain: 0.3 }, { at: 16, to: 24, snd: 'bed_ashlands', gain: 0.2 }],
  veils: [{ color: 'black', keys: [[0, 1], [0.2, 1], [1.3, 0], [8.1, 0], [8.4, 0.9], [8.9, 0], [15.7, 0], [16, 1], [16.7, 0]] }, { color: 'white', keys: [[22.1, 0], [23.3, 1], [24, 1]] }],
};

export const SANDS_CAMS: Record<string, CamPath> = {
  // Nesrin am Fuß des Turms, die Gruppe steht davor
  l1: { hand: 0.012,
    wide: [{ t: 0, p: [4.6, 2.2, 5.4], l: [-0.6, 3.4, -5.6], fov: 44 }, { t: 3.4, p: [3.6, 1.9, 4.2], l: [-0.3, 2.3, -3.6], fov: 40 }, { t: 8.4, p: [2.4, 1.9, 2.4], l: [-0.2, 2.1, -3], fov: 34 }],
    tall: [{ t: 0, p: [3.4, 2.2, 8.2], l: [-0.4, 3.8, -5.6], fov: 54 }, { t: 3.4, p: [2.8, 1.9, 6.6], l: [-0.2, 2.5, -3.6], fov: 50 }, { t: 8.4, p: [1.9, 1.9, 4.2], l: [-0.1, 2.2, -3], fov: 44 }] },
  // Den Weg hinunter, auf dem eine Lampe nach der anderen angeht
  l2: { hand: 0.016,
    wide: [{ t: 0, p: [-1.2, 3, -1], l: [0.4, 1, 14], fov: 44 }, { t: 7.6, p: [-0.4, 5.6, 0.6], l: [0, 0.6, 26], fov: 42 }],
    tall: [{ t: 0, p: [-0.8, 3.4, -3], l: [0.2, 1.2, 14], fov: 56 }, { t: 7.6, p: [-0.2, 6, -1.2], l: [0, 0.8, 26], fov: 54 }] },
  // Tarik mit seinem Gepäck, dahinter der Turm und der helle Streifen
  l3: { hand: 0.012,
    wide: [{ t: 0, p: [2.7, 1.5, 16.6], l: [1.5, 1.35, 10.4], fov: 38 }, { t: 3.2, p: [2.2, 1.9, 17.6], l: [0.6, 2, 8], fov: 42 }, { t: 8, p: [1.2, 4.2, 20.4], l: [-0.6, 5, -10], fov: 46 }],
    tall: [{ t: 0, p: [2.4, 1.5, 17.8], l: [1.5, 1.5, 10.4], fov: 48 }, { t: 3.2, p: [2, 1.9, 19.2], l: [0.8, 2.3, 8], fov: 52 }, { t: 8, p: [1, 4.2, 22.6], l: [-0.4, 5.6, -10], fov: 56 }] },
};
