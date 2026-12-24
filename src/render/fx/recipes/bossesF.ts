/**
 * Die neunzehn Bosse der Etappen, die noch keine eigenen Rezepte hatten: elf Hauptleute, zwei Schmiede, vier vom Nebelmeer, zwei aus der Unterstadt.
 * Angriffe stehen in etappenA.ts und etappenB.ts. Hier: Auftritt, Wandlung, Taumeln, Schritt, Ende und was sie im Kampf von selbst verlieren.
 */
import type { GameSession } from '../../../contracts/app';
import type { Actor, SimEvent } from '../../../contracts/sim';
import { Abilities } from '../../../sim/registry';
import type { BossShapes } from '../bossShapes';
import { SPR } from '../types';
import { alive, arrive, crash, molt, reel, type Self } from './bossScenes';
import { bits, cloud, drops, EISEN, fire, flakes, GRUS, HOLZ, peal, SCHNEE, shreds, sparks, STAUB, STEIN, surge, upheave } from './doors';
import { closing, fwd, GOLD, tip, type CastFx, type Cx } from './bossCraft';
import { CAST_A, OWN_SLAM, PUTZ, SAMT } from './etappenA';
import { CAST_B } from './etappenB';
import { breath, glint } from './frost';
import { ASTE, GLAS, KAESE, LEDER, LEINEN, PELZ, PULVER, ROST, SAFT, smash as shatter, TUCH } from './hunts';
import { GISCHT, mist, MUSCHEL, NEBEL, splash, TANG } from './sea';
import { PAPIER } from './under';
import { hidden } from './status';
import { Pace, tall, type Stage } from './util';

const sin = Math.sin, cos = Math.cos;
export const CAST_F: Record<string, CastFx> = { ...CAST_A, ...CAST_B };
/** Hauptleute stehen auf offener Karte: ihre Szenen fallen etwas kleiner aus als die am Ende einer Etappe */
const self = (tone: Self['tone'], pal: Self['pal'], wave: Self['wave'], light: string, shell: Self['shell'], mark: string, foot = tone): Self => ({ tone, pal, wave, light, shell, foot, mark });
const SELF: Record<string, Self> = {
  town_crier: self(STAUB, 'dust', 'gold', GOLD, PAPIER, '#2a2230'), councilman: self(STAUB, 'dust', 'gold', '#ffd9a0', SAMT, '#2a2230'),
  net_master: self(GISCHT, 'water', 'water', '#cfeef0', TANG, '#2d5f68'), fog_ringer: self(NEBEL, 'snow', 'brass', GOLD, MUSCHEL, '#3f4a50'), wreck_bosun: self(GISCHT, 'water', 'dust', '#ffe2b0', HOLZ, '#2a1a14'), fleet_captain: self(NEBEL, 'snow', 'smoke', '#cfe8ea', LEINEN, '#2d4650'),
  chain_daughter: self(GRUS, 'grit', 'grit', '#ffb45a', EISEN, '#1d181c'), chain_father: self(GRUS, 'grit', 'grit', '#ffb45a', EISEN, '#1d181c'),
  cap_powder: self(PULVER, 'soot', 'soot', '#ffb45a', HOLZ, '#17131f'), cap_chainer: self(STAUB, 'dust', 'rust', '#ffcf9a', ROST, '#40241c'), cap_watcher: self(STAUB, 'dust', 'dust', '#fff2cc', ASTE, '#2a2230'), cap_twins: self(GLAS, 'dust', 'dust', '#e0e8fc', TUCH, '#2a2a40', STAUB),
  cap_quarter: self(SCHNEE, 'snow', 'snow', '#ffe0b0', PELZ, '#5a66a0'), cap_houndmaster: self(STAUB, 'dust', 'dust', '#ffe6b8', LEDER, '#2a1a14'), cap_drummer: self(STAUB, 'dust', 'dust', '#f0dfb8', LEINEN, '#2a1a14'), cap_ferryman: self(GISCHT, 'water', 'water', '#cfe6ee', HOLZ, '#2d5f78'),
  cap_banner: self(STAUB, 'dust', 'gold', GOLD, TUCH, '#2a2230'), cap_shield: self(STAUB, 'dust', 'dust', '#cfdcf4', HOLZ, '#2a1a14'), cap_surgeon: self(STAUB, 'dust', 'dust', '#eaffc4', LEINEN, '#2a2230'),
};
export const BOSSES_F: ReadonlySet<string> = new Set(Object.keys(SELF));
/** leichte Füße: kein Beben */
const LIGHT: ReadonlySet<string> = new Set(['cap_powder', 'cap_surgeon', 'cap_twins', 'cap_watcher', 'cap_houndmaster']);
const size = (id: string) => (id.startsWith('cap_') ? 0.8 : 1);
type Ev<T extends SimEvent['type']> = Extract<SimEvent, { type: T }>;

