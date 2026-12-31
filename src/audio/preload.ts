import { bodyOf } from './wardens';
import { CAT_SOUNDS } from './cats';
import { CAPTAIN_EXTRA } from './hunts';
import { LIGHT_EXTRA, LIGHT_OWN } from './light';
import { CHAIN_RULE, SMITH_EXTRA } from './chain';
import { LEG, smithAt } from '../data/chain';
import { bossDue, dueSoon } from './lead';
import { wardenAhead } from '../sim/world/doors/ahead';
import { MORNING_OWN, STEWARD_EXTRA, WEAVER_EXTRA } from './morning';
import { UNDER_EXTRA, UNDER_OWN } from './undercity';
import { WARDEN_EXTRA } from './winter';
import { SEA_EXTRA, SEA_OWN, SEA_SOUNDS } from './sea';
import './standIns';
import { midbossCues } from './midbosses';
import type { BossId, MidbossId, RegionId } from '../contracts/ids';
import type { GameSession } from '../contracts/app';
import type { Actor } from '../contracts/sim';
import { classKin, EXPEDITION_REGIONS } from '../contracts/ids';
import { disturber } from '../sim/ai/bosses/seals';
import { Abilities, Classes, Enemies, Regions } from '../sim/registry';
import type { Bank } from './bank';
import { bodySounds } from './bossBody';
import { BEING, BOSS_CUES, BOSS_HOW, signOf, strikeOf } from './danger';
import type { Scene } from './desk';
import { FAMILIES, MATERIAL, touchOf, weaponOf } from './hits';
import { kitOf, lightSound, signsOf } from './kits';
import { MANIFEST, SOUNDS } from './manifest';
import { BOSS_KEY, KEY, pulseOf } from './music';
import { questSounds } from './quests';
import { STEP_SOUNDS, treadsOf } from './steps';
import { ARENA } from './worldCues';
import { stageSounds, stageSteps } from './stages';

