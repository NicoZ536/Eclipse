/**
 * Gemeinsame Szenen der Bosse: Ankunft, Wandlung, Taumeln, Aufprall an der Wand, Niederlage. Jeder bringt nur seinen Stoff mit (`Self`), dazu eigene Handgriffe in bossesD.ts und bossesF.ts.
 */
import type { Actor } from '../../../contracts/sim';
import type { BossShapes } from '../bossShapes';
import type { Pal } from '../zonesGl';
import { SPR } from '../types';
import { bits, cloud, flakes, rift, surge, type Tone } from './doors';
import { glint } from './frost';
import { fwd, when, type Cx } from './bossCraft';
import { rnd, tall, type Stage } from './util';

const sin = Math.sin, cos = Math.cos;
/** Stoffe eines Bosses für Auftritt, Wandlung und Ende */
export interface Self { tone: Tone; pal: 'dust' | 'grit' | 'soot' | 'snow' | 'water'; wave: Pal; light: string; /** Stücke, die bei der Wandlung abplatzen */ shell: Tone; /** Schritt */ foot: Tone; mark: string }
/** Später am selben Boss, solange er lebt */
export const alive = (st: Stage, a: Actor, t: number, fn: (b: Actor) => void) => st.later(t, () => { const b = st.actor(a.id); if (b && !b.dead) fn(b); });

/** Nach dem eigenen Handgriff stampft er auf, und sein Stoff läuft durch den Raum. `p` < 1 für die Hauptleute draußen */
export const arrive = (st: Stage, f: BossShapes, a: Actor, me: Self, p = 1) => alive(st, a, 1.6, (b) => {
  const k = st.k; surge(st, b.x, b.z, 1.6, 12, 1.4 * p, 6.5 * p, me.pal, 0.65); f.add({ form: 'wave', x: b.x, z: b.z, w: 6 * p, life: 0.55, pal: me.wave, over: true }); rift(k, b.x, b.z, 2.8 * p, 2.6, 7, me.mark); cloud(k, b.x, b.z, 12, 1.3 * p, me.tone, { r: 1.2, speed: 5 }); bits(k, b.x, b.z, 12, 0.24, me.shell, { r: 1, speed: 6, up: 7 });
  for (let i = 0; i < 3; i++) alive(st, b, i * 0.14, (q) => k.decal({ sprite: SPR.fan, x: q.x, z: q.z, r: (6 + i) * p, rot: -q.facing, form: 1.2, color: me.light, life: 0.5, from: 0.25, alpha: 0.8 })); st.light(b.x, 2.2, b.z, me.light, 26, 11, 0.5); k.ctx.shock(b.x, b.z, 0.45); k.ctx.shake(b.x, b.z, 0.5 * p);
});
/** Wandlung: Es staut sich eine Sekunde, platzt auf, und der Ort antwortet mit (`burst`) */
export const molt = (st: Stage, f: BossShapes, a: Actor, me: Self, burst: (b: Actor) => void, p = 1) => {
  const k = st.k; st.repeat(8, 0.12, (i) => { const b = st.actor(a.id); if (!b || b.dead) return; const q = i * 2.3, r = 3.2 - i * 0.22; cloud(k, b.x + sin(q) * r, b.z + cos(q) * r, 2, 0.9, me.tone, { dir: q + 2.3, speed: 4 }); bits(k, b.x, b.z, 1 + i * 0.4, 0.14, me.shell, { y: tall(b) * rnd(0.4, 0.8), r: 0.7, rim: true, speed: 3, up: 3 }); k.ctx.shake(b.x, b.z, 0.05 + i * 0.018); });
  alive(st, a, 1, (b) => { const y = tall(b) * 0.6; flakes(k, b.x, b.z, 14, 0.42 * p, me.shell, { y, r: 0.9, rim: true, speed: 8, up: 7 }); glint(k, b.x, y, b.z, 3.4, '#fff2dc'); f.add({ form: 'wave', x: b.x, z: b.z, w: 6.4 * p, life: 0.55, pal: me.wave, over: true }); surge(st, b.x, b.z, 1.8, 12, 1.5 * p, 7.5 * p, me.pal, 0.65); rift(k, b.x, b.z, 4 * p, 2.8, 8, me.mark); burst(b); st.light(b.x, 2.4, b.z, me.light, 42, 14, 0.7); k.ctx.shock(b.x, b.z, 0.6); k.ctx.shake(b.x, b.z, 0.7 * p); });
};
/** Haltung gebrochen: Es platzt etwas ab, dann schlägt er mit dem Knie auf */
export const reel = (c: Cx, T: number, me: Self) => { const { a, k, st } = c; bits(k, a.x, a.z, 9, 0.22, me.shell, { y: a.scale, r: 0.9, rim: true, speed: 4, up: 5 }); cloud(k, a.x, a.z, 8, 1, me.tone, { r: 1, speed: 4 }); when(c, T * 0.13, (b) => { const p = fwd(b, b.facing, 0.9); surge(st, p.x, p.z, 1, 7, 0.9, 4, me.pal, 0.5); rift(k, p.x, p.z, 1.6, 2.4, 5, me.mark); k.ctx.shake(p.x, p.z, 0.26); }); };
/** Festgefahren an der Wand: Es kracht im Stoff des Ortes */
export const crash = (st: Stage, e: { x: number; z: number; dir?: number }, me: Self) => { const k = st.k, d = (e.dir ?? 0) + Math.PI; glint(k, e.x, 1.6, e.z, 2.4); rift(k, e.x, e.z, 2.2, 2.4, 6, me.mark); surge(st, e.x, e.z, 1, 7, 1.7, 5, me.pal, 0.6, d, 3.2); bits(k, e.x, e.z, 16, 0.3, me.shell, { y: 1.4, dir: d, spread: 1.1, speed: 7, up: 7 }); bits(k, e.x, e.z, 12, 0.16, me.tone, { y: 5, r: 1.8, speed: 0.6, up: 0 }); cloud(k, e.x, e.z, 10, 1.2, me.tone, { dir: d, speed: 5 }); k.ctx.kick(e.dir ?? 0, 0.4); k.ctx.shake(e.x, e.z, 0.6); };
