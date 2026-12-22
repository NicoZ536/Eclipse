import type { Element } from '../../../contracts/ids';
import type { SimEvent } from '../../../contracts/sim';
import { Synergies } from '../../../sim/registry';
import { ELEM, TINT } from '../palette';
import { SPR } from '../types';
import { chips, dust, embers, motes, nova, spikes, strike } from './elements';
import { collapse } from './named';
import { reach, rnd, TAU, type Stage } from './util';

type Sig = (st: Stage, x: number, z: number) => void;
/** Je Kombination: zwei Farben und eine eigene Geste. Erkennung über ID oder Namen. */
const SIGNS: { re: RegExp; a: string; b: string; run: Sig }[] = [
  { re: /shatter|zerschmett/, a: '#7ad4ff', b: '#fff4dc', run(st, x, z) { // Eis zerspringt in große Facetten
    const k = st.k; k.emit({ sprite: SPR.shard, n: 30, x, y: 1, z, r: 0.4, speed: [4, 11], up: [2, 7.5], gravity: 16, drag: 1, life: [0.7, 1.15], size: [0.35, 1.05], color: '#a8e4ff', color2: ELEM.ice.dark, hdr: 1.7, spin: 6 }); spikes(k, x, z, 2.2, 12, 1.4); k.decal({ sprite: SPR.cracks, x, z, r: 3.4, color: '#7ad4ff', life: 2.2, hdr: 2.4, from: 1 }); chips(k, x, z, 1.6, 8, 6); } },
  { re: /shadow_?burn|schattenbrand|shadowfire/, a: '#a24bff', b: '#ff7a24', run(st, x, z) { // schwarze Flammen mit Glutrand
    const k = st.k; for (let i = 0; i < 2; i++) k.emit({ sprite: SPR.flame, n: 16, x, y: 0.7, z, r: 0.5 + i * 0.9, rim: true, speed: [0.6, 2.4], up: [1.5, 3.6], drag: 1.6, delay: i * 0.08, life: [0.5, 0.85], size: [1, 1.9], grow: 0.6, color: i ? '#3a1060' : '#ff7a24', color2: i ? '#0d0418' : '#8a1a5a', hdr: i ? 1.2 : 2.3 }); embers(k, x, z, 2.4, 20, '#ff9a4a'); nova(st, 'shadow', x, z, 3.2, 0.8, true); k.decal({ sprite: SPR.cracks, x, z, r: 3, color: '#ff7a24', life: 2, hdr: 2.6, from: 1 }); } },
  { re: /bulwark|bollwerk|charge|aufladung/, a: '#ffd070', b: '#5a7dff', run(st, x, z) { // Schilde aus Runen, Säulenkranz
    const k = st.k; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, px = x + Math.sin(a) * 2.4, pz = z + Math.cos(a) * 2.4; st.later(i * 0.03, () => { k.pillar(px, pz, 3.8, 0.42, i % 2 ? '#5a7dff' : '#ffd070', 0.8, 2); k.emit({ sprite: SPR.rune, n: 1, x: px, y: 1.3, z: pz, life: 0.7, size: 1.3, grow: 1.2, spin: 1, color: i % 2 ? '#5a7dff' : '#ffd070', hdr: 2 }); }); } k.decal({ sprite: SPR.rune, x, z, r: 3.4, color: '#ffd070', life: 1.6, hdr: 2, from: 0.8 }); } },
  { re: /collapse|kollaps|implo/, a: '#a24bff', b: '#5a7dff', run(st, x, z) { collapse(st, x, z, 4.2, '#a24bff', 'arcane'); } },
  { re: /soul_?storm|seelengewitter/, a: '#3fe8b4', b: '#8fb8ff', run(st, x, z) { // Seelen kreisen, Blitze springen dazwischen
    const k = st.k; k.emit({ sprite: SPR.flame, n: 14, x, y: 1, z, r: 2.6, rim: true, speed: [-1.2, 0.4], up: [1, 2.6], life: [0.7, 1], size: [0.7, 1.2], grow: 0.5, color: '#3fe8b4', color2: ELEM.spirit.dark, hdr: 2 }); st.repeat(6, 0.07, (i) => { const a = i * 2.3, b = a + 2.1, r = 2.6; k.beam(x + Math.sin(a) * r, 1.4, z + Math.cos(a) * r, x + Math.sin(b) * r, 1, z + Math.cos(b) * r, i % 2 ? '#8fb8ff' : '#3fe8b4', 0.17, 0.26, 0.8); }); st.repeat(3, 0.13, () => bolt(st, x + rnd(-1.6, 1.6), z + rnd(-1.6, 1.6), '#9ff0dc')); } },
  { re: /thunder|gewitterregen|storm|rain/, a: '#8fb8ff', b: '#9fd8e8', run(st, x, z) { // Blitzeinschläge im Regen
    const k = st.k; k.emit({ sprite: SPR.streak, n: 34, x, y: 5.5, z, r: 3.4, up: [-15, -11], stretch: 1.5, delay: [0, 0.45], life: 0.42, size: [0.35, 0.6], color: TINT.water, hdr: 1.4 }); bolt(st, x, z, '#cfe2ff', 1.5); st.repeat(5, 0.09, (i) => { const a = i * 1.9; bolt(st, x + Math.sin(a) * 2.5, z + Math.cos(a) * 2.5, '#8fb8ff'); }); k.emit({ sprite: SPR.splat, n: 18, x, y: 0.2, z, r: 1.4, speed: [2, 5], up: [2, 4.5], gravity: 13, life: [0.4, 0.7], size: [0.14, 0.34], color: TINT.water, hdr: 1.3 }); } },
  { re: /toxi|poison|gift/, a: '#7ed63a', b: '#ff9a2a', run(st, x, z) { // grüner Ballen platzt, Stichflammen darin
    const k = st.k; k.emit({ sprite: SPR.smoke, n: 16, x, y: 0.8, z, r: 0.5, rim: true, speed: [4, 8], up: [0.5, 2.6], drag: 4, life: [0.6, 1.05], size: [1.1, 1.8], grow: 1.4, color: '#7fc23a', color2: ELEM.poison.dark }); k.emit({ sprite: SPR.flame, n: 14, x, y: 0.6, z, r: 1.1, speed: [0.6, 2.6], up: [1.2, 3.4], drag: 2, life: [0.35, 0.65], size: [0.9, 1.6], grow: 0.6, color: '#ffb02a', color2: '#5aa01a', hdr: 2.2 }); k.emit({ sprite: SPR.splat, n: 22, x, y: 1, z, speed: [3, 8], up: [2, 6], gravity: 14, life: [0.5, 0.9], size: [0.2, 0.5], color: '#9aea4a', color2: ELEM.poison.dark, hdr: 1.4 }); k.decal({ sprite: SPR.splat, x, z, r: 3.2, color: ELEM.poison.dark, life: 2.4, alpha: 0.85, from: 0.4 }); } },
];
/** Blitz vom Himmel mit Einschlagstern */
export function bolt(st: Stage, x: number, z: number, color: string, s = 1) { const k = st.k; k.beam(x + rnd(-0.8, 0.8), 8, z + rnd(-0.8, 0.8), x, 0.1, z, color, 0.2 * s, 0.3, 0.9); k.decal({ sprite: SPR.impact, x, z, r: 1.3 * s, color, life: 0.35, hdr: 2.4, from: 0.5 }); k.decal({ sprite: SPR.cracks, x, z, r: 1.2 * s, color, life: 0.9, hdr: 2.6, from: 1 }); k.emit({ sprite: SPR.star, n: 1, x, y: 0.4, z, life: 0.2, size: 1.6 * s, grow: 0.5, color: '#ffffff', hdr: 2.6 }); k.emit({ sprite: SPR.streak, n: 6 * s, x, y: 0.2, z, speed: [2, 6], up: [1, 4], gravity: 10, life: [0.2, 0.4], size: 0.3, stretch: 1, color, hdr: 2.6 }); st.light(x, 1.5, z, color, 22 * s, 8, 0.2); }