/** In jedem Kampf gebraucht; lädt nach der ersten Geste im Hintergrund. Alles andere kommt bei Bedarf. */
export const CORE = [
  // zuerst Gefahr, eigene Treffer und eigener Schaden
  'dg_red', 'dg_red_go', 'dg_blade', 'dg_blade_go', 'dg_ground', 'bd_light', 'bd_heavy', 'bd_kill', 'bd_crit', 'hurt_body', 'hurt_heavy', 'guard_hit', 'pr_hit', 'pr_gold', 'dodge',
  'mt_ward', 'hit_metal', 'tl_kill', 'dg_fuse', 'pd_in', 'pd_chime', 'pr_heavy', 'pr_ally', 'guard_break', 'sh_gain', 'sh_absorb', 'low_hp', 'no_stamina', 'no_ready', 'ult_ready', 'cd_ready',
  'imp_fire', 'imp_ice', 'imp_lightning', 'imp_dark', 'imp_arcane', 'imp_poison', 'imp_soul', 'st_freeze', 'st_stun', 'st_root', 'st_silence', 'st_curse', 'st_boon', 'by_sharp', 'by_magic', 'swing_light', 'swing_big', 'bow', 'sy_core', 'ex_small', 'slam', 'wall_crash', 'lightning_strike', 'spawn', 'death',
  'heal', 'potion', 'coin_up', 'item', 'pt_light', 'pt_heavy', 'down_ally', 'down_self', 'revive', 'ping_mark', 'break_object', 'sp_throw',
];
/** Tieflage, nur wo ein Lautsprecher sie wiedergibt */ export const DEEP = ['bd_low'];
/** Schleifen des Kampfes; jede Figur und jedes Gebiet kann sie brauchen */ export const CORE_LOOPS = ['down_loop', 'pj_loop_magic', 'zl_fire', 'zl_poison', 'zl_frost', 'zl_dark', 'zl_ward', 'zl_beam'];
/** Oberfläche: alles, was schon das Titelbild braucht (Paket `start`) */
export const START = ['ui_tap', 'hover', 'ui_panel_open', 'ui_panel_close', 'ui_deny', 'ui_confirm', 'ui_tab', 'ui_toggle_on', 'ui_toggle_off', 'ui_slide'];
/** Selten, darf aber im Kampf nicht erst geladen werden. Kommt zuletzt. */
export const RARE = ['legendary', 'item_mythic', 'item_epic', 'item_rare', 'shrine', 'portal', 'equip', 'ui_talent', 'el_shield_pop', 'el_frenzy', 'steam_hiss'];
/** Klänge der Dienste im Lager */ const HUB = [...CAT_SOUNDS, 'forge', 'trade'];
/** Kampftore je Gebiet, */ export const GATES: Record<RegionId, string> = { hub: '', woods: 'thorns', valtheris: 'portcullis', sanctum: 'veil', ashlands: 'fire', citadel: 'veil', frostcrown: 'portcullis', lightsands: 'portcullis', skychain: 'portcullis', mistsea: 'veil', morningland: 'thorns', undercity: 'portcullis' };
/** … dazu überall: Bossräume schließt der Schleier (gen/validate.ts), Nebenkammern ein Fallgitter (gen/populate.ts). */ const ALL_GATES = ['veil', 'portcullis'];
/** Was ein Boss außer seinem Paket braucht */
const EXTRA: Record<BossId, string[]> = { hollow_stag: [], fallen_guardian: ['eclipse_blast'], drowned_oracle: ['flood_burst', 'foe_shield_on'], ash_tyrant: ['meteor_impact', 'zl_roll'], eclipse_heart: ['fg_slab', 'do_wave_loop', 'ab_hs_charge', 'ab_fg_wave', 'boss_drowned_oracle_tide', 'boss_ash_tyrant_hammer', 'fg_seal_on', 'fg_seal_done'], ...UNDER_EXTRA, frost_nurse: ['do_mirror_off', 'fg_seal_on', 'fg_seal_done', 'flood_burst', 'ab_hs_charge', 'hs_call2', 'fg_slab', 'at_land', 'at_spark'], snow_warden: ['ab_hs_charge', 'at_land', 'fg_slab'], ...WARDEN_EXTRA, ...CAPTAIN_EXTRA, ...LIGHT_EXTRA, ...SMITH_EXTRA, ...SEA_EXTRA, house_steward: STEWARD_EXTRA, cloth_weaver: WEAVER_EXTRA };
/** Begleiter des Bosses, deren Laute bleiben, wenn die Gegner des Gebiets weichen */ const PACK: Partial<Record<BossId, string[]>> = { hollow_stag: ['thorn_beast'], ash_tyrant: ['ember_fiend'], councilman: ['cellar_dweller'], town_crier: ['cellar_dweller'], frost_nurse: ['ice_hound'], light_keeper: ['lamp_moth'], chain_marshal: ['sol_pike', 'sol_medic', 'sol_crossbow', 'sol_shield'], house_steward: ['veil_walker', 'bell_footman'], cloth_weaver: ['veil_walker'] };
/** Bosse mit Siegelritual: Ab drei Helden schicken sie Störer (sim/ai/bosses/seals.ts). */ const SEALERS: Partial<Record<BossId, RegionId>> = { fallen_guardian: 'valtheris', eclipse_heart: 'citadel' };
const packOf = (id: BossId, heroes: number): string[] => { const r = SEALERS[id], d = heroes > 2 && r ? disturber(r) : null; return [...(PACK[id] ?? []), ...(d ? [d] : [])]; };
/** Helden samt Begleiter. Am Tor liegen die Laute der Störer nur im Vorrat: Sie kommen frühestens nach Sekunden. */ export const headsOf = (s: Scene): number => { let n = 0; for (const a of s.g.state.actors) if (a.team === 'heroes' && (a.kind === 'player' || a.kind === 'companion')) n++; return n; };

