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
      k.emit({ sprite: SPR.impact, n: 1, x, y, z, life: 0.16, size: 1.4 * S, grow: 1.3, color: c.main, hdr: 1.25 });
      k.emit({ sprite: SPR.flame, n: 5 * S, x, y: y - 0.25, z, r: 0.3 * S, dir, spread: 1, speed: [0.4, 2], up: [0.8, 2.2], drag: 3, life: [0.28, 0.5], size: [0.5 * S, 0.95 * S], grow: 0.55, color: c.main, color2: c.dark, hdr: 2.1, add: 0.15 });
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

/** Bodenspur eines Elements: Brandfleck, Eisrisse, Giftlache … glüht kurz und bleibt als Tuschestrich */
export function mark(k: FxKit, el: Element, x: number, z: number, r: number, life = 2.2) {
  const c = ELEM[el], cracks = (color: string, s: number, t: number, hdr: number) => k.decal({ sprite: SPR.cracks, x, z, r: r * s, color, life: t, hdr, from: 1, alpha: 0.9 });
  if (el === 'physical') cracks('#e8a050', 1, life * 0.8, 1.3);
  else if (el === 'fire') { k.decal({ sprite: SPR.splat, x, z, r: r * 0.9, color: TINT.ink, life: life * 1.2, alpha: 0.55 }); cracks(c.main, 0.85, life, 1.25); }
  else if (el === 'ice') { k.decal({ sprite: SPR.impact, x, z, r, color: '#cfeeff', life: life * 0.7, alpha: 0.5, from: 0.5 }); cracks(c.main, 0.8, life, 1.5); }
  else if (el === 'lightning') { k.decal({ sprite: SPR.splat, x, z, r: r * 0.5, color: TINT.ink, life, alpha: 0.6 }); cracks(c.main, 0.9, life * 0.45, 2); }
  else if (el === 'arcane' || el === 'spirit') cracks(c.main, 0.8, life * 0.6, 1.5);
  else k.decal({ sprite: SPR.splat, x, z, r, color: c.dark, life, alpha: 0.7, from: 0.5 });
}

