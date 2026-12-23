import type { Element } from '../../../contracts/ids';
import { ELEM, MATTER, TINT } from '../palette';
import { SPR, type FxKit } from '../types';
import { onScreen, reach, rnd, TAU, type Stage } from './util';

/** Staubballen am Boden, vom Zentrum weg */
export function dust(k: FxKit, x: number, z: number, r: number, n: number, size: number, color: string = TINT.dust, dir?: number, spread?: number) {
  k.emit({ sprite: SPR.smoke, n, x, y: size * 0.35, z, r, rim: true, dir, spread, speed: [r * 0.8 + 0.8, r * 1.4 + 1.6], up: [0.2, 0.7], drag: 4.5, life: [0.35, 0.65], size: [size * 0.55, size * 1.3], grow: 1.7, color, color2: TINT.dustLo, spin: 0.8, alpha: 0.85 });
}
/** Steinbrocken im Bogen: kleine Körper mit Kontur, prallen auf und bleiben kurz liegen */
export function chips(k: FxKit, x: number, z: number, r: number, n: number, up = 5, color: string = MATTER.physical.color, lo: string = MATTER.physical.lo) { k.debris({ shape: 'rock', n, x, y: 0.15, z, r: r * 0.5, speed: [r * 0.6 + 0.6, r * 1.3 + 1.4], up: [up * 0.6, up], life: [0.75, 1.15], size: [0.06, 0.16], color, lo }); }
/** Brocken des Elements fliegen: rundum oder als Fächer in Richtung dir */
export function scatter(k: FxKit, el: Element, x: number, y: number, z: number, n: number, speed: number, up: number, size: number, dir?: number, spread?: number, life = 0.8) {
  const m = MATTER[el], long = m.fly === 'splinter' ? 1.9 : m.fly === 'drop' ? 1.2 : 1; k.debris({ shape: m.fly, n, x, y, z, r: 0.15, dir, spread, speed: [speed * 0.45, speed], up: [up * 0.35, up], gravity: el === 'shadow' || el === 'spirit' ? 7 : 14, life: [life * 0.7, life * 1.15], size: [size * 0.5 * long, size * long], color: m.color, lo: m.lo, hdr: m.hdr });
}
/** Der Stoff des Elements stößt aus dem Boden: Platten kippen hoch, Kristalle, Zacken, Dornen, Krallen stehen und sinken wieder ein */
export function erupt(k: FxKit, el: Element, x: number, z: number, r: number, n: number, size: number, o: { rim?: boolean; even?: boolean; life?: number; delay?: number; lean?: number; travel?: number } = {}) {
  const m = MATTER[el], slab = m.grow === 'slab', life = o.life ?? 0.9; k.rise({ shape: m.grow, n, x, z, r, rim: o.rim, even: o.even, lean: slab ? [0.45, 0.95] : [(o.lean ?? 0.3) * 0.5, (o.lean ?? 0.3) * 1.3], time: slab ? 0.11 : 0.08, travel: o.travel ?? 0.025, delay: o.delay ?? 0, life: [life * 0.8, life * 1.2], size: slab ? [size * 0.38, size * 0.62] : [size * 0.6, size * 1.15], width: m.grow === 'crystal' ? 0.2 : m.grow === 'claw' ? 0.1 : 0.17, color: m.color, lo: m.lo, hdr: m.hdr });
}

