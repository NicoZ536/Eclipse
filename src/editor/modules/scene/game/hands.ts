import type * as T from 'three';
import type { Interactable, LevelMap } from '../../../../contracts/sim';
import type { Kit } from '../../../game/kit';
import { stageOf, usesOf } from '../../../../pack/sim/scene/place';
import { useOf } from '../../../../pack/sim/scene/things';

const RAD = Math.PI / 180;
/** Zeigt Benutzbares und Tore schon während des Ziehens an der neuen Stelle. Ihre Bilder gehören dem Spiel; hier wandern nur die fertigen Gruppen. */
export class Hands {
  private held = new Map<string, { move(x: number, z: number, yaw: number): void; back(): void }>(); private map: LevelMap | null = null;
  constructor(private kit: Kit, private height: (x: number, z: number) => number) { kit.on('world', () => this.held.clear()); }
  /** Gruppe, die das Spiel an dieser Stelle gezeichnet hat */
  private root(x: number, z: number): T.Object3D | null { const env = this.kit.parts.env; if (!env) return null; for (const g of env.root.children) for (const o of g.children) if (o.children.length && Math.abs(o.position.x - x) < 1e-3 && Math.abs(o.position.z - z) < 1e-3) return o; return null; }
  drag(ref: string, x: number, z: number, yaw: number): void {
    const w = this.kit.world; if (!w) return; let h = this.held.get(ref); if (!h) {
      this.map = w.map; const n = stageOf(w.map).gates.get(ref), g = n === undefined ? undefined : w.state.gates[n], parts = usesOf(w.map).filter((r) => r === ref || r.startsWith(`${ref}#`)).map((r) => useOf(w, r)).filter((i): i is Interactable => !!i), first = g ?? parts[0]; if (!first) return; const from = { x: first.x, z: first.z, rot: first.rot };
      const all = [...(g ? [g] : []), ...parts].map((o) => ({ o, was: { x: o.x, z: o.z, rot: o.rot }, root: this.root(o.x, o.z) })).map((q) => ({ ...q, y: q.root?.position.y ?? 0, turn: q.root?.rotation.y ?? 0, foot: this.height(q.was.x, q.was.z) }));
      const lay = (q: (typeof all)[number], px: number, pz: number, by: number) => { q.o.x = px; q.o.z = pz; q.o.rot = q.was.rot + by; if (q.root) { q.root.position.set(px, q.y + this.height(px, pz) - q.foot, pz); q.root.rotation.y = q.turn + by; } };
      h = { move: (tx, tz, a) => { const by = a * RAD - from.rot, c = Math.cos(by), s = Math.sin(by); for (const q of all) { const dx = q.was.x - from.x, dz = q.was.z - from.z; lay(q, tx + dx * c + dz * s, tz + dz * c - dx * s, by); } }, back: () => { for (const q of all) lay(q, q.was.x, q.was.z, 0); } }; this.held.set(ref, h);
    } h.move(x, z, yaw);
  }
  /** Ziehen vorbei: Ohne neue Karte steht alles wieder am alten Platz. */
  drop(): void { if (this.kit.world?.map === this.map) for (const h of this.held.values()) h.back(); this.held.clear(); }
}
