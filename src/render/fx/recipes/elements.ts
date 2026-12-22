import type { Element } from '../../../contracts/ids';
import { ELEM, TINT } from '../palette';
import { SPR, type FxKit } from '../types';
import { reach, rnd, TAU, type Stage } from './util';

/** Staubballen am Boden, vom Zentrum weg */
export function dust(k: FxKit, x: number, z: number, r: number, n: number, size: number, color: string = TINT.dust, dir?: number, spread?: number) {
  k.emit({ sprite: SPR.smoke, n, x, y: size * 0.35, z, r, rim: true, dir, spread, speed: [r * 0.8 + 0.8, r * 1.4 + 1.6], up: [0.2, 0.7], drag: 4.5, life: [0.35, 0.65], size: [size * 0.55, size * 1.3], grow: 1.7, color, color2: TINT.dustLo, spin: 0.8, alpha: 0.85 });
}
/** Steinbrocken im Bogen */
export function chips(k: FxKit, x: number, z: number, r: number, n: number, up = 5, color: string = TINT.stone) { k.emit({ sprite: SPR.shard, n, x, y: 0.15, z, r: r * 0.5, speed: [r * 0.6 + 0.6, r * 1.3 + 1.4], up: [up * 0.6, up], gravity: 15, life: [0.6, 0.95], size: [0.14, 0.32], color, color2: TINT.dustLo, spin: 7 }); }