/** Zeichen des Treffers: Hieb und Krallen in Schlagrichtung, Wucht als gezackter Stern, Funke für Geschosse, ohne = zeichnet der Aufrufer */
export type Blow = 'hew' | 'claw' | 'crash' | 'spark' | 'none';
/** Treffer je Element: gezeichnetes Zeichen, Splitterfächer in Schlagrichtung, Stoff. p: 0.6 klein · 1 normal · 1.6 schwer · 2.1 kritisch */
export function strike(st: Stage, el: Element, x: number, y: number, z: number, dir: number, p: number, tint?: string, blow: Blow = p >= 1.2 ? 'crash' : 'spark') {
  const k = st.k, c = ELEM[el], S = Math.sqrt(p);
  const star = (size: number, color: string, hdr = 2) => {
    if (blow === 'none') return; if (blow === 'spark') { k.emit({ sprite: SPR.star, n: 1, x, y, z, life: 0.1 + 0.02 * S, size: size * Math.min(1.35, S), grow: 0.55, color, hdr, add: 0.15 }); return; }
    const main = tint ?? (el === 'physical' ? '#ffc96a' : c.main), crash = blow === 'crash'; // Kern hell, Rand Elementfarbe, Kontur Tusche; steht drei bis vier Bilder und zerfällt dann in Striche
    k.emit({ sprite: SPR[blow], n: 1, x, y, z, life: crash ? 0.2 : 0.22, size: (crash ? 1.15 : 1.3) * Math.min(1.4, S), grow: crash ? 1.3 : 1.12, rot: crash ? rnd(0, TAU) : onScreen(dir) + rnd(-0.55, 0.55), dir, speed: crash ? 0 : 1.6, drag: 9, color: main, color2: c.dark, hdr: 1.5, keep: true });
  };
  const rays = (n: number, color: string, speed = 9, size = 0.42) => k.emit({ sprite: SPR.streak, n: n * S, x, y, z, dir, spread: 0.62, speed: [speed * 0.5 * S, speed * 1.1 * S], up: [-0.4, 3], gravity: 8, drag: 3.4, life: [0.14, 0.3], size: [size * 0.6, size], stretch: 1.1, color, color2: c.dark, hdr: 2, add: 0.2 });
  const bits = (n: number, size: number, speed = 5) => scatter(k, el, x, y, z, n * S, speed * S, 3.6, size * S, dir, 0.6, 0.6);
  switch (el) {
    case 'physical': star(0.85, tint ?? '#fff8ea'); rays(6, tint ?? c.main, 11); k.debris({ shape: 'splinter', n: 3 * S, x, y, z, dir, spread: 0.6, speed: [3 * S, 7 * S], up: [0.6, 3.4], life: [0.45, 0.7], size: [0.09, 0.2 * S], color: '#e4dcd0', lo: '#5a4a48' }); break;
    case 'fire':
      star(0.8, c.core); k.emit({ sprite: SPR.flame, n: 4 * S, x, y: y - 0.2, z, r: 0.25 * S, dir, spread: 0.7, speed: [0.8, 3.2], up: [0.8, 2.4], drag: 3, life: [0.26, 0.48], size: [0.45 * S, 0.9 * S], grow: 0.55, color: c.main, color2: c.dark, hdr: 1.8, add: 0.1 });
      rays(5, '#ffb040', 8, 0.28); bits(2, 0.12); k.emit({ sprite: SPR.smoke, n: 1 * p, x, y: y + 0.4, z, r: 0.25, up: [0.8, 1.3], life: [0.6, 0.9], delay: 0.12, size: 0.6, grow: 1.5, color: TINT.smoke, color2: TINT.smokeLo, alpha: 0.75 });
      k.emit({ sprite: SPR.glow, n: 3 * S, x, y, z, r: 0.35, up: [0.3, 1.1], speed: [0.1, 0.7], drag: 1.5, delay: 0.06, life: [0.7, 1.1], size: [0.07, 0.13], grow: 0.5, color: '#ffb040', color2: '#c0301a', hdr: 1.7 }); break; // Glut hängt nach
    case 'ice': star(0.9, c.core); bits(6, 0.17, 5.5); rays(4, c.main, 8, 0.3); break;
    case 'lightning':
      star(1, c.core, 2.6); for (let i = 0, n = Math.round(1 + S * 1.5); i < n; i++) { const a = dir + rnd(-1.2, 1.2), l = rnd(0.7, 1.5) * S; k.beam(x, y, z, x + Math.sin(a) * l, Math.max(0.1, y + rnd(-0.8, 0.7) * S), z + Math.cos(a) * l, c.main, 0.075 * S, rnd(0.12, 0.24), 0.5); }
      rays(4, c.main, 12, 0.3); bits(3, 0.12, 7); break;
    case 'shadow':
      k.emit({ sprite: SPR.splat, n: 1, x, y, z, life: 0.2, size: 1 * S, grow: 1.35, color: c.dark, color2: TINT.ink }); star(0.75, c.main); bits(5, 0.17, 6);
      k.emit({ sprite: SPR.ash, n: 3 * S, x, y, z, r: 0.2, dir, spread: 0.9, speed: [1.5, 5 * S], up: [0.2, 2.2], drag: 3.5, life: [0.4, 0.8], size: [0.4, 0.8 * S], stretch: 0.4, color: '#2a0d4c', color2: TINT.ink }); rays(4, c.main, 8, 0.3);
      k.emit({ sprite: SPR.ash, n: 2 * S, x, y, z, r: 0.35, up: [-0.5, 0.2], speed: [0.1, 0.6], drag: 2, life: [0.8, 1.15], size: [0.3, 0.55], grow: 1.3, color: '#3a1466', color2: TINT.ink, alpha: 0.8 }); break; // Tuschefetzen sinken
    case 'arcane':
      star(0.85, c.core); if (blow === 'spark' || blow === 'none') k.emit({ sprite: SPR.rune, n: 1, x, y, z, life: 0.26, size: 0.9 * S, grow: 1.3, spin: 2, color: c.main, hdr: 1.8 }); bits(5, 0.14, 5.5);
      k.emit({ sprite: SPR.glow, n: 4 * S, x, y, z, dir, spread: 1, speed: [2, 5 * S], up: [-1, 2.4], drag: 4, life: [0.4, 0.8], size: [0.12, 0.24], grow: 0.3, color: c.main, hdr: 2 });
      k.emit({ sprite: SPR.shard, n: 3 * S, x, y, z, r: 0.3, dir, spread: 1.4, speed: [1.5, 3.5], up: [0.2, 1.8], drag: 6, life: [0.75, 1.1], size: [0.12, 0.24], color: c.main, color2: c.dark, hdr: 1.4, spin: 3 }); break; // Bruchstücke schweben aus
    case 'poison':
      k.emit({ sprite: SPR.splat, n: 1, x, y, z, life: 0.24, size: 1.05 * S, grow: 1.25, color: c.main, color2: c.dark, hdr: 1.1 }); bits(6, 0.17, 5);
      k.emit({ sprite: SPR.bubble, n: 4 * S, x, y, z, r: 0.25, dir, spread: 1.2, speed: [0.6, 2.4], up: [0.6, 2], drag: 2.4, life: [0.4, 0.8], size: [0.14, 0.34], color: c.main, hdr: 1.2 }); break;
    case 'spirit':
      star(0.85, c.core); k.emit({ sprite: SPR.flame, n: 5 * S, x, y, z, r: 0.25, dir, spread: 1, speed: [0.5, 3], up: [0.8, 2.6], drag: 2.5, life: [0.4, 0.75], size: [0.3, 0.6], grow: 0.4, color: c.main, color2: c.dark, hdr: 1.6, add: 0.2 }); bits(3, 0.13, 5); break;
  }
}

