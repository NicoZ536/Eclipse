/** Drehbuch: Schnitte, Texte, Stimme, Klang und Musik auf einer Zeitachse in Sekunden. Rein, ohne DOM und Three.js. */
import type { FilmId, LateFilmId } from '../contracts/film';
import type { CamPath, Jolt } from './camera';
import { CHAPTER_SCRIPTS } from './chapters';
import { cutList, steps } from './cuts';
import { FROST_CAMS, FROST_SCRIPTS } from './frost';
import { SANDS_CAMS, SANDS_SCRIPT } from './sands';
import { CAMS } from './shots';
import { CHAPTER_CAMS } from './shotsChapters';
import { UNDER_CAMS, UNDER_SCRIPTS } from './under';

/** Schauplätze; jeder wird einmal gebaut, manche dienen mehreren Schnitten */
export type SetId = 'hill' | 'yard' | 'forge' | 'sky' | 'tower' | 'field' | 'glade' | 'gate' | 'deep' | 'throne' | 'dark' | 'lamp' | 'road' | 'court' | 'pass' | 'dunes' | 'cellar' | 'garden' | /** eigener Schauplatz eines nachgeladenen Films */ LateFilmId;
export interface Cut { id: string; /** Einstellung im Bauplan */ shot: number; set: SetId; at: number; dur: number; /** Erschütterungen in Schnittzeit */ jolts?: Jolt[] }
/** Gesprochenes: `name` ist die Datei in public/audio/film */
export interface Spoken { name: string; at: number; dur: number; /** relativ zu den Aufnahmen des Spiels; fehlt = 1 */ gain?: number }
export interface Caption { from: number; to: number; text: string }
/** Gesetztes Geräusch; `snd` ist ein Name aus dem Geräuschverzeichnis */
export interface Cue { at: number; snd: string; gain?: number; rate?: number; /** so lange, dann ausgeblendet; fehlt = ganz (s) */ dur?: number }
/** Musikabschnitt: Datei aus public/audio/music, Lautstärke (relativ), Ein- und Ausblende */
export interface Score { at: number; to: number; track: string; gain: number; fade: number; out?: number; /** setzt genau auf `at` ein, das vorige Stück weicht vorher */ sharp?: true }
/** Klangbett über einen Zeitraum */
export interface Bed { at: number; to: number; snd: string; gain: number; fade?: number }
/** Bildfläche: Farbe und Deckung über die Zeit (Auf- und Abblenden, Lichtblitze) */
export interface Veil { color: 'black' | 'white' | 'gold'; keys: [number, number][] }
export interface Script { id: FilmId; dur: number; cuts: Cut[]; voice: Spoken[]; captions: Caption[]; cues: Cue[]; score: Score[]; beds: Bed[]; veils: Veil[]; /** bis hierher darf gewartet werden, wenn das Danach noch nicht bereit ist */ hold: number; /** ab hier gehört das Bild der Spielwelt; danach fahren nur noch die Balken auf */ handover: number; /** Dauer, in der die Balken auf- bzw. zufahren */ bars: number; /** so lange blendet der Rest des Bildes am Ende aus (s) */ soft?: number }

