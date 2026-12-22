import * as THREE from 'three';
import type { GameSession } from '../contracts/app';
import type { Actor } from '../contracts/sim';
import type { RegionId } from '../contracts/ids';
import { lerp, lerpAngle } from '../core/math';
import { Companions, Regions, Summons } from '../sim/registry';
import type { WorldUniforms } from './core/world';
import { createFigure, hasModel, lookKey, prewarmFigures, type Figure } from './figures';
import { thinGeometry } from './figures/core/lod';
import { IDLE_ACTOR, type RiggedFigure } from './figures/figure';
import type { FigureModel } from './figures/model';
import type { QualitySettings } from './quality';

/** Wessen Sicht gilt: der eigene Held, nach seinem Tod der lebende Partner. */
export function viewActor(s: GameSession): Actor | undefined {
  let me: Actor | undefined, mate: Actor | undefined; for (const a of s.state.actors) { if (a.id === s.localId) me = a; else if (a.kind === 'player' && !a.dead && !mate) mate = a; }
  return me && !me.dead ? me : mate ?? me;
}

/** Geister (Schattenbild, Seelenwächter, Spiegelbilder) zeichnen Tiefe, Körper und Umriss und kämen sonst ungekürzt: zu viert stehen bis zu neun davon im Bild */
const slimmed = new WeakSet<FigureModel>();
type Rig = Figure & Partial<Pick<RiggedFigure, 'mesh' | 'model' | 'mat'>>;
export function makeFigure(a: Actor, q: QualitySettings): Rig {
  const f: Rig = createFigure(a, q), m = f.model; if (q.tier === 'high' || !m?.ghost || slimmed.has(m)) return f;
  slimmed.add(m); m.geometry = thinGeometry(m.geometry, { body: 0.055, keep: 0.66, hull: m.height / 14, fine: new Set([m.rig.id('head')]) }); f.dispose(); return createFigure(a, q); // einmal je Modell
}
/** Zu dritt und zu viert: So viele Figuren dürfen zusammen das feine Netz tragen; die eigene, der Boss und die nächsten zuerst. Allein und zu zweit gilt nur die Staffelung der Figuren selbst. */
export const FINE_PARTY = 2;
/** Netz der Übrigen: Körper wie in der Ferne, die Hülle (nur für farbige Umrisse) gröber. Entsteht erst, wenn es gebraucht wird. */
const groupMesh = new WeakMap<FigureModel, THREE.BufferGeometry>();
const coarsen = (m: FigureModel, hero: boolean) => { const g = thinGeometry(m.solid ?? m.far!, { body: hero ? 0.075 : 0.09, keep: hero ? 0.6 : 0.5, hull: m.height / 14, drop: hero ? 0.004 : 0.008 }); groupMesh.set(m, g); return g; };

