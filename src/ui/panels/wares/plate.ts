/**
 * Stichel für Ausrüstungsbilder: kolorierter Kupferstich in zwei Lichtstufen auf einem Blatt von 96 × 96.
 * Jedes Teil ist eine Fläche im Schatten mit Schraffur; das Licht von links oben ist dieselbe Form, um wenige Punkte versetzt. Reine Funktionen auf SVG-Text.
 * Pfade nur aus absoluten M, L, C, Q und Z, damit sie sich spiegeln lassen.
 */
import { swell } from '../../icons/engraving';

export const INK = '#160f24', GOLD: Ware = ['#ecc987', '#94692f'], EDGE = '#ffe3b0';
/** Stoff: Licht und Schatten */ export type Ware = readonly [light: string, shade: string];
export const STEEL: Ware = ['#aeb6ca', '#565d76'], IRON: Ware = ['#8d8f9c', '#474857'], DARK: Ware = ['#5d5a78', '#2b273f'], LEATHER: Ware = ['#a07d59', '#513828'], HIDE: Ware = ['#7d5f56', '#3f2b30'], WOOD: Ware = ['#a08460', '#553e2d'], BONE: Ware = ['#e2d5b1', '#8f7f5f'],
  LINEN: Ware = ['#b5aa93', '#665c4c'], BLUE: Ware = ['#6d7ba3', '#30365c'], NIGHT: Ware = ['#675d8f', '#2d264c'], SILVER: Ware = ['#d5dbe6', '#77809a'], COPPER: Ware = ['#cf8f63', '#744128'], GREEN: Ware = ['#93b56c', '#42572f'], RED: Ware = ['#a3665d', '#4f2832'], TEAL: Ware = ['#6fc9bb', '#285c63'], VIOLET: Ware = ['#a48bc9', '#4b3378'], PAGE: Ware = ['#efe4c6', '#a89878'];

const HATCH = (() => { let d = ''; for (let i = -12; i < 40; i++) { const o = i * 3.3; d += swell(o + 46, -20, o - 46, 116, 0.5, 1.7); } return d; })();
const near = (v: number) => +v.toFixed(1);
/** Fein gestochener Halbton zwischen Licht und Schatten */ const FINE = (() => { let d = ''; for (let i = -14; i < 46; i++) { const o = i * 2.7 + 0.9; d += swell(o + 46, -20, o - 46, 116, 0.35, 0.95); } return d; })();
const mix = (a: string, b: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;
/** Punkte eines Pfads abbilden */
export const bend = (d: string, f: (x: number, y: number) => readonly [number, number]): string => d.replace(/(-?[\d.]+)[ ,](-?[\d.]+)/g, (_m, x: string, y: string) => f(+x, +y).map(near).join(' '));
export const flip = (d: string, axis = 48): string => bend(d, (x, y) => [2 * axis - x, y]);
export const shift = (d: string, dx: number, dy: number, k = 1): string => bend(d, (x, y) => [x * k + dx, y * k + dy]);
export const turn = (d: string, deg: number, cx = 48, cy = 48): string => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return bend(d, (x, y) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); };
export const oval = (cx: number, cy: number, rx: number, ry = rx): string => { const k = 0.5523, a = rx * k, b = ry * k; return `M${cx - rx} ${cy}C${cx - rx} ${cy - b} ${cx - a} ${cy - ry} ${cx} ${cy - ry}C${cx + a} ${cy - ry} ${cx + rx} ${cy - b} ${cx + rx} ${cy}C${cx + rx} ${cy + b} ${cx + a} ${cy + ry} ${cx} ${cy + ry}C${cx - a} ${cy + ry} ${cx - rx} ${cy + b} ${cx - rx} ${cy}Z`; };
export const star = (cx: number, cy: number, n: number, r0: number, r1: number, off = 0): string => Array.from({ length: n * 2 }, (_, i) => { const a = (i / n) * Math.PI + off, r = i % 2 ? r0 : r1; return `${i ? 'L' : 'M'}${near(cx + Math.sin(a) * r)} ${near(cy - Math.cos(a) * r)}`; }).join('') + 'Z';

export class Ware96 {
  private out = ''; private n = 0;
  /** Teil mit Körper: Schattenfläche, Schraffur, Lichtfläche, Tuschekontur. `lit` = Breite des Schattensaums */
  part(d: string, m: Ware, lit = 5, w = 2.2): this {
    const id = `p${this.n++}`; this.out += `<clipPath id="${id}"><path d="${d}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${id})"><path d="${d}" fill="${m[1]}" fill-rule="evenodd"/><path d="${HATCH}" fill="${INK}" opacity=".5"/><path d="${d}" fill="${mix(m[0], m[1], 0.42)}" fill-rule="evenodd" transform="translate(${-lit} ${near(-lit * 0.9)})"/>${lit > 2.5 ? `<path d="${FINE}" fill="${INK}" opacity=".62"/>` : ''}<path d="${d}" fill="${m[0]}" fill-rule="evenodd" transform="translate(${near(-lit * 1.75)} ${near(-lit * 1.5)})"/></g><path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`; return this;
  }
  /** beide Seiten; das Licht bleibt trotzdem links oben */
  pair(d: string, m: Ware, lit?: number, w?: number): this { return this.part(d, m, lit, w).part(flip(d), m, lit, w); }
  /** Fläche ohne Körper: Öffnungen, Zeichen */ flat(d: string, fill = '#0c0913', w = 1.4): this { this.out += `<path d="${d}" fill="${fill}" fill-rule="evenodd"${w ? ` stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"` : ''}/>`; return this; }
  line(d: string, w = 1.5, c = INK, o = 1): this { this.out += `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o < 1 ? ` opacity="${o}"` : ''}/>`; return this; }
  lines(d: string, w?: number, c?: string): this { return this.line(d, w, c).line(flip(d), w, c); }
  /** Stein mit Lichtkante */ gem(x: number, y: number, r: number, c: string): this { return this.flat(oval(x, y, r + 1.8), GOLD[1], 1.6).flat(oval(x, y, r), c, 1).flat(oval(x - r * 0.3, y - r * 0.35, r * 0.34), '#fff6e0', 0); }
  /** Bildausschnitt: schmale Stücke rücken näher */ frame = '-3 -3 102 102';
  get svg() { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${this.frame}" width="192" height="192"><g>${this.out}</g></svg>`; }
}
