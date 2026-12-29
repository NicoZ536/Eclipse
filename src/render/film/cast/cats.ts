/**
 * Kuschel und Gizmo als Darsteller: Modelle, Farben, Haltungen und Gang sind die aus der Zuflucht (figures/models/cats*.ts), hier steht nur, wer wann was tut und wohin geht.
 * Ein Auftritt (`CatPart`) gilt je Einstellung und ergibt sich allein aus der Schnittzeit; darum stimmt er auch nach einem Stocken und im Standbild.
 *
 *   const { kuschel, gizmo } = yield* filmCats(st, this.group); this.cast.push(kuschel, gizmo);
 *   enter:  kuschel.perform({ from: [0, 0, 1.2], keys: [{ t: 0, pose: 'sit' }, { t: 2, act: 'yawn' }], legs: [{ t: 5, way: [[1, 0.4]], rot: 0 }] });
 *   update: kuschel.tick(t, dt);
 *
 * Es bleibt dabei: Den beiden passiert nichts, sie springen und fallen nicht, und niemand scheucht sie.
 */
import * as THREE from 'three';
import type { Actor } from '../../../contracts/sim';
import type { QualitySettings } from '../../quality';
import type { Steps } from '../../figures/core/tables';
import { figureModelSteps } from '../../figures';
import { IDLE_ACTOR } from '../../figures/figure';
import type { FigureModel } from '../../figures/model';
import { moodOf, type CatAct, type CatMood, type CatPose } from '../../figures/models/cats_mood';
import { Puppet } from '../puppet';
import { wake } from './kit';
import type { FilmStage, V } from '../stage';

export type CatName = 'kuschel' | 'gizmo';
/** Ab `t` gilt, was hier steht; was fehlt, bleibt. Übergänge macht der Kater selbst. */
export interface CatKey {
  t: number; pose?: CatPose; act?: CatAct; /** schläfrig 0..1, 1 = schläft */ doze?: number; /** sieht jemanden: trägt im Gehen den Schwanz hoch */ glad?: number; /** eine Hand liegt auf ihm */ pet?: number; /** Dauer eines Rufs (`act: 'meow'`) in s, siehe CRY in sim/world/cats.ts */ cry?: number;
  /** schaut auf diesen Punkt der Bühne; `null` = der Blick schweift */ see?: V | null; /** Freund sitzt links (+1) oder rechts (−1): Schwanz und Rücken liegen auf der anderen Seite */ mate?: 1 | -1;
}
/** Ein Weg ab `t`: Erst steht er auf und dreht sich, dann geht er in einem Bogen los und bremst am Ziel. Am Ende dreht er sich nach `rot`. */
export interface CatLeg { t: number; way: [x: number, z: number][]; rot?: number; /** Anteil des gewohnten Tempos */ brisk?: number }
export interface CatPart { /** Platz und Blick beim Schnitt */ from: [x: number, z: number, rot: number]; keys: CatKey[]; legs?: CatLeg[]; /** Boden unter ihm: Theke, Buch, Decke */ floor?: (x: number, z: number) => number }

/** Gangart wie in sim/world/cats.ts: Tempo m/s, Drehen rad/s, Anziehen und Bremsen m/s² */
const PACE: Record<CatName, number> = { kuschel: 0.84, gizmo: 0.72 }, TURN = 2.3, PULL = 1.9, HALT = 5, RATE = 60, EYE = 0.5;
/** s, bis er aus einer Haltung auf den Beinen ist */ const RISE: Partial<Record<CatPose, number>> = { sit: 0.75, loaf: 1.1, sphinx: 1.55, side: 2.6, belly: 3.5, curl: 2.6, stretch: 0.6, long: 0.3 };
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), turnTo = (a: number, b: number) => { const d = (b - a) % (Math.PI * 2); return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d; };

/** Weg der ganzen Einstellung, vorab in gleichen Schritten gerechnet: x, z, Blick, unterwegs (0/1) */
class Track {
  private readonly d: number[] = []; /** s, ab der alles ruht */ readonly end: number;
  constructor(name: CatName, p: CatPart) {
    let [x, z, rot] = p.from, v = 0; const put = (on: number) => this.d.push(x, z, rot, on); put(0);
    for (const leg of p.legs ?? []) {
      let t = (this.d.length / 4 - 1) / RATE; const pose = [...p.keys].reverse().find((k) => k.t <= leg.t && k.pose)?.pose ?? 'stand'; let rise = (RISE[pose] ?? 0) * (name === 'gizmo' ? 1.14 : 1);
      while (t < leg.t) { put(0); t += 1 / RATE; } const way = leg.way.slice(), dt = 1 / RATE;
      for (let n = 0; n < 60 * RATE; n++) {
        const to = way[0], want = to ? Math.atan2(to[0] - x, to[1] - z) : leg.rot ?? rot, off = turnTo(rot, want);
        if (!to && Math.abs(off) < 0.01) { rot = leg.rot ?? rot; break; } if (rise > 0) { rise -= dt; put(1); continue; }
        const most = TURN * (to ? 1 : clamp(Math.abs(off) * 1.4, 0.25, 0.8)) * dt; rot += clamp(off, -most, most);
        if (to) { const d = Math.hypot(to[0] - x, to[1] - z); if (d < (way.length > 1 ? 0.3 : 0.02)) { way.shift(); continue; } const go = Math.min(PACE[name] * (leg.brisk ?? 1), 0.14 + d * 1.6) * clamp(1.25 - Math.abs(off) * 0.9, 0.12, 1); v += clamp(go - v, -HALT * dt, PULL * dt); const s = Math.min(v * dt, d); x += Math.sin(rot) * s; z += Math.cos(rot) * s; } else v = 0;
        put(1);
      }
      v = 0; put(0);
    }
    this.end = (this.d.length / 4 - 1) / RATE;
  }
  at(t: number, o: { x: number; z: number; rot: number; on: boolean }) { const n = this.d.length / 4 - 1, f = clamp(t * RATE, 0, n), i = Math.min(Math.floor(f), Math.max(0, n - 1)), k = f - i, a = i * 4, b = Math.min(n, i + 1) * 4, d = this.d; o.x = d[a]! + (d[b]! - d[a]!) * k; o.z = d[a + 1]! + (d[b + 1]! - d[a + 1]!) * k; o.rot = d[a + 2]! + (d[b + 2]! - d[a + 2]!) * k; o.on = d[a + 3]! > 0 && f < n; return o; }
}

