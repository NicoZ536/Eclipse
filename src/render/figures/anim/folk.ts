/**
 * Verhalten von Menschen in Aufträgen und das Tragen: Wer begleitet oder befreit wird, wartet, duckt sich, betet, liest, sucht, wehrt ab, atmet auf und dankt; ein Held mit einer Last hält sie mit beiden Händen.
 * Dauerhaltungen (`Manner`) sind kurze Schleifen über der Grundhaltung und werden weich ineinander geblendet, einmalige Regungen (`FOLK_ACTS`) laufen über die Gesten in figure.ts.
 * Entschieden wird allein nach dem, was der Spielstand ohnehin zeigt: Abstände, Tempo, Leben und Auftrag. Darum gilt es auf jedem Gerät im Raum gleich.
 */
import type { Actor, Interactable, QuestState } from '../../../contracts/sim';
import type { GameSession } from '../../../contracts/app';
import type { V3 } from '../core/rig';
import type { StyleId } from './clips';
import { bakeMove } from './clips';
import { talk } from '../../talkcam';
import { g } from './gestures';
import { GAIT, type Gait } from './locomotion';
import { Spring, sin } from './motion';
import { C, newPose, poseOf, sampleClip, type Clip, type Key, type Pose } from './pose';
import { listener } from './stir';
import type { Move } from './strikes';
import { TRADES, around, loop, type Trade } from './trades';
import { clamp01, lerp } from '../../../core/math';

const KNEEL: Partial<Key> = { two: 0, hip: [0, -0.54, 0], fR: [-0.1, 0.02, -0.46, 1.3], fL: [0.12, 0, 0.26] };
const DUCK: Partial<Key> = { two: 0, hip: [0, -0.46, -0.04], hipR: [0.18, 0, 0], spine: [0.32, 0, 0], chest: [0.26, 0, 0], R: [0.24, 0.42, 0.22], dR: [0.7, 0.5, -0.4], L: [-0.24, 0.44, 0.2], dL: [-0.7, 0.5, -0.4], fR: [-0.1, 0, -0.2, 0.4], fL: [0.1, 0, 0.16, 0.1] };

