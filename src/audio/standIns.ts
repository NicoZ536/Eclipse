/**
 * Stellvertreter: Solange die nachgelieferten Gebiete und Wüste keine eigenen Aufnahmen haben, klingen sie mit vorhandenen Dateien (Klangliste in docs/INHALTE.md).
 * Eigene Aufnahmen im Verzeichnis gehen immer vor. Muss vor allem geladen werden, was aus dem Verzeichnis Tabellen ableitet.
 */
import { MANIFEST, PIECES, SOUNDS } from './manifest';
import type { BossId } from '../contracts/ids';
import { KIN, lendBody } from './wardens';

const BOSS: Record<string, string> = { frost_nurse: 'drowned_oracle', snow_warden: 'fallen_guardian', light_keeper: 'drowned_oracle', chain_marshal: 'fallen_guardian', house_steward: 'fallen_guardian', cloth_weaver: 'drowned_oracle', councilman: 'fallen_guardian', town_crier: 'fallen_guardian', ...KIN }, REGION: Record<string, string> = { frostcrown: 'valtheris', lightsands: 'ashlands', skychain: 'citadel', mistsea: 'sanctum', morningland: 'woods', undercity: 'valtheris' };
/** Wer noch keine eigenen Laute hat, leiht sie sich: Stimme desselben Bosses wie der Körper, außer sie passt nicht zur Person. */
export const LENT_VOICE: Record<string, string> = {
  ...BOSS, /* freundlich und müde, nicht wütend */ light_keeper: 'maera', town_crier: 'brannoc', forge_warden: 'drowned_oracle', cap_banner: 'talla', cap_ferryman: 'maera', cap_powder: 'ysolde', cap_watcher: 'drowned_oracle', cap_surgeon: 'merchant', cap_twins: 'corvin', cap_quarter: 'brannoc', chain_daughter: 'talla', chain_father: 'brannoc', net_master: 'brannoc', fog_ringer: 'maera', wreck_bosun: 'merchant', fleet_captain: 'ysolde', swantje: 'talla', onno: 'merchant',
  guest_mill: 'corvin', guest_lodge: 'c_hunter', guest_archive: 'ysolde', guest_belfry: 'brannoc', guest_bath: 'maera', guest_boathouse: 'brannoc', guest_chainforge: 'talla', guest_kiln: 'merchant', tarik: 'c_hunter', guest_shepherd: 'brannoc',
};
const sound = (name: string, from: string, pack: string) => { const f = MANIFEST.sfx[from], s = SOUNDS[from]; if (!f || MANIFEST.sfx[name]) return; MANIFEST.sfx[name] = f; if (s) SOUNDS[name] = { ...s, pack }; };
/** Boss `id` klingt wie `as`, soweit er nichts Eigenes hat; auch Bosse des Inhaltspakets */
export function lendBoss(id: string, as: string): void {
  if (id.startsWith('x_')) lendBody(id, as as BossId);
  for (const n of Object.keys(MANIFEST.sfx)) if (n.startsWith(`boss_${as}_`) || (n.startsWith('ak_boss_') && n.includes(as))) sound(n.replace(as, id), n, `boss:${id}`);
  MANIFEST.music[`boss_${id}`] ??= MANIFEST.music[`boss_${as}`]!; PIECES[`boss_${id}`] ??= PIECES[`boss_${as}`]!;
}
for (const [id, as] of Object.entries(BOSS)) lendBoss(id, as);
for (const [id, as] of Object.entries(REGION)) { MANIFEST.music[id] ??= MANIFEST.music[as]!; PIECES[id] ??= PIECES[as]!; MANIFEST.ambience[id] ??= MANIFEST.ambience[as]!; sound(`bed_${id}`, `bed_${as}`, `region:${id}`); for (const k of ['near', 'mid'] as const) sound(`sc_${id}_${k}`, `sc_${as}_${k}`, `region:${id}`); sound(`sc_${id}_far`, 'sc_woods_far', `region:${id}`); }
