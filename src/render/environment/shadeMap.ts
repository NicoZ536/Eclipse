import * as THREE from 'three';
import type { Steps } from '../figures/core/tables';
import { noise2 } from '../core/noise';
import type { Theme } from './theme';
import type { Placed } from './types';
import { findDef, propGeometry } from '../props';

/**
 * Gebackene Sonnenschatten für „Niedrig“ (dort läuft keine Schattenkarte): je Modell eine nach rechts unten (+X) geworfene Form, 2 Texel je Meter.
 * Die Sonne steht fest, daher genügt einmaliges Zeichnen beim Kartenaufbau.
 */
export function* shadeMapSteps(w: number, h: number, items: Placed[], theme: Theme): Steps<THREE.DataTexture> {
  const R = 2, W = w * R, H = h * R, d = new Uint8Array(W * H), COT50 = 0.839;
  for (const p of items) {
    if (!findDef(p.kind)) continue; yield; const b = propGeometry(p.kind, p.variant, theme).boundingBox!, s = p.scale ?? 1, top = b.max.y * (p.sy ?? s); if (top < 0.6) continue;
    const len = Math.min(8, top * COT50), r0 = Math.min(3.2, Math.min(b.max.x - b.min.x, b.max.z - b.min.z) * 0.4 * s), r1 = r0 * (top > 3 ? 0.75 : 0.9);
    const x0 = Math.max(0, Math.floor((p.x - r0) * R)), x1 = Math.min(W - 1, Math.ceil((p.x + len + r1) * R)), z0 = Math.max(0, Math.floor((p.z - r0) * R)), z1 = Math.min(H - 1, Math.ceil((p.z + r0) * R));
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const wx = (x + 0.5) / R, wz = (z + 0.5) / R, t = Math.min(1, Math.max(0, (wx - p.x) / Math.max(len, 0.01))), dist = Math.hypot(wx - p.x - t * len, wz - p.z), r = (r0 + (r1 - r0) * t) * (0.85 + noise2(wx * 1.3, wz * 1.3, 4) * 0.35), v = Math.min(1, Math.max(0, (r - dist) * 2.2 + 0.5)) * 255, i = z * W + x; if (v > d[i]!) d[i] = v;
    }
  }
  const t = new THREE.DataTexture(d, W, H, THREE.RedFormat); t.unpackAlignment = 1; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
