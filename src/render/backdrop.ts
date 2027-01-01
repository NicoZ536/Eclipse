import type * as THREE from 'three';
import type { Backdrop } from '../contracts/app';
import type { EnvDeps } from './environment';
import type { Theme } from './environment/theme';
import { createSelect } from './backdrop/select';
import { stageSteps, type Stage } from './backdrop/stage';
import { createTitle } from './backdrop/title';
import { films } from './film/film';
import { figureModelSteps } from './figures';
import { finishSteps, type Steps } from './figures/core/tables';
/** Eigenständige Menüszene mit Kamera; nutzt dieselben Materialien und Texturen wie die Spielwelt. */
export interface BackdropScene { /** Film: Farbe und Belichtung wechseln je Schnitt, Stufe und Umbau ruhen */ film?: boolean; /** Es liegt noch eine schwarze Fläche davor: Gezeichnet sähe es niemand, und was noch nicht übersetzt ist, hielte das Bild an */ dark?: boolean; scene: THREE.Scene; camera: THREE.PerspectiveCamera; theme: Theme; update(dt: number, aspect: number): void; /** gleich nach dem Zeichnen */ drawn?(picture: HTMLCanvasElement): void; dispose(): void }
type Deps = Omit<EnvDeps, 'scene'>;

/** Teure Bühnen überleben kurze Wechsel (Klasse, Titel ↔ Auswahl) und werden nach KEEP ungenutzt freigegeben. */
const KEEP = 6000;
interface Kept<T> { key: string; value: T; timer: number; busy: boolean }
class Keeper<T extends { dispose(): void }> {
  private slot: Kept<T> | null = null;
  take(key: string, make: () => T): T { const s = this.slot; if (s && s.key === key && !s.busy) { clearTimeout(s.timer); s.busy = true; return s.value; } if (s && !s.busy) this.free(); const value = make(); this.slot = { key, value, timer: 0, busy: true }; return value; }
  /** Liegt dafür schon etwas bereit, oder ist es gerade zu sehen? */ state(key: string): 'free' | 'busy' | null { const s = this.slot; return s?.key === key ? (s.busy ? 'busy' : 'free') : null; }
  /** Nach Gebrauch zurückgeben; gehört der Wert nicht mehr zum Platz, sofort freigeben */
  give(v: T) { const s = this.slot; if (!s || s.value !== v) { v.dispose(); return; } s.busy = false; s.timer = window.setTimeout(() => this.free(), KEEP); }
  private free() { const s = this.slot; if (!s) return; clearTimeout(s.timer); this.slot = null; s.value.dispose(); }
}
const stages = new Keeper<Stage>(), titles = new Keeper<BackdropScene>();

export function createBackdrop(b: Backdrop, d: Deps, compile: (s: BackdropScene) => Steps = function* () {}): BackdropScene | null {
  if (b.kind === 'film') { const f = films.take(b.id, b.cast, d, compile); f.used = true; return f; }
  if (b.kind === 'select') { const s = stages.take(d.q.tier, () => finishSteps(stageSteps(d))); return createSelect(b, d, s, () => stages.give(s)); }
  const t = titles.take(d.q.tier, () => createTitle(d)); return { scene: t.scene, camera: t.camera, theme: t.theme, update: t.update, dispose: () => titles.give(t) };
}
/** So lange (ms) wartet die Heldenwahl auf die Modelldatei ihres Helden. Danach geht sie mit seinem Bauplan auf wie früher immer, und das Netz wechselt, sobald die Datei da ist. */ const FILE_MS = 500;
/** Die Bühne der Heldenwahl in Schritten: Modell des Helden, Halle, Szene. Am Stück hielt sie die Seite an. `null`: Ihre Halle ist noch im Bild, der Wechsel kostet dann fast nichts. */
export function* selectSteps(b: Extract<Backdrop, { kind: 'select' }>, d: Deps): Steps<BackdropScene | null> {
  const { tier } = d.q; const model = figureModelSteps(b.classId, b.look, 1);
  for (let r = model.next(), since = 0; !r.done; r = model.next()) { if (r.value !== 'wait') since = 0; else if (performance.now() - (since ||= performance.now()) > FILE_MS) { finishSteps(model); break; } yield r.value; } yield; if (stages.state(tier) === 'busy') return null;
  if (!stages.state(tier)) { const s = yield* stageSteps(d); if (stages.state(tier)) s.dispose(); else { stages.take(tier, () => s); stages.give(s); } yield; } return createBackdrop(b, d);
}