/**
 * Schwerer Einschlag in den Boden: ein Bild greller Strahlenstern, dann Schollen, Brocken im Bogen, niedrige Staubwand, der Boden bleibt gebrochen und dunkel.
 * Je Element ein anderer Stoff: Stein kippt, Eis und Kristall wachsen, Feuer leckt auf, Schatten sticht, Gift spritzt.
 */
export function impactHeavy(st: Stage, el: Element, x: number, z: number, r: number, p = 1, o: { quiet?: boolean; dir?: number } = {}) {
  const k = st.k, c = ELEM[el], S = Math.min(1.7, 0.6 + r * 0.22), earth = el === 'physical', full = st.room(x, z, 0.12); st.light(x, 1, z, earth ? '#ffd9a0' : c.main, (earth ? 12 : 24) * p, r + 5, 0.24);
  if (full) k.decal({ sprite: SPR.impact, x, z, r: r * 0.92, color: earth ? '#fff2dc' : c.core, life: 0.15, hdr: 1.5, from: 0.55 });
  if (el === 'poison' || el === 'spirit') k.decal({ sprite: SPR.splat, x, z, r: r * 0.95, color: el === 'poison' ? c.dark : TINT.ink, life: 1.8, alpha: 0.7, from: 0.4 }); else { k.decal({ sprite: SPR.splat, x, z, r: r * 1.02, color: TINT.ink, life: 2, alpha: earth ? 0.32 : 0.5, from: 0.6 }); k.decal({ sprite: SPR.cracks, x, z, r: r * 0.95, color: earth ? '#ffcf94' : c.main, life: 1.9 + r * 0.12, hdr: earth ? 1.1 : 1.6, from: 1 }); }
  erupt(k, el, x, z, r * 0.62, Math.min(11, 4 + r * 1.7) * p, 0.75 * S, { rim: true, life: 0.95 }); if (!earth && r > 1.6) erupt(k, el, x, z, r * 0.25, 3, 1.15 * S, { life: 0.85 });
  k.debris({ shape: earth || el === 'fire' ? 'slab' : MATTER[el].fly, n: Math.min(9, 3 + r * 1.6) * p, x, y: 0.2, z, r: r * 0.35, rim: true, dir: o.dir, spread: 1.4, speed: [r * 0.5 + 0.6, r * 1.1 + 1.6], up: [4.5, 6.5 + r * 0.6], gravity: 17, life: [0.95, 1.35], size: [0.13 * S, 0.27 * S], color: MATTER[el].color, lo: MATTER[el].lo, hdr: MATTER[el].hdr }); chips(k, x, z, r * 0.7, (4 + r * 2) * p, 5.5 + r * 0.4, earth || el === 'fire' ? MATTER[el].color : '#9a93a0', MATTER[earth || el === 'fire' ? el : 'physical'].lo);
  // Staubwand: niedrig, läuft bis zum Rand und bleibt
  const v = reach(r * 0.72, 0.9, 3.6); k.emit({ sprite: SPR.smoke, n: 9 + r * 4, x, y: 0.28, z, r: r * 0.3, rim: true, speed: [v * 0.7, v * 1.08], up: [0.15, 0.7], drag: 3.6, delay: [0.02, 0.06], life: [0.7, 1.1], size: [0.45 * S, 0.8 * S], grow: 1.7, color: el === 'fire' ? '#6a5c5c' : el === 'shadow' ? '#2a0f48' : el === 'ice' ? '#d2e6f0' : TINT.dust, color2: el === 'shadow' ? TINT.ink : el === 'fire' ? TINT.smokeLo : el === 'ice' ? '#7fa8c8' : TINT.dustLo, spin: 0.7, alpha: 0.88 });
  if (el === 'fire') { k.emit({ sprite: SPR.flame, n: 7 + r * 3, x, y: 0.5, z, r: r * 0.55, speed: [0.6, 2.2], up: [1.8, 4], drag: 2, life: [0.35, 0.65], size: [0.7 * S, 1.25 * S], grow: 0.5, color: c.main, color2: c.dark, hdr: 1.6 }); embers(k, x, z, r * 0.8, 8 + r * 3); }
  else if (el === 'lightning') for (let i = 0; i < 4; i++) { const a = rnd(0, TAU), l = r * rnd(0.6, 1); k.beam(x, 0.5, z, x + Math.sin(a) * l, 0.1, z + Math.cos(a) * l, c.main, 0.1, rnd(0.16, 0.3), 0.7); }
  else if (el === 'arcane' || el === 'spirit') motes(k, x, z, r * 0.7, 6 + r * 2, c.main);
  if (!o.quiet) { k.ctx.shake(x, z, 0.28 * p + r * 0.05); if (r > 3) k.ctx.shock(x, z, 0.35); }
}

