/**
 * Grundrisse der Abschnitte im Land im Morgen: jeder mit eigenem Umriss und eigenem Wahrzeichen. Lädt nur der Kartenbau (gen/regions/morningland).
 * Koordinaten in Metern, links und oben liegt hinten. Nichts wird gespiegelt oder gedreht. Zuletzt die beiden Rückwege in den Aschelanden und in den Wäldern.
 */
import { section, type Section } from './kit';
import { MORNINGLAND } from './morningland';

/** `built`: Höfe und Säle mit geraden Wegen dazwischen */
function plan(id: string, o: Omit<Section, 'fixed' | 'place' | 'marks' | 'end'>, built = false) {
  const s = MORNINGLAND.find((q) => q.id === `q_${id}`)!; s.layout = section(s.region, s.id, { ...o, place: s.place, marks: s.marks.join(' '), end: s.end, fixed: true }).layout!; if (built) s.layout.route = 'ortho';
}

// ------------------------------------------------------------ Geschichte
// Über die Felder nach Osten, immer den Schlafenden nach
plan('morning_trail', { w: 172, h: 112, start: 'S', links: 'S-A A-B B-C C-D D-E',
  nodes: { S: ['start', 18, 76, 10], A: ['key', 56, 90, 13], B: ['fight', 92, 74, 10], C: ['key', 82, 32, 13], D: ['fight', 120, 20, 10], E: ['key', 148, 54, 16] } });
// Um den Dorfteich herum von Webstube zu Webstube, hinten das Webhaus
plan('morning_looms', { w: 148, h: 152, start: 'S', links: 'S-A A-B B-C C-D D-E E-X',
  nodes: { S: ['start', 78, 134, 10], A: ['key', 40, 118, 13], B: ['fight', 22, 80, 10], C: ['key', 48, 42, 13], D: ['fight', 88, 26, 10], E: ['key', 124, 50, 17], X: ['fight', 118, 98, 12] } });
// Durch die Höfe hinter dem Haus: Küche, Stall, Wäschekammer
plan('morning_witness', { w: 172, h: 126, start: 'S', links: 'S-A A-B B-C C-D D-E E-X',
  nodes: { S: ['start', 152, 20, 10], A: ['key', 150, 60, 13], B: ['fight', 110, 68, 10], C: ['key', 72, 80, 13], D: ['fight', 32, 104, 10], E: ['key', 24, 60, 13], X: ['fight', 60, 26, 13] } }, true);
// Am Mühlbach hinunter und drüben wieder hinauf zur Kapelle
plan('morning_bell', { w: 128, h: 172, start: 'S', links: 'S-A A-B B-C C-D D-E',
  nodes: { S: ['start', 22, 24, 10], A: ['key', 64, 28, 13], B: ['fight', 104, 48, 10], C: ['key', 88, 90, 13], D: ['fight', 44, 98, 10], E: ['key', 56, 144, 16] } });
// Der lange Weg mit der Laterne, zuletzt durch das Gartentor
plan('morning_lantern', { w: 176, h: 128, start: 'S', links: 'S-A A-B B-C C-D D-E E-X',
  nodes: { S: ['start', 156, 106, 10], A: ['key', 116, 104, 13], B: ['fight', 80, 108, 10], C: ['key', 42, 96, 13], D: ['fight', 26, 56, 10], E: ['key', 62, 34, 13], X: ['fight', 108, 44, 15] } });
// Vom Kiesweg durch den Garten bis zum Wintergarten
plan('morning_albrecht', { w: 142, h: 164, start: 'S', links: 'S-A A-B B-C C-X B~K',
  nodes: { S: ['start', 20, 142, 10], A: ['fight', 60, 142, 12], B: ['fight', 100, 122, 12], K: ['side', 124, 144, 8], C: ['camp', 104, 80, 9.5], X: ['boss', 66, 44, 17] } });
// ------------------------------------------------------------ Freie Aufträge
// Eine Gasse mitten durchs hohe Korn
plan('morning_scarecrow', { w: 152, h: 120, start: 'S', links: 'S-A A-B B-C C-D D-E',
  nodes: { S: ['start', 22, 98, 10], A: ['key', 60, 84, 13], B: ['fight', 48, 44, 10], C: ['key', 88, 26, 13], D: ['fight', 128, 44, 10], E: ['key', 116, 88, 16] } });
