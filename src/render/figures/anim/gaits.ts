/** Gangart und Körpergefühl je Figur, nach Modellschlüssel (Teil vor `|`). Ergänzt `gait` des Modells; was hier steht, geht vor. */
import type { Gait } from './locomotion';
import { BODY, type BodyTraits } from './body';

const GAITS: Record<string, Partial<Gait>> = {
  // Helden: der Wächter stapft, die Schattenklinge gleitet geduckt, der Arkanist schreitet, der Seelenrufer schleicht gebeugt
  guardian: { stomp: 0.35, track: 0.02 }, shade: { lean: 1.5, twist: 1.6, rise: 0.8, heel: 1.1, lift: 1.05, track: -0.02, swing: 0.55, swingR: 0.5 }, arcanist: { lift: 0.8, stride: 0.92, heel: 0.8, lean: 1.1 }, soulcaller: { prowl: 0.12, lift: 0.75, heel: 0.75, wobble: 0.2 },
  c_guardian: { stomp: 0.35 }, c_hunter: { lean: 1.2, heel: 1.1 },
  // Schlurfend: ein Bein wird nachgezogen, der Oberkörper pendelt darüber
  lost: { limp: 0.9, wobble: 1, crouch: 0.02, cadence: 0.95, heel: 0.5, rise: 0.2 }, drowned: { limp: 0.7, wobble: 1.25, stomp: 0.3, cadence: 0.85, heel: 0.35, track: 0.03, rise: 0.1 }, ash_shaman: { limp: 0.4, wobble: 0.5, heel: 0.5 }, ruin_archer: { wobble: 0.35, heel: 0.8 },
  // Lauernd: tief, der Kopf bleibt auf einer Höhe
  shadow_hunter: { prowl: 0.75, stride: 1.2, lift: 1.1, bob: 0.7, rise: 0.15 }, ember_fiend: { prowl: 0.3, cadence: 1.12, wobble: 0.6, rise: 0.1, heel: 1.2 }, shadeling: { cadence: 1.15, wobble: 0.7, prowl: 0.2 },
  // Wuchtig: der Fuß fällt, der Körper sackt nach
  colossus: { stomp: 1, bob: 1.1, sway: 1.7, cadence: 0.82, lift: 1.25, heel: 0.4, track: 0.05, rise: 0 }, cursed_knight: { stomp: 0.8, bob: 1.1, sway: 1.2, heel: 0.5, cadence: 0.92, rise: 0.2 }, ash_tyrant: { stomp: 0.9, bob: 1.2, heel: 0.5, rise: 0.1 }, fallen_guardian: { stomp: 0.6, heel: 0.6, rise: 0.2 },
  // Schreitend: kleine, ruhige Schritte unter langer Robe
  mist_witch: { lift: 0.5, bob: 0.35, stride: 0.75, heel: 0.3, rise: 0 }, tide_priest: { lift: 0.55, bob: 0.45, stride: 0.78, heel: 0.3, limp: 0.15, rise: 0 },
  // Zwischengegner
  raven_hunter: { prowl: 0.4, stride: 1.12, lift: 1.05, bob: 0.75, rise: 0.15 }, wall_captain: { stomp: 0.55, bob: 0.8, sway: 0.7, heel: 0.8, cadence: 0.96, rise: 0.2 }, high_priest: { lift: 0.5, bob: 0.4, stride: 0.75, heel: 0.3, limp: 0.2, rise: 0 }, chain_smith: { stomp: 1, bob: 1.15, sway: 1.6, cadence: 0.84, heel: 0.4, limp: 0.2, rise: 0 }, chain_master: { stomp: 0.65, bob: 0.9, sway: 1.1, heel: 0.55, cadence: 0.92, rise: 0.15 },
};
const BODIES: Record<string, Partial<BodyTraits>> = {
  guardian: { mass: 1.35, lean: 0.95 }, shade: { mass: 0.75, lean: 0.4, bounce: 1.3 }, arcanist: { mass: 1.5, lean: 0.5, bounce: 0.6 }, soulcaller: { mass: 1, lean: 0.85, bounce: 0.6, sway: 1.3 }, c_guardian: { mass: 1.35 }, c_hunter: { mass: 0.85 },
  lost: { mass: 0.9, sway: 1.6, bounce: 0.5 }, drowned: { mass: 1.3, sway: 1.9, bounce: 0.35, breath: 1.4 }, shadeling: { mass: 0.5, lean: 1.3, bounce: 2 }, ember_fiend: { mass: 0.6, lean: 1.3, bounce: 1.8, breath: 1.5 }, shadow_hunter: { mass: 0.75, lean: 1.25, bounce: 1.1 },
  colossus: { mass: 5, lean: 0.6, breath: 1.6, bounce: 0.4, sway: 1.2 }, cursed_knight: { mass: 2.2, lean: 0.8, bounce: 0.5, breath: 1.2 }, training_dummy: { lean: 0, breath: 0, bounce: 0, sway: 0 },
  hollow_stag: { mass: 3, lean: 0.4, bounce: 0 }, fallen_guardian: { mass: 3.2, lean: 0.55, bounce: 0.3 }, ash_tyrant: { mass: 4.5, lean: 0.5, bounce: 0.3 }, drowned_oracle: { mass: 2, lean: 0.5, bounce: 0 }, eclipse_heart: { mass: 2, lean: 0.5, bounce: 0 }, thorn_beast: { mass: 1.2, lean: 0.8 },
  raven_hunter: { mass: 1, lean: 0.9, bounce: 0.9 }, wall_captain: { mass: 2, lean: 0.75, bounce: 0.5 }, high_priest: { mass: 1.4, lean: 0.5, bounce: 0.5, sway: 1.3 }, chain_smith: { mass: 4, lean: 0.6, bounce: 0.4, breath: 1.5 }, chain_master: { mass: 2.8, lean: 0.65, bounce: 0.4, breath: 1.2 },
};
export const nameOf = (key: string) => { const i = key.indexOf('|'); return i < 0 ? key : key.slice(0, i); };
export const gaitOf = (key: string): Partial<Gait> => GAITS[nameOf(key)] ?? {};
export const bodyOf = (key: string): BodyTraits => ({ ...BODY, ...(key.startsWith('npc_') ? { bounce: 0 } : {}), ...BODIES[nameOf(key)] });
