import type { BossId, RegionId } from '../contracts/ids';
import type { GameSession } from '../contracts/app';
import type { Actor } from '../contracts/sim';
import { EXPEDITION_REGIONS } from '../contracts/ids';
import { Abilities, Classes, Enemies, Regions } from '../sim/registry';
import type { Bank } from './bank';
import { bodySounds } from './bossBody';
import { BEING, BOSS_CUES, BOSS_HOW, signOf, strikeOf } from './danger';
import type { Scene } from './desk';
import { FAMILIES, MATERIAL, touchOf, weaponOf } from './hits';
import { kitOf, lightSound, signsOf } from './kits';
import { MANIFEST, SOUNDS } from './manifest';
import { BOSS_KEY, KEY } from './music';
import { STEP_SOUNDS, foeStep } from './steps';
import { ARENA } from './worldCues';

/** In jedem Kampf gebraucht; lädt nach der ersten Geste im Hintergrund. Alles andere kommt bei Bedarf. */
export const CORE = [
  // zuerst Gefahr, eigene Treffer und eigener Schaden
  'dg_red', 'dg_red_go', 'dg_blade', 'dg_blade_go', 'dg_ground', 'bd_light', 'bd_heavy', 'bd_kill', 'bd_crit', 'hurt_body', 'hurt_heavy', 'guard_hit', 'pr_hit', 'pr_gold', 'dodge',
  'mt_ward', 'hit_metal', 'tl_kill', 'dg_fuse', 'pd_in', 'pd_chime', 'pr_heavy', 'pr_ally', 'guard_break', 'sh_gain', 'sh_absorb', 'low_hp', 'no_stamina', 'no_ready', 'ult_ready', 'cd_ready',
  'imp_fire', 'imp_ice', 'imp_lightning', 'imp_dark', 'imp_arcane', 'imp_poison', 'imp_soul', 'st_freeze', 'st_stun', 'st_root', 'st_silence', 'st_curse', 'st_boon', 'by_sharp', 'by_magic', 'swing_light', 'swing_big', 'bow', 'sy_core', 'ex_small', 'slam', 'wall_crash', 'lightning_strike', 'spawn', 'death',
  'heal', 'potion', 'coin_up', 'item', 'pt_light', 'pt_heavy', 'down_ally', 'down_self', 'revive', 'ping_mark', 'break_object', 'sp_throw',
];
/** Tieflage, nur wo ein Lautsprecher sie wiedergibt */ export const DEEP = ['bd_low'];
/** Schleifen des Kampfes; jede Figur und jedes Gebiet kann sie brauchen */ export const CORE_LOOPS = ['down_loop', 'pj_loop_magic', 'zl_fire', 'zl_poison', 'zl_frost', 'zl_dark', 'zl_ward', 'zl_beam', 'zl_roll'];
/** Oberfläche: alles, was schon das Titelbild braucht (Paket `start`) */
export const START = ['ui_tap', 'hover', 'ui_panel_open', 'ui_panel_close', 'ui_deny', 'ui_confirm', 'ui_tab', 'ui_toggle_on', 'ui_toggle_off', 'ui_slide'];
/** Selten, darf aber im Kampf nicht erst geladen werden. Kommt zuletzt. */
export const RARE = ['legendary', 'item_mythic', 'item_epic', 'item_rare', 'shrine', 'portal', 'equip', 'ui_talent', 'el_shield_pop', 'el_frenzy', 'steam_hiss'];
/** Klänge der Dienste im Lager */ const HUB = ['forge', 'trade'];
/** Kampftore je Gebiet, */ const GATES: Record<RegionId, string> = { hub: '', woods: 'thorns', valtheris: 'portcullis', sanctum: 'veil', ashlands: 'fire', citadel: 'veil' };
/** … dazu überall: Bossräume schließt der Schleier (gen/validate.ts), Nebenkammern ein Fallgitter (gen/populate.ts). */ const ALL_GATES = ['veil', 'portcullis'];
/** Was ein Boss außer seinem Paket braucht */
const EXTRA: Record<BossId, string[]> = { hollow_stag: [], fallen_guardian: ['eclipse_blast', 'knight_step'], drowned_oracle: ['flood_burst'], ash_tyrant: ['meteor_impact'], eclipse_heart: ['ab_hs_charge', 'ab_fg_wave', 'boss_drowned_oracle_tide', 'boss_ash_tyrant_hammer', 'fg_seal_on', 'fg_seal_done'] };
/** Begleiter des Bosses, deren Laute bleiben, wenn die Gegner des Gebiets weichen */ const PACK: Partial<Record<BossId, string[]>> = { hollow_stag: ['thorn_beast'], ash_tyrant: ['ember_fiend'] };

