/** Gangart und Körpergefühl je Figur, nach Modellschlüssel (Teil vor `|`). Ergänzt `gait` des Modells; was hier steht, geht vor. */
import type { Gait } from './locomotion';
import { BODY, type BodyTraits } from './body';

const GAITS: Record<string, Partial<Gait>> = {
  // Helden: der Wächter stapft, die Schattenklinge gleitet geduckt, der Arkanist schreitet, der Seelenrufer schleicht gebeugt
  guardian: { stomp: 0.35, track: 0.02 }, shade: { lean: 1.5, twist: 1.6, rise: 0.8, heel: 1.1, lift: 1.05, track: -0.02, swing: 0.55, swingR: 0.5 }, arcanist: { lift: 0.8, stride: 0.92, heel: 0.8, lean: 1.1 }, soulcaller: { prowl: 0.12, lift: 0.75, heel: 0.75, wobble: 0.2 },
  c_guardian: { stomp: 0.35 }, c_hunter: { lean: 1.2, heel: 1.1 },
  // Schlurfend: ein Bein wird nachgezogen, der Oberkörper pendelt darüber
  lost: { limp: 0.9, wobble: 1, crouch: 0.02, cadence: 0.95, heel: 0.5, rise: 0.2 }, drowned: { limp: 0.7, wobble: 1.25, stomp: 0.3, cadence: 0.85, heel: 0.35, track: 0.03, rise: 0.1 }, ash_shaman: { limp: 0.4, wobble: 0.5, heel: 0.5 }, ruin_archer: { wobble: 0.35, heel: 0.8 },
  // Frierend: kurze, hastige Schritte, die Knie bleiben zusammen
  warmth_thief: { cadence: 1.15, wobble: 0.55, crouch: 0.03, heel: 0.7, track: -0.02, rise: 0.15 },
  // Lauernd: tief, der Kopf bleibt auf einer Höhe
  shadow_hunter: { prowl: 0.75, stride: 1.2, lift: 1.1, bob: 0.7, rise: 0.15 }, ember_fiend: { prowl: 0.3, cadence: 1.12, wobble: 0.6, rise: 0.1, heel: 1.2 }, shadeling: { cadence: 1.15, wobble: 0.7, prowl: 0.2 },
  // Wuchtig: der Fuß fällt, der Körper sackt nach
  colossus: { stomp: 1, bob: 1.1, sway: 1.7, cadence: 0.82, lift: 1.25, heel: 0.4, track: 0.05, rise: 0 }, cursed_knight: { stomp: 0.8, bob: 1.1, sway: 1.2, heel: 0.5, cadence: 0.92, rise: 0.2 }, ash_tyrant: { stomp: 0.9, bob: 1.2, heel: 0.5, rise: 0.1 }, fallen_guardian: { stomp: 0.6, heel: 0.6, rise: 0.2 },
  glacier: { stomp: 1, bob: 1.2, sway: 1.9, cadence: 0.72, lift: 1.1, heel: 0.3, track: 0.07, rise: 0, limp: 0.12 }, snow_warden: { stomp: 0.7, bob: 1, sway: 1.4, cadence: 0.9, heel: 0.5, track: 0.03, rise: 0.1 },
  // Wärter aus Wäldern und Valtheris: der Eintreiber wälzt sich voran, der Fallensteller schleicht, der Verdunkler gleitet, der Turmwächter stampft auf Stroh
  mill_warden: { stomp: 0.8, bob: 1.1, sway: 1.8, cadence: 0.92, heel: 0.4, track: 0.06, rise: 0.05, wobble: 0.3 }, lodge_warden: { prowl: 0.55, stride: 1.15, lift: 1.15, heel: 1, twist: 1.1, rise: 0.2 }, archive_warden: { lift: 0.3, bob: 0.15, stride: 0.55, cadence: 1.1, heel: 0.15, rise: 0 }, belfry_warden: { stomp: 0.55, bob: 1, sway: 1.3, cadence: 0.92, heel: 0.4, track: 0.04, rise: 0.05 },
  // Wärter aus Heiligtum und Aschelande: Holzschuhe klappern, der Harpunier federt, die Aufseherin schreitet, der Köhler schleppt den Kessel
  bath_warden: { stomp: 0.5, bob: 1.1, sway: 1.5, cadence: 0.95, heel: 0.6, track: 0.03, rise: 0.1 }, boat_warden: { stride: 1.1, prowl: 0.25, lift: 1.05, heel: 0.9, twist: 1.2, rise: 0.3 }, forge_warden: { stomp: 0.35, stride: 1.05, heel: 0.9, sway: 0.9, bob: 0.8, rise: 0.4 }, kiln_warden: { stomp: 0.5, limp: 0.35, wobble: 0.7, crouch: 0.03, cadence: 0.88, heel: 0.4, rise: 0 },
  // Hauptleute aus Aschelande, Zitadelle und Frostkrone: Alma trippelt unter der Last, Bodo stapft im Joch, Selma geht lautlos, Hanno tänzelt, Ottmar watschelt
  cap_powder: { cadence: 1.15, bob: 1.3, wobble: 0.4, heel: 0.7, rise: 0.3 }, cap_chainer: { stomp: 1, bob: 1.1, sway: 1.7, cadence: 0.82, heel: 0.4, track: 0.06, rise: 0 }, cap_watcher: { stride: 1.1, prowl: 0.2, lift: 0.95, heel: 0.9, rise: 0.4 }, cap_twins: { stride: 1.05, lift: 1.1, heel: 1.1, track: -0.03, twist: 1.1, rise: 0.8 }, twin_image: { stride: 1.05, lift: 1.1, heel: 1.1, track: -0.03, twist: 1.1, rise: 0.8 }, cap_quarter: { stomp: 0.7, bob: 1.2, sway: 2, cadence: 0.95, heel: 0.35, track: 0.08, rise: 0, wobble: 0.5 },
  // Hauptleute aus Wäldern, Valtheris und Heiligtum: der Hundeführer pirscht, die Fahnenträgerin schreitet zur Parade, der Schildherr schiebt sein Tor, der Trommler watschelt, die Flößerin wiegt sich, der Feldscher stakst
  cap_houndmaster: { prowl: 0.5, stride: 1.12, lift: 1.05, heel: 1, twist: 1.3, rise: 0.2 }, cap_banner: { stride: 1.08, heel: 1.05, rise: 0.6, bob: 0.7, sway: 0.7 }, cap_shield: { stomp: 1, bob: 1.1, sway: 1.5, cadence: 0.84, heel: 0.35, track: 0.05, rise: 0 }, cap_drummer: { stomp: 0.5, bob: 1.3, sway: 2, cadence: 1.05, heel: 0.5, track: 0.07, rise: 0.1, wobble: 0.35 }, cap_ferryman: { stomp: 0.35, bob: 1, sway: 1.6, cadence: 0.94, heel: 0.7, track: 0.04, rise: 0.1 }, cap_surgeon: { stride: 1.18, prowl: 0.3, lift: 1.2, cadence: 0.95, heel: 0.8, wobble: 0.35, rise: 0.4 },
  // Schreitend: kleine, ruhige Schritte unter langer Robe
  frost_nurse: { lift: 0.4, bob: 0.3, stride: 0.6, cadence: 1.15, heel: 0.2, rise: 0, wobble: 0.3 },
  frost_weaver: { lift: 0.4, bob: 0.25, stride: 0.72, cadence: 0.85, heel: 0.25, rise: 0 },
  mist_witch: { lift: 0.5, bob: 0.35, stride: 0.75, heel: 0.3, rise: 0 }, tide_priest: { lift: 0.55, bob: 0.45, stride: 0.78, heel: 0.3, limp: 0.15, rise: 0 },
  // Frostkrone: gegen den Wind gestemmt; Hunde und Gräber laufen über eigene Schaltungen; die Wache schreitet steif
  rime_walker: { limp: 0.3, wobble: 0.55, crouch: 0.02, cadence: 0.88, heel: 0.45, rise: 0, stomp: 0.2 }, snow_lurker: { stomp: 0.35, wobble: 0.3, cadence: 1.05, heel: 0.4, rise: 0, twist: 0.4 }, crown_archer: { stomp: 0.3, heel: 0.6, rise: 0.3, cadence: 0.95 },
  // Zwischengegner
  raven_hunter: { prowl: 0.4, stride: 1.12, lift: 1.05, bob: 0.75, rise: 0.15 }, wall_captain: { stomp: 0.55, bob: 0.8, sway: 0.7, heel: 0.8, cadence: 0.96, rise: 0.2 }, high_priest: { lift: 0.5, bob: 0.4, stride: 0.75, heel: 0.3, limp: 0.2, rise: 0 }, chain_smith: { stomp: 1, bob: 1.15, sway: 1.6, cadence: 0.84, heel: 0.4, limp: 0.2, rise: 0 }, chain_master: { stomp: 0.65, bob: 0.9, sway: 1.1, heel: 0.55, cadence: 0.92, rise: 0.15 },
  // Soldaten: gedrillter Gleichschritt, gerades Kreuz, kein Pendeln; Schild und Hammer drücken schwer auf den Fuß
  sol_pike: { stride: 1.06, heel: 1.05, rise: 0.4, wobble: 0, stomp: 0.2 }, sol_shield: { stomp: 0.55, heel: 0.7, cadence: 0.95, rise: 0.15, track: 0.02 }, sol_crossbow: { heel: 1, rise: 0.4, wobble: 0 }, sol_drum: { lift: 1.2, heel: 1, rise: 0.45, stomp: 0.25 }, sol_medic: { cadence: 1.08, heel: 0.95, rise: 0.3 }, sol_hook: { stomp: 0.35, heel: 0.8, rise: 0.2, track: 0.02 }, sol_sapper: { stomp: 0.75, cadence: 0.92, heel: 0.55, sway: 1.3, rise: 0.05, track: 0.04 },
};
const BODIES: Record<string, Partial<BodyTraits>> = {
  guardian: { mass: 1.35, lean: 0.95 }, shade: { mass: 0.75, lean: 0.4, bounce: 1.3 }, arcanist: { mass: 1.5, lean: 0.5, bounce: 0.6 }, soulcaller: { mass: 1, lean: 0.85, bounce: 0.6, sway: 1.3 }, c_guardian: { mass: 1.35 }, c_hunter: { mass: 0.85 },
  lost: { mass: 0.9, sway: 1.6, bounce: 0.5 }, drowned: { mass: 1.3, sway: 1.9, bounce: 0.35, breath: 1.4 }, shadeling: { mass: 0.5, lean: 1.3, bounce: 2 }, ember_fiend: { mass: 0.6, lean: 1.3, bounce: 1.8, breath: 1.5 }, shadow_hunter: { mass: 0.75, lean: 1.25, bounce: 1.1 },
  colossus: { mass: 5, lean: 0.6, breath: 1.6, bounce: 0.4, sway: 1.2 }, cursed_knight: { mass: 2.2, lean: 0.8, bounce: 0.5, breath: 1.2 }, training_dummy: { lean: 0, breath: 0, bounce: 0, sway: 0 },
  frost_nurse: { mass: 2.4, lean: 0.45, bounce: 0.2 },
  frost_weaver: { mass: 1.6, lean: 0.4, bounce: 0.2, sway: 0.8 }, warmth_thief: { mass: 0.8, lean: 1.1, bounce: 1.1, breath: 1.3 }, glacier: { mass: 6, lean: 0.55, breath: 1.5, bounce: 0.2, sway: 1.1 }, snow_warden: { mass: 3, lean: 0.6, breath: 1.5, bounce: 0.2 },
  mill_warden: { mass: 3.4, lean: 0.5, breath: 1.6, bounce: 0.6, sway: 1.3 }, lodge_warden: { mass: 1.1, lean: 1.1, breath: 1.3, bounce: 0.7 }, archive_warden: { mass: 1.5, lean: 0.5, breath: 0.7, bounce: 0 }, belfry_warden: { mass: 3.2, lean: 0.55, breath: 1.4, bounce: 0.2 },
  bath_warden: { mass: 2.4, lean: 0.6, breath: 1.4, bounce: 0.4 }, boat_warden: { mass: 1.4, lean: 0.9, breath: 1.1, bounce: 0.6 }, forge_warden: { mass: 1.8, lean: 0.6, breath: 1, bounce: 0.3 }, kiln_warden: { mass: 2.6, lean: 0.7, breath: 1.7, bounce: 0.3, sway: 1.2 },
  cap_powder: { mass: 1.5, lean: 0.9, breath: 1.2, bounce: 1.1 }, cap_chainer: { mass: 4.2, lean: 0.6, breath: 1.6, bounce: 0.4, sway: 1.2 }, cap_watcher: { mass: 1.3, lean: 0.7, breath: 0.8, bounce: 0.3 }, cap_twins: { mass: 0.9, lean: 0.7, bounce: 0.7 }, twin_image: { mass: 0.9, lean: 0.7, bounce: 0.7 }, cap_quarter: { mass: 3.6, lean: 0.45, breath: 1.6, bounce: 0.7, sway: 1.4 },
  cap_houndmaster: { mass: 1, lean: 1.15, breath: 1.3, bounce: 0.9 }, cap_banner: { mass: 1.6, lean: 0.6, breath: 0.9, bounce: 0.4 }, cap_shield: { mass: 4.4, lean: 0.5, breath: 1.5, bounce: 0.2 }, cap_drummer: { mass: 3.2, lean: 0.5, breath: 1.5, bounce: 1, sway: 1.3 }, cap_ferryman: { mass: 2.2, lean: 0.8, breath: 1.2, bounce: 0.5, sway: 1.2 }, cap_surgeon: { mass: 1, lean: 0.9, breath: 1.1, bounce: 0.5, sway: 1.2 }, war_hound: { mass: 0.6, lean: 1.3 }, war_banner: { lean: 0, breath: 0, bounce: 0, sway: 0 }, tonic_flask: { lean: 0, breath: 0, bounce: 0, sway: 0 },
  hollow_stag: { mass: 3, lean: 0.4, bounce: 0 }, fallen_guardian: { mass: 3.2, lean: 0.55, bounce: 0.3 }, ash_tyrant: { mass: 4.5, lean: 0.5, bounce: 0.3 }, drowned_oracle: { mass: 2, lean: 0.5, bounce: 0 }, eclipse_heart: { mass: 2, lean: 0.5, bounce: 0 }, thorn_beast: { mass: 1.2, lean: 0.8 },
  rime_walker: { mass: 1.3, sway: 1.4, bounce: 0.3, breath: 1.2 }, ice_hound: { mass: 0.7, lean: 1.2 }, snow_lurker: { mass: 1.5, lean: 0.5, bounce: 0.3, sway: 0.7 }, crown_archer: { mass: 1.5, lean: 0.8, bounce: 0.4 },
  raven_hunter: { mass: 1, lean: 0.9, bounce: 0.9 }, wall_captain: { mass: 2, lean: 0.75, bounce: 0.5 }, high_priest: { mass: 1.4, lean: 0.5, bounce: 0.5, sway: 1.3 }, chain_smith: { mass: 4, lean: 0.6, bounce: 0.4, breath: 1.5 }, chain_master: { mass: 2.8, lean: 0.65, bounce: 0.4, breath: 1.2 },
  sol_pike: { mass: 1.4, lean: 0.6, bounce: 0.4, sway: 0.6 }, sol_shield: { mass: 2.2, lean: 0.55, bounce: 0.3 }, sol_crossbow: { mass: 1.3, lean: 0.6, bounce: 0.4, sway: 0.6 }, sol_drum: { mass: 1.4, lean: 0.4, bounce: 0.5, sway: 0.5 }, sol_medic: { mass: 1.1, lean: 0.8, bounce: 0.5 }, sol_hook: { mass: 1.8, lean: 0.7, bounce: 0.4 }, sol_sapper: { mass: 3, lean: 0.55, breath: 1.4, bounce: 0.3, sway: 1.1 },
};
export const nameOf = (key: string) => { const i = key.indexOf('|'); return i < 0 ? key : key.slice(0, i); };
export const gaitOf = (key: string): Partial<Gait> => GAITS[nameOf(key)] ?? {};
export const bodyOf = (key: string): BodyTraits => ({ ...BODY, ...(key.startsWith('npc_') ? { bounce: 0 } : {}), ...BODIES[nameOf(key)] });
