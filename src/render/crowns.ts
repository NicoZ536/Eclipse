/** Wie hoch Bosse samt Krone, Geweih und Hut aufragen: Danach öffnet die Kamera den Ausschnitt, damit kein Kopf hinter der Bossleiste steht. */
import type { EnemyId } from '../contracts/ids';
import type { Actor } from '../contracts/sim';

/** Scheitel im Stand, geteilt durch die Größe der Figur (`scale`), höchster Wert über alle Phasen und das ganze Wiegen (80 Anfangsstellen); `render.scheitel` misst am Modell nach */
const CROWN: Partial<Record<EnemyId, number>> = { hollow_stag: 2.55, fallen_guardian: 2.9, drowned_oracle: 2.6, ash_tyrant: 2.9, eclipse_heart: 2.78, frost_nurse: 2.64, light_keeper: 2.4, fleet_captain: 2.3, councilman: 2.01, house_steward: 2.35, raven_hunter: 2.08, wall_captain: 2.26, high_priest: 2.55, chain_smith: 2.17, chain_master: 2.55, snow_warden: 2.26, town_crier: 2.04, mill_warden: 2.35, lodge_warden: 2.36, archive_warden: 2.66, belfry_warden: 2.32, bath_warden: 2.44, boat_warden: 2.29, forge_warden: 2.2, kiln_warden: 2.19, cap_houndmaster: 2.4, cap_banner: 2.6, cap_shield: 2.15, cap_drummer: 1.9, cap_ferryman: 2, cap_surgeon: 2.2, cap_powder: 1.75, cap_chainer: 2.3, cap_watcher: 2.35, cap_twins: 2.3, cap_quarter: 2.25, chain_marshal: 2.47, chain_daughter: 1.8, chain_father: 1.6, net_master: 2.15, fog_ringer: 2.15, wreck_bosun: 2.15, cloth_weaver: 1.8 };
/** Höhe des Scheitels über dem Boden (m) */
export const crownOf = (a: Pick<Actor, 'defId' | 'scale'>): number => a.scale * (CROWN[a.defId as EnemyId] ?? 2.3);
