/** Gestochene Zierformen des HUD als SVG-Texte: Strahlenkranz, Schwingen, Ringe, Fadenkreuz. */
import { swell } from '../icons/engraving';

const wrap = (box: string, body: string, cls = '', extra = '') => `<svg class="${cls}" viewBox="${box}" aria-hidden="true" ${extra}>${body}</svg>`;
const ray = (a: number, r0: number, r1: number, w0: number, w1: number, c = 50) => swell(c + Math.sin(a) * r0, c - Math.cos(a) * r0, c + Math.sin(a) * r1, c - Math.cos(a) * r1, w0, w1);

export const CORONA_RAYS = 40;
/** Strahlenkranz: jeder Strahl ist ein eigener Pfad, damit er einzeln aufleuchten kann (im Uhrzeigersinn ab oben). */
export const corona = () => {
  let s = ''; for (let i = 0; i < CORONA_RAYS; i++) { const a = (i / CORONA_RAYS) * Math.PI * 2, long = i % 5 === 0; s += `<path d="${ray(a, 37.5, long ? 50 : i % 5 === 2 || i % 5 === 3 ? 45.5 : 43.5, long ? 3.2 : 2.6, 0.3)}"/>`; }
  return wrap('0 0 100 100', s, 'corona');
};
/** Ringe und Gradstriche der Scheibe. */
export const discRim = () => {
  let t = ''; for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; t += ray(a, 30.4, i % 6 ? 32 : 33.6, 0.7, 0.7); }
  return wrap('0 0 100 100', `<circle cx="50" cy="50" r="35.600" class="r1"/><circle cx="50" cy="50" r="30" class="r2"/><path d="${t}" class="t"/>`, 'rim');
};
/** Umriss einer Schwinge (Spitze links): dieselbe Form nutzt `--wing` im Stylesheet als Beschnitt. */
export const wingLine = () => wrap('0 0 170 20', '<path d="M169.300.900 52 3.600 1.600 11.200 52 16.800 166.500 19.100Z" class="r1"/><path d="M60 1.400 24 5.200M60 18.900 24 15.300" class="r2"/>', 'wing-line', 'preserveAspectRatio="none"');

/** Kompassring der Minimap; Nordzeichen dreht über das Elternelement. */
export const compass = () => {
  let t = ''; for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; t += ray(a, 46.2, i % 5 ? 47.600 : 49.300, 0.9, 0.5); }
  return wrap('0 0 100 100', `<circle cx="50" cy="50" r="45.600" class="r1"/><circle cx="50" cy="50" r="43.900" class="r2"/><path d="${t}" class="t"/>`, 'compass');
};
export const compassNeedle = () => wrap('0 0 100 100', '<path d="M50 0 53.400 7.600 50 6 46.600 7.600Z"/>', 'needle');

/** Zielmarke am Boden: vier gestochene Klammern; gesperrt schließen sie sich zu Dornen. */
export const reticle = () => {
  let arcs = '', thorns = '';
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4, p = (d: number, r: number) => `${(50 + Math.sin(a + d) * r).toFixed(1)} ${(50 - Math.cos(a + d) * r).toFixed(1)}`;
    arcs += `M${p(-0.42, 44)}A44 44 0 0 1 ${p(0.42, 44)}`; thorns += `M${p(0, 33)}L${p(-0.13, 48)}L${p(0, 45)}L${p(0.13, 48)}Z`;
  }
  return wrap('0 0 100 100', `<path d="${arcs}" class="a"/><path d="${thorns}" class="b"/>`, 'reticle');
};
/** Pfeil mit Schaft für Richtungen, zeigt nach rechts. Eine bloße Spitze liest sich schräg gestellt falsch herum. */
export const pointer = () => wrap('0 0 40 40', '<path d="M39 20 21 9.500 24.500 17.500H2V22.500H24.500L21 30.500Z"/>', 'ptr');
/** Kreisbogen für Halte- und Restzeitanzeigen; `--f` (0..1) füllt ihn. */
export const progressRing = () => wrap('0 0 44 44', '<circle cx="22" cy="22" r="19.500" class="bg"/><circle cx="22" cy="22" r="19.500" class="fg" pathLength="1" transform="rotate(-90 22 22)"/>', 'ring');
/** Strahlenbündel für Aufstieg und Sieg. */
export const sunburst = (n = 56) => { let d = ''; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; d += ray(a, 21, i % 2 ? 36 : 49, i % 2 ? 0.5 : 0.9, 0.1); } return wrap('0 0 100 100', `<path d="${d}"/>`, 'burst'); };
