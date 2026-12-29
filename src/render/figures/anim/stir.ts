/**
 * Regungen: was eine Figur zwischen ihren Handlungen tut. Drohen und Lauern im Gefecht, Eigenheiten in Ruhe, Trinken, Anlegen, Jubel, Helfen, Gespräch und Alltag der Bewohner.
 * Alles sind Gesten nach `gestures.ts`: Sie liegen als Abweichung über Haltung, Atem und Gang und klingen sofort aus, sobald gehandelt wird. Im Gefecht bleiben die Hände unten und die Wege kurz,
 * damit niemand eine Regung für ein Ausholen hält.
 */
import type { StirNote } from '../../../contracts/app';
import type { FigureModel } from '../model';
import { ARCANIST_ALERT, ARCANIST_CALM } from './casts_arcanist';
import { SOULCALLER_ALERT, SOULCALLER_CALM } from './casts_soulcaller';
import type { StanceOverride, StyleId } from './clips';
import { GESTURES, g, stay } from './gestures';
import { nameOf } from './gaits';
import { FOLK_ACTS, FREE, laden, type FolkAct } from './folk';
import { PEOPLE } from './people';
import { QUAD_GESTURES } from './quad';
import { join, type Move } from './strikes';
import type { Key } from './pose';

// ---------------------------------------------------------------- im Gefecht, je Stil
const roll: Move = g(1.3, { u: 0.3, chest: [-0.02, 0.12, 0.12], spine: [0.06, 0.04, 0.04], head: [0, -0.1, -0.16] }, { u: 0.62, chest: [-0.06, -0.1, -0.12], spine: [0.04, -0.04, -0.04], head: [0.02, 0.12, 0.18] }, { u: 0.95, head: [0.08, 0, 0] });
const hunch: Move = g(1.5, ...stay({ u: 0.4, hip: [0.05, -0.17, 0.05], hipR: [0.12, 0.05, 0.03], spine: [0.2, 0, 0], chest: [0.12, 0.05, 0], head: [-0.24, -0.08, 0.1] }, 0.9, { hip: [-0.05, -0.17, 0.05], hipR: [0.12, -0.05, -0.03], head: [-0.24, 0.1, -0.1] }));
const growl = (jaw: number, k = 1): Move => g(1.4, { u: 0.2, chest: [0.24, 0, 0], head: [-0.1, 0, 0] }, { u: 0.4, chest: [0.04, 0.05 * k, 0], spine: [0.16, 0, 0], head: [-0.5, 0.2 * k, 0.14 * k], jaw, R: [-0.5, -0.66, 0.24], L: [0.5, -0.66, 0.24] }, { u: 0.75, head: [-0.46, -0.24 * k, -0.14 * k], jaw: jaw * 0.8, R: [-0.52, -0.62, 0.28], L: [0.52, -0.62, 0.28] }, { u: 1.05, jaw: 0.1 });
export const THREATS: Record<StyleId, readonly Move[]> = {
  shield: [roll, hunch,
    g(1.2, { u: 0.22, R: [-0.24, -0.5, 0.5], dR: [0.3, 0.62, 0.7] }, { u: 0.4, R: [-0.06, -0.42, 0.66], dR: [0.66, 0.62, 0.4], L: [0.02, -0.42, 0.64], chest: [0.06, 0.05, 0] }, { u: 0.58, R: [-0.26, -0.54, 0.46], dR: [0.2, 0.6, 0.7] }, { u: 0.8, L: [0.08, -0.46, 0.6] }), // Klinge an den Schildrand
    g(1.6, ...stay({ u: 0.45, R: [-0.3, -0.5, 0.56], dR: [0, 0.06, 1], head: [-0.06, 0, 0], L: [0.02, -0.44, 0.6] }, 1, { R: [-0.28, -0.46, 0.6] }))],
  sword: [roll, hunch, g(1.5, ...stay({ u: 0.4, R: [-0.24, -0.46, 0.6], dR: [0.05, 0.08, 1], head: [-0.05, 0, 0] }, 0.95, { dR: [-0.1, 0, 1] })), g(1.1, { u: 0.25, dR: [-0.3, 0.2, 0.9], R: [-0.28, -0.68, 0.42] }, { u: 0.5, dR: [0.1, -0.1, 0.95] }, { u: 0.75, dR: [0.36, 0.3, 0.86] })],
  great: [roll, hunch, g(1.4, { u: 0.3, R: [-0.04, -0.6, 0.5], hip: [0.03, -0.12, 0] }, { u: 0.5, R: [-0.02, -0.48, 0.58], dR: [-0.3, 0.84, -0.4], hip: [-0.03, -0.05, 0], chest: [-0.05, 0.05, 0] }, { u: 0.9, R: [-0.03, -0.56, 0.54], hip: [0, -0.1, 0.02] })],
  maul: [roll, hunch, g(1.6, { u: 0.35, R: [-0.04, -0.7, 0.42], hip: [0.04, -0.12, 0] }, { u: 0.6, R: [-0.02, -0.84, 0.36], hip: [0, -0.1, 0], chest: [0.08, 0, 0] }, { u: 1.05, hip: [-0.04, -0.12, 0], chest: [0.02, 0.05, 0] })],
  dual: [hunch,
    g(1.1, { u: 0.22, R: [-0.12, -0.46, 0.58], dR: [0.7, 0.4, 0.4], L: [0.1, -0.46, 0.56], dL: [-0.7, 0.4, 0.4] }, { u: 0.42, R: [-0.4, -0.52, 0.42], dR: [0.1, 0.3, 0.95], L: [0.36, -0.46, 0.5], dL: [-0.1, 0.3, 0.95], chest: [0.02, 0.1, 0] }, { u: 0.75, R: [-0.38, -0.58, 0.38], L: [0.3, -0.46, 0.54] }), // Klinge streift Klinge
    g(1.3, { u: 0.22, hip: [0.09, -0.16, 0], chest: [0.1, 0.05, 0.05], head: [-0.2, 0.05, -0.08] }, { u: 0.46, hip: [0, -0.09, 0] }, { u: 0.7, hip: [-0.09, -0.16, 0], chest: [0.1, 0.18, -0.05], head: [-0.2, 0.02, 0.08] }, { u: 1, hip: [0, -0.1, 0] })],
  staff: [roll, g(1.4, { u: 0.35, R: [-0.3, -0.36, 0.54], L: [0.3, -0.5, 0.46] }, { u: 0.5, R: [-0.3, -0.52, 0.52], chest: [0.05, 0, 0] }, { u: 0.9, L: [0.3, -0.58, 0.42] }), g(1.7, ...stay({ u: 0.45, L: [0.22, -0.42, 0.6], dL: [0, 0.5, 0.9], head: [0.1, 0.16, 0], chest: [0, 0.1, 0] }, 1.1, { L: [0.2, -0.34, 0.62] }))],
  focus: [roll, g(1.6, ...stay({ u: 0.4, L: [0.06, -0.46, 0.62], R: [-0.14, -0.52, 0.54], head: [0.12, 0.05, 0] }, 1, { L: [0.02, -0.4, 0.64], R: [-0.1, -0.46, 0.56] }))],
  claw: [growl(0.7), growl(0.7, -1), hunch, g(1, { u: 0.16, head: [-0.2, 0.3, 0.3] }, { u: 0.3, head: [-0.3, 0.26, 0.24] }, { u: 0.42, head: [-0.24, -0.3, -0.26] }, { u: 0.7, head: [-0.32, -0.2, -0.2] })],
  bow: [roll, hunch, g(1.3, { u: 0.35, L: [0.3, -0.42, 0.6], R: [0.06, -0.42, 0.6], dR: [0.2, 0.6, 0.7], head: [0.14, 0.16, 0] }, { u: 0.65, R: [-0.08, -0.4, 0.54] }, { u: 0.95, R: [-0.16, -0.66, 0.36] })],
  totem: [roll, g(1.3, { u: 0.25, dR: [0.2, 0.84, 0.5], R: [-0.3, -0.5, 0.5] }, { u: 0.45, dR: [-0.4, 0.8, 0.44] }, { u: 0.65, dR: [0.2, 0.84, 0.5] }, { u: 0.85, dR: [-0.3, 0.8, 0.5], head: [0.05, 0, 0.12] })],
  float: [g(1.8, { u: 0.5, hip: [0, 0.07, -0.03], R: [-0.56, -0.44, 0.34], L: [0.56, -0.44, 0.34], head: [-0.05, 0.16, 0.14] }, { u: 1.1, hip: [0, -0.05, 0.04], R: [-0.34, -0.5, 0.54], L: [0.34, -0.5, 0.54], head: [0.12, -0.12, -0.12] }), g(1.5, { u: 0.4, chest: [0.16, 0.1, 0], head: [-0.2, 0.2, 0.1], R: [-0.3, -0.46, 0.6] }, { u: 0.9, chest: [0.12, -0.1, 0], head: [-0.2, -0.2, -0.1], L: [0.3, -0.46, 0.6] })],
};
/** Vierbeiner im Gefecht: Hals und Kopf, dazu ein Huf */
export const PROWL: readonly Move[] = [
  g(1.5, { u: 0.3, chest: [0.36, 0.2, 0], head: [-0.1, 0.12, 0.14], jaw: 0.5 }, { u: 0.8, chest: [0.4, -0.22, 0], head: [-0.12, -0.14, -0.14], jaw: 0.6 }, { u: 1.15, chest: [0.2, 0, 0], jaw: 0.1 }), g(1.1, { u: 0.16, head: [0.05, 0.2, 0.26] }, { u: 0.3, head: [0.05, -0.2, -0.28] }, { u: 0.44, head: [0.02, 0.18, 0.24] }, { u: 0.6, head: [0, -0.12, -0.16], jaw: 0.4 }),
  g(1.6, { u: 0.3, fR: [0, 0.26, 0.2], chest: [0.24, 0, 0] }, { u: 0.46, fR: [0, 0.02, -0.16], hip: [0, -0.07, -0.05] }, { u: 0.66, fR: [0, 0.24, 0.16] }, { u: 0.84, fR: [0, 0.02, -0.16], hip: [0, -0.07, -0.05], chest: [0.3, 0, 0], head: [0.1, 0, 0] }, { u: 1.15, fR: [0, 0.06, 0] }),
];

