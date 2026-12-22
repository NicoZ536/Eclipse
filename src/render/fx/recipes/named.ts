import type { Element } from '../../../contracts/ids';
import type { SimEvent } from '../../../contracts/sim';
import { ELEM, TINT } from '../palette';
import { SPR, type FxKit } from '../types';
import { ground, sprinkle } from './casts';
import { chips, dust, embers, mark, motes, nova, strike, ward } from './elements';
import { rnd, TAU, tall, type Stage } from './util';

type FxEv = Extract<SimEvent, { type: 'fx' }>;
type Draw = (st: Stage, e: FxEv, c: (typeof ELEM)[Element]) => void;
/** Akteur am Ort des Ereignisses (für die Höhe der Hülle) */
const heightAt = (st: Stage, x: number, z: number) => { const a = st.s?.state.actors.find((b) => Math.abs(b.x - x) < 0.35 && Math.abs(b.z - z) < 0.35); return a ? tall(a) : 1.8; };
const alongX = (e: FxEv, t: number) => e.x + ((e.x2 ?? e.x) - e.x) * t, alongZ = (e: FxEv, t: number) => e.z + ((e.z2 ?? e.z) - e.z) * t;

/** Verschwinden bzw. Auftauchen an einem Punkt: senkrechter Riss, Fetzen, Ring */
export function vanish(k: FxKit, el: Element, x: number, z: number, h: number, out: boolean) {
  const c = ELEM[el], dark = el === 'shadow'; k.pillar(x, z, h * 1.5, 0.55, c.main, 0.4, 2); k.emit({ sprite: SPR.star, n: 1, x, y: h * 0.55, z, life: 0.22, size: 1.9, grow: out ? 0.3 : 1.2, spin: 0, color: c.core, color2: c.main, hdr: 2.6 });
  k.emit({ sprite: dark ? SPR.ash : SPR.streak, n: 14, x, y: h * 0.5, z, r: 0.35, speed: out ? [0.6, 2.4] : [-1.6, -0.4], up: [0.4, 3], drag: 2.5, life: [0.3, 0.6], size: [0.45, 0.95], stretch: 0.5, color: dark ? '#2a0d4c' : c.main, color2: dark ? TINT.ink : c.dark, hdr: dark ? 1 : 2 });
  k.emit({ sprite: SPR.smoke, n: 4, x, y: h * 0.4, z, r: 0.35, speed: [0.4, 1.2], up: [0.3, 0.9], drag: 2, life: [0.35, 0.6], size: [0.6, 0.95], grow: 1.35, color: dark ? '#2a0f48' : TINT.smoke, color2: TINT.ink }); k.decal({ sprite: SPR.ring, x, z, r: 1.4, color: c.main, life: 0.4, hdr: 2 });
}
const blink: Draw = (st, e, c) => {
  const x2 = e.x2 ?? e.x, z2 = e.z2 ?? e.z, h = 1.8, L = Math.hypot(x2 - e.x, z2 - e.z); vanish(st.k, e.element, e.x, e.z, h, true); if (L < 0.3) return;
  st.k.lance(e.x, 1, e.z, Math.atan2(x2 - e.x, z2 - e.z), L, 0.5, c.main, 0.32, 1.9); const n = Math.min(8, Math.ceil(L * 1.2)); for (let i = 0; i < n; i++) sprinkle(st, e.element, alongX(e, i / n), 0.9, alongZ(e, i / n), 0.3, 1); st.later(0.06, () => vanish(st.k, e.element, x2, z2, h, false));
};
/** Strahl zwischen zwei Akteuren mit wandernden Funken; Richtung = Fluss von → nach */
const flow = (color: string, core: string, jag = 0): Draw => (st, e) => {
  const k = st.k, x2 = e.x2 ?? e.x, z2 = e.z2 ?? e.z, L = Math.hypot(x2 - e.x, z2 - e.z), an = Math.atan2(x2 - e.x, z2 - e.z); k.beam(e.x, 1.15, e.z, x2, 1.15, z2, color, 0.15, 0.55, jag); k.beam(e.x, 1.1, e.z, x2, 1.1, z2, core, 0.06, 0.4, jag);
  k.emit({ sprite: SPR.glow, n: 5 + L, x: e.x, y: 1.1, z: e.z, r: 0.2, dir: an, spread: 0.03, speed: L / 0.42, delay: [0, 0.22], life: 0.42, size: [0.16, 0.32], grow: 0.6, color, hdr: 2.2 }); k.emit({ sprite: SPR.ring, n: 1, x: x2, y: 1.1, z: z2, life: 0.35, delay: 0.25, size: 0.7, grow: 2.4, color, hdr: 1.9 });
};
const buff = (color: string, sprite: number = SPR.flame): Draw => (st, e) => {
  const k = st.k, h = heightAt(st, e.x, e.z), r = Math.min(1.4, Math.max(0.6, e.r * 0.8)); k.decal({ sprite: SPR.rune, x: e.x, z: e.z, r: r * 1.35, color, life: 0.9, hdr: 1.6, from: 0.6 }); k.pillar(e.x, e.z, h * 2.4, r * 0.75, color, 0.8, 1.8);
  k.emit({ sprite, n: 9, x: e.x, y: 0.3, z: e.z, r, rim: true, up: [1.6, 3], drag: 1, life: [0.45, 0.8], size: [0.3, 0.6], grow: 0.5, color, hdr: 1.9, spin: sprite === SPR.flame ? undefined : 2 });
};
/** Ruf: Schallringe laufen über den Boden bis zum Wirkradius */
const call = (color: string): Draw => (st, e) => { const k = st.k; for (let i = 0; i < 3; i++) st.later(i * 0.11, () => k.decal({ sprite: SPR.ring, x: e.x, z: e.z, r: e.r * (1 - i * 0.16), color, life: 0.62, hdr: 1.7 })); k.emit({ sprite: SPR.impact, n: 1, x: e.x, y: 1.9, z: e.z, life: 0.3, size: 1.4, grow: 1.8, color, hdr: 1.9 }); dust(k, e.x, e.z, 1, 9, 0.6); };
const explosion: Draw = (st, e, c) => { nova(st, e.element, e.x, e.z, e.r, 1.7); st.k.emit({ sprite: SPR.impact, n: 1, x: e.x, y: 1, z: e.z, life: 0.24, size: e.r * 1.5, grow: 1.5, color: c.main, hdr: 2.6 }); chips(st.k, e.x, e.z, e.r * 0.8, 10, 7, TINT.smoke); dust(st.k, e.x, e.z, e.r * 0.5, 10, 0.95, TINT.smoke); st.k.ctx.shake(e.x, e.z, 0.35); st.k.ctx.shock(e.x, e.z, 0.35); };
const slam: Draw = (st, e) => ground(st, e.x, e.z, e.r, e.element, true, e.r > 3.2);
const summon: Draw = (st, e, c) => { const k = st.k; k.decal({ sprite: SPR.rune, x: e.x, z: e.z, r: e.r, color: c.main, life: 1.3, hdr: 2, from: 0.5 }); k.pillar(e.x, e.z, 3.4, e.r * 0.55, c.main, 0.9, 1.7); sprinkle(st, e.element, e.x, 0.5, e.z, e.r * 0.8, 10); k.decal({ sprite: SPR.ring, x: e.x, z: e.z, r: e.r * 1.15, color: c.main, life: 0.5, hdr: 1.8 }); st.light(e.x, 1, e.z, c.main, 16, 7, 0.6); };
const burst: Draw = (st, e, c) => { nova(st, e.element, e.x, e.z, e.r, 1.3); st.k.pillar(e.x, e.z, 4.5, Math.min(1.6, e.r * 0.4), c.main, 0.55, 2); };
/** Einschlag eines Geschosses; r > 1 heißt Fläche */
const impact = (st: Stage, e: FxEv, look: string) => {
  const k = st.k, d = (e.dir ?? 0) + Math.PI; if (/arrow|thorn|dagger|knife/.test(look)) { k.emit({ sprite: SPR.star, n: 1, x: e.x, y: 1, z: e.z, life: 0.14, size: 0.9, grow: 0.5, color: ELEM[e.element].core, hdr: 2.2 }); k.emit({ sprite: SPR.streak, n: 5, x: e.x, y: 1, z: e.z, dir: d, spread: 0.9, speed: [2, 6], up: [0.5, 2.5], gravity: 9, life: [0.15, 0.3], size: [0.2, 0.36], stretch: 0.8, color: '#e8dcc0', color2: TINT.dustLo, hdr: 1.5 }); if (e.element !== 'physical') sprinkle(st, e.element, e.x, 1, e.z, 0.2, 3); return; }
  if (e.r > 1.1) return e.element === 'physical' ? ground(st, e.x, e.z, e.r, e.element, e.r > 2) : nova(st, e.element, e.x, e.z, e.r, 1.1); strike(st, e.element, e.x, 1, e.z, d, 1.1); st.light(e.x, 1, e.z, ELEM[e.element].main, 10, 6, 0.2);
};

