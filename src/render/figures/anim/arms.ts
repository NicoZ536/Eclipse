/**
 * Eigene Schläge je Waffenart der Helden, nach Fähigkeit (`<waffe>_l1` … `_h`). Hier steht, was sich im Stil sonst mit einer anderen Waffe gleichen würde:
 * Schattensicheln reißen und scheren statt zu stechen, der Seelenstab schöpft und zieht wie ein Hirtenstab, die Runenscheibe wird geworfen und gedreht, der Kristall gewuchtet, aus dem Buch werden Seiten gerissen.
 * Die Zeiten kommen aus der Simulation; kurze Ausholbewegungen bleiben darum klein, damit nichts schnalzt.
 */
import type { V3 } from '../core/rig';
import { GUARDIAN } from './arms_guardian';
import type { MoveSet } from './clips';
import type { Key } from './pose';
import { join, spell, strike, type Move } from './strikes';
import { family } from './weight';

type Three = [V3, V3, V3];
/** Sicheln: beide Hände zugleich, je Hand Ausholen, Berührung, Ende */
const reap = (R: Three, dR: Three, L: Three, dL: Three, o: Partial<Parameters<typeof strike>[0]> = {}): Move => strike({ load: [R[0], dR[0]], hit: [R[1], dR[1]], end: [R[2], dR[2]], off: L, offDir: dL, twist: 0.1, heft: 0.4, ...o });
const flip = (v: Three): Three => v.map(([x, y, z]) => [-x, y, z]) as Three;
/** Handlagen zu einer Bewegung hinzufügen */
const plus = (m: Move, ...k: Key[]): Move => ({ ...m, k: join(m.k, k) });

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

// ---------------------------------------------------------------- Seelenstab
const CROOK: MoveSet = {
  // schöpft mit dem Haken aus der Tiefe und wirft das Licht nach vorn
  soulstaff_l1: family([strike({ load: [[-0.46, -0.62, -0.12], [-0.3, 0.3, -0.9]], via: [[-0.42, -0.56, 0.42], [-0.3, -0.2, 0.94]], hit: [[-0.1, -0.2, 0.84], [-0.04, 0.34, 0.94]], end: [[0.06, 0.2, 0.7], [0.1, 0.94, 0.34]], off: [[0.24, -0.4, 0.5], [0.5, -0.3, 0.3], [0.62, 0, 0.1]], twist: 0.7, pitch: -0.12, sink: 0.1, drive: 0.8, heft: 0.35 })]),
  // die freie Hand zieht die Seele aus dem Haken und schickt sie los, der Stab bleibt aufrecht
  soulstaff_l2: family([spell({ more: [{ u: 0.3, R: [-0.16, -0.3, 0.7], dR: [0.05, 0.94, 0.34] }], R: [[0, -0.3, 0.7], [-0.36, -0.2, 0.5], [-0.46, -0.24, 0.42]], dR: [[0.24, 0.92, 0.3], [-0.1, 0.98, 0.1], [-0.16, 0.97, 0]], L: [[-0.12, 0.16, 0.46], [0.1, -0.02, 0.96], [0.34, 0.12, 0.84]], dL: [[-0.7, 0.6, 0.1], [0, 0.3, 1], [0.3, 0.7, 0.7]], twist: -0.9, pitch: 0.1, lead: 'R', drive: 0.7 }), strike({ more: [{ u: 0.3, R: [0, -0.4, 0.66], dR: [0.3, 0.9, 0.3] }], load: [[0.34, -0.5, 0.5], [0.9, 0.36, -0.1]], hit: [[-0.1, -0.26, 0.86], [0.1, 0.24, 0.96]], end: [[-0.5, 0.1, 0.6], [-0.44, 0.88, 0.2]], twist: -0.7, pitch: -0.1, sink: 0.06, drive: 0.7, heft: 0.35 })]),
  // stemmt den Stab quer über den Kopf: aus beiden Enden fahren die Strahlen
  soulstaff_l3: family([spell({ R: [[-0.2, -0.66, 0.46], [-0.42, 0.72, 0.34], [-0.42, 0.66, 0.38]], dR: [[0.75, 0.6, 0.2], [0.98, 0.14, 0.1], [0.98, 0.18, 0.1]], L: [[0.24, -0.66, 0.46], [0.42, 0.74, 0.32], [0.42, 0.7, 0.36]], dL: [[-0.4, 0.5, 0.7], [-0.4, 0.9, 0.1], [-0.4, 0.9, 0.1]], pitch: -0.24, lift: 1, sink: 0.12, drive: 0.4 })]),
  // Woge: holt weit aus und schiebt sie mit dem ganzen Leib flach vor sich her
  soulstaff_h: family([strike({ load: [[-0.62, -0.1, -0.34], [-0.7, 0.5, -0.5]], via: [[-0.74, -0.26, 0.42], [-0.96, 0.24, 0.1]], hit: [[-0.2, -0.3, 0.88], [-0.4, 0.16, 0.9]], end: [[0.52, -0.2, 0.62], [0.9, 0.3, 0.3]], off: [[-0.24, -0.2, 0.6], [0.2, -0.1, 0.92], [0.78, 0.06, 0.4]], offDir: [[-0.8, 0.3, 0.5], [0, 0.4, 0.9], [0.8, 0.4, 0.4]], twist: 1.2, pitch: 0.16, sink: 0.12, drive: 1.35, heft: 0.7 })]),
};