export type Manner = 'trade' | 'caged' | 'slump' | 'wait' | 'wary' | 'duck' | 'pray' | 'read' | 'search' | 'wave' | 'load';
export const MANNERS: Record<Exclude<Manner, 'trade'>, readonly Move[]> = {
  /** umklammert die Stäbe, rüttelt, späht hinaus */
  caged: [loop(5.2, ...around({ two: 0, R: [-0.12, 0.0, 0.62], dR: [0, 0.96, 0.2], L: [0.12, 0.04, 0.6], dL: [0, 0.96, 0.2], hip: [0, -0.08, 0.06], fR: [-0.06, 0, -0.18, 0.2], fL: [0.06, 0, 0.14] },
    { u: 0, spine: [0.16, 0, 0], chest: [0.1, 0, 0], head: [-0.06, 0.3, 0.1] }, { u: 1.4, spine: [0.18, 0, 0], chest: [0.12, 0, 0], head: [-0.08, -0.35, -0.08] }, { u: 2.1, spine: [0.2, 0, 0], chest: [0.12, 0, 0], head: [0.1, 0, 0] },
    { u: 2.3, spine: [0.02, 0, 0], chest: [-0.06, 0, 0], head: [-0.14, 0, 0], hip: [0, -0.06, -0.06] }, { u: 2.45, spine: [0.22, 0, 0], chest: [0.14, 0, 0], head: [0.04, 0, 0], hip: [0, -0.1, 0.08] }, { u: 2.62, spine: [0.02, 0, 0], chest: [-0.06, 0, 0], head: [-0.14, 0, 0], hip: [0, -0.06, -0.06] }, { u: 2.8, spine: [0.22, 0, 0], chest: [0.14, 0, 0], head: [0.04, 0, 0], hip: [0, -0.1, 0.08] }, { u: 3.5, spine: [0.24, 0, 0], chest: [0.16, 0, 0], head: [0.26, 0, 0.12] })),
  ],
  /** sitzt entmutigt, Stirn auf den Knien */
  slump: [loop(5.6, ...around({ two: 0, hip: [0, -0.66, -0.08], hipR: [-0.1, 0, 0], fR: [-0.1, 0, 0.3, -0.1], fL: [0.1, 0, 0.26, -0.1], R: [0.26, -0.36, 0.46], dR: [0.86, 0.1, 0.4], L: [-0.26, -0.38, 0.44], dL: [-0.86, 0.1, 0.4] },
    { u: 0, spine: [0.5, 0, 0], chest: [0.36, 0, 0], head: [0.5, 0, 0.05] }, { u: 1.7, spine: [0.47, 0, 0], chest: [0.32, 0, 0], head: [0.46, 0, 0.08] }, { u: 3, spine: [0.5, 0, 0], chest: [0.36, 0, 0], head: [0.5, 0.05, 0] }, { u: 3.7, spine: [0.38, 0, 0], chest: [0.24, 0, 0], head: [-0.1, 0.35, 0] }, { u: 4.6, spine: [0.4, 0, 0], chest: [0.26, 0, 0], head: [-0.05, -0.2, 0] })),
  ],
  /** zurückgeblieben: Hand über den Augen, winkt den Helden nach */
  wait: [loop(5, ...around({ two: 0, fR: [-0.05, 0, -0.1], fL: [0.05, 0, 0.12] },
    { u: 0, L: [-0.24, 0.34, 0.4], dL: [-0.9, 0.3, 0.2], chest: [0, 0.16, 0], head: [-0.06, 0.35, 0], hip: [0.03, -0.04, 0.02] }, { u: 1.1, L: [-0.24, 0.36, 0.4], dL: [-0.9, 0.3, 0.2], chest: [0, -0.18, 0], head: [-0.06, -0.4, 0], hip: [-0.03, -0.04, 0.02] },
    { u: 1.8, L: [0.4, 0.72, 0.2], dL: [0.2, 1, 0.1], chest: [-0.06, 0, 0.05], head: [-0.12, 0, 0], hip: [0, 0.01, 0.02] }, { u: 2.1, L: [0.62, 0.62, 0.16], dL: [0.6, 0.8, 0.1], chest: [-0.06, 0, -0.03], head: [-0.12, 0, 0], hip: [0, 0.01, 0.02] }, { u: 2.4, L: [0.3, 0.76, 0.2], dL: [-0.1, 1, 0.1], chest: [-0.06, 0, 0.05], head: [-0.12, 0, 0], hip: [0, 0.01, 0.02] }, { u: 2.7, L: [0.62, 0.62, 0.16], dL: [0.6, 0.8, 0.1], chest: [-0.06, 0, -0.03], head: [-0.12, 0, 0], hip: [0, 0.01, 0.02] },
    { u: 3.4, L: [0.3, -0.5, 0.3], dL: [0.1, -0.4, 0.9], chest: [0.06, 0, 0], head: [0.16, 0.1, 0], hip: [0.05, -0.05, 0] }, { u: 4.3, L: [0.3, -0.54, 0.3], dL: [0.1, -0.4, 0.9], chest: [0.04, 0.05, 0], head: [0.02, -0.2, 0], hip: [-0.05, -0.05, 0] })),
  ],
  /** Gefahr in der Nähe: geduckt, Hände abwehrbereit, weicht mit dem Leib zurück */
  wary: [loop(2.6, ...around({ two: 0, spine: [0.22, 0, 0], chest: [0.12, 0, 0], fR: [-0.08, 0, -0.24, 0.3], fL: [0.08, 0, 0.12] },
    { u: 0, hip: [0.02, -0.18, -0.08], R: [0.06, -0.02, 0.5], dR: [0.2, 0.9, 0.3], L: [-0.08, -0.1, 0.54], dL: [-0.2, 0.9, 0.3], head: [-0.16, 0.12, 0.05] }, { u: 0.7, hip: [-0.02, -0.21, -0.1], R: [0.1, 0.02, 0.48], dR: [0.2, 0.9, 0.3], L: [-0.06, -0.06, 0.52], dL: [-0.2, 0.9, 0.3], head: [-0.16, -0.2, -0.05] },
    { u: 1.3, hip: [-0.02, -0.19, -0.06], R: [0.04, -0.04, 0.52], dR: [0.2, 0.9, 0.3], L: [-0.1, -0.04, 0.52], dL: [-0.2, 0.9, 0.3], head: [-0.14, 0.3, 0] }, { u: 1.9, hip: [0.02, -0.22, -0.1], R: [0.08, 0.0, 0.48], dR: [0.2, 0.9, 0.3], L: [-0.08, -0.08, 0.5], dL: [-0.2, 0.9, 0.3], head: [-0.18, -0.05, 0.05] })),
  ],
  /** Gegner direkt da: kauert, Arme über dem Kopf, lugt kurz hervor */
  duck: [loop(3.2, ...around(DUCK, { u: 0, head: [0.4, 0, 0] }, { u: 1.2, head: [0.42, 0.05, 0.05], hip: [0.02, -0.48, -0.04] }, { u: 1.6, head: [-0.06, 0.4, 0], R: [0.12, 0.3, 0.34], spine: [0.26, 0.06, 0] }, { u: 2.1, head: [-0.02, 0.3, 0], R: [0.12, 0.3, 0.34], spine: [0.26, 0.06, 0] }, { u: 2.35, head: [0.46, 0, 0], hip: [0, -0.5, -0.05] }))],
  /** kniet, Hände gefaltet, wiegt sich */
  pray: [loop(6, ...around({ ...KNEEL, R: [0.3, -0.12, 0.44], dR: [0.12, 0.96, 0.2], L: [-0.3, -0.12, 0.44], dL: [-0.12, 0.96, 0.2] }, { u: 0, spine: [0.14, 0, 0], chest: [0.12, 0, 0], head: [0.4, 0, 0] }, { u: 1.9, spine: [0.2, 0, 0], chest: [0.16, 0, 0], head: [0.44, 0, 0.04] }, { u: 3.6, spine: [0.13, 0, 0], chest: [0.1, 0, 0], head: [0.38, 0, -0.03] }, { u: 4.4, spine: [0.02, 0, 0], chest: [-0.06, 0, 0], head: [-0.24, 0, 0], R: [0.3, 0.02, 0.46], L: [-0.3, 0.02, 0.46] }, { u: 5.2, spine: [0.04, 0, 0], chest: [-0.04, 0, 0], head: [-0.2, 0, 0.03], R: [0.3, 0.02, 0.46], L: [-0.3, 0.02, 0.46] }))],
  /** steht über der Inschrift: liest mit dem Finger, notiert, sieht sich um */
  read: [loop(6.4, ...around({ two: 0, hip: [0.04, -0.1, 0.04], fR: [-0.05, 0, -0.14, 0.1], fL: [0.05, 0, 0.16], R: [-0.14, -0.26, 0.5], dR: [0.3, 0.86, 0.3] }, { u: 0, L: [0.3, -0.2, 0.74], dL: [0, 0.2, 1], spine: [0.22, 0.1, 0], chest: [0.12, 0.05, 0], head: [0.2, 0.2, 0] }, { u: 1.2, L: [-0.04, -0.2, 0.78], dL: [-0.2, 0.2, 1], spine: [0.22, -0.06, 0], chest: [0.12, -0.05, 0], head: [0.2, -0.16, 0] }, { u: 1.6, L: [0.3, -0.3, 0.74], dL: [0, 0.1, 1], spine: [0.26, 0.1, 0], chest: [0.12, 0.05, 0], head: [0.24, 0.2, 0] }, { u: 2.7, L: [0, -0.3, 0.76], dL: [-0.2, 0.1, 1], spine: [0.26, -0.06, 0], chest: [0.12, -0.05, 0], head: [0.24, -0.14, 0] },
    { u: 3.3, L: [-0.34, -0.22, 0.48], dL: [-0.6, 0.3, 0.6], spine: [0.1, 0, 0], chest: [0.1, -0.05, 0], head: [0.36, -0.12, 0] }, { u: 3.6, L: [-0.42, -0.26, 0.5], dL: [-0.6, 0.3, 0.6], spine: [0.1, 0, 0], chest: [0.1, -0.05, 0], head: [0.36, -0.16, 0] }, { u: 3.9, L: [-0.32, -0.24, 0.48], dL: [-0.6, 0.3, 0.6], spine: [0.1, 0, 0], chest: [0.1, -0.05, 0], head: [0.36, -0.12, 0] }, { u: 4.2, L: [-0.42, -0.28, 0.5], dL: [-0.6, 0.3, 0.6], spine: [0.1, 0, 0], chest: [0.1, -0.05, 0], head: [0.34, -0.16, 0] }, { u: 5, L: [0.1, -0.3, 0.5], dL: [-0.2, 0.3, 0.9], spine: [0.02, 0.1, 0], chest: [0, 0.14, 0], head: [-0.1, 0.55, 0] }, { u: 5.6, L: [0.2, -0.26, 0.6], dL: [0, 0.2, 1], spine: [0.1, 0.1, 0], chest: [0.05, 0.05, 0], head: [0, 0.3, 0] }))],
  /** kniet und kramt: zieht etwas heraus, besieht es, wirft es zur Seite */
  search: [loop(4.6, ...around({ ...KNEEL, spine: [0.4, 0, 0], chest: [0.24, 0, 0], dR: [0, -0.7, 0.7], dL: [0, -0.7, 0.7] }, { u: 0, R: [0.04, -0.74, 0.5], L: [-0.04, -0.62, 0.4], head: [0.16, -0.1, 0] }, { u: 0.4, R: [0.0, -0.6, 0.36], L: [-0.06, -0.76, 0.52], head: [0.16, 0.12, 0], chest: [0.24, -0.1, 0] }, { u: 0.8, R: [0.08, -0.76, 0.52], L: [0.0, -0.6, 0.36], head: [0.16, -0.1, 0], chest: [0.24, 0.1, 0] }, { u: 1.2, R: [0.0, -0.62, 0.38], L: [-0.1, -0.78, 0.5], head: [0.2, 0.12, 0], chest: [0.24, -0.1, 0] },
    { u: 1.8, L: [-0.14, -0.12, 0.5], dL: [-0.2, 0.8, 0.5], R: [0.0, -0.6, 0.36], spine: [0.16, 0, 0], chest: [0.06, 0, 0], head: [0.14, 0.12, 0.05] }, { u: 2.6, L: [-0.12, -0.08, 0.5], dL: [0.2, 0.8, 0.5], R: [0.0, -0.6, 0.36], spine: [0.14, 0, 0], chest: [0.04, 0, 0], head: [0.1, 0.14, 0.14] }, { u: 2.95, L: [0.46, -0.3, 0.1], dL: [0.8, 0.2, 0.3], R: [0.0, -0.62, 0.36], spine: [0.2, 0.16, 0], chest: [0.1, 0.2, 0], head: [0.1, 0.1, 0] }, { u: 3.6, L: [-0.04, -0.6, 0.4], R: [0.06, -0.74, 0.5], head: [0.2, -0.05, 0] }))],
  /** am Ziel: winkt zum Abschied mit hohem Arm */
  wave: [loop(4.4, ...around({ two: 0, hip: [0, -0.02, 0], fR: [-0.04, 0, -0.06], fL: [0.04, 0, 0.08] }, { u: 0, L: [0.36, -0.3, 0.44], dL: [0.2, 0.6, 0.7], head: [-0.04, 0, 0.05] }, ...[0.5, 1, 1.5, 2].map((u, i) => ({ u, L: (i % 2 ? [0.6, 0.62, 0.2] : [0.3, 0.76, 0.24]) as V3, dL: (i % 2 ? [0.6, 0.8, 0.1] : [-0.2, 1, 0.1]) as V3, chest: [-0.08, 0, i % 2 ? -0.05 : 0.05] as V3, head: [-0.14, 0, i % 2 ? -0.06 : 0.06] as V3 })), { u: 2.7, L: [-0.4, -0.32, 0.3], dL: [-0.7, 0.5, 0.2], head: [0.2, 0, 0], spine: [0.1, 0, 0] }, { u: 3.6, L: [-0.4, -0.33, 0.3], dL: [-0.7, 0.5, 0.2], head: [0.05, 0, 0.05] }))],
  /** Last vor der Brust: beide Hände darunter, Rücken im Hohlkreuz, Knie weich */
  load: [loop(2.4, ...around({ two: 0, hipR: [-0.05, 0, 0], spine: [-0.08, 0, 0], chest: [-0.1, 0, 0] }, { u: 0, hip: [0, -0.09, -0.03], head: [-0.04, 0.05, 0] }, { u: 1.2, hip: [0, -0.1, -0.03], chest: [-0.12, 0, 0], head: [-0.02, -0.05, 0] }))],
};
/** Hände unter der Last. Kurze Waffen hängen nach unten und außen, lange stehen senkrecht neben der Kiste */
const LONG: ReadonlySet<StyleId> = new Set(['staff', 'great', 'maul', 'totem']);
const HOLD = (style: StyleId): Partial<Key> => ({ two: 0, R: [-0.26, -0.46, 0.56], dR: LONG.has(style) ? [-0.14, 0.98, 0.12] : [-0.5, -0.62, 0.3], L: [0.26, -0.46, 0.56], dL: style === 'shield' ? [0.9, 0.2, 0.3] : [-0.2, -0.3, 0.9] });