const NAMED: Record<string, Draw> = {
  slam, explosion, blink, shadowstep: blink, companion_step: blink, step: blink, wall_crash(st, e) { ground(st, e.x, e.z, e.r, 'physical', true); chips(st.k, e.x, e.z, 1.2, 12, 6); },
  boulder(st, e) { // Felsbrocken fliegt im Bogen, Splitter ziehen nach
    const k = st.k, T = 0.95, x2 = e.x2 ?? e.x, z2 = e.z2 ?? e.z, L = Math.hypot(x2 - e.x, z2 - e.z), dir = Math.atan2(x2 - e.x, z2 - e.z), g = 14, D = 0.05, v = reachFlat(L, T, D);
    k.emit({ sprite: SPR.shard, n: 6, r: 0.22, x: e.x, y: 2.6, z: e.z, dir, spread: 0, speed: v, up: (g * T) / 2 - 2.3 / T, gravity: g, drag: D, life: T, size: [0.8, 1.25], spin: 3, color: TINT.stone, color2: TINT.stone }); for (let i = 0; i < 6; i++) k.emit({ sprite: SPR.smoke, n: 1, x: alongX(e, i / 6), y: 2.6 + 3 * Math.sin((i / 6) * Math.PI) - i * 0.35, z: alongZ(e, i / 6), delay: (i / 6) * T, life: 0.4, size: 0.55, grow: 1.5, color: TINT.dust, color2: TINT.dustLo, alpha: 0.8 }); st.later(T, () => ground(st, x2, z2, 2.4, 'physical', true)); },
  shield(st, e) { ward(st.k, e.x, e.z, heightAt(st, e.x, e.z), e.r, '#7fb0ff'); motes(st.k, e.x, e.z, e.r, 6, '#a8ccff'); }, protect(st, e) { NAMED.shield!(st, e, ELEM.arcane); }, ward_beam: flow('#7fb0ff', '#e6f0ff'), heal_beam: flow('#58e89a', '#e8fff0'), mend_beam: flow('#7fe06a', '#f0ffe0'), blood_drain: flow('#d02848', '#ffc0c8'), soul_drain: flow('#a24bff', '#e8ccff'), soul_link: flow('#3fe8b4', '#e8fff6'),
  chain: (st, e, c) => { const k = st.k, x2 = e.x2 ?? e.x, z2 = e.z2 ?? e.z, el = e.element === 'physical' ? ELEM.lightning : c; k.beam(e.x, 1.1, e.z, x2, 1.1, z2, el.main, 0.2, 0.34, 0.85); st.later(0.05, () => k.beam(e.x, 1.1, e.z, x2, 1.1, z2, el.core, 0.1, 0.22, 1)); strike(st, e.element === 'physical' ? 'lightning' : e.element, x2, 1.1, z2, Math.atan2(x2 - e.x, z2 - e.z), 1); st.light(x2, 1.4, z2, el.main, 16, 8, 0.25); },
  eclipse_beam(st, e) { // Finsternisstrahl: dunkler Mantel, heller Kern, Risse darunter
    const k = st.k, dir = e.dir ?? 0, L = e.r, sx = Math.sin(dir), sz = Math.cos(dir); k.beam(e.x + sx * 0.6, 1.2, e.z + sz * 0.6, e.x + sx * L, 0.9, e.z + sz * L, TINT.eclipse, 0.55, 0.55, 0.12); k.lance(e.x, 1.1, e.z, dir, L * 1.05, 0.9, '#6a2ad0', 0.45, 1.8); k.beam(e.x + sx, 1.2, e.z + sz, e.x + sx * L, 0.9, e.z + sz * L, '#ffffff', 0.12, 0.3, 0.7); k.emit({ sprite: SPR.impact, n: 1, x: e.x + sx * 0.7, y: 1.2, z: e.z + sz * 0.7, life: 0.4, size: 2.2, grow: 1.3, color: TINT.eclipse, hdr: 2.4 }); k.emit({ sprite: SPR.star, n: 1, x: e.x + sx * L, y: 0.9, z: e.z + sz * L, life: 0.35, size: 2.4, grow: 0.6, color: '#e8ccff', hdr: 2.4 });
    for (let i = 1; i < 6; i++) { const t = (i / 5.5) * L, x = e.x + sx * t, z = e.z + sz * t; st.later(i * 0.025, () => { k.decal({ sprite: SPR.cracks, x, z, r: 1.3, color: TINT.eclipse, life: 1.5, hdr: 2.4, from: 1 }); sprinkle(st, 'shadow', x, 0.6, z, 0.5, 3); }); st.light(x, 1.2, z, TINT.eclipse, 18, 7, 0.4); } k.ctx.shake(e.x, e.z, 0.3); },
  water_wave(st, e) { const k = st.k, dir = e.dir ?? 0; for (let i = 0; i < 4; i++) st.later(i * 0.06, () => { const t = 0.8 + (i / 4) * e.r; k.slash(e.x + Math.sin(dir) * (t - 1.4), 0.35 + i * 0.1, e.z + Math.cos(dir) * (t - 1.4), dir, 2.3, 1.7, TINT.water, 0.42, { side: i % 2 ? 1 : -1, width: 0.45, hdr: 1.3, tilt: 0.15 }); }); k.emit({ sprite: SPR.splat, n: 18, x: e.x, y: 0.4, z: e.z, r: 1, dir, spread: 0.35, speed: [e.r * 0.9, e.r * 2.4], up: [2, 5], gravity: 13, drag: 1, life: [0.45, 0.8], size: [0.16, 0.42], color: TINT.water, color2: '#3a7a96', hdr: 1.3 }); },
  eclipse_nova(st, e) { eclipse(st, e.x, e.z, e.r, 1); }, eclipse_burst(st, e) { burst(st, { ...e, element: 'shadow' }, ELEM.shadow); st.k.decal({ sprite: SPR.ring, x: e.x, z: e.z, r: e.r * 0.8, color: '#ffc27a', life: 0.5, hdr: 2 }); },
  summon_circle: summon, summon, summon_fade(st, e) { vanish(st.k, e.element, e.x, e.z, 1.6, true); }, seal_complete(st, e, c) { nova(st, e.element, e.x, e.z, e.r, 1.2, true); st.k.decal({ sprite: SPR.rune, x: e.x, z: e.z, r: e.r, color: '#ffe0a0', life: 1.4, hdr: 2.2, from: 1 }); st.k.pillar(e.x, e.z, 7, e.r * 0.5, c.main, 1.1, 2); st.k.ctx.shock(e.x, e.z, 0.4); },
  heal: buff('#58e89a', SPR.leaf), potion(st, e, c) { buff('#ff6a7c', SPR.bubble)(st, e, c); }, regen: buff('#7fe08a', SPR.leaf), bless: buff('#ffd070'), rally: call('#ff8a3c'), taunt: call('#ffd38a'), enrage: buff('#ff4a30'), empower: buff('#ffc04a'), haste: buff('#9cc4ff', SPR.streak),
  mark(st, e) { const k = st.k, h = heightAt(st, e.x, e.z); k.emit({ sprite: SPR.rune, n: 1, x: e.x, y: h + 0.5, z: e.z, life: 0.8, size: 1.9, grow: 0.45, spin: 1.5, color: '#c05bff', hdr: 2.2 }); k.emit({ sprite: SPR.star, n: 1, x: e.x, y: h + 0.5, z: e.z, delay: 0.25, life: 0.3, size: 1.3, grow: 0.4, spin: 0, color: '#ff6aa0', hdr: 2.6 }); k.decal({ sprite: SPR.ring, x: e.x, z: e.z, r: Math.max(1, e.r * 1.4), color: '#a24bff', life: 0.5, hdr: 1.8 }); },
  smoke(st, e) { const k = st.k; for (let i = 0; i < 3; i++) dust(k, e.x, e.z, e.r * (0.25 + i * 0.25), 6 + i * 3, 1.3, '#6a6478'); nova(st, 'shadow', e.x, e.z, e.r * 0.8, 0.6, true); },
  set_last_oath(st, e, c) { NAMED.shield!(st, e, c); NAMED.seal_complete!(st, { ...e, r: 2 }, c); }, set_ash_voices(st, e, c) { explosion(st, e, c); embers(st.k, e.x, e.z, e.r, 20); },
  implosion(st, e, c) { collapse(st, e.x, e.z, e.r, c.main, e.element); }, ground_wave(st, e) { ground(st, e.x, e.z, e.r, e.element, true); },
  reflect(st, e, c) { flow(c.main, c.core, 0.2)(st, e, c); strike(st, e.element, e.x, 1.1, e.z, e.dir ?? 0, 1.2); },
};
NAMED.void_heart = NAMED.pull = NAMED.implosion!; NAMED.shockwave = NAMED.quake = slam; NAMED.mirror = NAMED.reflect!;