// ---------------------------------------------------------------- Runenfokus: die Scheibe schwebt über der Linken
const flick = (o: Partial<Parameters<typeof spell>[0]>): Move => spell({ R: [[0.3, -0.16, 0.5], [-0.24, 0.06, 0.95], [-0.62, 0.2, 0.74]], dR: [[0.8, 0.3, 0.5], [-0.2, 0.3, 0.95], [-0.7, 0.5, 0.5]], L: [[0.06, -0.3, 0.58], [0.4, -0.4, 0.3], [0.46, -0.42, 0.24]], twist: 0.6, pitch: 0.16, drive: 0.9, ...o });
const FOCUS: MoveSet = {
  // reißt eine Rune von der Scheibe und wirft sie im Ausfallschritt
  runefocus_l1: family([flick({}), flick({ R: [[0.26, -0.4, 0.54], [-0.14, 0.16, 0.95], [-0.24, 0.62, 0.66]], twist: 0.45, pitch: -0.1 })]),
  // stößt die Scheibe selbst nach vorn, die Rechte zieht auf
  runefocus_l2: family([spell({ R: [[-0.2, -0.2, 0.6], [-0.56, -0.2, -0.2], [-0.58, -0.24, -0.14]], L: [[0.44, -0.2, 0.16], [0.02, -0.02, 0.97], [0.06, -0.06, 0.93]], dL: [[0.2, 0.7, 0.6], [0, 0.2, 1], [0, 0.3, 0.95]], twist: -1.1, pitch: 0.18, lead: 'R', drive: 1.05 })]),
  // zieht die Scheibe wie einen Diskus flach von rechts nach links
  runefocus_l3: family([spell({ L: [[-0.52, -0.2, 0.42], [0.06, -0.04, 0.96], [0.74, 0.06, 0.52]], dL: [[-0.7, 0.4, 0.5], [0, 0.5, 0.9], [0.7, 0.5, 0.4]], R: [[-0.4, -0.46, 0.3], [-0.54, -0.3, 0.1], [-0.6, -0.1, -0.1]], twist: 1.1, pitch: 0.12, sink: 0.05, drive: 0.9 })]),
  // drei Runen im Fächer: beide Arme öffnen sich über der hochgeworfenen Scheibe
  runefocus_l4: family([spell({ R: [[-0.1, -0.72, 0.46], [-0.62, 0.26, 0.66], [-0.76, 0.16, 0.5]], dR: [[0.7, 0.5, 0.4], [-0.5, 0.7, 0.5], [-0.7, 0.6, 0.4]], L: [[0.02, -0.66, 0.5], [0.34, 0.5, 0.62], [0.44, 0.46, 0.54]], dL: [[-0.3, 0.8, 0.5], [0.3, 0.9, 0.3], [0.4, 0.9, 0.2]], twist: 0.2, pitch: -0.24, lift: 0.8, sink: 0.12, drive: 0.5 })]),
  // Runenring: dreht sich einmal um sich selbst, die Scheibe zieht den Kreis
  runefocus_h: family([plus(spell({ whirl: -1, R: [[-0.2, -0.3, 0.6], [-0.86, -0.06, 0.2], [-0.8, -0.2, 0.3]], dR: [[0.5, 0.4, 0.7], [-0.9, 0.3, 0.2], [-0.9, 0.3, 0.3]], L: [[-0.1, -0.36, 0.56], [0.88, -0.1, 0.24], [0.8, -0.24, 0.36]], dL: [[-0.4, 0.7, 0.5], [0.7, 0.7, 0.1], [0.6, 0.7, 0.2]], twist: 0.5, pitch: 0.18, sink: 0.16, drive: 0.3, lead: 'none', o: { swing: 0.2, follow: 0.16 } }), { u: 0.7, fR: [-0.1, 0, -0.1, 0.1], fL: [0.1, 0, 0.12] }, { u: 1.3, fR: [-0.14, 0, -0.14, 0.2], fL: [0.14, 0, 0.18] })]),
};