export type FolkAct = 'greet' | 'thank' | 'relief' | 'startle' | 'flinch' | 'lift';
export const FOLK_ACTS: Record<FolkAct, readonly Move[]> = {
  greet: [ // lässt die Arbeit ruhen, nickt dem Ankömmling zu
    g(1.7, { u: 0.25, head: [-0.16, 0, 0], chest: [-0.06, 0, 0], hip: [0, 0.01, 0] }, { u: 0.55, head: [0.24, 0, 0.03], chest: [0.06, 0, 0], spine: [0.06, 0, 0], hip: [0, -0.03, 0] }, { u: 0.9, head: [-0.1, 0, 0] }),
    g(1.9, { u: 0.35, chest: [-0.05, 0.08, 0], head: [-0.12, 0, 0.08], hip: [0.03, 0, 0] }, { u: 0.8, chest: [0, 0.1, 0], head: [0.12, 0, 0.14], hip: [0.04, -0.02, 0] }, { u: 1.3, head: [-0.04, 0, 0.04] }),
  ],
  thank: [ // Hand aufs Herz, tiefe Verbeugung, sieht wieder auf
    g(2.4, { u: 0.3, two: 0, L: [-0.4, -0.3, 0.3], dL: [-0.7, 0.5, 0.2], head: [-0.05, 0, 0], hip: [0, -0.02, 0] }, { u: 0.8, two: 0, L: [-0.4, -0.32, 0.3], dL: [-0.7, 0.5, 0.2], hipR: [0.3, 0, 0], spine: [0.32, 0, 0], chest: [0.16, 0, 0], head: [0.2, 0, 0], hip: [0, -0.08, -0.1] }, { u: 1.35, two: 0, L: [-0.4, -0.32, 0.3], dL: [-0.7, 0.5, 0.2], hipR: [0.32, 0, 0], spine: [0.34, 0, 0], chest: [0.18, 0, 0], head: [0.24, 0, 0], hip: [0, -0.09, -0.1] }, { u: 1.9, two: 0, L: [0.3, -0.24, 0.6], dL: [0.2, 0.4, 0.9], head: [-0.1, 0, 0.08], chest: [-0.04, 0, 0] }),
    g(2.6, { u: 0.3, two: 0, R: [0.29, -0.2, 0.48], dR: [0.2, 0.9, 0.3], L: [-0.32, -0.2, 0.48], dL: [-0.2, 0.9, 0.3], head: [0.1, 0, 0] }, { u: 0.55, two: 0, R: [0.29, -0.1, 0.5], L: [-0.32, -0.1, 0.5], head: [0.24, 0, 0], spine: [0.12, 0, 0] }, { u: 0.8, two: 0, R: [0.29, -0.2, 0.48], L: [-0.32, -0.2, 0.48], head: [0.1, 0, 0] }, { u: 1.05, two: 0, R: [0.29, -0.08, 0.5], L: [-0.32, -0.08, 0.5], head: [0.26, 0, 0], spine: [0.14, 0, 0] }, { u: 1.6, two: 0, R: [-0.06, -0.2, 0.52], L: [0.4, -0.2, 0.52], dR: [-0.2, 0.7, 0.6], dL: [0.2, 0.7, 0.6], head: [-0.12, 0, 0.06], chest: [-0.08, 0, 0] }), // faltet die Hände, dankt zweimal
  ],
  relief: [ // die Schultern sinken, wischt die Stirn, lacht auf
    g(2.8, { u: 0.35, chest: [-0.18, 0, 0], spine: [-0.06, 0, 0], head: [-0.24, 0, 0], hip: [0, 0.01, 0], jaw: 0.4 }, { u: 0.85, chest: [0.24, 0, 0], spine: [0.24, 0, 0], head: [0.2, 0, 0], hip: [0, -0.12, 0], jaw: 0.5, two: 0, L: [0.3, -0.66, 0.4] }, { u: 1.3, two: 0, L: [-0.36, 0.38, 0.32], dL: [-0.9, 0.4, 0], head: [0.06, 0.1, 0], chest: [0.06, 0, 0], hip: [0.03, -0.06, 0] }, { u: 1.65, two: 0, L: [-0.06, 0.38, 0.34], dL: [-0.7, 0.7, 0], head: [-0.04, -0.1, 0.05] }, { u: 2.1, two: 0, L: [0.4, -0.3, 0.42], head: [-0.16, 0, 0.1], chest: [-0.08, 0, 0] }),
  ],
  startle: [g(0.95, { u: 0.09, two: 0, hip: [0, 0.02, -0.12], chest: [-0.16, 0, 0], head: [-0.2, 0, 0], R: [-0.2, 0.34, 0.5], dR: [0, 0.96, 0.2], L: [0.2, 0.36, 0.48], dL: [0, 0.96, 0.2], jaw: 0.8 }, { u: 0.4, two: 0, hip: [0, -0.16, -0.12], spine: [0.16, 0, 0], head: [-0.14, 0, 0], R: [0.04, 0.14, 0.5], L: [-0.04, 0.16, 0.5], jaw: 0.4 })],
  flinch: [g(0.75, { u: 0.08, two: 0, hip: [0, -0.16, -0.08], spine: [0.24, 0.1, 0.06], chest: [0.2, 0.14, 0], head: [0.3, 0.3, 0.1], R: [0.3, 0.14, 0.4], dR: [0.7, 0.6, 0], L: [-0.24, 0.06, 0.42], dL: [-0.7, 0.6, 0], jaw: 0.7 }, { u: 0.4, two: 0, hip: [0, -0.2, -0.06], spine: [0.26, 0.05, 0.03], head: [0.26, 0.12, 0.05], R: [0.26, 0.08, 0.4], L: [-0.24, 0.02, 0.42] })],
  lift: [g(0.62, { u: 0.14, hip: [0, -0.3, -0.04], hipR: [0.24, 0, 0], spine: [0.3, 0, 0], chest: [0.12, 0, 0], head: [0.1, 0, 0] }, { u: 0.4, hip: [0, -0.02, -0.08], hipR: [-0.08, 0, 0], spine: [-0.12, 0, 0], chest: [-0.12, 0, 0] })],
};