/** Eigenheiten einzelner Gegner: Geschosse, Sprünge, Heilung */ const OWN: Record<string, string[]> = { ...LIGHT_OWN, ...SEA_OWN, ...MORNING_OWN, ruin_archer: ['pj_bow', 'arrow_rain'], crown_archer: ['pj_bow'], warmth_thief: ['foe_heal'], frost_weaver: ['foe_heal', 'foe_shield_on', 'steam_hiss'], rime_walker: ['foe_shield_on'], snow_lurker: ['wall_crumble', 'foe_blink'], glacier: ['wall_crumble'], sol_shield: ['guard_hit'], sol_crossbow: ['pj_bow', 'lever'], sol_drum: ['so_drum'], sol_medic: ['revive', 'foe_heal', 'ge_strap'], sol_hook: ['mb_hook_throw'], ...UNDER_OWN, sol_sapper: ['harvest_wood'], link_crawler: ['zl_roll'], link_mender: ['forge', 'foe_shield_on'], shadow_hunter: ['foe_blink'], mist_witch: ['foe_blink'], eclipse_acolyte: ['foe_blink', 'foe_beam'], tide_priest: ['foe_heal', 'flood_burst', 'foe_shield_on'], soul_eater: ['foe_heal'], colossus: ['foe_heave'] };
/** Eliten gibt es überall, nur nicht beim Boss: Auftritt, Fall und was ihre Zeichen auslösen. Sie liegen nur im Vorrat, auch beim Boss, damit sie danach nicht erneut laden. */ export const ELITE = ['elite_mark', 'elite_death', 'pool_poison', 'foe_heal', 'ambush_hit', 'foe_shield_on', 'foe_summon'];
/** Gefahrenzeichen und Material eines Gegners */
const signsFor = (defId: string): string[] => [...(Enemies.find(defId)?.abilities ?? []).flatMap((a) => { const d = Abilities.find(a), s = d && signOf(d); return s ? [s] : []; }), ...(MATERIAL[defId] ? [MATERIAL[defId]] : [])];
/** Laute eines Gegners */ export const voicesOf = (defId: string): string[] => {
  const f = Enemies.find(defId)?.family as string | undefined, strike = strikeOf(defId), being = BEING[defId]; return [...signsFor(defId), ...(being ? [`fw_${being}`] : []), ...(strike ? [strike] : []), ...(f && FAMILIES.includes(f) && !Enemies.find(defId)?.midboss ? [`en_${f}_hurt`, `en_${f}_death`] : []), ...(OWN[defId] ?? []), ...stageSounds(defId)];
};
/** Gegner eines Gebiets: Zeichen, Material, Wesen beim Ausholen, Schlag, Schmerz und Tod */
export const foeSounds = (id: RegionId): string[] => [...new Set([...(Regions.find(id)?.enemies ?? []).flatMap((e) => voicesOf(e.id)), ...(id === 'skychain' ? CHAIN_RULE : [])])];
/** Vor dem Bosstor macht das Gebiet Platz: Angriffe bleiben, Schmerz schweigt, der Tod klingt allgemein. */
export const fewSounds = (id: RegionId): string[] => foeSounds(id).filter((n) => !/^en_.*_(hurt|death)$/.test(n));
/** Zwischengegner dieser Lage, auch gefallene, bis sie verklungen sind; ihre Klänge kommen erst, wenn einer aufgestellt ist. */
export const midsOf = (actors: readonly Actor[]): MidbossId[] => [...new Set(actors.flatMap((a) => (a.midboss ? [a.midboss.id] : [])))];
export const midbossSounds = (id: MidbossId): string[] => [...new Set([...voicesOf(id), ...midbossCues(id, Enemies.find(id)?.abilities ?? []), ...treadsOf(id)])];
/** Böden, Tore und Truhen eines Gebiets. Alle Böden: Fast jede Karte enthält fast alle, die Arena oft einen eigenen; zusammen 1,1 MiB. */
export const placeSounds = (id: RegionId): string[] => [...STEP_SOUNDS, ...stageSteps(), ...stageSounds(id), ...(id === 'hub' ? HUB : [...new Set([GATES[id], ...ALL_GATES])].flatMap((g) => [`gate_${g}_close`, `gate_${g}_open`]).concat('chest', 'seal_break'))];
export const regionSounds = (id: RegionId): string[] => [...placeSounds(id), ...foeSounds(id), ...(id === 'mistsea' ? SEA_SOUNDS : [])];
/** Alle Klänge eines Pakets, etwa `fam:lost` oder `klasse:shade`; Schleifen und Gestreamtes nur auf Wunsch */
export const packSounds = (pack: string, all = false): string[] => Object.keys(SOUNDS).filter((n) => SOUNDS[n]!.pack === pack && (all || SOUNDS[n]!.load === 'now'));
export function bossSounds(id: BossId, heroes = 1): string[] {
  const cues = (Enemies.find(id)?.abilities ?? []).flatMap((a) => [...(BOSS_CUES[a] ?? []), ...(BOSS_HOW[a]?.more ?? []).map((m) => m.name)]).filter(Boolean);
  return [...new Set([...Object.keys(MANIFEST.sfx).filter((n) => n.startsWith(`boss_${id}_`)), ...cues, ...bodySounds(id), ...signsFor(id), ...packSounds(`boss:${id}`, true), ...packSounds('bosskern', true), ...EXTRA[bodyOf(id)], /* wer rennt, prallt auch gegen Wände */ ...(cues.includes('ab_hs_charge') || cues.includes('hs_skid') ? ['hs_wall', 'hs_skid'] : []), ...packOf(id, heroes).flatMap(voicesOf), ...stageSounds(id), ARENA[bodyOf(id)]])];
}
/** Ein Wärter liegt so nah an seiner Tür bereit, von weiter weg schon im Vorrat, m */ const WARDEN = 24, WARDEN_STOCK = 70;
/** Boss, auf den der Lauf hinausläuft */ const due = (g: GameSession): BossId | null => bossDue(g, Regions.find(g.state.spec.regionId)?.boss);
/** … oder dessen Tür in der Nähe liegt */ const dueOf = (s: Scene): BossId | null => due(s.g) ?? (s.me && s.g.state.interactables ? wardenAhead(s.g, s.me.x, s.me.z, WARDEN_STOCK) : null);
/** Gegner, die nicht zum Gebiet gehören: Soldaten einer Jagd, Gäste eines Auftrags, Benannte */
export function strangers(g: GameSession): string[] {
  const own = Regions.find(g.state.spec.regionId)?.enemies ?? [], out: string[] = []; for (const a of g.state.actors) if (a.kind === 'enemy' && a.team === 'foes' && !a.dead && !a.boss && !a.midboss && !out.includes(a.defId) && !own.some((e) => e.id === a.defId) && Enemies.find(a.defId)?.family !== ('dummy' as never)) out.push(a.defId); return out.sort();
}
export const strangerSounds = (g: GameSession): string[] => [...new Set(strangers(g).flatMap((id) => [...voicesOf(id), ...treadsOf(id)]))];
/** Kurzform für den Schlüssel der Lage: wer kommt und wer nicht zum Gebiet gehört */
export const waitsFor = (s: Scene): string => `${bossAhead(s) ?? ''}>${dueOf(s) ?? ''}>${strangers(s.g).join('+')}`;
/** Häufig in den Einlagen der Aufträge, liegt dort undekodiert bereit */ const INSETS = ['wall_crumble', 'rune_on', 'rune_off', 'chain_break', 'mirror_break', 'campfire_rest', 'soul_release', 'chest_t3', 'do_gurgle', 'co_trap_set', 'co_trap_snap', 'mb_chain_hit', 'td_bellows'];
/** Bossklänge kommen mit dem letzten gebrochenen Siegel, damit am Tor schon alles liegt, die eines Wärters vor seiner vereisten Tür. */
/** Auf der Kette steht der nächste Schmied fest, sobald nur noch ein Glied davor liegt */
const smithAhead = (g: GameSession): BossId | null => { const h = g.state.run.climb?.height; return h !== undefined && h % LEG >= LEG - 2 ? smithAt(Math.floor(h / LEG)) : null; };
export const bossAhead = (s: Scene): BossId | null => s.boss?.boss?.id ?? smithAhead(s.g) ?? (dueSoon(s.g, s.me) ? due(s.g) : null) ?? (s.me && s.g.state.interactables ? wardenAhead(s.g, s.me.x, s.me.z, WARDEN) : null) ?? (open(s.g) && !s.g.state.run.bossDown ? Regions.find(s.g.state.spec.regionId)?.boss ?? null : null);
const open = (g: GameSession) => { const keys = g.map?.rooms.filter((r) => r.tags.includes('key')) ?? []; return keys.length > 0 && keys.every((r) => g.state.run.cleared.includes(r.id)); };
/** Akzente, die mitten in einem Bosskampf kommen können */ const ALWAYS = ['gefallen', 'aufgerichtet', 'aufstieg', 'segen'];
/** … und im übrigen Lauf */ const RUN = ['geraeumt', 'welle', 'elite', 'hinterhalt'], SEALS = ['siegel', 'letztes_siegel'];
/** Musikalische Akzente samt Puls und Ton. `boss`: sobald alle Siegel gebrochen sind; `fight`: er lebt und kämpft, dann braucht es die des Gebiets nicht. */
export function scoreSounds(id: RegionId, boss: BossId | null = null, fight = false, dark = false): string[] {
  const key = KEY[id] ?? 'd', of = (l: string[], k: string) => l.map((x) => `ak_${x}_${k}`); if (id === 'hub') return [`ak_aufstieg_${key}`];
  return [...(boss ? [...['auftritt', 'phase', 'tod'].flatMap((x) => (x === 'phase' ? [2, 3].map((n) => `ak_boss_phase_${boss}_${n}`) : [`ak_boss_${x}_${boss}`])), ...of(ALWAYS, BOSS_KEY[bodyOf(boss)])] : []), ...of(ALWAYS, key), ...(fight ? [] : [...of([...RUN, ...(boss ? ['ton'] : dark ? [...SEALS, 'ton'] : SEALS)], key), ...(boss ? [] : [pulseOf(id)])])];
}
/**
 * Waffe und Fähigkeiten einer Figur. Beim Koop-Gast fehlt setup (nicht übertragen); dort gelten alle freigeschalteten der Klasse.
 * Von einem Partner (`mate`) braucht es nur die Zeichen, nicht Anriss und Ansage; ohne setup die Fähigkeiten, mit denen jeder beginnt.
 */
