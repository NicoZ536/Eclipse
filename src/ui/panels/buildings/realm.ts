/** Reisekarte: Meer, Land, Gebiete und Wege. Zwei Anordnungen (quer/hoch), Gebiete als gesetzte Vignetten auf eigenem Boden. */
import type { RegionId } from '../../../contracts/ids';
import { CHAIN_READY, FROST_READY, LIGHT_READY, MORNING_READY, SEA_READY, UNDERCITY_READY } from '../../../data/stages';
import { crossings, hill, INK, noise, oval, pathOf, pine, Plate, ripples, smooth, type Pt } from './engrave';
import { appleTree, vignette } from './vignettes';

interface Place { x: number; y: number; k: number }
type Core = Omit<RealmLayout, 'places'> & { places: Partial<Record<RegionId, Place>> };
export interface RealmLayout {
  w: number; h: number; coast: Pt[]; /** Fuß der Vignette, Maßstab */ places: Record<RegionId, Place>;
  /** Zwischenpunkte des Wegs, der zur Region führt */ via: Partial<Record<RegionId, Pt[]>>; /** Farbfläche des Gebiets: Mitte und Halbmesser */ lands: Partial<Record<RegionId, [number, number, number, number]>>;
  hills: [number, number, number][]; trees: [number, number, number][]; compass: Pt; ship: Pt; /** Bach von den Bergen bis in einen See; leer = keiner */ river: Pt[]; isles: [number, number, number][];
  /** Sonne mit den vier Splittern: Mitte und Halbmesser */ sun: [number, number, number];
}
/** Quer: der Weg schlängelt sich von der Letzten Glut nach rechts */
const WIDE_CORE: Core = {
  w: 1000, h: 620,
  coast: [[46, 420], [66, 300], [54, 190], [120, 92], [250, 62], [390, 84], [470, 46], [620, 44], [742, 88], [840, 50], [940, 74], [968, 190], [938, 300], [958, 400], [890, 458], [820, 524], [760, 566], [680, 548], [590, 578], [470, 572], [372, 534], [250, 572], [120, 548]],
  places: { hub: { x: 150, y: 470, k: 0.92 }, woods: { x: 216, y: 252, k: 1.02 }, valtheris: { x: 418, y: 436, k: 1 }, sanctum: { x: 548, y: 222, k: 0.94 }, ashlands: { x: 716, y: 440, k: 1.02 }, citadel: { x: 842, y: 210, k: 1 } },
  via: { woods: [[96, 400], [120, 330]], valtheris: [[330, 300], [304, 398]], sanctum: [[520, 390], [470, 300]], ashlands: [[648, 262], [600, 366]], citadel: [[860, 410], [926, 320]] },
  lands: { woods: [210, 222, 160, 118], valtheris: [408, 424, 142, 112], sanctum: [552, 190, 138, 112], ashlands: [724, 416, 150, 122], citadel: [842, 184, 122, 112] },
  hills: [[352, 176, 40], [386, 190, 52], [420, 178, 34], [668, 322, 34], [690, 300, 26], [556, 518, 32], [588, 530, 40], [900, 372, 30], [694, 140, 30], [104, 250, 24]],
  trees: [[78, 214, 24], [96, 292, 22], [300, 326, 20], [318, 336, 26], [334, 322, 18], [64, 380, 20], [86, 366, 22], [322, 118, 22], [340, 126, 26], [126, 128, 22], [146, 118, 28], [168, 122, 20], [268, 104, 24], [288, 110, 20]],
  compass: [56, 566], ship: [646, 602], river: [[388, 192], [400, 236], [380, 270], [394, 306]], isles: [[752, 60, 20], [786, 40, 11], [24, 150, 13], [522, 598, 15]], sun: [900, 522, 52],
};
/** Hochkant: der Weg steigt von der Letzten Glut unten bis zur Zitadelle oben */
const TALL_CORE: Core = {
  w: 600, h: 900,
  coast: [[40, 812], [28, 700], [48, 590], [22, 470], [40, 360], [30, 262], [92, 208], [206, 190], [262, 132], [318, 62], [430, 34], [540, 58], [574, 170], [556, 300], [582, 430], [560, 560], [580, 690], [552, 800], [440, 840], [340, 822], [250, 866], [120, 862]],
  places: { hub: { x: 142, y: 790, k: 0.98 }, woods: { x: 420, y: 742, k: 1 }, valtheris: { x: 170, y: 602, k: 1 }, sanctum: { x: 432, y: 482, k: 0.96 }, ashlands: { x: 172, y: 372, k: 0.98 }, citadel: { x: 418, y: 232, k: 1.02 } },
  via: { woods: [[238, 806], [290, 756]], valtheris: [[318, 772], [296, 660]], sanctum: [[300, 632], [286, 530]], ashlands: [[330, 540], [300, 420]], citadel: [[306, 402], [274, 296]] },
  lands: { woods: [424, 708, 142, 112], valtheris: [164, 566, 136, 104], sanctum: [438, 450, 134, 108], ashlands: [160, 330, 134, 110], citadel: [424, 184, 132, 122] },
  hills: [[70, 706, 30], [98, 716, 38], [524, 576, 28], [548, 584, 22], [284, 214, 30], [312, 222, 24], [66, 452, 24]],
  trees: [[322, 616, 22], [340, 624, 27], [548, 742, 24], [532, 752, 20], [300, 700, 20], [536, 632, 24], [518, 624, 19], [66, 762, 20], [226, 700, 18]],
  compass: [544, 866], ship: [212, 74], river: [], isles: [[566, 24, 12], [22, 884, 13], [380, 874, 12], [34, 196, 10]], sun: [112, 92, 58],
};
/**
 * Neues Land am Rand für ein Nebengebiet. Alle Ortsangaben stehen im Maß des Kernblatts und dürfen darüber hinausragen; damit hängt kein Nebengebiet davon ab, welche anderen eingeschaltet sind.
 * `pad` = so viel Rand braucht es (links, oben, rechts, unten), `cut` = Küstenpunkte des Kerns, zwischen denen das Kap entsteht, `trim` = so viele Punkte des Kaps davor fallen dafür weg.
 */