/** Welche Hand etwas hält. Beide zugleich, wenn die Grundhaltung ein Gerät mit zwei Händen führt */
export interface Held { R: boolean; L: boolean }
export const FREE: Held = { R: false, L: false };
const eased = new WeakMap<Move, Move[]>();
/** Volle Hände behalten ihre Haltung: Niemand faltet sie um einen Hammer oder reißt eine Feuerschale hoch. Leib, Kopf und freie Hand bewegen sich wie geschrieben; mit beiden Händen am Gerät fällt die Verbeugung klein aus. Neben einer Last links bleibt auch die rechte Hand ruhig. */
export function laden(m: Move, held: Held): Move {
  const i = (held.R ? 1 : 0) + (held.L ? 2 : 0); if (!i) return m; let l = eased.get(m); if (!l) eased.set(m, (l = []));
  return (l[i] ??= { ...m, k: m.k.map((q) => { const o = { ...q }; if (i) { delete o.R; delete o.dR; } if (held.L) { delete o.L; delete o.dL; } if (o.hip && i !== 3) o.hip = [o.hip[0], o.hip[1] * 0.5, o.hip[2]]; if (i === 3) { delete o.two; delete o.hip; if (o.hipR) o.hipR = o.hipR.map((x) => x * 0.25) as V3; for (const c of ['spine', 'chest'] as const) if (o[c]) o[c] = o[c]!.map((x) => x * 0.35) as V3; } return o; }) });
}

