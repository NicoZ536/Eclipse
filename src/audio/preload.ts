import type { BossId, RegionId } from '../contracts/ids';
import type { Actor } from '../contracts/sim';
import { Abilities, Classes, Enemies, Regions } from '../sim/registry';
import type { Bank } from './bank';
import { FAMILIES, castSound } from './combatCues';
import { MANIFEST, SOUNDS } from './manifest';
import { BOSS_KEY, KEY } from './music';
import { STEP_SOUNDS } from './steps';
import { ARENA } from './worldCues';

/** In jedem Kampf gebraucht; lädt nach der ersten Geste im Hintergrund. Alles andere kommt bei Bedarf. */
export const CORE = [
  'hit', 'swing_light', 'swing_heavy', 'dodge', 'hurt', 'block', 'parry', 'warn', 'hit_heavy', 'hit_metal', 'crit', 'stagger', 'slam', 'heal', 'coin_up', 'item', 'pt_light', 'pt_heavy', 'revive', 'down_ally', 'ping_mark',
  'imp_fire', 'imp_ice', 'imp_lightning', 'imp_shadow', 'imp_arcane', 'imp_poison', 'imp_spirit', 'potion', 'break_object', 'spawn', 'synergy',
];
/** Oberfläche: alles, was schon das Titelbild braucht (Paket `start`) */
export const START = ['ui_tap', 'hover', 'ui_panel_open', 'ui_panel_close', 'ui_deny', 'ui_confirm', 'ui_tab', 'ui_toggle_on', 'ui_toggle_off', 'ui_slide'];
/** Selten, darf aber im Kampf nicht erst geladen werden. Kommt zuletzt. */
export const RARE = ['down_self', 'legendary', 'item_mythic', 'item_epic', 'shrine', 'portal', 'equip', 'ui_talent'];
/** Klänge der Dienste im Lager */ const HUB = ['forge', 'trade'];
const GATES: Record<RegionId, string> = { hub: '', woods: 'thorns', valtheris: 'portcullis', sanctum: 'veil', ashlands: 'fire', citadel: 'veil' };
const EXTRA: Record<BossId, string[]> = { hollow_stag: ['ab_hs_charge'], fallen_guardian: ['ab_fg_wave', 'eclipse_blast'], drowned_oracle: ['flood_burst'], ash_tyrant: ['meteor_impact', 'shield_break'], eclipse_heart: ['ab_eh_dusk', 'ab_eh_beams', 'ab_fg_wave', 'heart_collapse', 'eclipse_blast'] };

/** Klang einer Fähigkeit, wie ihn `cuesFor` wählt: eigene Datei, Waffe oder Element */
const abilitySound = (id: string) => { const d = Abilities.find(id); return d ? castSound(d).name : `ab_${id}`; };
const attackSounds = (id: string) => (Enemies.find(id)?.abilities ?? []).map(abilitySound);

/** Gegner eines Gebiets: Rufe je Familie und ihre Angriffe */
export function foeSounds(id: RegionId): string[] {
  const fam = [...new Set((Regions.find(id)?.enemies ?? []).map((e) => Enemies.find(e.id)?.family as string))].filter((f) => FAMILIES.includes(f));
  return [...fam.flatMap((f) => ['attack', 'hurt', 'death'].map((k) => `en_${f}_${k}`)), ...(Regions.find(id)?.enemies ?? []).flatMap((e) => attackSounds(e.id))];
}
/** Böden, Tore und Truhen eines Gebiets. Alle Böden: Fast jede Karte enthält fast alle, die Arena oft einen eigenen; zusammen 1,1 MiB. */
export const placeSounds = (id: RegionId): string[] => [...STEP_SOUNDS, ...(id === 'hub' ? HUB : [`gate_${GATES[id]}_close`, `gate_${GATES[id]}_open`, 'chest', 'seal_break'])];
export const regionSounds = (id: RegionId): string[] => [...placeSounds(id), ...foeSounds(id)];
/** Alle Klänge eines Pakets, etwa `fam:lost` oder `klasse:shade`; Schleifen und Gestreamtes nur auf Wunsch */
export const packSounds = (pack: string, all = false): string[] => Object.keys(SOUNDS).filter((n) => SOUNDS[n]!.pack === pack && (all || SOUNDS[n]!.load === 'now'));
export const bossSounds = (id: BossId): string[] => [...Object.keys(MANIFEST.sfx).filter((n) => n.startsWith(`boss_${id}_`)), ...EXTRA[id] ?? [], ...attackSounds(id), 'roar', ARENA[id]];
/** Akzente, die mitten in einem Bosskampf kommen können */ const ALWAYS = ['gefallen', 'aufgerichtet', 'aufstieg', 'segen'];
/** … und im übrigen Lauf */ const RUN = ['geraeumt', 'welle', 'elite', 'hinterhalt', 'siegel', 'letztes_siegel'];
/** Musikalische Akzente samt Puls und Ton. `boss`: sobald ein Siegel gebrochen ist; `fight`: er lebt und kämpft, dann braucht es die des Gebiets nicht. */
export function scoreSounds(id: RegionId, boss: BossId | null = null, fight = false): string[] {
  const key = KEY[id] ?? 'd', of = (l: string[], k: string) => l.map((x) => `ak_${x}_${k}`); if (id === 'hub') return [`ak_aufstieg_${key}`];
  return [...(boss ? [...['auftritt', 'phase', 'tod'].flatMap((x) => (x === 'phase' ? [2, 3].map((n) => `ak_boss_phase_${boss}_${n}`) : [`ak_boss_${x}_${boss}`])), ...of(ALWAYS, BOSS_KEY[boss])] : []), ...of(ALWAYS, key), ...(fight ? [] : of([...RUN, 'puls', ...(boss ? ['ton'] : [])], key))];
}
/** Waffe und Fähigkeiten der eigenen Figur. Beim Koop-Gast fehlt setup (nicht übertragen); dort gelten alle freigeschalteten der Klasse. */
export function kitSounds(a: Actor): string[] {
  const c = Classes.find(a.defId), w = a.setup?.weapon ?? a.look?.weapon;
  const ids = a.setup ? [...a.setup.abilities, a.setup.ultimate] : c ? [...c.abilities, ...c.ultimates].filter((x) => x.level <= a.level).map((x) => x.id) : [];
  return [...(w ? [`wp_${w}`, abilitySound(`${w}_h`)] : []), ...ids.map(abilitySound)];
}

