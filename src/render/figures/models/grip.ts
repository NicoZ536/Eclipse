/**
 * Geschlossene Fäuste für Figuren, deren Körper aus einer Modelldatei kommt: Der Generator liefert nur offene Hände, der Griff läge sonst neben den Fingern.
 * Die offene Hand fällt in den Angaben weg (`drop` um die Hand, tools/modelle/angaben/<id>.json), hier entsteht an ihrer Stelle eine Faust um die Waffenachse.
 */
import { ARM_OUT, type V3 } from '../core/rig';
import type { Paint, Sculpt } from '../core/sculpt';
import { fist, handFrame } from '../parts/body';

export interface GripOpt {
  /** Größe der Faust, 1 = Hand eines Menschen */ size?: number;
  /** nackte Haut: punktiert statt schraffiert */ bare?: boolean;
  /** Stulpe über der Schnittkante am Handgelenk: Farbe, Halbmesser und Länge den Unterarm hinauf (m) */ cuff?: string; wrist?: number; up?: number;
  /** Faust entlang des Arms verschieben (m), größer 0 = zum Ellbogen */ lift?: number;
}
/** Hier umschließen die Finger von `fist` den Griff (Größe 1, Handrahmen) */ const HOLD: V3 = [-0.018, -0.088, 0];

/** Faust einer Seite; `s.plug` zeichnet sie nur an Figuren mit Modelldatei */
export function grip(s: Sculpt, side: 'L' | 'R', tone: string, o: GripOpt = {}): void {
  const p: Paint = { c: tone, raw: true, noise: 0, stipple: o.bare ?? false }, k = o.size ?? 1, r = o.wrist ?? 0.036 * k, up = o.up ?? 0.05, a = s.rig.at('handL'), w = s.rig.at('wpnL'), c = Math.cos(ARM_OUT), n = Math.sin(ARM_OUT), dx = w[0] - a[0], dy = w[1] - a[1];
  // Waffenpunkt im Rahmen der Hand; die Faust rückt so, dass er zwischen Fingern und Ballen liegt
  const at: V3 = [dx * c + dy * n - HOLD[0] * k, -dx * n + dy * c - HOLD[1] * k + (o.lift ?? 0), w[2] - a[2] - 0.006 * k];
  const draw = () => {
    s.at(at, [0, 0, 0], 1, () => fist(s, p, { size: k }));
    handFrame(s, () => s.loft([{ p: [0, up, 0], r: r * 0.94 }, { p: [0, up * 0.4, 0], r }, { p: [at[0] * 0.6, Math.min(-0.012, at[1] * 0.7), at[2] * 0.6], r: [r * 1.02, r * 1.1] }, { p: [at[0], at[1] - 0.014 * k, at[2]], r: [r * 0.8, r * 0.95] }], o.cuff ? { ...p, c: o.cuff, stipple: false } : p, { skin: ['foreL', 'handL'], seg: 8, caps: true, crease: 50 }));
  };
  s.plug(() => (side === 'L' ? draw() : s.right(draw)));
}
