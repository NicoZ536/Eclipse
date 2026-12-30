import { classKin, weaponKin } from '../contracts/ids';
import { MORNING_MATERIAL } from './morning';
import type { Element } from '../contracts/ids';
import type { Actor, SimEvent } from '../contracts/sim';
import { Enemies } from '../sim/registry';
import { SEA_MATERIAL } from './sea';
import { PRIO, type Cue, type Desk, type Point, type Scene } from './desk';

/**
 * Schichtmodell des Treffers (docs/SOUNDDESIGN.md, 2.1): Anriss („meine Waffe“), Körper („so hart“), Material („in was“), Element („womit“).
 * Alle Treffer eines Bildes werden gesammelt und im selben Bild als ein Schlag gespielt; so bleibt ein Rundumhieb ein Hieb.
 */
export type Weight = 'light' | 'heavy' | 'kill';
/** dB je Gewicht über dem Pegel im Verzeichnis; daraus wird die Summe 0 / +4 / +5. Fehlt ein Wert, schweigt die Schicht. */
export const LAYERS: Record<'touch' | 'body' | 'low' | 'crit' | 'material' | 'element' | 'class', Partial<Record<Weight, number>>> = {
  touch: { light: 2, heavy: -1, kill: -1 }, body: { light: -4, heavy: -0.5, kill: 0.5 }, low: { heavy: 0, kill: 2 }, crit: { light: -2, heavy: 0 },
  material: { light: 0.5, heavy: 8.5, kill: 8 }, element: { light: 0, heavy: 1, kill: 1 }, class: { heavy: 0, kill: 0 },
};
/** Trefferstopp -> Gewicht; Nachwirkungen ohne Stopp zählen leicht */
export const weightOf = (stop: number | undefined): Weight => (!stop || stop < 0.07 ? 'light' : stop === 0.09 ? 'kill' : 'heavy');
const BODY: Record<Weight, string> = { light: 'bd_light', heavy: 'bd_heavy', kill: 'bd_kill' };