/** Materie einer Entladung bis Radius r: rundum oder mit dir/spread als Kegel nach vorn. Startet mit Abstand zur Mitte, damit der Wirkende sichtbar bleibt. */
export function matter(k: FxKit, el: Element, x: number, z: number, r: number, n: number, o: { dir?: number; spread?: number } = {}) {
  const c = ELEM[el], L = Math.min(0.55, 0.32 + r * 0.026), r0 = o.dir === undefined ? r * 0.22 : 0.3, v = reach(r * 0.95 - r0, L, 3), S = Math.min(1.45, 0.55 + r * 0.13), wave = { x, y: 0.35, z, r: r0, rim: true, speed: [v * 0.82, v * 1.05] as [number, number], drag: 3, ...o };
  // im Kegel fliegen Dinge auch aus der Mitte des Fächers auf, nicht nur an der Front
  const inner = o.dir === undefined ? { x, z, r: r * 0.6 } : { x: x + Math.sin(o.dir) * r * 0.55, z: z + Math.cos(o.dir) * r * 0.55, r: r * 0.35 };
  switch (el) {
    case 'physical': dust(k, x, z, r * 0.5, n * 0.4, 0.5 * S + 0.2, TINT.dust, o.dir, o.spread); k.emit({ ...wave, sprite: SPR.shard, n: n * 0.4, y: 0.15, up: [2.5, 4.5 + r * 0.4], gravity: 15, drag: 0.6, speed: [r * 0.7, r * 1.5], life: [0.5, 0.85], size: [0.14, 0.34], color: TINT.stone, color2: TINT.dustLo, spin: 7 }); k.emit({ ...wave, sprite: SPR.streak, n: n * 0.4, up: [0.3, 1.2], life: [L * 0.6, L], size: [0.35, 0.65], stretch: 1, color: c.main, color2: c.dark, hdr: 1.6 }); break;
    case 'fire': k.emit({ ...wave, sprite: SPR.flame, n: n * 0.75, y: 0.45, up: [0.3, 1.1], life: [L * 0.8, L * 1.2], size: [0.6 * S, 1.05 * S], grow: 0.7, color: c.main, color2: c.dark, hdr: 1.25 }); k.emit({ sprite: SPR.flame, n: n * 0.2, ...inner, y: 0.6, up: [1, 2.4], life: [0.3, 0.5], size: [0.7 * S, 1.2 * S], grow: 0.6, color: '#ff8a1e', color2: c.dark, hdr: 1.25 }); embers(k, inner.x, inner.z, inner.r * 1.4, n * 0.5); k.emit({ sprite: SPR.smoke, n: n * 0.12, ...inner, y: 0.9, up: [0.9, 1.6], delay: [0.15, 0.3], life: [0.5, 0.8], size: [0.6 * S, 0.9 * S], grow: 1.4, color: TINT.smoke, color2: TINT.smokeLo, alpha: 0.65 }); break;
    case 'ice': k.emit({ ...wave, sprite: SPR.shard, n: n * 0.7, up: [0.6, 2.2], gravity: 6, life: [L, L * 1.6], size: [0.25, 0.6 * S], stretch: 0.5, color: c.main, color2: c.dark, hdr: 1.4 }); spikes(k, inner.x, inner.z, inner.r * 1.3, n * 0.4, S, L * 0.45); k.emit({ ...wave, sprite: SPR.smoke, n: n * 0.18, up: 0.2, life: [L, L * 1.3], size: [0.45 * S, 0.7 * S], color: '#cfe8f4', color2: '#7fa8c8', alpha: 0.7 }); break;
    case 'lightning': { const m = Math.min(7, 3 + Math.round(r * 0.8)); for (let i = 0; i < m; i++) { const a = o.dir === undefined ? (i / m) * TAU + rnd(-0.3, 0.3) : o.dir + rnd(-1, 1) * (o.spread ?? 0), l = r * rnd(0.65, 1); k.beam(x + Math.sin(a) * r0, 0.7, z + Math.cos(a) * r0, x + Math.sin(a) * l, rnd(0.1, 0.5), z + Math.cos(a) * l, c.main, 0.1, rnd(0.16, 0.3), 0.7); } k.emit({ ...wave, sprite: SPR.streak, n: n * 0.6, up: [0.5, 2.5], life: [L * 0.6, L], size: [0.25, 0.5], stretch: 1.2, color: c.main, hdr: 2 }); break; }
    case 'shadow': k.emit({ ...wave, sprite: SPR.smoke, n: n * 0.35, y: 0.4, up: [0.1, 0.6], life: [L, L * 1.4], size: [0.5 * S, 0.85 * S], grow: 1.2, color: '#2a0f48', color2: TINT.ink, alpha: 0.85 }); k.emit({ ...wave, sprite: SPR.ash, n: n * 0.8, up: [0.4, 2], life: [L, L * 1.4], size: [0.5, 1 * S], stretch: 0.6, color: c.dark, color2: TINT.ink }); k.emit({ ...wave, sprite: SPR.streak, n: n * 0.5, up: [0.2, 1.4], life: [L * 0.7, L * 1.1], size: [0.35, 0.7], stretch: 1, color: c.main, hdr: 2 }); break;
    case 'arcane': k.emit({ ...wave, sprite: SPR.glow, n: n * 0.6, up: [0.2, 1.6], life: [L, L * 1.4], size: [0.22, 0.42 * S], grow: 0.4, color: c.main, hdr: 1.8 }); k.emit({ ...wave, sprite: SPR.streak, n: n * 0.5, up: [0, 0.8], life: [L * 0.7, L], size: [0.4, 0.8], stretch: 1.1, color: c.main, color2: c.dark, hdr: 1.7 }); k.emit({ ...wave, sprite: SPR.rune, n: Math.min(6, n * 0.14), y: 0.8, up: [0.2, 0.8], life: [L, L * 1.4], size: [0.4, 0.6], spin: 2, color: c.main, hdr: 1.6 }); break;
    case 'poison': k.emit({ ...wave, sprite: SPR.smoke, n: n * 0.35, up: [0.1, 0.5], life: [L * 1.1, L * 1.8], size: [0.5 * S, 0.8 * S], grow: 1.3, color: '#6fae3a', color2: c.dark, alpha: 0.85 }); k.emit({ ...wave, sprite: SPR.splat, n: n * 0.55, up: [1.5, 3.5], gravity: 11, life: [0.45, 0.7], size: [0.2, 0.45], color: c.main, color2: c.dark, hdr: 1.2 }); k.emit({ sprite: SPR.bubble, n: n * 0.4, ...inner, y: 0.3, up: [0.8, 2], delay: [0, 0.3], life: [0.35, 0.7], size: [0.16, 0.36], color: c.main, hdr: 1.3 }); break;
    case 'spirit': k.emit({ ...wave, sprite: SPR.flame, n: n * 0.6, up: [0.4, 1.4], life: [L, L * 1.4], size: [0.4 * S, 0.75 * S], grow: 0.5, color: c.main, color2: c.dark, hdr: 1.5, add: 0.15 }); motes(k, inner.x, inner.z, inner.r * 1.2, n * 0.4, c.main); break;
  }
}

