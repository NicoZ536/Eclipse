/**
 * Eigene Schläge je Waffenart der Helden, nach Fähigkeit (`<waffe>_l1` … `_h`). Hier steht, was sich im Stil sonst mit einer anderen Waffe gleichen würde:
 * Schattensicheln reißen und scheren statt zu stechen. Arkanistin und Seelenrufer stehen in casts_arcanist.ts und casts_soulcaller.ts.
 * Die Zeiten kommen aus der Simulation; kurze Ausholbewegungen bleiben darum klein, damit nichts schnalzt.
 */
import type { V3 } from '../core/rig';
import { ARCANIST_ARMS } from './casts_arcanist';
import { SOULCALLER_ARMS } from './casts_soulcaller';
import type { MoveSet } from './clips';
import { strike, type Move } from './strikes';
import { family } from './weight';

type Three = [V3, V3, V3];
/** Sicheln: beide Hände zugleich, je Hand Ausholen, Berührung, Ende */
const reap = (R: Three, dR: Three, L: Three, dL: Three, o: Partial<Parameters<typeof strike>[0]> = {}): Move => strike({ load: [R[0], dR[0]], hit: [R[1], dR[1]], end: [R[2], dR[2]], off: L, offDir: dL, twist: 0.1, heft: 0.4, ...o });
const flip = (v: Three): Three => v.map(([x, y, z]) => [-x, y, z]) as Three;

// ---------------------------------------------------------------- Schattensicheln
const OPEN: [Three, Three] = [[[0.36, 0.02, 0.52], [-0.14, -0.12, 0.92], [-0.86, -0.06, 0.24]], [[0.9, 0.4, 0.1], [0.1, 0.1, 1], [-0.95, 0.1, -0.2]]];
const SHUT: [Three, Three] = [[[-0.84, 0.2, 0.1], [-0.2, -0.12, 0.92], [0.44, -0.3, 0.5]], [[-0.8, 0.5, -0.3], [-0.2, 0, 1], [0.85, -0.2, 0.3]]];
const SCYTHES: MoveSet = {
  // aus der Kreuzung vor der Brust reißen beide Sicheln nach außen
  shadowblades_l1: family([reap(OPEN[0], OPEN[1], [[-0.3, -0.16, 0.5], [0.14, -0.2, 0.9], [0.84, 0.2, 0.2]], flip(OPEN[1]), { pitch: 0.12, sink: 0.05, drive: 0.9 }), reap([[0.34, 0.3, 0.46], [-0.12, -0.02, 0.94], [-0.8, -0.5, 0.24]], [[0.8, 0.6, 0], [0.1, 0.1, 1], [-0.8, -0.5, 0.1]], [[-0.3, -0.5, 0.44], [0.12, -0.2, 0.92], [0.76, 0.5, 0.2]], [[-0.7, -0.5, 0.4], [0, 0.1, 1], [0.7, 0.7, -0.1]], { twist: -0.35, drive: 0.9 })]),
  // von außen zu wie eine Schere, die Klingen laufen über Kreuz
  shadowblades_l2: family([reap(SHUT[0], SHUT[1], [[0.84, 0.04, 0.1], [0.18, -0.22, 0.92], [-0.36, -0.12, 0.54]], [[0.8, 0.4, -0.4], [0.2, 0, 1], [-0.85, 0, 0.4]], { pitch: 0.16, sink: 0.06, drive: 0.9, lead: 'R' }), reap([[-0.7, 0.6, 0], [-0.16, -0.04, 0.94], [0.36, -0.62, 0.5]], [[-0.4, 0.8, -0.4], [-0.1, 0, 1], [0.6, -0.6, 0.4]], [[0.72, 0.56, 0], [0.16, -0.1, 0.94], [-0.3, -0.56, 0.56]], [[0.4, 0.8, -0.4], [0.1, 0, 1], [-0.6, -0.6, 0.4]], { pitch: 0.24, drive: 0.9, lead: 'R' })]),
  // beide Sicheln mähen tief im selben Bogen
  shadowblades_l3: family([reap([[-0.78, -0.4, -0.3], [-0.24, -0.4, 0.88], [0.6, -0.4, 0.5]], [[-0.7, 0.1, -0.7], [-0.4, 0, 0.95], [0.95, 0, 0]], [[0.02, -0.4, 0.7], [0.5, -0.4, 0.7], [0.82, -0.3, -0.2]], [[-0.7, 0.1, 0.7], [0.5, 0, 0.85], [0.85, 0, -0.5]], { twist: 1.15, sink: 0.16, pitch: 0.14 })]),
  // Sichelwurf: beide über die Schultern zurück, dann kreuzweise nach vorn geschleudert
  shadowblades_h: family([reap([[-0.52, 0.66, -0.3], [-0.06, 0.04, 0.97], [0.4, -0.5, 0.56]], [[-0.2, 0.4, -0.9], [0, 0.2, 1], [0.6, -0.5, 0.6]], [[0.52, 0.66, -0.3], [0.06, -0.06, 0.97], [-0.36, -0.56, 0.56]], [[0.2, 0.4, -0.9], [0, 0.2, 1], [-0.6, -0.5, 0.6]], { twist: 0.2, pitch: 0.36, drive: 1.4, hop: 0.16, heft: 0.7 })]),
};

export const ARMS: Record<'shade' | 'arcanist' | 'soulcaller', MoveSet> = { shade: SCYTHES, arcanist: ARCANIST_ARMS, soulcaller: SOULCALLER_ARMS };
