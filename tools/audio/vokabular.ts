/**
 * Abgleich: Was kann in der Simulation geschehen oder zu sehen sein, und was hört man davon? Geladen von abgleich.mjs und tests/audio.coverage.test.ts.
 * Das Vokabular kommt aus den Registern und den Quelltexten von src/sim und src/data; jedes Glied läuft einzeln durch die echte Klangregie.
 */
import '../../src/sim/content';
import { Combat } from '../../src/audio/combat';
import type { Cue, Desk, LoopCue, Scene } from '../../src/audio/desk';
import { PROP_SOUND } from '../../src/audio/sources';
import { WorldMood } from '../../src/audio/mood';
import { WorldPart } from '../../src/audio/world';
import { siteOf } from '../../src/audio/quests';
import { FORGE, UI_SOUND, USE_SOUND, gateSound } from '../../src/audio/worldCues';
import { CHAPTERS, questsOf } from '../../src/data/chapters';
import { QuestKinds } from '../../src/sim/world/quests';
import { BOSS_IDS, MINI_BOSS_IDS, MIDBOSS_IDS } from '../../src/contracts/ids';
import '../../src/film/morning';
import { LATE_FILMS } from '../../src/contracts/film';
import { whenScript } from '../../src/film/late';
import { SCRIPTS } from '../../src/film/script';
import type { SimEvent } from '../../src/contracts/sim';
import { Abilities, Boons, Effects, Enemies, Statuses, Summons, Synergies, Talents } from '../../src/sim/registry';

/* Nachgeladene Filme gehören dazu, sonst bleiben sie ungeprüft */ await Promise.all(LATE_FILMS.map(whenScript));

export interface Row { kind: string; name: string; /** wo es herkommt oder wer es auslöst */ from: string; heard: string[]; /** warum es still bleiben darf */ quiet?: string }
type Sources = Record<string, string>;

