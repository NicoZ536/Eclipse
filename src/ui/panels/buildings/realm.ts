/** Reisekarte: Landmasse, Küste, Wege und Zierwerk. Zwei Anordnungen (quer/hoch), Regionen als gesetzte Vignetten. */
import type { RegionId } from '../../../contracts/ids';
import { crossings, hill, noise, oval, pathOf, pine, Plate, ripples, smooth, type Pt } from './engrave';
import { vignette } from './vignettes';

export interface RealmLayout {
  w: number; h: number; coast: Pt[]; /** Fuß der Vignette, Maßstab */ places: Record<RegionId, { x: number; y: number; k: number }>;
  /** Zwischenpunkte des Wegs, der zur Region führt */ via: Partial<Record<RegionId, Pt[]>>;
  hills: [number, number, number][]; trees: [number, number, number][]; compass: Pt; ship: Pt; /** Bach von den Bergen bis in einen See; leer = keiner */ river: Pt[]; isles: [number, number, number][];
}
export const WIDE: RealmLayout = {
  w: 1000, h: 620,
  coast: [[46, 420], [66, 300], [54, 190], [120, 92], [250, 62], [390, 84], [470, 46], [620, 44], [742, 88], [840, 50], [940, 74], [968, 190], [938, 300], [962, 410], [930, 526], [810, 574], [680, 548], [590, 578], [470, 572], [372, 534], [250, 572], [120, 548]],
  places: { hub: { x: 150, y: 470, k: 0.92 }, woods: { x: 216, y: 252, k: 1.02 }, valtheris: { x: 418, y: 436, k: 1 }, sanctum: { x: 548, y: 222, k: 0.94 }, ashlands: { x: 744, y: 446, k: 1.02 }, citadel: { x: 842, y: 210, k: 1 } },
  via: { woods: [[96, 400], [120, 330]], valtheris: [[330, 300], [304, 398]], sanctum: [[520, 390], [470, 300]], ashlands: [[660, 270], [616, 372]], citadel: [[888, 420], [920, 320]] },
  hills: [[352, 196, 40], [386, 210, 52], [420, 198, 34], [610, 332, 34], [640, 346, 44], [672, 330, 30], [560, 512, 32], [592, 524, 40], [900, 372, 30], [104, 250, 24]],
  trees: [[300, 336, 20], [318, 344, 26], [334, 332, 18], [64, 380, 20], [86, 366, 22], [330, 118, 22], [348, 126, 26], [404, 118, 18], [482, 122, 20]],
  compass: [62, 560], ship: [676, 598], river: [[388, 212], [400, 246], [380, 280], [394, 316]], isles: [[752, 60, 20], [786, 40, 11], [24, 150, 13], [980, 566, 12], [522, 598, 15]],
};
export const TALL: RealmLayout = {
  w: 600, h: 560,
  coast: [[34, 470], [22, 360], [44, 250], [26, 150], [70, 64], [180, 34], [300, 46], [410, 24], [520, 36], [578, 110], [560, 220], [582, 330], [562, 440], [500, 516], [380, 520], [290, 540], [170, 516], [90, 530]],
  places: { hub: { x: 114, y: 470, k: 0.8 }, woods: { x: 122, y: 262, k: 0.92 }, valtheris: { x: 288, y: 416, k: 0.92 }, sanctum: { x: 306, y: 196, k: 0.84 }, ashlands: { x: 474, y: 414, k: 0.9 }, citadel: { x: 484, y: 196, k: 0.9 } },
  via: { woods: [[48, 400], [60, 330]], valtheris: [[196, 300], [204, 380]], sanctum: [[372, 352], [318, 280]], ashlands: [[392, 250], [396, 340]], citadel: [[546, 380], [548, 280]] },
  hills: [[210, 128, 28], [236, 138, 34], [390, 116, 24], [398, 482, 24]], trees: [[48, 330, 18], [40, 316, 16], [226, 312, 16], [240, 320, 20], [380, 260, 16], [178, 62, 18], [194, 68, 20]],
  compass: [554, 530], ship: [44, 24], river: [], isles: [[344, 18, 13], [580, 60, 9], [326, 548, 9]],
};
/** gealtertes Land; das Meer ist der Bogen selbst */
export const LAND = '#c4b48b';
export const ROUTE: RegionId[] = ['hub', 'woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'];

