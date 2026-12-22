import type { Zone } from '../../contracts/sim';
import { angleDiff } from '../../core/math';

interface Track { tick: number; x: number; z: number; rot: number; sx: number; sz: number; sr: number }
/**
 * Zwischenbilder für Zonen, die ihre Lage oder Richtung je Simulationsschritt ändern (kreisende Strahlen, wandernde Löcher): Zonen führen keine
 * Vorwerte mit, also merkt sich die Darstellung den letzten Schritt. Verfolgende Zonen (followId) übernehmen die Lage ihres Akteurs.
 */
export class ZoneMotion {
  private map = new Map<number, Track>(); readonly out = { x: 0, z: 0, rot: 0 };
  at(z: Zone, tick: number, alpha: number) {
    const o = this.out; let t = this.map.get(z.id);
    if (!t) { if (this.map.size > 160) this.map.clear(); this.map.set(z.id, (t = { tick, x: z.x, z: z.z, rot: z.rot, sx: 0, sz: 0, sr: 0 })); }
    else if (t.tick !== tick) {
      const n = Math.max(1, tick - t.tick), sx = (z.x - t.x) / n, sz = (z.z - t.z) / n, sr = angleDiff(t.rot, z.rot) / n, jump = Math.hypot(sx, sz) > 1 || Math.abs(sr) > 0.5 || n > 12; // Sprünge nicht verschleifen
      t.sx = jump ? 0 : sx; t.sz = jump ? 0 : sz; t.sr = jump ? 0 : sr; t.x = z.x; t.z = z.z; t.rot = z.rot; t.tick = tick;
    }
    const back = 1 - alpha; o.x = z.x - t.sx * back; o.z = z.z - t.sz * back; o.rot = z.rot - t.sr * back; return o;
  }
  clear() { this.map.clear(); }
}
