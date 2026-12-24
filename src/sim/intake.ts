/**
 * Grenze der Simulation: prüft Eingaben und Charaktere, bevor sie eine Welt erreichen. Gültiges kommt als dasselbe Objekt zurück,
 * Unbrauchbares wird durch harmlose Werte ersetzt. Faire Obergrenzen setzt die Netzseite (`net/validate.ts`); hier zählt nur, dass keine Welt wirft, hängt oder NaN trägt.
 */
import { CLASS_WEAPONS, ELEMENTS } from '../contracts/ids';
import type { ClassId, WeaponType } from '../contracts/ids';
import type { Actor, PlayerInput, PlayerSetup, StatBlock } from '../contracts/sim';
import { clamp } from '../core/math';
import { ITEM_SLOT_TYPES, visibleGear } from '../data/items';
import { Abilities, Classes } from './registry';
import { boardPick } from '../data/hunts/jobs';

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
/** Weiter zielt niemand; darüber würden Sichtprüfungen endlos lang. */
const AIM = 200, BUTTONS = 0x1fff;

export function takeInput(raw: PlayerInput, a: Actor): PlayerInput {
  const i: Partial<PlayerInput> = raw && typeof raw === 'object' ? raw : {};
  const whole = (v: unknown, max: number) => finite(v) && v >= 0 && v <= max && Number.isInteger(v), aim = (v: unknown, at: number) => finite(v) && Math.abs(v - at) <= AIM;
  const push = (v: unknown) => finite(v) && Math.abs(v) <= 1e3;
  if (push(i.mx) && push(i.mz) && aim(i.aimX, a.x) && aim(i.aimZ, a.z) && whole(i.buttons, BUTTONS) && whole(i.targetId, Number.MAX_SAFE_INTEGER)) return raw;
  const near = (v: unknown, at: number) => (finite(v) ? clamp(v, at - AIM, at + AIM) : at), move = push(i.mx) && push(i.mz);
  return { seq: finite(i.seq) ? i.seq : 0, mx: move ? i.mx! : 0, mz: move ? i.mz! : 0, aimX: near(i.aimX, a.x), aimZ: near(i.aimZ, a.z), buttons: whole(i.buttons, BUTTONS) ? i.buttons! : 0, targetId: whole(i.targetId, Number.MAX_SAFE_INTEGER) ? i.targetId! : 0 };
}

/** Erlaubter Bereich je Wert: weit über allem, was Ausrüstung hergibt, aber endlich und ohne Division durch null. */
const RANGE: Record<Exclude<keyof StatBlock, 'elem'>, [number, number]> = {
  maxHp: [1, 1e9], maxEnergy: [1, 1e6], maxStamina: [1, 1e6], hpRegen: [-1e6, 1e6], energyRegen: [-1e6, 1e6], staminaRegen: [-1e6, 1e6], power: [0, 1e9], armor: [-1e6, 1e6],
  critChance: [-10, 10], critDamage: [0, 100], attackSpeed: [0.1, 10], moveSpeed: [0, 60], cdr: [-10, 10], healPower: [0, 100], lifesteal: [0, 10], resist: [-10, 1],
};
/** Hält auch das Ergebnis der Effekte im Rahmen. */
export function boundStats(s: StatBlock) { for (const k in RANGE) { const key = k as keyof typeof RANGE, [lo, hi] = RANGE[key]; if (!(s[key] >= lo && s[key] <= hi)) s[key] = Number.isNaN(s[key]) ? lo : clamp(s[key], lo, hi); } }

