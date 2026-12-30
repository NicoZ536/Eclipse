import type { ClassId, Rarity, ResourceId } from '../../contracts/ids';
import type { AttributeId } from '../../contracts/meta';
import type { StatBlock } from '../../contracts/sim';
import type { Shape } from '../section';

/** Grundwerte, die sich je Klasse ändern lassen */ export type BaseStat = Exclude<keyof StatBlock, 'elem'>;
export interface ClassPatch { /** Werte auf Level 1 */ base?: Partial<Record<BaseStat, number>>; /** Zuwachs je Level */ perLevel?: Partial<Record<'maxHp' | 'maxEnergy' | 'power' | 'armor', number>>; startAttributes?: Partial<Record<AttributeId, number>> }
export interface StartItem { /** Grundform aus data/items */ baseId: string; rarity: Rarity; level: number; /** sofort angelegt, wenn die Klasse passt; sonst liegt es im Gepäck */ equip: boolean }
/** Nur Abweichungen vom Spiel. Gegner, Beute und Preise gehören zum Abschnitt `balance`. */
export interface GameplayData {
  classes: Partial<Record<ClassId, ClassPatch>>;
  /** Womit ein neuer Wanderer beginnt */ start: { level?: number; resources?: Partial<Record<ResourceId, number>>; items?: StartItem[] };
  /** Womit jede Expedition beginnt */ run: { /** Tränke zusätzlich zu den üblichen */ potions?: number; /** Ladung der Ultimativen, 0..100 */ ult?: number; boons?: { id: string; rank: number }[] };
}
const CLASSES = ['guardian', 'shade', 'arcanist', 'soulcaller'], RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'], ATTRIBUTES = ['strength', 'dexterity', 'intelligence', 'vitality'], LEVELS = ['maxHp', 'maxEnergy', 'power', 'armor'];
/** erlaubter Bereich je Grundwert */
export const BASE_RANGE: Record<BaseStat, [min: number, max: number]> = { maxHp: [1, 1e5], maxEnergy: [1, 1e4], maxStamina: [1, 1e4], hpRegen: [0, 1e3], energyRegen: [0, 1e3], staminaRegen: [0, 1e3], power: [0, 1e4], armor: [0, 1e4], critChance: [0, 1], critDamage: [1, 20], attackSpeed: [0.1, 5], moveSpeed: [0.5, 30], cdr: [0, 0.9], healPower: [0, 20], lifesteal: [0, 1], resist: [0, 0.9] };
const obj = (v: unknown, what: string): Record<string, unknown> => { if (v === undefined) return {}; if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error(`${what} ist unlesbar.`); return v as Record<string, unknown>; };
const num = (v: unknown, lo: number, hi: number, what: string): number => { if (typeof v !== 'number' || !Number.isFinite(v) || v < lo || v > hi) throw new Error(`${what} muss eine Zahl von ${lo} bis ${hi} sein.`); return v; };
const pick = (raw: Record<string, unknown>, keys: readonly string[], range: (k: string) => [number, number], what: string) => { const out: Record<string, number> = {}; for (const [k, v] of Object.entries(raw)) { if (!keys.includes(k)) throw new Error(`${what}: „${k}“ gibt es nicht.`); if (v !== undefined) out[k] = num(v, ...range(k), `${what}, ${k}`); } return out; };
const full = (o: object) => Object.keys(o).length > 0;

export const shape: Shape<GameplayData> = {
  id: 'gameplay', title: 'Spielbeginn und Grundwerte', empty: () => ({ classes: {}, start: {}, run: {} }),
  check(raw) {
    const r = obj(raw, 'Der Abschnitt'), out: GameplayData = { classes: {}, start: {}, run: {} };
    for (const [id, v] of Object.entries(obj(r.classes, 'Die Klassen'))) {
      if (!CLASSES.includes(id)) throw new Error(`Die Klasse „${id}“ gibt es nicht.`); const c = obj(v, `Klasse ${id}`), p: ClassPatch = {}, base = pick(obj(c.base, 'Grundwerte'), Object.keys(BASE_RANGE), (k) => BASE_RANGE[k as BaseStat], 'Grundwerte'), per = pick(obj(c.perLevel, 'Zuwachs'), LEVELS, () => [0, 1e4], 'Zuwachs je Level'), at = pick(obj(c.startAttributes, 'Attribute'), ATTRIBUTES, () => [0, 200], 'Attribute');
      if (full(base)) p.base = base; if (full(per)) p.perLevel = per; if (full(at)) p.startAttributes = at; if (full(p)) out.classes[id as ClassId] = p;
    }
    const s = obj(r.start, 'Der Spielbeginn'); if (s.level !== undefined) out.start.level = Math.round(num(s.level, 1, 30, 'Das Startlevel')); const res = obj(s.resources, 'Die Startvorräte'); if (full(res)) out.start.resources = Object.fromEntries(Object.entries(res).map(([k, v]) => { if (!/^[a-z]{2,20}$/.test(k)) throw new Error('Unbekannter Rohstoff.'); return [k, Math.round(num(v, 0, 9_999_999, `Startvorrat ${k}`))]; })) as NonNullable<GameplayData['start']['resources']>;
    if (s.items !== undefined) { if (!Array.isArray(s.items) || s.items.length > 60) throw new Error('Die Startausrüstung ist unlesbar oder zu lang.'); const l = s.items.map((i): StartItem => { const o = obj(i, 'Ein Startgegenstand'); if (typeof o.baseId !== 'string' || !/^[\w-]{1,60}$/.test(o.baseId) || !RARITIES.includes(String(o.rarity))) throw new Error('Ein Startgegenstand ist unlesbar.'); return { baseId: o.baseId, rarity: o.rarity as Rarity, level: Math.round(num(o.level, 1, 50, 'Das Level eines Startgegenstands')), equip: o.equip === true }; }); if (l.length) out.start.items = l; }
    const run = obj(r.run, 'Der Expeditionsbeginn'); if (run.potions !== undefined) out.run.potions = Math.round(num(run.potions, -3, 50, 'Zusätzliche Tränke')); if (run.ult !== undefined) out.run.ult = num(run.ult, 0, 100, 'Die Ladung'); if (run.boons !== undefined) { if (!Array.isArray(run.boons) || run.boons.length > 60) throw new Error('Die Startsegen sind unlesbar.'); const l = run.boons.map((b) => { const o = obj(b, 'Ein Segen'); if (typeof o.id !== 'string' || !/^[\w-]{1,60}$/.test(o.id)) throw new Error('Ein Startsegen ist unlesbar.'); return { id: o.id, rank: Math.round(num(o.rank, 1, 9, 'Der Rang eines Segens')) }; }); if (l.length) out.run.boons = l; }
    return out;
  },
  count: (d) => Object.values(d.classes).reduce((n, c) => n + Object.keys(c?.base ?? {}).length + Object.keys(c?.perLevel ?? {}).length + Object.keys(c?.startAttributes ?? {}).length, 0) + (d.start.level === undefined ? 0 : 1) + Object.keys(d.start.resources ?? {}).length + (d.start.items?.length ?? 0) + (d.run.potions === undefined ? 0 : 1) + (d.run.ult === undefined ? 0 : 1) + (d.run.boons?.length ?? 0),
};
