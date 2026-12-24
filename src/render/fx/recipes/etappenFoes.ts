/**
 * Eigener Stoff für die übrigen Gegner der Etappen: Was der Kettenwurm schlägt, wirft Rost, was die Krabbe kneift, Muschelschalen.
 * Ergänzt die allgemeine Darstellung (casts.ts) mit wenigen Teilchen: beim Ausholen an der Waffe, beim Treffer entlang der wahren Fläche.
 * Rudel schlagen gleichzeitig zu, deshalb zeichnen höchstens vier Gegner je Fünftelsekunde.
 */
import type { AbilityDef } from '../../../contracts/defs';
import type { Actor } from '../../../contracts/sim';
import { SPR, type FxKit } from '../types';
import { bits, cloud, drops, EIS, EISEN, flakes, GRUS, HOLZ, KOHLE, NASS, rift, SCHNEE, shreds, sparks, STAUB, STEIN, STROH, surge, WACHS, type Tone } from './doors';
import { GISCHT, MUSCHEL, NEBEL, SCHLICK } from './sea';
import { GLAS, LEINEN, PELZ, ROST, SAFT, TUCH } from './hunts';
import { ERDE } from './under';
import { FROST_FOES } from './frost';
import { hasGesture } from './morningFoes';
import { tall, type Stage } from './util';

