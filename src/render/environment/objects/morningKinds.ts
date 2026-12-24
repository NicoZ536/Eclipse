/** Tücher und Fensterläden im Land im Morgen und in alten Gebieten am frühen Morgen. Die Bewegung folgt allein dem Zustand, darum sehen alle im Raum dasselbe. */
import * as THREE from 'three';
import type { Interactable, InteractableKind, LevelMap } from '../../../contracts/sim';
import { clamp, damp, smoothstep } from '../../../core/math';
import type { Rig, Spec } from './kinds';
import { CLOTH_TOP, HINGE } from './morningModels';

const GOLD = '#ffd58a', isOpen = (i: Interactable) => (i.state === 1 ? 1 : 0);
/** Dauer in Sekunden: Tuch fällt, Tuch fliegt wieder hoch */ export const FALL = 0.72, HANG = 0.55;
/** Lage des fallenden Tuchs zur Zeit a (0 hängt, 1 liegt): Höhe der Aufhängung und Länge als Anteil, Kippen, Größe des Haufens */
export function clothPose(a: number) { const t = clamp((a - 0.12) / 0.7, 0, 1), y = 1 - t * t; return { y, len: Math.max(0.06, 1 - smoothstep((a - 0.3) / 0.5) * 0.94), tip: Math.sin(Math.min(1, a / 0.5) * Math.PI) * 0.16, heap: smoothstep((a - 0.52) / 0.4) }; }

export const MORNING_KINDS: Partial<Record<InteractableKind, (r: Rig, i: Interactable) => Spec>> = {
  sun_cloth(r, i) {
    const m = r.solid({ tall: true }), c = r.solid({ tall: true }), g = r.solid(), top = new THREE.Group(), sheet = r.part('i_cloth_sheet', 0, c, top), glow = r.part('i_cloth_glow', 0, g), heap = r.part('i_cloth_heap', 0, c); let a = isOpen(i); r.part('i_cloth_frame', 0, m); r.root.add(top); glow.castShadow = heap.castShadow = false;
    return { tint: GOLD, ring: 1.3, usable: (q) => q.state === 0, draw(q, dt, t) {
      a = clamp(a + (isOpen(q) ? dt / FALL : -dt / HANG), 0, 1); const p = clothPose(a), pull = q.state === 0 ? clamp(q.progress, 0, 1) : 0;
      sheet.visible = a < 0.96; top.position.set(0, 0.08 + (CLOTH_TOP - 0.06) * p.y, 0.05 + (1 - p.y) * 0.16); top.scale.set(1 + (1 - p.y) * 0.08, p.len * (1 + pull * 0.03), 1 + (1 - p.len) * 2.4); top.rotation.set(-p.tip * 0.7, 0, -p.tip - pull * 0.045 - (pull ? Math.sin(t * 26) * 0.012 : 0));
      heap.visible = p.heap > 0.02; heap.scale.set(0.5 + 0.5 * p.heap, Math.max(0.001, p.heap), 0.6 + 0.4 * p.heap); glow.visible = a < 0.5; g.k.x = (0.85 + 0.15 * Math.sin(t * 1.9) + pull * 0.8) * (1 - smoothstep(a * 2.4)); c.k.w = 1 + 0.1 * a;
    } };
  },
  sun_shutter(r, i) {
    const m = r.solid({ tall: true }), l = r.solid({ tall: true }), g = r.solid(), leaves = [-1, 1].map((s, v) => { const h = new THREE.Group(); h.position.set(s * HINGE[0], HINGE[1], HINGE[2]); r.root.add(h); r.part('i_shutter_leaf', v, l, h); return { h, s }; }), sky = r.part('i_shutter_light', 0, g); let v = isOpen(i), vel = 0, lit = v; r.part('i_shutter_wall', 0, m); sky.castShadow = false; sky.position.z = -0.04;
    return { tint: GOLD, ring: 1.3, usable: (q) => q.state === 0, draw(q, dt, t) {
      // aufgestoßen: federt gegen die Wand; zugeschlagen: ohne Nachschwingen
      const to = isOpen(q); for (let n = 0; n < 2; n++) { vel += ((to - v) * 150 - vel * (to ? 13 : 22)) * dt * 0.5; v += vel * dt * 0.5; } v = clamp(v, -0.02, 1.1); const pull = to ? 0 : clamp(q.progress, 0, 1); lit = damp(lit, to, 7, dt);
      for (const { h, s } of leaves) h.rotation.y = s * (2.68 * v + pull * 0.16 + (pull ? Math.sin(t * 24 + s) * 0.012 : 0)); g.k.x = 0.72 + 0.1 * Math.sin(t * 1.7) + pull * 0.35 + lit * 0.75; l.k.x = 1 - 0.4 * lit;
    } };
  },
};
/** Muster für die Ladezeit: In diesen Karten hängen Tücher oder Läden, manche stellt erst die Regie hin */
export function morningSamples(map: Pick<LevelMap, 'regionId' | 'early' | 'interactables'>): Pick<Interactable, 'kind' | 'data'>[] {
  if (map.regionId !== 'morningland' && !map.early && !map.interactables.some((i) => i.kind === 'sun_cloth' || i.kind === 'sun_shutter')) return []; return [{ kind: 'sun_cloth', data: {} }, { kind: 'sun_shutter', data: {} }];
}