/** Bewusst still, mit Grund. Alles andere muss klingen. */
export const QUIET: Record<string, string> = Object.fromEntries(([
  ['Böen im laufenden Sturm; den Sturm hört man seit seinem Beginn (blizzard)', ['Effekt:snow_gust']],
  ['Zug an der Kette eines Soldaten: Sein Wurf klingt als Zeichen, der Ruck als Treffer; bei Bodo spannt sich dazu die Kette hörbar (chain_strain)', ['Effekt:chain_haul']],
  ['Zug der Kette: Rasseln und Ruck klingen als Effekt (chain_rattle, chain_yank); der Ring leuchtet nur', ['Fläche:chain_pull', 'Gegenstand der Welt:hold_ring']],
  ['Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS)', ['Effekt:arcane_beam', 'Effekt:cursed_chapter', 'Effekt:rune_ring', 'Effekt:soul_wave', 'Effekt:pass_through', 'Effekt:lament_round', 'Effekt:shield_crush']],
  ['gehört zur Ansage des Ultimates (cs_shade_ult, ar_nova_in)', ['Effekt:dance_gather', 'Effekt:eclipse_gather']],
  ['der Schritt klingt beim Wirken (sh_step)', ['Effekt:execution_dash']],
  ['steckt im Sprung davor (wk_shade_leap)', ['Effekt:shadow_echo_strike']],
  ['klingt zusammen mit dem Verfehlen (pd_in, pd_chime)', ['Effekt:perfect_dodge']],
  ['nur, wen es trifft, hört es (imp_dark am eigenen Helden)', ['Effekt:dark_bite']],
  ['Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES)', ['Effekt:eclipse_burst', 'Effekt:eclipse_dusk', 'Effekt:forge_slam', 'Effekt:mist_veil', 'Effekt:stag_call', 'Effekt:thorn_burst', 'Effekt:tide_call', 'Effekt:void_sweep', 'Effekt:water_lash']],
  ['nennt nur die Ursache; der Sturz danach klingt danach (hs_snared, at_ward_break)', ['Effekt:thorn_snare', 'Effekt:shield_break']],
  ['klingt über den Zustand der Gestärkten (el_frenzy)', ['Effekt:enrage', 'Effekt:rally']],
  ['klingt am Zustand: foe_shield_on, sh_gain, co_ward', ['Effekt:shield', 'Effekt:shield_gain']],
  ['klingt mit dem Nachbeben (fx aftershock, gu_rift)', ['Fläche:aftershock']],
  ['jeder Puls heilt hörbar (heal)', ['Fläche:life_thread']],
  ['klingt beim Entstehen und beim Auslösen (fx sun_falls, thread_pull, apple_found)', ['Fläche:sun_patch', 'Fläche:thread_pin', 'Fläche:windfall']],
  ['klingt beim Wirken und beim Auslösen (gu_oath, sh_mark, sh_snare_*, so_army_rise)', ['Fläche:oath_ring', 'Fläche:prey_mark', 'Fläche:shadow_snare', 'Fläche:open_graves']],
  ['der Wurf klingt mit dem Angriff, der Einschlag als Treffer', ['Geschoss:arcane_bolt', 'Geschoss:arcane_lance', 'Geschoss:crystal_charge', 'Geschoss:crystal_prism', 'Geschoss:cursed_page', 'Geschoss:rune_spark', 'Geschoss:shadow_scythe', 'Geschoss:soul_ray', 'Geschoss:soul_spark', 'Geschoss:venom_dagger']],
  ['Schuss eines Begleiters klingt beim Wirken nach Art und Element', ['Geschoss:heavy_arrow', 'Geschoss:lightning_bolt', 'Geschoss:spirit_bolt']],
  ['klingt über das eigene Ereignis des Zusammenspiels (sy_*)', ['blood_rite', 'charged_bulwark', 'collapse', 'firestorm', 'landslide', 'mist_reaping', 'overload', 'pincer', 'shadowburn', 'shatter', 'soul_harvest', 'soulstorm', 'steam_burst', 'toxic_blast'].map((n) => `Effekt:syn_${n}`)],
  ['klingt beim Zuschnappen (fx trap_snap)', ['Fläche:trap_shut']],
  ['wandert als Lichtkreis mit der Laterne; Entzünden und Verlöschen klingen (bowl_lit, cover_closed)', ['Fläche:dawn_lantern']],
  ['Strömung im offenen Wasser; an Bord klingen Riemen und Wellen (sea.ts, Rowing)', ['Fläche:sea_stream']],
  ['bewusst still (docs/SOUNDDESIGN.md, 2.5)', ['weaken', 'slow', 'taunt', 'invulnerable', 'regen']],
  ['der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5)', ['Zustand am Gegner:burn', 'Zustand am Gegner:chill', 'Zustand am Gegner:shock', 'Zustand am Gegner:wet', 'Zustand am Gegner:mark', 'Zustand am Gegner:poison', 'Zustand am Gegner:bleed', 'Zustand am Gegner:silence', 'Zustand am Gegner:vulnerable', 'Zustand am Gegner:soulbind', 'Zustand am Gegner:curse', 'Zustand am Gegner:invisible', 'Zustand am Gegner:fortify', 'Zustand am Gegner:weaken', 'Zustand am Gegner:slow', 'Zustand am Gegner:taunt', 'Zustand am Gegner:invulnerable', 'Zustand am Gegner:regen']],
  ['klingt über sein eigenes Ereignis: salvage; das Boot klingt beim Ablegen und Anlegen', ['Gegenstand der Welt:flotsam', 'Gegenstand der Welt:landing']],
  ['klingt über seine eigenen Ereignisse: boat_push beim Anhängen, boat_hit beim Losreißen, boat_lands im Hafen', ['Gegenstand der Welt:convoy']],
  ['öffnet ein Fenster, das selbst klingt', ['Gegenstand der Welt:harbor']],
  ['an Bord klingen Riemen und Wellen (sea.ts, Rowing)', ['aboard']],
  ['Tor aus Wasser; vorher ruft das Horn (ebb_horn, flood_horn)', ['Fläche:tide']],
  ['klingt beim Wirken (sp_soulbell_hit)', ['Effekt:soulbell']],
  ['steckt im Wurf des Kettenschmieds (mb_hook_throw)', ['Effekt:chain_hook']],
  ['klingt über sein eigenes Ereignis: shrine_bless, cleanse, chain_break, seal_break', ['Gegenstand der Welt:quest']],
  ['Teil des Bodens; was dort geschieht, klingt über mill_turn und mill_brake', ['Fläche:mill_floor']],
  ['keine Fläche, sondern das Gestell der Glocke im Hof; sie klingt als home_bell', ['Fläche:bell_frame']],
  ['sicherer Platz, zeigt nur, wo man stehen kann', ['Fläche:bath_refuge', 'Fläche:straw_mat']],
  ['der Held selbst hört den Zustand, am Gegner zeigt ihn das Bild', ['Zustand am Gegner:cold', 'Zustand am Gegner:warm', 'Zustand am Gegner:breathless', 'Zustand am Gegner:heat', 'Zustand am Gegner:dazzled', 'Zustand am Gegner:loud']],
  ['zeigt nur an, was man ohnehin hört: die eigenen Schritte und Hiebe', ['Zustand an mir:loud']],
  ['klingt über das Ereignis des Ablaufs: crank_turn, rune_on, wall_crumble, ignition', ['Gegenstand der Welt:beat']],
  ['klingt über sein eigenes Ereignis: chime_ring', ['Gegenstand der Welt:chime']],
  ['danach lädt das nächste Gebiet mit eigenem Klang', ['Gegenstand der Welt:tunnel']],
  ['Kuschel und Gizmo haben eigene Aufnahmen und klingen über cats.ts und film.ts, nicht als Gegenstand', ['Gegenstand der Welt:cat']],
  ['klingt über sein eigenes Ereignis: bowl_lit und fire_out', ['Gegenstand der Welt:firebowl']],
  ['klingt über sein eigenes Ereignis: cloth_torn, shutter_open, cover_closed', ['Gegenstand der Welt:sun_cloth', 'Gegenstand der Welt:sun_shutter']],
  ['klingt über sein eigenes Ereignis: cover_closed', ['Fläche:shade_cloth']],
  ['das Bild zeigt es: Licht am Boden, gesenkte Haltung, dunkler Saum', ['Zustand am Gegner:daylit', 'Zustand am Gegner:sunstruck', 'Zustand am Gegner:shaded', 'Zustand an mir:sunstruck', 'Zustand an mir:shaded']],
  ['klingt über sein eigenes Ereignis: ice_break und thaw', ['Gegenstand der Welt:ice_door']],
  ['klingt über sein eigenes Ereignis: mirror_turn, stone_crack und stone_break', ['Gegenstand der Welt:stand_mirror', 'Gegenstand der Welt:wind_stone']],
  ['klingt über sein eigenes Ereignis: shrine', ['Gegenstand der Welt:shrine']],
  ['klingt über sein eigenes Ereignis: curse_bind', ['Gegenstand der Welt:cursed_shrine']],
  ['klingt über sein eigenes Ereignis: blood_rite', ['Gegenstand der Welt:blood_altar']],
  ['klingt über sein eigenes Ereignis: soul_release', ['Gegenstand der Welt:lost_soul']],
  ['klingt über sein eigenes Ereignis: trade und Begrüßung', ['Gegenstand der Welt:merchant']],
  ['klingt über sein eigenes Ereignis: je Ereignis ein eigenes fx', ['Gegenstand der Welt:event']],
  ['klingt über sein eigenes Ereignis: harvest_*', ['Gegenstand der Welt:resource']],
  ['klingt über sein eigenes Ereignis: campfire_rest', ['Gegenstand der Welt:campfire']],
  ['klingt über sein eigenes Ereignis: wall_crumble', ['Gegenstand der Welt:secret_wall']],
  ['klingt über sein eigenes Ereignis: rune_on', ['Gegenstand der Welt:rune_plate']],
  ['klingt über sein eigenes Ereignis: Laut der Person', ['Gegenstand der Welt:npc']],
  ['klingt über sein eigenes Ereignis: ui_open_*', ['Gegenstand der Welt:building', 'Gegenstand der Welt:hunt_board', 'Gegenstand der Welt:path_altar']],
  ['das Zelt steht nur da; was dort liegt, klingt als hunt_find und track_read', ['Gegenstand der Welt:hunt_camp']],
  ['klingt über sein eigenes Ereignis: break_*', ['Gegenstand der Welt:breakable']],
  ['meldet sich als wall_crumble', ['Tor:hidden']],
] as [why: string, names: string[]][]).flatMap(([why, names]) => names.map((n) => [n, why])));