const reachFlat = (dist: number, t: number, drag: number) => (dist * drag) / (1 - Math.exp(-drag * t));
/** Sog: alles stürzt nach innen, dann Entladung */
export function collapse(st: Stage, x: number, z: number, r: number, color: string, el: Element) {
  const k = st.k; k.emit({ sprite: SPR.streak, n: 34, x, y: 0.6, z, r, rim: true, speed: [-r / 0.34, -r / 0.42], up: [0, 0.8], delay: [0, 0.08], life: 0.32, size: [0.6, 1.1], stretch: 1.4, color, hdr: 2.2 }); k.emit({ sprite: SPR.ash, n: 26, x, y: 0.8, z, r: r * 0.9, rim: true, speed: [-r / 0.4, -r / 0.5], life: 0.36, size: [0.7, 1.3], stretch: 0.6, color: '#2a0d4c', color2: TINT.ink });
  k.decal({ sprite: SPR.splat, x, z, r: r * 0.8, color: '#1a0630', life: 1.6, alpha: 0.9, from: 1.2 }); k.emit({ sprite: SPR.splat, n: 1, x, y: 1, z, life: 0.38, size: 0.8, grow: 3, color: TINT.ink, spin: 3 }); st.later(0.32, () => { nova(st, el, x, z, r * 0.95, 1.5); k.ctx.shock(x, z, 0.8); k.ctx.shake(x, z, 0.4); });
}
/** Finsterniswelle: schwarze Sonne mit Strahlenkranz, Ringe, Schattenfetzen */
export function eclipse(st: Stage, x: number, z: number, r: number, p: number) {
  const k = st.k, y = 2.4; k.emit({ sprite: SPR.impact, n: 2, x, y, z, life: 0.75, size: 4.4 * p + 1, grow: 1.7, spin: 0.6, color: '#c88aff', color2: '#ff9a4a', hdr: 2.4 }); k.emit({ sprite: SPR.glow, n: 1, x, y, z, life: 0.8, size: 5 * p, grow: 1.5, color: TINT.eclipse, hdr: 2 }); k.emit({ sprite: SPR.bubble, n: 1, x, y, z, life: 0.85, size: 2.6 * p, grow: 1.2, color: '#ffc890', hdr: 2.4 }); k.emit({ sprite: SPR.glow, n: 2, x, y, z, life: 0.95, size: 5.4 * p, grow: 1.1, spin: 0.7, color: '#0c0618', color2: '#0c0618' });
  for (let i = 0; i < 4; i++) st.later(i * 0.12, () => k.decal({ sprite: SPR.ring, x, z, r: r * (0.55 + i * 0.15), color: i % 2 ? '#ffc27a' : TINT.eclipse, life: 0.8, hdr: 2.3 })); k.decal({ sprite: SPR.rune, x, z, r: Math.min(9, r * 0.6), color: TINT.eclipse, life: 2, hdr: 2, from: 0.4 }); nova(st, 'shadow', x, z, Math.min(9, r * 0.65), 1.5);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + rnd(-0.2, 0.2), q = Math.min(7, r * 0.5); k.beam(x, y, z, x + Math.sin(a) * q, 0.2, z + Math.cos(a) * q, TINT.eclipse, 0.14, rnd(0.3, 0.55), 0.7); }
  k.ctx.flash('#8a35e8', 0.4 * p, 0.6); k.ctx.shock(x, z, 1.2); k.ctx.shake(x, z, 0.8); st.light(x, 3, z, TINT.eclipse, 80, 20, 1);
}
/** Rückfall nach Wortbestandteilen, damit neue Namen sofort sinnvoll aussehen */
const GUESS: [RegExp, string][] = [[/implo|collapse|vortex|pull|rift/, 'implosion'], [/explo|detonat|bomb/, 'explosion'], [/slam|quake|crash|shock ?wave|stomp|split/, 'slam'], [/blink|teleport|dash|step$/, 'blink'], [/chain|arc_|bolt$/, 'chain'], [/shield|ward|barrier|protect|bulwark/, 'shield'], [/heal|life|mend/, 'heal'], [/summon|portal|circle/, 'summon'], [/taunt|shout|roar|call/, 'taunt'], [/smoke|fog|mist/, 'smoke'], [/eclipse/, 'eclipse_burst'], [/mark|brand/, 'mark'], [/drain|leech/, 'blood_drain'], [/link|bind|tether/, 'soul_link'], [/bless|empower|buff/, 'bless']];
export function onFx(st: Stage, e: FxEv) {
  const c = ELEM[e.element] ?? ELEM.arcane, id = e.fx; if (id.startsWith('impact_')) return impact(st, e, id.slice(7)); const own = NAMED[id]; if (own) return own(st, e, c);
  if (/nova|burst/.test(id)) return burst(st, e, c); for (const [re, to] of GUESS) if (re.test(id) && (e.x2 !== undefined || !['chain', 'blood_drain', 'soul_link'].includes(to))) return NAMED[to]!(st, e, c);
  if (e.x2 !== undefined) return flow(c.main, c.core, e.element === 'lightning' ? 0.6 : 0)(st, e, c); if (e.r > 1.1) nova(st, e.element, e.x, e.z, e.r, 0.9); else { strike(st, e.element, e.x, 1, e.z, e.dir ?? 0, 1); mark(st.k, e.element, e.x, e.z, 0.9, 1.2); }
}