/** Gang unter Last: breit, kurz, die Füße dicht am Boden, der Leib lehnt sich gegen das Gewicht */
const LADEN: Partial<Gait> = { swing: 0, swingR: 0, lean: -0.5, sway: 1.35, lift: 0.6, stride: 0.74, bob: 0.9, stomp: 0.55, crouch: 0.045, cadence: 1.05, heel: 0.55, track: 0.03, twist: 0.35 };
/** Gang der Ängstlichen: geduckt, eilig, kurze Schritte */
const SCARED: Partial<Gait> = { swing: 0.5, swingR: 0.4, lean: 1.6, stride: 0.82, bob: 0.7, crouch: 0.05, cadence: 1.12, rise: 0.2 };
const KEYS = Object.keys(GAIT) as (keyof Gait)[];

/** Was am Ziel zu tun ist, je Person */
const TASK: Record<string, Manner> = { npc_maera: 'pray', npc_lost_soul: 'pray', npc_ysolde: 'read' };
/** Abstände in m: ducken, sich fürchten, allein sein, am Ziel arbeiten */ const NEAR = { duck: 4.4, wary: 11, alone: 11, task: 3.4, greet: 3.6 };
/** Merkmale, die ein Bewohner aus der Umgebung mitbringt (environment/objects/kinds.ts) */
export type FolkRole = 'caged' | 'freed' | 'home';