/** Bodenspur eines Elements: Bruch, Brandfleck, Reif, Lache; bleibt als Tusche stehen */
export function mark(k: FxKit, el: Element, x: number, z: number, r: number, life = 2.2) {
  const c = ELEM[el], cracks = (color: string, s: number, t: number, hdr: number) => k.decal({ sprite: SPR.cracks, x, z, r: r * s, color, life: t, hdr, from: 1, alpha: 0.9 });
  if (el === 'physical') cracks('#ffcf94', 1, life * 0.8, 1.1);
  else if (el === 'fire') { k.decal({ sprite: SPR.splat, x, z, r: r * 1.05, color: TINT.ink, life: life * 1.2, alpha: 0.7, from: 0.5 }); cracks(c.main, 0.7, life, 1.2); }
  else if (el === 'ice') { k.decal({ sprite: SPR.impact, x, z, r, color: '#cfeeff', life: life * 0.8, alpha: 0.55, from: 0.5 }); cracks(c.main, 0.6, life, 1.4); }
  else if (el === 'lightning') { k.decal({ sprite: SPR.splat, x, z, r: r * 0.55, color: TINT.ink, life: life * 1.2, alpha: 0.7 }); cracks(c.main, 0.8, life * 0.7, 1.8); }
  else if (el === 'arcane') cracks(c.main, 0.75, life * 0.7, 1.4);
  else k.decal({ sprite: SPR.splat, x, z, r, color: el === 'spirit' ? '#0c3a3a' : c.dark, life, alpha: 0.7, from: 0.5 });
}