// ---------------------------------------------------------------- Eigenheiten einzelner Figuren
export interface Stir { /** in Ruhe, zusätzlich zu denen des Stils */ calm?: readonly Move[]; /** im Gefecht zwischen den Handlungen */ alert?: readonly Move[]; /** nur die eigenen, nicht die des Stils */ only?: boolean; cheer?: readonly Move[]; /** Bewohner: beim Sprechen und beim Zuhören */ talk?: readonly Move[] }
const GUARDIAN: Stir = {
  calm: [
    g(3.6, { u: 0.5, L: [0.1, -0.56, 0.5], hip: [0, -0.06, 0] }, ...stay({ u: 0.95, L: [0.12, -0.8, 0.44], dL: [0.2, -0.1, 0.96], hip: [0.05, -0.08, 0.02], spine: [0.1, 0.04, -0.04], chest: [0.05, 0.05, 0], head: [-0.06, 0.4, 0] }, 2.6, { head: [-0.06, -0.36, 0] }), { u: 3.1, L: [0.16, -0.62, 0.44] }), // stellt den Schild ab und hält Wache
    g(2.6, { u: 0.5, R: [-0.14, -0.1, 0.5], dR: [0.7, 0.6, -0.3], head: [0.24, 0.1, 0.05] }, { u: 0.8, R: [-0.02, 0.1, 0.42], dR: [0.8, 0.5, -0.3], head: [0.3, 0.05, 0.02] }, { u: 1.15, R: [-0.2, 0.14, 0.4], dR: [0.7, 0.6, -0.4], head: [0.14, -0.05, -0.05] }, { u: 1.6, R: [-0.3, -0.4, 0.4], head: [-0.1, 0, 0] }), // wischt sich mit dem Unterarm über das Visier
  ],
  cheer: [g(2.8, { u: 0.3, R: [-0.36, -0.5, 0.4], hip: [0, -0.1, 0] }, { u: 0.62, R: [-0.3, 0.92, 0.16], dR: [0, 1, 0.1], chest: [-0.16, -0.1, 0], spine: [-0.06, 0, 0], head: [-0.3, 0, 0], jaw: 0.6, hip: [0, 0, 0] }, { u: 1.05, R: [-0.3, 0.84, 0.2], dR: [0.05, 1, 0.1] }, { u: 1.4, R: [-0.3, 0.95, 0.14], dR: [0, 1, 0.05], chest: [-0.2, -0.1, 0] }, { u: 1.9, R: [-0.34, 0.5, 0.36], dR: [0, 0.9, 0.4], head: [-0.1, 0, 0] })],
};
const SHADE: Stir = {
  calm: [
    g(2.4, ...stay({ u: 0.4, head: [0.02, 1.0, 0.06], chest: [0.04, 0.4, 0], spine: [0.05, 0.22, 0], hip: [0.03, -0.09, 0] }, 1.1, { head: [-0.04, 1.08, 0.04] }), { u: 1.5, head: [0.1, 0.3, 0], hip: [0, -0.12, 0] }), // Blick über die Schulter
    g(2.2, { u: 0.35, R: [-0.22, -0.4, 0.52], dR: [0, 0.96, 0.2] }, { u: 0.55, R: [-0.22, -0.3, 0.52], dR: [0, 0.2, 0.98] }, { u: 0.72, dR: [0, -0.9, 0.3] }, { u: 0.88, dR: [0, -0.3, -0.94], R: [-0.22, -0.34, 0.52] }, { u: 1.04, dR: [0, 0.8, -0.5] }, { u: 1.2, dR: [0, 0.98, 0.2], R: [-0.22, -0.42, 0.52], head: [0.12, -0.06, 0] }), // wirft den Dolch in der Hand herum
  ],
  cheer: [g(2.4, { u: 0.3, R: [-0.14, -0.34, 0.6], dR: [0.6, 0.7, 0.2], L: [0.14, -0.34, 0.58], dL: [-0.6, 0.7, 0.2] }, { u: 0.55, R: [-0.86, -0.1, 0.2], dR: [-0.6, 0.7, 0.2], L: [0.86, -0.1, 0.2], dL: [0.6, 0.7, 0.2], hipR: [0.3, 0, 0], spine: [0.2, 0, 0], head: [0.2, 0, 0], hip: [0, -0.1, -0.03] }, { u: 1.3, R: [-0.84, -0.14, 0.2], L: [0.84, -0.14, 0.2], spine: [0.26, 0, 0], head: [0.3, 0, 0] }, { u: 1.8, R: [-0.5, -0.5, 0.36], L: [0.46, -0.5, 0.4], head: [-0.1, 0, 0] })], // Verneigung mit gespreizten Klingen
};
const ARCANIST: Stir = {
  calm: [
    g(3.4, { u: 0.5, L: [0.3, 0.02, 0.7], dL: [0, 0.4, 0.9], head: [-0.04, 0.2, 0], chest: [0, 0.08, 0] }, { u: 0.8, L: [0.42, 0.22, 0.64] }, { u: 1.1, L: [0.22, 0.32, 0.68] }, { u: 1.4, L: [0.04, 0.1, 0.74] }, { u: 1.7, L: [0.24, -0.06, 0.74] }, { u: 2.05, L: [0.36, 0.16, 0.68], head: [-0.1, 0.16, 0] }, { u: 2.6, L: [0.3, -0.4, 0.5], head: [0.1, 0.1, 0] }), // zeichnet eine Glyphe in die Luft
    g(3, ...stay({ u: 0.6, L: [0.02, -0.06, 0.44], dL: [-0.2, 0.9, 0.2], head: [0.14, 0.06, 0.1], chest: [0.05, 0, 0] }, 2, { L: [0.02, -0.04, 0.42], head: [0.08, -0.06, 0.12] })), // grübelt, Hand am Kinn
    ...ARCANIST_CALM,
  ],
  alert: ARCANIST_ALERT,
  cheer: [g(2.6, { u: 0.4, L: [0.12, -0.3, 0.6], head: [0.1, 0, 0] }, { u: 0.75, R: [-0.36, 0.2, 0.6], dR: [0, 1, 0.05], L: [0.62, 0.7, 0.3], dL: [0.3, 1, 0.2], chest: [-0.14, 0, 0], head: [-0.3, 0.1, 0] }, { u: 1.4, R: [-0.36, 0.14, 0.6], L: [0.66, 0.64, 0.26], head: [-0.26, -0.1, 0] }, { u: 1.95, R: [-0.3, -0.46, 0.5], L: [0.36, -0.3, 0.5] })],
};
const SOULCALLER: Stir = {
  calm: [
    g(3.6, ...stay({ u: 0.7, L: [0.2, -0.02, 0.4], dL: [-0.3, 0.9, 0], head: [0.05, 0.36, 0.3], chest: [0.04, 0.12, 0.05], spine: [0.08, 0.05, 0.03] }, 2.4, { head: [0.1, 0.3, 0.34] }), { u: 3, L: [0.26, -0.5, 0.36] }), // lauscht den Stimmen, Hand am Ohr
    g(3.2, { u: 0.6, L: [0.34, -0.62, 0.52], dL: [0.2, -0.3, 0.9], head: [0.26, 0.2, 0], spine: [0.14, 0.05, 0] }, { u: 1.1, L: [0.14, -0.66, 0.6], head: [0.3, -0.05, 0] }, { u: 1.6, L: [0.4, -0.6, 0.5], head: [0.28, 0.25, 0] }, { u: 2.2, L: [0.24, -0.34, 0.6], dL: [0, 0.6, 0.8], head: [-0.05, 0.1, 0] }), // streicht über etwas, das nur er sieht
    ...SOULCALLER_CALM,
  ],
  alert: SOULCALLER_ALERT,
  cheer: [g(3, { u: 0.6, R: [-0.3, -0.36, 0.58], L: [0.26, -0.3, 0.6], head: [0.3, 0, 0], spine: [0.14, 0, 0] }, { u: 1.1, L: [0.4, 0.6, 0.46], dL: [0, 1, 0.2], head: [-0.24, 0.1, 0.05], chest: [-0.1, 0.05, 0], spine: [0, 0, 0] }, { u: 1.9, L: [0.44, 0.66, 0.4], head: [-0.28, -0.05, 0] })], // entlässt eine Seele nach oben
};
const OWN: Record<string, Stir> = {
  guardian: GUARDIAN, shade: SHADE, arcanist: ARCANIST, soulcaller: SOULCALLER,
  // Gegner: jeder hat etwas, woran man ihn auch im Stehen erkennt
  lost: { alert: [g(1.3, { u: 0.14, head: [-0.2, 0.5, 0.3], chest: [0.1, 0.12, 0.08] }, { u: 0.24, head: [0.2, 0.3, 0.4] }, { u: 0.34, head: [-0.3, -0.3, -0.2] }, { u: 0.8, head: [0.3, -0.1, -0.24], spine: [0.34, 0, 0] })], calm: [g(3, ...stay({ u: 0.6, L: [0.06, 0.1, 0.3], dL: [-0.4, 0.8, -0.3], head: [0.24, 0.3, 0.24], spine: [0.34, 0, 0] }, 2, { head: [0.3, 0.1, 0.3], L: [0.04, 0.04, 0.32] }))] }, // zuckt, vergräbt das Gesicht
  drowned: { alert: [g(1.7, { u: 0.3, chest: [0.36, 0, 0], spine: [0.3, 0, 0], head: [0.3, 0, 0], hip: [0, -0.12, 0] }, { u: 0.5, chest: [0.12, 0, 0.05], head: [-0.1, 0.1, 0.1], jaw: 1 }, { u: 0.75, chest: [0.4, 0, 0], head: [0.34, -0.05, 0], jaw: 0.6 }, { u: 0.95, chest: [0.14, 0, -0.05], head: [-0.1, -0.1, -0.1], jaw: 1 })] }, // hustet Wasser
  shadeling: { alert: [g(0.9, { u: 0.12, hip: [0.08, -0.24, 0] }, { u: 0.26, hip: [0, -0.08, 0], head: [-0.7, 0.3, 0.2] }, { u: 0.4, hip: [-0.08, -0.24, 0] }, { u: 0.56, hip: [0, -0.1, 0], head: [-0.7, -0.3, -0.2] })] },
  cursed_knight: { alert: [g(1.9, { u: 0.4, R: [-0.4, -0.82, 0.24], dR: [0.1, -0.6, 0.8], spine: [0.14, 0, 0], head: [0.1, -0.1, 0] }, { u: 0.8, R: [-0.24, -0.84, 0.36], dR: [0.4, -0.56, 0.72], head: [0.02, 0.05, 0] }, { u: 1.2, R: [-0.36, -0.7, 0.3], head: [-0.16, 0, 0], chest: [-0.05, 0, 0] })] }, // zieht die Spitze über den Stein
  shadow_hunter: { alert: [g(1.4, { u: 0.35, hip: [0, -0.24, 0.05], spine: [0.44, 0.1, 0], head: [-0.05, 0.2, 0.1] }, { u: 0.55, head: [-0.12, 0.22, 0.1] }, { u: 0.7, head: [0, -0.16, -0.1] }, { u: 0.9, head: [-0.3, -0.1, 0], hip: [0, -0.18, 0.04] })] },
  colossus: { alert: [g(2.2, { u: 0.45, R: [-0.66, -0.4, 0.3], L: [0.66, -0.4, 0.3], chest: [-0.16, 0, 0], head: [-0.2, 0, 0], jaw: 0.6 }, { u: 0.75, R: [-0.24, -0.46, 0.5], L: [0.24, -0.46, 0.5], chest: [0.14, 0, 0], hip: [0, -0.12, 0] }, { u: 1.1, R: [-0.5, -0.56, 0.36], L: [0.5, -0.56, 0.36], jaw: 0.3 }, { u: 1.5, chest: [0.02, 0.1, 0.04] })] },
  mist_witch: { alert: [g(2, { u: 0.5, L: [0.5, -0.3, 0.46], dL: [0.2, 0.4, 0.9], head: [0.05, 0.2, 0.16] }, { u: 0.9, L: [0.14, -0.4, 0.64], head: [0.1, -0.05, 0.2] }, { u: 1.35, L: [0.46, -0.46, 0.46], head: [0, 0.16, 0.1] })] },
  // Nebelmeer: Schere klappert, Möwe legt den Kopf schief, Aal prüft die Luft; der Rumpf rührt sich nicht
  shell_crab: { only: true, alert: [g(1.1, { u: 0.14, jaw: 0.9, R: [-0.3, 0.0, 0.6] }, { u: 0.24, jaw: 0 }, { u: 0.42, jaw: 0.8 }, { u: 0.52, jaw: 0 }, { u: 0.8, R: [-0.24, -0.12, 0.62] })], calm: [g(2.2, { u: 0.5, L: [0.02, -0.1, 0.5], jaw: 0.4 }, { u: 0.8, L: [0.1, -0.24, 0.56], jaw: 0.1 }, { u: 1.2, L: [0.02, -0.08, 0.5], jaw: 0.4 })] },
  storm_gull: { only: true, alert: [g(1, { u: 0.2, head: [0.1, 0.3, 0.4] }, { u: 0.5, head: [0.1, -0.3, -0.4], jaw: 0.5 }, { u: 0.7, jaw: 0 })] }, creek_eel: { only: true, alert: [g(1.4, { u: 0.3, head: [0, 0.35, 0.15], jaw: 0.5 }, { u: 0.8, head: [0, -0.35, -0.15], jaw: 0.7 }, { u: 1.1, jaw: 0.1 })] }, boat_hull: { only: true },
  // Soldaten: Handgriffe aus dem Dienst, die sie nach hundert Jahren noch können
  sol_pike: { only: true, alert: [g(1.6, ...stay({ u: 0.4, head: [0.04, 0.42, 0], chest: [-0.02, 0.05, 0], R: [0.06, -0.48, 0.42] }, 1.1, { head: [0.04, -0.4, 0] })), g(1.4, { u: 0.25, R: [0.06, -0.36, 0.42], dR: [0.04, 0.98, 0.12] }, { u: 0.42, R: [0.06, -0.6, 0.42], dR: [0.04, 0.99, 0.1], hip: [0, -0.05, 0] }, { u: 0.68, R: [0.06, -0.38, 0.42] }, { u: 0.84, R: [0.06, -0.6, 0.42], dR: [0.04, 0.99, 0.1] })], calm: [g(3, ...stay({ u: 0.5, R: [0.02, -0.5, 0.34], dR: [0, 1, 0.02], head: [0.02, 0.5, 0], hip: [0, 0, 0] }, 2.4, { head: [0.02, -0.5, 0] }))] }, // stößt den Schaft auf; steht stramm und schaut die Reihe ab
  sol_shield: { alert: [g(1.4, { u: 0.2, R: [-0.3, -0.36, 0.5], dR: [0.3, 0.7, 0.6] }, { u: 0.36, R: [-0.12, -0.36, 0.66], dR: [0.7, 0.6, 0.3] }, { u: 0.56, R: [-0.32, -0.38, 0.46], dR: [0.3, 0.7, 0.6] }, { u: 0.72, R: [-0.12, -0.36, 0.66], dR: [0.7, 0.6, 0.3] }, { u: 1, R: [-0.4, -0.56, 0.3] })] },
  sol_crossbow: { calm: [g(2.6, ...stay({ u: 0.5, R: [-0.2, -0.3, 0.4], dR: [0.3, 0.3, 0.9], two: 1, head: [0.16, 0.12, 0.1] }, 1.8, { head: [0.1, 0.05, -0.05] }))] }, // sieht den Lauf entlang
  sol_medic: { alert: [g(1.6, ...stay({ u: 0.4, L: [0.34, -0.72, 0.16], dL: [0.2, -0.8, 0.3], head: [0.2, 0.36, 0], chest: [0.04, 0.14, 0] }, 1, { L: [0.3, -0.66, 0.22] }))] }, // kramt in der Tasche
  sol_hook: { alert: [g(1.5, { u: 0.3, R: [-0.44, -0.3, 0.44], hip: [0, -0.04, 0] }, { u: 0.46, R: [-0.44, -0.62, 0.42], hip: [0, -0.08, 0] }, { u: 0.75, R: [-0.4, -0.34, 0.46] }, { u: 0.92, R: [-0.44, -0.62, 0.42], head: [0.06, -0.1, 0] })] }, // schüttelt die Kette
  sol_sapper: { calm: [g(3, { u: 0.6, R: [0.02, -0.72, 0.4], dR: [0.1, -0.9, 0.4], hip: [0, -0.08, 0] }, ...stay({ u: 1, R: [0.04, -0.6, 0.46], dR: [0.06, -0.96, 0.24], hip: [0.03, -0.09, 0.03], spine: [0.1, 0, 0], chest: [0.08, 0, 0], head: [-0.1, 0.2, 0] }, 2.4, { head: [-0.12, -0.25, 0] }))] }, // stützt sich auf den Hammer
  // Wüste
  dune_walker: { calm: [g(3, ...stay({ u: 0.6, L: [0.06, 0.12, 0.6], dL: [-0.6, 0.6, 0.5], head: [-0.36, 0.2, 0.05], chest: [0.02, 0.05, 0] }, 1.8, { head: [-0.36, -0.3, 0] }))], alert: [g(1.7, ...stay({ u: 0.4, L: [0.1, 0.1, 0.62], dL: [-0.6, 0.6, 0.5], head: [-0.34, 0.12, 0.1] }, 1.0, { head: [-0.34, -0.12, 0.05] })), g(1.5, { u: 0.3, R: [-0.4, -0.3, 0.52] }, { u: 0.46, R: [-0.4, -0.52, 0.5], hip: [0, -0.1, 0.02], chest: [0.18, 0, 0] }, { u: 0.9, head: [-0.2, 0.2, 0.2] })] }, // schirmt die Augen gegen die Sonne; stößt den Stab in den Sand
  sand_jackal: { calm: [g(2.4, { u: 0.4, head: [0.5, 0.2, 0.1] }, { u: 0.8, head: [0.56, -0.2, 0] }, { u: 1.2, head: [0.5, 0.1, -0.1] }, ...stay({ u: 1.6, head: [-0.3, 0.3, 0.25] }, 2.0))], alert: [g(1.3, { u: 0.25, hip: [0, -0.16, -0.05], chest: [0.34, 0, 0], head: [-0.1, 0.14, 0.2], jaw: 0.4 }, { u: 0.6, head: [-0.1, -0.16, -0.24], jaw: 0.6 }, { u: 0.95, jaw: 0.1 })] }, // wittert am Boden; duckt sich und legt den Kopf schief
  glass_beetle: { only: true, calm: [g(2.6, { u: 0.5, head: [0.2, 0.24, 0], jaw: 0.6 }, { u: 1, head: [0.24, -0.2, 0], jaw: 0.1 }, { u: 1.5, head: [0.16, 0.1, 0], jaw: 0.7 })], alert: [g(1.1, { u: 0.12, jaw: 1 }, { u: 0.24, jaw: 0 }, { u: 0.36, jaw: 1 }, { u: 0.48, jaw: 0 }, { u: 0.7, jaw: 0.8, head: [-0.1, 0, 0] }), g(1.4, { u: 0.35, hip: [0, 0.06, 0], hipR: [-0.1, 0, 0], head: [-0.16, 0.2, 0] }, { u: 0.8, hip: [0, -0.05, 0], hipR: [0.05, 0, 0], head: [0.1, -0.16, 0] })] }, // klappert mit den Zangen
  mirror_bearer: { alert: [g(1.6, { u: 0.35, dL: [-0.3, 0.25, 0.9], head: [-0.1, -0.2, 0.05] }, { u: 0.6, dL: [0.3, 0.3, 0.9], head: [-0.1, 0.24, 0] }, { u: 1, head: [-0.16, 0.1, 0.1] })] }, // sucht mit dem Spiegel das Licht
  oil_carrier: { calm: [g(2.6, { u: 0.4, hip: [0, -0.18, 0], chest: [0.24, 0, 0.06] }, { u: 0.75, hip: [0, -0.06, 0], chest: [0.1, 0, -0.05], head: [-0.4, 0.1, 0] }, { u: 1.3, head: [-0.24, 0.5, 0.05] }, { u: 1.9, head: [-0.24, -0.4, 0] })], alert: [g(1.4, { u: 0.3, R: [-0.3, -0.44, 0.54], head: [-0.24, -0.1, 0.1] }, { u: 0.5, R: [-0.14, -0.46, 0.56] }, { u: 0.7, R: [-0.3, -0.44, 0.5] }, { u: 0.9, R: [-0.14, -0.48, 0.56] })] }, // rückt das Joch zurecht; rührt im Öl
  lamp_moth: { alert: [g(1.2, { u: 0.2, head: [-0.8, 0.3, 0.3] }, { u: 0.4, head: [-0.7, -0.3, -0.3] }, { u: 0.7, head: [-0.9, 0, 0], hip: [0, 0.12, 0] })] },
  tomb_guard: { only: true, calm: [g(3.4, ...stay({ u: 0.9, head: [-0.02, 0.4, 0] }, 1.5), ...stay({ u: 2.1, head: [-0.02, -0.4, 0] }, 2.6))], alert: [g(1.8, { u: 0.4, R: [-0.5, -0.3, 0.44], head: [-0.12, 0.05, 0] }, { u: 0.56, R: [-0.5, -0.5, 0.42], hip: [0, -0.1, 0], head: [-0.06, 0, 0] }, { u: 1.1, head: [-0.1, -0.12, 0.03] }), g(1.9, { u: 0.5, L: [0.34, -0.3, 0.56], dL: [-0.1, 0.5, 0.8], head: [0.16, 0.24, 0] }, { u: 0.95, L: [0.34, -0.3, 0.56], dL: [0.4, 0.4, 0.8], head: [0.16, 0.26, 0.05] }, { u: 1.4, head: [-0.12, 0, 0] })] }, // stößt die Sichel auf den Stein; besieht die eigene Hand
  // Bosse: abwechselnd mit den Regungen, die ihr Modell selbst mitbringt
  chain_marshal: { only: true, calm: [g(3, ...stay({ u: 0.7, L: [0.1, -0.2, 0.56], dL: [-0.4, 0.5, 0.7], head: [0.2, 0.2, 0.05], chest: [0.02, 0.05, 0] }, 1.9, { head: [0.22, 0.12, 0.1] }))], alert: [
    g(1.7, ...stay({ u: 0.4, L: [0.14, -0.06, 0.88], dL: [0, 0.1, 1], chest: [-0.02, -0.1, 0], head: [-0.14, 0.1, 0] }, 1.0, { L: [0.12, -0.02, 0.9] })), // zeigt, wohin man sich zu stellen hat
    g(1.4, { u: 0.25, R: [-0.5, -0.26, 0.36] }, { u: 0.4, R: [-0.5, -0.46, 0.34], hip: [0, -0.07, 0], head: [-0.02, 0, 0] }, { u: 0.65, R: [-0.5, -0.28, 0.36] }, { u: 0.8, R: [-0.5, -0.46, 0.34], hip: [0, -0.07, 0] }), // klopft zweimal zur Ordnung
    g(1.6, { u: 0.35, L: [0.02, -0.3, 0.4], dL: [-0.6, 0.4, 0.4], head: [0.12, 0.14, 0.05] }, { u: 0.6, L: [0.14, -0.26, 0.44], dL: [-0.4, 0.5, 0.6] }, { u: 1, chest: [-0.08, 0, 0], head: [-0.2, 0, 0] })] }, // streicht den Mantel glatt
  light_keeper: { only: true, alert: [
    g(2, ...stay({ u: 0.5, head: [0.04, 0.4, 0.24], L: [0.3, -0.1, 0.5], dL: [0.3, 0.8, 0.4], chest: [0, 0.08, 0] }, 1.2, { head: [0.06, 0.46, 0.28] })), // horcht, wo die Schritte sind
    g(1.8, { u: 0.45, R: [-0.4, -0.26, 0.5], head: [-0.16, 0, 0], chest: [-0.06, 0, 0] }, { u: 0.9, R: [-0.38, -0.42, 0.48], head: [0.02, -0.12, 0] }),
    g(2, ...stay({ u: 0.55, L: [0.3, -0.2, 0.7], dL: [0, 0.6, 0.8], head: [0, -0.1, -0.12] }, 1.3, { L: [0.36, -0.24, 0.66] }))] }, // streckt die offene Hand hin: noch wäre Umkehren möglich
  ash_tyrant: { only: true, alert: [
    g(1.6, { u: 0.3, R: [-0.5, -0.36, 0.46], dR: [-0.5, -0.5, 0.7], hip: [0, -0.05, 0], chest: [-0.05, -0.05, 0] }, { u: 0.46, R: [-0.52, -0.6, 0.4], dR: [-0.6, -0.72, 0.36], hip: [0, -0.16, 0.02], chest: [0.12, 0, 0], head: [-0.36, 0, 0] }, { u: 0.9, hip: [0, -0.12, 0], head: [-0.4, 0.1, 0], jaw: 0.5 }), // stampft den Hammerkopf auf
    g(1.9, ...stay({ u: 0.5, L: [0.3, -0.2, 0.86], dL: [0, 0, 1], chest: [0, -0.16, 0], head: [-0.24, 0.16, 0], jaw: 0.6, hip: [0, -0.1, 0.04] }, 1.15, { L: [0.26, -0.14, 0.9], jaw: 0.3 })), // weist mit der Panzerfaust auf sein Opfer
    g(1.8, { u: 0.4, L: [-0.16, -0.5, 0.42], dL: [-0.5, 0.2, 0.6], head: [0.2, 0.1, 0], spine: [0.14, 0, 0] }, { u: 0.7, L: [-0.1, -0.42, 0.46], chest: [-0.1, 0, 0], head: [-0.3, 0, 0], jaw: 0.8 }, { u: 1.2, L: [0.3, -0.6, 0.4], jaw: 0.2 })] }, // schlägt sich vor den Ofen
  fallen_guardian: { only: true, alert: [
    g(1.8, { u: 0.4, R: [-0.3, -0.5, 0.5], dR: [-0.2, -0.4, 0.9], hip: [0, -0.1, 0.02] }, { u: 0.9, R: [-0.24, -0.46, 0.56], dR: [0, -0.2, 0.98], head: [-0.1, 0, 0], chest: [0.05, 0.05, 0] }, { u: 1.3, R: [-0.36, -0.56, 0.36], dR: [-0.3, -0.36, 0.8] }), // hebt die Klingenspitze gegen den Helden
    g(1.6, ...stay({ u: 0.4, L: [0.02, -0.14, 0.42], dL: [-0.5, 0.5, 0.4], chest: [0.2, 0, 0.05], spine: [0.16, 0, 0], head: [0.3, 0, 0.1], hip: [0, -0.12, 0] }, 0.95, { head: [0.24, 0, -0.1] })), // die Klaue krampft über dem Kern
    g(1.3, { u: 0.14, head: [-0.1, 0.4, 0.3], chest: [0, 0.12, 0.05] }, { u: 0.26, head: [0, -0.3, -0.3] }, { u: 0.36, head: [-0.1, 0.2, 0.2] }, { u: 0.8, head: [-0.16, 0, 0], jaw: 0.6 })] },
  drowned_oracle: { only: true, alert: [
    g(2, { u: 0.5, R: [-0.3, -0.1, 0.7], dR: [0.1, 0.8, 0.5], head: [-0.4, 0.16, 0.2], hip: [0, 0.08, 0] }, { u: 1, R: [-0.5, 0.02, 0.6], dR: [-0.2, 0.9, 0.3], head: [-0.36, -0.1, 0.26] }, { u: 1.5, R: [-0.46, -0.5, 0.44] }), // lockt mit einer Hand
    g(1.8, { u: 0.45, R: [-0.7, -0.6, 0.2], L: [0.7, -0.6, 0.2], chest: [-0.14, 0, 0], head: [-0.5, 0.2, 0], hip: [0, 0.1, -0.03] }, { u: 1, R: [-0.6, -0.7, 0.36], L: [0.6, -0.7, 0.36], chest: [0.1, 0, 0], head: [-0.4, -0.2, 0], hip: [0, -0.1, 0.04] })] },
  eclipse_heart: { only: true, alert: [
    g(1.9, ...stay({ u: 0.45, R: [-0.06, -0.26, 0.46], dR: [0.5, 0.4, 0.4], chest: [0.14, 0.08, 0], head: [0.3, 0.05, 0.1] }, 1.05, { head: [0.24, -0.08, 0.16] })), // schirmt das Herz
    g(1.7, { u: 0.4, R: [-0.86, -0.2, 0.3], L: [0.86, -0.2, 0.3], dR: [-0.6, 0.6, 0.4], dL: [0.6, 0.6, 0.4], chest: [-0.2, 0, 0], head: [-0.2, 0.2, 0.1], jaw: 0.7 }, { u: 0.95, R: [-0.7, -0.4, 0.4], L: [0.7, -0.4, 0.4], head: [-0.1, -0.2, -0.1], jaw: 0.3 }),
    g(1.2, { u: 0.12, head: [0.1, 0.36, 0.34], chest: [0, 0.1, 0.1] }, { u: 0.26, head: [-0.2, -0.3, -0.3], chest: [0, -0.1, -0.1] }, { u: 0.42, head: [0.1, 0.2, 0.2] })] },
  // Bosse des Nebelmeers
  net_master: { only: true, alert: [
    g(1.6, { u: 0.3, R: [-0.5, -0.12, 0.46], hip: [0, -0.05, 0] }, { u: 0.46, R: [-0.5, -0.34, 0.46], hip: [0, -0.14, 0.02], chest: [0.14, 0.04, 0.04], head: [-0.24, 0, 0] }, { u: 0.95, head: [-0.24, 0.12, 0], jaw: 0.4 }), // stößt den Haken auf
    g(1.7, ...stay({ u: 0.4, L: [0.08, -0.16, 0.42], dL: [-0.4, 0.7, 0.4], chest: [0.08, 0.05, 0.1], head: [-0.12, 0.05, -0.12] }, 1, { L: [0.06, -0.08, 0.4], chest: [0.05, 0.05, 0.02] }))] }, // zieht das Netz höher auf die Schulter
  fog_ringer: { only: true, alert: [
    g(1.8, ...stay({ u: 0.45, head: [-0.3, 0.4, 0.26], L: [0.22, 0.12, 0.34], dL: [-0.3, 0.9, 0], chest: [0.18, 0.1, 0] }, 1.1, { head: [-0.34, 0.34, 0.3] })), // lauscht, Hand am Ohr
    g(1.5, { u: 0.3, R: [-0.38, -0.56, 0.44], hip: [0.03, -0.12, 0], chest: [0.16, 0.02, -0.08] }, { u: 0.55, R: [-0.34, -0.7, 0.44], hip: [0.03, -0.08, 0], chest: [0.26, 0.08, -0.04] }, { u: 1, head: [-0.42, -0.1, -0.06] })] }, // zerrt den Klöppel ein Stück zu sich
  wreck_bosun: { only: true, alert: [
    g(1.6, { u: 0.35, R: [-0.4, -0.34, 0.5], dR: [0.2, 0.3, 0.9], hip: [0, -0.06, 0] }, { u: 0.6, R: [-0.44, -0.46, 0.48], dR: [0.3, 0.0, 0.94], hip: [0, -0.11, 0.02], head: [-0.16, 0, 0] }, { u: 1, head: [-0.18, 0.14, 0], jaw: 0.4 }), // wiegt das Beil
    g(1.5, { u: 0.25, chest: [0, 0.1, 0.12], head: [-0.06, -0.06, -0.14] }, { u: 0.55, chest: [-0.02, -0.04, -0.12], head: [-0.06, 0.12, 0.14] }, { u: 0.95, chest: [0.1, 0.06, 0], head: [-0.14, 0.06, 0] })] }, // lockert die Schultern unter den Planken
  fleet_captain: { only: true, alert: [
    g(1.7, ...stay({ u: 0.4, R: [-0.24, -0.42, 0.66], dR: [-0.05, 0.06, 1], head: [-0.02, 0.05, 0], chest: [-0.06, 0.04, 0] }, 1, { dR: [0.08, 0, 1] })), // misst mit der Spitze den Abstand
    g(1.6, { u: 0.35, L: [0.1, -0.62, -0.28], dL: [-0.9, 0.1, 0.1], chest: [-0.09, 0.09, 0], head: [0, 0.16, 0] }, { u: 1, L: [0.1, -0.62, -0.28], head: [0, -0.12, 0] })] }, // legt die Hand auf den Rücken und wartet
  // Land im Morgen: unter dem Tuch wird geschnüffelt, der Laden rückt, die Stange klopft, die Bosse sprechen mit den Händen
  veil_walker: { only: true, alert: [g(1.5, { u: 0.3, R: [-0.06, -0.3, 0.56], L: [0.1, -0.24, 0.56], chest: [0.24, 0, 0], head: [-0.1, 0.1, 0.1] }, { u: 0.7, R: [-0.04, -0.36, 0.5], L: [0.06, -0.3, 0.5], chest: [0.3, 0.05, 0], head: [-0.14, -0.2, -0.12] }), g(1.2, { u: 0.16, head: [-0.2, 0.4, 0.24] }, { u: 0.34, head: [-0.3, 0.34, 0.3] }, { u: 0.5, head: [-0.24, -0.36, -0.24] }, { u: 0.85, head: [-0.3, -0.2, -0.1] })] }, // zieht das Tuch enger, lauscht
  shutter_guard: { only: true, alert: [g(1.4, { u: 0.25, L: [-0.12, -0.24, 0.72], hip: [0, -0.02, 0] }, { u: 0.42, L: [-0.1, -0.46, 0.7], hip: [0, -0.14, 0.02], chest: [0.1, 0.05, 0] }, { u: 0.9, L: [-0.1, -0.4, 0.7], head: [-0.12, 0.1, 0] }), g(1.3, { u: 0.2, R: [-0.3, -0.34, 0.54], dR: [0.4, 0.6, 0.6] }, { u: 0.36, R: [-0.14, -0.34, 0.68], dR: [0.7, 0.5, 0.4] }, { u: 0.54, R: [-0.32, -0.4, 0.52], dR: [0.4, 0.6, 0.6] }, { u: 0.72, R: [-0.14, -0.34, 0.68], dR: [0.7, 0.5, 0.4] })] }, // setzt den Laden auf, schlägt mit der Stange dagegen
  candle_snuffer: { only: true, calm: [g(2.8, ...stay({ u: 0.5, head: [0.1, 0, 0.3], chest: [0.04, 0.05, 0.05] }, 1.2, { head: [0.14, 0.05, 0.34] }), { u: 1.6, head: [-0.2, 0, -0.1] })], alert: [g(1.4, { u: 0.25, R: [-0.36, -0.24, 0.52] }, { u: 0.4, R: [-0.34, -0.44, 0.5], hip: [0, -0.05, 0] }, { u: 0.62, R: [-0.36, -0.26, 0.52] }, { u: 0.78, R: [-0.34, -0.44, 0.5], hip: [0, -0.05, 0] }), g(1.6, ...stay({ u: 0.45, L: [0.34, -0.1, 0.6], dL: [0.2, 0.7, 0.6], head: [-0.2, 0.2, -0.16] }, 1.0, { L: [0.4, -0.14, 0.58] }))] }, // klopft zweimal mit der Stange auf, winkt heran
  bell_footman: { only: true, calm: [g(2, { u: 0.3, head: [0.24, 0, 0], chest: [0.14, 0, 0], spine: [0.1, 0, 0] }, { u: 0.8, head: [0.2, 0, 0], chest: [0.14, 0, 0], spine: [0.1, 0, 0] }, { u: 1.1, head: [-0.06, 0, 0] })], alert: [g(1, { u: 0.12, R: [-0.34, -0.34, 0.68], L: [0.34, -0.46, 0.68], chest: [0, 0, 0.05] }, { u: 0.26, R: [-0.34, -0.46, 0.68], L: [0.34, -0.34, 0.68], chest: [0, 0, -0.05] }, { u: 0.4, R: [-0.34, -0.34, 0.68], L: [0.34, -0.46, 0.68] }, { u: 0.6, head: [-0.1, 0.3, 0] }), g(1.3, { u: 0.2, head: [0, 0.6, 0] }, { u: 0.5, head: [0, 0.6, 0] }, { u: 0.62, head: [0, -0.6, 0] }, { u: 0.95, head: [0, -0.6, 0] })] }, // verbeugt sich, prüft die Glocken
  scarecrow: { only: true, alert: [g(1.7, { u: 0.3, chest: [0.06, 0.1, 0.2], head: [-0.1, 0, 0.4], hip: [0.05, -0.06, 0] }, { u: 0.8, chest: [0.06, -0.1, -0.2], head: [-0.1, 0, -0.36], hip: [-0.05, -0.06, 0] }, { u: 1.2, head: [-0.2, 0, 0.1] }), g(1.3, { u: 0.2, head: [0, 0.8, 0.2] }, { u: 0.5, head: [0, 0.86, 0.16] }, { u: 0.62, head: [-0.16, -0.5, -0.2] }, { u: 1, head: [-0.16, -0.4, -0.1] })] }, // wiegt sich im Wind, der Kopf kippt ruckartig herum
  cloth_weaver: { only: true, alert: [g(1.7, { u: 0.35, L: [0.02, -0.1, 0.56], R: [-0.1, -0.2, 0.56], dR: [0.5, 0.6, 0.4], head: [-0.2, 0, 0.1] }, { u: 0.7, L: [0.34, 0.06, 0.5], dL: [0.2, 0.7, 0.6] }, { u: 1.05, L: [0.06, -0.14, 0.56] }), g(1.6, ...stay({ u: 0.4, L: [0.5, -0.1, 0.6], dL: [0.3, 0.6, 0.7], head: [-0.3, 0.2, 0.16], chest: [0.1, 0.1, 0] }, 1, { L: [0.56, -0.16, 0.56] }))] }, // zieht einen Faden lang, winkt die Toten hinter sich
  house_steward: { only: true, alert: [g(1.6, ...stay({ u: 0.4, L: [0.26, -0.02, 0.8], dL: [0, 0.2, 1], head: [-0.06, 0.05, 0], chest: [-0.02, -0.06, 0] }, 1, { L: [0.3, 0.02, 0.8] })), g(1.5, { u: 0.3, R: [-0.66, -0.26, 0.42] }, { u: 0.46, R: [-0.66, -0.44, 0.42], hip: [0, -0.03, 0], head: [-0.1, 0, 0] }, { u: 0.95, head: [-0.12, 0.14, 0] })] }, // hält den Gast mit der flachen Hand auf, stößt den Leuchter auf
  npc_guest_shepherd: { talk: [g(1.7, { u: 0.3, L: [0.4, -0.2, 0.6], head: [0.1, 0, 0] }, { u: 0.55, L: [0.5, -0.06, 0.56], head: [-0.14, 0.05, 0.05] }, { u: 1, L: [0.44, -0.3, 0.54], head: [0.04, 0, -0.04] }), g(1.6, { u: 0.25, head: [0.16, 0, 0.05] }, { u: 0.45, head: [-0.05, 0, 0.05] }, { u: 0.65, head: [0.14, 0, 0.05] }, { u: 1, chest: [-0.05, 0, 0], head: [-0.1, 0, 0] })] }, // erzählt mit der offenen Hand, nickt
  // Hauptleute aus Wäldern, Valtheris und Heiligtum
  cap_houndmaster: { only: true, alert: [g(1.4, { u: 0.25, L: [0.3, -0.3, 0.66], chest: [0.16, -0.1, 0] }, { u: 0.4, L: [0.42, -0.4, 0.44], chest: [0.1, 0.12, 0], head: [-0.34, 0.2, 0.12] }, { u: 0.9, head: [-0.36, -0.2, -0.12] }), g(1.3, { u: 0.14, head: [-0.3, 0.4, 0.3] }, { u: 0.3, head: [-0.36, 0.34, 0.26] }, { u: 0.5, head: [-0.3, -0.36, -0.28] }, { u: 0.9, head: [-0.32, -0.3, -0.2] })] }, // ruckt an den Leinen, legt lauschend den Kopf schief
  cap_banner: { only: true, alert: [g(1.6, ...stay({ u: 0.45, chest: [-0.12, 0.05, 0], head: [-0.14, 0.05, 0], L: [0.4, -0.5, 0.4] }, 1, { head: [-0.14, -0.15, 0] }))] },
  cap_shield: { only: true, alert: [g(1.7, { u: 0.35, hip: [0.04, -0.2, 0.03], L: [-0.26, -0.3, 0.76], chest: [0.16, 0, 0] }, { u: 0.6, L: [-0.26, -0.42, 0.72], hip: [0, -0.22, 0.03], chest: [0.2, 0, 0], head: [-0.3, 0.1, 0] }, { u: 1.1, head: [-0.3, -0.12, 0] })] }, // setzt das Tor hörbar auf
  cap_ferryman: { only: true, alert: [g(1.8, { u: 0.4, hip: [0.07, -0.16, 0], hipR: [0.06, -0.2, 0.06], L: [0.56, -0.36, 0.5] }, { u: 0.9, hip: [-0.07, -0.16, 0], hipR: [0.06, -0.24, -0.06], L: [0.46, -0.4, 0.36] }, { u: 1.35, head: [-0.2, 0, 0.06] })] },
  cap_drummer: { only: true }, war_banner: { only: true }, tonic_flask: { only: true },
  cap_surgeon: { only: true, alert: [g(1.5, ...stay({ u: 0.4, head: [-0.36, 0.1, 0.3], L: [0.12, -0.3, 0.6], dL: [-0.2, 0.8, 0.5] }, 0.95, { head: [-0.36, -0.1, 0.34] })), g(1.1, { u: 0.2, L: [0.2, -0.34, 0.6], dL: [-0.7, 0.2, 0.6] }, { u: 0.36, dL: [0.1, 0.7, 0.6] }, { u: 0.52, dL: [-0.7, 0.2, 0.6] }, { u: 0.75, dL: [-0.4, 0.5, 0.7], head: [-0.4, 0.1, 0] })] },
  // Hauptleute B: Alma hüpft vor Freude und schwenkt die Glut, Bodo rollt die Schultern unter dem Joch, Selma prüft Wind und Schaft, Hanno (und jedes Spiegelbild) ficht in die Luft, Ottmar klimpert und zieht den Pelz zu
  cap_powder: { only: true, calm: [g(1.6, { u: 0.2, hip: [0, -0.12, 0] }, { u: 0.36, hip: [0, 0.03, 0], R: [-0.44, -0.2, 0.5], head: [-0.24, 0, 0.1] }, { u: 0.52, hip: [0, -0.12, 0] }, { u: 0.68, hip: [0, 0.03, 0], head: [-0.24, 0, -0.1] }, { u: 0.9, hip: [0, -0.1, 0] })], alert: [g(1.3, { u: 0.25, dR: [0.2, 0.7, 0.7], R: [-0.36, -0.36, 0.56] }, { u: 0.5, dR: [-0.46, 0.66, 0.6] }, { u: 0.75, dR: [0.1, 0.7, 0.7] }), roll] },
  cap_chainer: { only: true, calm: [g(2.4, { u: 0.5, chest: [0.04, 0, 0.14], head: [0, 0, -0.24] }, { u: 1.1, chest: [0.04, 0, -0.14], head: [0, 0, 0.24] }, { u: 1.7, chest: [-0.06, 0, 0], head: [-0.36, 0, 0] })], alert: [growl(0.6), growl(0.6, -1), roll] },
  cap_watcher: { only: true, calm: [g(2.6, ...stay({ u: 0.4, head: [-0.05, 0.7, 0], chest: [0.02, 0.2, 0] }, 0.9), ...stay({ u: 1.4, head: [-0.05, -0.5, 0], chest: [0.02, -0.06, 0] }, 2))], alert: [g(1.5, ...stay({ u: 0.4, R: [-0.12, -0.5, 0.5], dR: [0.2, 0.12, 0.96], head: [0.02, 0.16, -0.06] }, 1, { dR: [0.05, 0.12, 0.98] }))] },
  ...Object.fromEntries(['cap_twins', 'twin_image'].map((id) => [id, { only: true, alert: [g(1.2, { u: 0.2, dR: [-0.5, 0.5, 0.7] }, { u: 0.4, dR: [0.1, 0.05, 1] }, { u: 0.6, dR: [-0.3, 0.3, 0.9] }), g(1.3, { u: 0.3, hip: [0, -0.1, 0.06] }, { u: 0.5, hip: [0, -0.03, -0.04], R: [0.02, -0.3, 0.62] }, { u: 0.9, hip: [0, -0.08, 0.04] })] } as Stir])),
  cap_quarter: { only: true, calm: [g(2.2, { u: 0.4, hipR: [0, 0.1, 0.08], R: [-0.6, -0.36, 0.52] }, { u: 0.8, hipR: [0, -0.1, -0.08] }, { u: 1.2, hipR: [0, 0.1, 0.08] }, { u: 1.6, hipR: [0, 0, -0.05] })], alert: [g(1.3, { u: 0.2, R: [-0.6, -0.34, 0.54] }, { u: 0.34, R: [-0.6, -0.5, 0.5] }, { u: 0.48, R: [-0.6, -0.34, 0.54] }, { u: 0.62, R: [-0.6, -0.5, 0.5], head: [-0.1, 0.1, 0.06] }), roll] },
  ...PEOPLE,
};
/** Alle Regungen einer Figur, fertig sortiert */
export interface Stirs { calm: readonly Move[]; alert: readonly Move[]; talk: readonly Move[]; /** So viele gehören jeweils dem Stil, danach folgen die eigenen */ shared: { calm: number; alert: number; talk: number } }
/** Wer beginnende Gesten hören will, trägt sich hier ein (Klang). Die Bewegung hängt nicht davon ab. */ export const listener: { tell: ((note: StirNote) => void) | null } = { tell: null };
const sorted = new WeakMap<FigureModel, Stirs>();
export function stirsFor(m: FigureModel): Stirs {
  let l = sorted.get(m); if (l) return l; const o = OWN[nameOf(m.key)], quad = m.rig.kind === 'quad', still = m.key === 'training_dummy', loop = m.clips?.interact;
  const calm = quad ? QUAD_GESTURES : GESTURES[m.style], alert = quad ? PROWL : THREATS[m.style], shared = { calm: o?.only ? 0 : calm.length, alert: o?.only ? 0 : alert.length, talk: 0 };
  l = still ? { calm: [], alert: [], talk: [], shared } : { shared, calm: m.rest ?? [...(o?.only ? [] : calm), ...(o?.calm ?? [])], alert: [...(o?.only ? [] : alert), ...(o?.alert ?? [])], talk: [...(o?.talk ?? []), ...(o?.talk && loop ? [loop] : [])] };
  sorted.set(m, l); return l;
}
/** Verletzt: Die freie Hand presst sich an die Seite. Wer beide Hände braucht oder einen Schild trägt, krümmt sich nur */
export const HURT: Partial<Record<StyleId, StanceOverride>> = { sword: { L: [-0.1, -0.52, 0.34], dL: [-0.7, 0.1, 0.4] }, dual: { L: [-0.02, -0.54, 0.4], dL: [-0.8, 0.2, 0.3] }, staff: { L: [-0.1, -0.5, 0.34], dL: [-0.7, 0.1, 0.4] }, focus: { L: [-0.08, -0.52, 0.36], dL: [-0.7, 0.1, 0.4] }, totem: { L: [-0.1, -0.52, 0.34], dL: [-0.7, 0.1, 0.4] }, claw: { L: [-0.06, -0.6, 0.36] } };

