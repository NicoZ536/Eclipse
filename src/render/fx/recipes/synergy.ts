/** Kombinationen zweier Fähigkeiten: je Synergie eine Geste aus gezeichneter Materie. Gezeichnet wird beim fx-Ereignis `syn_<id>` (kennt Ort und Radius), das synergy-Ereignis verbindet nur die beiden Helden. */
import type { SimEvent } from '../../../contracts/sim';
import { Synergies } from '../../../sim/registry';
import { ELEM, TINT } from '../palette';
import { SPR } from '../types';
import { chips, dust, embers, matter, motes, spikes, strike } from './elements';
import { collapse, steam } from './named';
import { rnd, TAU, type Stage } from './util';

type Gesture = (st: Stage, x: number, z: number, r: number) => void;
/** der eine gemeinsame Ring */
const edge = (st: Stage, x: number, z: number, r: number, color: string) => st.k.decal({ sprite: SPR.ring, x, z, r, color, life: 0.5, hdr: 1.6, from: 0.25 });
/** Sense: ein weiter Schnitt mit nachlaufendem zweiten Zug */
const scythe = (st: Stage, x: number, z: number, r: number, color: string, core: string) => { const d = rnd(0, TAU), k = st.k, bx = x - Math.sin(d) * r * 0.35, bz = z - Math.cos(d) * r * 0.35; k.slash(bx, 1.15, bz, d, r, 3.6, color, 0.34, { side: 1, tilt: 0.45, width: 0.5, hdr: 1.8 }); st.later(0.07, () => k.slash(bx, 1, bz, d, r * 0.82, 3, core, 0.24, { side: 1, tilt: 0.4, width: 0.2, hdr: 1.7 })); };
/** Blitz vom Himmel mit Einschlagstern */
export function bolt(st: Stage, x: number, z: number, color: string, s = 1) { const k = st.k; k.beam(x + rnd(-0.8, 0.8), 8, z + rnd(-0.8, 0.8), x, 0.1, z, color, 0.15 * s, 0.26, 0.9); k.decal({ sprite: SPR.cracks, x, z, r: 1.1 * s, color, life: 0.9, hdr: 2, from: 1 }); k.emit({ sprite: SPR.star, n: 1, x, y: 0.4, z, life: 0.15, size: 1.2 * s, grow: 0.5, color, hdr: 2 }); k.emit({ sprite: SPR.streak, n: 6 * s, x, y: 0.2, z, speed: [2, 6], up: [1, 4], gravity: 10, life: [0.2, 0.4], size: 0.3, stretch: 1, color, hdr: 2.2 }); st.light(x, 1.5, z, color, 20 * s, 8, 0.2); }

