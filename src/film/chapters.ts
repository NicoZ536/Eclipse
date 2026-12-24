/**
 * Drehbücher der Kapitelenden und des Schlussfilms. Bauplan: docs/KAPITELFILME.md
 * Reesa erzählt selbst, wie im Anfangsfilm. Längen und Satzanfänge sind an den Aufnahmen gemessen.
 */
import type { ChapterFilmId } from '../contracts/film';
import { cutList, speak, type Line } from './cuts';
import type { Cue, Script, SetId } from './script';

/** Kapitelende: Reesa legt den Splitter ins Feuer (g1), die Splitter finden sich (g2), der Hof antwortet (g3), Blick auf das nächste Ziel (z). Die letzte Einstellung ist so lang, wie Reesa spricht. */
interface Close { id: ChapterFilmId; /** Schnitt mit der Antwort des Hofs */ hof: string; next: [cut: string, set: SetId]; /** Zeilen am Feuer, im Hof, zum Ziel: Länge der Aufnahme, dann die Sätze */ say: [Said, Said, Said]; cues: Cue[]; track: string; bed: [snd: string, gain: number] }
type Said = [dur: number, ...said: [from: number, text: string][]];
const G2 = 7, G3 = 10.2, Z = 16, SAY = [1.2, 10.5, Z + 0.6] as const;
function close({ id, hof, next, say, cues, track, bed }: Close): Script {
  const hold = Math.ceil((SAY[2] + say[2][0] + 0.5) * 10) / 10, handover = Math.round((hold + 1.2) * 10) / 10, dur = Math.round((hold + 1.7) * 10) / 10;
  return {
    id, cuts: cutList([['g1', 1, 'court', G2], ['g2', 2, 'court', G3 - G2, [{ t: 1.5, k: 0.03, dur: 0.7 }]], [hof, 3, 'court', Z - G3], [next[0], 4, next[1], handover - Z]]), dur, hold, handover, bars: 0.4, soft: 1.1,
    ...speak(say.map(([len, ...said], i): Line => [`${id}_${i + 1}`, SAY[i]!, len, ...said])),
    cues: [{ at: 0.4, snd: 'wx_gust', gain: 0.3 }, { at: 3.3, snd: 'loot_beam', gain: 0.4, rate: 0.8, dur: 4 }, { at: 8.4, snd: 'soul_release', gain: 0.8, rate: 0.8 }, { at: 8.5, snd: 'eclipse_shift', gain: 0.4 }, ...cues],
    score: [{ at: 0, to: Z - 0.2, track: 'hub', gain: 1, fade: 1.2, out: 1.2 }, { at: Z, to: dur, track, gain: track === 'sanctum' ? 0.72 : 1, fade: 0.8, out: 1 }], beds: [{ at: 0, to: G2, snd: 'em_fire', gain: 0.35 }, { at: G2, to: Z, snd: 'em_fire', gain: 0.6 }, { at: Z, to: dur, snd: bed[0], gain: bed[1] }],
    veils: [{ color: 'black', keys: [[0, 1], [0.2, 1], [1.3, 0], [Z - 0.35, 0], [Z, 1], [Z + 0.1, 1], [Z + 0.8, 0], [hold + 0.1, 0], [hold + 1.1, 1], [dur, 1]] }, { color: 'gold', keys: [[8.4, 0], [8.62, 0.75], [8.75, 0.75], [9.7, 0]] }],
  };
}
const WOODS = close({
  id: 'k_woods', hof: 'g3w', next: ['zw', 'hill'],
  say: [
    [2.93, [0, 'Ich lege den Splitter des Hirsches zu meinem ins Feuer.']],
    [4.74, [0, 'Viele sind losgezogen.'], [1.82, 'Ihr seid die Ersten, die mit einem Splitter zurückkommen.']],
    [5.61, [0, 'Euer Splitter leuchtet in Richtung Valtheris.'], [2.86, 'Dort, in der toten Stadt, liegt der zweite.']],
  ],
  cues: [{ at: 16.6, snd: 'sig_whisper', gain: 0.4 }, { at: 17, snd: 'loot_beam', gain: 0.4, rate: 0.65, dur: 4.4 }, { at: 20.4, snd: 'wx_gust', gain: 0.5, rate: 0.8 }], track: 'valtheris', bed: ['bed_valtheris', 0.35],
});
const VALTHERIS = close({
  id: 'k_valtheris', hof: 'g3v', next: ['zv', 'deep'],
  say: [
    [4.01, [0, 'Jetzt kommt der Splitter aus Valtheris dazu.'], [2.57, 'Mit meinem sind es drei.']],
    [4.91, [0, 'Unser Licht reicht nun bis vor die Mauer.'], [2.7, 'Seht, die Verlorenen weichen zurück.']],
    [6.78, [0, 'Der nächste Splitter liegt unter Wasser, im Versunkenen Heiligtum.'], [4.1, 'Dort wartet das Ertrunkene Orakel auf euch.']],
  ],
  cues: [{ at: 11.4, snd: 'fw_lost', gain: 0.5 }, { at: 13.2, snd: 'fw_lost', gain: 0.4, rate: 0.85 }, { at: 18.6, snd: 'do_breath', gain: 0.8 }], track: 'sanctum', bed: ['bed_sanctum', 0.4],
});
const SANCTUM = close({
  id: 'k_sanctum', hof: 'g3s', next: ['zs', 'throne'],
  say: [
    [3.03, [0, 'Jetzt gebe ich auch den Splitter des Orakels ins Feuer.']],
    [4.73, [0, 'Das Wasser im Heiligtum sinkt.'], [2.28, 'Endlich kann Maera zu ihrem Bruder Joren.']],
    [6.58, [0, 'Einer fehlt noch.'], [1.44, 'Ich fürchte, den hat Fürst Karhaz.'], [4.02, 'Dann lebt er noch, draußen in den Aschelanden.']],
  ],
  cues: [{ at: 18.8, snd: 'at_breath', gain: 0.9 }, { at: 17.9, snd: 'slam', gain: 0.35, rate: 0.6 }], track: 'ashlands', bed: ['bed_ashlands', 0.35],
});
const ASHLANDS = close({
  id: 'k_ashlands', hof: 'g3a', next: ['za', 'sky'],
  say: [
    [3.56, [0, 'Karhaz ist besiegt.'], [1.73, 'Ich lege seinen Splitter zu den anderen.']],
    [5, [0, 'Alle fünf Splitter sind wieder zusammen.'], [2.55, 'Zum ersten Mal seit hundert Jahren.']],
    [5.23, [0, 'Mit ihnen öffnet sich die Zitadelle.'], [2.28, 'Dort hängt die Sonne an der Kette.'], [4.1, 'Holt sie uns zurück.']],
  ],
  cues: [{ at: 11.6, snd: 'soul_release', gain: 0.4, rate: 0.65 }, { at: 12, snd: 'loot_beam', gain: 0.35, rate: 0.6, dur: 3.6 }, { at: 17.4, snd: 'em_chain', gain: 0.3, rate: 0.7, dur: 3 }, { at: 20.2, snd: 'eclipse_shift', gain: 0.5, rate: 0.8 }], track: 'citadel', bed: ['eclipse_bed', 0.35],
});
/** Der Schlussfilm nach dem Herzen der Eclipse */
const CITADEL: Script = {
  id: 'k_citadel',
  cuts: cutList([['s1', 1, 'sky', 9.4, [{ t: 0.6, k: 0.06, dur: 1.6 }, { t: 2.6, k: 0.4, dur: 1.4 }]], ['s2', 2, 'sky', 7.4], ['s3', 3, 'hill', 8], ['s4', 4, 'field', 8.4], ['s5', 5, 'court', 8.6], ['s6', 6, 'court', 14], ['s7', 7, 'court', 10.4]]),
  dur: 66.7, hold: 64.3, handover: 66.2, bars: 0.4, soft: 1.4,
  ...speak([
    ['k_citadel_1a', 4.4, 1.69, [0, 'Die Kette ist zerrissen.']], ['k_citadel_1b', 6.9, 1.26, [0, 'Die Sonne ist frei.']],
    ['k_citadel_2', 10.1, 4.96, [0, 'Auch die beiden Sonnenhüter sind frei.'], [2.3, 'Ab heute führen sie die Sonne wieder über den Himmel.']],
    ['k_citadel_3a', 18, 0.94, [0, 'Es wird Tag.']], ['k_citadel_3b', 19.9, 3.96, [0, 'Zum ersten Mal seit hundert Jahren scheint die Sonne auf Valtheris.']],
    ['k_citadel_4', 25.9, 5.26, [0, 'Die Verlorenen spüren die Wärme.'], [2.42, 'Sie legen sich hin und dürfen endlich schlafen.']],
    ['k_citadel_5', 34.3, 5.81, [0, 'Bei uns in der Letzten Glut stehen alle an der Mauer.'], [3.29, 'Außer mir hat noch keiner einen Morgen gesehen.']],
    // Augen zu bis „gewartet“, dann sieht sie auf
    ['k_citadel_6a', 43, 3.67, [0, 'Ich war sieben, als ich die Sonne zum letzten Mal gesehen habe.']], ['k_citadel_6b', 47.6, 3.18, [0, 'Hundert Jahre habe ich auf diesen Morgen gewartet.']], ['k_citadel_6c', 52.2, 0.97, [0, 'Da ist sie.']],
    ['k_citadel_7a', 57.3, 3.58, [0, 'Ihr habt sie mir zurückgebracht.'], [1.85, 'Mir und allen anderen.']], ['k_citadel_7b', 62.7, 0.79, [0, 'Guten Morgen.']],
  ]),
  cues: [
    { at: 0.5, snd: 'em_chain', gain: 0.9, rate: 0.7, dur: 2.2 }, { at: 2.55, snd: 'chain_break', gain: 1.2, rate: 0.7 }, { at: 2.6, snd: 'eclipse_blast', gain: 1.4 }, { at: 3.4, snd: 'chain_break', gain: 0.7, rate: 0.6 }, { at: 5, snd: 'soul_release', gain: 0.4, rate: 0.6 },
    { at: 11.6, snd: 'soul_release', gain: 0.4 }, { at: 17.6, snd: 'wx_gust', gain: 0.6 }, { at: 26.4, snd: 'fw_lost', gain: 0.4, rate: 0.8 }, { at: 30.6, snd: 'fw_lost', gain: 0.25, rate: 0.7 }, { at: 31.6, snd: 'soul_release', gain: 0.4, rate: 0.7 }, { at: 41.9, snd: 'wx_gust', gain: 0.25 }, { at: 57, snd: 'wx_gust', gain: 0.35 },
  ],
  score: [{ at: 0, to: 2.5, track: 'boss_eclipse_heart', gain: 0.6, fade: 0.6, out: 0.1 }, { at: 4, to: 33, track: 'title', gain: 0.95, fade: 2, out: 1.6 }, { at: 33.2, to: 66.7, track: 'hub', gain: 1, fade: 1.8, out: 1.4 }],
  beds: [{ at: 0, to: 2.5, snd: 'eclipse_bed', gain: 0.4 }, { at: 16.8, to: 33.2, snd: 'bed_woods', gain: 0.2 }, { at: 33.2, to: 66.7, snd: 'bed_hub', gain: 0.35 }],
  veils: [
    { color: 'black', keys: [[0, 1], [0.2, 1], [1.2, 0], [24.5, 0], [24.8, 0.8], [25.4, 0], [32.9, 0], [33.2, 1], [33.9, 0]] }, { color: 'white', keys: [[2.58, 0], [2.64, 1], [2.76, 1], [3.7, 0], [64.4, 0], [65.9, 1], [66.7, 1]] }, { color: 'gold', keys: [[16.3, 0], [16.8, 0.9], [17.5, 0], [41.5, 0], [41.8, 0.7], [42.5, 0]] },
  ],
};
export const CHAPTER_SCRIPTS: Record<ChapterFilmId, Script> = { k_woods: WOODS, k_valtheris: VALTHERIS, k_sanctum: SANCTUM, k_ashlands: ASHLANDS, k_citadel: CITADEL };
