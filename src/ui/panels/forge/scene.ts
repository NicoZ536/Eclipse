/** Die Schmiede als Bühne: Esse, davor Amboss oder Tiegel. Reine Funktionen auf SVG-Text; Blatt 480 × 240, die Mitte liegt bei x = 240. */
import { box, noise, oval, Plate, smooth, type Pt } from '../buildings/engrave';

const W = 480, H = 240, X = 240, STONE = ['#5a4f68', '#4c4259', '#544a63', '#463d54'], HOT = '#ffb45c', EMBER = '#e8691c', STEEL = '#8f97ae', DARK = '#4b5068', WOOD = '#6b5140';
const mirror = (p: readonly Pt[]): Pt[] => p.map(([x, y]) => [2 * X - x, y]);
const sheet = (body: string, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}">${defs}${body}</svg>`;
const DEFS = `<defs><radialGradient id="g" cx=".5" cy=".98" r=".95"><stop offset="0" stop-color="#ffc877"/><stop offset=".22" stop-color="${EMBER}"/><stop offset=".55" stop-color="#6d2519"/><stop offset="1" stop-color="#1d101c"/></radialGradient><radialGradient id="h" cx=".5" cy=".7" r=".5"><stop offset="0" stop-color="${EMBER}" stop-opacity=".42"/><stop offset="1" stop-color="${EMBER}" stop-opacity="0"/></radialGradient></defs>`;