export const SYNERGY: Record<string, Gesture> = {
  shatter(st, x, z, r) { // Eis zerspringt in große Facetten
    const k = st.k; edge(st, x, z, r, '#7ad4ff'); k.emit({ sprite: SPR.shard, n: 26, x, y: 1, z, r: 0.5, rim: true, speed: [4, 10], up: [2, 7], gravity: 16, drag: 1, life: [0.6, 1], size: [0.3, 0.9], color: '#a8e4ff', color2: ELEM.ice.dark, hdr: 1.4, spin: 6 }); spikes(k, x, z, r * 0.75, 12, 1.4); k.decal({ sprite: SPR.cracks, x, z, r, color: '#7ad4ff', life: 1.8, hdr: 1.8, from: 1 }); },
  shadowburn(st, x, z, r) { // schwarze Flammen mit Glutrand
    const k = st.k; edge(st, x, z, r, '#a24bff'); for (let i = 0; i < 2; i++) k.emit({ sprite: SPR.flame, n: 13, x, y: 0.7, z, r: r * (0.35 + i * 0.35), rim: true, speed: [0.4, 1.6], up: [1.5, 3.2], drag: 1.6, delay: i * 0.08, life: [0.4, 0.7], size: [0.8, 1.45], grow: 0.6, color: i ? '#3a1060' : ELEM.fire.main, color2: i ? '#0d0418' : '#3a1060', hdr: 1.2 }); embers(k, x, z, r, 16, '#ffb040'); k.decal({ sprite: SPR.cracks, x, z, r: r * 0.9, color: ELEM.fire.main, life: 1.6, from: 1, hdr: 1.25 }); },
  charged_bulwark(st, x, z, r) { // Schildplatten aus Gold, dazwischen zündende Runen
    const k = st.k; edge(st, x, z, r, '#ffd070'); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, px = x + Math.sin(a) * r * 0.9, pz = z + Math.cos(a) * r * 0.9; st.later(i * 0.03, () => { k.emit({ sprite: SPR.shard, n: 1, x: px, y: 0.8, z: pz, up: 0.8, drag: 4, life: 0.5, size: 1.5, spin: 0, color: '#ffe2a0', color2: '#7a4a12', hdr: 1.3 }); k.emit({ sprite: SPR.rune, n: 1, x: px, y: 1.5, z: pz, dir: a, spread: 0, speed: 1.4, life: 0.5, size: 0.7, spin: 1, color: ELEM.arcane.main, hdr: 1.7 }); }); } matter(k, 'arcane', x, z, r, 14); },
  collapse(st, x, z, r) { collapse(st, x, z, r, '#a24bff', 'arcane'); },
  soulstorm(st, x, z, r) { // Seelen kreisen, Blitze springen dazwischen
    const k = st.k; edge(st, x, z, r, TINT.soul); k.emit({ sprite: SPR.flame, n: 10, x, y: 1, z, r, rim: true, speed: [-1.2, 0.4], up: [1, 2.4], life: [0.5, 0.8], size: [0.55, 0.95], grow: 0.5, color: TINT.soul, color2: ELEM.spirit.dark, hdr: 1.5 }); st.repeat(5, 0.07, (i) => { const a = i * 2.3, b = a + 2.1; k.beam(x + Math.sin(a) * r, 1.4, z + Math.cos(a) * r, x + Math.sin(b) * r, 1, z + Math.cos(b) * r, i % 2 ? '#8fb8ff' : TINT.soul, 0.12, 0.22, 0.8); }); },
  thunderstorm(st, x, z, r) { // Blitzeinschläge im Regen
    const k = st.k; edge(st, x, z, r, '#8fb8ff'); k.emit({ sprite: SPR.streak, n: 30, x, y: 5.5, z, r: r * 0.95, up: [-15, -11], stretch: 1.5, delay: [0, 0.4], life: 0.42, size: [0.3, 0.5], color: TINT.water, hdr: 1.3 }); bolt(st, x, z, '#b8d0ff', 1.3); st.repeat(3, 0.11, (i) => { const a = i * 2.1 + 0.6; st.later(0.08, () => bolt(st, x + Math.sin(a) * r * 0.7, z + Math.cos(a) * r * 0.7, '#8fb8ff', 0.8)); }); k.emit({ sprite: SPR.splat, n: 16, x, y: 0.2, z, r: r * 0.5, speed: [2, 5], up: [2, 4.5], gravity: 13, life: [0.4, 0.7], size: [0.14, 0.34], color: TINT.water, hdr: 1.2 }); },
  toxic_blast(st, x, z, r) { // grüner Ballen platzt, Stichflammen darin
    const k = st.k; edge(st, x, z, r, ELEM.poison.main); k.emit({ sprite: SPR.smoke, n: 13, x, y: 0.7, z, r: 0.7, rim: true, speed: [r * 1.4, r * 2.6], up: [0.5, 2.2], drag: 4, life: [0.45, 0.8], size: [0.8, 1.4], grow: 1.4, color: '#7fc23a', color2: ELEM.poison.dark }); k.emit({ sprite: SPR.flame, n: 9, x, y: 0.5, z, r: r * 0.5, rim: true, speed: [0.6, 2.2], up: [1.2, 3], drag: 2, life: [0.3, 0.5], size: [0.7, 1.15], grow: 0.6, color: '#ff9a2a', color2: '#5aa01a', hdr: 1.25 }); k.emit({ sprite: SPR.splat, n: 20, x, y: 1, z, speed: [3, 8], up: [2, 6], gravity: 14, life: [0.5, 0.9], size: [0.2, 0.45], color: '#9aea4a', color2: ELEM.poison.dark, hdr: 1.2 }); k.decal({ sprite: SPR.splat, x, z, r, color: ELEM.poison.dark, life: 1.8, alpha: 0.6, from: 0.4 }); },
  steam_burst(st, x, z, r) { // siedender Dampf quillt auf, letzte Glut verzischt darin
    const k = st.k; edge(st, x, z, r, TINT.bone); steam(st, x, z, r); k.emit({ sprite: SPR.splat, n: 14, x, y: 0.8, z, r: 0.4, speed: [2, 6], up: [2, 5], gravity: 12, life: [0.35, 0.65], size: [0.12, 0.26], color: TINT.water, hdr: 1.1 }); embers(k, x, z, r * 0.8, 9); },
  overload(st, x, z, r) { // Funken springen in Haken von Punkt zu Punkt nach außen
    const k = st.k, C = ELEM.lightning.main; edge(st, x, z, r, C); for (let i = 0; i < 5; i++) { let a = (i / 5) * TAU + rnd(-0.2, 0.2), px = x + Math.sin(a) * 0.5, pz = z + Math.cos(a) * 0.5; for (let j = 1; j <= 3; j++) { a += rnd(-0.8, 0.8); const qx = x + Math.sin(a) * (r / 3) * j, qz = z + Math.cos(a) * (r / 3) * j, ax = px, az = pz; st.later(j * 0.05, () => { k.beam(ax, 0.9, az, qx, 0.6, qz, j % 2 ? C : ELEM.arcane.main, 0.09, 0.2, 0.4); k.emit({ sprite: SPR.streak, n: 3, x: qx, y: 0.6, z: qz, speed: [1.5, 4], up: [1, 3], gravity: 9, life: [0.2, 0.35], size: [0.18, 0.3], stretch: 1.2, color: C, hdr: 2.2 }); }); px = qx; pz = qz; } } k.emit({ sprite: SPR.rune, n: 5, x, y: 1.2, z, r: 0.7, rim: true, speed: [2, 4], up: [0.6, 1.6], drag: 2.5, life: [0.35, 0.55], size: [0.4, 0.6], spin: 4, color: ELEM.arcane.main, hdr: 1.7 }); },
  blood_rite(st, x, z) { // Blutfäden winden sich aus dem Körper und werden zu Heilgrün
    const k = st.k; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; st.later(i * 0.03, () => { k.beam(x + Math.sin(a) * 0.3, 0.9, z + Math.cos(a) * 0.3, x + Math.sin(a + 0.9) * 1.7, 2.2 + (i % 2) * 0.6, z + Math.cos(a + 0.9) * 1.7, TINT.blood, 0.09, 0.45); k.emit({ sprite: SPR.leaf, n: 2, x: x + Math.sin(a + 0.9) * 1.7, y: 2.2, z: z + Math.cos(a + 0.9) * 1.7, up: [0.4, 1.2], delay: 0.2, life: [0.4, 0.7], size: [0.18, 0.28], color: TINT.heal, color2: '#2f5a2c', hdr: 1.3, spin: 2 }); }); } k.emit({ sprite: SPR.splat, n: 14, x, y: 1, z, r: 0.3, speed: [1.5, 5], up: [1.5, 4.5], gravity: 13, life: [0.4, 0.7], size: [0.14, 0.32], color: TINT.blood }); edge(st, x, z, 1.6, ELEM.spirit.main); },
  soul_harvest(st, x, z, r) { // Sense mäht, geerntete Seelen steigen auf
    scythe(st, x, z, Math.max(2, r * 1.3), TINT.soul, '#e8fff6'); st.k.emit({ sprite: SPR.flame, n: 8, x, y: 0.8, z, r: r * 0.6, rim: true, delay: [0.08, 0.2], up: [2.2, 4.2], drag: 0.8, life: [0.5, 0.8], size: [0.4, 0.7], grow: 0.4, color: TINT.soul, color2: ELEM.spirit.dark, hdr: 1.5 }); motes(st.k, x, z, r, 10, TINT.soul); },
  landslide(st, x, z, r) { // Boden bricht auf; die Schollen selbst sind Körper und fliegen in projectiles.ts
    const k = st.k; k.decal({ sprite: SPR.cracks, x, z, r, color: '#ffb04a', life: 2, hdr: 1.3, from: 1 }); for (let i = 0; i < 2; i++) st.later(i * 0.08, () => { const q = r * (0.4 + i * 0.35); k.emit({ sprite: SPR.shard, n: 6 + i * 3, x, y: 0.2, z, r: q, rim: true, speed: [1.2, 2.6], up: [2.4, 4], gravity: 13, drag: 0.6, life: [0.5, 0.75], size: [0.3, 0.6], color: i ? '#6a6374' : '#8a8494', color2: '#3a3440', spin: 3 }); dust(k, x, z, q, 9 + i * 4, 1, TINT.dust); }); chips(k, x, z, r * 0.8, 18, 7); },
  pincer(st, x, z) { // zwei Klauen schließen sich von beiden Seiten
    const k = st.k, d = rnd(0, TAU); for (const s of [1, -1]) { const a = d + (s > 0 ? 0 : Math.PI); for (let i = 0; i < 3; i++) k.slash(x - Math.sin(a) * (1.5 - i * 0.12), 1.35 - i * 0.28, z - Math.cos(a) * (1.5 - i * 0.12), a, 2 - i * 0.12, 1.8, i % 2 ? '#fff4dc' : TINT.gold, 0.34, { side: s, tilt: 0.3, width: 0.24, hdr: 1.6 }); } st.later(0.17, () => { strike(st, 'physical', x, 1.1, z, d + 1.57, 1); chips(k, x, z, 0.7, 6, 4); }); },
  firestorm(st, x, z, r) { // Feuerwelle rollt als geschlossener Kamm nach außen
    const k = st.k, c = ELEM.fire; edge(st, x, z, r, c.main); for (let i = 0; i < 3; i++) st.later(i * 0.075, () => { const q = r * (0.36 + i * 0.27), n = 8 + i * 5; k.emit({ sprite: SPR.flame, n, x, y: 0.55, z, r: q, rim: true, speed: [r * 0.5, r * 0.8], up: [0.6, 1.4], drag: 3, life: [0.26, 0.42], size: [0.8, 1.25], grow: 0.65, color: i % 2 ? '#ff8a1e' : c.main, color2: c.dark, hdr: 1.25 }); }); embers(k, x, z, r, 24); k.decal({ sprite: SPR.cracks, x, z, r: r * 0.7, color: c.main, life: 1.5, hdr: 1.25, from: 1 }); },
  mist_reaping(st, x, z, r) { // Sense fährt durch den Nebel
    steam(st, x, z, Math.max(1.6, r), '#6a6478', TINT.smokeLo); scythe(st, x, z, Math.max(2.2, r * 1.4), ELEM.shadow.main, ELEM.shadow.core); st.k.emit({ sprite: SPR.ash, n: 14, x, y: 0.8, z, r: 0.6, rim: true, speed: [1.5, 4], up: [0.4, 2], drag: 2.5, life: [0.35, 0.6], size: [0.4, 0.75], color: '#2a0d4c', color2: TINT.ink }); },
};

export function onSynergy(st: Stage, e: Extract<SimEvent, { type: 'synergy' }>) {
  const k = st.k, def = Synergies.find(e.id), el = def?.element ?? 'arcane', a = ELEM[el].main, b = ELEM[def?.trigger.element?.find((q) => q !== el) ?? el].main, { x, z } = e;
  k.emit({ sprite: SPR.star, n: 1, x, y: 1.6, z, life: 0.18, size: 2, grow: 0.6, spin: 0, color: a, hdr: 1.9 });
  // Lichtfaden zu beiden Helden: wer hat zusammengewirkt?
  for (const [id, col] of [[e.byId, b], [e.withId, a]] as const) { const h = st.actor(id); if (h && Math.hypot(h.x - x, h.z - z) < 16) k.beam(h.x, 1.2, h.z, x, 1.3, z, col, 0.08, 0.4); }
  st.light(x, 1.8, z, a, 24, 11, 0.4); st.flash(a); k.ctx.shock(x, z, 0.5); k.ctx.shake(x, z, 0.4);
}