// ---------------------------------------------------------------- Handlungen außerhalb des Kampfs
export type Act = 'drink' | 'wear' | 'cheer' | 'help' | 'pet' | FolkAct;
/** Trinken: greift an den Gürtel, setzt an, wirft den Kopf zurück, atmet aus. Der freie Arm führt, die Beine laufen weiter */
const drink: Move = g(1.15, { u: 0.14, L: [0.2, -0.88, 0.02], dL: [0.2, -0.5, 0.5], two: 0, chest: [0.05, 0.08, 0] }, { u: 0.34, L: [0.02, 0.06, 0.44], dL: [-0.2, 0.9, 0.3], two: 0, head: [-0.1, 0, 0] }, { u: 0.48, L: [0.0, 0.16, 0.4], dL: [-0.2, 0.5, -0.7], two: 0, head: [-0.42, 0, 0], chest: [-0.12, 0, 0] }, { u: 0.74, L: [0.0, 0.2, 0.38], dL: [-0.2, 0.4, -0.8], two: 0, head: [-0.48, 0, 0], chest: [-0.14, 0, 0] }, { u: 0.9, L: [0.34, -0.3, 0.4], dL: [0.4, 0.4, 0.6], two: 0, head: [0.1, 0, 0], chest: [0.06, 0, 0] }, { u: 1.04, L: [0.3, -0.7, 0.24], two: 0 });
/** Mit dem Schild am Arm: Er bleibt vor dem Leib, getrunken wird dahinter */
const drinkCovered: Move = { ...drink, k: drink.k.map((k) => (k.L ? { ...k, dL: [0.42, 0.04, 0.9] as [number, number, number], L: [k.L[0], Math.min(0.02, k.L[1]), k.L[2] + 0.08] as [number, number, number] } : k)) };
/** Anlegen: zieht den Gurt über der Schulter fest, sieht an sich hinab, rückt die Schultern zurecht, hebt die Waffe */
const wear: readonly Move[] = [
  g(2.5, { u: 0.3, L: [-0.26, -0.08, 0.36], dL: [-0.7, 0.3, 0.2], two: 0, head: [0.2, -0.3, 0], chest: [0, -0.1, 0.04] }, { u: 0.55, L: [-0.18, -0.24, 0.4], dL: [-0.7, 0, 0.3], two: 0, chest: [0.04, 0.06, -0.06], head: [0.24, -0.2, 0] }, { u: 0.8, L: [0.02, -0.6, 0.36], dL: [-0.5, 0, 0.5], two: 0, head: [0.36, 0, 0] }, { u: 1.15, L: [0.3, -0.7, 0.24], two: 0, chest: [-0.1, 0.1, 0.08], head: [0.1, 0.1, 0] }, { u: 1.4, chest: [-0.12, -0.08, -0.08], spine: [-0.04, 0, 0], head: [-0.05, 0, 0] }, { u: 1.8, R: [-0.26, -0.3, 0.6], head: [0.12, -0.16, 0] }),
  g(2.2, ...stay({ u: 0.35, R: [-0.2, -0.18, 0.62], dR: [0.2, 0.94, 0.3], head: [0.06, -0.12, 0.05] }, 0.8, { dR: [0.5, 0.84, 0.2] }), { u: 1.15, R: [-0.3, -0.4, 0.54], dR: [-0.1, 0.6, 0.8], head: [-0.1, 0, 0], chest: [-0.05, 0.05, 0] }, { u: 1.5, hip: [0.04, -0.06, 0], chest: [0.02, -0.06, 0.05] }),
];
/** Aufhelfen: beugt sich hinab und zieht den anderen am Arm hoch */
const help: Move = g(1.3, { u: 0.2, L: [0.16, -0.62, 0.74], dL: [0, -0.3, 0.95], two: 0, hip: [0, -0.22, 0.05], hipR: [0.3, 0, 0], spine: [0.3, 0, 0], head: [-0.1, 0, 0] }, { u: 0.45, L: [0.14, -0.66, 0.74], two: 0, hip: [0, -0.26, 0.02], hipR: [0.32, 0, 0], spine: [0.32, 0, 0] }, { u: 0.75, L: [0.16, -0.24, 0.6], dL: [0, 0.5, 0.8], two: 0, hip: [0, -0.06, -0.08], hipR: [-0.04, 0, 0], spine: [-0.04, 0, 0], chest: [-0.05, 0.1, 0] }, { u: 1, L: [0.3, -0.3, 0.56], two: 0 });
/** Streicheln: lässt sich auf ein Knie nieder, streicht langsam vom Kopf über den Rücken, krault zwischendurch und steht wieder auf (u in s) */
type V3 = [number, number, number]; const PET: { two: number; hip: V3; hipR: V3; spine: V3; chest: V3; head: V3; R: V3 } = { two: 0, hip: [0, -0.52, 0.02], hipR: [0.16, 0, 0], spine: [0.24, 0, 0], chest: [0.1, -0.16, 0], head: [0.16, 0.05, 0], R: [-0.2, -0.62, 0.36] };
const pet: Move = g(7.1, ...([{ u: 0.6, L: [0.02, -0.34, 0.78], dL: [0, -0.3, 0.95], ...PET }, ...[0.9, 1.9, 2.9, 4.6].flatMap((u) => [{ u, L: [0, -0.32, 0.86] as V3, dL: [0, -0.3, 0.95] as V3, ...PET }, { u: u + 0.6, L: [0.16, -0.46, 0.96] as V3, dL: [0.1, -0.45, 0.89] as V3, ...PET, hip: [0, -0.53, 0.06] as V3 }]), ...[3.85, 4, 4.15, 4.3, 5.5, 5.65, 5.8, 5.95].map((u, i) => ({ u, L: [i % 2 ? 0.05 : -0.03, -0.35, 0.86] as V3, dL: [0, -0.3, 0.95] as V3, ...PET })), { u: 6.65, L: [0.2, -0.5, 0.5], two: 0, hip: [0, -0.16, 0] }] as Parameters<typeof g>[1][]).sort((a, b) => a.u - b.u));
const cheer: readonly Move[] = [g(2.4, { u: 0.3, L: [0.24, -0.3, 0.5], two: 0, hip: [0, -0.1, 0] }, { u: 0.55, L: [0.36, 0.86, 0.2], dL: [0, 1, 0.1], two: 0, chest: [-0.12, 0.05, 0], head: [-0.24, 0, 0], jaw: 0.5, hip: [0, 0, 0] }, { u: 0.9, L: [0.34, 0.7, 0.26], two: 0 }, { u: 1.2, L: [0.36, 0.88, 0.18], two: 0, head: [-0.28, 0.1, 0] }, { u: 1.7, L: [0.3, 0.1, 0.44], two: 0 })];
/** Wie der Leib beim Trinken mitgeht; Hand und Dauer bleiben gleich, der Schluck darf niemanden aufhalten */
const SIPS: Record<string, Key[]> = {
  // breitbeinig, wirft den Kopf in den Nacken und schüttelt sich einmal durch
  guardian: [{ u: 0.2, hip: [0, -0.1, 0.02], spine: [0.1, 0, 0] }, { u: 0.45, hip: [0, -0.03, -0.05], hipR: [-0.06, -0.24, 0], spine: [-0.12, 0.06, 0] }, { u: 0.66, hip: [0, -0.03, -0.05], hipR: [-0.06, -0.24, 0], spine: [-0.14, 0.06, 0] }, { u: 0.86, hip: [0, -0.13, 0.03], spine: [0.16, 0.06, 0.03] }],
  // duckt sich weg, die rechte Klinge bleibt oben und zeigt nach vorn
  shade: [{ u: 0.24, hip: [0.05, -0.2, -0.03], hipR: [0.1, -0.5, 0.03], spine: [0.12, 0.04, 0.05], R: [-0.44, -0.3, 0.6], dR: [0.2, 0.3, 0.94] }, { u: 0.64, hip: [0.06, -0.22, -0.04], hipR: [0.08, -0.54, 0.03], spine: [0.06, 0.04, 0.06], R: [-0.44, -0.26, 0.62], dR: [0.2, 0.3, 0.94] }, { u: 0.86, hip: [0, -0.18, 0.02], spine: [0.2, 0.06, 0] }],
  // kerzengerade, das Gewicht auf einem Bein
  arcanist: [{ u: 0.3, hip: [-0.05, -0.03, 0], hipR: [0, -0.06, 0.05], spine: [0, 0.02, -0.05] }, { u: 0.64, hip: [-0.05, -0.02, -0.01], hipR: [-0.02, -0.04, 0.05], spine: [-0.06, 0.02, -0.05] }, { u: 0.86, hip: [-0.02, -0.05, 0], spine: [0.06, 0.02, 0] }],
  // beugt sich über die Flasche, schluckt hastig, dann läuft es ihm kalt den Rücken hinab
  soulcaller: [{ u: 0.26, hip: [0, -0.1, 0.02], hipR: [0.1, 0, 0], spine: [0.24, 0, 0] }, { u: 0.5, hip: [0, -0.05, -0.02], hipR: [0, 0, 0], spine: [0.04, 0, 0] }, { u: 0.68, hip: [0, -0.05, -0.02], spine: [0.02, 0, 0] }, { u: 0.8, hip: [0.02, -0.12, 0.01], spine: [0.22, 0.05, 0.05] }, { u: 0.88, hip: [-0.02, -0.12, 0.01], spine: [0.22, -0.05, -0.05] }],
};
const sips = new Map<string, readonly Move[]>();
function drinks(name: string, style: StyleId): readonly Move[] { const base = style === 'shield' ? drinkCovered : drink, own = SIPS[name]; if (!own) return [base]; const key = name + (base === drink ? '' : '|'); let l = sips.get(key); if (!l) sips.set(key, (l = [{ ...base, k: join(base.k, own) }])); return l; }
export function actsOf(name: string, style: StyleId, act: Act, held = FREE): readonly Move[] { return act in FOLK_ACTS ? FOLK_ACTS[act as FolkAct].map((m) => laden(m, held)) : act === 'drink' ? drinks(name, style) : act === 'wear' ? wear : act === 'help' ? [name.startsWith('npc_') ? laden(help, held) : help] : act === 'pet' ? [pet] : (OWN[name]?.cheer ?? cheer); }

/** Gespräch: Wo gerade gesprochen wird und bis wann die Zeile dauert (Uhr des Browsers in ms). Eine Zeile gilt dem Bewohner, vor dem der eigene Held steht. */
export const speech = { until: 0 };
/** Sprechdauer einer Zeile in Sekunden: rund 15 Zeichen je Sekunde */ export const spoken = (text: string) => Math.min(14, 1 + text.length / 15);
