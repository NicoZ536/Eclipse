import { classKin } from '../../../contracts/ids';
import { GROUND } from '../../../contracts/ids';
import type { Element } from '../../../contracts/ids';
import type { Actor, SimEvent } from '../../../contracts/sim';
import { Boons, Enemies } from '../../../sim/registry';
import { RARITY_COLOR } from '../../../contracts/ids';
import { foeRise } from './etappenFoes';
import { smithPhase } from './chain';
import { bossDown, bossIntro, bossPhase, bossStagger } from './bossesA';
import { ELEM, MATTER, TINT } from '../palette';
import { SPR, type FxCtx } from '../types';
import { chips, dust, embers, erupt, mark, motes, nova } from './elements';
import { FROST_FOES, SNOW, SNOW_LO, clods, powder, splinters } from './frost';
import { eclipse, vanish } from './named';
import { gust } from './hits';
import { chest, rnd, tall, TAU, type Stage } from './util';

type Ev<T extends SimEvent['type']> = Extract<SimEvent, { type: T }>;

/** Nachbild aus Tusche: senkrechte Schraffurstriche in Körperform, die in 0,2 s zerlaufen */
function afterimage(st: Stage, x: number, z: number, dir: number, color: string) { // waagrechte Tempostriche in Laufrichtung, wo der Körper eben noch war
  const k = st.k, sx = Math.sin(dir), sz = Math.cos(dir); for (let i = 0; i < 6; i++) { const side = ((i * 2.618) % 1 - 0.5) * 0.7, y = 0.3 + i * 0.27, l = 0.9 + ((i * 1.618) % 1) * 0.8, f = -0.15 - (i % 3) * 0.12, px = x + sz * side + sx * f, pz = z - sx * side + sz * f; k.beam(px, y, pz, px - sx * l, y, pz - sz * l, i % 2 ? color : TINT.ink, i % 2 ? 0.05 : 0.032, 0.16 + i * 0.012); }
}
export function onDodge(st: Stage, a: Actor) {
  const k = st.k, d = Math.hypot(a.vx, a.vz) > 0.5 ? Math.atan2(a.vx, a.vz) : a.facing, shade = classKin(a.defId) === 'shade', col = shade ? '#8a4ae0' : '#6f86b8'; dust(k, a.x, a.z, 0.4, 7, 0.62, TINT.dust, d + Math.PI, 0.7); chips(k, a.x, a.z, 0.4, 3, 2.6);
  gust(st, a.x, a.z, a.scale, d, shade ? '#b48aff' : undefined); afterimage(st, a.x, a.z, d, col); st.later(0.08, () => { const b = st.actor(a.id); if (b) afterimage(st, b.x, b.z, d, col); });
  if (shade) st.repeat(3, 0.07, () => { const b = st.actor(a.id); if (b) k.emit({ sprite: SPR.ash, n: 4, x: b.x, y: 0.9, z: b.z, r: 0.35, up: [0.1, 0.7], life: [0.3, 0.5], size: [0.5, 0.9], color: '#2a0d4c', color2: TINT.ink }); });
  st.later(0.3, () => { const b = st.actor(a.id); if (b) dust(k, b.x + Math.sin(d) * 0.3, b.z + Math.cos(d) * 0.3, 0.35, 6, 0.55, TINT.dust, d, 0.8); });
}
/** Abstand zum gezeichneten Ufer in Metern, > 0 im Flachwasser: Das Bodenfeld ist kantig, die Uferlinie rund. Quelle ist die Uferkarte des Bodens (ground.ts) */
function depthAt(ctx: FxCtx, x: number, z: number): number {
  const map = ctx.u.uEdgeMap.value?.image as { data: Uint8Array; width: number; height: number } | undefined; if (!map?.data) return 1;
  const cx = Math.min(map.width - 1, Math.max(0, Math.floor(x))), cz = Math.min(map.height - 1, Math.max(0, Math.floor(z))); return (map.data[(cz * map.width + cx) * 4 + 1]! / 255 - 0.5) * 8;
}
/** Schwebt der Gegner? Dann weder Staub noch Tritt */
const FLOATS = /oracle|heart|soul|wisp|acolyte|eater|spirit|shade_|ghost|eye/;
/** Schritt: nur ein Tupfer passend zum Untergrund */
export function onStep(st: Stage, a: Actor) {
  const k = st.k, m = st.s?.map; if (!m || (a.kind !== 'player' && Math.random() < 0.6)) return; const g = m.ground[Math.floor(a.z) * m.w + Math.floor(a.x)], x = a.x, z = a.z, big = a.scale > 1.5;
  if (FLOATS.test(a.defId) && a.kind !== 'player') return; if (big) { dust(k, x, z, 0.42 * a.scale, 7, 0.5 * Math.sqrt(a.scale)); if (a.scale > 2) { chips(k, x, z, 0.5 * a.scale, 3, 2.4); k.decal({ sprite: SPR.splat, x, z, r: 0.42 * a.scale, color: TINT.ink, life: 1, alpha: 0.3, from: 0.8 }); k.ctx.shake(x, z, 0.06); } } const puff = (color: string, size = 0.42) => k.emit({ /* flach an der Ferse, verdeckt die Figur nicht */ keep: true, sprite: SPR.smoke, n: 1, x: x - Math.sin(a.facing) * 0.4, y: 0.14, z: z - Math.cos(a.facing) * 0.4, r: 0.12, dir: a.facing + Math.PI, spread: 0.7, speed: [0.5, 1.1], up: [0.2, 0.5], drag: 2, life: [0.4, 0.55], size, grow: 1.7, color, color2: color, alpha: 0.95 });
  if (g === GROUND.shallow) { k.decal({ sprite: SPR.ring, x, z, r: 0.8, color: TINT.water, life: 0.55, alpha: 0.9, wave: true }); if (depthAt(k.ctx, x, z) > 0) k.emit({ sprite: SPR.splat, n: 2, x, y: 0.1, z, speed: [0.5, 1.4], up: [1, 2.2], gravity: 11, life: 0.35, size: [0.08, 0.16], color: TINT.water, hdr: 1.2 }); }
  else if (g === GROUND.snow) { /* Tritt im Schnee: eine Kuhle mit blauem Schatten, ein wenig Pulver */ puff(SNOW, 0.36); const q = Math.floor(x * 2 + z * 3) % 2 ? 0.14 : -0.14; k.decal({ sprite: SPR.splat, x: x + Math.cos(a.facing) * q, z: z - Math.sin(a.facing) * q, r: 0.24 * Math.sqrt(a.scale), color: SNOW_LO, life: 2.2, alpha: 0.6, from: 0.9 }); }
  else if (g === GROUND.ice) k.emit({ sprite: SPR.shard, n: 1, x, y: 0.08, z, speed: [0.4, 1], up: [0.6, 1.3], gravity: 9, life: 0.35, size: [0.07, 0.13], color: '#dff2ff', color2: SNOW_LO, spin: 4 });
  else if (g === GROUND.path || g === GROUND.dirt || g === GROUND.field) puff('#f2e6c8'); else if (g === GROUND.ash) puff('#a8a09a', 0.48); else if (g === GROUND.ember) { puff('#94847c'); k.emit({ sprite: SPR.streak, n: 1, x, y: 0.1, z, up: [1, 2], life: 0.4, size: 0.16, stretch: 1, color: '#ff9a40', hdr: 2.4 }); }
  else if (g === GROUND.corrupted) k.emit({ sprite: SPR.ash, n: 1, x, y: 0.15, z, r: 0.2, up: [0.4, 0.9], life: 0.5, size: 0.3, color: '#5a1f9a', color2: TINT.ink, hdr: 1.4 }); else if ((g === GROUND.grass || g === GROUND.moss) && Math.random() < 0.35) k.emit({ sprite: SPR.leaf, n: 1, x, y: 0.1, z, speed: [0.3, 0.8], up: [0.8, 1.4], gravity: 4, life: 0.5, size: 0.14, color: '#7a9a5a', color2: '#4a6a3a', spin: 4 });
}
/** Aus dem Tritt: der Stand bricht, Splitter springen ab. Beim Koloss ein großer Augenblick mit abplatzenden Platten. */
export function onStagger(st: Stage, a: Actor) {
  bossStagger(st, a); const k = st.k, y = chest(a), s = a.scale; k.emit({ sprite: SPR.star, n: 3, x: a.x, y: tall(a) * 0.95, z: a.z, r: 0.45 * s, rim: true, speed: [0.5, 1.2], up: [0.5, 1.3], life: [0.4, 0.6], size: [0.28, 0.48], color: TINT.gold, hdr: 1.8 }); dust(k, a.x, a.z, 0.5 * s, 4, 0.5 * Math.sqrt(s), TINT.dust, a.facing + Math.PI, 1.1); if (!a.boss && !a.midboss && s < 1.8) return;
  k.debris({ shape: 'slab', n: 11, x: a.x, y: y * 1.1, z: a.z, r: 0.5 * s, rim: true, speed: [2.5, 6], up: [3, 6.5], life: [0.9, 1.4], size: [0.12 * s, 0.24 * s], color: '#d8b878', lo: '#4a3420' }); k.emit({ sprite: SPR.splat, n: 1, x: a.x, y, z: a.z, life: 0.16, size: 2.4 * s, grow: 1.2, color: TINT.ink, keep: true }); k.emit({ sprite: SPR.star, n: 1, x: a.x, y, z: a.z, life: 0.13, size: 2.8 * s, grow: 0.7, color: TINT.gold, hdr: 2, keep: true });
  k.decal({ sprite: SPR.cracks, x: a.x, z: a.z, r: 1.6 * s, color: '#ffcf94', life: 2.2, from: 1 }); dust(k, a.x, a.z, 1.1 * s, 14, 0.8 * Math.sqrt(s)); k.ctx.shake(a.x, a.z, 0.4); k.ctx.shock(a.x, a.z, 0.35);
}