const TOUCH: Record<string, string> = { hammer: 'tx_blunt', staff: 'tx_magic', runefocus: 'tx_magic', crystal: 'tx_magic', soulstaff: 'tx_soul', totem: 'tx_soul', cursedbook: 'tx_soul' };
const BY_CLASS: Record<string, string> = { arcanist: 'tx_magic', soulcaller: 'tx_soul' };
/** Beim Koop-Gast fehlt setup; dann gilt die sichtbare Waffe, sonst die Klasse. */
export const weaponOf = (a: Actor | undefined) => { const w = a?.setup?.weapon ?? a?.look?.weapon; return w && (weaponKin(w) as typeof w); };
export const touchOf = (a: Actor | undefined) => TOUCH[weaponOf(a) ?? ''] ?? (weaponOf(a) ? 'tx_blade' : BY_CLASS[a?.defId ?? ''] ?? 'tx_blade');
export const MATERIAL: Record<string, string> = {
  dune_walker: 'mt_cloth', sand_jackal: 'mt_hide', glass_beetle: 'mt_glass', mirror_bearer: 'mt_plate', lamp_moth: 'mt_cloth', oil_carrier: 'mt_cloth', tomb_guard: 'mt_rock', light_keeper: 'mt_cloth', chain_marshal: 'mt_plate',
  ...SEA_MATERIAL,
  ...MORNING_MATERIAL,
  cellar_dweller: 'mt_cloth', wall_listener: 'mt_cloth', tunnel_digger: 'mt_hide', bell_bearer: 'mt_cloth', cave_bat: 'mt_hide', beam_carrier: 'mt_hide', councilman: 'mt_cloth', town_crier: 'mt_cloth',
  rime_walker: 'mt_glass', crown_archer: 'mt_plate', frost_weaver: 'mt_glass', warmth_thief: 'mt_cloth', glacier: 'mt_rock', ice_hound: 'mt_hide', snow_lurker: 'mt_hide', frost_nurse: 'mt_cloth', snow_warden: 'mt_plate', mill_warden: 'mt_plate', lodge_warden: 'mt_hide', archive_warden: 'mt_cloth', belfry_warden: 'mt_plate', bath_warden: 'mt_cloth', boat_warden: 'mt_cloth', forge_warden: 'mt_plate', kiln_warden: 'mt_cloth',
  link_crawler: 'mt_plate', link_mender: 'mt_cloth', sol_pike: 'mt_plate', sol_shield: 'mt_plate', sol_crossbow: 'mt_cloth', sol_drum: 'mt_cloth', sol_medic: 'mt_cloth', sol_hook: 'mt_plate', sol_sapper: 'mt_plate', war_hound: 'mt_hide',
  cap_houndmaster: 'mt_hide', cap_banner: 'mt_plate', cap_shield: 'mt_plate', cap_drummer: 'mt_cloth', cap_ferryman: 'mt_cloth', cap_surgeon: 'mt_cloth', cap_powder: 'mt_cloth', cap_chainer: 'mt_plate', cap_watcher: 'mt_plate', cap_twins: 'mt_cloth', cap_quarter: 'mt_hide',
  lost: 'mt_bone', ruin_archer: 'mt_bone', drowned: 'mt_wet', cursed_knight: 'mt_plate', fallen_guardian: 'mt_plate', mist_witch: 'mt_cloth', tide_priest: 'mt_cloth', ash_shaman: 'mt_cloth', eclipse_acolyte: 'mt_cloth', colossus: 'mt_rock',
  thorn_beast: 'mt_hide', hollow_stag: 'mt_hide', ember_fiend: 'mt_ember', ash_tyrant: 'mt_ember', shadow_hunter: 'mt_shade', soul_eater: 'mt_shade', shadeling: 'mt_shade', eclipse_heart: 'mt_shade', drowned_oracle: 'mt_glass', mirror_image: 'mt_glass', training_dummy: 'mt_straw',
  raven_hunter: 'mt_cloth', wall_captain: 'mt_plate', high_priest: 'mt_wet', chain_smith: 'mt_ember', chain_master: 'mt_plate',
};
const IMPACT: Partial<Record<Element, string>> = { fire: 'imp_fire', ice: 'imp_ice', lightning: 'imp_lightning', shadow: 'imp_dark', arcane: 'imp_arcane', poison: 'imp_poison', spirit: 'imp_soul' };
/** Einschlag eines Elements; Körperliches hat keinen eigenen */
export const impactSound = (e: Element): string | null => IMPACT[e] ?? null;
/** Rufe je Gegnerfamilie; Übungspuppen schweigen */
export const FAMILIES = ['lost', 'beast', 'knight', 'caster', 'demon', 'giant'];
export const familyOf = (a: { defId: string } | undefined) => { const d = a && Enemies.find(a.defId), f = d?.midboss ? null : d?.family; /* Zwischengegner haben eigene Laute (midbosses.ts) */ return f && FAMILIES.includes(f) ? f : null; };

/** Ermüdung: ab dem achten leichten Treffer in 4 s wird der Anriss leiser, nach 1,5 s Pause wieder frisch. */
export class Fatigue {
  private times: number[] = [];
  /** dB für den nächsten leichten Treffer */
  next(now: number): number { if (now - (this.times.at(-1) ?? -9) > 1.5) this.times.length = 0; while (this.times.length && now - this.times[0]! > 4) this.times.shift(); this.times.push(now); return Math.max(-4, -0.5 * Math.max(0, this.times.length - 7)); }
}
interface Batch { n: number; weight: Weight; crit: boolean; blocked: number; shielded: number; /** Rest eines Bosspanzers 0..1; je dünner, desto heller klingt er */ ward: number; direct: boolean; element: Element; at: Point; gap: number; materials: string[]; spots: Point[] }
/** Rang der Gewichte und der Schichten beim Verdrängen: Erst Element und Handschrift, dann Material. */ const RANK: Record<Weight, number> = { light: 0, heavy: 1, kill: 2 };
/** Schwerer eigener Schaden ab diesem Anteil am Leben */ const HARD = 0.18;
/** So viel Schild am Boss gilt als heil, Anteil am Leben */ const PLATE = 0.08;
/** Partner zusammen höchstens so oft */ const ALLIES = [{ key: 'ally', every: 1 / 6 }], FOREIGN = [{ key: 'foreign_imp', every: 0.5 }], NOW: never[] = [], KILL = [{ key: 'tl_kill', every: 0.25 }], ABSORB = [{ key: 'absorb', every: 0.25 }], DOT = [{ key: 'dot:me', every: 1 }], BRUISE = [{ key: 'bruise', every: 0.15 }], HURT = [{ key: 'hurt', every: 0.35 }];