/** Materie einer Entladung bis Radius r: rundum oder mit dir/spread als Kegel nach vorn. Startet mit Abstand zur Mitte, damit der Wirkende sichtbar bleibt. */
export function matter(k: FxKit, el: Element, x: number, z: number, r: number, n: number, o: { dir?: number; spread?: number } = {}) {
  const c = ELEM[el], L = Math.min(0.55, 0.32 + r * 0.026), r0 = o.dir === undefined ? r * 0.22 : 0.3, v = reach(r * 0.95 - r0, L, 3), S = Math.min(1.45, 0.55 + r * 0.13), wave = { x, y: 0.35, z, r: r0, rim: true, speed: [v * 0.82, v * 1.05] as [number, number], drag: 3, ...o };
  // im Kegel fliegen Dinge auch aus der Mitte des Fächers auf, nicht nur an der Front
  const inner = o.dir === undefined ? { x, z, r: r * 0.6 } : { x: x + Math.sin(o.dir) * r * 0.55, z: z + Math.cos(o.dir) * r * 0.55, r: r * 0.35 };
  switch (el) {
    case 'physical': dust(k, x, z, r * 0.5, n * 0.4, 0.5 * S + 0.2, TINT.dust, o.dir, o.spread); k.debris({ shape: 'rock', n: n * 0.4, x, y: 0.15, z, r: r0, rim: true, ...o, up: [2.5, 4.5 + r * 0.4], speed: [r * 0.5, r * 1.1], life: [0.7, 1.1], size: [0.07, 0.17], color: MATTER.physical.color, lo: MATTER.physical.lo }); k.emit({ ...wave, sprite: SPR.streak, n: n * 0.4, up: [0.3, 1.2], life: [L * 0.6, L], size: [0.35, 0.65], stretch: 1, color: c.main, color2: c.dark, hdr: 1.6 }); break;
    case 'fire': k.emit({ ...wave, sprite: SPR.flame, n: n * 0.75, y: 0.45, up: [0.3, 1.1], life: [L * 0.8, L * 1.2], size: [0.6 * S, 1.05 * S], grow: 0.7, color: c.main, color2: c.dark, hdr: 1.25 }); k.emit({ sprite: SPR.flame, n: n * 0.2, ...inner, y: 0.6, up: [1, 2.4], life: [0.3, 0.5], size: [0.7 * S, 1.2 * S], grow: 0.6, color: '#ff8a1e', color2: c.dark, hdr: 1.25 }); embers(k, inner.x, inner.z, inner.r * 1.4, n * 0.5); k.emit({ sprite: SPR.smoke, n: n * 0.12, ...inner, y: 0.9, up: [0.9, 1.6], delay: [0.15, 0.3], life: [0.5, 0.8], size: [0.6 * S, 0.9 * S], grow: 1.4, color: TINT.smoke, color2: TINT.smokeLo, alpha: 0.65 }); break;
    case 'ice': k.debris({ shape: 'crystal', n: n * 0.35, x, y: 0.4, z, r: r0, rim: true, ...o, speed: [r * 0.7, r * 1.5], up: [1.6, 4], life: [0.6, 1], size: [0.08, 0.2 * S], color: MATTER.ice.color, lo: MATTER.ice.lo }); spikes(k, inner.x, inner.z, inner.r * 1.3, n * 0.34, S, 0.05); k.emit({ ...wave, sprite: SPR.smoke, n: n * 0.18, up: 0.2, life: [L, L * 1.3], size: [0.45 * S, 0.7 * S], color: '#cfe8f4', color2: '#7fa8c8', alpha: 0.7 }); break;
    case 'lightning': { const m = Math.min(7, 3 + Math.round(r * 0.8)); for (let i = 0; i < m; i++) { const a = o.dir === undefined ? (i / m) * TAU + rnd(-0.3, 0.3) : o.dir + rnd(-1, 1) * (o.spread ?? 0), l = r * rnd(0.65, 1); k.beam(x + Math.sin(a) * r0, 0.7, z + Math.cos(a) * r0, x + Math.sin(a) * l, rnd(0.1, 0.5), z + Math.cos(a) * l, c.main, 0.1, rnd(0.16, 0.3), 0.7); } k.emit({ ...wave, sprite: SPR.streak, n: n * 0.6, up: [0.5, 2.5], life: [L * 0.6, L], size: [0.25, 0.5], stretch: 1.2, color: c.main, hdr: 2 }); break; }
    case 'shadow': k.emit({ ...wave, sprite: SPR.smoke, n: n * 0.35, y: 0.4, up: [0.1, 0.6], life: [L, L * 1.4], size: [0.5 * S, 0.85 * S], grow: 1.2, color: '#2a0f48', color2: TINT.ink, alpha: 0.85 }); k.emit({ ...wave, sprite: SPR.ash, n: n * 0.5, up: [0.4, 2], life: [L, L * 1.6], size: [0.5, 1 * S], stretch: 0.6, color: c.dark, color2: TINT.ink }); k.debris({ shape: 'splinter', n: n * 0.35, x, y: 0.5, z, r: r0, rim: true, ...o, speed: [r * 0.8, r * 1.7], up: [1, 3.4], gravity: 8, life: [0.5, 0.85], size: [0.14, 0.32 * S], color: MATTER.shadow.color, lo: MATTER.shadow.lo }); k.emit({ ...wave, sprite: SPR.streak, n: n * 0.5, up: [0.2, 1.4], life: [L * 0.7, L * 1.1], size: [0.35, 0.7], stretch: 1, color: c.main, hdr: 2 }); break;
    case 'arcane': k.debris({ shape: 'crystal', n: n * 0.4, x, y: 0.5, z, r: r0, rim: true, ...o, speed: [r * 0.7, r * 1.6], up: [1, 3.4], gravity: 9, life: [0.55, 0.95], size: [0.08, 0.19 * S], color: MATTER.arcane.color, lo: MATTER.arcane.lo, hdr: 1.15 }); k.emit({ ...wave, sprite: SPR.glow, n: n * 0.3, up: [0.2, 1.6], life: [L, L * 1.8], size: [0.18, 0.34 * S], grow: 0.4, color: c.main, hdr: 1.8 }); k.emit({ ...wave, sprite: SPR.streak, n: n * 0.5, up: [0, 0.8], life: [L * 0.7, L], size: [0.4, 0.8], stretch: 1.1, color: c.main, color2: c.dark, hdr: 1.7 }); k.emit({ ...wave, sprite: SPR.rune, n: Math.min(6, n * 0.14), y: 0.8, up: [0.2, 0.8], life: [L, L * 1.4], size: [0.4, 0.6], spin: 2, color: c.main, hdr: 1.6 }); break;
    case 'poison': k.emit({ ...wave, sprite: SPR.smoke, n: n * 0.35, up: [0.1, 0.5], life: [L * 1.1, L * 1.8], size: [0.5 * S, 0.8 * S], grow: 1.3, color: '#6fae3a', color2: c.dark, alpha: 0.85 }); k.debris({ shape: 'drop', n: n * 0.5, x, y: 0.4, z, r: r0, rim: true, ...o, speed: [r * 0.6, r * 1.4], up: [2, 4.6], life: [0.5, 0.85], size: [0.13, 0.27], color: MATTER.poison.color, lo: MATTER.poison.lo }); k.emit({ sprite: SPR.bubble, n: n * 0.4, ...inner, y: 0.3, up: [0.8, 2], delay: [0, 0.3], life: [0.35, 0.7], size: [0.16, 0.36], color: c.main, hdr: 1.3 }); break;
    case 'spirit': k.emit({ ...wave, sprite: SPR.flame, n: n * 0.6, up: [0.4, 1.4], life: [L, L * 1.4], size: [0.4 * S, 0.75 * S], grow: 0.5, color: c.main, color2: c.dark, hdr: 1.5, add: 0.15 }); motes(k, inner.x, inner.z, inner.r * 1.2, n * 0.4, c.main); break;
  }
}