const FAMILY: Record<string, { el: Element; soul: string }> = { lost: { el: 'spirit', soul: '#8ff0d8' }, beast: { el: 'poison', soul: '#b8e08a' }, knight: { el: 'physical', soul: '#a8b8ff' }, caster: { el: 'shadow', soul: '#c08aff' }, demon: { el: 'fire', soul: '#ff9a50' }, giant: { el: 'physical', soul: '#d0c0ff' } };
export function onDeath(st: Stage, e: Ev<'death'>) {
  const k = st.k, a = st.actor(e.actorId), s = a?.scale ?? 1, h = 1.8 * s, { x, z } = e, f = FAMILY[Enemies.find(e.defId)?.family ?? 'lost'] ?? FAMILY.lost!, c = ELEM[f.el], p = e.boss ? 3 : e.elite ? 1.7 : 1;
  if (e.boss) return; // bossDown übernimmt
  if (FROST_FOES.has(e.defId)) { splinters(k, x, h * 0.5, z, 9 * s, 4, 4, { r: 0.4 * s, size: 0.22 }); clods(k, x, z, 5 * s, 2.4, 3.4, { r: 0.4 * s, y: h * 0.4 }); powder(k, x, z, 0.5 * s, 5, 0.7 * s); } // Eis und Schnee fallen von ihm ab
  // Körper zerfällt in Aschefetzen, die Seele steigt als Flämmchen auf
  k.emit({ sprite: SPR.ash, n: 16 * p, x, y: h * 0.5, z, r: 0.45 * s, speed: [0.4, 2], up: [0.6, 2.8], drag: 1.4, life: [0.6, 1.1], size: [0.4, 0.85], spin: 1.5, color: '#3a3444', color2: TINT.ink }); k.emit({ sprite: SPR.splat, n: 1, x, y: h * 0.5, z, life: 0.3, size: 1.5 * s, grow: 1.3, color: TINT.ink });
  k.emit({ sprite: SPR.impact, n: 1, x, y: h * 0.5, z, life: 0.26, size: 1.35 * s, grow: 1.5, color: f.soul, hdr: 1.7 }); st.later(0.12, () => { /* die Seele löst sich und steigt: Dieses Zeichen gibt es nur beim Tod */ k.emit({ sprite: SPR.soul, n: 1, x, y: h * 0.55, z, up: 2.1, drag: 0.9, life: 1.25, size: 0.95 * Math.sqrt(s) * (e.elite ? 1.4 : 1), grow: 0.8, rot: 0, color: f.soul, color2: c.dark, hdr: 1.35, keep: true }); motes(k, x, z, 0.6 * s, 8 * p, f.soul, h * 0.3); });
  k.decal({ sprite: SPR.splat, x, z, r: 0.95 * s, color: TINT.ink, life: 2.4, alpha: 0.75, from: 0.4 }); st.light(x, 1.2, z, f.soul, 10 * p, 7, 0.4); if (f.el === 'physical') chips(k, x, z, 0.8 * s, 7, 4); if (f.el === 'fire') embers(k, x, z, 1, 12);
  if (e.elite) { nova(st, f.el, x, z, 2.6, 0.9); motes(k, x, z, 1, 14, TINT.gold); k.decal({ sprite: SPR.rune, x, z, r: 1.7, color: f.soul, life: 0.6, hdr: 1.6, from: 0.5 }); k.ctx.shake(x, z, 0.3); k.ctx.shock(x, z, 0.35); if (st.local(e.killerId)) st.flash('#ffe0a8'); }
}
/** Gefallen: Tuschefleck und seelentürkiser Ruf nach Hilfe, kein Rot (Rot heißt Gefahr) */
export function onDowned(st: Stage, a: Actor) { const k = st.k; k.decal({ sprite: SPR.ring, x: a.x, z: a.z, r: 2.4, color: TINT.soul, life: 0.6, hdr: 1.5 }); k.decal({ sprite: SPR.splat, x: a.x, z: a.z, r: 1.4, color: TINT.ink, life: 3, alpha: 0.75, from: 0.3 }); k.emit({ sprite: SPR.ash, n: 14, x: a.x, y: 1, z: a.z, r: 0.5, up: [0.5, 2], life: [0.6, 1], size: [0.4, 0.8], color: '#2a2438', color2: TINT.ink }); k.emit({ sprite: SPR.soul, n: 1, x: a.x, y: 1.1, z: a.z, up: 1.9, drag: 1, life: 1.4, size: 1.15, grow: 0.85, rot: 0, keep: true, color: TINT.soul, color2: ELEM.spirit.dark, hdr: 1.5 }); if (st.local(a.id)) { k.ctx.flash('#8a1420', 0.2, 0.35); k.ctx.shake(a.x, a.z, 0.5); } }
export function onRevived(st: Stage, a: Actor) { const k = st.k; k.pillar(a.x, a.z, 6, 0.9, '#ffe2a0', 0.7, 1.8); k.decal({ sprite: SPR.rune, x: a.x, z: a.z, r: 2.3, color: '#ffd070', life: 0.6, hdr: 1.7, from: 0.4 }); nova(st, 'spirit', a.x, a.z, 3, 1, true); motes(k, a.x, a.z, 1.3, 20, '#ffe2a0'); k.emit({ sprite: SPR.leaf, n: 10, x: a.x, y: 0.4, z: a.z, r: 0.9, rim: true, up: [1.5, 3], life: [0.8, 1.2], size: [0.25, 0.42], color: '#fff0c8', color2: TINT.gold, hdr: 1.6, spin: 2 }); if (st.local(a.id)) st.flash('#ffe8b8', 0.08); }