type Spot = [number, number, number];
interface Annex { on: boolean; /** Platz im Landesinneren: ab dieser Zeile rückt alles andere um `by` nach Süden; die Angaben dieses Orts gelten schon für das gestreckte Blatt */ room?: { from: number; by: number }; pad: [number, number, number, number]; cut?: [number, number]; trim?: number; cape?: Pt[]; at: Place; via: Pt[]; /** fehlt, wenn der Ort im Wasser liegt */ land?: [number, number, number, number]; hills?: Spot[]; trees?: Spot[]; compass?: Pt; ship?: Pt; isles?: Spot[] }
/** Schiebt alles unterhalb einer Zeile nach Süden und verlängert das Blatt */
const down = ({ from, by }: { from: number; by: number }) => { const y = (v: number) => (v > from ? v + by : v); return { place: (p: Place): Place => ({ ...p, y: y(p.y) }), pt: ([a, b]: Pt): Pt => [a, y(b)], tri: ([a, b, r]: Spot): Spot => [a, y(b), r], quad: ([a, b, c, d]: Quad): Quad => [a, y(b), c, d] }; };
type Quad = [number, number, number, number];
const eachOf = <T, R>(o: Partial<Record<RegionId, T>>, f: (t: T) => R) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v as T)])) as Partial<Record<RegionId, R>>;
function widen(l: Core, room: { from: number; by: number }): Core {
  const m = down(room); return { ...l, h: l.h + room.by, coast: l.coast.map(m.pt), places: eachOf(l.places, m.place), via: eachOf(l.via, (v: Pt[]) => v.map(m.pt)), lands: eachOf(l.lands, m.quad), hills: l.hills.map(m.tri), trees: l.trees.map(m.tri), compass: m.pt(l.compass), ship: m.pt(l.ship), river: l.river.map(m.pt), isles: l.isles.map(m.tri), sun: m.tri(l.sun) };
}
/** dasselbe für ein Nebengebiet, das am gestreckten Blatt hängt */
function follow(n: Annex, room: { from: number; by: number }): Annex {
  const m = down(room); return { ...n, at: m.place(n.at), via: n.via.map(m.pt), ...(n.cape ? { cape: n.cape.map(m.pt) } : {}), ...(n.land ? { land: m.quad(n.land) } : {}), ...(n.hills ? { hills: n.hills.map(m.tri) } : {}), ...(n.trees ? { trees: n.trees.map(m.tri) } : {}), ...(n.isles ? { isles: n.isles.map(m.tri) } : {}), ...(n.compass ? { compass: m.pt(n.compass) } : {}), ...(n.ship ? { ship: m.pt(n.ship) } : {}) };
}
/** Bäume und Berge weichen so weit vor einem Ort im Landesinneren */ const CLEAR = 76;
function sheet(core: Core, all: [RegionId, Annex][]): RealmLayout {
  let list = all.filter(([, n]) => n.on); const inland = list.find(([, n]) => n.room);
  if (inland) { const [r, { room, at }] = inland; core = widen(core, room!); const free = ([x, y]: Spot) => Math.hypot(x - at.x, y - at.y) > CLEAR; core.trees = core.trees.filter(free); core.hills = core.hills.filter(free); list = list.map(([k, n]) => [k, k === r ? n : follow(n, room!)]); }
  const pad = [0, 1, 2, 3].map((k) => Math.max(0, ...list.map(([, n]) => n.pad[k]!))), [dx, dy] = [pad[0]!, pad[1]!];
  const pt = ([x, y]: Pt): Pt => [x + dx, y + dy], tri = ([x, y, q]: Spot): Spot => [x + dx, y + dy, q], quad = ([x, y, a, b]: [number, number, number, number]): [number, number, number, number] => [x + dx, y + dy, a, b], place = (p: Place): Place => ({ ...p, x: p.x + dx, y: p.y + dy });
  const each = <T, R>(o: Partial<Record<RegionId, T>>, f: (t: T) => R) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v as T)])) as Partial<Record<RegionId, R>>, own = <T>(f: (n: Annex) => T | undefined) => Object.fromEntries(list.map(([r, n]) => [r, f(n)]).filter(([, v]) => v)) as Partial<Record<RegionId, T>>;
  const raw: Pt[] = [], capes = list.filter(([, n]) => n.cut).map(([, n]) => n).sort((a, b) => a.cut![0] - b.cut![0]); let k = 0;
  for (const n of capes) { raw.push(...core.coast.slice(k, n.cut![0])); if (n.trim) raw.splice(raw.length - n.trim); raw.push(...n.cape!); k = n.cut![1]; } raw.push(...core.coast.slice(k)); const coast = raw.map(pt);
  /* Inseln, die jetzt im neuen Land lägen, entfallen */ const atSea = ([x, y]: Spot) => crossings(coast, y).filter((c) => c < x).length % 2 === 0, last = <K extends 'compass' | 'ship'>(key: K) => pt(list.reduce((v, [, n]) => n[key] ?? v, core[key]));
  return { w: core.w + dx + pad[2]!, h: core.h + dy + pad[3]!, coast, places: { ...(Object.fromEntries(all.map(([r]) => [r, { x: 0, y: 0, k: 1 }])) as Record<RegionId, Place>), ...each<Place, Place>({ ...core.places, ...own((n) => n.at) }, place) }, via: each<Pt[], Pt[]>({ ...core.via, ...own((n) => n.via) }, (v) => v.map(pt)),
    lands: each({ ...core.lands, ...own((n) => n.land) }, quad), hills: [...core.hills, ...list.flatMap(([, n]) => n.hills ?? [])].map(tri), trees: [...core.trees, ...list.flatMap(([, n]) => n.trees ?? [])].map(tri), compass: last('compass'), ship: last('ship'), river: core.river.map(pt), isles: [...core.isles, ...list.flatMap(([, n]) => n.isles ?? [])].map(tri).filter(atSea), sun: tri(core.sun) };
}
/** Quer: Frostkrone im Norden, die Kette im Osten neben der Zitadelle, die Wüste südwestlich der Zuflucht */
export const WIDE = sheet(WIDE_CORE, [
  ['frostcrown', { on: FROST_READY, pad: [0, 134, 0, 0], cut: [7, 10], cape: [[584, 16], [600, -64], [690, -104], [800, -100], [882, -50], [930, 16]], at: { x: 736, y: 18, k: 0.8 }, via: [[934, 128], [900, 32]], land: [738, -10, 124, 84], hills: [[628, 0, 30], [650, 10, 38]], trees: [[846, -22, 20], [862, -12, 24], [600, 72, 20]] }],
  /* unter der Stadt, mitten im Land */ ['undercity', { on: UNDERCITY_READY, pad: [0, 0, 0, 0], room: { from: 500, by: 76 }, at: { x: 561, y: 558, k: 0.55 }, via: [[520, 458], [492, 526]], land: [561, 538, 84, 42] }],
  ['lightsands', { on: LIGHT_READY, pad: [200, 0, 0, 48], cut: [23, 23], cape: [[68, 582], [-50, 596], [-156, 556], [-170, 446], [-90, 386], [-4, 418]], at: { x: -62, y: 550, k: 0.84 }, via: [[112, 530], [50, 566]], land: [-62, 516, 112, 72], compass: [-134, 306], isles: [[-170, 196, 12]] }],
  ['skychain', { on: CHAIN_READY, pad: [0, 0, 150, 0], cut: [11, 12], cape: [[1002, 62], [1086, 66], [1126, 140], [1108, 238], [1034, 270]], at: { x: 1040, y: 222, k: 0.82 }, via: [[938, 238]], land: [1040, 188, 92, 92], hills: [[1078, 258, 22]] }],
  /* eigenes Wasser vor der Küste, die Küste bleibt */ ['mistsea', { on: SEA_READY, pad: [236, 0, 0, 0], at: { x: -98, y: 270, k: 0.9 }, via: [[36, 452], [10, 330]], isles: [[-196, 90, 11], [-150, 62, 15], [-206, 330, 12]], compass: [-170, 170] }],
  ['morningland', { on: MORNING_READY, pad: [0, 0, 224, 0], cut: [12, 13], cape: [[1012, 318], [1096, 298], [1172, 336], [1198, 430], [1166, 520], [1080, 548], [992, 500]], at: { x: 1096, y: 474, k: 0.88 }, via: [[936, 306], [996, 396]], land: [1098, 444, 98, 98], hills: [[1044, 350, 22], [1064, 360, 28]], trees: [[1166, 370, 20], [1178, 382, 24]], isles: [[1170, 590, 14], [1140, 606, 9]] }],
]);
/** Hochkant: Frostkrone und Kette im Norden, die Wüste im Süden */
export const TALL = sheet(TALL_CORE, [
  ['frostcrown', { on: FROST_READY, pad: [0, 130, 0, 0], cut: [9, 11], cape: [[212, 70], [206, -34], [262, -92], /* darüber das Land im Morgen */ ...(MORNING_READY ? [[210, -140], [142, -196], [130, -296], [212, -360], [330, -356], [402, -292], [392, -190]] as Pt[] : []), [380, -102], [470, -70], [540, 2]], at: { x: 338, y: 30, k: 0.84 }, via: [[540, 170], [506, 66]], land: [340, 0, 122, 88], hills: [[236, 46, 26], [254, 56, 32]], trees: [[452, -8, 20], [466, 2, 24]], ship: [84, -46] }],
  ['undercity', { on: UNDERCITY_READY, pad: [0, 0, 0, 0], room: { from: 660, by: 124 }, at: { x: 158, y: 755, k: 0.62 }, via: [[76, 634], [70, 708]], land: [158, 732, 96, 50] }],
  ['lightsands', { on: LIGHT_READY, pad: [0, 0, 0, 170], cut: [18, 20], cape: [[548, 860], [530, 980], [420, 1026], [300, 1010], [246, 930]], at: { x: 400, y: 974, k: 0.86 }, via: [[190, 870], [276, 960]], land: [402, 934, 122, 84], compass: [84, 980] }],
  ['skychain', { on: CHAIN_READY, pad: [0, 260, 0, 0], cut: [11, 12], trim: 1, cape: [[424, -70], [418, -172], [470, -230], [556, -224], [588, -130], [580, 0]], at: { x: 500, y: -88, k: 0.78 }, via: [[566, 140], [574, 0]], land: [502, -118, 88, 92] }],
  ['mistsea', { on: SEA_READY, pad: [0, 0, 0, 228], at: { x: 150, y: 1040, k: 0.95 }, via: [[96, 870], [110, 950]], isles: [[50, 1088, 13], [274, 1090, 10], [560, 1066, 12]], compass: [540, 1078] }],
  ['morningland', { on: MORNING_READY, pad: [0, 384, 0, 0], at: { x: 268, y: -212, k: 0.84 }, via: [[278, 186], [232, 60], [236, -84]], land: [268, -244, 108, 88], trees: [[166, -292, 18], [176, -282, 22]], isles: [[70, -210, 14], [96, -240, 9]] }],
]);
/** gealtertes Land im nächtlichen Meer; die Fläche hinter der Karte nimmt dieselbe Farbe an (`.rm-view`) */
export const LAND = '#c4b48b', SEA = '#2b4050';
const SHOAL = ['#33505e', '#40636e', '#557d82'], PALE = '#d9caa0', GOLD = '#f0bd5a';
/** Boden der Gebiete, außen und innen */
const SOIL: Partial<Record<RegionId, [string, string]>> = { woods: ['#aeab76', '#929a68'], valtheris: ['#bba99a', '#ab99a0'], sanctum: ['#a3b297', '#7fa8a0'], ashlands: ['#b99470', '#a57760'], citadel: ['#aa99a0', '#9584a6'], frostcrown: ['#b4bcc0', '#ccd5da'], lightsands: ['#cfae6c', '#e0c587'], skychain: ['#a4a6b8', '#b9bac8'], morningland: ['#c2b77c', '#d8c588'], undercity: ['#a98a66', '#8d6c50'] };
export const ROUTE: RegionId[] = ['hub', 'woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'];
/** Nebengebiete: Der Weg dorthin zweigt vom genannten Ort ab */
export const BRANCH: Partial<Record<RegionId, RegionId>> = { ...(FROST_READY ? { frostcrown: 'citadel' as const } : {}), ...(LIGHT_READY ? { lightsands: 'hub' as const } : {}), ...(CHAIN_READY ? { skychain: 'citadel' as const } : {}), ...(SEA_READY ? { mistsea: 'hub' as const } : {}), ...(UNDERCITY_READY ? { undercity: 'valtheris' as const } : {}), ...(MORNING_READY ? { morningland: 'citadel' as const } : {}) };
/** alles, was auf der Karte steht; Nebengebiete zuletzt */
export const PLACES: RegionId[] = [...ROUTE, ...(Object.keys(BRANCH) as RegionId[])];
/** Ort davor */
const before = (r: RegionId): RegionId | undefined => BRANCH[r] ?? ROUTE[ROUTE.indexOf(r) - 1];
/** Gebiete, durch die der Weg zum Ziel führt */
export const marchTo = (target: RegionId): RegionId[] => { const out: RegionId[] = []; for (let r: RegionId | undefined = target; r && r !== 'hub'; r = before(r)) out.unshift(r); return out; };
/** Gebiete mit einem Splitter der Sonne; mit allen vieren öffnet sich die Zitadelle */
export const SHARDS: RegionId[] = ROUTE.slice(1, 5);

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
/** Wolkenbank über Unbekanntem, Mitte unten bei (x, y) */
function cloud(pl: Plate, x: number, y: number, w: number, seed: number) {
  const n = 5, top: Pt[] = []; for (let i = 0; i < n; i++) { const r = (w / n) * (0.62 + noise(seed + i) * 0.3), cx = x - w / 2 + (w * (i + 0.5)) / n, up = Math.sin(((i + 0.5) / n) * Math.PI) * w * 0.12; top.push(...oval(cx, y - up, r, r * 0.8, 200, 340, 6)); }
  pl.shape([[x - w * 0.56, y + 3], ...top, [x + w * 0.56, y + 3]], '#d3c59c', 1.1).strokes([[x - w * 0.5, y + 8, x, y + 9, 0.2, 1], [x, y + 9, x + w * 0.42, y + 7, 1, 0.2]]);
}
/** Kleinkram, der ein Gebiet unverwechselbar macht: Pilze, Mauerreste, Wellen, Glutrisse, Kristalle */
function litter(pl: Plate, r: RegionId, [x, y, rx, ry]: [number, number, number, number]) {
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2 + noise(i + rx) * 0.4, k = 0.8 + noise(i * 3 + ry) * 0.1, px = x + Math.cos(a) * rx * k, py = y + Math.sin(a) * ry * k, s = 0.75 + noise(i * 7) * 0.5, p = (u: number, v: number): Pt => [px + u * s, py + v * s];
    if (r === 'woods') pine(pl, px, py + 6, 17 + s * 9, '#7f8a58', i + 3);
    else if (r === 'valtheris' || r === 'undercity') { if (i % 3) pl.shape([p(-7, 3), p(-7, -5), p(-3, -8), p(-2, -3), p(3, -4), p(4, -9), p(8, -7), p(8, 3)], '#cdc1a4', 1).line([p(-6, -1), p(7, -1)], 0.6); else pl.shape([p(-2, 4), p(-2, -13), p(3, -11), p(3, 4)], '#a49fae', 1); }
    else if (r === 'sanctum') pl.line(smooth([p(-13, 0), p(-7, -3), p(-1, 0), p(5, -3), p(12, 0)]), 1.3, '#2f666b').line(smooth([p(-7, 5), p(-2, 3), p(4, 5)]), 1, '#2f666b');
    else if (r === 'ashlands') { if (i % 2) pl.line([p(-12, 1), p(-4, -3), p(1, 2), p(9, -2)], 3).line([p(-12, 1), p(-4, -3), p(1, 2), p(9, -2)], 1.4, '#e8691c'); else pl.shape([p(-5, 4), p(-2, -9), p(1, -3), p(4, -12), p(6, 4)], '#5f575c', 1); }
    else if (r === 'frostcrown') { if (i % 3) pl.shape([p(-4, 4), p(-3, -7), p(0, -13), p(3, -5), p(4, 4)], '#dce8ee', 1).line([p(0, -13), p(1, 3)], 0.6); else pine(pl, px, py + 6, 16 + s * 7, '#8f9ca0', i + 3); }
    else if (r === 'lightsands') { if (i % 3) pl.line(smooth([p(-13, 2), p(-6, -3), p(0, 0), p(7, -4), p(13, 1)]), 1.2, '#8a6a34'); else pl.shape([p(-3, 4), p(-2, -11), p(1, -13), p(3, 4)], '#c9ab76', 1); }
    else if (r === 'skychain') { if (i % 2) pl.line(oval(px, py, 5 * s, 3.4 * s), 2.2).line(oval(px, py, 5 * s, 3.4 * s), 0.9, '#c49a4c'); else pl.line(smooth([p(-10, 2), p(-3, -3), p(4, 1), p(11, -2)]), 1.6, '#e4e2d8'); }
    else if (r === 'morningland') { // Felder, Obstbäume, Strohhaufen
      if (i % 3 === 0) { const f = [p(-13, 4), p(-7, -6), p(13, -6), p(9, 4)]; pl.shape(f, i % 2 ? '#dcbc62' : '#b3b56e', 1); for (const u of [-7, -1, 5]) pl.line([p(u - 1, 3.4), p(u + 3.5, -5.4)], 0.8); }
      else if (i % 3 === 1) appleTree(pl, px, py + 6, 18 + s * 6, '#9aa565', i + 3); else pl.shape(smooth([p(-7, 4), p(-6, -4), p(0, -10), p(6, -4), p(7, 4)]), '#dfc06a', 1).line([p(-1, -7), p(-3, 3)], 0.7).line([p(2, -6), p(4, 3)], 0.7);
    }
    else pl.shape([p(-3, 4), p(-4, -6), p(0, -14), p(3, -5), p(3, 4)], '#b9a4d6', 1).line([p(0, -14), p(0, 3)], 0.8);
  }
}
/** Untergrund ohne Regionen; ändert sich nur mit der Anordnung. */
function ground(l: RealmLayout): string {
  const pl = new Plate(), coast = ragged(l.coast, 9), edge = pathOf(coast), night = new Plate(PALE, SEA), foam = '#8fb0ac';
  pl.raw(`<path d="M0 0H${l.w}V${l.h}H0Z" fill="${SEA}"/>`); for (const [i, w] of [76, 44, 20].entries()) pl.raw(`<path d="${edge}" fill="none" stroke="${SHOAL[i]}" stroke-width="${w}" stroke-linejoin="round"/>`);
  for (let i = 0; i < 46; i++) { const x = noise(i * 3.1 + l.w) * l.w, y = noise(i * 5.7 + l.h) * l.h; pl.line(smooth([[x - 9, y], [x - 4, y - 3], [x + 1, y], [x + 6, y - 3], [x + 11, y]]), 1.1, SHOAL[1]); }
  pl.strokes(shoreLines(l, coast), foam).shape(coast, LAND, 2.4);
  for (const [i, [x, y, r]] of l.isles.entries()) { const isle = ragged(oval(x, y, r, r * 0.55, 0, 360, 7), 2.5, i); pl.raw(`<path d="${pathOf(isle)}" fill="none" stroke="${SHOAL[2]}" stroke-width="9"/>`).shape(isle, LAND, 1.4); }
  const end = l.river[l.river.length - 1];
  if (end) { const [lx, ly] = end, lake = ragged(oval(lx, ly + 7, 26, 9, 0, 360, 8), 1.5, 5); pl.line(smooth(l.river), 3.4).shape(lake, '#7fa3a3', 1.4).line(smooth(l.river), 1.6, '#7fa3a3'); ripples(pl, lx, ly + 5, 34, 2, 4, 6); }
  compass(night, l.compass, 24); ship(night, l.ship, 1); return pl.raw(night.svg).svg;
}
const grounds = new Map<RealmLayout, string>();
/** Tuschezeichnung ohne Farbe: So steht auf der Karte, was noch niemand bereist hat */
const uncoloured = (svg: string) => svg.replace(/#[0-9a-f]{6}([0-9a-f]{2})?/g, (c) => (c === INK ? c : c.length > 7 ? 'none' : LAND));

/** Das Blatt: Land, Gebiete und Straßen. Offene Gebiete sind ausgemalt, verschlossene bleiben eine blasse Zeichnung hinter Wolken. */
export function realmSvg(l: RealmLayout, open: readonly RegionId[], /** was überhaupt eingezeichnet ist */ places: readonly RegionId[] = PLACES): string {
  let bg = grounds.get(l); if (bg === undefined) grounds.set(l, (bg = ground(l)));
  const pl = new Plate(), known = (r: RegionId) => r === 'hub' || open.includes(r), clip = pathOf(ragged(l.coast, 9));
  pl.raw(`<clipPath id="rm-land"><path d="${clip}"/></clipPath><g clip-path="url(#rm-land)">`);
  for (const r of places) { const a = l.lands[r], c = SOIL[r]; if (!a || !c || !known(r)) continue; const [x, y, rx, ry] = a; for (const k of [0, 1] as const) pl.shape(ragged(oval(x, y, rx * (1 - k * 0.2), ry * (1 - k * 0.2), 0, 360, 11), 7, x + k), c[k], 0); }
  pl.raw('</g>'); for (const [i, [x, y, h]] of [...l.hills].sort((a, b) => a[1] - b[1]).entries()) hill(pl, x, y, h, i + 3); for (const [i, [x, y, h]] of l.trees.entries()) pine(pl, x, y, h, '#96986c', i + 5);
  for (const r of places) if (l.lands[r] && known(r)) litter(pl, r, l.lands[r]!);
  for (const r of places.slice(1)) { const d = pathOf(legPoints(l, r), false), on = known(r); pl.raw(`<path d="${d}" fill="none" stroke="${LAND}" stroke-width="7" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${pl.ink}" stroke-width="${on ? 2.6 : 1.8}" stroke-dasharray="${on ? '9 6' : '2 8'}" stroke-linecap="round" opacity="${on ? 0.9 : 0.6}"/>`); }
  for (const r of [...places].sort((a, b) => l.places[a].y - l.places[b].y)) {
    const p = l.places[r]; if (known(r)) { pl.put(vignette(r), p.x, p.y, p.k); continue; }
    pl.raw(`<g opacity=".46" transform="translate(${p.x} ${p.y}) scale(${p.k})">${uncoloured(vignette(r).svg)}</g>`); for (const [dx, dy, w] of [[-62, -58, 78], [58, -74, 88], [-8, -14, 112], [78, -18, 62], [-88, -16, 60]] as const) cloud(pl, p.x + dx * p.k, p.y + dy * p.k, w * p.k, p.x + dx);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${l.w} ${l.h}" width="${l.w * 2}" height="${l.h * 2}">${bg}${pl.svg}</svg>`;
}

/** Marken der Etappen auf dem Weg in ein Gebiet: geschafft gefüllt, die laufende größer */
export interface Miles { region: RegionId; count: number; at: number }
export interface TrailState { open: readonly RegionId[]; beaten: readonly RegionId[]; target: RegionId; miles: readonly Miles[] }
/** Was sich beim Wählen ändert, liegt als dünnes Blatt darüber: der Weg zum Ziel, der Kreis um das Ziel, die Etappen und die Splitter der Sonne. */
export function trailSvg(l: RealmLayout, s: TrailState): string {
  const pl = new Plate(), way = marchTo(s.target), t = l.places[s.target], shut = !s.open.includes(s.target);
  for (const r of way) if (s.open.includes(r)) { const d = pathOf(legPoints(l, r), false); pl.raw(`<path class="trail" d="${d}"/><path class="march${r === s.target ? ' last' : ''}" pathLength="1" d="${d}"/>`); }
  pl.raw(`<path class="rm-ring${shut ? ' shut' : ''}" d="${pathOf(oval(t.x, t.y + 2, 118 * t.k, 30 * t.k, 8, 172, 30), false)}"/>`);
  for (const m of s.miles) { const leg = legPoints(l, m.region); for (let i = 0; i < m.count && leg.length; i++) { const [x, y] = leg[Math.round((0.08 + (0.84 * i) / Math.max(1, m.count - 1)) * (leg.length - 1))]!, now = i === m.at; pl.raw(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${now ? 9.5 : 6.5}" class="mile${i < m.at ? ' done' : now ? ' now' : ''}"/>`); } }
  return `<svg viewBox="0 0 ${l.w} ${l.h}" aria-hidden="true">${pl.svg}${sun(l, s.beaten)}</svg>`;
}
/** Die schwarze Sonne; jeder geholte Splitter füllt ein Viertel ihres Kranzes mit Licht. */
function sun(l: RealmLayout, beaten: readonly RegionId[]): string {
  const [x, y, r] = l.sun, free = beaten.includes('citadel'), pl = new Plate();
  SHARDS.forEach((s, i) => {
    const on = beaten.includes(s), a0 = -90 + i * 90 + 5, a1 = a0 + 80, fill = on ? GOLD : '#22303f', edge = on ? INK : '#8b8a80', at = (deg: number, k: number): Pt => [x + Math.cos((deg * Math.PI) / 180) * r * k, y + Math.sin((deg * Math.PI) / 180) * r * k];
    const rim: Pt[] = []; for (let k = 0; k <= 6; k++) rim.push(at(a0 + (k * 80) / 6, k % 2 ? 1 : 0.76)); const shard = [...oval(x, y, r * 0.58, r * 0.58, a0, a1, 8), ...rim.reverse()]; pl.raw(`<path d="${pathOf(shard)}" fill="${fill}" stroke="${edge}" stroke-width="1.6" stroke-linejoin="round"${on ? '' : ' stroke-dasharray="3 3"'}/>`);
  });
  return pl.raw(`<circle cx="${x}" cy="${y}" r="${r * 0.5}" fill="${free ? '#ffe9b0' : '#0f0b18'}" stroke="${free || beaten.length ? GOLD : '#8b8a80'}" stroke-width="2"/>`).svg;
}