/** Treffer je Element. p: 0.6 klein · 1 normal · 1.6 schwer · 2.1 kritisch */
export function strike(st: Stage, el: Element, x: number, y: number, z: number, dir: number, p: number, tint?: string) {
  const k = st.k, c = ELEM[el], S = Math.sqrt(p);
  const star = (size: number, color: string, hdr = 2.4) => k.emit({ sprite: SPR.star, n: 1, x, y, z, life: 0.15 + 0.04 * S, size: size * Math.min(1.35, S), grow: 0.45, color, hdr, add: 0.25 });
  const rays = (n: number, color: string, speed = 9, size = 0.42) => k.emit({ sprite: SPR.streak, n: n * S, x, y, z, dir, spread: 0.95, speed: [speed * 0.45 * S, speed * S], up: [-0.6, 3.4], gravity: 7, drag: 3.2, life: [0.16, 0.34], size: [size * 0.6, size], stretch: 0.9, color, color2: c.dark, hdr: 2.4, add: 0.3 });
  switch (el) {
    case 'physical':
      star(1.25, tint ?? c.core); rays(9, tint ?? c.main, 11);
      k.emit({ sprite: SPR.impact, n: 1, x, y, z, life: 0.17, size: 1.3 * S, grow: 1.35, color: tint ?? c.main, hdr: 1.5, add: 0 }); break;
    case 'fire':
      k.emit({ sprite: SPR.impact, n: 1, x, y, z, life: 0.16, size: 1.4 * S, grow: 1.3, color: c.main, hdr: 2.4 });
      k.emit({ sprite: SPR.flame, n: 5 * S, x, y: y - 0.25, z, r: 0.3 * S, dir, spread: 1, speed: [0.4, 2], up: [0.8, 2.2], drag: 3, life: [0.28, 0.5], size: [0.5 * S, 0.95 * S], grow: 0.55, color: c.main, color2: '#c42a08', hdr: 2.1, add: 0.15 });
      rays(6, '#ffb040', 7, 0.26); k.emit({ sprite: SPR.smoke, n: 1 * p, x, y: y + 0.4, z, r: 0.25, up: [0.8, 1.3], life: [0.5, 0.75], delay: 0.12, size: 0.6, grow: 1.5, color: TINT.smoke, color2: TINT.smokeLo, alpha: 0.75 }); break;
    case 'ice':
      star(1.35, c.core); k.emit({ sprite: SPR.shard, n: 8 * S, x, y, z, dir, spread: 1.2, speed: [2, 6 * S], up: [1.2, 4.5], gravity: 14, drag: 1, life: [0.45, 0.8], size: [0.16, 0.42 * S], color: c.main, color2: c.dark, hdr: 1.6, spin: 6 });
      k.emit({ sprite: SPR.impact, n: 1, x, y, z, life: 0.2, size: 1.5 * S, grow: 1.2, color: c.main, hdr: 1.6 }); break;
    case 'lightning':
      star(1.5, c.core, 3); for (let i = 0, n = Math.round(2 + S * 2); i < n; i++) { const a = dir + rnd(-1.5, 1.5), l = rnd(0.7, 1.4) * S; k.beam(x, y, z, x + Math.sin(a) * l, Math.max(0.1, y + rnd(-0.8, 0.7) * S), z + Math.cos(a) * l, c.main, 0.075 * S, rnd(0.12, 0.24), 0.5); }
      rays(5, c.main, 12, 0.3); break;
    case 'shadow':
      k.emit({ sprite: SPR.splat, n: 1, x, y, z, life: 0.32, size: 1.35 * S, grow: 1.35, color: c.dark, color2: TINT.ink });
      k.emit({ sprite: SPR.ash, n: 8 * S, x, y, z, r: 0.2, dir, spread: 1.4, speed: [1.5, 5 * S], up: [0.2, 2.2], drag: 3.5, life: [0.3, 0.6], size: [0.45, 0.95 * S], stretch: 0.4, color: '#2a0d4c', color2: TINT.ink });
      k.emit({ sprite: SPR.star, n: 1, x, y, z, life: 0.18, size: 0.95 * S, grow: 0.4, color: c.main, hdr: 2.6 }); rays(5, c.main, 8, 0.3); break;
    case 'arcane':
      star(1.2, c.core); k.emit({ sprite: SPR.rune, n: 1, x, y, z, life: 0.3, size: 1.15 * S, grow: 1.35, spin: 2, color: c.main, hdr: 2 });
      k.emit({ sprite: SPR.glow, n: 6 * S, x, y, z, speed: [2, 5 * S], up: [-1, 2.4], drag: 4, life: [0.25, 0.5], size: [0.14, 0.3], grow: 0.3, color: c.main, hdr: 2.4 }); break;
    case 'poison':
      k.emit({ sprite: SPR.splat, n: 1, x, y, z, life: 0.3, size: 1.15 * S, grow: 1.25, color: c.main, color2: c.dark, hdr: 1.3 });
      k.emit({ sprite: SPR.bubble, n: 5 * S, x, y, z, r: 0.25, dir, spread: 1.5, speed: [0.6, 2.4], up: [0.6, 2], drag: 2.4, life: [0.35, 0.7], size: [0.14, 0.34], color: c.main, hdr: 1.4 });
      k.emit({ sprite: SPR.splat, n: 5 * S, x, y, z, dir, spread: 0.9, speed: [2, 5], up: [1, 3.4], gravity: 13, life: [0.4, 0.65], size: [0.13, 0.28], color: c.main, color2: c.dark, hdr: 1.2 }); break;
    case 'spirit':
      star(1.15, c.core); k.emit({ sprite: SPR.ring, n: 1, x, y, z, life: 0.24, size: 0.6 * S, grow: 2.6, color: c.main, hdr: 1.8 });
      k.emit({ sprite: SPR.flame, n: 5 * S, x, y, z, r: 0.25, speed: [0.5, 2.2], up: [0.8, 2.6], drag: 2.5, life: [0.35, 0.65], size: [0.3, 0.6], grow: 0.4, color: c.main, color2: c.dark, hdr: 1.9, add: 0.35 }); break;
  }
}