export function onSpawn(st: Stage, a: Actor, look: Ev<'spawn'>['look']) {
  const k = st.k, s = a.scale, r = a.radius + 0.7; if (look === 'none') { // wer vor den Augen der Helden auftaucht, steigt auch ohne eigenes Zeichen aus dem Boden
    if (a.team === 'heroes' || a.boss || !st.s || st.s.state.time < 1 || !st.s.state.actors.some((h) => h.kind === 'player' && Math.hypot(h.x - a.x, h.z - a.z) < 20)) return; look = 'emerge'; }
  if (look !== 'portal' && foeRise(st, a)) return;
  const shady = a.team === 'heroes' && st.actor(a.ownerId)?.defId === 'shade';
  if (shady) { k.decal({ sprite: SPR.splat, x: a.x, z: a.z, r: r * 1.2, color: '#1a0630', life: 0.8, alpha: 0.8, from: 0.3 }); vanish(k, 'shadow', a.x, a.z, tall(a), false); return; } // Doppelgänger treten aus einer Lache Schatten
  if (a.team !== 'heroes') k.decal({ sprite: SPR.splat, x: a.x, z: a.z, r: r * 1.15, color: TINT.ink, life: 1.1, alpha: 0.7, from: 0.15 });
  if (look === 'emerge') { k.decal({ sprite: SPR.cracks, x: a.x, z: a.z, r: r * 1.3, color: TINT.eclipse, life: 1.1, alpha: 0.85, hdr: 2, from: 1 }); dust(k, a.x, a.z, r * 0.8, 7, 0.65 * Math.sqrt(s)); chips(k, a.x, a.z, r, 7, 4.5); if (!a.boss && st.room(a.x, a.z, 0.2, 5)) { const q = Math.min(1.25, s); k.rise({ shape: 'slab', n: 5, x: a.x, z: a.z, r, rim: true, even: true, lean: [0.5, 0.95], time: 0.12, life: [0.7, 1], size: [0.32 * q, 0.5 * q], width: 0.17, color: MATTER.physical.color, lo: MATTER.physical.lo }); erupt(k, 'shadow', a.x, a.z, r * 0.55, 5, 1.1 * q, { rim: true, even: true, life: 0.55, lean: 0.35, delay: 0.05 }); } k.emit({ sprite: SPR.ash, n: 9, x: a.x, y: 0.3, z: a.z, r, up: [1, 2.8], life: [0.4, 0.8], size: [0.5, 0.9], color: '#2a0d4c', color2: TINT.ink }); }
  else if (look === 'portal') { k.decal({ sprite: SPR.rune, x: a.x, z: a.z, r: r * 1.5, color: a.team === 'heroes' ? TINT.moon : TINT.eclipse, life: 1.2, hdr: 2, from: 0.3 }); k.pillar(a.x, a.z, 4 * s, r * 0.8, a.team === 'heroes' ? TINT.moon : TINT.eclipse, 0.8, 2); vanish(k, a.team === 'heroes' ? 'arcane' : 'shadow', a.x, a.z, tall(a), false); }
  else { const c = ELEM[a.team === 'heroes' ? 'spirit' : 'shadow']; k.decal({ sprite: SPR.rune, x: a.x, z: a.z, r: r * 1.35, color: c.main, life: 1, hdr: 1.9, from: 0.5 }); k.emit({ sprite: SPR.flame, n: 10, x: a.x, y: 0.4, z: a.z, r, rim: true, speed: -0.6, up: [1.2, 2.6], life: [0.45, 0.8], size: [0.5, 0.95], grow: 0.5, color: a.team === 'heroes' ? c.main : '#4a1a86', color2: c.dark, hdr: 1.8 }); if (st.room(a.x, a.z, 0.2, 5)) erupt(k, a.team === 'heroes' ? 'spirit' : 'shadow', a.x, a.z, r, 6, 1.15 * s, { rim: true, even: true, life: 0.6, lean: 0.4 }); st.light(a.x, 1, a.z, c.main, 12, 6, 0.4); }
}