/** Mauer, Bogen und Glut */
function hearth(): Plate {
  const pl = new Plate(), seam: Pt[][] = []; pl.shape(box(0, 0, W, 208), '#1e1829', 0);
  for (let r = 0; r < 12; r++) { const y = r * 18; seam.push([[0, y], [W, y]]); for (let i = 0; i < 13; i++) { const x = i * 40 + (r % 2) * 20 + (noise(r * 13 + i) - 0.5) * 9; if (noise(r * 7 + i * 3) > 0.16) seam.push([[x, y], [x, y + 18]]); if (noise(r * 5 + i * 11) > 0.6) pl.shape(box(x + 2, y + 2, 34, 14), '#251e33', 0).hatch(box(x + 2, y + 2, 34, 14), { a: 62, s: 3.4, w0: 0.2, w1: 0.8, seed: r * 9 + i }, '#0f0b19'); } }
  for (const s of seam) pl.line(s, 1.2, '#100c1a'); pl.raw(`<rect width="${W}" height="${H}" fill="url(#h)"/>`).shape(box(0, 206, W, 34), '#191422', 0).line([[0, 206], [W, 206]], 1.6, '#0b0813'); for (let i = 0; i < 9; i++) pl.line([[X + (i - 4) * 62, 207], [X + (i - 4) * 108, H]], 1, '#0b0813');
  // Feuerraum
  const mouth: Pt[] = [[166, 206], [166, 92], ...oval(X, 92, 74, 58, 180, 360, 20), [314, 206]]; pl.raw(`<path d="M${mouth.map((p) => p.join(' ')).join('L')}Z" fill="url(#g)"/>`);
  pl.hatch([[166, 206], [166, 92], ...oval(X, 92, 74, 58, 180, 270, 12), [212, 206]], { a: 74, s: 3.6, w0: 0.3, w1: 1.3, loose: 0.6 }, '#1d0d18').hatch([...oval(X, 92, 74, 58, 200, 360, 14), [314, 150], [190, 120]], { a: 28, s: 4.4, w0: 0.2, w1: 0.9, loose: 0.7, seed: 4 }, '#1d0d18');
  const tongue = (x: number, h: number, w: number, lean: number): Pt[] => smooth([[x - w, 204], [x - w * 1.05, 204 - h * 0.34], [x - w * 0.2 + lean, 204 - h * 0.62], [x + lean * 1.6, 204 - h], [x + w * 0.5 + lean, 204 - h * 0.6], [x + w, 204 - h * 0.3], [x + w, 204]]);
  for (const [x, h, w, l] of [[205, 74, 12, -5], [276, 76, 12, 5], [181, 98, 11, 5], [300, 92, 11, -5], [228, 40, 9, 3], [254, 44, 9, -3]] as const) pl.shape(tongue(x, h, w, l), EMBER, 1).shape(tongue(x, h * 0.62, w * 0.55, l * 0.6), HOT, 0);
  for (let i = 0; i < 17; i++) { const x = 172 + i * 8.6, y = 201 + (i % 2) * 4, r = 5.4 + noise(i) * 2.4; pl.shape(oval(x, y, r, r * 0.76, 0, 360, 9), i % 3 ? '#3a1c1f' : '#5a2418', 1).line(oval(x - 0.6, y - 0.6, r * 0.7, r * 0.45, 190, 320, 6), 1.2, i % 2 ? HOT : EMBER); }
  // Bogensteine, innen vom Feuer angeleuchtet
  const ring = (a0: number, a1: number, i: number) => { const out = oval(X, 92, 97, 82, a0, a1, 5), inn = oval(X, 92, 74, 58, a0, a1, 5), st = [...out, ...[...inn].reverse()]; pl.shape(st, STONE[i % 4], 1.6).hatch(st, { a: 48, s: 3, w0: 0.3, w1: 1.1, loose: 0.35, seed: i }).line(inn, 2, '#e59a52'); };
  for (let i = 0; i < 9; i++) ring(180 + i * 20, 200 + i * 20, i);
  for (const f of [(p: Pt[]) => p, mirror]) for (let i = 0; i < 5; i++) { const s = f(box(140 - (i % 2) * 5, 92 + i * 23, 26 + (i % 2) * 5, 23)); pl.shape(s, STONE[(i + 1) % 4], 1.6).hatch(s, { a: 60, s: 3, w0: 0.3, w1: 1.1, loose: 0.3, seed: i + 20 }).line(f([[166, 93 + i * 23], [166, 114 + i * 23]]), 2, '#e59a52'); }
  // Schlussstein mit der schwarzen Sonne
  pl.shape([[222, 4], [258, 4], [253, 40], [227, 40]], '#6a5e79', 1.8).hatch([[240, 4], [258, 4], [253, 40], [240, 40]], { a: 70, s: 2.6, w0: 0.4, w1: 1.2 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; pl.line([[X + Math.cos(a) * 8, 21 + Math.sin(a) * 8], [X + Math.cos(a) * 11.5, 21 + Math.sin(a) * 11.5]], 1.4, '#d9b36a'); } pl.shape(oval(X, 21, 6), '#0b0a10', 0).line(oval(X, 21, 6.4), 1.3, '#d9b36a');
  // Werkzeug an der Wand
  pl.shape(box(40, 62, 82, 5), WOOD, 1.4); for (const x of [54, 78, 104]) pl.line([[x, 66], [x, 74]], 1.6, '#0f0b19');
  pl.shape(box(51.5, 84, 5, 58), WOOD, 1.4).shape([[41, 73], [66, 73], [69, 78], [66, 87], [41, 87]], STEEL, 1.6).hatch(box(52, 73, 15, 14), { a: 90, s: 2.2, w0: 0.5, w1: 1.1 });
  pl.line(smooth([[74, 74], [71, 98], [80, 116], [76, 150]]), 3.4, '#0f0b19').line(smooth([[82, 74], [85, 98], [76, 116], [80, 150]]), 3.4, '#0f0b19').line(smooth([[74, 74], [71, 98], [80, 116], [76, 150]]), 1.8, STEEL).line(smooth([[82, 74], [85, 98], [76, 116], [80, 150]]), 1.8, STEEL);
  pl.shape(box(102, 74, 4, 62), DARK, 1.2).shape([[99, 134], [109, 134], [111, 150], [97, 150]], DARK, 1.2);
  // Löschfass
  const vat: Pt[] = [[366, 166], [430, 166], [425, 224], [371, 224]]; pl.shape(vat, WOOD, 1.8).hatch(vat, { a: 90, s: 5.4, w0: 0.7, w1: 1.1 }).hatch([[400, 166], [430, 166], [425, 224], [400, 224]], { a: 62, s: 2.6, w0: 0.4, w1: 1.3 }).shape([[366, 178], [430, 178], [429, 185], [367, 185]], DARK, 1.2).shape([[369, 206], [427, 206], [426, 213], [370, 213]], DARK, 1.2).shape(oval(398, 166, 32, 7), '#17283a', 1.8).line(oval(394, 166, 20, 3.6, 190, 330, 9), 1, '#9dbdf0');
  return pl;
}
/** Amboss auf dem Block; die Bahn liegt bei y = 150 */
function anvil(pl: Plate): Plate {
  const stump: Pt[] = [[182, 211], [298, 211], [306, H], [174, H]]; pl.shape(stump, WOOD, 1.8).hatch(stump, { a: 88, s: 5, w0: 0.6, w1: 1.2 }).hatch([[250, 211], [298, 211], [306, H], [250, H]], { a: 62, s: 2.6, w0: 0.4, w1: 1.4 });
  const body: Pt[] = [[186, 150], [312, 150], [312, 169], [290, 172], [270, 178], [264, 190], [272, 200], [292, 205], [294, 214], [186, 214], [188, 205], [208, 200], [216, 190], [210, 178], [188, 172], [166, 168], [146, 159], [132, 150]];
  pl.shape(body, DARK, 2).hatch(body, { a: 60, s: 3.1, w0: 0.3, w1: 1.3 }).hatch([[250, 170], [312, 169], [290, 172], [270, 178], [264, 190], [272, 200], [294, 206], [294, 214], [246, 214]], { a: 24, s: 2.6, w0: 0.4, w1: 1.4 });
  pl.shape([[124, 150], [186, 146], [312, 146], [312, 152], [186, 152], [150, 156]], STEEL, 1.6).line([[134, 150], [188, 147.500], [310, 147.500]], 1.4, '#ffe0b0'); return pl.line([[216, 190], [210, 178], [188, 172]], 1.6, '#e59a52').line([[264, 190], [270, 178], [290, 172]], 1.6, '#e59a52');
}
const POT: Pt[] = smooth([[180, 146], [178, 168], [190, 196], [212, 214], [240, 218], [268, 214], [290, 196], [302, 168], [300, 146]]);
/** Tiegel: hinten Rand und Schmelze, vorn der Bauch. Dazwischen steckt, was hineinkommt. */
function potBack(pl: Plate): Plate {
  for (const x of [196, 284]) pl.shape(x < X ? [[196, 206], [206, 212], [198, H], [188, H]] : [[284, 206], [274, 212], [282, H], [292, H]], DARK, 1.6);
  return pl.shape(oval(X, 146, 62, 13), '#2a1620', 2).shape(oval(X, 148, 54, 9), EMBER, 1).shape(oval(X, 149, 40, 5.5), HOT, 0);
}
function potFront(): Plate {
  const pl = new Plate(), front: Pt[] = [...oval(X, 146, 62, 13, 180, 0, 20), ...POT.slice().reverse().filter(([, y]) => y > 147)];
  pl.shape(front, '#545a73', 2).hatch(front, { a: 58, s: 3.2, w0: 0.3, w1: 1.4 }).hatch(front.map(([x, y]) => [Math.max(x, 252), y] as Pt), { a: 22, s: 2.8, w0: 0.4, w1: 1.5 }).line(oval(X, 148, 60, 13, 12, 168, 18), 3.4, '#a9b0c4').line(oval(X, 151.500, 60, 13, 12, 168, 18), 1.2, '#160f24');
  for (const x of [204, 222, 240, 258, 276]) pl.shape(oval(x, 169 + (1 - ((x - X) / 40) ** 2) * 5, 2.6), '#a9b0c4', 1.1); return pl;
}
/** Esse ohne Vordergrund: hinter dem Schmied */ export const hearthScene = (): string => sheet(hearth().svg, DEFS);
/** Amboss allein: vor dem Schmied */ export const anvilFront = (): string => sheet(anvil(new Plate()).svg);
export const anvilScene = (): string => sheet(anvil(hearth()).svg, DEFS);
export const potScene = (): string => sheet(potBack(hearth()).svg, DEFS);
export const potFrontScene = (): string => sheet(potFront().svg);
/** Schmiedehammer für den Schlag; der Stiel zeigt nach rechts unten */
export const hammerSvg = (): string => { const pl = new Plate(); pl.shape(box(44, 26, 8, 92), WOOD, 2.2).hatch(box(48, 26, 4, 92), { a: 90, s: 2, w0: 0.6, w1: 1.1 }); const head: Pt[] = [[14, 6], [78, 6], [84, 12], [84, 28], [78, 34], [14, 34], [8, 28], [8, 12]]; pl.shape(head, STEEL, 2.6).hatch([[8, 22], [84, 22], [84, 28], [78, 34], [14, 34], [8, 28]], { a: 40, s: 3, w0: 0.6, w1: 1.6 }).line([[14, 10], [76, 10]], 1.8, '#e6ecf6').line([[24, 7], [24, 33]], 1.6).line([[68, 7], [68, 33]], 1.6); return `<svg viewBox="0 0 96 122" aria-hidden="true">${pl.svg}</svg>`; };