/** Gefahrenzeichen und Material eines Gegners */
const signsFor = (defId: string): string[] => [...(Enemies.find(defId)?.abilities ?? []).flatMap((a) => { const d = Abilities.find(a), s = d && signOf(d); return s ? [s] : []; }), ...(MATERIAL[defId] ? [MATERIAL[defId]] : [])];
const voicesOf = (defId: string): string[] => {
  const f = Enemies.find(defId)?.family as string | undefined, strike = strikeOf(defId), being = BEING[defId]; return [...signsFor(defId), ...(being ? [`fw_${being}`] : []), ...(strike ? [strike] : []), ...(f && FAMILIES.includes(f) ? [`en_${f}_hurt`, `en_${f}_death`] : []), ...(defId === 'ruin_archer' ? ['pj_bow'] : [])];
};
/** Gegner eines Gebiets: Zeichen, Material, Wesen beim Ausholen, Schlag, Schmerz und Tod */
export const foeSounds = (id: RegionId): string[] => [...new Set((Regions.find(id)?.enemies ?? []).flatMap((e) => voicesOf(e.id)))];
/** Vor dem Bosstor macht das Gebiet Platz: Angriffe bleiben, Schmerz schweigt, der Tod klingt allgemein. */
export const fewSounds = (id: RegionId): string[] => foeSounds(id).filter((n) => !/^en_.*_(hurt|death)$/.test(n));
/** Böden, Tore und Truhen eines Gebiets. Alle Böden: Fast jede Karte enthält fast alle, die Arena oft einen eigenen; zusammen 1,1 MiB. */
export const placeSounds = (id: RegionId): string[] => [...STEP_SOUNDS, ...(id === 'hub' ? HUB : [...new Set([GATES[id], ...ALL_GATES])].flatMap((g) => [`gate_${g}_close`, `gate_${g}_open`]).concat('chest', 'seal_break'))];
export const regionSounds = (id: RegionId): string[] => [...placeSounds(id), ...foeSounds(id)];
/** Alle Klänge eines Pakets, etwa `fam:lost` oder `klasse:shade`; Schleifen und Gestreamtes nur auf Wunsch */
export const packSounds = (pack: string, all = false): string[] => Object.keys(SOUNDS).filter((n) => SOUNDS[n]!.pack === pack && (all || SOUNDS[n]!.load === 'now'));
export function bossSounds(id: BossId): string[] {
  const cues = (Enemies.find(id)?.abilities ?? []).flatMap((a) => [...(BOSS_CUES[a] ?? []), ...(BOSS_HOW[a]?.more ?? []).map((m) => m.name)]).filter(Boolean);
  return [...new Set([...Object.keys(MANIFEST.sfx).filter((n) => n.startsWith(`boss_${id}_`)), ...cues, ...bodySounds(id), ...signsFor(id), ...packSounds(`boss:${id}`, true), ...packSounds('bosskern', true), ...EXTRA[id], ...(PACK[id] ?? []).flatMap(voicesOf), ARENA[id]])];
}
/** Bossklänge kommen mit dem letzten gebrochenen Siegel, damit am Tor schon alles liegt. */
export const bossAhead = (s: Scene): BossId | null => s.boss?.boss?.id ?? (open(s.g) ? Regions.find(s.g.state.spec.regionId)?.boss ?? null : null);
const open = (g: GameSession) => { const keys = g.map?.rooms.filter((r) => r.tags.includes('key')) ?? []; return keys.length > 0 && keys.every((r) => g.state.run.cleared.includes(r.id)); };
/** Akzente, die mitten in einem Bosskampf kommen können */ const ALWAYS = ['gefallen', 'aufgerichtet', 'aufstieg', 'segen'];
/** … und im übrigen Lauf */ const RUN = ['geraeumt', 'welle', 'elite', 'hinterhalt'], SEALS = ['siegel', 'letztes_siegel'];
/** Musikalische Akzente samt Puls und Ton. `boss`: sobald alle Siegel gebrochen sind; `fight`: er lebt und kämpft, dann braucht es die des Gebiets nicht. */
export function scoreSounds(id: RegionId, boss: BossId | null = null, fight = false): string[] {
  const key = KEY[id] ?? 'd', of = (l: string[], k: string) => l.map((x) => `ak_${x}_${k}`); if (id === 'hub') return [`ak_aufstieg_${key}`];
  return [...(boss ? [...['auftritt', 'phase', 'tod'].flatMap((x) => (x === 'phase' ? [2, 3].map((n) => `ak_boss_phase_${boss}_${n}`) : [`ak_boss_${x}_${boss}`])), ...of(ALWAYS, BOSS_KEY[boss])] : []), ...of(ALWAYS, key), ...(fight ? [] : of([...RUN, ...(boss ? ['ton'] : ['puls', ...SEALS])], key))];
}
/**
 * Waffe und Fähigkeiten einer Figur. Beim Koop-Gast fehlt setup (nicht übertragen); dort gelten alle freigeschalteten der Klasse.
 * Von einem Partner (`mate`) braucht es nur die Zeichen, nicht Anriss und Ansage; ohne setup die Fähigkeiten, mit denen jeder beginnt.
 */