/** Abstand zweier Abrufe, wenn im Kampf noch etwas fehlt, in s */ const TRICKLE = 0.4;
/**
 * Arbeitet eine Wunschliste ab, höchstens zwei Abrufe zugleich, damit Musik und Spiel Vorrang im Netz behalten.
 * Im Kampf (`hold`) ruht alles. Fehlen dort noch sofort nötige Klänge, etwa nach einem Neuladen mitten im Bosskampf, kommen sie einzeln und mit Pausen.
 */
export class Preloader {
  private queue: { name: string; file: string; soon?: boolean }[] = []; private busy = 0; private key = ''; private rested = 0; private held = false; /** im laufenden Kampf schon angefordert */ private asked = new Set<string>();
  constructor(private bank: Pick<Bank, 'load' | 'hasFile'>, private parallel = 2) {}
  get pending() { return this.queue.length + this.busy; }
  /** Neue Liste (nach Dringlichkeit); gleicher Schlüssel ändert nichts. Liefert, ob sie neu war. */
  want(key: string, names: () => string[]): boolean {
    if (key === this.key) return false; this.key = key; const seen = new Set<string>(); this.queue = [];
    for (const name of names()) for (const file of MANIFEST.sfx[name] ?? []) if (!seen.has(file)) { seen.add(file); this.queue.push({ name, file }); } return true;
  }
  /** Fehlt beim Erklingen: außerhalb des Kampfes sofort, im Kampf als Nächstes in der Reihe */
  ask(name: string) {
    if (!this.held) return void this.bank.load(name); if (this.asked.has(name)) return; this.asked.add(name);
    this.queue.unshift(...(MANIFEST.sfx[name] ?? []).map((file) => ({ name, file })));
  }
  /** Vormerken, was gleich gebraucht wird: als Nächstes, sobald kein Kampf ist; im Kampf bleibt es liegen. Liefert, ob es schon da ist. */
  soon(name: string, take?: number): boolean {
    const files = MANIFEST.sfx[name] ?? [], want = take === undefined ? files : files.slice(take, take + 1), missing = want.filter((f) => !this.bank.hasFile(name, f)); if (!missing.length) return want.length > 0;
    if (!this.held) for (const file of missing) if (!this.queue.some((q) => q.file === file && q.soon)) this.queue.unshift({ name, file, soon: true }); return false;
  }
  pump(dt = 0, hold = false) {
    if (!hold) this.asked.clear();
    this.held = hold; if (hold && ((this.rested += dt) < TRICKLE || this.busy)) return; this.rested = 0;
    while (this.busy < (hold ? 1 : this.parallel) && this.queue.length) {
      const i = hold ? this.queue.findIndex((q) => SOUNDS[q.name]?.load !== 'demand' && !this.bank.hasFile(q.name, q.file)) : 0; if (i < 0) return;
      const { name, file } = this.queue.splice(i, 1)[0]!; if (this.bank.hasFile(name, file)) continue; this.busy++; void this.bank.load(name, file).finally(() => { this.busy--; if (!this.held) this.pump(); });
    }
  }
}