interface Slot { clip: Clip; t: number; w: Spring; name: Manner }
/** Haltungsebene einer Figur. Rechnet nur, solange etwas läuft oder die Figur ein Schützling, Befreiter oder Träger ist. */
export class Folk {
  private slots: Slot[] = []; private now: Manner | null = null; /** so lange bleibt eine Angst mindestens stehen (s) */ private keep = 0; private think = 0; private out: Pose = newPose(); private hold: Pose | null = null; 
  private role: FolkRole | undefined; private hp = NaN; private done = -1; private foes = 99; private age = 0; private seed = Math.random(); private gait: Gait = { ...GAIT }; /** Anteil der Dauerhaltung 0..1; Gesten der Ruhe schweigen solange */ w = 0; private lw = 0; private fear = new Spring();
  constructor(private stance: Pose, private style: StyleId, private name: string, private act: (a: FolkAct, delay?: number) => void, private held: Held = FREE) {}
  /** Gehört die Figur überhaupt hierher? */
  static wants(a: Actor, s: GameSession | null, name = ''): boolean { return !!s && ((!!TRADES[name] && s.map?.regionId === 'hub') || a.defId === 'ward_guest' || !!a.mem?.folk || (a.kind === 'player' && !!s.state.run?.quest?.carrier)); }
  get busy() { return this.slots.length > 0 || this.fear.x > 0.01; }