const actor = (id: number, o: object = {}): any => ({ id, kind: 'enemy', team: 'foes', defId: 'lost', x: 3, y: 0, z: 0, vx: 0, vz: 0, facing: 0, radius: 0.5, hp: 100, shield: 0, stamina: 100, ult: 0, level: 5, dead: false, downed: false, statuses: [], elite: [], cooldowns: {}, action: null, boss: null, mem: {}, anim: { clip: 'idle' }, look: { armorTier: 1, weapon: 'sword_shield' }, stats: { maxHp: 100, maxStamina: 100 }, ...o });
const player = (cls = 'guardian', o: object = {}) => actor(1, { kind: 'player', team: 'heroes', defId: cls, x: 0, setup: null, ...o });
const mid = (id: string, o: object = {}) => actor(9, { defId: id, midboss: { id, phase: 1, phases: 2, transition: 0 }, ...o });
const boss = (id: string, o: object = {}) => actor(9, { defId: id, boss: { id, phase: 1, transition: 0 }, ...o });

/** Kleine Bühne: ein Held, ein Gegner, sechzig Bilder je Sekunde. */
export class Bench {
  /** Alles, was als Einzelklang in voller Länge angefordert wurde */ static readonly struck = new Set<string>();
  cues: Cue[] = []; /** Laute von Personen */ cries: string[] = []; loops = new Set<string>(); /** Kennungen der Schleifen */ ids = new Set<string>(); parts = [new Combat(), new WorldPart()]; t = 10; danger = 0.5; readonly state: any; private g: any;
  desk = { play: (c: Cue) => { this.cues.push(c); if (c.len === undefined) Bench.struck.add(c.name); }, loop: (id: string, l: LoopCue) => { this.loops.add(l.name); this.ids.add(id); }, stop() {}, retime() {}, cry: (who: string, tone: string) => { this.cries.push(`${who}: ${tone}`); }, lift() {}, ready: () => true, duck: { trigger: () => null, hold() {}, release() {}, level: () => 0 } } as unknown as Desk;
  constructor(readonly me: any, readonly others: any[] = [], region = 'woods', readonly mood = new WorldMood()) {
    this.state = { time: 10, spec: { regionId: region }, actors: [me, ...others], zones: [], projectiles: [], pickups: [], interactables: [], gates: [], run: { cleared: [], phase: 'run', bossId: 0 }, mood: { danger: 0, eclipse: 0, arena: 0 } }; this.g = { localId: me.id, state: this.state };
    this.frame(); this.clear();
  }
  /** andere Spieler in der Zuflucht */ guests(l: any[]) { this.g.visitors = l; }
  clear() { this.cues.length = this.cries.length = 0; this.loops.clear(); this.ids.clear(); }
  emit(e: SimEvent) { for (const p of this.parts) p.handle(e, this.g, this.desk); }
  frame(n = 1) {
    for (let i = 0; i < n; i++) {
      this.t += 1 / 60; this.state.time = this.t; const b = this.state.actors.find((a: any) => a.boss && !a.dead) ?? null, s = { g: this.g, screen: 'game', me: this.me, boss: b, danger: this.danger, eclipse: 0, now: this.t, dt: 1 / 60, room: 'platz', roomIndex: -1, mood: this.mood, phone: false, speaker: false } as unknown as Scene;
      for (const p of this.parts) p.update(s, this.desk);
    }
  }
  /** Ein Bild zu einer echten Welt, die ihre Uhr selbst stellt */ look() { this.t += 1 / 60; const s = { g: this.g, screen: 'game', me: this.me, boss: null, danger: this.danger, eclipse: 0, now: this.t, dt: 1 / 60, room: 'platz', roomIndex: -1, mood: this.mood, phone: false, speaker: false } as unknown as Scene; for (const p of this.parts) p.update(s, this.desk); }
  reset() { for (const p of this.parts) p.reset(); }
  get heard() { return [...new Set([...this.cues.map((c) => c.name), ...this.loops])].filter((n) => !/^(arena_|eh_beat|hs_breath|fg_breath|do_idle|at_breath|fw_|mt_(plate|ember)$|sc_|eh_breath|eh_hover)/.test(n)); }
}