export function kitSounds(a: Actor, mate = false): string[] {
  const c = Classes.find(a.defId), w = weaponOf(a), ids = a.setup ? [...a.setup.abilities, a.setup.ultimate, ...(a.setup.special ? [a.setup.special] : [])] : c && mate ? [...c.startAbilities, c.ultimate] : c ? [...c.abilities, ...c.ultimates].filter((x) => x.level <= a.level).map((x) => x.id) : [];
  const light = w && Abilities.find(`${w}_l1`), own = mate ? [] : [touchOf(a), ...(c ? [`cs_${classKin(c.id)}`, `cs_${classKin(c.id)}_ult`] : [])], heavy = c?.weapons.find((x) => x.type === w)?.heavy, of = mate ? signsOf : kitOf;
  return [...new Set([...own, ...(light ? [lightSound(light)] : []), ...(heavy ? of(heavy) : []), ...ids.flatMap(of)])];
}

/** Liegt nach dem Kampf auf dem Boden oder kommt selten: lädt nach allem, was der erste Kampf braucht. */ const LATE = new RegExp(`^(${RARE.join('|')}|drop_.*|chest.*|break_.*|item.*|coin_up|ui_.*|eclipse_.*|seal_break|ak_(?!auftritt|elite|welle|hinterhalt|geraeumt).*)$`);
/** Ordnet Wünsche: erst was im Kampf zu hören ist, dann Schleifen, zuletzt Fund und Oberfläche. */
export const urgent = (names: string[]): string[] => { const rank = (n: string) => (LATE.test(n) && !START.includes(n) ? 2 : SOUNDS[n]?.loop ? 1 : 0), by: string[][] = [[], [], []]; for (const n of names) by[rank(n)]!.push(n); return by.flat(); };
/** Was die nächste Karte brauchen wird und schon undekodiert im Vorrat liegt: in der Heimatbasis Gegner samt Schritten, Tore und Böden aller Gebiete. */
/** `reach`: Gebiete, in die es gehen kann. Ein verschlossenes lädt nichts vor. */
export const nextSounds = (id: RegionId, reach: readonly RegionId[] = EXPEDITION_REGIONS): string[] => (id === 'hub' ? [...new Set(reach.flatMap((r) => [...regionSounds(r), ...(Regions.find(r)?.enemies ?? []).flatMap((e) => treadsOf(e.id))]))] : []);

