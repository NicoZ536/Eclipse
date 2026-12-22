import type { BossId, RegionId } from '../contracts/ids';
import type { Actor } from '../contracts/sim';
import { Abilities, Classes, Enemies, Regions } from '../sim/registry';
import { FAMILIES, castSound } from './cues';
import { MANIFEST } from './manifest';
import type { SoundCache } from './sounds';

/** In jedem Kampf gebraucht; lädt nach der ersten Geste im Hintergrund. Alles andere kommt bei Bedarf. */
export const CORE = [
  'click', 'open', 'close', 'hit', 'swing_light', 'swing_heavy', 'dodge', 'hurt', 'block', 'parry', 'warn', 'hit_heavy', 'hit_metal', 'crit', 'stagger', 'slam', 'heal', 'gold', 'item', 'error', 'success', 'equip',
  'imp_fire', 'imp_ice', 'imp_lightning', 'imp_shadow', 'imp_arcane', 'imp_poison', 'imp_spirit', 'potion', 'break_object', 'spawn', 'downed', 'synergy',
];
/** Selten, aber lang: ohne Datei kostet ihr Ersatzklang beim ersten Mal am meisten Rechenzeit. Kommt zuletzt. */
export const RARE = ['levelup', 'legendary', 'shrine', 'portal', 'revive'];
const STEPS: Record<RegionId, string[]> = { hub: ['step', 'step_grass', 'step_stone', 'step_wood'], woods: ['step_grass', 'step'], valtheris: ['step_stone', 'step'], sanctum: ['step_stone', 'step_water'], ashlands: ['step_ash', 'step'], citadel: ['step_stone', 'step_ash'] };
const EXTRA: Record<BossId, string[]> = { hollow_stag: ['ab_hs_charge'], fallen_guardian: ['ab_fg_wave', 'eclipse_blast'], drowned_oracle: ['flood_burst'], ash_tyrant: ['meteor_impact', 'shield_break'], eclipse_heart: ['ab_eh_dusk', 'ab_eh_beams', 'ab_fg_wave', 'heart_collapse', 'eclipse_blast'] };

/** Klang einer Fähigkeit, wie ihn `cuesFor` wählt: eigene Datei, Waffe oder Element */
const abilitySound = (id: string) => { const d = Abilities.find(id); return d ? castSound(d).name : `ab_${id}`; };
const attackSounds = (id: string) => (Enemies.find(id)?.abilities ?? []).map(abilitySound);

export function regionSounds(id: RegionId): string[] {
  const fam = [...new Set((Regions.find(id)?.enemies ?? []).map((e) => Enemies.find(e.id)?.family as string))].filter((f) => FAMILIES.includes(f));
  return [...STEPS[id] ?? ['step'], ...fam.flatMap((f) => ['attack', 'hurt', 'death'].map((k) => `en_${f}_${k}`)), ...(Regions.find(id)?.enemies ?? []).flatMap((e) => attackSounds(e.id)), ...(id === 'hub' ? [] : ['gate', 'chest'])];
}
export const bossSounds = (id: BossId): string[] => [...Object.keys(MANIFEST.sfx).filter((n) => n.startsWith(`boss_${id}_`)), ...EXTRA[id] ?? [], ...attackSounds(id), 'roar'];
/** Waffe und Fähigkeiten der eigenen Figur. Beim Koop-Gast fehlt setup (nicht übertragen); dort gelten alle freigeschalteten der Klasse. */
export function kitSounds(a: Actor): string[] {
  const c = Classes.find(a.defId), w = a.setup?.weapon ?? a.look?.weapon;
  const ids = a.setup ? [...a.setup.abilities, a.setup.ultimate] : c ? [...c.abilities, ...c.ultimates].filter((x) => x.level <= a.level).map((x) => x.id) : [];
  return [...(w ? [`wp_${w}`, abilitySound(`${w}_h`)] : []), ...ids.map(abilitySound)];
}

/** Arbeitet eine Wunschliste ab, höchstens zwei Abrufe zugleich, damit Musik und Spiel Vorrang im Netz behalten. */
export class Preloader {
  private queue: string[] = []; private busy = 0; private key = '';
  constructor(private cache: SoundCache, private parallel = 2) {}
  get pending() { return this.queue.length + this.busy; }
  /** Neue Liste (nach Dringlichkeit); gleicher Schlüssel ändert nichts. */
  want(key: string, names: () => string[]) { if (key === this.key) return; this.key = key; this.queue = [...new Set(names().flatMap((n) => MANIFEST.sfx[n] ?? []))]; }
  pump() {
    while (this.busy < this.parallel && this.queue.length) { const f = this.queue.shift()!; if (this.cache.has(f)) continue; this.busy++; void this.cache.load(f).finally(() => { this.busy--; }); }
  }
}
