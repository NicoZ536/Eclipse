/** Hüter der sechs Gebäude: Begrüßung und Scherenschnitt im Oval. */
import type { BuildingId } from '../../../contracts/ids';
import { hatchLines, oval, Plate, smooth, type Pt } from './engrave';

export interface Keeper { npc: string; name: string; role: string; lines: string[] }
export const KEEPER: Record<BuildingId, Keeper> = {
  smithy: { npc: 'brannoc', name: 'Brannoc', role: 'Schmied', lines: ['Was ich geschmiedet habe, erkenne ich wieder. Also pfusch nicht daran herum.', 'Leg es auf den Amboss. Reden können wir danach.', 'Mit stumpfer Klinge gehst du mir nicht noch mal durchs Portal.', 'Die Esse ist heiß, wir können gleich anfangen.'] },
  archive: { npc: 'ysolde', name: 'Ysolde', role: 'Archivarin', lines: ['Sprich bitte leise, und stell jedes Buch an seinen Platz zurück.', 'Wenn du etwas Geschriebenes findest, bring es mir bitte.', 'Die leeren Seiten gehören zu Orten, an denen du noch nicht warst.', 'Ich habe deinen Besuch bereits eingetragen, mit Datum und Uhrzeit.'] },
  sanctuary: { npc: 'maera', name: 'Maera', role: 'Priesterin', lines: ['Die Toten geben gern, sie brauchen es ja selbst nicht mehr.', 'Du musst dich nicht hinknien, der Boden ist viel zu kalt.', 'Welches Licht darf es sein? – Nein, nicht du. – Doch, du, bitte.', 'Sag genau, was du brauchst. Die Toten nehmen alles wörtlich.'] },
  market: { npc: 'corvin', name: 'Corvin', role: 'Händler', lines: ['Alles ehrlich gefunden. Meistens sogar von mir.', 'Der Vorbesitzer braucht es nicht mehr, Ehrenwort.', 'Anfassen kostet nichts. Mitnehmen schon.', 'Für dich zum Freundschaftspreis. Frag nur nicht, was Fremde zahlen.'] },
  training: { npc: 'talla', name: 'Talla', role: 'Ausbilderin', lines: ['Da bist du ja! Los, Waffe hoch, wir fangen gleich an!', 'Geh da draußen nie allein los! Nimm jemanden mit, der aufpasst!', 'Die Puppe schlägt nicht zurück, alles andere da draußen schon!', 'Zeig mal, wie du stehst! … Hm. Da gibt es ja nichts zu meckern.'] },
  portal: { npc: 'veyra', name: 'Veyra', role: 'Portalwächterin', lines: ['Die Karte ist alt, aber die Wege stimmen noch. Sieh sie dir in Ruhe an.', 'Geh ruhig los. Ich halte das Feuer warm, bis du zurück bist.', 'Hinter dem Portal ist es stockdunkel. Geh dort nicht allein los.', 'Überleg dir gut, wohin du willst, und iss vorher noch etwas.'] },
};
/** Eine Zeile je Besuch; wechselt mit jedem Öffnen. */
let visits = Math.floor(Math.random() * 12);
export const greeting = (id: BuildingId): string => { const l = KEEPER[id].lines; return l[visits++ % l.length]!; };

// ---------------------------------------------------------------- Scherenschnitte, Blick nach rechts, Feld 100 × 120
type Look = { face: Pt[]; draw(pl: Plate): void; extra(pl: Plate): void };
/** Lichtlinie auf der Tuschefigur */
const P = '#d9b36a';
/** Gesichtslinie von der Stirn bis zum Hals */
const FACE: Pt[] = [[58, 26], [63.500, 33], [65, 39], [63.500, 42.500], [66.500, 47], [71, 53], [69.500, 55.500], [65.500, 56], [68, 59.500], [66, 61.500], [67.300, 64.500], [64.800, 67], [66, 72], [63, 76], [56, 77.500], [53.500, 82]];
const bust = (back: Pt[], shoulders: Pt[]): Pt[] => [...FACE, ...shoulders, ...back];
const body = (front: number, rear: number, y = 92): Pt[] => [[55, 88], [62, y], [front, y + 9], [front + 5, 122], [rear - 5, 122], [rear, y + 8], [30, y - 2], [36, 84]];
const fine = (pl: Plate, p: Pt[], w = 1.1) => pl.line(smooth(p), w, P);