/**
 * Was der erste Kampf eines Gebiets (oder der Boss) hören lässt: eigene Waffe und Fähigkeiten, Gefahr, Stimmen und Material der Gegner, Böden.
 * Lädt vor allem Beiwerk, von jedem Klang zuerst eine Fassung.
 */
export function firstFight(me: Actor | undefined, id: RegionId, boss: BossId | null = null, speaker = false, heroes = 1): string[] {
  const foes = Regions.find(id)?.enemies ?? []; return [...new Set([...CORE, ...(me ? kitSounds(me) : []), ...(speaker ? [] : DEEP), ...(boss ? bossSounds(boss, heroes).filter((n) => !isTail(n)) : foeSounds(id)), ...STEP_SOUNDS, ...foes.flatMap((e) => treadsOf(e.id))])];
}
/** Dazu die Akzente, die ihren Schlag abwarten (accents.ts) oder dem Tod des Bosses mit gut 1 s Abstand folgen, und die Schleife am Boden, die ohnehin einblendet. */
/** Fund, Oberfläche, Truhen und Eliten im Lauf: liegen undekodiert im Vorrat und werden beim ersten Mal in wenigen Hundertsteln fertig (Player wartet darauf). Dekodiert wären es gut 2 MiB. */
const SPARE = /^(room_locked|legendary|item_(rare|epic|mythic)|drop_(epic|legendary|mythic)|chest_(t3|t4|burst|creak)|chest|portal|portal_build|shrine|equip|seal_break|ui_(talent|boon_offer|dialog_next|map_open|map_close|map_zoom|map_slip|attribute|bag_open|bag_close|pick|wear_.*|unwear|lock|unlock)|break_(urn|barrel)|elite_(mark|death)|ambush_hit|pool_poison|foe_(heal|shield_on|summon|beam|heave)|harvest_.*|eclipse_shift|ak_boss_tod_.*|down_loop|ak_(aufstieg|segen|geraeumt|elite|siegel|letztes_siegel)_.*)$/;
/** Davon in der Basis: was erst draußen vorkommt. Auch mit gewähltem Ziel genügt der Vorrat, der erste Kampf braucht nichts davon. */
const AFIELD = /^(room_locked|down_loop|el_(shield_pop|frenzy)|drop_(epic|legendary|mythic)|chest_(t3|t4|burst|creak)|break_(urn|barrel)|elite_(mark|death)|ambush_hit|pool_poison|foe_(heal|shield_on|summon|beam|heave))$/;
/** Späte Klänge eines Bosses: Wandlung, Tod und Schleifen langer Kanäle. Am Tor im Vorrat, dekodiert in den ersten Sekunden seines Kampfes. */
const TAIL = /^(ak_boss_(phase|tod)_.*|boss_(.*_(phase|death)|empower)|.._strain_loop|do_(drain|glide|gap|gap_loop|image_loop|pull_loop)|at_(rain_start|flood_go|forge_start|ward_on)|hs_ring_(grow|shut)|eh_seal_start|seal_appear|heart_collapse|eh_dark_loop|eh_sealed_loop|eh_light_fade|beam_out|at_bellows|do_weep|fg_judge_loop|fg_doom|at_white)$/, isTail = (n: string) => TAIL.test(n);
/** Teilt die Wünsche einer Lage: `ready` muss dekodiert bereitliegen, `stock` nur undekodiert. In der Heimatbasis bleibt bereit, was dort klingen kann. */
export function share(names: readonly string[], id: RegionId, boss: boolean): { ready: string[]; stock: string[] } {
  const later = (n: string) => (id === 'hub' ? AFIELD.test(n) : SPARE.test(n) || (!boss && isTail(n))); return { ready: names.filter((n) => !later(n)), stock: names.filter(later) };
}