/** Kreisförmige Entladung bis Radius r: ein dünner Doppelring, Materie, Spur. p steigert Menge und Licht. Fällt in Ketten auf reine Materie zurück. */
export function nova(st: Stage, el: Element, x: number, z: number, r: number, p = 1, noMark = false) {
  const k = st.k, c = ELEM[el], full = st.room(x, z, 0.35), n = Math.min(40, (9 + r * 4) * p) * (full ? 1 : 0.35);
  matter(k, el, x, z, r, n); st.light(x, 1.4, z, c.main, 18 * p, r * 1.5 + 4, 0.3); if (!full) return;
  k.decal({ sprite: SPR.ring, x, z, r: r * 1.03, color: c.main, life: Math.min(0.55, 0.38 + r * 0.02), hdr: 1.6, from: 0.2 }); if (!noMark) mark(k, el, x, z, Math.min(3, r * 0.62), 1.3 + Math.min(0.8, r * 0.1));
  k.decal({ sprite: SPR.impact, x, z, r: Math.min(2.4, r * 0.6), color: c.core, life: 0.14, hdr: 1.6, from: 0.5 });
}
/** Kegel nach vorn: Schallfächer am Boden und Materie im Öffnungswinkel, nie ein Kreis um den Angreifer */
export function fan(st: Stage, el: Element, x: number, z: number, dir: number, r: number, arc: number, p = 1, color: string = ELEM[el].main) {
  const k = st.k; k.decal({ sprite: SPR.fan, x, z, r, rot: -dir, form: Math.min(3.1, arc / 2), color, life: 0.46, hdr: 1.6, from: 1 });
  matter(k, el, x, z, r, Math.min(34, (7 + r * arc * 1.5) * p), { dir, spread: arc * 0.46 }); st.light(x + Math.sin(dir) * r * 0.5, 1.2, z + Math.cos(dir) * r * 0.5, color, 14 * p, r + 3, 0.28);
}
/** Bahn nach vorn: der Boden klafft auf, im Lauf der Front kippen Schollen hoch (oder wachsen Zacken des Elements), Brocken springen zur Seite */
export function fissure(st: Stage, el: Element, x: number, z: number, dir: number, len: number, w: number, heavy = true) {
  const k = st.k, c = ELEM[el], m = MATTER[el], sx = Math.sin(dir), sz = Math.cos(dir), phys = el === 'physical', slab = m.grow === 'slab', n = Math.max(3, Math.min(9, Math.round(len / 0.95))), W = Math.min(1.5, 0.7 + w * 0.22);
  k.decal({ sprite: SPR.fissure, x: x + (sx * len) / 2, z: z + (sz * len) / 2, r: len / 2, rot: -dir, form: w / len, color: phys ? '#ffcf94' : c.main, life: 2, hdr: phys ? 1 : 1.5, from: 1 });
  for (let i = 0; i < n; i++) { const t = ((i + 0.55) / n) * len, s = i % 2 ? 1 : -1, q = w * (0.26 + 0.12 * Math.random()), px = x + sx * t + sz * s * q, pz = z + sz * t - sx * s * q, side = dir + s * 1.45, d = 0.01 + i * 0.016;
    k.rise({ shape: m.grow, n: 1, x: px, z: pz, dir: side, lean: slab ? [0.6, 1.05] : [0.15, 0.5], delay: d, time: 0.1, life: [0.85, 1.25], size: slab ? [0.32 * W, 0.52 * W] : [0.7 * W, 1.2 * W], width: 0.19, color: m.color, lo: m.lo, hdr: m.hdr });
    st.later(d, () => { k.debris({ shape: phys || el === 'fire' ? 'rock' : m.fly, n: 2, x: px, y: 0.2, z: pz, r: 0.15, dir: side, spread: 0.7, speed: [0.8, 3], up: [3, 6], life: [0.8, 1.15], size: [0.08, 0.2], color: m.color, lo: m.lo, hdr: m.hdr }); k.emit({ sprite: SPR.smoke, n: 2, x: px, y: 0.25, z: pz, r: w * 0.3, dir: side, spread: 0.6, speed: [0.8, 2.2], up: [0.3, 0.9], drag: 3.6, life: [0.55, 0.9], size: [0.45, 0.8], grow: 1.6, color: el === 'shadow' ? '#2a0f48' : TINT.dust, color2: el === 'shadow' ? TINT.ink : TINT.dustLo, spin: 0.8, alpha: 0.85 }); if (!phys && !slab && i % 2) matter(k, el, px, pz, w * 0.5, 4); if (el === 'fire') k.emit({ sprite: SPR.flame, n: 2, x: px, y: 0.45, z: pz, r: 0.2, up: [1.4, 3], life: [0.35, 0.6], size: [0.7, 1.15], grow: 0.5, color: c.main, color2: c.dark, hdr: 1.6 }); }); }
  st.light(x + sx * len * 0.5, 1, z + sz * len * 0.5, phys ? '#ffd9a0' : c.main, phys ? 8 : 16, len * 0.6 + 3, 0.25); if (heavy) k.ctx.shake(x + sx * len * 0.5, z + sz * len * 0.5, 0.35);
}
/** Eiszacken schießen aufrecht aus dem Boden */
export function spikes(k: FxKit, x: number, z: number, r: number, n: number, S = 1, delay = 0) { k.rise({ shape: 'crystal', n, x, z, r, delay, lean: [0.1, 0.45], time: 0.08, life: [0.7, 1.1], size: [0.5 * S, 1.05 * S], width: 0.2, color: MATTER.ice.color, lo: MATTER.ice.lo, hdr: MATTER.ice.hdr }); }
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
  k.emit({ sprite: SPR.bubble, n: 1, x, y: h * 0.55, z, life: 0.18, size: Math.max(h * 1.1, r * 1.7) * big, grow: 1.35, color, hdr: 1.3, alpha: 0.3, add: 0.4, keep: true }); /* zart und kurz: die Blase darf die Gestalt nicht bleichen */ k.decal({ sprite: SPR.ring, x, z, r: r * 1.05, color, life: 0.4, hdr: 1.5, from: 0.7 });
}
