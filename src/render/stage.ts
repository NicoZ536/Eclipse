import * as THREE from 'three';
import type { GameSession } from '../contracts/app';
import type { Actor, FigureLook } from '../contracts/sim';
import type { RegionId } from '../contracts/ids';
import { lerp, lerpAngle } from '../core/math';
import { Companions, Regions, Summons } from '../sim/registry';
import type { WorldUniforms } from './core/world';
import { createFigure, prewarmFigures, type Figure } from './figures';
import type { QualitySettings } from './quality';

/** Wessen Sicht gilt: der eigene Held, nach seinem Tod der lebende Partner. */
export function viewActor(s: GameSession): Actor | undefined {
  let me: Actor | undefined, mate: Actor | undefined; for (const a of s.state.actors) { if (a.id === s.localId) me = a; else if (a.kind === 'player' && !a.dead && !mate) mate = a; }
  return me && !me.dead ? me : mate ?? me;
}

/** Alle Figuren der Welt: anlegen, bewegen, entfernen, Trefferstopp der Darstellung und schrittweises Vorladen. */
export class FigureStage {
  readonly figs = new Map<number, Figure>(); private stops = new Map<number, number>(); private seen = new Set<number>(); private queue: Generator<string> | null = null; private tick = 0;
  constructor(private scene: THREE.Scene, private u: WorldUniforms, private q: () => QualitySettings) {}
  hitstop(ids: number[], sec: number) { for (const i of ids) this.stops.set(i, Math.max(sec, this.stops.get(i) ?? 0)); }
  clear() { for (const f of this.figs.values()) { this.scene.remove(f.root); f.dispose(); } this.figs.clear(); this.stops.clear(); this.queue = null; }
  /** Modelle der Region nach und nach bauen: häufige Gegner zuerst, dann Beschwörungen, Boss, Begleiter */
  preload(region: RegionId) {
    const r = Regions.find(region), ids: (string | { id: string; look: FigureLook })[] = [...(r?.enemies ?? [])].sort((a, b) => b.w - a.w).map((e) => e.id); ids.push(...Summons.all().map((s) => s.id)); if (r?.boss) ids.push(r.boss); ids.push(...Companions.all().map((c) => (c.look ? { id: c.id, look: c.look } : c.id))); if (region === 'hub') ids.unshift('training_dummy');
    this.queue = prewarmFigures(ids, this.q()); this.tick = 0;
  }
  /** Höchstens ein teurer Modellbau alle vier Bilder; bereits Gebautes wird übersprungen */
  private preloadStep() {
    if (!this.queue || this.tick++ % 4) return; const t = performance.now();
    while (performance.now() - t < 5) if (this.queue.next().done) { this.queue = null; return; }
  }
  /** Zwei nächste Gegner für den Rückzug verdeckender Dinge; Wechsel blenden, damit nichts zuckt */
  private slot = [{ id: 0, w: 0 }, { id: 0, w: 0 }];
  private foes(s: GameSession, dt: number) {
    const h = this.u.uHero.value, near = (skip: number) => { let best: Actor | undefined, bd = 13; for (const a of s.state.actors) { if (a.team !== 'foes' || a.dead || a.id === skip) continue; const d = Math.hypot(a.x - h.x, a.z - h.z) - (a.boss ? 8 : 0); if (d < bd) { bd = d; best = a; } } return best; };
    const first = near(0), second = first && near(first.id);
    this.slot.forEach((q, i) => { const keep = q.id !== 0 && (q.id === first?.id || q.id === second?.id); q.w = Math.min(1, Math.max(0, q.w + (keep ? dt : -dt) * 3)); const o = this.slot[1 - i]!; if (!keep && q.w <= 0) q.id = [first, second].find((a) => a && a.id !== o.id)?.id ?? 0; const v = this.u.uFoe.value[i]!, a = q.id ? s.state.actors.find((x) => x.id === q.id) : undefined; if (a) { v.x = a.x; v.y = a.z; } v.z = a || q.w > 0 ? q.w : 0; });
  }
  sync(s: GameSession, dt: number) {
    const { seen, figs, u } = this, al = s.alpha, view = viewActor(s); let mate = false; seen.clear();
    for (const a of s.state.actors) {
      seen.add(a.id); let f = figs.get(a.id); if (!f) { f = createFigure(a, this.q()); figs.set(a.id, f); this.scene.add(f.root); }
      const st = this.stops.get(a.id) ?? 0; if (st > 0) st - dt > 0 ? this.stops.set(a.id, st - dt) : this.stops.delete(a.id);
      const x = lerp(a.px, a.x, al), z = lerp(a.pz, a.z, al); f.root.position.set(x, a.y, z); f.root.rotation.y = lerpAngle(a.pf, a.facing, al); f.update(a, st > 0 ? dt * 0.06 : dt, s);
      if (a === view) u.uHero.value.set(x, 0, z); else if (a.kind === 'player' && !a.dead && !mate) { mate = true; u.uHero2.value.set(x, 0, z); }
    }
    this.foes(s, dt); if (!mate) u.uHero2.value.set(1e4, 0, 1e4); for (const [id, f] of figs) if (!seen.has(id)) { this.scene.remove(f.root); f.dispose(); figs.delete(id); this.stops.delete(id); }
    this.preloadStep();
  }
}
