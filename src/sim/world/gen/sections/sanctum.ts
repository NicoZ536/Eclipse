/** Abschnitte: Versunkenes Heiligtum. Je Auftrag einer (docs/MISSIONEN.md). Umrisse, Umland und Einrichtung der Räume: gen/regions/sanctum_places*. */
import type { Site } from '../sites';
import { section, type Section } from './kit';

/** Handgezeichnet: Nichts wird gespiegelt oder gedreht, der Startwert rückt nur Kleinigkeiten. `via` = Zwischenpunkte eines Wegs */
const own = (id: string, o: Section & { via?: Record<string, [number, number][]> }): Site => { const s = section('sanctum', `q_${id}`, { ...o, fixed: true }); s.layout = { ...s.layout!, east: true, ...(o.via ? { via: o.via } : {}) }; return s; };

export const SANCTUM: Site[] = [
  // ---- Geschichte
  own('sanctum_sluices', { place: 'Auf der Schleusentreppe', w: 172, h: 172, start: 'S', marks: 'B D F', end: 'F', links: 'S-A A-B B-C C-D D-E E-F C~G',
    nodes: { S: ['start', 152, 152, 10], A: ['fight', 130, 130, 12], B: ['fight', 106, 106, 13], C: ['fight', 83, 83, 11], D: ['fight', 60, 60, 13], E: ['fight', 38, 38, 11], F: ['fight', 21, 21, 13], G: ['side', 108, 56, 8.5] } }),
  own('sanctum_brother', { place: 'Auf der großen Treppe', w: 150, h: 162, start: 'S', marks: 'B D F', end: 'F', links: 'S-A A-B B-C C-D D-E E-F D~G',
    nodes: { S: ['start', 24, 22, 10], A: ['fight', 74, 24, 11], B: ['fight', 118, 44, 12], C: ['fight', 74, 66, 11], D: ['fight', 28, 90, 12], E: ['fight', 74, 108, 11], F: ['fight', 118, 132, 14], G: ['side', 30, 130, 8.5] } }),
  own('sanctum_priest', { place: 'Im Säulensaal der Tempelwache', w: 172, h: 150, start: 'S', marks: 'B C D', end: 'D', links: 'S-A A-B B-C C-D C~U C~T', via: { 'A-B': [[146, 72]] },
    nodes: { S: ['start', 146, 134, 10], A: ['fight', 146, 98, 12], B: ['fight', 116, 62, 14], C: ['fight', 78, 62, 14], D: ['fight', 32, 62, 15], U: ['side', 78, 100, 8.5], T: ['side', 78, 24, 8.5] } }),
  own('sanctum_notebooks', { place: 'Im Kreuzgang der Schüler', w: 154, h: 162, start: 'S', marks: 'A C E', end: 'F', links: 'S-A A-B B-C C-D D-E E-F C~G',
    nodes: { S: ['start', 28, 138, 10], A: ['fight', 28, 94, 13], B: ['fight', 30, 42, 11], C: ['fight', 76, 28, 13], D: ['fight', 124, 40, 11], E: ['fight', 126, 88, 13], F: ['fight', 124, 134, 13], G: ['side', 76, 66, 9] } }),
  own('sanctum_bells', { place: 'Am Glockenturm im See', w: 156, h: 156, start: 'S', marks: 'A C E', end: 'F', links: 'S-A A-B B-C C-D D-E E-F',
    nodes: { S: ['start', 112, 24, 10], A: ['fight', 134, 56, 13], B: ['fight', 134, 94, 10.5], C: ['fight', 112, 124, 13], D: ['fight', 76, 138, 10.5], E: ['fight', 40, 128, 13], F: ['fight', 20, 94, 11] },
    via: { 'S-A': [[126, 38]], 'A-B': [[138, 76]], 'B-C': [[126, 111]], 'C-D': [[95, 135]], 'D-E': [[57, 136]], 'E-F': [[27, 113]] } }),
  own('sanctum_oracle', { place: 'In der Allee der Stimmen', w: 154, h: 178, start: 'S', marks: '', end: 'X', links: 'S-A A-B B-X A~L A~R',
    nodes: { S: ['start', 76, 162, 10], A: ['fight', 76, 124, 12], B: ['fight', 76, 88, 12], L: ['side', 40, 126, 8.5], R: ['side', 112, 122, 8.5], X: ['boss', 76, 38, 17] } }),
];