  /** Tagwerk: Zeit bis zum Wechsel zwischen Arbeit und Pause, ob gerade gearbeitet wird, Abstand des nächsten Helden, Ruhe seit dem letzten Gruß (s) */
  private shift = 1 + Math.random() * 5; private working = false; private hero = 99; private greeted = 99;
  /** Arbeitet in Schichten; wer herantritt, wird begrüßt und hat ihre Aufmerksamkeit */
  private toil(a: Actor, s: GameSession, speed: number, dt: number, t: Trade): Manner | null {
    const home = this.name.startsWith('npc_'); let hero = 99; if (home) for (const o of s.state.actors) if (o.kind === 'player' && !o.dead) hero = Math.min(hero, Math.sqrt((o.x - a.x) ** 2 + (o.z - a.z) ** 2));
    this.greeted += dt; if (home && this.hero > NEAR.greet && hero <= NEAR.greet && this.greeted > 25 && this.age > 1) { this.act('greet', 0.1); this.greeted = 0; } const talk = hero < NEAR.greet + (this.now === 'trade' ? 0 : 0.8); this.hero = hero;
    if (speed > 0.15 || a.action) { this.working = false; this.shift = Math.max(this.shift, home ? 2 : 4); return null; } if (talk) return null;
    if ((this.shift -= dt) <= 0) { this.working = !this.working; const [lo, hi] = this.working ? t.work : t.rest; this.shift = lo + Math.random() * (hi - lo); } return this.working ? 'trade' : null;
  }
  private choose(a: Actor, s: GameSession, speed: number, dt: number): Manner | null {
    if (a.dead || a.downed) return null; const trade = TRADES[this.name]; if (trade && s.map?.regionId === 'hub') return this.toil(a, s, speed, dt, trade); const st = s.state, q = st.run?.quest as QuestState | undefined;
    if (a.kind === 'player') { const l = st.interactables.some((i: Interactable) => i.state === 1 && i.data?.by === a.id); if (l && this.now !== 'load') this.act('lift'); return l ? 'load' : null; }
    const role = a.mem?.folk as FolkRole | undefined; let foe = 99, hero = 99; for (const o of st.actors) { if (o.dead) continue; const d = Math.sqrt((o.x - a.x) ** 2 + (o.z - a.z) ** 2); if (o.team === 'foes') { if (d < foe) foe = d; } else if (o.kind === 'player' && !o.downed && d < hero) hero = d; }
    if (role !== 'caged' && this.foes > NEAR.wary && foe <= NEAR.wary && this.age > 1) this.act('startle'); this.foes = foe;
    if (role !== this.role) { if (this.role === 'caged' && role === 'freed') { this.act('thank', 0.5); } else if (role === 'home' && this.role) this.act('relief', 0.2); this.role = role; }
    if (role === 'caged') return hero < 9 ? 'caged' : 'slump';
    if (!role) { // Geleit
      if (this.done >= 0 && q && q.done > this.done) this.act('relief', 0.15); this.done = q?.done ?? -1; const share = a.hp / Math.max(1, a.stats.maxHp); if (Number.isNaN(this.hp)) { if (share < 0.7) this.act('thank', 0.7); } else if (share < this.hp - 0.004) this.act('flinch'); this.hp = share;
    }
    this.keep = Math.max(0, this.keep - dt); const scared = foe < NEAR.duck || (this.now === 'duck' && (foe < NEAR.duck + 1.4 || this.keep > 0)); if (scared) { if (this.now !== 'duck') this.keep = 1.4; return speed < 0.6 ? 'duck' : null; }
    if (foe < NEAR.wary + (this.now === 'wary' ? 1.5 : 0)) { if (speed > 0.6) return null; const busy = this.task(a, q); return busy && foe > NEAR.duck + 2 ? busy : 'wary'; }
    if (speed > 0.6) return null; /* Gewinkt wird aus der Ferne: Wer angesprochen wird, nimmt den Arm herunter */ if (talk.k === 0 && (role === 'home' ? hero > (this.now === 'wave' ? NEAR.greet : NEAR.greet + 1) : q?.complete)) return 'wave'; const t = role ? null : this.task(a, q); if (t) return t; return hero > NEAR.alone ? 'wait' : null;
  }
  private task(a: Actor, q: QuestState | undefined): Manner | null { if (a.defId !== 'ward_guest' || !q) return null; for (const m of q.marks) if (!m.done && Math.abs(m.x - a.x) + Math.abs(m.z - a.z) < NEAR.task * 1.3 && (m.x - a.x) ** 2 + (m.z - a.z) ** 2 < NEAR.task ** 2) return TASK[this.name] ?? 'search'; return null; }