/** Alle Texte in Anführungszeichen, die ein Muster in den Quellen einfängt */
const collect = (src: Sources, ...patterns: RegExp[]) => { const m = new Map<string, Set<string>>(); for (const [file, text] of Object.entries(src)) for (const r of patterns) for (const x of text.matchAll(r)) { const n = x[1]!; (m.get(n) ?? m.set(n, new Set()).get(n)!).add(file.replace(/^.*src\//, '').replace(/\.ts$/, '')); } return m; };
const short = (s: Set<string>) => [...s].slice(0, 2).join(', ') + (s.size > 2 ? ' …' : '');

function effects(sim: Sources, draw: Sources): Row[] {
  const direct = collect(sim, /fx: ?'([a-z_]+)'/g, /\bfx\([\w.]+, [\w.]+, '([a-z_]+)'/g, /fx: \w+ \? '([a-z_]+)'/g, /fx: \w+ \? '[a-z_]+' : '([a-z_]+)'/g), quoted = collect(sim, /'([a-z_]{3,})'/g), drawn = collect(draw, /(?:^\s*|[{,]\s*)([a-z_]{3,})(?::|\(st\b)/gm);
  // Namen, die als letztes Argument an burst(), beam(), blink() gehen: Das Bild kennt sie, die Simulation nennt sie.
  const passed = collect(sim, /(?:burst|reelIn|beam|blink|heroBlink|dashTo|toCenter|leap|strikeAll|landing)\w*\([^\n]*?'([a-z_]{3,})'[^\n']*\)/g); for (const [n, f] of passed) if ([...f].some((o) => !o.includes('/world/gen/')) /* dort heißen auch Raumbausteine landing() */ && drawn.has(n) && quoted.has(n) && !direct.has(n)) direct.set(n, f);
  for (const n of [...direct.keys()]) if (ELEMENTS.has(n) || Statuses.find(n) && !drawn.has(n)) direct.delete(n);
  /* Namen, die erst im Lauf entstehen */ for (const n of LATE_FX) if (!direct.has(n)) direct.set(n, new Set([...(quoted.get(n) ?? ['src/sim/zur Laufzeit.ts'])])); for (const [n, f] of SHOTS(sim)) direct.set(`impact_${n}`, f); for (const y of Synergies.all()) direct.set(`syn_${y.id}`, new Set(['src/sim/synergies.ts']));
  return [...direct].sort(([a], [b]) => a.localeCompare(b)).map(([name, from]) => {
    const ability = Abilities.find(name), cls = ability?.classId, id = name === 'seal_complete' ? 'fallen_guardian' : /enemies/.test([...from].join()) ? undefined : [...from].join().match(/bosses\/(\w+)/)?.[1], b = id && [...BOSS_IDS, ...MINI_BOSS_IDS].includes(id as never) ? boss(id) : undefined, x = new Bench(player(cls ?? 'guardian'), [b ?? actor(9)]); if (b) x.state.run.bossId = 9;
    if (ability) { x.me.action = { id: name, phase: 'active', t: 0, windup: 0.2, active: 0.2, recover: 0.2 }; x.emit({ type: 'cast', actorId: 1, ability: name, phase: 'active' }); x.frame(); } else for (const k of Object.keys(KIT_OF)) if (KIT_OF[k]!.includes(name)) { x.emit({ type: 'cast', actorId: 1, ability: k, phase: 'active' }); x.frame(); x.clear(); }
    x.emit({ type: 'fx', fx: name, x: b || /* am eigenen Leib klingt stattdessen der Treffer */ name.startsWith('impact_') ? 3 : 0.2, z: 0, r: 2, element: 'arcane', x2: 3.2, z2: 0.2 }); x.emit({ type: 'fx', fx: name, x: b || /* am eigenen Leib klingt stattdessen der Treffer */ name.startsWith('impact_') ? 3 : 0.2, z: 0, r: 2, element: 'arcane' }); x.frame(12); return { kind: 'Effekt', name, from: short(from), heard: x.heard };
  });
}
/** Aus einem Mitschnitt aller Simulationstests: Diese Namen stehen in Tabellen oder setzen sich im Lauf zusammen; im Quelltext findet sie das Muster nicht. */
const LATE_FX = 'banner_back blood_drain break_barrel break_urn dice_lose dice_win flask_empty flood_horn fold_step frost_beam gabion_break gabion_hit grave_grasp heal_beam ice_climb judgement_leap lens_beam link_haul mend_beam mirror_crack mirror_flash mirror_step raise_thread requiem shutter_open snare_burst stakes_break stakes_hit void_implosion ward_beam warmth_drain weld_beam'.split(' ');
const LATE_ZONES = 'dawn_lantern daylight_beam daylight_pool fallen_light lone_light sea_lure sea_stream shared_light sled_stove trap_shut'.split(' ');
const ELEMENTS = new Set(['physical', 'fire', 'ice', 'lightning', 'shadow', 'arcane', 'poison', 'spirit', 'weaken']);
/** Folgeeffekte, denen ein Wirken vorausgeht */
const KIT_OF: Record<string, string[]> = {
  earthsplitter: ['aftershock'], judgement_leap: ['judgement_leap'], wrath_of_oath: ['oath_fury'], shadowstrike: ['shadow_cut'], deathblades: ['deathblades_end'], markprey: ['prey_claimed'], shadow_snare: ['snare_burst'], execution: ['execution_reset', 'execution_dash'], dance_of_darkness: ['dance_cut', 'dance_finale', 'dance_gather'],
  void_rift: ['void_implosion'], phase_step: ['phase_burst'], starfall: ['meteor_impact'], eclipse_nova: ['eclipse_gather'], soul_bind: ['soul_link'], soul_spark: ['soul_return'], army_of_lost: ['soul_rise'], spirit_guardian: ['spirit_arrival', 'summon_fade'],
};

/** Eine Zone läuft einmal ganz durch: Vorwarnung, Einschlag, Dauer, Ende. */
function zones(sim: Sources): Row[] {
  const looks = collect(/* die Kapitel und die Strecken der Kette nennen Requisiten, keine Flächen */ Object.fromEntries(Object.entries(sim).filter(([f]) => !/chapters|quests|climb\/links|data\/climb/.test(f))), /look: ?'([a-z_]+)'/g, /look: \w+ \? '([a-z_]+)'/g, /look: \w+ \? '[a-z_]+' : '([a-z_]+)'/g), skip = new Set(['emerge', 'summon', 'portal', 'none', 'hidden', 'trunk', 'thorns', 'portcullis', 'cross', 'veil', 'fire', 'barrel', 'crate', 'urn']), shots = SHOTS(sim), out: Row[] = []; const any = collect(sim, /'([a-z_]{3,})'/g); for (const n of LATE_ZONES) if (!looks.has(n)) looks.set(n, any.get(n) ?? new Set(['src/sim/zur Laufzeit.ts']));
  for (const [look, from] of [...looks].sort(([a], [b]) => a.localeCompare(b))) {
    if (skip.has(look) || shots.has(look)) continue; const files = [...from].join(), id = look === 'seal' ? 'fallen_guardian' : files.match(/bosses\/(\w+)/)?.[1], b = id && BOSS_IDS.includes(id as never) ? boss(id) : undefined, foes = /enemies|bosses|midbosses|elites|regional|trials/.test(files), x = new Bench(player(), [b ?? actor(9)]); if (b) x.state.run.bossId = 9;
    const z: any = { id: 7, look, x: 2.5, z: 0, rot: 0, t: 0, arm: 1, life: 2, team: foes ? 'foes' : 'heroes', ownerId: foes ? 9 : 1, shape: { k: 'circle', r: 2.5 }, element: 'physical', tags: [], mem: {} };
    for (const [arm, t] of [[1, 0], [0, 0]] as const) { z.arm = arm; z.t = t; z.id++; x.state.zones = [z]; const end = arm + z.life; while (z.t < end) { z.t += 1 / 60; if (look === 'seal') z.progress = Math.min(1, z.t / 2); x.frame(); } x.state.zones = []; x.frame(3); }
    out.push({ kind: 'Fläche', name: look, from: short(from), heard: x.heard });
  }
  return out;
}
const SHOTS = (sim: Sources) => collect(sim, /(?:shoot|shot|fan|bolt|fire|volley|spawnProjectile)\w*\([^\n]*?look: '([a-z_]+)'/g, /look: '(meteor_shot|soul_spark|crystal_prism|shadow_scythe|venom_dagger|verse_star|echo_stag|crystal_charge)'/g);
function shots(sim: Sources): Row[] {
  return [...SHOTS(sim)].sort(([a], [b]) => a.localeCompare(b)).map(([look, from]) => {
    const files = [...from].join(), foes = /enemies|bosses|elites/.test(files), slow = /orb|tear/.test(look), x = new Bench(player(), [actor(9)]), p: any = { id: 5, look, x: foes ? 5 : 0.5, z: 0.8, dir: 0, speed: slow ? 6 : 16, team: foes ? 'foes' : 'heroes', ownerId: foes ? 9 : 1, element: 'arcane', radius: 0.3 };
    x.frame(2); x.state.projectiles = [p]; for (let i = 0; i < 40; i++) { p.x += (foes ? -1 : 1) * p.speed / 60; x.frame(); } x.state.projectiles = []; x.frame(2); return { kind: 'Geschoss', name: look, from: short(from), heard: x.heard };
  });
}
function casts(): Row[] {
  const owner = new Map<string, string>(); for (const e of [...Enemies.all(), ...Summons.all()]) for (const a of e.abilities) owner.set(a, e.id);
  return Abilities.all().map((d) => {
    const who = owner.get(d.id), b = who && [...BOSS_IDS, ...MINI_BOSS_IDS].includes(who as never), own = !who, a = b ? boss(who) : who && MIDBOSS_IDS.includes(who as never) ? mid(who) : who ? actor(9, { defId: who, kind: Enemies.find(who) ? 'enemy' : 'summon', team: Enemies.find(who)?.family === ('companion' as never) || (Summons.find(who) && who !== 'mirror_image') ? 'heroes' : 'foes' }) : player(d.classId ?? 'guardian'), x = new Bench(own ? a : player(), own ? [actor(9)] : [a]); if (b) x.state.run.bossId = 9;
    a.action = { id: d.id, phase: 'windup', t: 0, windup: Math.max(0.3, d.windup), active: 0.2, recover: 0.2, targetId: own ? 9 : 1 }; x.emit({ type: 'cast', actorId: a.id, ability: d.id, phase: 'windup' }); while (a.action.t < a.action.windup) { a.action.t += 1 / 60; x.frame(); }
    a.action.phase = 'active'; x.emit({ type: 'cast', actorId: a.id, ability: d.id, phase: 'active' }); x.frame(3); return { kind: 'Fähigkeit', name: d.id, from: who ?? d.classId ?? d.slot, heard: x.heard };
  });
}
function states(): Row[] {
  return Statuses.all().flatMap(({ id: status }) => {
    const mine = new Bench(player(), [actor(9)]); mine.me.statuses = [{ id: status, t: 3 }]; mine.emit({ type: 'status', actorId: 1, status, on: true }); mine.frame(2); const foe = new Bench(player(), [actor(9)]); foe.others[0].statuses = [{ id: status, t: 3 }]; foe.emit({ type: 'status', actorId: 9, status, on: true }); foe.frame(2);
    return [{ kind: 'Zustand an mir', name: status, from: '', heard: mine.heard }, { kind: 'Zustand am Gegner', name: status, from: '', heard: foe.heard }];
  });
}
/** Kommt in den Haken einer Wirkung etwas vor, das man sieht? Dann hört man es auch dort; reine Zahlen bleiben still. */
function traits(sim: Sources, known: Map<string, Row>): Row[] {
  const rows: Row[] = [], names = new Map<string, string>(); for (const t of Talents.all()) for (const e of t.effects(1)) names.set(e.id, `Talent ${t.name}`); for (const b of Boons.all()) for (const e of b.effects(1)) names.set(e.id, `Segen ${b.name}`);
  for (const e of Effects.all()) {
    const code = Object.values(e).map((v) => (typeof v === 'function' ? String(v) : '')).join('\n'), seen = [...new Set([...code.matchAll(/['"]([a-z_]{3,})['"]/g)].map((m) => m[1]!))].filter((n) => known.has(n)), acts = /burst|reelIn|field|emit|chainBolt|grantShield|heal|status\(|callSpirit|bolt\(|damage\(/.test(code);
    const via = [...new Set(seen.flatMap((n) => known.get(n)!.heard)), ...(/chainBolt/.test(code) ? ['imp_lightning'] : []), ...(/grantShield/.test(code) ? ['sh_gain'] : []), ...(/healActor|mend\(/.test(code) ? ['heal'] : [])];
    rows.push({ kind: 'Wirkung', name: e.id, from: names.get(e.id) ?? '', heard: via, quiet: via.length ? undefined : acts ? 'Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand' : 'reine Zahl, nichts zu sehen' });
  }
  return rows;
}
function things(): Row[] {
  const out: Row[] = []; for (const [k, v] of Object.entries(USE_SOUND)) { const x = new Bench(player(), []); x.state.interactables = [{ id: 3, kind: k, x: 1, z: 0, state: 0, progress: 0, data: { tier: 3 } }]; x.frame(20); x.emit({ type: 'interact', actorId: 1, interactableId: 3, kind: k as never }); x.frame(3); out.push({ kind: 'Gegenstand der Welt', name: k, from: '', heard: [...new Set([...x.heard, ...(v ? [v] : [])])] }); }
  for (const look of ['thorns', 'portcullis', 'veil', 'fire', 'hidden', 'trunk', 'cross']) out.push({ kind: 'Tor', name: look, from: '', heard: [false, true].map((c) => gateSound({ look } as never, c)).filter((n): n is string => !!n) });
  for (const [k, v] of Object.entries(PROP_SOUND)) out.push({ kind: 'Requisite', name: k, from: '', heard: [v[0]] }); return out;
}
/** Was nur am Zustand hängt: kein Ereignis, aber zu sehen */
function moments(): Row[] {
  const out: Row[] = [], row = (name: string, from: string, x: Bench) => out.push({ kind: 'Augenblick', name, from, heard: x.heard });
  { const x = new Bench(player(), [actor(9)]); x.others[0].shield = 30; x.frame(2); row('Schild eines Gegners entsteht', 'Schildelite, Gezeitenpriester', x); x.clear(); x.others[0].shield = 0; x.frame(2); row('Schild eines Gegners zerspringt', '', x); }
  { const x = new Bench(player(), []); x.state.run.bossDown = true; x.state.interactables = [{ id: 4, kind: 'exit_portal', x: 3, z: 0, state: 0, progress: 0, data: {} }]; x.frame(3); row('Portal zur Heimkehr baut sich auf', 'nach dem Boss', x); }
  { const x = new Bench(player(), [boss('drowned_oracle'), actor(11, { defId: 'mirror_image', kind: 'summon' })]); x.state.run.bossId = 9; x.frame(5); row('Spiegelbilder stehen da', 'Ertrunkenes Orakel', x); }
  { const b = boss('eclipse_heart', { vx: 2 }), x = new Bench(player(), [b]); x.state.run.bossId = 9; x.frame(20); out.push({ kind: 'Augenblick', name: 'Herz schwebt', from: 'Herz der Eclipse', heard: [...x.loops] }); }
  { const x = new Bench(player(), [actor(9, { elite: ['swift'] })]); x.reset(); x.frame(2); row('Elite kommt in Sicht', '', x); }
  for (const id of MIDBOSS_IDS) for (const [what, title] of [['intro', 'Auftritt'], ['turn', 'Wendung'], ['down', 'Fall']] as const) { const x = new Bench(player(), [mid(id)]); x.emit({ type: 'midboss', actorId: 9, midboss: id, what }); x.frame(2); row(`${id}: ${title}`, 'Zwischengegner', x); }
  { const x = new Bench(player(), []); x.state.zones = [{ id: 7, look: 'prey_mark', element: 'arcane', x: 0, z: 0, rot: 0, t: 0, arm: 0, life: 4, team: 'heroes', ownerId: 1, shape: { k: 'circle', r: 2.5 }, tags: [], mem: {} }]; x.frame(3); row('Zweiter Mond geht auf', 'lg_second_moon', x); }
  { const x = new Bench(player(), [], 'hub'), who = { id: -1, x: 3, z: 0 }; x.state.run.phase = 'hub'; x.guests([]); x.frame(240); x.clear(); x.guests([who]); x.frame(2); row('Jemand betritt die Zuflucht', 'Zusammenspiel', x); x.clear(); x.guests([]); x.frame(2); row('Jemand verlässt die Zuflucht', 'Zusammenspiel', x); }
  { const x = new Bench(player(), []); x.state.run.quest = { kind: 'seals' }; x.frame(); x.state.interactables = [{ id: 4, kind: 'exit_portal', x: 3, z: 0, state: 0, progress: 0, data: {} }]; x.frame(3); row('Portal am Ende eines Auftrags', 'Aufträge', x); }
  for (const [name, o] of [['wenig Leben', { hp: 20 }], ['Ausdauer leer', { stamina: 0 }], ['Ultimate bereit', { ult: 100 }], ['am Boden', { downed: true }], ['Schild gewonnen', { shield: 40 }]] as const) { const x = new Bench(player(), []); Object.assign(x.me, o); x.frame(3); row(`Held: ${name}`, '', x); }
  return out;
}
/** Aufträge: Jede Art braucht hier ihre Augenblicke, jeder Ort des Haltens und jeder Schützling auch. Fehlt eine, steht sie ohne Klang da. */
type Play = (name: string, from: string, act: (x: Bench, q: any) => void) => void;
const thing = (id: number, data: object, o: object = {}): any => ({ id, kind: 'quest', x: 3, z: 0, rot: 0, radius: 1, state: 0, prompt: '', hold: 1, progress: 0, roomId: 1, data, ...o });
const fx = (name: string, r: number, element = 'physical'): SimEvent => ({ type: 'fx', fx: name, x: 3, z: 0, r, element } as SimEvent), use = (id: number): SimEvent => ({ type: 'interact', actorId: 1, interactableId: id, kind: 'quest' });
const ward = (defId: string, hp = 100, o: object = {}) => actor(20, { kind: 'summon', team: 'heroes', defId, hp, npc: defId === 'ward_guest' ? 'maera' : undefined, ...o });
const HOLD = (play: Play, id: string, stock: string, find = 'crate') => {
  const lit = (x: Bench, hp = 100) => { x.state.actors.push(ward(siteOf({ id, kind: 'hold' }) === 'fire' ? 'ward_fire' : 'ward_site', hp)); }, pile = thing(5, { n: -1, look: stock, pile: true });
  play('mitnehmen', id, (x) => { x.state.interactables = [thing(4, { n: 0, look: find })]; x.frame(); x.clear(); x.emit(use(4)); }); play('entzünden, öffnen', id, (x) => { lit(x); x.frame(); }); play('steht', id, (x) => { lit(x); x.frame(2); x.cues.length = 0; x.frame(); });
  play('nachlegen', id, (x) => { x.state.interactables = [pile]; lit(x); x.frame(); x.clear(); x.emit(use(5)); }); play('droht auszugehen', id, (x) => { lit(x, 20); x.frame(); x.loops.clear(); }); play('unter Schlägen', id, (x) => { lit(x); x.frame(); x.clear(); x.emit({ type: 'hit', srcId: 9, dstId: 20, x: 3, z: 0, amount: 5, crit: false, element: 'physical', heavy: false, blocked: false, shielded: false, dot: false, dir: 0 } as SimEvent); x.loops.clear(); });
  if (siteOf({ id, kind: 'hold' }) === 'lock') play('Tor geht ein Stück auf', id, (x) => { lit(x); x.frame(); x.clear(); x.emit({ type: 'room', roomId: 1, what: 'wave' }); x.loops.clear(); });
  play('fällt aus', id, (x) => { lit(x); x.frame(); x.clear(); x.state.actors.at(-1).dead = true; x.frame(); });
};
const QUEST_PLAYS: Record<string, (play: Play) => void> = {
  escort: (play) => {
    const go = (x: Bench) => { x.state.actors.push(ward('ward_guest')); x.frame(2); x.clear(); return x.state.actors.at(-1); };
    play('Schützling stürzt und ruft', 'Geleit', (x) => { const a = go(x); a.dead = true; x.frame(); x.state.interactables = [thing(6, { n: -1, help: true })]; x.frame(80); }); play('Schützling steht wieder auf', 'Geleit', (x) => { go(x); x.emit(fx('shrine_bless', 2, 'spirit')); });
    play('Schützling in Not', 'Geleit', (x) => { const a = go(x); a.hp = 60; x.frame(); }); play('Schützling erleichtert', 'Geleit', (x, q) => { go(x); q.done = 1; x.frame(60); }); play('Schützling geht mit', 'Geleit', (x) => { x.danger = 0; const a = go(x); a.vx = 4; for (let i = 0; i < 60; i++) { a.x += 4 / 60; x.frame(); } });
  },
  hold: (play) => { HOLD(play, 'hold', 'log'); const seen = new Set<string>(['fire']); for (const t of Object.values(CHAPTERS).flatMap(questsOf)) if (t.kind === 'hold' && t.keep && !seen.has(siteOf(t)!)) { seen.add(siteOf(t)!); HOLD(play, t.id, t.keep.stock, t.mark?.look); } },
  salvage: (play) => {
    const box = () => thing(4, { n: 0, look: 'crate', lift: 'heben' }), cart = thing(5, { n: -1, look: 'cart' }, { state: 1 }); play('Last heben', 'Bergen', (x) => { x.state.interactables = [box()]; x.frame(); x.emit(use(4)); }); play('Last absetzen', 'Bergen', (x) => { x.state.interactables = [box()]; x.frame(); x.emit(fx('break_crate', 1)); });
    play('Last auf dem Karren', 'Bergen', (x) => { x.state.interactables = [cart]; x.frame(); x.emit(fx('cleanse', 3, 'spirit')); }); play('Last tragen', 'Bergen', (x, q) => { q.carrier = 1; x.me.vx = 3; x.frame(60); });
  },
  light: (play) => { play('Spiegel füllt sich', 'Licht fangen', (x, q) => { x.state.interactables = [thing(4, { n: 0, look: 'blind_mirror' })]; (q as { glow?: number }).glow = 0; x.frame(); (q as { glow?: number }).glow = 0.45; x.frame(); }); play('Spiegel ist voll', 'Licht fangen', (x) => x.emit(fx('vigil_done', 7, 'fire'))); },
  dark: (play) => {
    const rift = (state = 0) => thing(4, { n: 0, look: 'rift' }, { state }); play('Riss summt', 'Dunkle Stunde', (x) => { x.state.interactables = [rift()]; x.frame(2); }); play('Riss reißt auf', 'Dunkle Stunde', (x) => { x.state.interactables = [rift()]; x.frame(); x.clear(); x.emit(fx('eclipse_burst', 5, 'shadow')); }); play('Riss schließt sich', 'Dunkle Stunde', (x) => { x.state.interactables = [rift(1)]; x.frame(); x.clear(); x.emit(fx('seal_break', 6, 'arcane')); });
    play('Gefahr steigt', 'Dunkle Stunde', (x, q) => { q.danger = 2; x.frame(); });
  },
  dawn: (play) => {
    play('Tuch fliegt über die Laterne', 'Morgenzug', (x) => x.emit(fx('cover_closed', 3, 'shadow'))); play('Tuch weggerissen', 'Morgenzug', (x) => x.emit(fx('cloth_torn', 4, 'fire')));
  },
  sled: (play) => {
    const sled = () => thing(4, { n: -1, look: 'sled', sled: true }); play('Seil nehmen', 'Schlittenzug', (x) => { x.state.interactables = [sled()]; x.frame(); x.emit(use(4)); }); play('Schlitten ziehen', 'Schlittenzug', (x, q) => { q.carrier = 1; x.me.vx = 3; x.frame(60); });
    play('Ofen brennt', 'Schlittenzug', (x) => x.emit(fx('bowl_lit', 5, 'fire'))); play('Ofen geht aus', 'Schlittenzug', (x) => x.emit(fx('bowl_out', 1.6, 'ice'))); play('Sturm zieht auf', 'Schlittenzug', (x) => x.emit(fx('blizzard', 8, 'ice'))); play('Wehe weggeschaufelt', 'Schlittenzug', (x) => x.emit(fx('snow_burst', 2.6, 'ice')));
  },
  pilot: (play) => { play('Boot angehängt', 'Lotsenfahrt', (x) => x.emit(fx('boat_push', 2))); play('Boot reißt sich los', 'Lotsenfahrt', (x) => x.emit(fx('boat_hit', 2))); play('Boote im Hafen', 'Lotsenfahrt', (x) => x.emit(fx('boat_lands', 2))); play('Mannschaft versorgt', 'Lotsenfahrt', (x) => x.emit(fx('cleanse', 3, 'spirit'))); },
  bell: (play) => {
    const bell = (holder = 0) => thing(4, { n: -1, look: 'handbell', bell: true, holder }); play('Handglocke nehmen', 'Der Glocke nach', (x) => { x.state.interactables = [bell()]; x.frame(); x.emit(use(4)); }); play('Handglocke klingt beim Laufen', 'Der Glocke nach', (x) => { x.state.interactables = [bell(1)]; x.frame(); x.clear(); x.emit(fx('hand_bell', 2.2, 'spirit')); });
    play('An die Hand genommen', 'Der Glocke nach', (x) => x.emit(fx('shrine_bless', 3, 'spirit')));
  },
  traces: (play) => { play('Spur gefunden', 'Spuren', (x) => x.emit(fx('cleanse', 4, 'spirit'))); play('Licht entzündet', 'Spuren', (x) => x.emit(fx('shrine_bless', 4, 'spirit'))); },
  door: (play) => { play('Ziel erledigt', 'Vereiste Tür', (x) => x.emit(fx('cleanse', 4, 'spirit'))); play('Ziel leuchtet', 'Vereiste Tür', (x) => x.emit(fx('shrine_bless', 4, 'spirit'))); },
  free: (play) => play('Käfig auf', 'Befreien', (x) => x.emit(fx('chain_break', 3))), seals: (play) => play('Siegel bricht', 'Siegel', (x) => x.emit(fx('seal_break', 6, 'arcane'))),
  captain: (play) => { play('Spur gelesen', 'Jagd vom Brett', (x) => x.emit(fx('track_read', 1.4, 'physical'))); play('Hauptmann flieht', 'Jagd vom Brett', (x) => x.emit(fx('captain_flee', 2.4, 'shadow'))); play('Kettenglied', 'Jagd vom Brett', (x) => x.emit(fx('chain_link', 2, 'fire'))); },
  hunt: (play) => play('Gejagter entkommt', 'Jagd', (x) => x.emit({ ...fx('mist_step', 2, 'shadow'), x2: 6, z2: 0 } as SimEvent)), boss: (play) => play('Auftrag erfüllt', 'Boss', (x) => x.emit(fx('seal_break', 6, 'spirit'))),
};
function quests(): Row[] {
  const out: Row[] = [];
  for (const kind of QuestKinds.ids()) {
    const run = QUEST_PLAYS[kind]; if (!run) { out.push({ kind: 'Auftrag', name: kind, from: 'neue Auftragsart: hier fehlen ihre Augenblicke', heard: [] }); continue; }
    /* in jeder Art außer dem Boss */ if (kind !== 'boss') { const x = new Bench(player(), []), q = { id: '', kind, done: 0, need: 3, complete: false, marks: [], what: '' }; x.state.run.quest = q; x.frame(); x.clear(); q.done = 1; x.frame(); out.push({ kind: 'Auftrag', name: `${kind}: Teil geschafft`, from: '', heard: x.heard }); }
    run((name, from, act) => { const x = new Bench(player(), []), q = { id: from, kind, done: 0, need: 3, complete: false, marks: [], what: '', ...(kind === 'dark' ? { danger: 1 } : {}) }; x.state.run.quest = q; x.frame(); x.clear(); act(x, q); out.push({ kind: 'Auftrag', name: `${kind}: ${name}`, from, heard: [...new Set([...x.heard, ...x.cries])] }); });
  }
  return out;
}
/** Oberfläche: jeder Name mit Klang und Folge */
const ui = (): Row[] => Object.entries(UI_SOUND).map(([name, [n]]) => ({ kind: 'Oberfläche', name, from: '', heard: [n, ...(FORGE[name as keyof typeof FORGE]?.then ?? []).map((t) => t[0])] }));
/** Film: Jede Einstellung hat ein Geräusch oder eine Stimme (Musik und Wind allein zählen nicht), jede Erschütterung ihren Schlag */
function film(): Row[] {
  return Object.values(SCRIPTS).flatMap((s) => s.cuts.flatMap((c) => {
    const on = (a: number, b: number) => a < c.at + c.dur && b > c.at, heard = [...s.cues.filter((x) => on(x.at, x.at + (x.dur ?? 0.8))).map((x) => x.snd), ...s.beds.filter((x) => !x.snd.startsWith('bed_') && on(x.at, x.to)).map((x) => x.snd)], told = s.voice.some((x) => on(x.at, x.at + x.dur));
    return [{ kind: 'Film', name: `${s.id} ${c.id}`, from: 'Einstellung', heard: [...new Set(heard)], ...(told && !heard.length ? { quiet: 'hier spricht jemand' } : {}) }, ...(c.jolts ?? []).map((j) => ({ kind: 'Film', name: `${s.id} ${c.id}: Ruck bei ${j.t} s`, from: 'Erschütterung', heard: s.cues.filter((x) => x.at > c.at + j.t - 0.6 && x.at < c.at + j.t + 0.35).map((x) => x.snd) }))];
  }));
}
const fold = (rows: Row[]) => { const m = new Map<string, Row>(); for (const r of rows) m.set(r.name, r); return m; };
export function audit(sim: Sources, draw: Sources): Row[] {
  const fx = effects(sim, draw), zone = zones(sim), shot = shots(sim), rows: Row[] = [...fx, ...zone, ...shot, ...casts(), ...states(), ...Synergies.all().map((s) => { const x = new Bench(player(), [actor(9)]); x.emit({ type: 'synergy', id: s.id, name: s.name, x: 1, z: 0, byId: 1, withId: 0 }); x.frame(); return { kind: 'Zusammenspiel', name: s.id, from: '', heard: x.heard }; }), ...things()];
  rows.push(...moments(), ...quests(), ...ui(), ...film()); rows.push(...traits(sim, fold([...fx, ...zone, ...shot]))); for (const r of rows) if (!r.heard.length) r.quiet ??= QUIET[`${r.kind}:${r.name}`] ?? QUIET[r.name]; return rows;
}