/** Ladeplan einer Lage: `names` dekodiert, `later` nur im Vorrat, `first` vor allem anderen. In der Basis zuerst ihre eigenen Klänge; sobald das Ziel (`aim`) feststeht und draußen zuerst der erste Kampf. */
export function planFor(s: Scene, wants: string[][], aim: RegionId | null, speaker: boolean): { names: string[]; later: string[]; first: string[] } {
  const id = s.g.state.spec.regionId, boss = bossAhead(s), rest = scoreSounds(id, boss, !!s.boss?.boss, s.g.state.run.quest?.kind === 'dark'), first = id !== 'hub' ? firstFight(s.me, id, boss, speaker, s.boss ? headsOf(s) : 1) : aim ? firstFight(s.me, aim, null, speaker) : [];
  /* Was der Auftrag selbst erklingen lässt, kommt oft mitten im Kampf */ const must = new Set(questSounds(s.g.state.run.quest)), { ready, stock: spare } = share(id === 'hub' ? [...START, /* gleich nach der Ankunft */ ...CAT_SOUNDS, ...[...wants].reverse().flat(), ...rest] : urgent([...START, ...wants.flat(), ...rest]), id, !!s.boss?.boss); const stock = spare.filter((n) => !must.has(n)); return { names: [...new Set([...ready, ...spare.filter((n) => must.has(n)), ...first])], later: [...stock, ...(boss ? ELITE : []), ...(boss && !s.boss ? packOf(boss, headsOf(s)).flatMap(voicesOf) : []), /* der Boss des Auftrags liegt von Anfang an im Vorrat */ ...(!boss && id !== 'hub' && dueOf(s) ? bossSounds(dueOf(s)!, headsOf(s)) : []), ...(s.g.state.run.quest ? INSETS : []), ...nextSounds(id, s.g.reach)], first };
}