// ---------------------------------------------------------------- Kristall: schwer, will geworfen werden
const CRYSTAL: MoveSet = {
  // Schwung von unten wie beim Kegeln
  crystal_l1: family([spell({ L: [[0.42, -0.84, -0.26], [0.02, -0.04, 0.96], [-0.1, 0.44, 0.78]], dL: [[0.1, -0.3, -0.9], [0, 0.5, 0.86], [-0.1, 0.9, 0.3]], R: [[-0.4, -0.1, 0.66], [-0.56, -0.44, -0.1], [-0.6, -0.4, -0.2]], twist: -1.15, pitch: 0.2, sink: 0.14, lead: 'R', drive: 1 })]),
  // zieht ihn mit beiden Händen an die Hüfte und stößt ihn aus der Drehung ab
  crystal_l2: family([spell({ L: [[-0.36, -0.36, 0.52], [-0.1, -0.06, 0.95], [-0.08, -0.1, 0.92]], dL: [[-0.6, 0.6, 0.4], [-0.1, 0.4, 0.9], [-0.1, 0.4, 0.9]], R: [[-0.3, -0.5, 0.2], [0.16, -0.16, 0.92], [0.14, -0.2, 0.88]], dR: [[0.4, 0.6, 0.6], [0.1, 0.5, 0.86], [0.1, 0.5, 0.86]], twist: 1, pitch: 0.16, sink: 0.06, drive: 1.1 })]),
  // Prisma: mit beiden Händen über den Kopf gewuchtet und nach vorn geschleudert
  crystal_l3: family([plus(spell({ L: [[0.24, 0.76, 0.12], [-0.06, 0.08, 0.95], [-0.1, -0.46, 0.76]], dL: [[0.1, 0.9, -0.3], [0, 0.4, 0.9], [0, -0.3, 0.95]], R: [[-0.1, 0.7, -0.14], [0.08, 0, 0.94], [0.12, -0.52, 0.74]], dR: [[0, 0.6, -0.8], [0, 0.4, 0.9], [0, -0.3, 0.95]], pitch: 0.42, drive: 1.3, sink: 0.04 }), { u: 0.3, L: [0.42, 0.2, 0.7], dL: [0.1, 0.96, 0.2] }, { u: 0.86, root: [0, 0, 0, 0.1, 0] }, { u: 1.03, root: [0, 0, 0, 0.04, 0] }, { u: 1.12, root: [0, 0, 0, 0, 0] })]),
  // hebt ihn hoch und reißt mit der freien Klaue den Splitter am Ziel aus dem Boden
  crystal_h: family([spell({ L: [[0.3, -0.5, 0.5], [0.42, 0.66, 0.4], [0.42, 0.6, 0.44]], dL: [[0.1, 0.6, 0.7], [0.1, 0.98, 0.1], [0.1, 0.98, 0.1]], R: [[-0.2, -0.9, 0.42], [-0.3, 0.12, 0.86], [-0.3, 0.2, 0.8]], dR: [[0, -0.8, 0.6], [0, 0.6, 0.8], [0, 0.8, 0.6]], twist: 0.5, pitch: -0.16, lift: 0.8, sink: 0.2, drive: 0.6 })]),
};

