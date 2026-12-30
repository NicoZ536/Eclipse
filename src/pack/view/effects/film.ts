/** Eigene Effekte in Filmen: ein Zeichenkasten auf der Bühne des Filmsystems, der jede Stelle der Filmzeit zeigen kann. */
import { createKit, type FxKitImpl } from '../../../render/fx/kit';
import type { FxCtx } from '../../../render/fx/types';
import type { FilmStage } from '../../../render/film/stage';
import type { DriftDoc } from '../../shape/cutscenes';
import { isOwn } from '../../shape/effects';
import { effectsView } from '../effects';
import { type Watch, adopt, drop } from './hook';

/** längster Schritt, in dem Schichten nachgeholt werden (s) */ const STEP = 0.05;
export class FilmFx {
  private kit: FxKitImpl | null = null; private watch: Watch | null = null; private t = NaN; private begun = new Map<DriftDoc, number>();
  constructor(private st: FilmStage) {}
  private open(): Watch {
    if (this.watch) return this.watch; const { st } = this, none = () => {}, ctx = { scene: st.scene, q: st.d.q, u: st.u, tex: st.d.tex, /* Zusätzliche Lichter ließen die Bühne neu übersetzen; Leuchtendes strahlt auch so */ lights: { flash: none }, figure: () => undefined, shake: none, kick: none, flash: none, shock: none, hitstop: none, heightAt: () => 0 } as unknown as FxCtx;
    this.kit = createKit(ctx); this.watch = adopt(this.kit); this.watch.sound = (s) => { if (this.live) effectsView.now?.noise(s); }; return this.watch;
  }
  private live = true;
  /** Zeigt den Stand zur Filmzeit `t`. Ein Sprung holt die laufende Runde jedes Effekts nach. */
  show(drifts: readonly DriftDoc[], t: number): void {
    const list = drifts.filter((d) => isOwn(d.kind)); if (!list.length && !this.kit) return; const w = this.open(), kit = this.kit!, dt = t - this.t; if (dt === 0) return; const step = (h: number) => { w.update(h); kit.update(h, this.st.camera, null); };
    if (!(dt > 0 && dt < 0.3)) { this.begun.clear(); w.stop(); kit.reset(); const from = list.reduce((m, d) => Math.min(m, d.at <= t && t < d.to + 3 ? Math.max(d.at, t - 3) : m), t); this.live = false; let q = from; while (q < t - 1e-6) { this.start(list, q, w); const h = Math.min(STEP, t - q); step(h); q += h; } this.live = true; this.start(list, t, w); step(0.0001); }
    else { this.start(list, t, w); step(dt); } this.t = t;
  }
  private start(list: readonly DriftDoc[], t: number, w: Watch) {
    const v = effectsView.now; if (!v) return; for (const d of list) { if (t < d.at || t >= d.to) continue; const every = v.every(d.kind), round = Math.floor((t - d.at) / every); if (this.begun.get(d) === round) continue; this.begun.set(d, round); const [x, y, z] = d.pos ?? [0, 0, 0]; v.play(d.kind, { x, y, z, dir: d.turn === undefined ? 0 : (d.turn * Math.PI) / 180 }, w); }
  }
  rewind() { this.t = NaN; }
  dispose() { if (this.kit) { drop(this.st.scene); this.kit.dispose(); this.kit = this.watch = null; } }
}
