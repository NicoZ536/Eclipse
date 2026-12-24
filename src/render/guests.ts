import * as THREE from 'three';
import type { GameSession } from '../contracts/app';
import type { Actor } from '../contracts/sim';
import { hypot } from '../core/math';
import { forgetModel, hasModel, lookKey, type Figure } from './figures';
import type { RiggedFigure } from './figures/figure';
import type { FigureModel } from './figures/model';
import type { QualitySettings } from './quality';

type Rig = Figure & Partial<Pick<RiggedFigure, 'mesh' | 'model' | 'presence' | 'shown' | 'rest'>>;
/** Erscheinen und Verschwinden in s */ const COME = 0.45, GO = 0.35;
/** So viele der Nächsten tragen das feine Netz, */ const FINE = 2, /** mit so viel Vorsprung (m) für den, der es schon trägt */ KEEP = 0.8;
/** So viele Modelle bleiben liegen, wenn ihre Träger gegangen sind; jedes belegt einige Hundert Kilobyte */ const SPARE_MODELS = 8;
/** Ab diesem Takt (s je Bild) genügt jede zweite Haltung: Das sind immer noch mindestens 45 je Sekunde */ const FAST = 1 / 90;

interface Guest { a: Actor; f: Rig | null; /** Aussehen, das die Figur zeigt */ key: string; /** 0..1 sichtbar */ in: number; at: number; d: number; fine: boolean; /** aufgelaufene Zeit bis zur nächsten Haltung */ acc: number; out: boolean }
const keyOf = (a: Actor) => `${a.defId}|${lookKey(a.look)}|${a.tint ?? 0}`;

/**
 * Andere Spieler in der Zuflucht: reine Bilder neben den Figuren der Welt. Bis zu fünfzehn, darum sparsam: Außerhalb des Bildes ruht die Haltung,
 * nur die Nächsten tragen das feine Netz, Modelle entstehen in kleinen Schritten (die Nächsten zuerst) und werden wieder frei.
 */
export class Guests {
  private all = new Map<number, Guest>(); private frame = 0; private rank: Guest[] = []; /** Modelle in der Reihenfolge ihres letzten Gebrauchs */ private models = new Map<FigureModel, true>();
  constructor(private scene: THREE.Scene, private q: () => QualitySettings, private d: { make(a: Actor): Rig; /** grobes Netz */ coarse(m: FigureModel): THREE.BufferGeometry | undefined; /** Modell wird frei */ drop(m: FigureModel): void; /** Figuren der Welt */ used(): Iterable<Rig> }) {}
  get figures(): Rig[] { return [...this.all.values()].flatMap((g) => (g.f ? [g.f] : [])); }
  clear() { for (const g of this.all.values()) this.strip(g); this.all.clear(); this.rank.length = 0; }
  private strip(g: Guest) { if (!g.f) return; this.scene.remove(g.f.root); g.f.dispose(); g.f = null; }
  /** Liefert, wessen Modell als Nächstes gebaut werden soll. */
  sync(s: GameSession, dt: number, view: Actor | undefined): Actor | null {
    const list = s.visitors, { all } = this, frame = ++this.frame; if (!list?.length && !all.size) return null; const q = this.q(); let want: Guest | null = null, made = false;
    if (list) for (const a of list) { let g = all.get(a.id); if (!g) all.set(a.id, (g = { a, f: null, key: '', in: 0, at: 0, d: 0, fine: false, acc: 0, out: false })); g.a = a; g.at = frame; }
    const rank = this.rank; rank.length = 0;
    for (const [id, g] of all) {
      const { a } = g, here = g.at === frame; if (!here) { g.in -= dt / GO; if (g.in <= 0 || !g.f) { this.strip(g); all.delete(id); continue; } }
      g.d = view ? hypot(a.x - view.x, a.z - view.z) : 0;
      if (here && (!g.f || g.key !== keyOf(a))) { if (hasModel(a, q)) { if (!made) { made = true; this.dress(g); } } else if (!want || g.d < want.d) want = g; } // höchstens eine neue Figur je Bild
      if (!g.f) continue; if (here && g.in < 1) g.in = Math.min(1, g.in + dt / COME); g.d -= g.fine ? KEEP : 0; let i = rank.length; while (i > 0 && rank[i - 1]!.d > g.d) { rank[i] = rank[i - 1]!; i--; } rank[i] = g;
    }
    for (let i = 0; i < rank.length; i++) this.pose(rank[i]!, i, dt, s); if (made) this.tidy(); return want?.a ?? null;
  }
  private dress(g: Guest) {
    this.strip(g); const f = (g.f = this.d.make(g.a)); g.key = keyOf(g.a); this.scene.add(f.root); g.out = false; g.acc = 0; if (f.model) { this.models.delete(f.model); this.models.set(f.model, true); }
  }
  private pose(g: Guest, i: number, dt: number, s: GameSession) {
    const f = g.f!, a = g.a; f.root.position.set(a.x, a.y, a.z); f.root.rotation.y = a.facing; g.fine = i < FINE; g.acc += dt; const fading = f.presence !== g.in; if (f.presence !== undefined) f.presence = g.in;
    // Nicht im Bild: Er steht an seinem Ort, mehr braucht es nicht. Kommt er zurück, beginnt die Bewegung von vorn.
    const drawn = f.shown !== false; if (f.shown) f.shown = false; if (!drawn && !(fading && !g.out)) { g.out = true; g.acc = 0; return; } if (g.out) { g.out = false; f.rest?.(); g.acc = dt; }
    if (dt < FAST && !fading && (this.frame + i) % 2) return; f.update(a, g.acc, s); g.acc = 0; if (g.fine || !f.model?.far || !f.mesh) return; const c = this.d.coarse(f.model); if (c) f.mesh.geometry = c;
  }
  /** Über viele Stunden kommen viele Ausrüstungen vorbei. Was niemand mehr trägt, wird bis auf einen Vorrat wieder frei. */
  private tidy() {
    if (this.models.size <= SPARE_MODELS) return; const worn = new Set<FigureModel | undefined>(); for (const g of this.all.values()) worn.add(g.f?.model); for (const f of this.d.used()) worn.add(f.model);
    let spare = 0; for (const m of this.models.keys()) if (!worn.has(m)) spare++; for (const m of this.models.keys()) { if (spare <= SPARE_MODELS) return; if (worn.has(m)) continue; this.models.delete(m); this.d.drop(m); forgetModel(m); spare--; }
  }
}
