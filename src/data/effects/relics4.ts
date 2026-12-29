/** Verhalten der Einzelstücke, Teil 4: Wüste am Leuchtturm. Licht blendet (sim/world/beam), Kasimirs Kette verbindet. Helfer in relics.ts und relics3.ts. */
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { TAU, angleDiff, angleTo, dist, dist2 } from '../../core/math';
import { foesNear } from '../../sim/combat/kit';
import { shapeHits, wallBetween } from '../../sim/combat/shapes';
import { dazzle } from '../../sim/world/beam';
import { effect } from './build';
import { gate } from './procs';
import { life } from './relics';
import { fighting } from './relics3';

const now = (w: World) => w.state.time;
/** Bosse und Zwischengegner sind nur halb so lang geblendet. */
const blind = (w: World, t: Actor, sec: number) => { if (w.isAlive(t) && !w.has(t, 'invulnerable')) dazzle(w, t, t.boss || t.midboss ? sec / 2 : sec); };
/** Lichtbahn von (x, z) nach `dir`: Feuerschaden und Blendung für alle darin, aber nicht hinter Wänden */
export function lightLane(w: World, a: Actor, x: number, z: number, dir: number, l: number, width: number, amount: number, sec: number, fx: string) {
  w.emit({ type: 'fx', fx, x, z, r: width / 2, element: 'fire', dir, x2: x + Math.sin(dir) * l, z2: z + Math.cos(dir) * l });
  for (const t of foesNear(w, a, x, z, l + 1, (b) => shapeHits({ k: 'rect', l, w: width }, x, z, dir, b.x, b.z, b.radius) && !wallBetween(w, x, z, b.x, b.z))) { w.damage(a, t, { amount, element: 'fire', secondary: true, poise: 15 }); blind(w, t, sec); }
}

const BIND = { r: 7, sec: 5, every: 6, /** Vielfaches der Angriffskraft gegen einen einzelnen Gegner */ lone: 1.6 }, LENS = { wait: 1, l: 9, w: 1.8, every: 5, sec: 2 }, DAY = { r: 7, turn: TAU / 5, half: 0.7, sec: 1 };
interface Pair { a: number; b: number; until: number }
const pairOf = (w: World, a: Actor): [Actor, Actor] | null => { const p = a.mem.lgPair as Pair | null | undefined; if (!p) return null; const x = w.actor(p.a), y = w.actor(p.b); if (p.until > now(w) && w.isAlive(x) && w.isAlive(y)) return [x, y]; a.mem.lgPair = null; return null; };
effect(
  { id: 'lg_marshal_chain', // der übertragene Schaden ist Folgeschaden und springt nicht zurück
    onHit: ({ w, a, value, target, heavy, amount }) => {
      const p = pairOf(w, a), other = p && (p[0] === target ? p[1] : p[1] === target ? p[0] : null); if (other) w.damage(a, other, { amount: (amount * value) / 100, flat: true, raw: true, canCrit: false, element: 'physical', secondary: true, poise: 4 });
      if (!heavy || p || !w.isAlive(target)) return; const next = foesNear(w, a, target.x, target.z, BIND.r, (b) => b !== target).sort((x, y) => dist2(x.x, x.z, target.x, target.z) - dist2(y.x, y.z, target.x, target.z) || x.id - y.id)[0]; if (!gate(w, a, 'lgPairT', BIND.every)) return;
      // Allein: Die Kette schlägt um ihn selbst
      if (!next) { w.emit({ type: 'fx', fx: 'chain_bind', x: a.x, z: a.z, r: 1, element: 'physical', x2: target.x, z2: target.z }); w.damage(a, target, { amount: BIND.lone, element: 'physical', secondary: true, poise: 8 }); return; }
      a.mem.lgPair = { a: target.id, b: next.id, until: now(w) + BIND.sec } satisfies Pair; w.emit({ type: 'fx', fx: 'chain_bind', x: target.x, z: target.z, r: 1, element: 'physical', x2: next.x, z2: next.z });
    },
    onTick: ({ w, a }) => { const p = pairOf(w, a); if (p && gate(w, a, 'lgPairFx', 0.5)) w.emit({ type: 'fx', fx: 'chain_taut', x: p[0].x, z: p[0].z, r: 0.6, element: 'physical', x2: p[1].x, z2: p[1].z }); } },
  { id: 'lg_nesrin_lens', // gesammelt wird im Stehen, behalten bis zum nächsten Treffer
    onTick: ({ w, a }, dt) => {
      const m = a.mem, still = dist(a.x, a.z, m.lgLensX ?? a.x + 9, m.lgLensZ ?? a.z) < 0.02; m.lgLensX = a.x; m.lgLensZ = a.z; if (m.lgLens || (m.lgLensT ?? -1) >= now(w)) return; m.lgStill = still && fighting(w, a, 14) ? (m.lgStill ?? 0) + dt : 0;
      if (m.lgStill >= LENS.wait) { m.lgLens = true; m.lgStill = 0; w.emit({ type: 'fx', fx: 'lens_ready', x: a.x, z: a.z, r: 1, element: 'fire' }); }
    },
    onHit: ({ w, a, value, target }) => { if (!a.mem.lgLens) return; a.mem.lgLens = false; gate(w, a, 'lgLensT', LENS.every); lightLane(w, a, a.x, a.z, angleTo(a.x, a.z, target.x, target.z), Math.max(LENS.l, dist(a.x, a.z, target.x, target.z) + 1), LENS.w, value / 100, LENS.sec, 'lens_beam'); } },
  { id: 'lg_last_daylight', // jeder Gegner höchstens einmal je Umlauf, auch wenn er mitläuft
    onTick: ({ w, a, value }, dt) => {
      if (!fighting(w, a, DAY.r + 3)) return; const v = DAY.turn * (life(a) < 0.4 ? 2 : 1), an = (a.mem.lgDay = ((a.mem.lgDay ?? a.facing) + v * dt) % TAU), seen = (a.mem.lgDaySeen ??= {}) as Record<number, number>;
      if (gate(w, a, 'lgDayFx', 0.2)) w.emit({ type: 'fx', fx: 'daylight_sweep', x: a.x, z: a.z, r: DAY.half, element: 'fire', dir: an, x2: a.x + Math.sin(an) * DAY.r, z2: a.z + Math.cos(an) * DAY.r });
      for (const t of foesNear(w, a, a.x, a.z, DAY.r)) { const d = Math.max(0.5, dist(a.x, a.z, t.x, t.z)); if ((seen[t.id] ?? -1) > now(w) || Math.abs(angleDiff(angleTo(a.x, a.z, t.x, t.z), an)) > Math.atan2(DAY.half + t.radius * 0.5, d) || wallBetween(w, a.x, a.z, t.x, t.z)) continue; seen[t.id] = now(w) + (Math.PI * 1.2) / v; w.damage(a, t, { amount: value / 100, element: 'fire', secondary: true, poise: 12 }); blind(w, t, DAY.sec); }
    } },
);
