/**
 * Stichel für die Bühnenbilder der Stationen: dieselbe Machart wie die Ausrüstungsbilder (zwei Lichtstufen, Schraffur, Tuschekontur, Licht von links oben),
 * aber auf einem Blatt beliebiger Größe. Jedes Bild entsteht einmal und wird als Grafik eingesetzt, der Browser zeichnet es also nicht bei jeder Regung neu.
 */
import { h } from '../../../core/dom';
import { swell } from '../../../icons/engraving';
import { GOLD, INK, oval, type Ware } from '../../wares/plate';

const near = (v: number) => +v.toFixed(1);
export const rect = (x: number, y: number, w: number, hh: number) => `M${near(x)} ${near(y)}L${near(x + w)} ${near(y)}L${near(x + w)} ${near(y + hh)}L${near(x)} ${near(y + hh)}Z`;
const mix = (a: string, b: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;
/** Farbton abdunkeln: Ferne und Nacht */ export const dusk = (m: Ware, k = 0.45, to = '#1a1528'): Ware => [mix(m[0], to, k), mix(m[1], to, k)];

export class Etch {
  private out = ''; private n = 0; private readonly hatch: string;
  constructor(readonly w: number, readonly h: number, private readonly step = 4.4) {
    let d = ''; const t = h * 0.62; for (let x = -t; x < w + t; x += step) d += swell(x + t, -4, x, h + 4, 0.6, step * 0.42); this.hatch = d;
  }
  /** Teil mit Körper: Schatten, Schraffur, Halbton, Licht, Kontur */
  part(d: string, m: Ware, lit = 6, w = 2.2): this {
    const id = `e${this.n++}`; this.out += `<clipPath id="${id}"><path d="${d}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${id})"><path d="${d}" fill="${m[1]}"/><path d="${d}" fill="${mix(m[0], m[1], 0.45)}" transform="translate(${-lit} ${near(-lit * 0.8)})"/><use href="#h" opacity=".5"/><path d="${d}" fill="${m[0]}" transform="translate(${near(-lit * 1.9)} ${near(-lit * 1.5)})"/></g><path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`; return this;
  }
  /** Fläche ohne Körper; `hatched` legt Schraffur darüber */
  flat(d: string, fill: string, w = 0, hatched = 0): this {
    this.out += `<path d="${d}" fill="${fill}" fill-rule="evenodd"${w ? ` stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"` : ''}/>`;
    if (hatched) { const id = `e${this.n++}`; this.out += `<clipPath id="${id}"><path d="${d}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${id})"><use href="#h" opacity="${hatched}"/></g>`; } return this;
  }
  line(d: string, w = 1.6, c = INK, o = 1): this { this.out += `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o < 1 ? ` opacity="${o}"` : ''}/>`; return this; }
  /** Lichtfleck mit Rand: gestufte Scheiben statt Verlauf */
  glow(x: number, y: number, r: number, c: string, o = 0.12, ry = r): this { for (const k of [1, 0.72, 0.46]) this.out += `<ellipse cx="${x}" cy="${y}" rx="${near(r * k)}" ry="${near(ry * k)}" fill="${c}" opacity="${o}"/>`; return this; }
  gem(x: number, y: number, r: number, c: string): this { return this.flat(oval(x, y, r + 1.6), GOLD[1], 1.4).flat(oval(x, y, r), c, 1).flat(oval(x - r * 0.3, y - r * 0.35, r * 0.34), '#fff6e0'); }
  /** Flamme mit hellem Kern, Fuß bei (x, y) */
  flame(x: number, y: number, k: number, outer = '#ff9a3c', core = '#ffe9b0'): this {
    const p = (s: string) => s.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_m, a: string, b: string) => `${near(x + +a * k)} ${near(y + +b * k)}`);
    return this.flat(p('M0 0C-9 0 -12 -8 -9 -15C-7 -19 -5 -21 -5 -26C-1 -23 0 -20 0 -17C3 -21 4 -26 2 -33C9 -27 13 -18 11 -9C10 -3 6 0 0 0Z'), outer, 1.8).flat(p('M0 -1C-5 -1 -6 -6 -4 -10C-2 -13 0 -14 1 -18C5 -13 6 -8 5 -5C4 -2 2 -1 0 -1Z'), core);
  }
  put(svg: string): this { this.out += svg; return this; }
  svg(view = `0 0 ${this.w} ${this.h}`): string { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" width="${this.w * 1.5}" height="${this.h * 1.5}" preserveAspectRatio="xMidYMax slice"><defs><path id="h" d="${this.hatch}" fill="${INK}"/></defs>${this.out}</svg>`; }
}

const made = new Map<string, string>();
/** Bild als Grafik, einmal je Schlüssel berechnet. `fit`: füllen (beschneiden) oder ganz zeigen */
export function plateImg(key: string, make: () => string, cls = ''): HTMLElement {
  let src = made.get(key); if (!src) made.set(key, (src = `data:image/svg+xml,${encodeURIComponent(make())}`)); return h('img', { class: `st-plate ${cls}`, src, alt: '', draggable: 'false', decoding: 'async' });
}