export function onBossIntro(st: Stage, a: Actor) { if (bossIntro(st, a)) return; eclipse(st, a.x, a.z, 11, 1.1); st.later(0.5, () => { const b = st.actor(a.id) ?? a; shout(st, b); }); }
function shout(st: Stage, a: Actor) { const k = st.k; k.decal({ sprite: SPR.ring, x: a.x, z: a.z, r: 9, color: '#ffc27a', life: 0.6, hdr: 1.5, from: 0.2 }); dust(k, a.x, a.z, 3, 18, 1.2); k.emit({ sprite: SPR.ash, n: 24, x: a.x, y: 1, z: a.z, r: 2, rim: true, speed: [4, 9], up: [0.5, 2.5], drag: 2, life: [0.5, 0.8], size: [0.5, 0.9], color: '#2a0d4c', color2: TINT.ink }); k.ctx.shake(a.x, a.z, 0.5); }
export function onBossPhase(st: Stage, a: Actor, phase: number) { if (bossPhase(st, a, phase) || smithPhase(st, a)) return; eclipse(st, a.x, a.z, 12 + phase, 1 + phase * 0.12); const k = st.k, n = 6 + phase * 2; for (let i = 0; i < n; i++) { const an = (i / n) * TAU + 0.3, q = rnd(4, 8), x = a.x + Math.sin(an) * q, z = a.z + Math.cos(an) * q; st.later(0.15 + i * 0.05, () => { k.decal({ sprite: SPR.cracks, x, z, r: rnd(1.2, 2), color: TINT.eclipse, life: 1.6, alpha: 0.85, hdr: 1.8, from: 1 }); k.rise({ shape: 'spike', n: 4, x, z, r: 0.7, lean: [0.1, 0.5], time: 0.08, life: [0.8, 1.2], size: [0.8, 1.7], width: 0.2, color: i % 2 ? '#c98a5a' : '#7a4ab8', lo: '#1c0c30' }); chips(k, x, z, 1, 5, 6); }); } }
/** Bosstod: Licht bricht heraus, schwarze Sonne zerspringt */
export function onBossDown(st: Stage, x: number, z: number, s: number, def = '') {
  if (bossDown(st, def, x, z, s)) return;
  const k = st.k; st.repeat(6, 0.17, (i) => { const an = i * 2.4, px = x + Math.sin(an) * s * 0.6, pz = z + Math.cos(an) * s * 0.6; nova(st, i % 2 ? 'shadow' : 'arcane', px, pz, 2 + i * 0.5, 0.7, true); k.lance(x, 1.2 * s, z, an, 5 + i, 0.5, '#ffe0a8', 0.4, 2.6); k.ctx.shake(x, z, 0.25); });
  st.later(1.1, () => { eclipse(st, x, z, 16, 1.5); k.ctx.flash('#fff0d0', 0.22, 0.4); k.pillar(x, z, 14, 2.8, '#ffe2a0', 1.8, 2.4); k.emit({ sprite: SPR.flame, n: 26, x, y: 1.5, z, r: 1.4 * s, speed: [0.6, 3], up: [1.6, 4.5], drag: 0.8, life: [1, 1.9], size: [0.6, 1.3], grow: 0.35, color: '#ffe0b0', color2: '#7a3ad0', hdr: 2.2 }); k.emit({ sprite: SPR.ash, n: 50, x, y: 1.4, z, r: 1.6 * s, speed: [1, 5], up: [1, 5], drag: 1.2, life: [1, 2], size: [0.5, 1.1], spin: 2, color: '#3a2a50', color2: TINT.ink }); mark(k, 'shadow', x, z, 5, 4); motes(k, x, z, 5, 40, TINT.gold); });
}