const sin = Math.sin, cos = Math.cos;
type Kind = 'bits' | 'shreds' | 'flakes' | 'drops' | 'sparks' | 'cloud';
interface Matter { kind: Kind; tone: Tone; air: Tone; /** Größe der Stücke */ size?: number; /** Farbe der Ringe, wenn die Fähigkeit keine Fläche ankündigt */ call?: string }
const FALTER: Tone = ['#d8cfa8', '#7a6e4c'], OEL: Tone = ['#4a3e60', '#120e1c'], FEDER: Tone = ['#f0f0ea', '#8a92a0'], SAND: Tone = ['#ecd6a4', '#9a7a4c'];
const m = (kind: Kind, tone: Tone, air: Tone = STAUB, size = 0.16, call = '#f0dfb8'): Matter => ({ kind, tone, air, size, call });
export const FOE_MATTER: Record<string, Matter> = {
  // Winterburg (auch hinter den vereisten Türen); Auftauchen und Eistreffer stehen in frost.ts
  rime_walker: m('bits', EIS, SCHNEE), ice_hound: m('bits', SCHNEE, SCHNEE, 0.12, '#dff2ff'), snow_lurker: m('bits', SCHNEE, SCHNEE), crown_archer: m('flakes', EIS, SCHNEE, 0.16, '#dff2ff'), frost_weaver: m('flakes', EIS, SCHNEE, 0.14, '#dff2ff'), warmth_thief: m('sparks', KOHLE, SCHNEE), glacier: m('bits', EIS, SCHNEE, 0.28),
  // Himmelskette
  link_crawler: m('sparks', ROST, GRUS), link_mender: m('sparks', EISEN, GRUS, 0.16, '#ffb45a'),
  // Land im Morgen
  veil_walker: m('flakes', LEINEN, STAUB, 0.22), shutter_guard: m('shreds', HOLZ, STAUB, 0.26), night_moth: m('cloud', FALTER, FALTER), candle_snuffer: m('drops', WACHS, STAUB), bell_footman: m('sparks', EISEN, STAUB, 0.16, '#ffd58a'), scarecrow: m('shreds', STROH, STAUB, 0.24),
  // Unterstadt
  cellar_dweller: m('bits', ERDE, STAUB, 0.12), wall_listener: m('flakes', EISEN, STAUB, 0.14, '#ffd58a'), tunnel_digger: m('bits', ERDE, ERDE, 0.2), bell_bearer: m('sparks', EISEN, STAUB, 0.16, '#ffd58a'), cave_bat: m('cloud', ['#6a5a6c', '#2a2030'], STAUB), beam_carrier: m('shreds', HOLZ, STAUB, 0.32),
  // Jagdbrett
  sol_pike: m('sparks', EISEN), sol_shield: m('bits', STEIN, STAUB, 0.18), sol_crossbow: m('shreds', HOLZ, STAUB, 0.14), sol_drum: m('flakes', LEINEN, STAUB, 0.14), sol_medic: m('flakes', LEINEN, STAUB, 0.18, '#d8ff9a'), sol_hook: m('sparks', ROST), sol_sapper: m('bits', ERDE, STAUB, 0.22), war_hound: m('flakes', PELZ, STAUB, 0.12),
  // Nebelmeer
  wreck_sailor: m('drops', NASS, GISCHT, 0.2), shell_crab: m('flakes', MUSCHEL, GISCHT, 0.2), storm_gull: m('flakes', FEDER, GISCHT, 0.18, '#eef6f4'), anchor_hauler: m('bits', SCHLICK, GISCHT, 0.24), fog_singer: m('cloud', NEBEL, NEBEL, 0.16, '#cfe8ea'), lure_fisher: m('drops', NASS, NEBEL, 0.18, '#bfe8d8'), creek_eel: m('drops', SCHLICK, GISCHT, 0.24),
  // Aufgestelltes: erscheint im eigenen Stoff
  boat_hull: m('shreds', HOLZ, GISCHT, 0.26), war_banner: m('flakes', TUCH, STAUB, 0.22), tonic_flask: m('drops', SAFT, STAUB, 0.14),
  // Leuchtturm am Wüstenmeer
  dune_walker: m('cloud', SAND, SAND), sand_jackal: m('bits', SAND, SAND, 0.12), glass_beetle: m('flakes', GLAS, SAND, 0.18, '#dfe9fb'), mirror_bearer: m('flakes', GLAS, SAND, 0.18, '#ffe2a0'), lamp_moth: m('cloud', FALTER, SAND, 0.16, '#ffe2a0'), oil_carrier: m('drops', OEL, SAND, 0.22), tomb_guard: m('bits', STEIN, SAND, 0.26),
};
/** n Stücke in Richtung `dir`, Tempo `v` */
const toss = (k: FxKit, o: Matter, x: number, y: number, z: number, n: number, dir: number, v: number) => {
  const p = { y, dir, spread: 0.5, speed: v, up: v * 0.7, r: 0.2 }, s = o.size ?? 0.16;
  if (o.kind === 'sparks') { sparks(k, x, y, z, n + 1, v + 1, { dir, spread: 0.5, up: 3 }); if (n > 1) flakes(k, x, z, 1, 0.1, o.tone, p); } else if (o.kind === 'cloud') cloud(k, x, z, n, 0.6, o.tone, p); else if (o.kind === 'drops') drops(k, x, z, n, s, p, o.tone); else (o.kind === 'flakes' ? flakes : o.kind === 'shreds' ? shreds : bits)(k, x, z, n, s, o.tone, p);
};
let since = -1, drawn = 0;
/** höchstens vier je Fünftelsekunde */
const room = (t: number) => { if (t < since || t - since > 0.2) { since = t; drawn = 0; } return drawn++ < 4; };