const KETTE: Script = {
  id: 'kette',
  cuts: cutList([
    ['1a', 1, 'hill', 6.7], ['1b', 1, 'hill', 3.9],
    ['2a', 2, 'yard', 6.6], ['2b', 2, 'yard', 5.2],
    ['3a', 3, 'forge', 2.4, [{ t: 0.72, k: 0.02, dur: 0.35 }, { t: 1.72, k: 0.025, dur: 0.4 }]], ['3b', 3, 'sky', 3.7, [{ t: 0.02, k: 0.05, dur: 1.4 }]], ['3c', 3, 'sky', 2.9, [{ t: 1.5, k: 0.1, dur: 0.8 }]], ['3d', 3, 'tower', 2.5, [{ t: 1.05, k: 0.025, dur: 0.4 }, { t: 2.2, k: 0.05, dur: 0.5 }]], ['3e', 3, 'sky', 2.1, [{ t: 0.3, k: 0.9, dur: 1.7 }]],
    ['4a', 4, 'sky', 3.9, [{ t: 0.05, k: 0.35, dur: 0.9 }]], ['4b', 4, 'hill', 6.4, [{ t: 2.1, k: 0.12, dur: 0.6 }, { t: 3.4, k: 0.1, dur: 0.6 }]], ['4c', 4, 'hill', 3.6],
    ['5a', 5, 'field', 2.9], ['5b', 5, 'field', 6.7],
    ['6a', 6, 'glade', 2.9], ['6b', 6, 'gate', 2.9], ['6c', 6, 'deep', 2.8], ['6d', 6, 'throne', 3.3, [{ t: 1.75, k: 0.03, dur: 0.5 }]],
    ['7a', 7, 'dark', 5.8], ['7b', 7, 'lamp', 5.9],
    ['8', 8, 'road', 9.8],
  ]),
  dur: 93.2, hold: 88.6, handover: 92, bars: 0.9,
  voice: [
    { name: 'kette_1', at: 3.6, dur: 4.44 }, { name: 'kette_2a', at: 12.1, dur: 3.67 }, { name: 'kette_2b', at: 17.3, dur: 3.11 }, { name: 'kette_3', at: 22.9, dur: 6.13 },
    { name: 'kette_4a', at: 37.4, dur: 2 }, { name: 'kette_4b', at: 40.4, dur: 4.44 }, { name: 'kette_5', at: 51.2, dur: 4.96 }, { name: 'kette_6', at: 60.2, dur: 10.31 }, { name: 'kette_7', at: 72.6, dur: 8.01 }, { name: 'kette_8', at: 83.6, dur: 4.25 },
  ],
  captions: [
    { from: 3.5, to: 9.4, text: 'Ich war sieben Jahre alt, als ich die Sonne zum letzten Mal gesehen habe.' },
    { from: 12, to: 16.6, text: 'In jenem Winter war die Tochter von Fürst Karhaz erfroren.' }, { from: 17.2, to: 21.6, text: 'Er schwor: Nie wieder soll es Winter werden.' },
    { from: 22.8, to: 27, text: 'Also ließ er eine Kette schmieden und zog die Sonne zu sich herunter,' }, { from: 27.05, to: 30.6, text: 'damit sie nur noch für ihn scheint.' },
    { from: 37.3, to: 39.9, text: 'Aber die Sonne zerbrach.' }, { from: 40.4, to: 43.05, text: 'Fünf Splitter fielen vom Himmel.' }, { from: 43.1, to: 46.2, text: 'Und überall wurde es dunkel.' },
    { from: 51.1, to: 54.05, text: 'Seitdem bleiben die Toten nicht mehr liegen.' }, { from: 54.1, to: 57.2, text: 'Wir nennen sie die Verlorenen.' },
    { from: 60.1, to: 64.1, text: 'Vier Splitter gehören heute den mächtigsten Wesen im Land.' }, { from: 64.15, to: 67.2, text: 'Wer sie alle holt, kann die Sonne befreien.' }, { from: 67.25, to: 69.25, text: 'Viele sind losgezogen.' }, { from: 69.3, to: 71.8, text: 'Keiner kam zurück.' },
    { from: 72.5, to: 75.2, text: 'Den fünften habe ich gefunden.' }, { from: 75.25, to: 77.55, text: 'Sein Licht hält die Verlorenen fern,' }, { from: 77.6, to: 82.3, text: 'und es hält mich am Leben, seit hundert Jahren.' },
    { from: 83.5, to: 86.6, text: 'Und dann kamt ihr die alte Straße entlang.' }, { from: 86.65, to: 89.2, text: 'Mitten in der Nacht.' },
  ],
  // Stärke 1 = so laut wie die Stimme. Was unter einem Satz liegt, bleibt so leise, dass jede halbe Sekunde verständlich ist (e2e/audio.mjs filme)
  cues: [
    { at: 0.6, snd: 'wx_gust', gain: 0.35 }, { at: 11, snd: 'wx_gust', gain: 0.5 }, { at: 18.9, snd: 'wx_gust', gain: 0.5, rate: 0.8 },
    { at: 23.1, snd: 'forge_hammer', gain: 1 }, { at: 24.1, snd: 'forge_hammer', gain: 1.1, rate: 0.92 }, { at: 24.8, snd: 'em_chain', gain: 0.3, dur: 2.6 }, { at: 24.85, snd: 'eclipse_shift', gain: 0.5 }, { at: 28.6, snd: 'em_chain', gain: 0.8, dur: 2.7 }, { at: 30, snd: 'chain_break', gain: 0.5, rate: 0.7 }, { at: 32.4, snd: 'em_chain', gain: 1, rate: 0.85, dur: 1.4 }, { at: 33.9, snd: 'em_chain', gain: 1.1, rate: 0.7, dur: 2 }, { at: 34.2, snd: 'slam', gain: 1.1, rate: 0.7 }, { at: 34.4, snd: 'chain_break', gain: 0.8, rate: 0.6 },
    { at: 36.02, snd: 'eclipse_blast', gain: 1.8 }, { at: 36.05, snd: 'mirror_break', gain: 1.2, rate: 0.6 }, { at: 39, snd: 'seal_break', gain: 0.9, rate: 0.7 }, { at: 42.2, snd: 'slam', gain: 0.5, rate: 0.6 }, { at: 43.5, snd: 'slam', gain: 0.45, rate: 0.55 }, { at: 46.9, snd: 'wx_gust', gain: 0.9, rate: 0.7 },
    { at: 50.2, snd: 'wall_crumble', gain: 0.4, rate: 1.3 }, { at: 52.4, snd: 'so_army_rise', gain: 0.3, rate: 0.85 }, { at: 55.6, snd: 'sig_whisper', gain: 0.6 }, { at: 57.6, snd: 'fw_lost', gain: 0.5, rate: 0.85 },
    { at: 59.7, snd: 'hs_breath', gain: 0.9 }, { at: 62.9, snd: 'fg_draw', gain: 0.8 }, { at: 65.6, snd: 'do_breath', gain: 0.9 }, { at: 68.3, snd: 'at_breath', gain: 0.9 }, { at: 70.05, snd: 'slam', gain: 0.6, rate: 0.6 },
    { at: 73.1, snd: 'loot_beam', gain: 0.35, rate: 0.8, dur: 4.1 }, { at: 73.8, snd: 'sig_whisper', gain: 0.5 }, { at: 77.1, snd: 'soul_release', gain: 0.4, rate: 0.7 }, { at: 83.6, snd: 'wx_thunder_far', gain: 0.5 }, { at: 87.7, snd: 'fw_lost', gain: 0.35, rate: 0.9 },
    ...steps('foot_grass', 0.28, 1.15, [1.35, 1.62, 1.9, 2.18, 2.47, 2.75, 3.03, 3.32, 3.58, 3.87, 4.15, 4.43, 4.72, 5, 5.32]),
    ...steps('foot_stone', 0.4, 0.92, [84.1, 84.57, 85.03, 85.52, 85.98, 86.45, 86.92, 87.4, 87.88, 88.3]), ...steps('step_water', 0.3, 1.05, [84.05, 84.97, 85.87, 86.78, 87.7, 88.6]),
  ],
  score: [
    { at: 0, to: 11, track: 'hub', gain: 1, fade: 1.2, out: 1.4 }, { at: 10.6, to: 22.4, track: 'sanctum', gain: 0.72, fade: 1.5 }, { at: 22.4, to: 36, track: 'boss_ash_tyrant', gain: 0.85, fade: 0.25, out: 0.06, sharp: true },
    { at: 40.2, to: 59.5, track: 'woods', gain: 0.8, fade: 1.5 }, { at: 59.5, to: 71.7, track: 'boss_ash_tyrant', gain: 0.6, fade: 0.2, out: 1.4, sharp: true }, { at: 71.9, to: 83, track: 'title', gain: 0.9, fade: 2, out: 2.4 },
  ],
  beds: [{ at: 0, to: 10.8, snd: 'bed_hub', gain: 0.3 }, { at: 10.8, to: 22.4, snd: 'bed_valtheris', gain: 0.3 }, { at: 22.4, to: 24.9, snd: 'em_fire', gain: 0.6, fade: 0.05 }, { at: 40, to: 50, snd: 'eclipse_bed', gain: 0.4 }, { at: 50, to: 59.6, snd: 'bed_woods', gain: 0.2 }, { at: 82.4, to: 93.5, snd: 'wx_rain_stone', gain: 0.4 }],
  veils: [
    { color: 'black', keys: [[0, 1], [0.25, 1], [1.7, 0], [10.35, 0], [10.6, 0.85], [11.1, 0], [48.9, 0], [49.5, 1], [49.9, 1], [50.6, 0], [71.35, 0], [71.7, 1], [72.4, 0], [82.6, 0], [83.3, 1], [83.6, 1], [84.4, 0]] },
    { color: 'white', keys: [[35.98, 0], [36.03, 1], [36.12, 1], [36.7, 0]] },
    { color: 'gold', keys: [[76.6, 0], [77.42, 1], [77.6, 1], [78.6, 0]] },
  ],
};
const LATERNE: Script = {
  id: 'laterne',
  cuts: cutList([['L1', 1, 'road', 4.2], ['L2', 1, 'road', 4.6, [{ t: 0.5, k: 0.03, dur: 0.6 }]], ['L3', 1, 'road', 7]]),
  dur: 16.4, hold: 14.6, handover: 16, bars: 0.4, soft: 1.1,
  voice: [{ name: 'laterne_1', at: 9, dur: 1.9 }, { name: 'laterne_2', at: 11.15, dur: 4.13 }],
  captions: [{ from: 8.95, to: 11.05, text: 'Steh auf. Ich bin bei dir.' }, { from: 11.1, to: 13.55, text: 'Hier draußen bleibt keiner lange tot.' }, { from: 13.6, to: 15.7, text: 'Und keiner lange am Leben.' }],
  cues: [{ at: 0.4, snd: 'fw_lost', gain: 0.6 }, { at: 1.3, snd: 'sig_whisper', gain: 0.6 }, { at: 2.6, snd: 'fw_lost', gain: 0.7, rate: 0.88 }, { at: 4.3, snd: 'loot_beam', gain: 0.5, rate: 0.7, dur: 5 }, { at: 5.1, snd: 'soul_release', gain: 0.8 }, { at: 6.2, snd: 'soul_release', gain: 0.6, rate: 0.85 }],
  score: [{ at: 0, to: 5, track: 'woods', gain: 0.9, fade: 0.5, out: 1.5 }, { at: 4.2, to: 16.4, track: 'title', gain: 0.8, fade: 1.8, out: 1.2 }],
  beds: [{ at: 0, to: 16.4, snd: 'wx_rain_stone', gain: 0.35 }],
  veils: [{ color: 'black', keys: [[0, 1], [0.1, 1], [0.8, 0]] }, { color: 'white', keys: [[14.9, 0], [15.8, 1], [16.4, 1]] }],
};
/** Kamerafahrten nachgeladener Filme */ const LATE_CAMS: Record<string, CamPath> = {};
/** `m_close` meldet sich selbst an (./morning), sobald die Höhepunkte geladen sind: also vor jedem Lauf, auf den er folgen kann. Der Titel bleibt so klein. */
export const SCRIPTS = { kette: KETTE, laterne: LATERNE, ...CHAPTER_SCRIPTS, ...FROST_SCRIPTS, f_sands: SANDS_SCRIPT, ...UNDER_SCRIPTS } as Record<FilmId, Script>;
export function addFilms(scripts: Partial<Record<FilmId, Script>>, cams: Record<string, CamPath>) { Object.assign(SCRIPTS, scripts); Object.assign(LATE_CAMS, cams); }
/** Kamerafahrt eines Schnitts */
export const camOf = (c: Cut) => (CAMS[c.id] ?? CHAPTER_CAMS[c.id] ?? FROST_CAMS[c.id] ?? SANDS_CAMS[c.id] ?? UNDER_CAMS[c.id] ?? LATE_CAMS[c.id])!;
/** Schnitt zur Filmzeit */
export function cutAt(s: Script, t: number): Cut { let c = s.cuts[0]!; for (const x of s.cuts) if (t >= x.at - 1e-6) c = x; return c; }
export function captionAt(s: Script, t: number): string { for (const c of s.captions) if (t >= c.from && t < c.to) return c.text; return ''; }
export function veilAt(v: Veil, t: number): number { const k = v.keys; if (t <= k[0]![0]) return k[0]![1]; for (let i = 1; i < k.length; i++) { const a = k[i - 1]!, b = k[i]!; if (t < b[0]) return a[1] + (b[1] - a[1]) * ((t - a[0]) / (b[0] - a[0])); } return k[k.length - 1]![1]; }
