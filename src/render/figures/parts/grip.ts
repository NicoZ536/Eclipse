/** Greifende Hand für Figuren, deren Modellhand sich nicht schließen lässt (`haende.mjs` meldet „flach“): Sie fällt weg (`drop` in den Angaben), und diese Faust schließt sich um den Griff. Sonst schließt `haende.mjs` die Hände. */
import type { Paint, Sculpt } from '../core/sculpt';
import { fist } from './body';

/** `size` 1 = Hand eines Menschen von 1,8 m; `cuff` = Farbe eines Bündchens, das den Schnitt am Handgelenk verdeckt */
export function gripHand(s: Sculpt, side: 'L' | 'R', paint: Paint, size = 1.2, cuff?: Paint): void {
  const draw = () => {
    fist(s, paint, { size });
    const w = s.rig.at('handL'), e = s.rig.at('foreL'), l = Math.hypot(e[0] - w[0], e[1] - w[1], e[2] - w[2]) || 1, on = (t: number): [number, number, number] => [w[0] + ((e[0] - w[0]) * t) / l, w[1] + ((e[1] - w[1]) * t) / l, w[2] + ((e[2] - w[2]) * t) / l], r = 0.036 * size;
    s.loft([{ p: on(-0.012), r: r * 0.6 }, { p: on(-0.01), r }, { p: on(0.05 * size), r: r * 1.12 }, { p: on(0.052 * size), r: r * 0.6 }], cuff ?? paint, { skin: ['foreL', 'handL'], seg: 9, crease: 45, caps: true });
  };
  s.plug(() => (side === 'L' ? draw() : s.right(draw)));
}