export function foeCast(st: Stage, a: Actor, d: AbilityDef, phase: 'windup' | 'active'): void {
  const o = FOE_MATTER[a.defId]; if (!o || hasGesture(d.id) || !room(st.time)) return;
  const k = st.k, t = a.action?.t ?? 0, aim = a.action?.aim ?? a.facing;
  if (phase === 'windup') {
    const w = a.action?.windup ?? d.windup; if (w < 0.4) return; const on = st.during(a);
    st.beats(on, t + w * 0.15, t + w * 0.9, Math.max(0.12, w / 6), (b) => { const p = st.socket(b, 'weaponTip'); toss(k, o, p.x, Math.max(0.3, p.y), p.z, 1, b.facing + Math.PI, 1.2); });
    if (w >= 0.55) st.at(on, t + w * 0.4, (b) => { const f = b.facing, x = b.x - sin(f) * 0.5, z = b.z - cos(f) * 0.5; cloud(k, x, z, 2, 0.5, o.air, { dir: f + Math.PI, speed: 2.2 }); });
    if (d.telegraph === null && w >= 0.6) for (const u of [0.08, 0.38, 0.66]) st.at(on, t + w * u, (b) => { k.decal({ sprite: SPR.ring, x: b.x, z: b.z, r: 0.9, color: o.call ?? '#f0dfb8', life: 0.5, from: 2.4, form: 0, alpha: 0.85 }); const h = st.socket(b, 'head'); k.emit({ sprite: SPR.ring, n: 1, x: h.x, y: Math.max(h.y, tall(b) * 0.9), z: h.z, life: 0.32, size: 0.35, grow: 2.4, color: o.call ?? '#f0dfb8', hdr: 1.1, alpha: 0.7, keep: true }); });
    return;
  }
  const hit = d.hits?.[0], s = hit?.shape;
  if (!s || !hit) { const p = st.socket(a, 'hand'); toss(k, o, p.x, Math.max(0.5, p.y), p.z, 3, aim, 4); return; }
  st.at(st.during(a), t + hit.at, (b) => { const q = b.action?.aim ?? aim; if (s.k === 'cone') for (let i = 0; i < 4; i++) { const g = q + ((i + 0.5) / 4 - 0.5) * s.arc, r = s.r * 0.8; toss(k, o, b.x + sin(g) * r, 0.8, b.z + cos(g) * r, 1, g + 0.7, 4); }
    else if (s.k === 'rect') for (let i = 0; i < 3; i++) { const r = s.l * (0.4 + i * 0.27); toss(k, o, b.x + sin(q) * r, 0.7, b.z + cos(q) * r, 1 + (i >> 1), q + (i % 2 ? 0.6 : -0.6), 4); }
    else { const x = b.x + sin(q) * (s.k === 'circle' ? s.offset ?? 0 : 0), z = b.z + cos(q) * (s.k === 'circle' ? s.offset ?? 0 : 0); for (let i = 0; i < 5; i++) { const g = i * 1.257; toss(k, o, x + sin(g) * s.r * 0.6, 0.4, z + cos(g) * s.r * 0.6, 1, g, 4); } cloud(k, x, z, 3, 0.8, o.air, { speed: 3 }); } });
}
/** Auftauchen: Er steigt aus dem Stoff seines Ortes (Wasser, Erde, Sand), nicht aus Schatten. true = die allgemeine Darstellung entfällt */
export function foeRise(st: Stage, a: Actor): boolean {
  const o = FOE_MATTER[a.defId]; if (!o || a.team === 'heroes' || FROST_FOES.has(a.defId)) return false; const k = st.k, r = a.radius + 0.7, p = Math.sqrt(a.scale), wet = o.air === GISCHT || o.air === NEBEL;
  k.decal({ sprite: SPR.splat, x: a.x, z: a.z, r: r * 1.15, color: wet ? '#5f8f9c' : '#3a2f2c', life: 1.1, alpha: 0.55, from: 0.15 }); cloud(k, a.x, a.z, 7, 0.8 * p, o.air, { r, speed: 2.4, up: 1.2 }); if (wet) drops(k, a.x, a.z, 9, 0.22, { r: r * 0.6, speed: 3, up: 5 }); else rift(k, a.x, a.z, r, 1.2, 4);
  if (st.room(a.x, a.z, 0.2, 5)) { surge(st, a.x, a.z, r * 0.6, 6, 0.7 * p, 2.6, wet ? 'water' : o.air === GRUS ? 'grit' : 'dust', 0.4); for (let i = 0; i < 5; i++) { const g = i * 1.257; toss(k, o, a.x + sin(g) * r * 0.5, 0.4, a.z + cos(g) * r * 0.5, 1, g, 3); } } return true;
}