const p0 = new THREE.Vector3(), q0 = new THREE.Quaternion();
/** Innenleben der Laufzeitfigur, das ein neuer Auftritt frisch braucht */ type Inner = { reshape(): void; time: number };
export class FilmCat extends Puppet {
  /** Bleibt über alle Bilder derselbe: An ihm hängt die Stimmung */ private readonly who: Actor; readonly mood: CatMood; private part: CatPart = { from: [0, 0, 0], keys: [] }; private track: Track; private spot = { x: 0, z: 0, rot: 0, on: false }; /** Füllen von vorn und Stärke der Schraffur, wie nah am Kater in der Zuflucht */ light: [number, number] = [0.24, 0.32];
  constructor(model: FigureModel, q: QualitySettings, readonly name: CatName) {
    super(model, q, {}); this.who = { ...IDLE_ACTOR, kind: 'npc', defId: `npc_cat_${name}`, anim: { ...IDLE_ACTOR.anim } } as unknown as Actor; this.mood = moodOf(this.who); this.mood.seed = name === 'kuschel' ? 0 : 1; this.track = new Track(name, this.part);
  }
  /** Neue Einstellung: Er ist schon in der ersten Haltung, nichts blendet von vorher herüber. */
  perform(p: CatPart) { this.part = p; this.track = new Track(this.name, p); Object.assign(this.mood, { pose: 'sit', act: '', pet: 0, yaw: 0, pitch: 0, gaze: 0, drowsy: 0, mate: this.name === 'kuschel' ? 1 : -1, glad: 0, cry: 0.8 }); this.feel(0); const f = this.fig as unknown as Inner; f.reshape(); f.time = this.name === 'kuschel' ? 3 : 11; wake(this.fig); this.place(0); }
  /** Unterwegs? */ get walking() { return this.spot.on; } /** Zeit, zu der er am Ziel steht und sitzt */ get arrives() { return this.track.end; }
  private feel(t: number) {
    const m = this.mood; let see: V | null = null; for (const k of this.part.keys) { if (k.t > t) break; if (k.pose) m.pose = k.pose; if (k.act !== undefined) m.act = k.act; if (k.doze !== undefined) m.drowsy = k.doze; if (k.glad !== undefined) m.glad = k.glad; if (k.pet !== undefined) m.pet = k.pet; if (k.cry !== undefined) m.cry = k.cry; if (k.mate) m.mate = k.mate; if (k.see !== undefined) see = k.see; }
    if (this.spot.on) { m.pose = 'stand'; } const r = this.root.position, off = see ? turnTo(this.spot.rot, Math.atan2(see[0] - r.x, see[2] - r.z)) : 9;
    if (see && Math.abs(off) < 2.2) { m.gaze = 1; m.yaw = clamp(off, -1.15, 1.15); m.pitch = clamp(Math.atan2(see[1] - r.y - EYE, Math.max(0.35, Math.hypot(see[0] - r.x, see[2] - r.z))), -0.5, 0.55); } else { m.gaze = 0; m.yaw = m.pitch = 0; }
  }
  private place(t: number) { const s = this.track.at(t, this.spot); this.root.position.set(s.x, this.part.floor?.(s.x, s.z) ?? 0, s.z); this.root.rotation.y = s.rot; }
  override tick(t: number, dt: number) { this.t = t; this.place(t); this.feel(t); const h = Math.max(dt, 1e-4); this.who.anim.t += h; this.fig.update(this.who, h, null); this.fig.soften(...this.light); this.root.updateMatrixWorld(true); }
  override reset() { this.perform(this.part); }
  /** Etwas im Maul tragen: legt `o` quer zwischen die Zähne. `off` im Maß des Katers (m): quer, hoch, vor */
  carry(o: THREE.Object3D, off: V = [0, 0, 0]) { const f = this.fig, h = f.model.rig.id('head'); f.boneWorld(h, p0, off[0], off[1] - 0.02, off[2] + 0.082); o.position.copy(p0); this.root.getWorldQuaternion(q0); o.quaternion.copy(q0).multiply(f.S.q[h]!); }
  /** Punkt auf dem Kater, z. B. für eine streichelnde Hand: Knochen und Versatz in seinem Maß */
  point(bone: string, out: THREE.Vector3, off: V = [0, 0, 0]) { return this.fig.boneWorld(this.fig.model.rig.id(bone), out, ...off); }
}

/** Beide Kater auf die Bühne holen: volles Netz, wie in der Nahaufnahme der Zuflucht */
export function* filmCats(st: FilmStage, parent: THREE.Object3D): Steps<Record<CatName, FilmCat>> {
  const make = function* (name: CatName): Steps<FilmCat> { const c = new FilmCat(yield* figureModelSteps(`npc_cat_${name}`, null, 1), st.d.q, name); c.root.matrixAutoUpdate = true; parent.add(c.root); return c; };
  const kuschel = yield* make('kuschel'); yield; const gizmo = yield* make('gizmo'); yield; return { kuschel, gizmo };
}
