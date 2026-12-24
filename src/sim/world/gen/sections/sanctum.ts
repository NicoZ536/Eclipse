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
  // ---- freie Aufträge
  own('sanctum_pearls', { place: 'In der Perlengrotte', w: 124, h: 146, start: 'S', marks: 'B C E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 24, 122, 10], A: ['fight', 58, 118, 10], B: ['fight', 94, 96, 13], C: ['fight', 88, 54, 13], D: ['fight', 60, 30, 9.5], E: ['fight', 32, 58, 14] },
    via: { 'S-A': [[42, 126]], 'A-B': [[80, 114]], 'B-C': [[100, 74]], 'C-D': [[78, 34]], 'D-E': [[40, 36]] } }),
  own('sanctum_water', { place: 'In der trockenen Zisterne', w: 130, h: 126, start: 'S', marks: 'B D E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 52, 108, 10], A: ['fight', 94, 96, 10], B: ['fight', 108, 54, 12], C: ['fight', 68, 20, 10], D: ['fight', 26, 44, 12], E: ['fight', 62, 64, 14] },
    via: { 'S-A': [[74, 107]], 'A-B': [[108, 78]], 'B-C': [[94, 28]], 'C-D': [[42, 24]], 'D-E': [[30, 70], [44, 80]] } }),
  own('sanctum_fishers', { place: 'Im gesunkenen Schiff', w: 146, h: 138, start: 'S', marks: 'A B D', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 128, 120, 10], A: ['fight', 98, 108, 12], B: ['fight', 60, 102, 12], C: ['fight', 60, 78, 11], D: ['fight', 60, 54, 12], E: ['fight', 72, 20, 10] }, via: { 'D-E': [[60, 34]] } }),
  own('sanctum_pilgrims', { place: 'Auf dem Pilgersteg', w: 146, h: 138, start: 'S', marks: 'A C E', end: 'F', links: 'S-A A-B B-C C-D D-E E-F',
    nodes: { S: ['start', 22, 120, 10], A: ['fight', 58, 106, 11], B: ['fight', 48, 72, 8.5], C: ['fight', 84, 58, 11], D: ['fight', 76, 24, 8.5], E: ['fight', 114, 26, 11], F: ['fight', 126, 58, 10] } }),
  own('sanctum_painters', { place: 'In der Galerie der Bilder', w: 142, h: 124, start: 'S', marks: 'A C D', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 22, 104, 10], A: ['fight', 24, 62, 12], B: ['fight', 54, 26, 12], C: ['fight', 82, 60, 12], D: ['fight', 116, 92, 12], E: ['fight', 118, 50, 11] }, via: { 'A-B': [[24, 26]], 'B-C': [[82, 26]], 'C-D': [[82, 92]] } }),
  own('sanctum_altars', { place: 'In der Unterkirche', w: 138, h: 144, start: 'S', marks: 'B C D', end: 'E', links: 'S-A A-B B-C C-D D-E A~G',
    nodes: { S: ['start', 62, 126, 10], A: ['fight', 62, 96, 11], B: ['fight', 28, 72, 14], C: ['fight', 66, 36, 15], D: ['fight', 106, 68, 14], E: ['fight', 110, 112, 10], G: ['side', 64, 70, 8.5] }, via: { 'B-C': [[38, 48]], 'C-D': [[96, 44]] } }),
  own('sanctum_crystals', { place: 'In der Blauen Kluft', w: 162, h: 152, start: 'S', marks: 'A C E', end: 'F', links: 'S-A A-B B-C C-D D-E E-F',
    nodes: { S: ['start', 22, 22, 10], A: ['fight', 62, 40, 13], B: ['fight', 46, 70, 9], C: ['fight', 90, 84, 13], D: ['fight', 76, 114, 9], E: ['fight', 118, 128, 13], F: ['fight', 142, 104, 10] } }),
  own('sanctum_ferryman', { place: 'Am Fährkai', w: 156, h: 134, start: 'S', marks: 'A C D', end: 'D', links: 'S-A A-B B-C C-D B~G',
    nodes: { S: ['start', 22, 114, 10], A: ['fight', 42, 78, 13], B: ['fight', 74, 62, 11], C: ['fight', 92, 28, 13], D: ['fight', 134, 52, 14], G: ['side', 46, 40, 8.5] }, via: { 'A-B': [[56, 66]], 'B-C': [[90, 50]], 'C-D': [[116, 34]] } }),
  own('sanctum_liar', { place: 'An der Kanzel des Lügners', w: 138, h: 138, start: 'S', marks: 'A C D', end: 'D', links: 'S-A A-B B-C C-D B~G',
    nodes: { S: ['start', 118, 118, 10], A: ['fight', 80, 106, 16], B: ['fight', 38, 88, 10], C: ['fight', 32, 48, 12], D: ['fight', 72, 28, 14], G: ['side', 20, 116, 8.5] } }),
  own('sanctum_shell', { place: 'Auf der Muschelbank', w: 162, h: 128, start: 'S', marks: 'A B C', end: 'C', links: 'S-A A-B B-C A~G B~H',
    nodes: { S: ['start', 24, 78, 10], A: ['fight', 58, 56, 16], B: ['fight', 94, 78, 17], C: ['fight', 138, 54, 17], G: ['side', 50, 100, 8.5], H: ['side', 104, 40, 8.5] } }),
  own('sanctum_visit', { place: 'Am Gezeitenrad', w: 154, h: 148, start: 'S', marks: 'A B C', end: 'D', links: 'S-A A-B B-C C-D B~G',
    nodes: { S: ['start', 22, 116, 10], A: ['fight', 32, 74, 12], B: ['fight', 78, 74, 13], C: ['fight', 80, 28, 12], D: ['fight', 124, 72, 11], G: ['side', 80, 118, 8.5] }, via: { 'C-D': [[112, 42]] } }),
  own('sanctum_boat', { place: 'Auf der Landzunge', w: 146, h: 136, start: 'S', marks: 'A C D', end: 'D', links: 'S-A A-B B-C C-D',
    nodes: { S: ['start', 20, 36, 10], A: ['fight', 54, 26, 11], B: ['fight', 90, 28, 9], C: ['fight', 122, 52, 11], D: ['fight', 104, 98, 16] }, via: { 'C-D': [[126, 80]] } }),
  own('sanctum_copper', { place: 'Unter dem eingestürzten Dach', w: 154, h: 140, start: 'S', marks: 'A B C', end: 'D', links: 'S-A A-B B-C C-D A~G',
    nodes: { S: ['start', 134, 116, 10], A: ['fight', 94, 116, 13], B: ['fight', 44, 114, 14], C: ['fight', 42, 64, 14], D: ['fight', 42, 24, 12], G: ['side', 94, 82, 8.5] } }),
  own('sanctum_blackwater', { place: 'Rund um das Schwarze Becken', w: 138, h: 138, start: 'S', marks: 'A C E', end: 'S', links: 'S-A A-B B-C C-D D-E E-S',
    nodes: { S: ['start', 88, 104, 10], A: ['fight', 46, 100, 11], B: ['fight', 28, 66, 8.5], C: ['fight', 52, 34, 11], D: ['fight', 84, 28, 8.5], E: ['fight', 106, 60, 11] },
    via: { 'S-A': [[67, 107]], 'A-B': [[33, 85]], 'B-C': [[35, 46]], 'C-D': [[68, 27]], 'D-E': [[99, 41]], 'E-S': [[102, 84]] } }),
  own('sanctum_talla', { place: 'An der letzten Barrikade', w: 130, h: 150, start: 'S', marks: 'A B D', end: 'D', links: 'S-A A-B B-C C-D',
    nodes: { S: ['start', 22, 124, 10], A: ['fight', 60, 112, 17], B: ['fight', 96, 86, 13], C: ['fight', 104, 50, 9.5], D: ['fight', 78, 22, 12] } }),
  // ---- Rückwege aus späteren Kapiteln
  own('ash_corals', { place: 'Im Korallengarten', w: 146, h: 146, start: 'S', marks: 'A C D', end: 'D', links: 'S-A A-B B-C C-D A~G B~H C~K',
    nodes: { S: ['start', 24, 124, 10], A: ['fight', 54, 98, 12], B: ['fight', 68, 66, 10], C: ['fight', 102, 58, 12], D: ['fight', 98, 20, 12], G: ['side', 86, 118, 8.5], H: ['side', 34, 50, 8.5], K: ['side', 130, 84, 8.5] } }),
  own('ash_netman', { place: 'Im Pfahldorf der Netzmacher', w: 148, h: 128, start: 'S', marks: 'B D F', end: 'F', links: 'S-A A-B B-C C-D D-E E-F',
    nodes: { S: ['start', 18, 30, 10], A: ['fight', 46, 20, 8.5], B: ['fight', 72, 42, 12], C: ['fight', 46, 64, 8.5], D: ['fight', 70, 92, 12], E: ['fight', 102, 78, 8.5], F: ['fight', 128, 104, 13] } }),
  own('cit_divers', { place: 'Bei den Taucherglocken', w: 148, h: 128, start: 'S', marks: 'B D F', end: 'G', links: 'S-A A-B B-C C-D D-E E-F F-G',
    nodes: { S: ['start', 20, 24, 10], A: ['fight', 46, 40, 8.5], B: ['fight', 76, 28, 11], C: ['fight', 104, 44, 8.5], D: ['fight', 126, 72, 11], E: ['fight', 98, 90, 8.5], F: ['fight', 66, 82, 11], G: ['fight', 40, 106, 10] } }),
];