// Den Hang entlang, Baumreihe unter Baumreihe
plan('morning_apples', { w: 176, h: 132, start: 'S', links: 'S-A A-B B-C C-E E-X A~K',
  nodes: { S: ['start', 20, 58, 10], A: ['key', 58, 40, 12], K: ['side', 34, 92, 8], B: ['fight', 92, 60, 10], C: ['key', 130, 44, 13], E: ['key', 154, 84, 13], X: ['fight', 112, 106, 14] } });
// Enger Rundweg durch die Senke, in der es nie hell wird
plan('morning_dark', { w: 132, h: 130, start: 'S', links: 'S-A A-B B-C C-E E-S B~K',
  nodes: { S: ['start', 76, 22, 10], A: ['key', 34, 34, 12], B: ['fight', 24, 74, 10], K: ['side', 24, 112, 8], C: ['key', 62, 102, 13], E: ['key', 106, 72, 14] } });
// Von Wiese zu Wiese, bis das Gras weich genug ist
plan('morning_sleepless', { w: 160, h: 150, start: 'S', links: 'S-A A-B B-C C-E E-X',
  nodes: { S: ['start', 22, 20, 10], A: ['key', 30, 62, 13], B: ['fight', 66, 84, 10], C: ['key', 104, 66, 13], E: ['key', 138, 92, 13], X: ['fight', 106, 126, 14] } });
// Wie eine Schnecke um den Hügel herum, in der Mitte der Gipfel
plan('morning_beacon', { w: 156, h: 130, start: 'S', links: 'S-A A-B B-C C-D D-E',
  nodes: { S: ['start', 20, 80, 10], A: ['key', 56, 104, 13], B: ['fight', 98, 110, 10], C: ['key', 134, 82, 13], D: ['fight', 122, 38, 10], E: ['key', 78, 44, 16] } });
// Drei Speisesäle, in denen nur noch geläutet wird
plan('morning_bells', { w: 128, h: 140, start: 'S', links: 'S-A A-B B-C C-E E-X',
  nodes: { S: ['start', 20, 24, 10], A: ['key', 62, 26, 12], B: ['fight', 100, 22, 10], C: ['key', 106, 64, 13], E: ['key', 64, 78, 13], X: ['fight', 40, 118, 13] } }, true);
// Reihe für Reihe an den neuen Steinen vorbei
plan('morning_names', { w: 168, h: 126, start: 'S', links: 'S-A A-B B-C C-D D-E',
  nodes: { S: ['start', 148, 24, 10], A: ['key', 136, 64, 12], B: ['fight', 106, 94, 10], C: ['key', 66, 104, 13], D: ['fight', 28, 86, 10], E: ['key', 42, 40, 15] } });
// Durch den Park, von einem Bett zum nächsten
plan('morning_nap', { w: 156, h: 154, start: 'S', links: 'S-A A-B B-C C-E E-X',
  nodes: { S: ['start', 24, 134, 10], A: ['key', 66, 128, 12], B: ['fight', 60, 88, 10], C: ['key', 100, 70, 13], E: ['key', 136, 48, 13], X: ['fight', 96, 24, 13] } });
// ------------------------------------------------------------ Rückwege in ältere Gebiete
// Drei Tage zu spät: Hier blieb das Glas für Linns Zimmer stehen
plan('morning_glass', { w: 178, h: 128, start: 'S', links: 'S-A A-B B-C C-E E-X',
  nodes: { S: ['start', 20, 32, 10], A: ['key', 24, 74, 12], B: ['fight', 60, 96, 10], C: ['key', 100, 84, 13], E: ['key', 136, 60, 13], X: ['fight', 154, 104, 14] } });
// Wilde Rosen wachsen nur dort, wo der Wald eine Lücke hat
plan('morning_roses', { w: 118, h: 150, start: 'S', links: 'S-A A-B B-C C-D D-E',
  nodes: { S: ['start', 24, 24, 10], A: ['key', 64, 20, 12], B: ['fight', 98, 44, 10], C: ['key', 80, 84, 13], D: ['fight', 40, 80, 10], E: ['key', 32, 124, 14] } });
