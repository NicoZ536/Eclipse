/**
 * Schlussbild aller Etappen: der Morgen nach Albrecht (Etappe 8). Bauplan: docs/befunde/kapitel-morgenland.md, Abschnitt „Der Schluss“.
 * Ohne Stimme: Die Untertitel erzählen allein, im Präsens. Lädt mit den Höhepunkten (data/quests/moments/morningland). Erst der Garten mit Linns Laterne, dann der Hügel mit allen aus der Zuflucht, dann die Sonne.
 */
import type { MorningFilmId } from '../contracts/film';
import type { CamPath } from './camera';
import { cutList, steps } from './cuts';
import { addFilms, type Script } from './script';

/** Längen der sieben Einstellungen: Laterne, Bank, Aufstieg, Reihe links, Reihe rechts, die Freunde aus den anderen Kapiteln, Sonnenaufgang */ const D = [7.4, 9.2, 7.2, 10, 10, 13.4, 13] as const, AT = D.map((_, i) => D.slice(0, i).reduce((a, b) => a + b, 0));
const cap = (cut: number, from: number, to: number, text: string) => ({ from: AT[cut]! + from, to: AT[cut]! + to, text });
const DUR = AT[6]! + D[6];
const CLOSE: Script = {
  id: 'm_close', cuts: cutList([['m1', 1, 'garden', D[0]], ['m2', 2, 'garden', D[1]], ['m3', 3, 'garden', D[2]], ['m4', 4, 'garden', D[3]], ['m5', 5, 'garden', D[4]], ['m7', 6, 'garden', D[5]], ['m6', 7, 'garden', D[6]]]),
  dur: DUR, hold: DUR - 1.9, handover: DUR - 0.5, bars: 0.4, soft: 1.1, voice: [],
  captions: [
    cap(0, 1.1, 4.1, 'Linns Laterne steht wieder im Garten des Sommerhauses.'), cap(0, 4.15, 7.2, 'Die Läden sind offen, und niemand macht sie mehr zu.'),
    cap(1, 0.6, 3.4, 'Albrecht hat es gesagt. Jetzt setzt er sich dazu.'), cap(1, 3.45, 6.2, 'Halvar und Edda rücken ein Stück zur Seite.'), cap(1, 6.25, 8.9, 'Hundert Jahre lang gab jeder sich allein die Schuld.'),
    cap(2, 0.5, 3.6, 'Mit sieben ist Reesa schon einmal auf einen Hügel gerannt.'), cap(2, 3.65, 6.9, 'Damals war sie allein. Heute sind alle mitgekommen.'),
    cap(3, 0.4, 3.3, 'Brannoc pfeift leise. Das macht er jetzt öfter.'), cap(3, 3.35, 6.4, 'Maera ist hellwach und kein bisschen müde.'), cap(3, 6.45, 9.7, 'Talla sagt kein einziges Wort. Das gab es noch nie.'),
    cap(4, 0.4, 3.4, 'Corvin hat Decken mitgebracht und will kein Gold dafür.'), cap(4, 3.45, 6.8, 'Ysolde schreibt den letzten Satz in ihr Buch: „Es wird hell.“'), cap(4, 6.85, 9.7, 'Und ein Hirte steht da, der auf die Sonne gewartet hat.'),
    cap(5, 0.4, 3.2, 'Auch alle, denen ihr unterwegs geholfen habt, sind da.'), cap(5, 3.25, 6.2, 'Jorid sucht keine Spur. Tarik hat trotzdem Lampen dabei.'), cap(5, 6.25, 9.3, 'Swantje und Frauke fragen sich, wer den längeren Weg hatte.'), cap(5, 9.35, 13.1, 'Greta sieht nichts. Sie hält das Gesicht hin und sagt: „Jetzt.“'),
    cap(6, 1.6, 4.2, 'Und dann geht die Sonne auf.'), cap(6, 4.6, 7.4, 'Ganz langsam, von Anfang an.'), cap(6, 7.8, 11, '„Diesmal habe ich richtig hingesehen“, sagt Reesa.'),
  ],
  cues: [
    { at: 0.4, snd: 'wx_gust', gain: 0.5 }, { at: 2.6, snd: 'loot_beam', gain: 0.3, rate: 0.7, dur: 4 }, { at: AT[1]! + 6.2, snd: 'soul_release', gain: 0.5, rate: 0.7 }, ...steps('foot_dirt', 0.3, 0.7, [0.5, 1.05, 1.6, 2.15, 2.7, 3.25].map((t) => AT[2]! + t)),
    { at: AT[2]! + 0.2, snd: 'wx_gust', gain: 0.3 }, { at: AT[6]! + 1.6, snd: 'loot_beam', gain: 0.5, rate: 0.6, dur: 5 }, { at: AT[6]! + 3.4, snd: 'soul_release', gain: 0.7, rate: 0.6 },
    /* Brannoc pfeift; Corvins Decken; Ysolde schreibt; Tariks Lampen */ { at: AT[3]! + 0.5, snd: 'fi_whistle', gain: 0.3 }, { at: AT[4]! + 0.8, snd: 'mt_cloth', gain: 0.25, rate: 0.8 }, ...[4, 4.3, 4.65, 4.95, 5.35].map((t, i) => ({ at: AT[4]! + t, snd: 'ui_dialog_next', gain: 0.25, rate: 0.9 + (i % 3) * 0.12 })),
    { at: AT[5]! + 0.8, snd: 'wx_gust', gain: 1, rate: 0.8 }, { at: AT[5]! + 4.7, snd: 'sc_lightsands_mid', gain: 0.6 },
  ],
  score: [{ at: 0, to: AT[2]! - 0.2, track: 'hub', gain: 0.9, fade: 1.6, out: 1.4 }, { at: AT[2]!, to: DUR, track: 'title', gain: 1.1, fade: 2, out: 1.2 }],
  beds: [{ at: 0, to: DUR, snd: 'bed_hub', gain: 0.35 }],
  veils: [
    { color: 'black', keys: [[0, 1], [0.2, 1], [1.4, 0], [AT[2]! - 0.4, 0], [AT[2]!, 1], [AT[2]! + 0.15, 1], [AT[2]! + 1, 0]] },
    { color: 'white', keys: [[DUR - 2, 0], [DUR - 0.7, 1], [DUR, 1]] },
  ],
};
export const MORNING_SCRIPTS: Record<MorningFilmId, Script> = { m_close: CLOSE };