/** Bodenspur eines Elements: Brandfleck, Eisrisse, Giftlache … */
export function mark(k: FxKit, el: Element, x: number, z: number, r: number, life = 2.2) {
  const c = ELEM[el];
  if (el === 'physical') k.decal({ sprite: SPR.cracks, x, z, r, color: '#e8a050', life: life * 0.8, hdr: 1.4, alpha: 0.85, from: 1 });
  else if (el === 'fire') { k.decal({ sprite: SPR.splat, x, z, r: r * 0.95, color: TINT.ink, life: life * 1.3, alpha: 0.8 }); k.decal({ sprite: SPR.cracks, x, z, r: r * 0.85, color: c.main, life, hdr: 2.6, from: 1 }); }
  else if (el === 'ice') { k.decal({ sprite: SPR.impact, x, z, r, color: '#cfeeff', life: life * 0.9, alpha: 0.7, from: 0.5 }); k.decal({ sprite: SPR.cracks, x, z, r: r * 0.8, color: c.main, life, hdr: 1.8, from: 1 }); }
  else if (el === 'lightning') { k.decal({ sprite: SPR.splat, x, z, r: r * 0.6, color: TINT.ink, life, alpha: 0.7 }); k.decal({ sprite: SPR.cracks, x, z, r: r * 0.95, color: c.main, life: life * 0.45, hdr: 3, from: 1 }); }
  else if (el === 'arcane') k.decal({ sprite: SPR.rune, x, z, r: r * 0.9, color: c.main, life: life * 0.7, hdr: 1.8, from: 1 });
  else if (el === 'spirit') k.decal({ sprite: SPR.rune, x, z, r: r * 0.85, color: c.main, life: life * 0.6, hdr: 1.5, from: 1 });
  else k.decal({ sprite: SPR.splat, x, z, r, color: c.dark, life, alpha: 0.85, from: 0.5 });
}

