/** Modell des kleinen Holzschilds neben den Katern: zwei Pfosten, vier Bretter, ein schmales Regenbrett und je Abzug ein Nagel. Vorderseite +z, Boden bei y = 0. */
import { FACE, PRINTS, SIGN } from '../../../data/keepsake';
import { box, ico, rock } from '../../geo/Part';
import { ExtraDefs } from '../../props';
import { beam, relight } from '../../props/stonework';

/** Vorderkante der Bretter, m */ export const FRONT = 0.034;
const BOARDS = 4, HIGH = FACE.h / BOARDS, NUDGE = [0.012, -0.016, 0.008, -0.01];
ExtraDefs.keepsake = { n: 1, build(k) {
  const post = k.wood({ c: '#7a5a42', lo: '#33221c', vary: 0.18, edge: 0.55 }), dark = k.wood({ c: '#7a583a', lo: '#38261a', vary: 0.12, edge: 0.45 }), nail = k.metal({ c: '#d2a552', lo: '#5e4520', vivid: true, edge: 0.8 });
  for (const s of [-1, 1]) { k.add(beam([s * 0.6, -0.1, -0.05], [s * 0.595, SIGN.mid + FACE.h / 2 + 0.02, -0.05], 0.085, 0.085, s + 4), post); k.add(rock(0.13, 0.09, 0.12, s + 6, 1, 6).move(s * 0.62, 0.02, -0.02), k.rock({ topAmt: 0.3 })); }
  for (let i = 0; i < BOARDS; i++) k.add(box(FACE.w + 0.02, HIGH - 0.006, 0.05, 0.01, 2).rough(0.004, 4, i * 5 + 2).move(NUDGE[i]!, SIGN.mid - FACE.h / 2 + HIGH * i + 0.003, FRONT - 0.026), dark);
  k.add(box(FACE.w + 0.12, 0.035, 0.17, 0.01, 3).rough(0.006, 3, 9).rotX(0.3).move(0, SIGN.mid + FACE.h / 2 + 0.012, 0.02), post);
  for (const p of PRINTS) { const r = p.h / 2 - 0.013; k.add(ico(0.0085, 1).move(p.x - Math.sin(p.turn) * r, SIGN.mid + p.y + Math.cos(p.turn) * r, FRONT + 0.013), nail); }
  relight(k, 1.5);
} };