/** Der Garten liegt um den Ursprung, der Hügel bei z = −60 mit Blick nach −z, dorthin, wo die Sonne aufgeht. */
export const MORNING_CAMS: Record<string, CamPath> = {
  'm1': { hand: 0.008,
    wide: [{ t: 0, p: [1.9, 1.25, 4.6], l: [0.1, 0.8, 0], fov: 34 }, { t: 7.4, p: [0.7, 1.1, 3.2], l: [0, 0.75, 0], fov: 32 }],
    tall: [{ t: 0, p: [1.5, 1.3, 5.6], l: [0, 1.1, 0], fov: 46 }, { t: 7.4, p: [0.5, 1.15, 4.2], l: [0, 1, 0], fov: 44 }] },
  'm2': { hand: 0.01,
    wide: [{ t: 0, p: [-2.6, 1.9, 6.6], l: [0.4, 1.5, -2.6], fov: 38 }, { t: 9.2, p: [1, 2.1, 7.8], l: [0.5, 1.6, -2.6], fov: 40 }],
    tall: [{ t: 0, p: [-1.4, 2.0, 9.4], l: [0.3, 2, -2.6], fov: 54 }, { t: 9.2, p: [0.8, 2.2, 10.6], l: [0.4, 2.1, -2.6], fov: 56 }] },
  'm3': { hand: 0.014,
    wide: [{ t: 0, p: [3.6, 3.4, -44], l: [0, 5.4, -58], fov: 42 }, { t: 7.2, p: [2, 5.2, -47.6], l: [0, 6.6, -62], fov: 40 }],
    tall: [{ t: 0, p: [2, 3.4, -42], l: [0, 6, -58], fov: 56 }, { t: 7.2, p: [1.2, 5.2, -45.6], l: [0, 7.2, -62], fov: 54 }] },
  // Von vorn, die Gesichter im ersten Licht; langsam an der Reihe entlang
  'm4': { hand: 0.01,
    wide: [{ t: 0, p: [-5.6, 7.2, -66.2], l: [-4.4, 7.05, -61], fov: 34 }, { t: 10, p: [-1.4, 7.2, -66.4], l: [-1, 7.05, -61], fov: 34 }],
    tall: [{ t: 0, p: [-4.9, 7.3, -67], l: [-4.2, 7.2, -61], fov: 44 }, { t: 10, p: [-1.4, 7.3, -67.2], l: [-1, 7.2, -61], fov: 44 }] },
  'm5': { hand: 0.01,
    wide: [{ t: 0, p: [1.6, 7.2, -66.4], l: [1.9, 7.05, -61], fov: 34 }, { t: 10, p: [5, 7.2, -66.2], l: [4.4, 7.05, -61], fov: 34 }],
    tall: [{ t: 0, p: [1.7, 7.3, -67.2], l: [1.9, 7.2, -61], fov: 44 }, { t: 10, p: [4.8, 7.3, -67], l: [4.3, 7.2, -61], fov: 44 }] },
  'm7': { hand: 0.01,
    wide: [{ t: 0, p: [-3.6, 7.2, -66.4], l: [-3, 7.05, -61], fov: 34 }, { t: 9.2, p: [2.2, 7.2, -66.2], l: [2.2, 7.05, -61], fov: 34 }, { t: 13.4, p: [3.4, 7.15, -65], l: [3.6, 7.1, -61], fov: 32 }],
    tall: [{ t: 0, p: [-3.2, 7.3, -67.2], l: [-2.8, 7.2, -61], fov: 44 }, { t: 9.2, p: [2.4, 7.3, -67], l: [2.4, 7.2, -61], fov: 44 }, { t: 13.4, p: [3.4, 7.25, -65.4], l: [3.6, 7.2, -61], fov: 42 }] },
  'm6': { hand: 0.008,
    wide: [{ t: 0, p: [0.4, 7.7, -54.6], l: [0, 7.9, -70], fov: 40 }, { t: 13, p: [0, 9.6, -50.8], l: [0, 9.2, -80], fov: 44 }],
    tall: [{ t: 0, p: [0.2, 7.8, -53.2], l: [0, 8.6, -70], fov: 54 }, { t: 13, p: [0, 9.6, -49.4], l: [0, 10.2, -80], fov: 58 }] },
};
addFilms(MORNING_SCRIPTS, MORNING_CAMS);