// ---------------------------------------------------------------- Fluchbuch: liegt offen auf der Linken
const page = (o: Partial<Parameters<typeof spell>[0]> = {}): Move => spell({ R: [[0.3, -0.2, 0.56], [-0.3, 0.06, 0.92], [-0.66, 0.12, 0.66]], dR: [[0.8, 0, 0.6], [-0.2, 0.2, 0.97], [-0.8, 0.3, 0.5]], L: [[-0.02, -0.28, 0.6], [0.2, -0.42, 0.44], [0.2, -0.42, 0.44]], twist: -0.6, pitch: 0.08, drive: 0.5, lead: 'R', ...o });
const BOOK: MoveSet = {
  // reißt eine Seite heraus und wirft sie aus dem Handgelenk
  cursedbook_l1: family([page(), page({ R: [[0.3, -0.14, 0.52], [-0.1, 0.3, 0.88], [-0.36, 0.6, 0.6]], pitch: -0.06, twist: -0.4 })]),
  // schlägt das Buch nach vorn auf, die Seite fährt aus dem Falz
  cursedbook_l2: family([spell({ L: [[0.2, -0.16, 0.54], [-0.04, -0.1, 0.94], [0, -0.16, 0.86]], dL: [[-0.2, 0.9, -0.3], [0, 0.5, 0.9], [0, 0.6, 0.8]], R: [[0.3, -0.12, 0.36], [-0.52, -0.3, 0.3], [-0.56, -0.34, 0.3]], dR: [[0.8, 0.3, 0.3], [-0.6, 0.4, 0.6], [-0.6, 0.4, 0.6]], twist: -0.5, pitch: 0.12, drive: 0.7 })]),
  // zwei Seiten zugleich: drückt das Buch an die Brust und reißt beide Arme auf
  cursedbook_l3: family([spell({ L: [[-0.06, 0.12, 0.66], [0.36, 0.14, 0.76], [0.42, 0.08, 0.7]], dL: [[-0.6, 0.7, 0.2], [0.4, 0.7, 0.6], [0.4, 0.7, 0.6]], R: [[0.12, 0.22, 0.58], [-0.6, 0.2, 0.68], [-0.74, 0.14, 0.5]], dR: [[0.8, 0.4, 0.2], [-0.5, 0.5, 0.7], [-0.7, 0.5, 0.5]], pitch: -0.26, lift: 0.6, sink: 0.14, drive: 0.6, jaw: 0.6 })]),
  // Bannkapitel: hält das Buch von sich, liest es und schlägt mit der flachen Hand auf die Seite
  cursedbook_h: family([spell({ L: [[0.1, -0.2, 0.76], [0.02, -0.4, 0.7], [0.02, -0.36, 0.7]], dL: [[-0.1, 0.96, 0.2], [0, 0.8, 0.6], [0, 0.8, 0.6]], R: [[-0.2, 0.8, 0.2], [0.24, -0.24, 0.66], [0.24, -0.22, 0.66]], dR: [[0, 0.9, -0.4], [0.5, -0.5, 0.7], [0.5, -0.5, 0.7]], twist: 0.3, pitch: 0.24, sink: 0.18, drive: 0.7, jaw: 0.8 })]),
};
export const ARMS: Record<'guardian' | 'shade' | 'arcanist' | 'soulcaller', MoveSet> = { guardian: GUARDIAN, shade: SCYTHES, arcanist: { ...FOCUS, ...CRYSTAL }, soulcaller: { ...CROOK, ...BOOK } };