const EFFECT = 1e4, TEXT = 200;
export function takeSetup(raw: PlayerSetup, fallback: ClassId = 'guardian'): PlayerSetup {
  let bad = !raw || typeof raw !== 'object'; const r = (bad ? {} : raw) as { [K in keyof PlayerSetup]?: any };
  /** Wert, wenn er passt, sonst Ersatz */
  const take = <T>(v: any, ok: boolean, other: T): T => { if (ok) return v; bad = true; return other; };
  const num = (v: unknown, lo: number, hi: number, other: number) => take(v, finite(v) && v >= lo && v <= hi, other), text = (v: unknown, other: string) => take(v, typeof v === 'string' && v.length <= TEXT, typeof v === 'string' ? v.slice(0, TEXT) : other);
  const list = <T>(v: unknown, ok: (e: any) => boolean, max: number): T[] => { const all = take<any[]>(v, Array.isArray(v), []); return all.length <= max && all.every(ok) ? all : take([], false, all.filter(ok).slice(0, max)); };
  const optional = (v: unknown, hi: number) => (v === undefined ? undefined : num(v, 0, hi, 0));

  const cls = Classes.find(r.classId) ?? take(null, false, Classes.get(fallback)), id = cls.id, weapon = take<WeaponType>(r.weapon, CLASS_WEAPONS[id].includes(r.weapon), CLASS_WEAPONS[id][0]!);
  const stats = {} as StatBlock, st = r.stats ?? {}; for (const k in RANGE) { const key = k as keyof typeof RANGE; stats[key] = num(st[key], ...RANGE[key], cls.base[key]); }
  stats.elem = { ...cls.base.elem }; for (const e of ELEMENTS) stats.elem[e] = num(st.elem?.[e], -10, 100, 0);
  const slot = (v: any, kind: string, other: string | null) => take(v, v === null || v === '' || (typeof v === 'string' && Abilities.find(v)?.slot === kind), other), four = Array.isArray(r.abilities) ? r.abilities : [];
  const look = r.look ?? {}, gear = visibleGear((s) => look.gear?.[s], id, weapon); if (look.gear !== undefined && JSON.stringify(gear) !== JSON.stringify(look.gear)) bad = true;
  const clean: PlayerSetup = {
    name: text(r.name, 'Wanderer'), classId: id, level: take(r.level, Number.isInteger(r.level) && r.level >= 1 && r.level <= 1000, 1), weapon, stats,
    abilities: cls.startAbilities.map((d, k) => slot(four[k], 'active', d)) as PlayerSetup['abilities'], ultimate: slot(r.ultimate, 'ultimate', cls.ultimate)!, special: slot(r.special, 'special', null),
    effects: list(r.effects, (e) => typeof e?.id === 'string' && e.id.length <= TEXT && finite(e.value) && Math.abs(e.value) <= EFFECT, 400), potions: num(r.potions, 0, 1e4, 0),
    look: { weapon: take(look.weapon, typeof look.weapon === 'string' && look.weapon.length <= TEXT, weapon), armorTier: num(look.armorTier, 0, 5, 0), weaponTier: num(look.weaponTier, 0, 5, 0), tint: take(look.tint, typeof look.tint === 'string' && look.tint.length <= TEXT, cls.color), ...(gear ? { gear } : {}) },
    luck: optional(r.luck, 100), goldFind: optional(r.goldFind, 100), pity: optional(r.pity, 1e6), board: r.board && typeof r.board === 'object' ? boardPick(r.board) : undefined, ...(r.wants === undefined ? {} : { wants: { slot: take(r.wants?.slot, r.wants?.slot === null || ITEM_SLOT_TYPES.includes(r.wants?.slot), null), pieces: list(r.wants?.pieces, (f) => typeof f === 'string' && f.length <= TEXT, 100), ...(r.wants?.traits === undefined ? {} : { traits: list(r.wants.traits, (f) => typeof f === 'string' && f.length <= TEXT, 100) }), ...(r.wants?.plain === undefined ? {} : { plain: list(r.wants.plain, (f) => ITEM_SLOT_TYPES.includes(f), 9) }) } }), story: r.story === undefined ? undefined : list(r.story, (f) => typeof f === 'string' && f.length <= TEXT, 5000),
  };
  return bad ? clean : raw;
}