export function kitSounds(a: Actor, mate = false): string[] {
  const c = Classes.find(a.defId), w = weaponOf(a), ids = a.setup ? [...a.setup.abilities, a.setup.ultimate, ...(a.setup.special ? [a.setup.special] : [])] : c && mate ? [...c.startAbilities, c.ultimate] : c ? [...c.abilities, ...c.ultimates].filter((x) => x.level <= a.level).map((x) => x.id) : [];
  const light = w && Abilities.find(`${w}_l1`), own = mate ? [] : [touchOf(a), ...(c ? [`cs_${c.id}`, `cs_${c.id}_ult`] : [])], heavy = c?.weapons.find((x) => x.type === w)?.heavy, of = mate ? signsOf : kitOf;
  return [...new Set([...own, ...(light ? [lightSound(light)] : []), ...(heavy ? of(heavy) : []), ...ids.flatMap(of)])];
}

/** Liegt nach dem Kampf auf dem Boden oder kommt selten: lädt nach allem, was der erste Kampf braucht. */ const LATE = new RegExp(`^(${RARE.join('|')}|drop_.*|chest.*|break_.*|item.*|coin_up|ui_.*|eclipse_.*|seal_break|ak_(?!auftritt|elite|welle|hinterhalt|geraeumt).*)$`);
/** Ordnet Wünsche: erst was im Kampf zu hören ist, dann Schleifen, zuletzt Fund und Oberfläche. */
export const urgent = (names: string[]): string[] => { const rank = (n: string) => (LATE.test(n) && !START.includes(n) ? 2 : SOUNDS[n]?.loop ? 1 : 0), by: string[][] = [[], [], []]; for (const n of names) by[rank(n)]!.push(n); return by.flat(); };
/** Was die nächste Karte brauchen wird und schon undekodiert im Vorrat liegt: in der Heimatbasis Gegner samt Schritten, Tore und Böden aller Gebiete. */
export const nextSounds = (id: RegionId): string[] => (id === 'hub' ? [...new Set(EXPEDITION_REGIONS.flatMap((r) => [...regionSounds(r), ...(Regions.find(r)?.enemies ?? []).flatMap((e) => foeStep(e.id)?.[0] ?? [])]))] : []);