/** Wegstück zur Region, vom Fuß der vorigen bis kurz vor die Vignette. */
export function legPoints(l: RealmLayout, to: RegionId): Pt[] {
  const from = ROUTE[ROUTE.indexOf(to) - 1], via = l.via[to]; if (!from || !via) return []; const a = l.places[from], b = l.places[to];
  const side = (p: { x: number; k: number }, q: Pt, reach: number) => Math.max(-reach, Math.min(reach, (q[0] - p.x) * 1.4)) * p.k;
  return smooth([[a.x + side(a, via[0]!, from === 'hub' ? 30 : 72), a.y + (from === 'hub' ? -28 : 10)], ...via, [b.x + side(b, via[via.length - 1]!, 96), b.y + 6]], false, 8);
}
/** Kurze Striche von der Küste ins Meer, wie auf alten Karten */
function shoreLines(l: RealmLayout, coast: readonly Pt[]) {
  const list: [number, number, number, number, number, number][] = [];
  for (let y = 7, i = 0; y < l.h; y += 6, i++) {
    const xs = crossings(coast, y); if (!xs.length) continue;
    for (let k = 0; k < xs.length; k++) { const out = k % 2 ? 1 : -1, room = k % 2 ? (xs[k + 1] ?? l.w) - xs[k]! : xs[k]! - (xs[k - 1] ?? 0), len = Math.min(room * 0.92, 20 + noise(i * 2 + k) * 26 + (i % 3 ? 0 : 16)); list.push([xs[k]!, y, xs[k]! + out * len, y, 1.5, 0.15]); }
  }
  return list;
}
function compass(pl: Plate, [x, y]: Pt, r: number) {
  pl.line([...oval(x, y, r), [x + r, y]], 0.9).line([...oval(x, y, r * 0.86), [x + r * 0.86, y]], 0.5);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 - Math.PI / 2, l = r * (i % 2 ? 0.72 : 1.28), b = r * 0.2, tip: Pt = [x + Math.cos(a) * l, y + Math.sin(a) * l], s = (k: number): Pt => [x + Math.cos(a + (k * Math.PI) / 4) * b, y + Math.sin(a + (k * Math.PI) / 4) * b]; pl.shape([[x, y], s(-1), tip], pl.paper, 0.8).shape([[x, y], s(1), tip], pl.ink, 0.8); }
}
function ship(pl: Plate, [x, y]: Pt, k: number) {
  const p = (a: number, b: number): Pt => [x + a * k, y + b * k]; pl.shape([p(-15, 0), p(16, -2), p(11, 7), p(-10, 7)], pl.ink, 0.5).line([p(-3, 0), p(-3, -26)], 1).line([p(7, -1), p(7, -19)], 1);
  pl.shape(smooth([p(-3, -24), p(-13, -13), p(-3, -4)]), pl.paper, 0.9).shape(smooth([p(7, -18), p(-1, -10), p(7, -4)]), pl.paper, 0.9).strokes([[...p(-26, 10), ...p(0, 11), 0.2, 1], [...p(0, 11), ...p(26, 10), 1, 0.2]]);
}
/** Buchten und Zacken auf einer groben Umrisslinie */
const ragged = (p: readonly Pt[], amp: number, seed = 0): Pt[] => smooth(p, true, 7).map(([x, y], i, all) => {
  const n = all.length, slow = (o: number) => { const c = Math.ceil(n / 4), t = i / 4, a = Math.floor(t), f = t - a; return (noise(o + (a % c)) * (1 - f) + noise(o + ((a + 1) % c)) * f - 0.5) * 2; };
  return [x + (slow(seed + 3) + (noise(i * 1.7 + seed) - 0.5) * 0.6) * amp * 1.3, y + (slow(seed + 71) + (noise(i * 2.3 + seed) - 0.5) * 0.6) * amp * 1.3] as Pt;
});
/** Untergrund ohne Regionen; ändert sich nur mit der Anordnung. */
function ground(l: RealmLayout): string {
  const pl = new Plate(), coast = ragged(l.coast, 9);
  pl.strokes(shoreLines(l, coast), '#3d5560').shape(coast, LAND, 2.2); for (const [i, [x, y, r]] of l.isles.entries()) { const isle = ragged(oval(x, y, r, r * 0.55, 0, 360, 7), 2.500, i); pl.strokes(oval(x, y, r * 1.1, r * 0.62, 0, 360, 12).map(([a, b], n) => [a, b, a + (a > x ? 1 : -1) * (6 + noise(n) * 10), b, 1.3, 0.1] as const), '#3d5560').shape(isle, LAND, 1.4); }
  const end = l.river[l.river.length - 1];
  if (end) { const [lx, ly] = end, lake = ragged(oval(lx, ly + 7, 26, 9, 0, 360, 8), 1.5, 5);
  pl.line(smooth(l.river), 3.4).shape(lake, '#7fa3a3', 1.4).line(smooth(l.river), 1.6, '#7fa3a3'); ripples(pl, lx, ly + 5, 34, 2, 4, 6); }
  for (const [i, [x, y, h]] of [...l.hills].sort((a, b) => a[1] - b[1]).entries()) hill(pl, x, y, h, i + 3); for (const [i, [x, y, h]] of l.trees.entries()) pine(pl, x, y, h, '#96986c', i + 5);
  compass(pl, l.compass, 24); ship(pl, l.ship, 1); return pl.svg;
}
const grounds = new Map<RealmLayout, string>();

