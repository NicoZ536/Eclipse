/** Darstellung der Seefahrt: Boot, Anleger, Signalfeuer, Treibgut und Hafen. */
import * as THREE from 'three';
import type { InteractableKind, Interactable, LevelMap } from '../../../contracts/sim';
import { clamp, damp, smoothstep } from '../../../core/math';
import { WATER_Y } from '../liquids';
import { propGeometry } from '../../props';
import type { Heat, Rig, Spec } from './kinds';
import { idleActor, npcFigure } from './npc';
import './seaModels';

const GOLD = '#ffd58a', level = (i: Interactable) => clamp(Math.round(Number(i.data?.level) || 0), 0, 3);
/** Dollen: Seite, Lage auf dem Rumpf */ const PINS: [number, number][] = [[1, 0.55], [-1, 0.55], [1, -0.8], [-1, -0.8]];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export const SEA_KINDS: Partial<Record<InteractableKind, (r: Rig, i: Interactable) => Spec>> = {
  /** Das Boot liegt zwischen zwei Rechenschritten, wie die Figuren darin: Sonst rutschten sie auf den Bänken hin und her. */
  boat(r, i) {
    const m = r.solid(), m2 = r.solid(); let lv = level(i); const hull = r.part('s_boat', lv, m), leak = r.part('s_leak', 0, m2), oars = PINS.map(([s, z]) => { const g = new THREE.Group(); g.position.set(s * 1.16, 0.98, z); g.rotation.order = 'YXZ'; r.root.add(g); const o = r.part('s_oar', lv ? 1 : 0, m, g); if (s < 0) o.rotation.y = Math.PI; return { g, s }; });
    const from = { x: i.x, z: i.z, a: i.rot }, to = { ...from }; let tick = -1, beat = 0, way = 0, tilt = 0, wet = 0;
    return { tint: GOLD, ring: 2.9, usable: (q) => q.state === 0 && q.prompt !== '', draw(q, dt, t, s) {
      const now = level(q); if (now !== lv) { lv = now; hull.geometry = propGeometry('s_boat', lv, r.ctx.theme); for (const o of oars) (o.g.children[0] as THREE.Mesh).geometry = propGeometry('s_oar', 1, r.ctx.theme); }
      const smooth = !!q.data?.smooth; if (s.state.tick !== tick || smooth) { const jump = Math.abs(q.x - to.x) + Math.abs(q.z - to.z) > 4; Object.assign(from, jump ? { x: q.x, z: q.z, a: q.rot } : to); to.x = q.x; to.z = q.z; to.a = q.rot; tick = s.state.tick; }
      const k = smooth ? 1 : clamp(s.alpha, 0, 1), turn = wrap(to.a - from.a), v = q.state === 1 ? Number(q.data?.v) || 0 : 0; way = damp(way, v, 4, dt); beat += dt * (0.6 + way * 0.62); tilt = damp(tilt, clamp(turn * 6, -0.12, 0.12), 3, dt);
      r.root.position.set(from.x + (to.x - from.x) * k, WATER_Y - 0.12 + Math.sin(t * 1.3) * 0.035, from.z + (to.z - from.z) * k); r.root.rotation.set(Math.sin(t * 0.9) * 0.014 - way * 0.004, from.a + turn * k, Math.sin(t * 1.1 + 1) * 0.02 + tilt, 'YXZ');
      const p = beat * 2.4, reach = Math.min(1, way / 2.5); for (const { g, s: d } of oars) { g.rotation.y = d * (q.state === 1 ? Math.cos(p) * 0.5 * (0.35 + 0.65 * reach) : 1.15); g.rotation.z = d * (q.state === 1 ? 0.02 + Math.max(0, Math.sin(p)) * 0.3 * reach : 0.2); }
      const hp = Number(q.data?.hull ?? 100); wet = damp(wet, hp < 60 ? 1 - hp / 75 : 0, 2, dt); leak.visible = wet > 0.02; leak.position.y = 0.2 + wet * 0.3; leak.scale.setScalar(0.8 + wet * 0.35);
    } };
  },
  /** Lotsenfahrt: Fischerboot mit Laterne am Heck. Sein Ort kommt in Schritten und wird hier geglättet; das Seil führt vom Bug zum Heck des Boots davor. */
  convoy(r, i) {
    const m = r.solid(), n = Number(i.data?.n) || 0, body = new THREE.Group(), line = new THREE.Group(), glow = r.fx('rays', '#fff2cc', GOLD, 2.6, 2.4, 1.2); r.root.add(body, line); r.part('s_boat', n % 2, m, body); const lamp = r.part('s_sternlight', 0, m, body); lamp.position.z = -2.35; const rope = r.part('s_towline', 0, m, line);
    for (const [s, z] of [[1, 0.55], [-1, 0.55]] as const) { const o = r.part('s_oar', 0, m, body); o.position.set(s * 1.16, 0.98, z); o.rotation.order = 'YXZ'; o.rotation.set(0, s < 0 ? Math.PI + 1.15 : -1.15, 0.2); }
    const folk = r.ctx.map.interactables.find((q) => q.kind === 'quest' && q.data.folk)?.data.folk, id = 'woodcutter', crew = [0, 1].flatMap((k) => { const v = (n * 2 + k) % 3, f = (folk ? npcFigure(`${id}_${folk}${v || ''}`, r.ctx.q) : null) ?? npcFigure(id, r.ctx.q); if (!f) return []; f.root.position.set(k ? 0.35 : -0.3, 0.26, k ? -1 : 0.9); f.root.rotation.y = k ? 0.5 : 0; body.add(f.root); return [{ f, act: idleActor(id) }]; });
    const at = { x: i.x, z: i.z, a: i.rot };
    return { tint: GOLD, ring: 0, usable: () => false, dispose: () => { for (const c of crew) c.f.dispose?.(); }, draw(q, dt, t, s) {
      const k = Math.min(1, dt * 9); if (Math.abs(q.x - at.x) + Math.abs(q.z - at.z) > 14) { at.x = q.x; at.z = q.z; at.a = q.rot; } const vx = (q.x - at.x) * k, vz = (q.z - at.z) * k; at.x += vx; at.z += vz; at.a += wrap(q.rot - at.a) * Math.min(1, dt * 4);
      r.root.rotation.y = 0; r.root.position.set(at.x, WATER_Y - 0.12 + Math.sin(t * 1.25 + n * 2) * 0.04, at.z); body.rotation.set(Math.sin(t * 0.9 + n) * 0.016, at.a, Math.sin(t * 1.1 + n * 1.7) * 0.03, 'YXZ');
      for (const c of crew) { c.f.root.visible = !!q.data?.crew; c.act.anim.t += dt; if (q.data?.crew) c.f.update(c.act, dt, s); }
      const lead = q.data?.on ? s.state.interactables.find((o) => o.id === q.data.next) : undefined; line.visible = !!lead; if (lead) { const bx = at.x + Math.sin(at.a) * 2.85, bz = at.z + Math.cos(at.a) * 2.85, ex = lead.x - Math.sin(lead.rot) * 2.7, ez = lead.z - Math.cos(lead.rot) * 2.7, len = Math.hypot(ex - bx, ez - bz); line.position.set(bx - at.x, 1.05, bz - at.z); line.rotation.y = Math.atan2(ex - bx, ez - bz); rope.scale.set(1, Math.max(0.4, 1.6 - len * 0.25), Math.max(0.2, len)); }
      glow.f.k.x = q.state === 2 || q.data?.on ? 0 : 0.45 + 0.15 * Math.sin(t * 2.2); glow.q.visible = glow.f.k.x > 0.03;
    } };
  },
  landing(r, i) {
    const m = r.solid(); r.part('s_landing', 0, m); r.root.position.y = 0.02; void i;
    return { tint: GOLD, ring: 0, usable: (q) => q.prompt !== '', draw(q) { r.root.position.y = 0.02; r.root.rotation.y = q.rot; } };
  },
  signal_fire(r, i) {
    const m = r.solid({ tall: true }), g = r.solid(), fire = r.part('s_signal_fire', 0, g), f = r.fx('flame', '#ff9a2c', '#f0700f', 2.1, 3, 2), ray = r.fx('rays', '#fff2cc', GOLD, 5.5, 5, 0.6), heat: Heat = { r: 0, k: i.state >= 2 ? 1 : 0, ring: 0 }; fire.castShadow = false; r.part('s_signal', 0, m); let burst = 0, was = i.state;
    return { tint: GOLD, ring: 1.9, heat, usable: (q) => q.state === 1, draw(q, dt, t) { if (q.state >= 2 && was < 2) burst = 1; was = q.state; burst = Math.max(0, burst - dt * 0.35); const l = (heat.k = damp(heat.k, q.state >= 2 ? 1 : q.state === 1 ? 0.12 + 0.3 * clamp(q.progress, 0, 1) : 0, 1.6, dt)); f.f.k.x = l; f.q.visible = l > 0.05; fire.visible = l > 0.4; fire.scale.setScalar(Math.max(0.001, smoothstep((l - 0.35) / 0.6) * (1 + burst * 0.35))); g.k.x = l * (1 + 0.05 * Math.sin(t * 9)); ray.f.k.x = Math.min(1, l * 0.35 + burst); ray.q.visible = l > 0.3; } };
  },
  flotsam(r, i) {
    const m = r.solid(), look = clamp(Number(i.data?.look) || 0, 0, 2), p = r.part('s_flotsam', look, m), ray = r.fx('rays', '#fff2cc', GOLD, 1.7, 1.5, 0.2); let l = i.state ? 0 : 1;
    return { tint: GOLD, ring: 0, usable: () => false, draw(q, dt, t) { l = damp(l, q.state ? 0 : 1, 5, dt); r.root.visible &&= l > 0.02; r.root.position.y = WATER_Y + Math.sin(t * 1.2 + q.id) * 0.07; r.root.rotation.y = q.rot + Math.sin(t * 0.3 + q.id) * 0.5; p.rotation.z = Math.sin(t * 0.9 + q.id) * 0.12; p.scale.setScalar(Math.max(0.001, l)); ray.f.k.x = 0.4 * l * (0.8 + 0.2 * Math.sin(t * 2.4)); } };
  },
  harbor(r) { const m = r.solid({ tall: true }); r.part('s_harbor', 0, m); return { tint: GOLD, ring: 1.5, usable: () => true, draw() {} }; },
};

/** Muster für die Ladezeit: Welches Boot die Gruppe besitzt, weiß die Karte noch nicht. */
export const seaSamples = (map: LevelMap): Pick<Interactable, 'kind' | 'data'>[] => (map.sea ? [1, 2, 3].map((level) => ({ kind: 'boat' as const, data: { hull: 100, crew: 0, at: 0, level } })).concat(map.interactables.some((i) => i.kind === 'quest') ? /* Lotsenfahrt */ [0, 1, 2].map((n) => ({ kind: 'convoy' as never, data: { n, crew: true } as never })) : []) : []);
