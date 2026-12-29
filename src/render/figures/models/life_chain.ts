/**
 * Leben auf der Kette am Himmel: Kriecher, Flickgeselle und die zwei Schmiede. Arnulf ist alt und schwer, jeder Schlag ist Arbeit; Frauke spielt mit dem Hammer, den er kaum noch hebt.
 * Beide hängen an der Kette: Sie steigen nicht in den Kampf ein, sie unterbrechen die Arbeit.
 */
import { C, type Key } from '../anim/pose';
import { also, type Add } from './bosses_labour';
import { brace, bell, draw, heft, reelAs, swing, tow, type Life } from './life_kit';
import { seen } from './wardens_a_kit';

/** Funkenschlag: kurze harte Rucke in der Faust, während geschweißt oder geschraubt wird */
const sparks = (k: number, a = 0.4, b = 2): Add => (p, t, u) => { const w = bell(u, a, a + 0.15, b - 0.1, b) * k, s = Math.sin(t * 9) ** 3; p[C.R + 2]! += 0.06 * s * w; p[C.R + 1]! += 0.05 * Math.sin(t * 27) * w; p[C.chest + 1]! += 0.08 * s * w; p[C.hipR + 1]! += 0.05 * s * w; p[C.head + 2]! += 0.08 * Math.sin(t * 2.3) * w; p[C.head]! -= 0.12 * bell(Math.sin(t * 1.7), 0.7, 0.9, 1.1, 1.2) * w; };
/** Boden klingt nach: der Schlag läuft vom Hammer durch die Arme bis in den Nacken */
const ring = (k: number): Add => (p, t, u) => { if (u < 1.08 || u > 2.2) return; const e = Math.min(1, (u - 1.08) * 14) * Math.exp(-(u - 1.08) * 3.2) * k; p[C.R + 1]! += 0.05 * Math.sin(t * 57) * e; p[C.chest]! += 0.05 * Math.sin(t * 49) * e; p[C.head]! += 0.09 * Math.sin(t * 53 + 1) * e; p[C.L + 1]! += 0.05 * Math.sin(t * 51) * e; };

// ---------------------------------------------------------------- Flickgeselle
/** Panzerblech anschweißen: hält die Naht mit der Linken, drückt mit dem Schlüssel, dreht den Kopf vom Licht weg; dann ein Klaps, sitzt */
const WELD: Key[] = seen([
  { u: 0.3, hip: [0, -0.2, 0.04], hipR: [0.12, 0.1, 0], spine: [0.24, 0, 0], chest: [0.18, 0, 0], head: [0, 0.1, 0.1], R: [-0.2, -0.2, 0.66], dR: [0.3, 0, 0.95], L: [0.24, -0.16, 0.7], dL: [-0.3, 0.6, 0.7], fR: [-0.1, 0, -0.2], fL: [0.1, 0, 0.24] },
  { u: 0.86, hip: [0, -0.26, 0.08], hipR: [0.16, 0.1, 0], spine: [0.28, 0, 0], chest: [0.2, 0, 0], head: [0, 0.6, 0.2], R: [-0.16, -0.14, 0.76], dR: [0.3, 0, 0.95], L: [0.26, -0.06, 0.74], dL: [-0.3, 0.6, 0.7] },
  { u: 1.06, hip: [0, -0.16, 0.14], hipR: [0.1, 0.24, 0], spine: [0.16, 0.1, 0], chest: [0.1, 0.16, 0], head: [-0.2, -0.1, 0], R: [-0.4, 0.3, 0.4], dR: [-0.2, 0.9, 0.3], L: [0.2, 0.0, 0.9], dL: [0, 0.6, 0.8], fR: [-0.1, 0, -0.3, 0.4], fL: [0.1, 0, 0.32] },
  { u: 1.7, hip: [0, -0.1, 0.06], spine: [0.06, 0, 0], chest: [0, 0, 0], head: [-0.2, 0, 0.1], R: [-0.4, 0.1, 0.4], dR: [-0.3, 0.9, 0.2], L: [0.4, -0.2, 0.6] },
]);

export const CHAIN_LIFE: Record<string, Life> = {
  // Kriecher: hat keine Beine, spannt sich wie eine Feder
  link_crawler: { tense: 0.8, wind: { dash: heft(1.6), sweep: also(swing(1.3), tow(1, 9)) } },
  link_mender: { usual: 0.8, wind: { throw: swing(1), sweep: swing(1), channel: sparks(1.3, 0.3, 2.3), mender_weld: sparks(0.8, 0.3, 0.97) }, moves: { mender_weld: { k: WELD, o: { strike: true, heft: 0.3, fullBody: true, blend: 0.18 } } } },
  // Die Schmiede bringen ihre Bewegungen selbst mit (smiths_moves.ts)
  chain_daughter: { tense: 0.7, wind: { wk_lanes: tow(0.5, 7), wk_tug: also(draw(0.4), brace(0.6, 1.15, 1.95, 7)) }, stagger: reelAs('shake', 1), fall: 0.8 },
  chain_father: { tense: 1, wind: { ar_sweep: tow(0.7, 4.6), ar_rings: ring(1.2), ar_slam: ring(1), ar_tug: brace(0.8, 1.15, 1.95, 5) }, stagger: reelAs('rise', 1), fall: 1.3 },
};
