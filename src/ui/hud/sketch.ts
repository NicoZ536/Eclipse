import { turns } from '../../core/turns';

/** Zeichnet etwas nebenbei vor, damit es später sofort da ist: kleine Häppchen, höchstens ein Achtel der Zeit und nie, solange Gegner nah sind. */
export interface Sketchable { ready: boolean; advance(ms: number): boolean }
export class Sketch {
  private pause = 1; private item: Sketchable | null = null;
  constructor(private make: () => Sketchable, private clock = () => performance.now()) {}
  step(dt: number, calm: boolean) {
    if ((this.pause -= dt) > 0 || !calm || this.item?.ready || !turns.ask('karte')) return;
    const t = this.clock(); if (this.item) this.item.advance(1); else this.item = this.make(); // Anlegen kostet selbst ein Häppchen
    this.pause = (this.clock() - t) * 0.008;
  }
}
