/** Leute der Zuflucht, die mit den Kapiteln einziehen (LevelMap.folk): reines Bild, kein Akteur. Sie sitzen, stehen oder laufen einen Rundweg. */
import * as THREE from 'three';
import { hypot } from '../../core/math';
import { finishSteps, type Steps } from '../figures/core/tables';
import { idleActor, npcFigure, npcSteps } from './objects/npc';
import type { EnvCtx, EnvModule } from './types';

/** Ab hier wird niemand mehr gezeichnet oder bewegt; das Bild reicht rund 17 m weit */ const RANGE = 21;
/** Feinheit der Netze: Hintergrundleute kosten halb so viel wie ein Bewohner, mit dem man spricht */ const FINE = { low: 0.4, medium: 0.48, high: 0.7 } as const;
/** Laufschritt der Kinder in m/s; vor dem eigenen Helden bleiben sie stehen */ const PACE = 3.1, SHY = 1.1;
export const createFolk = (c: EnvCtx): EnvModule => finishSteps(folkSteps(c));
export function* folkSteps(c: EnvCtx): Steps<EnvModule> {
  /* Direkte Gruppen der Umgebung setzt propField fest, darum eine eigene dazwischen */ const group = new THREE.Group(); c.root.add(group);
  const all: { fig: NonNullable<ReturnType<typeof npcFigure>>; act: ReturnType<typeof idleActor>; path?: { x: number; z: number }[]; seg: number; along: number }[] = [];
  for (const f of c.map.folk ?? []) {
    yield* npcSteps(f.model, c.q, FINE[c.q.tier]); // sonst entstünden alle zusammen im ersten Bild
    const fig = npcFigure(f.model, c.q, FINE[c.q.tier]); if (!fig) continue; const act = idleActor(f.model); act.anim.t = all.length * 0.83; act.x = act.px = f.x; act.z = act.pz = f.z; act.facing = act.pf = f.rot;
    const at = f.path ? (f.path.length - (f.lag ?? 0) + f.path.length) % f.path.length : 0; fig.root.visible = false; group.add(fig.root); all.push({ fig, act, path: f.path, seg: Math.floor(at), along: 0 }); yield;
  }
  let first = true;
  return {
    update(dt, focus, s) {
      if (!s) return;
      for (const o of all) {
        const { act, fig, path } = o;
        if (path) {
          let left = PACE * Math.min(dt, 0.1); const me = s.state.actors.find((a) => a.id === s.localId);
          for (let n = 0; n < 4 && left > 0; n++) {
            const a = path[o.seg % path.length]!, b = path[(o.seg + 1) % path.length]!, len = hypot(b.x - a.x, b.z - a.z) || 1, t = o.along / len; if (me && hypot(me.x - (a.x + (b.x - a.x) * Math.min(1, t + 0.6)), me.z - (a.z + (b.z - a.z) * Math.min(1, t + 0.6))) < SHY) break;
            const step = Math.min(left, len - o.along); o.along += step; left -= step; if (o.along >= len - 1e-6) { o.seg = (o.seg + 1) % path.length; o.along = 0; }
          }
          const a = path[o.seg % path.length]!, b = path[(o.seg + 1) % path.length]!, len = hypot(b.x - a.x, b.z - a.z) || 1, t = o.along / len, turn = Math.atan2(b.x - a.x, b.z - a.z); act.x = act.px = a.x + (b.x - a.x) * t; act.z = act.pz = a.z + (b.z - a.z) * t;
          act.facing = act.pf = act.pf + Math.atan2(Math.sin(turn - act.pf), Math.cos(turn - act.pf)) * Math.min(1, dt * 6);
        }
        const near = hypot(act.x - focus.x, act.z - focus.z) < RANGE; fig.root.visible = near; if (!near && !first) continue;
        act.anim.t += dt; fig.root.position.set(act.x, c.field.heightAt(act.x, act.z) - 0.02, act.z); fig.root.rotation.y = act.facing; fig.update(act, dt, s);
      }
      first = false;
    },
    dispose() { for (const o of all) { group.remove(o.fig.root); o.fig.dispose?.(); } c.root.remove(group); },
  };
}
