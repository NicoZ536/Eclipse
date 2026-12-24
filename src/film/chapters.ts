/**
 * Drehbücher der Kapitelenden und des Schlussfilms. Bauplan: docs/KAPITELFILME.md
 * Ohne Stimme: Die Untertitel erzählen allein, im Präsens und mit „ihr“ wie die Bilder im Feuer.
 */
import type { ChapterFilmId } from '../contracts/film';
import { cutList } from './cuts';
import type { Bed, Caption, Cue, Score, Script, SetId } from './script';

/** Kapitelende: Reesa legt den Splitter ins Feuer (g1), die Splitter finden sich (g2), der Hof antwortet (g3), Blick auf das nächste Ziel (z) */
interface Close { id: ChapterFilmId; /** Schnitt mit der Antwort des Hofs */ hof: string; next: [cut: string, set: SetId]; text: [string, string, string, string]; cues: Cue[]; score: Score; beds: Bed[] }
const G2 = 7, G3 = 10.2, Z = 16, END = 22.8;
function close({ id, hof, next, text, cues, score, beds }: Close): Script {
  const at: [number, number][] = [[1.1, 5.4], [10.6, 15.5], [16.4, 19.95], [20, 22.5]];
  return {
    id, cuts: cutList([['g1', 1, 'court', G2], ['g2', 2, 'court', G3 - G2, [{ t: 1.5, k: 0.03, dur: 0.7 }]], [hof, 3, 'court', Z - G3], [next[0], 4, next[1], END - Z]]), dur: 23.3, hold: 21.6, handover: 22.8, bars: 0.4, soft: 1.1,
    voice: [], captions: at.map(([from, to], i): Caption => ({ from, to, text: text[i]! })),
    cues: [{ at: 0.4, snd: 'wx_gust', gain: 0.3 }, { at: 3.3, snd: 'loot_beam', gain: 0.4, rate: 0.8, dur: 4 }, { at: 8.4, snd: 'soul_release', gain: 0.8, rate: 0.8 }, { at: 8.5, snd: 'eclipse_shift', gain: 0.4 }, ...cues],
    score: [{ at: 0, to: Z - 0.2, track: 'hub', gain: 1, fade: 1.2, out: 1.2 }, score], beds: [{ at: 0, to: G2, snd: 'em_fire', gain: 0.35 }, { at: G2, to: Z, snd: 'em_fire', gain: 0.6 }, ...beds],
    veils: [{ color: 'black', keys: [[0, 1], [0.2, 1], [1.3, 0], [Z - 0.35, 0], [Z, 1], [Z + 0.1, 1], [Z + 0.8, 0], [21.7, 0], [22.7, 1], [23.3, 1]] }, { color: 'gold', keys: [[8.4, 0], [8.62, 0.75], [8.75, 0.75], [9.7, 0]] }],
  };
}
const WOODS = close({
  id: 'k_woods', hof: 'g3w', next: ['zw', 'hill'],
  text: ['Reesa legt den Splitter des Hirsches zu ihrem eigenen ins Feuer.', 'Viele sind losgezogen. Ihr seid die Ersten, die mit einem Splitter zurückkommen.', 'Der Splitter leuchtet in Richtung Valtheris.', 'In dieser toten Stadt liegt der zweite.'],
  cues: [{ at: 16.6, snd: 'sig_whisper', gain: 0.4 }, { at: 17, snd: 'loot_beam', gain: 0.4, rate: 0.65, dur: 4.4 }, { at: 20.4, snd: 'wx_gust', gain: 0.5, rate: 0.8 }], score: { at: Z, to: 23.3, track: 'valtheris', gain: 1, fade: 0.8, out: 1 }, beds: [{ at: Z, to: 23.3, snd: 'bed_valtheris', gain: 0.35 }],
});
const VALTHERIS = close({
  id: 'k_valtheris', hof: 'g3v', next: ['zv', 'deep'],
  text: ['Der Splitter aus Valtheris kommt dazu. Jetzt sind es drei mit dem von Reesa.', 'Das Licht reicht nun bis vor die Mauer, und die Verlorenen dort weichen zurück.', 'Der nächste Splitter liegt unter Wasser, im Versunkenen Heiligtum.', 'Dort wartet das Ertrunkene Orakel.'],
  cues: [{ at: 11.4, snd: 'fw_lost', gain: 0.5 }, { at: 13.2, snd: 'fw_lost', gain: 0.4, rate: 0.85 }, { at: 18.6, snd: 'do_breath', gain: 0.8 }], score: { at: Z, to: 23.3, track: 'sanctum', gain: 1, fade: 0.8, out: 1 }, beds: [{ at: Z, to: 23.3, snd: 'bed_sanctum', gain: 0.4 }],
});
const SANCTUM = close({
  id: 'k_sanctum', hof: 'g3s', next: ['zs', 'throne'],
  text: ['Auch der Splitter des Orakels liegt jetzt im Feuer.', 'Das Wasser im Heiligtum sinkt. Maera kann endlich zu ihrem Bruder Joren.', 'Den letzten Splitter hat Fürst Karhaz.', 'Er lebt noch, und er sitzt in den Aschelanden.'],
  cues: [{ at: 18.8, snd: 'at_breath', gain: 0.9 }, { at: 17.9, snd: 'slam', gain: 0.35, rate: 0.6 }], score: { at: Z, to: 23.3, track: 'ashlands', gain: 1, fade: 0.8, out: 1 }, beds: [{ at: Z, to: 23.3, snd: 'bed_ashlands', gain: 0.35 }],
});
const ASHLANDS = close({
  id: 'k_ashlands', hof: 'g3a', next: ['za', 'sky'],
  text: ['Karhaz ist besiegt. Reesa legt seinen Splitter zu den anderen.', 'Alle fünf Splitter sind wieder zusammen, zum ersten Mal seit hundert Jahren.', 'Mit ihnen lässt sich die Zitadelle öffnen.', 'Dort hängt die Sonne an der Kette.'],
  cues: [{ at: 11.6, snd: 'soul_release', gain: 0.9, rate: 0.65 }, { at: 12, snd: 'loot_beam', gain: 0.5, rate: 0.6, dur: 3.6 }, { at: 17.4, snd: 'em_chain', gain: 0.8, rate: 0.7, dur: 3 }, { at: 20.2, snd: 'eclipse_shift', gain: 0.5, rate: 0.8 }], score: { at: Z, to: 23.3, track: 'citadel', gain: 1, fade: 0.8, out: 1 }, beds: [{ at: Z, to: 23.3, snd: 'eclipse_bed', gain: 0.35 }],
});
/** Der Schlussfilm nach dem Herzen der Eclipse */
const CITADEL: Script = {
  id: 'k_citadel',
  cuts: cutList([['s1', 1, 'sky', 9.4, [{ t: 0.6, k: 0.06, dur: 1.6 }, { t: 2.6, k: 0.4, dur: 1.4 }]], ['s2', 2, 'sky', 7.4], ['s3', 3, 'hill', 8], ['s4', 4, 'field', 8.4], ['s5', 5, 'court', 8.6], ['s6', 6, 'court', 10], ['s7', 7, 'court', 10.4]]),
  dur: 62.7, hold: 60.4, handover: 62.2, bars: 0.4, soft: 1.4, voice: [],
  captions: [
    { from: 4.2, to: 6.4, text: 'Die Kette ist zerrissen.' }, { from: 6.45, to: 9.2, text: 'Die Sonne ist frei.' }, { from: 10, to: 12.9, text: 'Auch die beiden Sonnenhüter sind es.' }, { from: 12.95, to: 16.5, text: 'Ab heute führen sie die Sonne wieder über den Himmel.' },
    { from: 17.8, to: 20.2, text: 'Es wird Tag.' }, { from: 20.25, to: 24.3, text: 'Zum ersten Mal seit hundert Jahren scheint die Sonne auf Valtheris.' }, { from: 26.2, to: 29.2, text: 'Die Verlorenen spüren die Wärme.' }, { from: 29.25, to: 32.7, text: 'Sie legen sich hin und schlafen ein.' },
    { from: 34, to: 37.8, text: 'In der Letzten Glut stehen alle an der Mauer.' }, { from: 37.85, to: 41.2, text: 'Außer Reesa hat noch keiner einen Morgen gesehen.' }, { from: 42.8, to: 47.2, text: 'Reesa war sieben, als sie die Sonne zum letzten Mal gesehen hat.' }, { from: 47.25, to: 51.2, text: 'Hundert Jahre lang hat sie auf diesen Morgen gewartet.' }, { from: 53.4, to: 57, text: 'Ihr habt ihr die Sonne zurückgebracht.' }, { from: 57.05, to: 60.6, text: 'Ihr und allen anderen auch.' },
  ],
  cues: [
    { at: 0.5, snd: 'em_chain', gain: 0.9, rate: 0.7, dur: 2.2 }, { at: 2.55, snd: 'chain_break', gain: 1.2, rate: 0.7 }, { at: 2.6, snd: 'eclipse_blast', gain: 1.4 }, { at: 3.4, snd: 'chain_break', gain: 0.7, rate: 0.6 }, { at: 5, snd: 'soul_release', gain: 0.7, rate: 0.6 },
    { at: 11.6, snd: 'soul_release', gain: 0.6 }, { at: 17.6, snd: 'wx_gust', gain: 0.6 }, { at: 26.4, snd: 'fw_lost', gain: 0.4, rate: 0.8 }, { at: 30.6, snd: 'fw_lost', gain: 0.25, rate: 0.7 }, { at: 31.6, snd: 'soul_release', gain: 0.4, rate: 0.7 }, { at: 41.9, snd: 'wx_gust', gain: 0.25 }, { at: 53, snd: 'wx_gust', gain: 0.35 },
  ],
  score: [{ at: 0, to: 2.5, track: 'boss_eclipse_heart', gain: 0.6, fade: 0.6, out: 0.1 }, { at: 4, to: 33, track: 'title', gain: 0.95, fade: 2, out: 1.6 }, { at: 33.2, to: 62.7, track: 'hub', gain: 1.1, fade: 1.8, out: 1.4 }],
  beds: [{ at: 0, to: 2.5, snd: 'eclipse_bed', gain: 0.4 }, { at: 16.8, to: 33.2, snd: 'bed_woods', gain: 0.3 }, { at: 33.2, to: 62.7, snd: 'bed_hub', gain: 0.35 }],
  veils: [
    { color: 'black', keys: [[0, 1], [0.2, 1], [1.2, 0], [24.5, 0], [24.8, 0.8], [25.4, 0], [32.9, 0], [33.2, 1], [33.9, 0]] }, { color: 'white', keys: [[2.58, 0], [2.64, 1], [2.76, 1], [3.7, 0], [60.5, 0], [62, 1], [62.7, 1]] }, { color: 'gold', keys: [[16.3, 0], [16.8, 0.9], [17.5, 0], [41.5, 0], [41.8, 0.7], [42.5, 0]] },
  ],
};
export const CHAPTER_SCRIPTS: Record<ChapterFilmId, Script> = { k_woods: WOODS, k_valtheris: VALTHERIS, k_sanctum: SANCTUM, k_ashlands: ASHLANDS, k_citadel: CITADEL };