/** Alle Figuren der Welt: anlegen, bewegen, entfernen, Trefferstopp der Darstellung und Vorladen. */
export class FigureStage {
  readonly figs = new Map<number, Figure>(); private stops = new Map<number, number>(); private seen = new Set<number>(); private rank: { f: Rig; d: number; hero: boolean }[] = []; private coarse = new Set<Rig>(); /** Aussehen, mit dem eine Heldenfigur gebaut wurde */ private looks = new Map<number, string>(); /** Mitspieler, für den Bewuchs und Nebel ebenfalls weichen */ private mateId = 0; /** Begleiter dieses Aufbaus sind bereit */ private mates = false;
  constructor(private scene: THREE.Scene, private u: WorldUniforms, private q: () => QualitySettings) {}
  hitstop(ids: number[], sec: number) { for (const i of ids) this.stops.set(i, Math.max(sec, this.stops.get(i) ?? 0)); }
  clear() { for (const f of this.figs.values()) { this.scene.remove(f.root); f.dispose(); } this.figs.clear(); this.stops.clear(); this.looks.clear(); this.mates = false; }
  /** Netze der Gruppe: über das gemeinsame Kontingent hinaus das grobe Netz (Rang mit Vorsprung für den, der das feine schon trägt); ganz Zerfallenes zeichnet nichts mehr */
  private thin(s: GameSession, view: Actor | undefined) {
    const { rank, coarse, figs } = this; let heroes = 0; rank.length = 0; for (const a of s.state.actors) {
      const f: Rig | undefined = figs.get(a.id); if (a.kind === 'player' && !a.dead) heroes++; if (!f?.mesh) continue; f.root.visible = !(a.dead && f.mat!.u.uDissolve.value >= 1);
      if (view && f.model!.far) rank.push({ f, hero: a.kind === 'player', d: a === view || a.boss ? -1 : Math.hypot(a.x - view.x, a.z - view.z) - (a.kind === 'player' ? 2 : 0) + (coarse.has(f) ? 0.8 : 0) });
    }
    coarse.clear(); if (heroes < 3) return; rank.sort((p, q) => p.d - q.d); let built = false; // höchstens ein Netz je Bild bauen
    for (let i = FINE_PARTY; i < rank.length; i++) { const { f, hero } = rank[i]!, m = f.model!; let g = groupMesh.get(m); if (!g && !built) { built = true; g = coarsen(m, hero); } coarse.add(f); f.mesh!.geometry = g ?? m.far!; }
  }
  /**
   * Alle Modelle, die in diesem Gebiet auftauchen können, beim Laden bauen: Gegner, Boss, Beschwörungen, dazu der Schattling, den Rufer und Ereignisse überall holen. Ein Modell kostet 50 bis 400 ms am Stück; nach und nach
   * im laufenden Spiel gebaut, hielt jedes davon das Bild an. Gebaut wird je Sitzung und Stufe nur einmal. Zurück kommen Probefiguren zum Vorwärmen,
   * eine davon mit allen Zusatzhüllen (Flammen, Schild, Eis). Begleiter baut `sync` im Raum; allein wechseln sie nur in der Zuflucht, dort lädt die Welt ohnehin neu.
   */
  preload(region: RegionId): Figure[] {
    const r = Regions.find(region), hub = region === 'hub', ids = hub ? ['training_dummy'] : [...(r?.enemies ?? []).map((e) => e.id as string), ...(r?.boss ? [r.boss] : []), 'shadeling', ...Summons.all().map((s) => s.id)], q = this.q();
    for (const _ of prewarmFigures(ids, q)); const sample = (id: string, boss: boolean) => makeFigure({ ...IDLE_ACTOR, kind: 'enemy', team: 'foes', defId: id, boss: boss ? { phase: 1 } : null } as unknown as Actor, q);
    const figs = [...new Set([...ids, 'lost_soul'])].map((id) => sample(id, id === r?.boss)); // der Geist hat eigene Programme
    figs[0]?.tick(0.05, { shield: 1, statuses: [{ id: 'burn' }, { id: 'freeze' }] as Actor['statuses'] }); for (const f of figs.slice(1)) f.tick(0.05); return figs;
  }
  /** Der nächste lebende Mitspieler; der bisherige bleibt es, solange kein anderer deutlich näher steht. */
  private nearestMate(s: GameSession, view: Actor): number {
    let id = 0, bd = Infinity; for (const a of s.state.actors) { if (a.kind !== 'player' || a.dead || a === view) continue; const d = Math.hypot(a.x - view.x, a.z - view.z) - (a.id === this.mateId ? 1.5 : 0); if (d < bd) { bd = d; id = a.id; } } return id;
  }
  private add(a: Actor): Figure { const f = makeFigure(a, this.q()); this.figs.set(a.id, f); this.scene.add(f.root); if (a.kind === 'player') this.looks.set(a.id, lookKey(a.look)); return f; }
  /**
   * Umgezogen: Waffe, Rüstung oder Farbe der Figur stimmen nicht mehr. Der eigene Held wechselt sofort (das Fenster ist dabei noch offen), Mitspieler im Kampf erst danach,
   * wenn ihr Modell noch gebaut werden muss: Sonst stünde das Bild mitten im Gefecht.
   */
  private redress(a: Actor, f: Figure, own: boolean, danger: number): Figure {
    if (this.looks.get(a.id) === lookKey(a.look) || (!own && danger > 0.15 && !hasModel(a, this.q()))) return f; this.scene.remove(f.root); f.dispose(); return this.add(a);
  }
  sync(s: GameSession, dt: number) {
    const { seen, figs, u } = this, al = s.alpha, view = viewActor(s); let mate = false; seen.clear();
    // Im Raum kann jederzeit ein Begleiter dazukommen (ein Mitspieler geht, der Begleiter wechselt). Darum entstehen alle im ersten Bild der Karte, noch zur Ladezeit.
    if (!this.mates) { this.mates = true; if (s.role !== 'solo') for (const _ of prewarmFigures(Companions.all().map((c) => (c.look ? { id: c.id, look: c.look } : c.id)), this.q())); }
    this.mateId = view ? this.nearestMate(s, view) : 0;
    for (const a of s.state.actors) {
      seen.add(a.id); let f = figs.get(a.id); if (!f) f = this.add(a); else if (a.kind === 'player') f = this.redress(a, f, a.id === s.localId, s.state.mood.danger);
      const st = this.stops.get(a.id) ?? 0; if (st > 0) st - dt > 0 ? this.stops.set(a.id, st - dt) : this.stops.delete(a.id);
      const x = lerp(a.px, a.x, al), z = lerp(a.pz, a.z, al); f.root.position.set(x, a.y, z); f.root.rotation.y = lerpAngle(a.pf, a.facing, al); f.update(a, st > 0 ? dt * 0.06 : dt, s);
      if (a === view) u.uHero.value.set(x, 0, z); else if (a.id === this.mateId) { mate = true; u.uHero2.value.set(x, 0, z); }
    }
    if (!mate) u.uHero2.value.set(1e4, 0, 1e4); for (const [id, f] of figs) if (!seen.has(id)) { this.scene.remove(f.root); f.dispose(); figs.delete(id); this.stops.delete(id); this.looks.delete(id); }
    this.thin(s, view);
  }
}