const LOOK: Record<BuildingId, Look> = {
  smithy: { face: [], extra: (pl) => { pl.line([[14, 116], [84, 22]], 4).shape([[70, 12], [94, 30], [84, 43], [60, 25]], pl.ink, 1); },
    draw: (pl) => {
      pl.shape(smooth([[56, 25], [63, 32], [65.500, 38], [64, 42], [67, 47], [71.500, 53], [69, 56], [72, 60], [74, 68], [71, 78], [64, 88], [56, 90], [66, 94], [86, 102], [92, 122], [4, 122], [9, 102], [26, 92], [33, 82], [29, 66], [26, 50], [29, 33], [42, 23]], true), pl.ink, 0);
      fine(pl, [[44, 49], [47, 45], [50, 49], [48, 56], [44.500, 55]]); fine(pl, [[50, 62], [56, 60], [64, 61]]); for (let i = 0; i < 5; i++) fine(pl, [[52 + i * 3.6, 66 + i * 0.6], [54 + i * 3.4, 74], [54 + i * 2.6, 84 - i]], 0.8); fine(pl, [[58, 42.500], [62.500, 43]]);
      fine(pl, [[36, 94], [42, 108], [44, 122]], 1.6); fine(pl, [[64, 95], [64, 108], [66, 122]], 1.6);
    } },
  archive: { face: FACE, extra: (pl) => { pl.line([[17, 48], [40, 8]], 1.3).shape(smooth([[29, 27], [30, 14], [44, -1], [42, 12], [34, 25]], true), pl.ink, 0); },
    draw: (pl) => {
      pl.shape(smooth(oval(25, 34, 11, 10), true), pl.ink, 0).shape(smooth(bust([[33, 76], [29, 62], [27, 46], [32, 28], [45, 20]], body(76, 20)), true), pl.ink, 0);
      fine(pl, [[60, 27], [50, 33], [40, 45], [33, 52]]); fine(pl, [[56, 24], [44, 28], [33, 38]], 0.8); pl.line(oval(60.500, 45.500, 4.200, 4), 1.2, P).line([[56.300, 45], [44, 47]], 1, P); fine(pl, [[19, 30], [25, 27], [31, 31]], 0.8); fine(pl, [[18, 36], [25, 40], [32, 36]], 0.8);
      pl.shape([[37, 80], [55, 82], [60, 95], [36, 95]], P, 1).hatch([[37, 80], [55, 82], [60, 95], [36, 95]], { a: 82, s: 3, w0: 0.7, w1: 1 }); fine(pl, [[48, 96], [50, 108], [49, 122]], 1.2);
    } },
  sanctuary: { face: FACE, extra: (pl) => { for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, r = i % 2 ? 49 : 45; pl.strokes([[48 + Math.cos(a) * 41, 46 + Math.sin(a) * 41, 48 + Math.cos(a) * r, 46 + Math.sin(a) * r, 1.6, 0.3]]); } pl.line([...oval(48, 46, 38), [86, 46]], 1.3); },
    draw: (pl) => {
      pl.shape(smooth(bust([[30, 72], [28, 50], [36, 28], [48, 22]], body(80, 16)), true), pl.ink, 0).shape(smooth([[66, 30], [60, 15], [44, 9], [28, 17], [19, 36], [16, 62], [10, 92], [8, 122], [46, 122], [54, 96], [52, 80], [44, 66], [46, 48], [54, 36]], true), pl.ink, 0);
      fine(pl, [[65, 30], [54, 36], [46, 48], [44, 66], [52, 80], [54, 98], [46, 122]], 1.4); fine(pl, [[58, 18], [42, 26], [32, 46], [30, 74], [24, 122]], 0.8); fine(pl, [[46, 12], [30, 26], [23, 52], [18, 96]], 0.8); fine(pl, [[58, 45], [61, 46.500], [63.500, 45.500]], 1);
      pl.shape([[60, 24], [62.500, 29], [60, 34], [57.500, 29]], P, 0);
    } },
  market: { face: FACE, extra: (pl) => { pl.shape(smooth([[34, 18], [18, 4], [2, 6], [-4, 16], [8, 14], [20, 18], [32, 27]], true), pl.ink, 0); pl.line(smooth([[33, 22], [16, 9], [0, 11]]), 0.9, P); },
    draw: (pl) => {
      pl.shape(smooth(bust([[32, 74], [27, 60], [28, 40], [38, 28]], body(78, 18)), true), pl.ink, 0).shape(smooth([[14, 36], [34, 27], [35, 12], [46, 6], [58, 9], [61, 24], [80, 27], [92, 34], [74, 34], [52, 34], [30, 38]], true), pl.ink, 0);
      pl.shape(smooth([[65, 57], [74, 55], [80, 50], [77, 59], [68, 61]], true), pl.ink, 0).shape(smooth([[60, 70], [68, 68], [69, 82], [63, 78]], true), pl.ink, 0);
      fine(pl, [[34, 25], [46, 28], [60, 24]], 1.5); fine(pl, [[45, 47], [48, 44], [50, 49], [47, 54]]); fine(pl, [[36, 86], [50, 92], [62, 91]], 1.4); fine(pl, [[38, 93], [48, 104], [50, 122]], 1.2); fine(pl, [[62, 93], [56, 106], [57, 122]], 1.2);
    } },
  training: { face: FACE, extra: (pl) => { pl.line([[83, 124], [83, 22]], 2.6).shape([[83, 2], [88.500, 17], [83, 27], [77.500, 17]], pl.ink, 0); },
    draw: (pl) => {
      pl.shape(smooth([[34, 26], [20, 22], [10, 34], [8, 52], [14, 66], [16, 52], [22, 42], [32, 38]], true), pl.ink, 0).shape(smooth(bust([[34, 74], [30, 60], [28, 42], [34, 27], [46, 20]], body(78, 18)), true), pl.ink, 0);
      fine(pl, [[63, 32], [48, 32], [30, 38]], 1.7); fine(pl, [[45, 50], [48, 46], [50.500, 50], [48, 56]]); fine(pl, [[55, 50], [58, 57], [57, 64]], 0.9);
      pl.shape(smooth([[8, 104], [20, 88], [38, 88], [44, 102], [40, 114], [10, 116]], true), pl.ink, 1.2); fine(pl, [[9, 105], [22, 96], [42, 101]], 1.4); fine(pl, [[10, 111], [24, 104], [41, 109]], 1.2); fine(pl, [[56, 93], [48, 106], [46, 122]], 1.3);
    } },
  portal: { face: FACE, extra: (pl) => { pl.shape(smooth([[8, 126], [16, 102], [42, 90], [66, 98], [82, 126]], true), pl.ink, 0); },
    draw: (pl) => {
      pl.shape(smooth(bust([[30, 78], [22, 104], [14, 122], [6, 122], [12, 92], [22, 66], [25, 42], [33, 27], [46, 20]], [[55, 88], [60, 96], [72, 104], [78, 122], [40, 122]]), true), pl.ink, 0);
      const moon: Pt[] = [...oval(47, 9, 17, 15, 28, 152, 14), ...oval(47, 3, 15, 14, 145, 35, 14)]; pl.shape(moon, pl.ink, 0).shape(oval(47, 3, 4), pl.ink, 0);
      fine(pl, [[62, 31], [48, 28], [34, 33]], 1.5); fine(pl, [[48, 30], [36, 46], [32, 70], [22, 98]], 0.9); fine(pl, [[56, 30], [44, 44], [40, 66], [34, 90], [24, 118]], 0.9); fine(pl, [[58, 45.500], [61, 44], [64, 45]], 1);
      pl.shape([[62, 34], [64, 37], [62, 40], [60, 37]], P, 0).shape([[52, 80], [57, 80], [70, 96], [60, 104], [46, 92]], pl.ink, 0); fine(pl, [[44, 90], [56, 104], [74, 106]], 1.3); fine(pl, [[53, 81], [58, 92], [70, 98]], 1);
    } },
};
const cache = new Map<BuildingId, string>();
/** Bildnis als eigenständiges SVG */
export function cameo(id: BuildingId): string {
  let s = cache.get(id); if (s) return s; const back = new Plate(), pl = new Plate(), field = oval(50, 58, 46, 60, 0, 360, 48), l = LOOK[id];
  back.shape(field, '#4b4062', 0).raw(`<path d="${hatchLines(field, { a: 0, s: 3.4, w0: 0.2, w1: 1.5, seed: 3 })}" fill="#1d1928"/>`); l.extra(pl); l.draw(pl);
  s = `<svg class="cameo" viewBox="-6 -10 112 136" aria-hidden="true"><defs><clipPath id="cam-${id}"><ellipse cx="50" cy="58" rx="46" ry="60"/></clipPath></defs><g clip-path="url(#cam-${id})">${back.svg}${pl.svg}</g><ellipse cx="50" cy="58" rx="46" ry="60" fill="none" stroke="#0b0a10" stroke-width="2"/><ellipse cx="50" cy="58" rx="49.500" ry="63.500" fill="none" stroke="#d9b36a" stroke-width="2"/><ellipse cx="50" cy="58" rx="53" ry="67" fill="none" stroke="#8a7044" stroke-width=".9"/></svg>`;
  cache.set(id, s); return s;
}
