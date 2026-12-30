/** Sprechende Münder im Film: Zum Satz eines Darstellers bewegt sich sein Kiefer, über seiner eigenen lebendigen Miene. Gesichter ohne beweglichen Mund bleiben, wie sie sind. */
import { C } from '../../render/figures/anim/pose';
import type { RiggedFigure } from '../../render/figures/figure';
import type { FigureModel } from '../../render/figures/model';
import { setMien } from '../../render/figures/parts/fineface';

export class Speech {
  /** Darsteller → wie weit der Mund gerade offen steht */ private open = new Map<string, number>(); private taught = new WeakSet<RiggedFigure>();
  say(role: string, k: number) { this.open.set(role, k); } /** wie weit der Mund gerade offen steht */ now(role: string) { return this.open.get(role) ?? 0; }
  private wrap(role: string, m: Pick<FigureModel, 'life' | 'extra'>): Pick<FigureModel, 'life' | 'extra'> {
    const { life, extra } = m, now = () => this.open.get(role) ?? 0;
    return { life: (c) => { life?.(c); const k = now(); if (k > 0) c.P[C.jaw] = Math.max(c.P[C.jaw]!, k * 0.7); }, extra: (c) => { extra?.(c); const k = now(); if (k > 0) setMien(c, { talk: k }); } };
  }
  /** Modell eines eigenen Darstellers; die Vorlage im Vorrat bleibt unberührt */ model(role: string, m: FigureModel): FigureModel { return { ...m, ...this.wrap(role, m) }; }
  /** Darsteller des Schauplatzes: Sein Modell gehört ihm allein, darum genügt es, dort einmal anzusetzen. */
  teach(role: string, fig: RiggedFigure) { if (this.taught.has(fig)) return; this.taught.add(fig); Object.assign(fig.model, this.wrap(role, fig.model)); }
}