/** Takt des Nachladens im Kampf in s: je Takt höchstens eine Datei dekodieren */ const BEAT = 0.05; /** … was der Kampf noch nicht braucht, nur so oft */ const TRICKLE = 0.4; /** Abrufe zugleich, solange der erste Kampf noch fehlt */ const RUSH = 10; /** So oft in s wird nach Gescheitertem gesehen */ const AGAIN = 0.5;
interface Order { name: string; file: string; soon?: boolean; /** erst nach dem Kampf */ later?: boolean; /** gehört zum ersten Kampf */ first?: boolean; /** hat beim Erklingen gefehlt */ now?: boolean; /** in diesem Kampf schon angefordert */ sent?: boolean; /** Kampfklang, auch wenn er noch nicht gefehlt hat; einmal bestimmt, die Reihe wird im Kampf oft durchsucht */ fit?: boolean }
const fits = (n: string) => isTail(n) || (!LATE.test(n) && SOUNDS[n]?.load !== 'demand');
/**
 * Arbeitet eine Wunschliste ab, höchstens `parallel` Dateien zugleich und im Netz nachrangig, damit Musik und Spiel Vorrang behalten.
 * Im Kampf (`hold`) wird nur geholt, was er braucht: eine Datei nach der anderen dekodiert, das Fehlende zuerst, darunter die kleinen zuerst. Beiwerk wartet.
 */
