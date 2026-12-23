/** Allgemeine Werte-Effekte. `value` ist immer Prozent (Ausnahmen im Namen erkennbar). Von Talenten, Segen und Heiligtum nutzbar. */
import type { Element } from '../../contracts/ids';
import { ELEMENTS } from '../../contracts/ids';
import type { StatBlock } from '../../contracts/sim';
import { Abilities, Synergies } from '../../sim/registry';
import { effect, flags } from './build';

const stat = (id: string, fn: (s: StatBlock, v: number) => void) => effect({ id, stats: fn });
stat('st_power', (s, v) => { s.power *= 1 + v / 100; });
stat('st_hp', (s, v) => { s.maxHp *= 1 + v / 100; });
stat('st_armor', (s, v) => { s.armor *= 1 + v / 100; });
stat('st_armor_flat', (s, v) => { s.armor += v; });
stat('st_resist', (s, v) => { s.resist = Math.min(0.75, s.resist + v / 100); });
stat('st_crit', (s, v) => { s.critChance += v / 100; });
stat('st_critdmg', (s, v) => { s.critDamage += v / 100; });
stat('st_haste', (s, v) => { s.attackSpeed *= 1 + v / 100; });
stat('st_move', (s, v) => { s.moveSpeed *= 1 + v / 100; });
stat('st_cdr', (s, v) => { s.cdr += v / 100; });
stat('st_energy', (s, v) => { s.maxEnergy *= 1 + v / 100; });
stat('st_energy_regen', (s, v) => { s.energyRegen *= 1 + v / 100; });
stat('st_hp_regen', (s, v) => { s.hpRegen += (s.maxHp * v) / 100; });
stat('st_stamina', (s, v) => { s.maxStamina *= 1 + v / 100; });
stat('st_stamina_regen', (s, v) => { s.staminaRegen *= 1 + v / 100; });
stat('st_heal', (s, v) => { s.healPower *= 1 + v / 100; });
stat('st_lifesteal', (s, v) => { s.lifesteal += v / 100; });
for (const e of ELEMENTS) stat(`el_${e}`, (s, v) => { s.elem[e as Element] += v / 100; });
stat('el_all', (s, v) => { for (const e of ELEMENTS) s.elem[e] += v / 100; });

// Kennwerte, die das Kampfsystem selbst auswertet
flags(
  'st_poise', // eigene Haltung
  'st_ult', // Ultimate-Ladung
  'st_thrift', // Energiekosten aller Fähigkeiten
  'poise_damage', 'threat', 'shield_power', 'parry_window', 'dodge_cost', 'dodge_dist', 'sprint_cost',
  'potion_power', // Heilung durch Heiltränke
  'find_gold', 'find_matter', 'find_reach', // Gold, Essenz und Rohstoffe, Reichweite beim Aufsammeln
  'chain_jumps', // Blitzketten: zusätzliche Sprünge (Anzahl)
  'summon_life', 'summon_power', 'summon_hp',
  'pow_burn', 'pow_poison', 'pow_bleed', // Schaden über Zeit
  'add_burn', 'add_poison', // zusätzliche Stapel (Anzahl)
  'dur_burn', 'dur_freeze', 'dur_stun', 'dur_root', 'dur_mark', 'dur_weaken', 'dur_taunt',
  'revive_hp', 'revive_speed',
);

// Schaden nach Art des Angriffs
effect(
  { id: 'dmg_light', outgoing: ({ value, tags }) => (tags.includes('light') ? 1 + value / 100 : 1) },
  { id: 'dmg_heavy', outgoing: ({ value, heavy }) => (heavy ? 1 + value / 100 : 1) },
  { id: 'dmg_stagger', outgoing: ({ value, target }) => (target.action?.id === 'stagger' ? 1 + value / 100 : 1) },
  { id: 'dmg_low', outgoing: ({ value, target }) => (target.hp / target.stats.maxHp < 0.35 ? 1 + value / 100 : 1) },
  { id: 'dmg_full', outgoing: ({ value, target }) => (target.hp / target.stats.maxHp > 0.8 ? 1 + value / 100 : 1) },
  { id: 'dmg_taken', incoming: ({ value }) => Math.max(0.3, 1 - value / 100) },
  { id: 'syn_all', synergy: ({ value }) => 1 + value / 100 },
);

// Je Fähigkeit: Schaden, Abklingzeit, Energiekosten, Fläche. Je Synergie: Wirkung. Alles in Prozent.
flags(...Abilities.ids().filter((id) => !id.startsWith('e_')).flatMap((id) => [`dmg_${id}`, `cd_${id}`, `en_${id}`, `area_${id}`]));
flags(...Synergies.ids().map((id) => `syn_${id}`));