const LOOT: Record<string, string> = { gold: TINT.gold, essence: '#5fe0c8', shards: TINT.eclipse, moonwood: '#a8d8a0', valtherite: '#b48aff', tidepearl: '#8fe8f0', emberglass: '#ff8a40', voidcore: '#c04bff', wintersilver: '#bfe8ff', sunglass: '#ffe08a', seaamber: '#ffc774', dawnamber: '#ffc861', bellbrass: '#ffd070' };
export function onPickup(st: Stage, a: Actor, e: Ev<'pickup'>) { const k = st.k, col = e.kind === 'item' && e.item ? RARITY_COLOR[e.item.rarity] : e.kind === 'health' || e.kind === 'potion' ? TINT.heal : LOOT[e.resource ?? 'gold'] ?? TINT.gold, big = e.kind === 'item'; k.emit({ sprite: SPR.glow, n: big ? 9 : 4, x: a.x, y: 0.5, z: a.z, r: 0.7, rim: true, speed: [-1.2, -0.6], up: [1.4, 2.6], life: [0.35, 0.6], size: [0.16, 0.3], grow: 0.3, color: col, hdr: 2.3 }); if (big) { k.emit({ sprite: SPR.star, n: 1, x: a.x, y: 1.3, z: a.z, life: 0.35, size: 1.7, grow: 0.5, spin: 0, color: col, hdr: 2.4 }); k.decal({ sprite: SPR.ring, x: a.x, z: a.z, r: 1.3, color: col, life: 0.45, hdr: 2 }); } }
export function onReward(st: Stage, a: Actor, xp: number) { if (xp < 1) return; motes(st.k, a.x, a.z, 0.6, Math.min(12, 2 + xp * 0.04), '#c8b8ff'); if (xp >= 100) st.k.decal({ sprite: SPR.ring, x: a.x, z: a.z, r: 1.8, color: '#c8b8ff', life: 0.6, hdr: 1.8 }); }
/** Aufstieg: schmale Lichtsäule, eine wachsende gravierte Rune, zwölf Goldplättchen steigen im Wirbel */
export function onLevel(st: Stage, a: Actor) {
  const k = st.k, { x, z } = a; k.pillar(x, z, 6.5, 0.42, '#ffe9b8', 0.9, 1.9); k.decal({ sprite: SPR.rune, x, z, r: 2.7, color: '#ffcf6a', life: 0.9, hdr: 1.6, from: 0.15 }); k.decal({ sprite: SPR.ring, x, z, r: 3.3, color: '#ffe2a0', life: 0.6, hdr: 1.6, from: 0.1 });
  for (let i = 0; i < 12; i++) st.later(i * 0.035, () => { const g = i * 1.7; k.debris({ shape: 'slab', n: 1, x: x + Math.sin(g) * 0.95, y: 0.3 + i * 0.09, z: z + Math.cos(g) * 0.95, dir: g + 1.5, spread: 0.2, speed: 0.9, up: [3.2, 4.2], gravity: 4.5, life: [0.9, 1.2], size: [0.08, 0.14], color: '#ffd65a', lo: '#8a5210', hdr: 1.25 }); });
  /* die Sonne geht auf und bleibt über dem Helden stehen, danach rieseln goldene Blätter */ k.emit({ sprite: SPR.sun, n: 1, x, y: 0.7, z, up: 6.4, drag: 2.6, life: 1.45, size: 1.15, grow: 1.7, rot: 0, color: '#ffc64a', color2: '#e08a2a', hdr: 1.6, keep: true }); k.emit({ sprite: SPR.leaf, n: 14, x, y: 3, z, r: 1.1, rim: true, speed: [0.3, 1], up: [-0.4, 0.8], gravity: 2, drag: 1.2, delay: [0.5, 0.9], life: [0.9, 1.3], size: [0.2, 0.34], color: '#ffd65a', color2: '#8a5210', hdr: 1.2, spin: 2.5, keep: true }); k.emit({ sprite: SPR.streak, n: 14, x, y: 0.4, z, r: 0.9, rim: true, up: [4, 8], drag: 1.5, life: [0.4, 0.8], size: [0.3, 0.6], stretch: 1.5, color: '#ffdf9a', hdr: 2, keep: true }); dust(k, x, z, 1, 10, 0.6); st.light(x, 2, z, '#ffd888', 34, 10, 0.9);
}
export function onBoon(st: Stage, a: Actor, id: string) { const k = st.k, c = ELEM[Boons.find(id)?.element ?? 'arcane']; k.decal({ sprite: SPR.rune, x: a.x, z: a.z, r: 2.6, color: c.main, life: 0.6, hdr: 1.6, from: 0.4 }); k.pillar(a.x, a.z, 5, 0.8, c.main, 0.7, 1.8); k.emit({ sprite: SPR.star, n: 1, x: a.x, y: 2.9, z: a.z, life: 0.5, size: 1.5, grow: 0.6, spin: 0, color: c.core, hdr: 2.6 }); motes(k, a.x, a.z, 1.4, 22, c.main); st.light(a.x, 2, a.z, c.main, 28, 9, 0.8); }