export class Preloader {
  private queue: Order[] = []; private store: string[] = []; private busy = 0; private key = ''; private rested = 0; private slow = 0; private decoding = false; private held = false; /** im laufenden Kampf schon angefordert */ private asked = new Set<string>(); /** Am Netz gescheitert: kommt wieder an die Reihe, sobald die Wartezeit um ist. Ohne Klang: nur für den Vorrat */ private stuck = new Map<string, Order | null>(); private retried = 0;
  /** Klänge des ersten Kampfs, von denen noch keine Fassung da ist */ private open = new Set<string>(); private spare = new Set<string>();
  constructor(private bank: Pick<Bank, 'load' | 'has' | 'hasFile' | 'stock' | 'stocked' | 'takes' | 'weight' | 'failed' | 'gone'>, private parallel = 2) {}
  get pending() { return this.queue.length + this.store.length + this.stuck.size + this.busy; }
  /** So viele Klänge des ersten Kampfs fehlen noch; was nicht zu bekommen ist, zählt nicht. */
  get missing(): number { for (const n of this.open) if (this.bank.has(n) || this.bank.takes(n).every((f) => this.bank.failed(f))) this.open.delete(n); return this.open.size; }
  /** Neue Liste (nach Dringlichkeit); gleicher Schlüssel ändert nichts. `next` kommt danach nur in den Vorrat, `first` kommt zuerst. Liefert, ob sie neu war. */
  want(key: string, names: () => string[], next: () => string[] = () => [], first: () => string[] = () => []): boolean {
    if (key === this.key) return false; this.key = key; const seen = new Set<string>(), ahead = new Set(first()); this.queue = []; this.stuck.clear(); this.open = new Set([...ahead].filter((n) => MANIFEST.sfx[n]?.length));
    const add = (name: string, from: number, to?: number) => { for (const file of this.bank.takes(name).slice(from, to)) if (!seen.has(file)) { seen.add(file); if (!this.bank.hasFile(name, file)) this.queue.push({ name, file, first: ahead.has(name) }); } };
    for (const n of ahead) add(n, 0, 1); for (const n of ahead) add(n, 1); for (const n of names()) add(n, 0);
    const stock = next(); this.spare = new Set(stock); this.store = [...new Set(stock.flatMap((n) => MANIFEST.sfx[n] ?? []))].filter((f) => !seen.has(f)); return true;
  }
  /** Fehlt beim Erklingen: außerhalb des Kampfes sofort, im Kampf als Nächstes in der Reihe; Fremdes und Beiwerk erst danach, es sei denn, es liegt schon im Vorrat */
  ask(name: string, vital = true) {
    if (!this.held) { for (const f of this.bank.takes(name)) if (!this.bank.hasFile(name, f)) void this.bring({ name, file: f }); return; } if (this.asked.has(name)) return; this.asked.add(name);
    const now = vital || this.spare.has(name); let known = false; for (const q of this.queue) if (q.name === name) { known = true; if (now) { q.now = true; q.later = false; } }
    if (!known) this.queue.push(...this.bank.takes(name).filter((f) => !this.bank.hasFile(name, f)).map((file) => ({ name, file, now, later: !now })));
  }
  /** Vormerken, was gleich gebraucht wird: als Nächstes, sobald kein Kampf ist; im Kampf bleibt es liegen. Liefert, ob es schon da ist. */
  soon(name: string, take?: number): boolean {
    const files = take === undefined ? this.bank.takes(name) : (MANIFEST.sfx[name] ?? []).slice(take, take + 1), missing = files.filter((f) => !this.bank.hasFile(name, f)); if (!missing.length) return files.length > 0;
    if (!this.held) for (const file of missing) if (!this.queue.some((q) => q.file === file && q.soon)) this.queue.unshift({ name, file, soon: true }); return false;
  }
  pump(dt = 0, hold = false) {
    if (hold !== this.held) this.retried = AGAIN; if (hold && !this.held) for (const q of this.queue) q.sent = false; this.held = hold; if (this.stuck.size && (this.retried += dt) >= AGAIN) { this.retried = 0; this.revive(hold); } if (hold) return this.fight(dt); this.asked.clear(); this.rested = this.slow = 0; const lanes = this.open.size && this.missing ? Math.max(this.parallel, RUSH) : this.parallel;
    while (this.busy < lanes && this.queue.length) { const q = this.queue.shift()!; if (!this.bank.hasFile(q.name, q.file)) this.track(this.bring(q)); }
    while (this.busy < this.parallel && this.store.length) { const file = this.store.shift()!; if (!this.bank.stocked(file)) this.track(this.shelve(file)); }
  }
  /** Erst das Netz, dann das Dekodieren: Beginnt dazwischen ein Kampf, liegt die Datei im Vorrat und kommt dort an die Reihe. */
  private async bring(q: Order) { const { key } = this; if (!(await this.bank.stock(q.file))) return this.miss(q.file, q, key); if (this.held) this.queue.unshift(q); else await this.bank.load(q.name, q.file); }
  private async shelve(file: string) { const { key } = this; if (!(await this.bank.stock(file))) this.miss(file, null, key); }
  /** Nur ein Netzfehler kommt wieder; was es nicht gibt oder zu einer alten Lage gehört, nicht. */
  private miss(file: string, q: Order | null, key: string) { if (key === this.key && !this.bank.gone(file) && (q || !this.stuck.has(file))) this.stuck.set(file, q); }
  /** Reiht Gescheitertes wieder ein, dessen Wartezeit um ist: im Kampf nur Klänge, der Vorrat wartet. */
  private revive(hold: boolean) { for (const [file, q] of this.stuck) { if (this.bank.failed(file) || (hold && !q)) continue; this.stuck.delete(file); if (!q) this.store.push(file); else if (!this.bank.hasFile(q.name, file)) { q.sent = false; this.queue.push(q); } } }
  /** Gehört in den laufenden Kampf, auch wenn es noch nicht gefehlt hat */
  private due(q: Order) { return !q.later && (q.now || q.first || (q.fit ??= fits(q.name))); }
  private fight(dt: number) {
    if ((this.rested += dt) < BEAT) return; const { bank, queue } = this; this.slow += this.rested; this.rested = 0; const calm = this.slow >= TRICKLE;
    // Netz: zuerst Fehlendes, dann der erste Kampf, mehrere zugleich; anderes einzeln
    for (const late of [false, true]) for (const q of queue) { if (this.busy >= this.parallel) break; if (late === !!q.now) continue; const hot = q.now || q.first; if (q.sent || !(hot || (calm && !this.busy)) || !this.due(q) || bank.stocked(q.file) || bank.hasFile(q.name, q.file)) continue; q.sent = true; this.track(bank.stock(q.file).then((ok) => { if (!ok) q.sent = false; /* nach der Wartezeit noch einmal */ })); if (!hot) this.slow = 0; }
    if (this.decoding) return; let best: Order | null = null, rank = 9, size = 0;
    for (const q of queue) {
      const w = bank.weight(q.file); if (!w || !this.due(q)) continue; const none = !bank.has(q.name), r = q.now && none ? 0 : q.first && none ? 1 : q.now || q.first ? 2 : 3; if (r > 2 && !calm) continue; if (r < rank || (r === rank && w < size)) { best = q; rank = r; size = w; }
    }
    if (!best) return; if (rank > 2) this.slow = 0; queue.splice(queue.indexOf(best), 1); if (bank.hasFile(best.name, best.file)) return;
    this.decoding = true; void bank.load(best.name, best.file, true).finally(() => { this.decoding = false; });
  }
  private track(p: Promise<unknown>) { this.busy++; void p.finally(() => { this.busy--; if (!this.held) this.pump(); }); }
}