export interface RealmState { open: readonly RegionId[]; beaten: readonly RegionId[]; target: RegionId; /** Etappen auf dem Weg ins Gebiet, solange dort ein Kapitel läuft */ stages?(r: RegionId): { all: number; done: number } | null }
/** Wegmarken der Etappen: geschafft gefüllt, die laufende größer, der Rest leer */
function stageMarks(pl: Plate, leg: Pt[], { all, done }: { all: number; done: number }) {
  for (let i = 0; i < all; i++) { const [x, y] = leg[Math.round(((i + 0.6) / all) * (leg.length - 1))]!, now = i === done; pl.raw(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${now ? 9 : 6.5}" class="mile${i < done ? ' done' : now ? ' now' : ''}"/>`); }
}
/** Karte als SVG-Text. Verschlossene Gebiete bleiben weiß: nur ein gestrichelter Umriss. */
export function realmSvg(l: RealmLayout, s: RealmState): string {
  let bg = grounds.get(l); if (bg === undefined) grounds.set(l, (bg = ground(l)));
  const pl = new Plate(), goal = ROUTE.indexOf(s.target);
  for (const r of ROUTE.slice(1)) { const d = pathOf(legPoints(l, r), false), open = s.open.includes(r); pl.raw(`<path d="${d}" fill="none" stroke="${LAND}" stroke-width="6"/><path d="${d}" fill="none" stroke="${pl.ink}" stroke-width="${open ? 2.4 : 1.6}" stroke-dasharray="${open ? '9 6' : '2 8'}" stroke-linecap="round" opacity="${open ? 0.9 : 0.55}"/>`); if (open && ROUTE.indexOf(r) <= goal) pl.raw(`<path class="trail" d="${d}"/><path class="march${r === s.target ? ' last' : ''}" pathLength="1" d="${d}"/>`); const st = s.stages?.(r); if (st) stageMarks(pl, legPoints(l, r), st); }
  for (const r of [...ROUTE].sort((a, b) => l.places[a].y - l.places[b].y)) {
    const p = l.places[r]; if (r === 'hub' || s.open.includes(r)) { pl.put(vignette(r), p.x, p.y, p.k * (r === 'hub' ? 1 : 0.98)); continue; }
    pl.raw(`<g transform="translate(${p.x} ${p.y - 42}) scale(${p.k})">`).line([...oval(0, 0, 86, 50), [86, 0]], 1.4, pl.ink, 'stroke-dasharray="3 7" opacity=".6"').strokes(oval(0, 0, 86, 50, 0, 360, 40).map(([x, y], i) => [x * 0.98, y * 0.98, x * (0.8 - noise(i) * 0.1), y * (0.8 - noise(i) * 0.1), 1, 0.1] as const), '#6b5f4c').raw('</g>');
  }
  return `<svg viewBox="0 0 ${l.w} ${l.h}" aria-hidden="true"><g>${bg}</g>${pl.svg}</svg>`;
}
