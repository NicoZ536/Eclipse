import * as THREE from 'three';
import type { GameSession } from '../contracts/app';
import type { Actor } from '../contracts/sim';
import type { RegionId } from '../contracts/ids';
import { lerp, lerpAngle } from '../core/math';
import { Companions, Regions, Summons } from '../sim/registry';
import type { WorldUniforms } from './core/world';
import { createFigure, prewarmFigures, type Figure } from './figures';
import { IDLE_ACTOR } from './figures/figure';
import type { QualitySettings } from './quality';

/** Wessen Sicht gilt: der eigene Held, nach seinem Tod der lebende Partner. */
export function viewActor(s: GameSession): Actor | undefined {
  let me: Actor | undefined, mate: Actor | undefined; for (const a of s.state.actors) { if (a.id === s.localId) me = a; else if (a.kind === 'player' && !a.dead && !mate) mate = a; }
  return me && !me.dead ? me : mate ?? me;
}

/** Alle Figuren der Welt: anlegen, bewegen, entfernen, Trefferstopp der Darstellung und Vorladen. */
export class FigureStage {
  readonly figs = new Map<number, Figure>(); private stops = new Map<number, number>(); private seen = new Set<number>(); /** Mitspieler, für den Bewuchs und Nebel ebenfalls weichen */ private mateId = 0; /** Begleiter dieses Aufbaus sind bereit */ private mates = false;
  constructor(private scene: THREE.Scene, private u: WorldUniforms, private q: () => QualitySettings) {}
  hitstop(ids: number[], sec: number) { for (const i of ids) this.stops.set(i, Math.max(sec, this.stops.get(i) ?? 0)); }
  clear() { for (const f of this.figs.values()) { this.scene.remove(f.root); f.dispose(); } this.figs.clear(); this.stops.clear(); this.mates = false; }
  /**
   * Alle Modelle, die in diesem Gebiet auftauchen können, beim Laden bauen: Gegner, Boss, Beschwörungen, dazu der Schattling, den Rufer und Ereignisse überall holen. Ein Modell kostet 50 bis 400 ms am Stück; nach und nach
   * im laufenden Spiel gebaut, hielt jedes davon das Bild an. Gebaut wird je Sitzung und Stufe nur einmal. Zurück kommen Probefiguren zum Vorwärmen,
   * eine davon mit allen Zusatzhüllen (Flammen, Schild, Eis). Begleiter baut `sync` im Raum; allein wechseln sie nur in der Zuflucht, dort lädt die Welt ohnehin neu.
   */
  preload(region: RegionId): Figure[] {
    const r = Regions.find(region), hub = region === 'hub', ids = hub ? ['training_dummy'] : [...(r?.enemies ?? []).map((e) => e.id as string), ...(r?.boss ? [r.boss] : []), 'shadeling', ...Summons.all().map((s) => s.id)], q = this.q();
    for (const _ of prewarmFigures(ids, q)); const sample = (id: string, boss: boolean) => createFigure({ ...IDLE_ACTOR, kind: 'enemy', team: 'foes', defId: id, boss: boss ? { phase: 1 } : null } as unknown as Actor, q);
    const figs = [...new Set([...ids, 'lost_soul'])].map((id) => sample(id, id === r?.boss)); // der Geist hat eigene Programme
    figs[0]?.tick(0.05, { shield: 1, statuses: [{ id: 'burn' }, { id: 'freeze' }] as Actor['statuses'] }); for (const f of figs.slice(1)) f.tick(0.05); return figs;
  }
  /** Der nächste lebende Mitspieler; der bisherige bleibt es, solange kein anderer deutlich näher steht. */
  private nearestMate(s: GameSession, view: Actor): number {
    let id = 0, bd = Infinity; for (const a of s.state.actors) { if (a.kind !== 'player' || a.dead || a === view) continue; const d = Math.hypot(a.x - view.x, a.z - view.z) - (a.id === this.mateId ? 1.5 : 0); if (d < bd) { bd = d; id = a.id; } } return id;
  }
  sync(s: GameSession, dt: number) {
    const { seen, figs, u } = this, al = s.alpha, view = viewActor(s); let mate = false; seen.clear();
    // Im Raum kann jederzeit ein Begleiter dazukommen (ein Mitspieler geht, der Begleiter wechselt). Darum entstehen alle im ersten Bild der Karte, noch zur Ladezeit.
    if (!this.mates) { this.mates = true; if (s.role !== 'solo') for (const _ of prewarmFigures(Companions.all().map((c) => (c.look ? { id: c.id, look: c.look } : c.id)), this.q())); }
    this.mateId = view ? this.nearestMate(s, view) : 0;
    for (const a of s.state.actors) {
      seen.add(a.id); let f = figs.get(a.id); if (!f) { f = createFigure(a, this.q()); figs.set(a.id, f); this.scene.add(f.root); }
      const st = this.stops.get(a.id) ?? 0; if (st > 0) st - dt > 0 ? this.stops.set(a.id, st - dt) : this.stops.delete(a.id);
      const x = lerp(a.px, a.x, al), z = lerp(a.pz, a.z, al); f.root.position.set(x, a.y, z); f.root.rotation.y = lerpAngle(a.pf, a.facing, al); f.update(a, st > 0 ? dt * 0.06 : dt, s);
      if (a === view) u.uHero.value.set(x, 0, z); else if (a.id === this.mateId) { mate = true; u.uHero2.value.set(x, 0, z); }
    }
    if (!mate) u.uHero2.value.set(1e4, 0, 1e4); for (const [id, f] of figs) if (!seen.has(id)) { this.scene.remove(f.root); f.dispose(); figs.delete(id); this.stops.delete(id); }
  }
}