export function onInteract(st: Stage, kind: Ev<'interact'>['kind'], x: number, z: number) {
  const k = st.k; switch (kind) {
    case 'chest': k.pillar(x, z, 3.4, 0.6, TINT.gold, 0.9, 2); k.emit({ sprite: SPR.star, n: 7, x, y: 0.7, z, r: 0.4, speed: [0.5, 1.8], up: [2, 4], gravity: 6, life: [0.5, 0.9], size: [0.25, 0.5], color: TINT.gold, hdr: 2.4 }); st.light(x, 1, z, '#ffc860', 20, 7, 0.7); break;
    case 'shrine': k.decal({ sprite: SPR.rune, x, z, r: 2.6, color: TINT.moon, life: 1.6, hdr: 2, from: 0.5 }); k.pillar(x, z, 6, 1, TINT.moon, 1.1, 2); motes(k, x, z, 1.6, 18, TINT.moon); break;
    case 'cursed_shrine': case 'blood_altar': nova(st, 'shadow', x, z, 3.4, 1, true); k.decal({ sprite: SPR.rune, x, z, r: 2.6, color: TINT.eclipse, life: 0.6, hdr: 1.6, from: 0.5 }); break;
    case 'campfire': embers(k, x, z, 0.8, 18); k.emit({ sprite: SPR.flame, n: 7, x, y: 0.5, z, r: 0.35, up: [1, 2], life: [0.5, 0.9], size: [0.9, 1.5], grow: 0.6, color: ELEM.fire.main, color2: ELEM.fire.dark, hdr: 2.1 }); break;
    case 'breakable': dust(k, x, z, 0.5, 5, 0.55); chips(k, x, z, 0.8, 9, 4.5, '#8a6a4a'); break;
    case 'secret_wall': dust(k, x, z, 1.2, 14, 1); chips(k, x, z, 1.4, 14, 5); k.ctx.shake(x, z, 0.3); break;
    case 'lore': case 'lost_soul': motes(k, x, z, 0.7, 12, '#a8f0e0'); break; case 'resource': chips(k, x, z, 0.7, 7, 4, '#a8c8e8'); motes(k, x, z, 0.5, 7, '#cfe4ff'); break;
    case 'lever': case 'rune_plate': case 'sealed_gate': k.decal({ sprite: SPR.ring, x, z, r: 1.7, color: TINT.moon, life: 0.55, hdr: 2 }); motes(k, x, z, 0.8, 8, TINT.moon); break; case 'exit_portal': k.pillar(x, z, 6, 1.4, TINT.eclipse, 1, 2.1); k.decal({ sprite: SPR.ring, x, z, r: 3, color: TINT.eclipse, life: 0.7, hdr: 2 }); break;
  }
}
export function onGate(st: Stage, e: Ev<'gate'>) {
  const k = st.k, g = st.s?.state.gates.find((q) => q.id === e.gateId); if (!g) return; const n = Math.min(9, Math.max(2, Math.round(g.len / 1.3))), cx = Math.cos(g.rot), cz = -Math.sin(g.rot), el: Element = g.look === 'fire' ? 'fire' : g.look === 'veil' ? 'shadow' : 'physical';
  for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n - 0.5) * g.len, x = g.x + cx * t, z = g.z + cz * t; st.later(Math.abs(t) * 0.03, () => { dust(k, x, z, 0.4, 3, 0.7, g.look === 'thorns' ? '#5a7a4a' : TINT.dust); if (e.closed) chips(k, x, z, 0.5, 2, 4); if (el === 'fire') k.emit({ sprite: SPR.flame, n: 3, x, y: 0.6, z, r: 0.4, up: [1.4, 2.8], life: [0.4, 0.7], size: [0.9, 1.5], grow: 0.6, color: ELEM.fire.main, color2: ELEM.fire.dark, hdr: 2.1 }); else if (el === 'shadow') { k.pillar(x, z, 3, 0.5, TINT.eclipse, 0.6, 1.9); } else if (g.look === 'thorns') k.emit({ sprite: SPR.leaf, n: 3, x, y: 0.8, z, r: 0.4, speed: [0.5, 1.6], up: [1, 2.6], gravity: 6, life: [0.5, 0.8], size: [0.2, 0.36], color: '#6a8a4a', color2: '#3a4a2a', spin: 4 }); }); }
  if (e.closed) k.ctx.shake(g.x, g.z, 0.25);
}
export function onCleared(st: Stage, roomId: number) { const k = st.k, m = st.s?.map.rooms.find((r) => r.id === roomId), me = st.actor(st.s?.localId ?? 0); if (!m || !me) return; for (let i = 0; i < 2; i++) st.later(i * 0.15, () => k.decal({ sprite: SPR.ring, x: me.x, z: me.z, r: 7 + i * 3, color: i ? TINT.moon : '#ffe2a0', life: 1, hdr: 1.7 })); motes(k, me.x, me.z, 5, 26, '#ffe2a0'); k.ctx.flash('#ffe2a8', 0.07, 0.5); }
export function onPing(st: Stage, x: number, z: number) { const k = st.k, c = '#ffe08a'; k.pillar(x, z, 5, 0.35, c, 1.2, 2.2); st.repeat(3, 0.32, () => k.decal({ sprite: SPR.ring, x, z, r: 1.7, color: c, life: 0.6, hdr: 2.2 })); k.decal({ sprite: SPR.star, x, z, r: 0.9, color: c, life: 1.6, hdr: 2, from: 1.3 }); }
