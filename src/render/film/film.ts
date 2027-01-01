/** Filmszene als Menüszene des Renderers: baut die Schauplätze in Schritten vor, schneidet nach der Filmuhr und stellt die Kamera. */
import type { FilmCast, FilmId } from '../../contracts/film';
import { cameraAt, gameView, mixCam, shakeAt, type CamPose } from '../../film/camera';
import { castKey, theDeck, type Deck } from '../../film/deck';
import { barsFor, centreOf } from '../../film/frame';
import { scriptLost, scriptOf } from '../../film/late';
import { camOf, cutAt, type Cut, type SetId } from '../../film/script';
import type { BackdropScene } from '../backdrop';
import { seeFrom } from '../figures/core/stages';
import { finishSteps, waitFor, type Steps } from '../figures/core/tables';
import { Late } from '../../core/late';
import type { FilmSet } from './sets/common';
import { FilmStage, type Deps } from './stage';

/** Dauer des Hebens in die Spielsicht (s) */ export const LIFT = 3.4;
/** „noch nicht“ für die Schauplätze: endlich, damit Übergänge rechenbar bleiben */ const NEVER = 1e6;
/** Kulissen und ihre Requisiten kommen erst, wenn ein Film ansteht */ export const filmSets = new Late('Film', () => import('./sets'));
export class FilmScene implements BackdropScene {
  readonly film = true; readonly st: FilmStage; private sets = new Map<SetId, FilmSet>(); private work: Steps; /** getane Schritte des Vorbaus */ done = 0; private cut: Cut | null = null; built = false; failed = false; used = false; gone = false; /** vom Renderer: übersetzt und lädt hoch, was gerade steht */ compile: (() => Steps) | null = null;
  constructor(readonly id: FilmId, readonly cast: FilmCast, d: Deps) { this.st = new FilmStage(d); this.work = this.build(); }
  dark = false; get scene() { return this.st.scene; } get camera() { return this.st.camera; } get theme() { return this.st.theme; }
  private *build(): Steps {
    yield* waitFor(() => !!filmSets.fetch() || filmSets.failed, 60_000); const SETS = filmSets.now?.SETS; if (!SETS) throw new Error('Kulissen nicht geladen'); if (this.gone) return;
    yield* waitFor(() => !!scriptOf(this.id) || scriptLost(this.id), 60_000); const script = scriptOf(this.id); if (!script) throw new Error('Drehbuch nicht geladen'); if (this.gone) return;
    const order = [...new Set(script.cuts.map((c) => c.set))];
    for (const s of order) { const make = SETS[s]; if (!make) continue; const set = yield* make(this.st, this.cast, this.id); if (this.gone) { set.dispose(); return; } this.sets.set(s, set); yield; const c = script.cuts.find((x) => x.set === s)!, on = this.cut; if (this.compile && !on) { set.group.visible = true; set.enter(c.id); set.update({ cut: c.id, t: 0, dt: 0.016, live: 0, lift: NEVER }); this.st.settle(0); yield* this.compile(); if (!this.cut || this.sets.get(this.cut.set) !== set) set.group.visible = false; /* Läuft der Film inzwischen in diesem Schauplatz, bleibt er stehen */ } yield; }
  }
  /** so viel Arbeit am Vorbau, wie in `ms` passt; true = fertig */
  step(ms: number): boolean { if (this.built || this.failed || this.gone) return true; const end = performance.now() + ms; try { do { this.done++; const r = this.work.next(); if (r.done) { this.built = true; return true; } if (r.value === 'wait') return false; } while (performance.now() < end); } catch (e) { console.warn('Film: Szene ließ sich nicht bauen', e); this.failed = true; } return this.built || this.failed; }
  finish() { finishSteps(this.work); this.built = true; }
  /** die ersten Schauplätze stehen, es kann losgehen */ has(s: SetId) { return this.sets.has(s); }
  private clear() { this.st.lights.clear(); this.st.streaks.clear(); this.st.front.value.set(0, 1, -1e5, 6); this.st.lampA.intensity = this.st.lampB.intensity = 0; }
  /** Bild zur Filmzeit `t`; `dt` = verstrichene Zeit für Stoff und Atem */
  show(k: Deck, dt: number, aspect: number) {
    const t = k.clock.t, c = cutAt(k.script, t), set = c && this.sets.get(c.set); if (!set) return; const local = t - c.at, lift = Math.min(k.lift, NEVER) - c.at;
    const fresh = c !== this.cut; if (fresh) { const was = this.cut && this.sets.get(this.cut.set); if (was) was.group.visible = false; this.cut = c; set.group.visible = true; this.clear(); set.enter(c.id); }
    let p: CamPose = cameraAt(camOf(c), local, aspect, k.calm), rise = centreOf(barsFor(aspect)); if (c.set === 'road' && c.id === '8') { const w = Math.min(1, Math.max(0, (t - k.lift) / LIFT)); if (w > 0) { const e = w * w * w * (w * (6 * w - 15) + 10), g = local2game(gameView(0, 0, aspect, k.zoom)); p = mixCam(p, g, e); rise *= 1 - e; } }
    const j = k.calm || !c.jolts ? [0, 0, 0] as const : shakeAt(c.jolts, local), cam = this.st.camera; cam.fov = p.fov; cam.aspect = aspect; cam.position.set(p.p[0] + j[0], p.p[1] + j[1], p.p[2]); cam.up.set(0, 1, 0); cam.lookAt(p.l[0] + j[0] * 0.5, p.l[1] + j[1] * 0.5, p.l[2]); cam.rotateZ(p.roll + j[2]); cam.updateProjectionMatrix(); if (rise) { cam.projectionMatrix.elements[9] = -rise; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); } cam.updateMatrixWorld(true);
    if (fresh) seeFrom(cam); // Die Figuren wählen ihr Netz nach der Größe im Bild: gleich nach dem Schnitt aus der neuen Sicht
    set.update({ cut: c.id, t: local, dt, live: k.clock.live, lift });
    this.st.settle(k.clock.live);
  }
  update(dt: number, aspect: number) { const k = theDeck.now; if (!k || k.id !== this.id) return; if (!this.built && !this.failed) this.step(k.rolling ? 3 : 24); if (this.failed) k.stage = 'failed'; else if (this.built) k.stage = 'ready'; k.steps = this.done; k.onFrame(dt); this.dark = !k.rolling; /* siehe ui/film.ts: erst wenn die Uhr läuft, geht die erste Blende auf */ this.show(k, Math.min(dt, 0.1), aspect); }
  drawn(picture: HTMLCanvasElement) { theDeck.now?.onDrawn?.(picture); }
  /** Standbild (Werkzeug): Schnitt ohne Zeichnen bis zur Zeit durchspielen */
  still(k: Deck, t: number, aspect: number) { const c = cutAt(k.script, t), h = 1 / 30; this.cut = null; for (const s of this.sets.values()) s.group.visible = false; const first = k.script.cuts.filter((x) => x.set === c.set && x.at <= c.at && (x === c || x.at + x.dur >= c.at - 0.01)); let a = first[0]!.at; k.clock.seek(a); for (; a < t; a += h) { k.clock.seek(a); this.show(k, h, aspect); } k.clock.seek(t); this.show(k, h, aspect); }
  dispose() { this.gone = true; for (const s of this.sets.values()) s.dispose(); this.sets.clear(); this.st.dispose(); }
}
/** Spielkamera im Raum der Straße: Der Weg führt dort nach −z, in der Spielwelt nach (−x, −z) */
function local2game(g: CamPose): CamPose { const h = Math.hypot(g.p[0], g.p[2]); return { ...g, p: [0, g.p[1], h], l: [0, 0.7, 0] }; }

/** Hält die eine vorgebaute Filmszene zwischen Vorbereitung und Abspielen. */
export class FilmKeeper {
  private slot: { key: string; scene: FilmScene } | null = null;
  private key(id: FilmId, c: FilmCast, d: Deps) { return castKey(id, c) + d.q.tier; }
  prepare(id: FilmId, c: FilmCast, d: Deps, compile: (s: FilmScene) => Steps) { this.take(id, c, d, compile); }
  take(id: FilmId, c: FilmCast, d: Deps, compile: (s: FilmScene) => Steps): FilmScene { const key = this.key(id, c, d); if (this.slot?.key === key && !this.slot.scene.gone && !this.slot.scene.failed) return this.slot.scene; if (this.slot && !this.slot.scene.used) this.slot.scene.dispose(); const scene = new FilmScene(id, c, d); scene.compile = () => compile(scene); this.slot = { key, scene }; return scene; }
  /** Vorbau, solange noch nichts läuft */
  idle(ms: number) { const s = this.slot?.scene; if (s && !s.used && !s.built && !s.failed) s.step(ms); }
  drop() { if (this.slot && !this.slot.scene.used) this.slot.scene.dispose(); this.slot = null; }
}
export const films = new FilmKeeper();