/** Was ein Auftrag schützen lässt, klingt unter Schlägen nach sich selbst, und so laut, dass man es in der Ferne merkt */ const WARDS: Record<string, [name: string, db: number, rate: number]> = { ward_fire: ['imp_fire', -1, 0.72], ward_site: ['hit_metal', -1, 0.66] }, WARD = [{ key: 'ward', every: 0.35 }];

export class Hits {
  private own: Batch | null = null; private spare: Batch = { n: 0, weight: 'light', crit: false, blocked: 0, shielded: 0, ward: 1, direct: false, element: 'physical', at: { x: 0, z: 0 }, gap: 0, materials: [], spots: [] };
  private fatigue = new Fatigue(); private mine: { hard: boolean; blocked: boolean; shield: boolean; hurt: boolean } | null = null; private ally: { heavy: boolean; at: Point; element: Element } | null = null;
  /** Zuschlag auf eigene Treffer in dB, solange ein Boss offen liegt */ boost = 0;
  /** eigener Treffer im laufenden Bild */ get landed() { return !!this.own; }
  reset() { this.own = this.mine = this.ally = null; this.fatigue = new Fatigue(); }

  handle(e: Extract<SimEvent, { type: 'hit' }>, me: Actor | undefined, src: Actor | undefined, dst: Actor | undefined, desk: Desk) {
    if (me && e.dstId === me.id) {
      if (e.dot) { const n = impactSound(e.element); desk.play({ name: n ?? 'hurt_body', bus: 'own', prio: PRIO.back, db: n ? -9 : -16, limits: DOT }); return; }
      const m = (this.mine ??= { hard: false, blocked: false, shield: false, hurt: false }); if (e.blocked) { m.blocked = true; m.hard ||= e.heavy; return; }
      if (e.shielded) m.shield = true; if (!e.shielded || me.shield <= 0) { m.hurt = true; m.hard ||= e.heavy || e.amount > me.stats.maxHp * HARD; } return;
    }
    if (e.dot) return;
    if (me && e.srcId === me.id) {
      const b = this.own ?? this.start(e), gap = Math.hypot(e.x - me.x, e.z - me.z), w = weightOf(e.stop), solid = !e.blocked && !e.shielded; b.n++; if (e.blocked) b.blocked++; else if (e.shielded) { b.shielded++; if (dst?.boss) b.ward = Math.min(1, dst.shield / (dst.stats.maxHp * PLATE)); }
      if (e.stop) b.direct = true; if (e.crit) b.crit = true; if (RANK[w] > RANK[b.weight]) b.weight = w; if (e.element !== 'physical') b.element = e.element;
      if (gap < b.gap) { b.gap = gap; b.at.x = e.x; b.at.z = e.z; } const mt = solid && dst ? MATERIAL[dst.defId] : undefined; if (mt && b.materials.length < 2 && !b.materials.includes(mt)) { b.materials.push(mt); b.spots.push({ x: e.x, z: e.z }); }
    } else if (dst && dst.team === 'heroes') { const w = WARDS[dst.defId], n: [string, number, number?] = w ?? (e.blocked ? ['guard_hit', -7] : e.shielded ? ['sh_absorb', -7] : ['bd_light', -8]); desk.play({ name: n[0], bus: 'foe', prio: w ? PRIO.normal : PRIO.back, at: { x: e.x, z: e.z }, db: n[1], rate: n[2], limits: w ? WARD : BRUISE }); }
    else if (src?.team !== 'foes') { if (!this.ally) this.ally = { heavy: e.heavy, at: { x: e.x, z: e.z }, element: e.element }; else if (e.heavy && !this.ally.heavy) this.ally = { heavy: true, at: { x: e.x, z: e.z }, element: e.element }; }
    // Schwere Treffer entlocken einen Laut; leichte nur, wenn Platz ist, und nie im Trommelfeuer. Den Todesschlag beantwortet der Tod.
    const f = dst?.kind === 'enemy' && !dst.boss && dst.hp > 0 ? familyOf(dst) : null; if (f) desk.play({ name: `en_${f}_hurt`, bus: 'foe', prio: e.heavy ? PRIO.normal : PRIO.back, at: { x: e.x, z: e.z }, limits: e.heavy ? HURT : [HURT[0]!, { key: `hurt:${e.dstId}`, calm: 0.8 }] });
  }
  private start(e: Point): Batch { const b = this.spare; b.n = b.blocked = b.shielded = 0; b.ward = 1; b.weight = 'light'; b.crit = b.direct = false; b.element = 'physical'; b.gap = Infinity; b.at = { x: e.x, z: e.z }; b.materials.length = b.spots.length = 0; return (this.own = b); }

