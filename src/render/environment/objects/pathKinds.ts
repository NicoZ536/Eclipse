/** Leuchtendes am Altar der vier Wege: das Zeichen der gespielten Klasse und sein Feuer. Der Stein selbst ist eine Requisite (props/pathAltar.ts) an derselben Stelle. */
import * as THREE from 'three';
import { CLASS_IDS, type ClassId } from '../../../contracts/ids';
import type { Interactable, InteractableKind } from '../../../contracts/sim';
import { damp } from '../../../core/math';
import { ExtraDefs } from '../../props';
import { STELES, SIGN_LEAN, SIGN_UP, raisedPart, signPart } from '../../props/pathAltar';
import { PATHS_FRONT } from '../../../sim/world/gen/hub_sites';
import type { Rig, Spec } from './kinds';

/** Flamme: innen, außen */
const GLEAM: Record<ClassId, readonly [string, string]> = { guardian: ['#a9c4ff', '#4a78d8'], shade: ['#c79bff', '#7638d8'], arcanist: ['#a8e4ff', '#2f8fe0'], soulcaller: ['#a4ffe2', '#1fb58c'] };
ExtraDefs.path_sign = { n: 4, build(k, v) { const id = CLASS_IDS[v]!; k.add(signPart(id, 0.19, 0.035), k.glow(GLEAM[id][1], 0.8, { vary: 0.04 })); const bar = raisedPart(id); if (bar) k.add(bar.move(0, 0, 0.045), k.glow(GLEAM[id][0], 0.9, { vary: 0.02 })); } };

export const PATH_KINDS: Partial<Record<InteractableKind, (r: Rig, i: Interactable) => Spec>> = {
  path_altar(r, i) {
    const stone = new THREE.Group(); stone.position.z = -PATHS_FRONT; r.root.add(stone); // man benutzt ihn von vorn, der Stein steht dahinter
    const lit = CLASS_IDS.filter((id) => id in STELES).map((id, v) => { const at = STELES[id], m = r.solid(), sign = r.part('path_sign', v, m, stone); sign.castShadow = false; sign.position.set(at.x - Math.sin(at.ry) * 0.1, at.h + SIGN_UP, at.z - Math.cos(at.ry) * 0.1); sign.rotation.set(SIGN_LEAN, at.ry, 0, 'YXZ'); return { id, m, sign, l: i.data?.path === id ? 1 : 0 }; });
    const f = r.fx('flame', ...GLEAM.guardian, 0.5, 0.55, 0); stone.add(f.q); const at = new THREE.Vector3(); let shown: ClassId | null = null, k = 0;
    return {
      tint: '#ffd58a', ring: 1.1, usable: () => true,
      draw(q, dt, t) {
        const path = q.data?.path as ClassId | undefined, busy = q.data?.turn ? 1 : 0; for (const s of lit) { s.l = damp(s.l, s.id === path ? 1 : 0, 3.2, dt); s.sign.visible = s.l > 0.03; s.m.k.x = s.l * (0.86 + 0.08 * Math.sin(t * 1.9) + busy * 0.5); }
        // Das Feuer wandert: hier aus, dort an
        if (path !== shown) { k = shown ? damp(k, 0, 9, dt) : 0; if (k < 0.05 && path && STELES[path]) { shown = path; f.f.a.set(GLEAM[path][0]); f.f.b.set(GLEAM[path][1]); const p = STELES[path]; f.q.position.copy(at.set(p.x, p.h + 0.1, p.z + 0.12)); } } else k = damp(k, 1, 4, dt);
        f.f.k.x = k * (1 + busy * 0.4); f.q.visible = k > 0.04;
      },
    };
  },
};