/** Abstand zweier Abrufe im Kampf in s: nur das Netz, dekodiert wird danach */ const TRICKLE = 0.4;
interface Order { name: string; file: string; soon?: boolean; /** erst nach dem Kampf */ later?: boolean }
/**
 * Arbeitet eine Wunschliste ab, höchstens `parallel` Dateien zugleich und im Netz nachrangig, damit Musik und Spiel Vorrang behalten.
 * Im Kampf (`hold`) wird nichts dekodiert. Fehlt dort noch Nötiges, kommt es einzeln und mit Pausen in den Vorrat und liegt nach dem Kampf sofort bereit.
 */
export class Preloader {
  private queue: Order[] = []; private store: string[] = []; private busy = 0; private key = ''; private rested = 0; private held = false; /** im laufenden Kampf schon angefordert */ private asked = new Set<string>();
  constructor(private bank: Pick<Bank, 'load' | 'hasFile' | 'stock' | 'stocked' | 'takes'>, private parallel = 2) {}
  get pending() { return this.queue.length + this.store.length + this.busy; }
  /** Neue Liste (nach Dringlichkeit); gleicher Schlüssel ändert nichts. `next` kommt danach nur in den Vorrat. Liefert, ob sie neu war. */
  want(key: string, names: () => string[], next: () => string[] = () => []): boolean {
    if (key === this.key) return false; this.key = key; const seen = new Set<string>(); this.queue = [];
    for (const name of names()) for (const file of this.bank.takes(name)) if (!seen.has(file)) { seen.add(file); if (!this.bank.hasFile(name, file)) this.queue.push({ name, file }); }
    this.store = [...new Set(next().flatMap((n) => MANIFEST.sfx[n] ?? []))].filter((f) => !seen.has(f)); return true;
  }
  /** Fehlt beim Erklingen: außerhalb des Kampfes sofort, im Kampf als Nächstes in der Reihe; Fremdes und Beiwerk erst danach */
  ask(name: string, vital = true) {
    if (!this.held) { for (const f of this.bank.takes(name)) if (!this.bank.hasFile(name, f)) void this.bring(name, f); return; } if (this.asked.has(name)) return; this.asked.add(name);
    if (!vital) return void this.queue.push(...(MANIFEST.sfx[name] ?? []).map((file) => ({ name, file, later: true })));
    this.queue.unshift(...(MANIFEST.sfx[name] ?? []).map((file) => ({ name, file })));
  }
  /** Vormerken, was gleich gebraucht wird: als Nächstes, sobald kein Kampf ist; im Kampf bleibt es liegen. Liefert, ob es schon da ist. */
  soon(name: string, take?: number): boolean {
    const files = take === undefined ? this.bank.takes(name) : (MANIFEST.sfx[name] ?? []).slice(take, take + 1), missing = files.filter((f) => !this.bank.hasFile(name, f)); if (!missing.length) return files.length > 0;
    if (!this.held) for (const file of missing) if (!this.queue.some((q) => q.file === file && q.soon)) this.queue.unshift({ name, file, soon: true }); return false;
  }
  pump(dt = 0, hold = false) {
    this.held = hold; if (hold) return this.trickle(dt); this.asked.clear(); this.rested = 0;
    while (this.busy < this.parallel && this.queue.length) { const { name, file } = this.queue.shift()!; if (!this.bank.hasFile(name, file)) this.track(this.bring(name, file)); }
    while (this.busy < this.parallel && this.store.length) { const file = this.store.shift()!; if (!this.bank.stocked(file)) this.track(this.bank.stock(file)); }
  }
  /** Erst das Netz, dann das Dekodieren: Beginnt dazwischen ein Kampf, bleibt die Datei bis zu dessen Ende im Vorrat. */
  private async bring(name: string, file: string) { if (!(await this.bank.stock(file))) return; if (this.held) this.queue.unshift({ name, file }); else await this.bank.load(name, file); }
  private trickle(dt: number) {
    if ((this.rested += dt) < TRICKLE || this.busy) return; this.rested = 0;
    const q = this.queue.find((x) => !x.later && SOUNDS[x.name]?.load !== 'demand' && !this.bank.stocked(x.file) && !this.bank.hasFile(x.name, x.file)); if (q) this.track(this.bank.stock(q.file));
  }
  private track(p: Promise<unknown>) { this.busy++; void p.finally(() => { this.busy--; if (!this.held) this.pump(); }); }
}