export function onSynergy(st: Stage, e: Extract<SimEvent, { type: 'synergy' }>) {
  const k = st.k, key = `${e.id} ${e.name}`.toLowerCase(), sig = SIGNS.find((s) => s.re.test(e.id.toLowerCase())) ?? SIGNS.find((s) => s.re.test(key)), def = Synergies.find(e.id), el: Element = def?.element ?? 'arcane', el2: Element = def?.trigger.element?.find((q) => q !== el) ?? 'spirit', a = sig?.a ?? ELEM[el].main, b = sig?.b ?? ELEM[el2].main, { x, z } = e;
  // Gemeinsame Sprache aller Synergien: gegenläufige Runenkreise und zwei Ringe in beiden Farben, darüber der Doppelstern
  k.decal({ sprite: SPR.rune, x, z, r: 2.5, color: a, life: 1.35, hdr: 1.7, from: 0.55 }); k.decal({ sprite: SPR.ring, x, z, r: 4.4, color: a, life: 0.6, hdr: 1.8 }); st.later(0.09, () => k.decal({ sprite: SPR.ring, x, z, r: 3.5, color: b, life: 0.6, hdr: 1.8 }));
  k.emit({ sprite: SPR.star, n: 1, x, y: 1.5, z, life: 0.4, size: 4.6, grow: 0.6, spin: 0, color: a, hdr: 2.6 }); k.emit({ sprite: SPR.impact, n: 1, x, y: 1.4, z, life: 0.34, size: 2.8, grow: 1.9, color: b, hdr: 2.5 }); const v = reach(4.2, 0.5, 3); k.emit({ sprite: SPR.streak, n: 16, x, y: 1.1, z, r: 0.4, rim: true, speed: [v * 0.7, v], up: [0.2, 2], drag: 3, life: [0.35, 0.5], size: [0.6, 1.1], stretch: 1.2, color: b, hdr: 2.4 });
  if (sig) sig.run(st, x, z); else { nova(st, el, x, z, 3.4, 1.2); st.later(0.12, () => strike(st, el2, x, 1.2, z, 0, 2.2)); } motes(k, x, z, 2.6, 12, b); dust(k, x, z, 1.4, 8, 0.8);
  // Lichtfaden zu beiden Helden: wer hat zusammengewirkt?
  for (const [id, col] of [[e.byId, b], [e.withId, a]] as const) { const h = st.actor(id); if (h && Math.hypot(h.x - x, h.z - z) < 16) k.beam(h.x, 1.2, h.z, x, 1.3, z, col, 0.12, 0.5); }
  st.light(x, 1.8, z, a, 24, 11, 0.5); k.ctx.flash(a, 0.12, 0.25); k.ctx.shock(x, z, 0.6); k.ctx.shake(x, z, 0.4);
}