  /** Einmal je Bild nach allen Ereignissen */
  flush(s: Scene, desk: Desk) {
    if (this.mine) this.suffer(this.mine, s, desk); if (this.own) this.strike(this.own, s, desk);
    if (this.ally) { const { heavy, at, element } = this.ally, n = impactSound(element); desk.play({ name: heavy ? 'pt_heavy' : 'pt_light', bus: 'ally', prio: PRIO.normal, at, limits: ALLIES }); if (n) desk.play({ name: n, bus: 'ally', prio: PRIO.back, at, limits: FOREIGN }); }
    this.own = this.mine = this.ally = null;
  }
  private strike(b: Batch, s: Scene, desk: Desk) {
    const w = b.weight, at = b.at, heavy = w !== 'light', more = Math.min(4, 1.5 * Math.log2(b.n)), tired = heavy ? 0 : this.fatigue.next(s.now), soft = (b.direct ? 0 : -4) + this.boost, send = heavy ? 0.8 : undefined;
    const layer = (name: string, db: number | undefined, prio: Cue['prio'], o?: Partial<Cue>) => { if (db !== undefined) desk.play({ name, bus: 'own', prio, at, db: db + soft, limits: NOW, ...o }); };
    layer(touchOf(s.me), LAYERS.touch[w]! + tired + (s.speaker ? 1 : 0), PRIO.own); const solid = b.n - b.blocked - b.shielded;
    if (solid > 0) {
      layer(BODY[w], LAYERS.body[w]! + more, PRIO.own, { send }); if (b.crit) layer('bd_crit', LAYERS.crit[w], PRIO.own); if (!s.speaker) layer('bd_low', LAYERS.low[w], PRIO.normal, { send: 0 });
      for (let i = 0; i < b.materials.length; i++) layer(b.materials[i]!, LAYERS.material[w]! - (i ? 3 : 0), PRIO.normal, { at: b.spots[i], when: 0.008 + 0.004 * i, wide: true, send });
      if (heavy && s.me) layer(`cs_${classKin(s.me.defId)}`, LAYERS.class[w], PRIO.back);
    }
    if (b.blocked) layer('hit_metal', heavy ? 2 : 0, PRIO.own); if (b.shielded) layer('mt_ward', heavy ? 6 : 3, PRIO.own, { rate: 1.2 - 0.2 * b.ward });
    const n = impactSound(b.element); if (n) layer(n, LAYERS.element[w], PRIO.back, { when: 0.015 }); if (w === 'kill') desk.play({ name: 'tl_kill', bus: 'own', prio: PRIO.normal, at, db: 1, when: 0.05, limits: KILL });
  }
  private suffer(m: NonNullable<Hits['mine']>, s: Scene, desk: Desk) {
    const me = s.me, tired = me ? 1 - me.stamina / Math.max(1, me.stats.maxStamina) : 0;
    if (m.hurt) desk.play({ name: m.hard ? 'hurt_heavy' : 'hurt_body', bus: 'own', prio: PRIO.key, db: m.hard ? 6 : 8.5, limits: NOW }); /* gegen Gefahr, die weiterklingt */ else if (m.blocked) desk.play({ name: 'guard_hit', bus: 'own', prio: PRIO.key, rate: 1 - 0.08 * tired, db: m.hard ? 2 : 0, limits: NOW });
    /* ein schwerer Schlag schiebt die Füße nach hinten */ if (m.blocked && m.hard && !m.hurt) desk.play({ name: 'foot_dirt', bus: 'own', prio: PRIO.back, db: 6, rate: 0.66, when: 0.03, limits: NOW });
    if (m.shield) desk.play({ name: 'sh_absorb', bus: 'own', prio: PRIO.own, db: m.hurt ? -4 : 0, limits: ABSORB });
  }
}