  /** Trägt die Dauerhaltung auf. `rest`: Anteil ohne laufenden Clip, `still`: Anteil im Stand */
  apply(P: Pose, dt: number, rest: number, still: number, speed: number, a: Actor, s: GameSession | null) {
    this.age += dt; if (s && (this.think -= dt) <= 0) { const step = 0.1; this.think = step; const n = this.choose(a, s, speed, step); if (n !== this.now) this.enter(n); }
    let sum = 0; this.lw = 0; const L = this.slots, st = this.stance, G = this.out;
    for (let i = L.length - 1; i >= 0; i--) {
      const o = L[i]!, on = o.name === this.now, w = o.w.step(on ? 1 : 0, o.name === 'duck' && on ? 13 : 7.5, 1, dt); const before = o.t; o.t += dt; if (o.name === 'trade') this.ring(a, o, before); if (!on && w < 0.004) { L.splice(i, 1); continue; } sum += w;
      sampleClip(o.clip, (o.t / o.clip.dur) % 1, G); const load = o.name === 'load', k = w * rest, legs = load ? 0 : k * still; if (load) this.lw = w;
      for (let c = 0; c < C.N; c++) { const leg = c < C.spine || (c >= C.fR && c < C.two) || (c >= C.root && c < C.jaw); P[c]! += (G[c]! - st[c]!) * (leg ? (load ? k * 0.6 * (c >= C.fR ? 0 : 1) : legs) : k); }
      if (load) this.grip(P, k); else if (o.name === 'duck' || o.name === 'wary') { const e = k * (o.name === 'duck' ? 0.02 : 0.008), t = this.age; P[C.spine]! += e * sin(t * 41 + this.seed * 9); P[C.head + 1]! += e * 1.4 * sin(t * 33); P[C.hip + 1]! += e * 0.3 * sin(t * 47); } // Zittern
    }
    this.w = clamp01(sum); this.fear.step(a.kind !== 'player' && this.foes < NEAR.wary && this.role !== 'caged' ? 1 : 0, 6, 1, dt); const f = this.fear.x * (1 - still) * rest; if (f > 0.01) { P[C.spine]! += 0.14 * f; P[C.head]! -= 0.06 * f; P[C.head + 1]! += 0.4 * f * sin(this.age * 2.3); P[C.hip + 1]! -= 0.05 * f; } // läuft geduckt und sieht sich um
  }
  /** Beide Hände an die Last, gleichgültig, was Gang und Atem mit den Armen tun */
  private grip(P: Pose, k: number) { const H = (this.hold ??= poseOf(HOLD(this.style), this.stance)); for (let c = C.R; c < C.fR; c++) P[c] = lerp(P[c]!, H[c]!, k); P[C.two]! *= 1 - k; }
  /** Zu jedem Umlauf der Arbeit gehört der Klang der passenden Ruhegeste */
  private ring(a: Actor, o: Slot, before: number) { const nr = TRADES[this.name]?.tell, d = o.clip.dur; if (nr === undefined || !listener.tell || o.name !== this.now || (before > 0 && Math.floor(before / d) === Math.floor(o.t / d))) return; listener.tell({ who: this.name, style: this.style, kind: 'calm', nr, own: true, act: undefined, x: a.x, z: a.z, dur: d }); }
  private enter(n: Manner | null) { this.now = n; if (!n) return; const old = this.slots.find((o) => o.name === n); if (old) return; const l = n === 'trade' ? [TRADES[this.name]!.k] : MANNERS[n], move = l[Math.floor(Math.random() * l.length)]!, clip = bakeMove(n === 'trade' || n === 'load' ? move : laden(move, this.held), this.stance); this.slots.push({ clip, t: n === 'duck' || n === 'load' || n === 'trade' ? 0 : this.seed * clip.dur, w: new Spring(), name: n }); }
  /** Gang der Figur, verändert durch Last oder Angst */
  stride(G: Gait): Gait { const f = this.fear.x, l = this.lw; if (l < 0.01 && f < 0.01) return G; const o = this.gait; for (const k of KEYS) { let v = G[k]; if (f > 0.01 && SCARED[k] !== undefined) v = lerp(v, k === 'lean' || k === 'stride' || k === 'cadence' ? G[k] * SCARED[k]! : SCARED[k]!, f); if (l > 0.01 && LADEN[k] !== undefined) v = lerp(v, k === 'stride' || k === 'cadence' ? G[k] * LADEN[k]! : LADEN[k]!, l); o[k] = v; } return o; }
}