/** Kreisförmige Entladung bis Radius r: ein dünner Doppelring, Materie, Spur. p steigert Menge und Licht. Fällt in Ketten auf reine Materie zurück. */
export function nova(st: Stage, el: Element, x: number, z: number, r: number, p = 1, noMark = false) {
  const k = st.k, c = ELEM[el], full = st.room(x, z, 0.35), n = Math.min(40, (9 + r * 4) * p) * (full ? 1 : 0.35);
  matter(k, el, x, z, r, n); st.light(x, 1.4, z, c.main, 18 * p, r * 1.5 + 4, 0.3); if (!full) return;
  k.decal({ sprite: SPR.ring, x, z, r: r * 1.03, color: c.main, life: Math.min(0.55, 0.38 + r * 0.02), hdr: 1.6, from: 0.2 }); if (!noMark) mark(k, el, x, z, Math.min(3, r * 0.62), 1.3 + Math.min(0.8, r * 0.1));
  k.emit({ sprite: SPR.star, n: 1, x, y: 0.7, z, life: 0.15, size: Math.min(2, 0.9 + r * 0.22), grow: 0.6, color: c.core, hdr: 1.8 });
}
/** Kegel nach vorn: Schallfächer am Boden und Materie im Öffnungswinkel, nie ein Kreis um den Angreifer */
export function fan(st: Stage, el: Element, x: number, z: number, dir: number, r: number, arc: number, p = 1, color: string = ELEM[el].main) {
  const k = st.k; k.decal({ sprite: SPR.fan, x, z, r, rot: -dir, form: Math.min(3.1, arc / 2), color, life: 0.46, hdr: 1.6, from: 1 });
  matter(k, el, x, z, r, Math.min(34, (7 + r * arc * 1.5) * p), { dir, spread: arc * 0.46 }); st.light(x + Math.sin(dir) * r * 0.5, 1.2, z + Math.cos(dir) * r * 0.5, color, 14 * p, r + 3, 0.28);
}
/** Bahn nach vorn: der Boden reißt der Länge nach auf, Brocken und Staub springen im Lauf der Front */
export function fissure(st: Stage, el: Element, x: number, z: number, dir: number, len: number, w: number, heavy = true) {
  const k = st.k, c = ELEM[el], sx = Math.sin(dir), sz = Math.cos(dir), phys = el === 'physical', n = Math.max(3, Math.round(len / 1.1));
  k.decal({ sprite: SPR.fissure, x: x + (sx * len) / 2, z: z + (sz * len) / 2, r: len / 2, rot: -dir, form: w / len, color: phys ? '#ffb04a' : c.main, life: 1.7, hdr: phys ? 1.3 : 1.7, from: 1 });
  for (let i = 0; i < n; i++) st.later(0.02 + i * 0.016, () => { const t = ((i + 0.6) / n) * len, s = i % 2 ? 1 : -1, px = x + sx * t + sz * s * w * 0.22, pz = z + sz * t - sx * s * w * 0.22; k.emit({ sprite: SPR.shard, n: 4, x: px, y: 0.15, z: pz, r: w * 0.25, dir: dir + s * 1.1, spread: 0.7, speed: [0.8, 2.6], up: [2.5, 5.5], gravity: 15, life: [0.5, 0.85], size: [0.2, 0.5], color: TINT.stone, color2: TINT.dustLo, spin: 6 }); k.emit({ sprite: SPR.smoke, n: 2, x: px, y: 0.25, z: pz, r: w * 0.3, dir: dir + s * 1.4, spread: 0.6, speed: [0.8, 2], up: [0.3, 0.9], drag: 4, life: [0.35, 0.6], size: [0.45, 0.85], grow: 1.6, color: TINT.dust, color2: TINT.dustLo, spin: 0.8, alpha: 0.8 }); if (!phys && i % 2) matter(k, el, px, pz, w * 0.6, 5); });
  st.light(x + sx * len * 0.5, 1, z + sz * len * 0.5, phys ? '#ffc070' : c.main, phys ? 8 : 16, len * 0.6 + 3, 0.3); if (heavy) k.ctx.shake(x + sx * len * 0.5, z + sz * len * 0.5, 0.3);
}
/** Eiszacken schießen aufrecht aus dem Boden */
export function spikes(k: FxKit, x: number, z: number, r: number, n: number, S = 1, delay = 0) { k.emit({ sprite: SPR.shard, n, x, y: 0.25, z, r, delay, up: [0.3, 0.9], drag: 6, life: [0.45, 0.8], size: [0.5 * S, 1.05 * S], stretch: 0, spin: 0, color: '#a8e0ff', color2: ELEM.ice.dark, hdr: 1.4 }); }
export function embers(k: FxKit, x: number, z: number, r: number, n: number, color = '#ffb040') { k.emit({ sprite: SPR.streak, n, x, y: 0.4, z, r: r * 0.7, speed: [0.3, 1.6], up: [1.6, 4.2], drag: 1.4, life: [0.5, 1.1], size: [0.12, 0.26], stretch: 1.2, color, color2: ELEM.fire.main, hdr: 2.6 }); }
/** aufsteigende Lichtfunken */
export function motes(k: FxKit, x: number, z: number, r: number, n: number, color: string, y = 0.3) { k.emit({ sprite: SPR.glow, n, x, y, z, r, up: [0.9, 2.4], drag: 0.8, life: [0.6, 1.15], delay: [0, 0.25], size: [0.13, 0.3], grow: 0.3, color, hdr: 2.3 }); }
/** Kraft sammelt sich an einem Punkt */
export function gather(k: FxKit, el: Element, x: number, y: number, z: number, r: number, dur: number, n: number) {
  const c = ELEM[el], v = -r / dur; k.emit({ sprite: el === 'shadow' ? SPR.ash : SPR.streak, n, x, y, z, r, rim: true, speed: [v * 0.95, v * 0.7], up: 0, delay: [0, dur * 0.35], life: dur * 0.75, size: el === 'shadow' ? [0.35, 0.6] : [0.2, 0.4], grow: 0.4, stretch: 1.2, color: el === 'shadow' ? '#3a1466' : c.main, color2: c.core, hdr: el === 'shadow' ? 1 : 2.2 });
  k.emit({ sprite: SPR.glow, n: 1, x, y, z, life: dur, size: 0.24 + r * 0.16, grow: 2, color: c.main, hdr: 2.2 });
}
/** Schutzhülle: kurz aufleuchtende Blase und ein dünner Ring am Boden */
export function ward(k: FxKit, x: number, z: number, h: number, r: number, color: string, big = 1) {
  k.emit({ sprite: SPR.bubble, n: 1, x, y: h * 0.55, z, life: 0.3, size: Math.max(h * 1.1, r * 1.7) * big, grow: 1.1, color, hdr: 1.4, alpha: 0.7, add: 0.4, keep: true }); k.decal({ sprite: SPR.ring, x, z, r: r * 1.05, color, life: 0.4, hdr: 1.5, from: 0.7 });
}