export function createBossesF(st: Stage, f: BossShapes) {
  const k = st.k, pace = new Pace(); let down = '', side = 1;
  const mine = (a: Actor | undefined | null): a is Actor => !!a && BOSSES_F.has(a.defId), cx = (a: Actor): Cx => ({ st, k, f, a, aim: a.action?.aim ?? a.facing, on: st.during(a), t: a.action?.t ?? 0 });
  /** n Schläge im Abstand `gap` ab `t0`, solange er lebt */
  const times = (a: Actor, n: number, t0: number, gap: number, fn: (b: Actor, i: number) => void) => { for (let i = 0; i < n; i++) alive(st, a, t0 + i * gap, (b) => fn(b, i)); };
  const around = (a: { x: number; z: number }, n: number, r: number, fn: (x: number, z: number, q: number, i: number) => void) => { for (let i = 0; i < n; i++) { const q = (i / n) * Math.PI * 2 + 0.3; fn(a.x + sin(q) * r, a.z + cos(q) * r, q, i); } };
  const beat = (b: Actor, i: number, color: string) => { const p = fwd(b, b.facing, 0.8); k.emit({ sprite: SPR.ring, n: 1, x: p.x, y: tall(b) * 0.5, z: p.z, life: 0.3, size: 0.6, grow: 3.4, color, hdr: 1.1, keep: true }); k.decal({ sprite: SPR.ring, x: b.x, z: b.z, r: 2 + i * 0.8, color, life: 0.4, from: 0.4, form: 0 }); k.ctx.shake(b.x, b.z, 0.06 + i * 0.03); };
  const strike = (b: Actor, i: number) => { const p = tip(st, b), q = fwd(b, b.facing + (i % 2 ? 0.8 : -0.8), 2.4); k.emit({ sprite: SPR.ring, n: 1, ...p, life: 0.34, size: 0.6, grow: 3.6, color: '#ffc98a', hdr: 1.3, keep: true }); sparks(k, q.x, 0.3, q.z, 12, 8); k.ctx.shake(b.x, b.z, 0.12); };

  /** Handgriff vor dem Auftritt, je Boss eigen; danach stampft er auf (`arrive`) */
  const opening: Record<string, (a: Actor) => void> = {
    town_crier: (a) => times(a, 3, 0.2, 0.4, (b, i) => { const p = tip(st, b); peal(k, b.x, p.y, b.z, 3 + i * 1.4, 2); flakes(k, b.x, b.z, 5, 0.3, PAPIER, { y: 1.6, speed: 4, up: 6 }); }),
    councilman: (a) => { times(a, 3, 0.2, 0.36, (b, i) => { const p = fwd(b, b.facing, 1.5); sparks(k, p.x, 0.4, p.z, 5, 5); shreds(k, p.x, p.z, 4, 0.22, HOLZ); peal(k, p.x, 0.8, p.z, 2.4 + i, 1); k.ctx.shake(p.x, p.z, 0.12 + i * 0.05); }); alive(st, a, 1.1, (b) => flakes(k, b.x, b.z, 12, 0.3, PAPIER, { y: 1.4, speed: 4, up: 7 })); },
    net_master: (a) => times(a, 5, 0.15, 0.24, (b, i) => { const q = b.facing - 1.2 + i * 0.6, p = fwd(b, q, 2.4); splash(k, p.x, p.z, 7, 0.8, 0.4); flakes(k, p.x, p.z, 2, 0.18, TANG, { up: 5 }); f.add({ form: 'arc', x: b.x, y: tall(b), z: b.z, w: 2.6, life: 0.3, pal: 'linen', on: 'flat', dir: q, a: -1.2, b: 1.2 }); }),
    fog_ringer: (a) => { times(a, 10, 0.05, 0.12, (b, i) => { const q = i * 2.2, r = 4 - i * 0.26; mist(k, b.x + sin(q) * r, b.z + cos(q) * r, 2, 0.3, 1.3); }); times(a, 2, 0.5, 0.6, (b, i) => peal(k, b.x, tall(b) * 0.8, b.z, 4 + i * 2.5, 3)); },
    wreck_bosun: (a) => times(a, 4, 0.2, 0.32, (b, i) => { const p = fwd(b, b.facing + (i % 2 ? 0.8 : -0.8), 2.2); upheave(st, 'plank', p.x, p.z, 0.7, 4, 0.8, 0.8); shreds(k, p.x, p.z, 6, 0.32, HOLZ, { up: 6 }); splash(k, p.x, p.z, 5, 0.7, 0.3); k.ctx.shake(p.x, p.z, 0.14); }),
    /** der Nebel zieht sich zusammen, reißt auf, die Klinge blitzt */
    fleet_captain: (a) => { times(a, 12, 0, 0.09, (b, i) => { const q = i * 2.3, r = 4.4 - i * 0.28; cloud(k, b.x + sin(q) * r, b.z + cos(q) * r, 2, 1.4, NEBEL, { dir: q + 2, speed: 4 }); }); alive(st, a, 1.15, (b) => { const p = tip(st, b); glint(k, p.x, p.y, p.z, 2.8, '#f4fbff'); around(b, 8, 1.2, (x, z, q) => k.lance(x, 0.9, z, q, 3.4, 0.2, '#e6f2f4', 0.24, 1.4)); }); },
    chain_daughter: (a) => times(a, 4, 0.2, 0.32, strike), chain_father: (a) => { times(a, 3, 0.2, 0.44, strike); alive(st, a, 1.2, (b) => around(b, 6, 2.4, (x, z, q) => k.forms.solid({ kind: 'link', x, z, y: 0.7, yaw: q, s: 0.44, life: 1.1, rise: 0.25 }))); },
    cap_powder: (a) => times(a, 5, 0.15, 0.25, (b, i) => { const p = fwd(b, i * 2.4, 2); k.forms.solid({ kind: 'cracker', x: p.x, z: p.z, y: 0.3, yaw: i, s: 1, life: 0.4, rise: 0.05 }); sparks(k, p.x, 0.4, p.z, 12, 7); cloud(k, p.x, p.z, 3, 0.8, PULVER, { speed: 3 }); }),
    cap_chainer: (a) => times(a, 4, 0.15, 0.32, (b, i) => { f.add({ form: 'arc', x: b.x, y: tall(b), z: b.z, w: 2.6 + i * 0.3, life: 0.4, pal: 'rust', on: 'flat', dir: b.facing + i * 1.6, a: -1.6, b: 1.6 }); const p = fwd(b, b.facing + i * 1.6, 2.4); sparks(k, p.x, 0.3, p.z, 8, 6); flakes(k, p.x, p.z, 3, 0.16, ROST); }),
    cap_watcher: (a) => { times(a, 6, 0.1, 0.14, (b) => { const p = tip(st, b); k.emit({ sprite: SPR.ring, n: 1, ...p, life: 0.2, size: 0.7, grow: 0.5, color: '#d8dcea', hdr: 1.2, keep: true }); }); alive(st, a, 1.05, (b) => { const p = tip(st, b); glint(k, p.x, p.y, p.z, 2.4, '#fff2cc'); }); },
    cap_twins: (a) => { times(a, 6, 0.1, 0.16, (b, i) => { const q = i * 1.05, p = fwd(b, q, 1.9); k.forms.solid({ kind: 'mirror', x: p.x, z: p.z, yaw: q, s: 1, sy: 1.5, life: 1.2 - i * 0.12, rise: 0.1 }); k.emit({ sprite: SPR.star, n: 1, x: p.x, y: 1.6, z: p.z, life: 0.24, size: 1.1, grow: 0.5, spin: 0, color: '#f0f5ff', hdr: 2.1, keep: true }); }); alive(st, a, 1.5, (b) => shatter(k, b.x, b.z, 16, 7, 1.4)); },
    cap_quarter: (a) => { times(a, 3, 0.2, 0.42, (b) => { breath(st, b, 2.4); flakes(k, b.x, b.z, 4, 0.2, PELZ, { y: 1.4, speed: 3 }); const p = tip(st, b); sparks(k, p.x, p.y, p.z, 5, 3); }); alive(st, a, 1.1, (b) => bits(k, b.x, b.z, 7, 0.2, KAESE, { y: 1.4, up: 6 })); },
    cap_houndmaster: (a) => times(a, 3, 0.25, 0.4, (b, i) => { const d = b.facing + (i - 1) * 0.9, p = fwd(b, d, 3); k.lance(b.x, 1.2, b.z, d, 3, 0.14, '#c9a06c', 0.24, 1.2); glint(k, p.x, 1, p.z, 1.3, '#fff2d8'); cloud(k, p.x, p.z, 3, 0.7, STAUB); }),
    cap_drummer: (a) => times(a, 7, 0.1, 0.19, (b, i) => beat(b, i * 0.6, '#f0dfb8')), cap_ferryman: (a) => times(a, 4, 0.2, 0.3, (b, i) => { const p = fwd(b, b.facing - 0.9 + i * 0.6, 2.3); splash(k, p.x, p.z, 9, 1, 0.4); k.forms.add({ kind: 'crest', x: p.x, z: p.z, w: 2, h: 1.1, yaw: b.facing, pal: 'water', life: 0.45, rise: 0.07 }); }),
    cap_banner: (a) => { times(a, 6, 0.1, 0.18, (b, i) => { const p = tip(st, b); k.forms.add({ kind: 'banner', x: p.x, z: p.z, y: Math.max(1.4, p.y - 0.4), w: 3, h: 0.9, yaw: b.facing + 1.2 + i * 0.3, pal: 'dust', life: 0.5, rise: 0.08, vx: 2, vz: 1, alpha: 0.7 }); }); alive(st, a, 1.1, (b) => { const p = tip(st, b); glint(k, p.x, p.y, p.z, 2.2, '#f6dc9a'); flakes(k, b.x, b.z, 8, 0.14, ['#e0b45a', '#7a4a12'], { y: 2.4, speed: 3, up: 4 }); }); },
    cap_shield: (a) => times(a, 3, 0.2, 0.42, (b, i) => { const p = fwd(b, b.facing, 1.1); sparks(k, p.x, 1, p.z, 8, 6); shreds(k, p.x, p.z, 4, 0.24, HOLZ, { y: 1 }); bits(k, p.x, p.z, 5, 0.16, STEIN); k.ctx.shake(p.x, p.z, 0.14 + i * 0.05); }),
    cap_surgeon: (a) => { times(a, 4, 0.15, 0.24, (b, i) => { const p = tip(st, b); k.emit({ sprite: SPR.star, n: 1, ...p, life: 0.22, size: 1 + i * 0.2, grow: 0.4, spin: 0, color: '#eef4ff', hdr: 2.1, keep: true }); }); alive(st, a, 1.1, (b) => { const h = st.socket(b, 'hand'), x = h.x, y = h.y, z = h.z; drops(k, x, z, 10, 0.16, { y, speed: 2, up: 5 }, SAFT); flakes(k, b.x, b.z, 7, 0.22, LEINEN, { y: 1.4, speed: 3 }); }); },
  };
  /** Womit der Ort bei der Wandlung antwortet */
  const burst: Record<string, (b: Actor) => void> = {
    town_crier: (b) => { peal(k, b.x, 2.2, b.z, 8, 4); flakes(k, b.x, b.z, 20, 0.34, PAPIER, { y: 1.6, r: 1, speed: 7, up: 9 }); bits(k, b.x, b.z, 16, 0.2, PUTZ, { y: 6, r: 5, speed: 0.5, up: 0 }); }, councilman: (b) => { upheave(st, 'slab', b.x, b.z, 2, 10, 1, 1.3); flakes(k, b.x, b.z, 22, 0.32, PAPIER, { y: 1.4, r: 1, speed: 7, up: 9 }); sparks(k, b.x, 1.4, b.z, 16, 8); },
    net_master: (b) => { around(b, 7, 2.4, (x, z, _q, i) => k.forms.add({ kind: 'column', x, z, w: 1.4, h: 2.8, pal: 'water', life: 0.75, delay: i * 0.03, rise: 0.1 })); drops(k, b.x, b.z, 26, 0.36, { r: 1.2, speed: 7, up: 10 }); flakes(k, b.x, b.z, 12, 0.24, TANG, { up: 8, speed: 5 }); }, fog_ringer: (b) => { peal(k, b.x, 2.4, b.z, 9, 4); mist(k, b.x, b.z, 18, 2.4, 1.6); flakes(k, b.x, b.z, 14, 0.26, MUSCHEL, { y: 1.8, speed: 7, up: 8 }); },
    wreck_bosun: (b) => { upheave(st, 'plank', b.x, b.z, 2.2, 13, 1.2, 1.4); shreds(k, b.x, b.z, 22, 0.5, HOLZ, { y: 1, speed: 8, up: 9 }); around(b, 5, 3, (x, z) => splash(k, x, z, 7, 1.1, 0.4)); }, fleet_captain: (b) => { mist(k, b.x, b.z, 20, 2.6, 1.7); around(b, 10, 1.4, (x, z, q) => k.lance(x, 0.8, z, q, 4.6, 0.26, '#e6f2f4', 0.28, 1.5)); around(b, 6, 3.2, (x, z) => splash(k, x, z, 6, 1, 0.4)); },
    cap_powder: (b) => { around(b, 6, 2.6, (x, z, _q, i) => st.later(i * 0.06, () => { fire(k, x, 0.5, z, 5, 1.1, { r: 0.4, up: 4 }); sparks(k, x, 0.5, z, 12, 9, { up: 8 }); cloud(k, x, z, 3, 1.1, PULVER, { up: 2 }); k.ctx.shake(x, z, 0.12); })); }, cap_chainer: (b) => around(b, 9, 2.2, (x, z, q) => { k.forms.solid({ kind: 'ring', x, z, y: 0.8, yaw: q, tilt: 0.5, s: 1.6, life: 0.9, rise: 0.12 }); sparks(k, x, 0.8, z, 4, 7); }),
    cap_watcher: (b) => { upheave(st, 'slab', b.x, b.z, 1.8, 7, 0.8, 1.1); shreds(k, b.x, b.z, 18, 0.28, ASTE, { y: 1.2, speed: 6, up: 8 }); }, cap_twins: (b) => { shatter(k, b.x, b.z, 26, 10, 1.6); around(b, 8, 2, (x, z, q) => k.forms.solid({ kind: 'mirror', x, z, yaw: q, tilt: 0.7, from: 0, s: 1.1, sy: 1.5, life: 0.7, rise: 0.06 })); },
    cap_quarter: (b) => { flakes(k, b.x, b.z, 22, 0.32, PELZ, { y: 1.4, r: 1, speed: 6, up: 7 }); breath(st, b, 3); surge(st, b.x, b.z, 2.8, 12, 1.1, 5, 'snow', 0.6); }, cap_houndmaster: (b) => { shreds(k, b.x, b.z, 14, 0.26, LEDER, { y: 1.4, speed: 6, up: 6 }); around(b, 6, 0.8, (x, z, q) => k.lance(x, 1.1, z, q, 3.2, 0.14, '#c9a06c', 0.26, 1.2)); },
    cap_drummer: (b) => times(b, 4, 0, 0.12, (q, i) => beat(q, i * 1.4, '#ffe2a0')), cap_ferryman: (b) => { around(b, 6, 2.6, (x, z, _q, i) => k.forms.add({ kind: 'column', x, z, w: 1.3, h: 2.4, pal: 'water', life: 0.7, delay: i * 0.03, rise: 0.1 })); drops(k, b.x, b.z, 22, 0.34, { r: 1, speed: 6, up: 9 }); },
    cap_banner: (b) => { flakes(k, b.x, b.z, 20, 0.34, TUCH, { y: 2, r: 1, speed: 6, up: 7 }); flakes(k, b.x, b.z, 10, 0.14, ['#e0b45a', '#7a4a12'], { y: 2, speed: 6, up: 8 }); }, cap_shield: (b) => { shreds(k, b.x, b.z, 22, 0.44, HOLZ, { y: 1.2, speed: 7, up: 8 }); flakes(k, b.x, b.z, 8, 0.24, EISEN, { y: 1.2, speed: 7, up: 6 }); upheave(st, 'slab', b.x, b.z, 1.9, 8, 0.9, 1.2); },
    cap_surgeon: (b) => { drops(k, b.x, b.z, 22, 0.26, { y: 1.4, speed: 6, up: 8 }, SAFT); flakes(k, b.x, b.z, 16, 0.26, LEINEN, { y: 1.4, speed: 5, up: 7 }); },
  };
  /** Was am Ende von ihm bleibt */
  const farewell: Record<string, (x: number, z: number) => void> = {
    town_crier: (x, z) => { peal(k, x, 1, z, 5, 2); st.repeat(10, 0.2, (i) => flakes(k, x + sin(i * 2.4) * 2.6, z + cos(i * 2.4) * 2.6, 1, 0.34, PAPIER, { y: 4, speed: 0.8, up: 0 })); }, councilman: (x, z) => { k.forms.solid({ kind: 'gavel', x: x + 1.3, z: z + 0.6, y: 0.1, yaw: 0.9, tilt: 1.35, s: 0.5, life: 3.2, rise: 0.12 }); k.forms.solid({ kind: 'keys', x: x - 1.1, z: z + 0.9, y: 0.1, yaw: 2, tilt: 1.3, s: 0.7, life: 3.2, rise: 0.12 }); flakes(k, x, z, 20, 0.32, PAPIER, { y: 2, speed: 4, up: 7 }); },
    net_master: (x, z) => { splash(k, x, z, 20, 1.2, 1); around({ x, z }, 5, 1.8, (px, pz, q) => k.forms.solid({ kind: 'weight', x: px, z: pz, yaw: q, s: 0.5, life: 3, rise: 0.1 })); flakes(k, x, z, 12, 0.22, TANG, { up: 6 }); }, fog_ringer: (x, z) => { for (let i = 0; i < 3; i++) st.later(0.4 + i * 0.8, () => peal(k, x, 2, z, 6 + i * 3, 2, '#ffe2a8')); st.repeat(9, 0.12, (i) => cloud(k, x + sin(i * 2.4) * 2, z + cos(i * 2.4) * 2, 2, 1.3, NEBEL, { dir: i * 2.4, speed: 5, life: 1 })); },
    wreck_bosun: (x, z) => { upheave(st, 'plank', x, z, 1.6, 8, 1, 2.2); shreds(k, x, z, 16, 0.44, HOLZ, { y: 1, up: 7 }); splash(k, x, z, 14, 1.1, 1); }, fleet_captain: (x, z) => { st.repeat(14, 0.12, (i) => cloud(k, x + sin(i * 2.4) * (1 + i * 0.3), z + cos(i * 2.4) * (1 + i * 0.3), 2, 1.5, NEBEL, { dir: i * 2.4, speed: 6, life: 1.1 })); st.later(1, () => { k.pillar(x, z, 9, 1, '#ffe6b0', 1.5, 1.4); }); },
    chain_daughter: (x, z) => { sparks(k, x, 1.4, z, 24, 7, { up: 7, spread: 3.14 }); around({ x, z }, 5, 1.3, (px, pz, q) => k.forms.solid({ kind: 'chainbit', x: px, z: pz, y: 0.08, yaw: q * 1.4, s: 1.4, life: 3.2, rise: 0.1 })); }, chain_father: (x, z) => { sparks(k, x, 1.6, z, 30, 8, { up: 8, spread: 3.14 }); around({ x, z }, 6, 1.6, (px, pz, q) => k.forms.solid({ kind: 'link', x: px, z: pz, y: 0.2, yaw: q, tilt: 1.3, s: 0.42, life: 3.2, rise: 0.12 })); },
    cap_powder: (x, z) => { cloud(k, x, z, 14, 1.4, PULVER, { speed: 3, up: 3 }); st.repeat(5, 0.18, (i) => sparks(k, x + sin(i * 2) * 1.4, 0.4, z + cos(i * 2) * 1.4, 9, 6)); }, cap_chainer: (x, z) => around({ x, z }, 7, 1.4, (px, pz, q) => { k.forms.solid({ kind: 'chainbit', x: px, z: pz, y: 0.08, yaw: q * 1.4, s: 1.6, life: 3, rise: 0.1 }); sparks(k, px, 0.3, pz, 3, 4); }),
    cap_watcher: (x, z) => { around({ x, z }, 5, 1.2, (px, pz, q) => k.forms.solid({ kind: 'quarrel', x: px, z: pz, y: 0.1, yaw: q * 2, s: 1.2, life: 3, rise: 0.1 })); shreds(k, x, z, 10, 0.24, ASTE); }, cap_twins: (x, z) => { shatter(k, x, z, 24, 7, 1.4); st.repeat(6, 0.2, (i) => k.emit({ sprite: SPR.star, n: 1, x: x + sin(i * 2) * 1.6, y: 0.3, z: z + cos(i * 2) * 1.6, life: 0.3, size: 0.8, grow: 0.4, spin: 0, color: '#f0f5ff', hdr: 2 })); },
    cap_quarter: (x, z) => { flakes(k, x, z, 18, 0.3, PELZ, { y: 1.4, speed: 4, up: 5 }); bits(k, x, z, 10, 0.24, KAESE, { y: 1.2, speed: 4, up: 5 }); }, cap_houndmaster: (x, z) => { shreds(k, x, z, 12, 0.24, LEDER); cloud(k, x, z, 8, 1, STAUB); },
    cap_drummer: (x, z) => { for (let i = 0; i < 3; i++) st.later(0.3 + i * (0.3 + i * 0.12), () => { k.decal({ sprite: SPR.ring, x, z, r: 4 - i, color: '#f0dfb8', life: 0.5, from: 0.3, form: 0 }); k.ctx.shake(x, z, 0.12 - i * 0.03); }); k.forms.solid({ kind: 'mallet', x: x + 1.2, z, y: 0.1, yaw: 1, s: 1.3, life: 3, rise: 0.12 }); }, cap_ferryman: (x, z) => { splash(k, x, z, 20, 1.2, 1); shreds(k, x, z, 10, 0.34, HOLZ); },
    cap_banner: (x, z) => { flakes(k, x, z, 22, 0.34, TUCH, { y: 2.4, r: 1, speed: 3, up: 3 }); k.forms.solid({ kind: 'pennant', x: x + 0.8, z: z - 0.6, yaw: 0.7, s: 1.3, life: 3.2, rise: 0.15 }); }, cap_shield: (x, z) => { upheave(st, 'plank', x, z, 1.4, 7, 1, 2); shreds(k, x, z, 18, 0.44, HOLZ, { y: 1, up: 7 }); }, cap_surgeon: (x, z) => { drops(k, x, z, 16, 0.24, { y: 1.2 }, SAFT); flakes(k, x, z, 14, 0.26, LEINEN, { y: 1.4, up: 5 }); },
  };
  /** Er bricht zusammen: Der Körper schlägt auf, dann erst kommt, was von ihm bleibt */
  const ended = (id: string, x: number, z: number) => {
    const me = SELF[id]!, p = size(id); glint(k, x, 1.5, z, 3 * p, '#fff2dc'); bits(k, x, z, 14, 0.26, me.shell, { y: 1.6, r: 0.8, speed: 6, up: 6 }); cloud(k, x, z, 6, 1, me.tone, { r: 0.8, speed: 4 }); f.add({ form: 'wave', x, z, w: 5 * p, life: 0.5, pal: me.wave, over: true }); k.ctx.shake(x, z, 0.35 * p);
    st.later(0.6, () => { surge(st, x, z, 1.4, 11, 1.2 * p, 5 * p, me.pal, 0.65); cloud(k, x, z, 12, 1.2, me.tone, { r: 1, speed: 4 }); k.decal({ sprite: SPR.cracks, x, z, r: 2.6 * p, color: me.mark, life: 3, alpha: 0.8, from: 0.7 }); k.ctx.shake(x, z, 0.5 * p); farewell[id]?.(x, z); });
    st.later(1.8, () => { k.decal({ sprite: SPR.ring, x, z, r: 6.5 * p, color: '#ffb648', life: 1.3, hdr: 1.3, from: 0.1 }); st.light(x, 1.4, z, '#ffc070', 34, 13, 2); });
  };
  /** Was er von selbst verliert; ab der zweiten Phase mehr. Jeder Boss hat seinen eigenen Takt, deshalb nach Listenplatz */
  const live = (a: Actor) => {
    if (hidden(a)) return; const two = (a.boss?.phase ?? 1) > 1, run = Math.hypot(a.vx, a.vz) > 0.4;
    switch (a.defId) {
      case 'town_crier': case 'councilman': if (two && pace.due(0, 0.8)) flakes(k, a.x, a.z, 1, 0.26, PAPIER, { y: tall(a) * 0.6, speed: 1.4, up: 1 }); return;
      case 'net_master': case 'wreck_bosun': case 'cap_ferryman': if (pace.due(1, two ? 0.14 : 0.3)) { const p = tip(st, a); drops(k, p.x, p.z, 1, 0.12, { y: p.y, speed: 0.3, up: 0 }); } return;
      case 'fog_ringer': case 'fleet_captain': if (pace.due(2, two ? 0.22 : 0.45)) mist(k, a.x, a.z, 1, 0.9, 0.9); return;
      case 'chain_daughter': case 'chain_father': case 'cap_powder': if (pace.due(3, two ? 0.14 : 0.32)) { const p = tip(st, a); sparks(k, p.x, p.y, p.z, 1, 1.8); } return;
      case 'cap_chainer': if (run && pace.due(4, two ? 0.16 : 0.34)) { const p = fwd(a, a.facing, -0.8); sparks(k, p.x, 0.12, p.z, 2, 2.4); } return;
      case 'cap_quarter': case 'cap_houndmaster': if (!a.action && pace.due(5, two ? 1.4 : 2.4)) breath(st, a, 1.4); return;
    }
  };

  const slammer = (e: Ev<'fx'>) => st.s?.state.actors.find((a) => mine(a) && !a.dead && !!a.action && a.action.id in OWN_SLAM && Math.hypot(a.x - e.x, a.z - e.z) < e.r + 4);
  return {
    /** true = hier vollständig gezeichnet, die allgemeine Darstellung entfällt */
    handle(e: SimEvent, s: GameSession): boolean {
      st.s = s;
      switch (e.type) {
        case 'status': return e.on && e.status === 'invulnerable' && mine(st.actor(e.actorId)); // heller Umriss genügt
        case 'cast': { const r = CAST_F[e.ability]; if (!r) return false; const a = st.actor(e.actorId); if (!a || (a.defId !== 'twin_image' && !mine(a))) return false; const c = cx(a), w = a.action?.windup ?? 0.9; if (e.phase === 'windup') { r.windup(c, w); /* Kündigt keine Fläche den Angriff an, sagen es wenigstens Ringe um ihn */ if (!c.rung && w >= 0.6 && Abilities.find(e.ability)?.telegraph === null) closing(c, w, 4.6, (SELF[a.defId] ?? SELF.cap_twins!).light, 2); } else r.active(c, a.action?.active ?? 0.2); return true; }
        case 'fx': {
          if (e.fx === 'slam') { const a = slammer(e); if (!a) return false; OWN_SLAM[a.action!.id]!(cx(a), e.x, e.z, e.r); return true; }
          if (e.fx === 'wall_crash') { const a = st.s?.state.actors.find((q) => mine(q) && !q.dead && Math.hypot(q.x - e.x, q.z - e.z) < q.radius + 1); if (!a) return false; crash(st, e, SELF[a.defId]!); return true; }
          return false;
        }
        case 'bossIntro': { const a = st.actor(e.actorId); if (!mine(a)) return false; down = ''; opening[a.defId]!(a); arrive(st, f, a, SELF[a.defId]!, size(a.defId)); return true; }
        /* Die Schmiede haben ihre Wandlung schon in chain.ts */
        case 'bossPhase': { const a = st.actor(e.actorId); if (!mine(a) || !burst[a.defId]) return false; molt(st, f, a, SELF[a.defId]!, burst[a.defId]!, size(a.defId)); return true; }
        case 'stagger': { const a = st.actor(e.actorId); if (mine(a)) { const c = cx(a), T = a.action?.id === 'stagger' ? a.action.recover : 3.6, me = SELF[a.defId]!; reel(c, T, me); st.beats(c.on, c.t + 0.4, c.t + T * 0.85, 0.5, (b) => cloud(k, b.x, b.z, 2, 0.7, me.tone, { r: 0.8 })); } return false; }
        case 'step': { const a = st.actor(e.actorId); /* Hannos Spiegelbilder treten auf wie er selbst */ const as = a?.defId === 'twin_image' ? 'cap_twins' : a?.defId ?? ''; if (!a || !BOSSES_F.has(as)) return false; if (hidden(a)) return true; const me = SELF[as]!, light = LIGHT.has(as); side = -side; const p = fwd(a, a.facing, 0.3, side * 0.45); cloud(k, p.x, p.z, light ? 1 : 2, light ? 0.45 : 0.6, me.foot, { r: 0.4, speed: 1.4 }); if (!light) { bits(k, p.x, p.z, 2, 0.1, me.foot, { speed: 1.4, up: 2 }); k.ctx.shake(p.x, p.z, 0.05); } if (me.pal === 'water') k.decal({ sprite: SPR.splat, x: p.x, z: p.z, r: 0.55, color: me.mark, life: 1.6, alpha: 0.35, from: 0.8 }); return true; }
        case 'death': if (e.boss && BOSSES_F.has(e.defId)) { down = e.defId; ended(down, e.x, e.z); } return false;
        case 'bossDown': if (!down) return false; down = ''; return true;
        default: return false;
      }
    },
    update(dt: number, s: GameSession | null) { pace.step(dt); if (s) for (const a of s.state.actors) if (a.boss && !a.dead && mine(a)) live(a); },
    reset() { down = ''; pace.reset(); },
  };
}
