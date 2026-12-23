/** Reisekarte: Landmasse, Küste, Wege und Zierwerk. Zwei Anordnungen (quer/hoch), Regionen als gesetzte Vignetten. */
import { FROST_READY } from '../../../data/stages';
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
  coast: [[46, 420], [66, 300], [54, 190], [120, 92], [250, 62], [390, 78], [470, 46], [620, 44], [742, 66], [850, 26], [944, 58], [980, 190], [976, 300], [988, 420], [950, 530], [820, 580], [690, 562], [590, 582], [470, 572], [372, 534], [250, 572], [120, 548]],
  places: { hub: { x: 150, y: 470, k: 0.92 }, woods: { x: 216, y: 252, k: 1.02 }, valtheris: { x: 418, y: 436, k: 1 }, sanctum: { x: 540, y: 222, k: 0.94 }, ashlands: { x: 640, y: 469, k: 1.02 }, citadel: { x: 858, y: 190, k: 0.96 }, frostcrown: { x: 867, y: 420, k: 0.8 } },
  via: { woods: [[96, 400], [120, 330]], valtheris: [[330, 300], [304, 398]], sanctum: [[506, 384], [446, 300]], ashlands: [[630, 292], [556, 380]], citadel: [[738, 392], [746, 290]], frostcrown: [[740, 448], [770, 430]] },
  hills: [[352, 180, 38], [386, 194, 50], [418, 184, 30], [786, 336, 28], [928, 324, 30], [946, 340, 20], [776, 542, 32], [808, 556, 40], [104, 250, 24], [690, 142, 34], [722, 154, 26]],
  trees: [[300, 336, 20], [318, 344, 26], [334, 332, 18], [64, 380, 20], [86, 366, 22], [330, 108, 22], [348, 116, 26], [456, 92, 18], [664, 112, 20]],
  compass: [62, 560], ship: [676, 602], river: [[386, 196], [396, 230], [376, 272], [390, 312]], isles: [[752, 30, 14], [786, 18, 8], [24, 150, 13], [980, 578, 11], [522, 602, 14]],
};
/** Hochkant stehen Aschelande, Zitadelle und Frostkrone übereinander: links hinauf zur Zitadelle, außen herum zur Frostkrone */
export const TALL: RealmLayout = {
  w: 624, h: 680,
  coast: [[36, 552], [22, 410], [40, 285], [26, 170], [70, 70], [180, 36], [300, 50], [410, 28], [526, 34], [598, 100], [606, 230], [612, 350], [614, 510], [580, 632], [470, 646], [360, 622], [270, 638], [170, 612], [96, 620]],
  places: { hub: { x: 116, y: 552, k: 0.8 }, woods: { x: 124, y: 300, k: 0.92 }, valtheris: { x: 292, y: 494, k: 0.9 }, sanctum: { x: 304, y: 222, k: 0.84 }, ashlands: { x: 496, y: 576, k: 0.86 }, citadel: { x: 500, y: 353, k: 0.84 }, frostcrown: { x: 492, y: 153, k: 0.76 } },
  via: { woods: [[50, 476], [52, 380]], valtheris: [[202, 372], [206, 446]], sanctum: [[248, 394], [234, 312]], ashlands: [[394, 320], [390, 484]], citadel: [[426, 486], [412, 420]], frostcrown: [[588, 450], [588, 270]] },
  hills: [[176, 120, 28], [204, 132, 34], [372, 118, 20], [392, 130, 26]], trees: [[108, 440, 20], [122, 432, 16], [286, 340, 18], [300, 348, 20], [128, 86, 18], [144, 92, 20], [350, 338, 18]],
  compass: [38, 634], ship: [44, 24], river: [], isles: [[350, 20, 13], [606, 44, 9], [316, 664, 9]],
};
/** gealtertes Land; das Meer ist der Bogen selbst */
export const LAND = '#c4b48b';
/** Haupthandlung der Reihe nach */
export const ROUTE: RegionId[] = ['hub', 'woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'];
/** Nebengebiete: Der Weg dorthin zweigt vom genannten Ort ab */
export const BRANCH: Partial<Record<RegionId, RegionId>> = FROST_READY ? { frostcrown: 'ashlands' } : {};
/** alles, was auf der Karte steht; Nebengebiete zuletzt */
export const PLACES: RegionId[] = [...ROUTE, ...(Object.keys(BRANCH) as RegionId[])];
/** Ort davor */
const before = (r: RegionId): RegionId | undefined => BRANCH[r] ?? ROUTE[ROUTE.indexOf(r) - 1];
/** Gebiete, durch die der Weg zum Ziel führt */
export const marchTo = (target: RegionId): RegionId[] => { const out: RegionId[] = []; for (let r: RegionId | undefined = target; r && r !== 'hub'; r = before(r)) out.unshift(r); return out; };

/** Wegstück zur Region, vom Fuß der vorigen bis kurz vor die Vignette. */
export function legPoints(l: RealmLayout, to: RegionId): Pt[] {
  const from = before(to), via = l.via[to]; if (!from || !via) return []; const a = l.places[from], b = l.places[to];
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

export interface RealmState { open: readonly RegionId[]; beaten: readonly RegionId[]; target: RegionId }
/** Karte als SVG-Text. Verschlossene Gebiete bleiben weiß: nur ein gestrichelter Umriss. */
export function realmSvg(l: RealmLayout, s: RealmState): string {
  let bg = grounds.get(l); if (bg === undefined) grounds.set(l, (bg = ground(l)));
  const pl = new Plate(), march = marchTo(s.target);
  for (const r of PLACES.slice(1)) { const d = pathOf(legPoints(l, r), false), open = s.open.includes(r); pl.raw(`<path d="${d}" fill="none" stroke="${LAND}" stroke-width="6"/><path d="${d}" fill="none" stroke="${pl.ink}" stroke-width="${open ? 2.4 : 1.6}" stroke-dasharray="${open ? '9 6' : '2 8'}" stroke-linecap="round" opacity="${open ? 0.9 : 0.55}"/>`); if (open && march.includes(r)) pl.raw(`<path class="trail" d="${d}"/><path class="march${r === s.target ? ' last' : ''}" pathLength="1" d="${d}"/>`); }
  for (const r of [...PLACES].sort((a, b) => l.places[a].y - l.places[b].y)) {
    const p = l.places[r]; if (r === 'hub' || s.open.includes(r)) { pl.put(vignette(r), p.x, p.y, p.k * (r === 'hub' ? 1 : 0.98)); continue; }
    pl.raw(`<g transform="translate(${p.x} ${p.y - 42}) scale(${p.k})">`).line([...oval(0, 0, 86, 50), [86, 0]], 1.4, pl.ink, 'stroke-dasharray="3 7" opacity=".6"').strokes(oval(0, 0, 86, 50, 0, 360, 40).map(([x, y], i) => [x * 0.98, y * 0.98, x * (0.8 - noise(i) * 0.1), y * (0.8 - noise(i) * 0.1), 1, 0.1] as const), '#6b5f4c').raw('</g>');
  }
  return `<svg viewBox="0 0 ${l.w} ${l.h}" aria-hidden="true"><g>${bg}</g>${pl.svg}</svg>`;
}