/** Kreisförmige Entladung bis Radius r. p steigert Menge und Licht. */
export function nova(st: Stage, el: Element, x: number, z: number, r: number, p = 1, noMark = false) {
  const k = st.k, c = ELEM[el], L = 0.34 + r * 0.028, n = Math.min(46, (10 + r * 4.5) * p), v = reach(r * 0.95, L, 3), S = Math.min(2.1, 0.55 + r * 0.17);
  k.decal({ sprite: SPR.ring, x, z, r: r * 1.05, color: c.main, life: L * 1.35, hdr: 2.1, from: 0.12 });
  if (p > 1) st.later(0.1, () => k.decal({ sprite: SPR.ring, x, z, r: r * 0.8, color: c.core, life: L * 1.3, hdr: 1.5, from: 0.08 }));
  if (!noMark) mark(k, el, x, z, r * 0.72, 1.6 + r * 0.12);
  k.emit({ sprite: SPR.star, n: 1, x, y: 0.7, z, life: 0.2, size: 1.1 * S + 0.5, grow: 0.6, color: c.core, hdr: 2.1 });
  st.light(x, 1.4, z, c.main, 22 * p, r * 1.6 + 4, 0.4);
  const wave = { x, y: 0.35, z, r: r * 0.12, rim: true, speed: [v * 0.82, v * 1.05] as [number, number], drag: 3 };
  switch (el) {
    case 'physical': dust(k, x, z, r * 0.45, n * 0.45, 0.55 * S + 0.25); chips(k, x, z, r * 0.6, n * 0.5, 4 + r * 0.5); k.emit({ ...wave, sprite: SPR.streak, n: n * 0.7, up: [0.3, 1.4], life: [L * 0.6, L], size: [0.4, 0.8], stretch: 1, color: c.main, color2: c.dark, hdr: 2 }); break;
    case 'fire': k.emit({ ...wave, sprite: SPR.flame, n: n * 0.9, y: 0.45, up: [0.3, 1.2], life: [L * 0.8, L * 1.3], size: [0.65 * S, 1.15 * S], grow: 0.7, color: c.main, color2: '#b82606', hdr: 2.1, add: 0.1 }); k.emit({ sprite: SPR.flame, n: n * 0.3, x, y: 0.6, z, r: r * 0.5, up: [1, 2.6], life: [0.35, 0.65], size: [0.8 * S, 1.5 * S], grow: 0.6, color: '#ffa030', color2: '#c22c08', hdr: 2.1 }); embers(k, x, z, r, n * 0.6); k.emit({ sprite: SPR.smoke, n: n * 0.16, x, y: 0.9, z, r: r * 0.6, up: [0.9, 1.6], delay: [0.15, 0.3], life: [0.6, 1], size: [0.7 * S, 1.1 * S], grow: 1.5, color: TINT.smoke, color2: TINT.smokeLo, alpha: 0.7 }); break;
    case 'ice': k.emit({ ...wave, sprite: SPR.shard, n: n * 0.8, up: [0.6, 2.2], gravity: 6, life: [L, L * 1.7], size: [0.25, 0.6 * S], stretch: 0.5, color: c.main, color2: c.dark, hdr: 1.6 }); st.later(L * 0.45, () => spikes(k, x, z, r * 0.8, n * 0.5, S)); k.emit({ ...wave, sprite: SPR.smoke, n: n * 0.25, up: 0.2, life: [L, L * 1.4], size: [0.5 * S, 0.8 * S], color: '#cfe8f4', color2: '#7fa8c8', alpha: 0.8 }); break;
    case 'lightning': for (let i = 0, m = Math.min(9, 4 + Math.round(r)); i < m; i++) { const a = (i / m) * TAU + rnd(-0.3, 0.3), l = r * rnd(0.7, 1.02); k.beam(x, 0.8, z, x + Math.sin(a) * l, rnd(0.15, 0.7), z + Math.cos(a) * l, c.main, 0.12, rnd(0.2, 0.38), 0.75); } k.emit({ ...wave, sprite: SPR.streak, n: n * 0.7, up: [0.5, 2.5], life: [L * 0.6, L], size: [0.3, 0.6], stretch: 1.2, color: c.main, hdr: 2.8 }); break;
    case 'shadow': k.emit({ ...wave, sprite: SPR.smoke, n: n * 0.55, y: 0.4, up: [0.1, 0.6], life: [L, L * 1.6], size: [0.6 * S, 1 * S], grow: 1.25, color: '#2a0f48', color2: TINT.ink }); k.emit({ ...wave, sprite: SPR.ash, n: n * 0.9, up: [0.4, 2], life: [L, L * 1.5], size: [0.6, 1.2 * S], stretch: 0.6, color: c.dark, color2: TINT.ink }); k.emit({ ...wave, sprite: SPR.streak, n: n * 0.6, up: [0.2, 1.4], life: [L * 0.7, L * 1.2], size: [0.4, 0.8], stretch: 1, color: c.main, hdr: 2.6 }); break;
    case 'arcane': k.emit({ ...wave, sprite: SPR.glow, n: n * 0.8, up: [0.2, 1.6], life: [L, L * 1.5], size: [0.25, 0.5 * S], grow: 0.4, color: c.main, hdr: 2.4 }); k.emit({ ...wave, sprite: SPR.streak, n: n * 0.6, up: [0, 0.8], life: [L * 0.7, L], size: [0.5, 1], stretch: 1.1, color: c.core, color2: c.main, hdr: 2 }); k.emit({ sprite: SPR.rune, n: 1, x, y: 1, z, life: 0.45, size: 1.6 * S, grow: 1.5, spin: 1.5, color: c.main, hdr: 2 }); break;
    case 'poison': k.emit({ ...wave, sprite: SPR.smoke, n: n * 0.5, up: [0.1, 0.5], life: [L * 1.2, L * 2.2], size: [0.55 * S, 0.95 * S], grow: 1.3, color: '#6fae3a', color2: c.dark, alpha: 0.9 }); k.emit({ ...wave, sprite: SPR.splat, n: n * 0.6, up: [1.5, 3.5], gravity: 11, life: [0.5, 0.8], size: [0.2, 0.5], color: c.main, color2: c.dark, hdr: 1.3 }); k.emit({ sprite: SPR.bubble, n: n * 0.5, x, y: 0.3, z, r: r * 0.8, up: [0.8, 2], delay: [0, 0.35], life: [0.4, 0.8], size: [0.16, 0.42], color: c.main, hdr: 1.4 }); break;
    case 'spirit': k.emit({ ...wave, sprite: SPR.flame, n: n * 0.7, up: [0.4, 1.4], life: [L, L * 1.6], size: [0.4 * S, 0.8 * S], grow: 0.5, color: c.main, color2: c.dark, hdr: 1.9, add: 0.3 }); motes(k, x, z, r * 0.8, n * 0.6, c.main); break;
  }
}
/** Eiszacken schießen aufrecht aus dem Boden */
export function spikes(k: FxKit, x: number, z: number, r: number, n: number, S = 1) { k.emit({ sprite: SPR.shard, n, x, y: 0.25, z, r, up: [0.3, 0.9], drag: 6, life: [0.45, 0.8], size: [0.5 * S, 1.05 * S], stretch: 0, spin: 0, color: '#a8e0ff', color2: ELEM.ice.dark, hdr: 1.4 }); }
export function embers(k: FxKit, x: number, z: number, r: number, n: number, color = '#ffb040') { k.emit({ sprite: SPR.streak, n, x, y: 0.4, z, r: r * 0.7, speed: [0.3, 1.6], up: [1.6, 4.2], drag: 1.4, life: [0.5, 1.1], size: [0.12, 0.26], stretch: 1.2, color, color2: ELEM.fire.main, hdr: 2.6 }); }
/** aufsteigende Lichtfunken */
export function motes(k: FxKit, x: number, z: number, r: number, n: number, color: string, y = 0.3) { k.emit({ sprite: SPR.glow, n, x, y, z, r, up: [0.9, 2.4], drag: 0.8, life: [0.6, 1.15], delay: [0, 0.25], size: [0.13, 0.3], grow: 0.3, color, hdr: 2.3 }); }
/** Kraft sammelt sich an einem Punkt */
export function gather(k: FxKit, el: Element, x: number, y: number, z: number, r: number, dur: number, n: number) {
  const c = ELEM[el], v = -r / dur; k.emit({ sprite: el === 'shadow' ? SPR.ash : SPR.streak, n, x, y, z, r, rim: true, speed: [v * 0.95, v * 0.7], up: 0, delay: [0, dur * 0.35], life: dur * 0.75, size: el === 'shadow' ? [0.35, 0.6] : [0.2, 0.4], grow: 0.4, stretch: 1.2, color: el === 'shadow' ? '#3a1466' : c.main, color2: c.core, hdr: el === 'shadow' ? 1 : 2.2 });
  k.emit({ sprite: SPR.glow, n: 1, x, y, z, life: dur, size: 0.24 + r * 0.16, grow: 2, color: c.main, hdr: 2.2 });
}
/** Schutzhülle: doppelter Ring um eine Figur */
export function ward(k: FxKit, x: number, z: number, h: number, r: number, color: string, big = 1) {
  k.emit({ sprite: SPR.bubble, n: 1, x, y: h * 0.55, z, life: 0.45, size: Math.max(h * 1.15, r * 2) * big, grow: 1.12, color, hdr: 1.5, alpha: 0.85, add: 0.5 }); k.emit({ sprite: SPR.ring, n: 1, x, y: h * 0.55, z, life: 0.3, size: h * 0.8 * big, grow: 1.7, color, hdr: 2 }); k.decal({ sprite: SPR.rune, x, z, r: r * 1.15, color, life: 0.8, hdr: 1.6, from: 0.7 });
}
