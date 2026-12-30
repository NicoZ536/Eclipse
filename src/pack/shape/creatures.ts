import type { Shape } from '../section';
import { isId } from './abilities';
import { NEW_ID } from './entities';
import { type Limits, count, numbers, plain, record, text } from './kit/check';
import { type Flow, checkFlow } from './kit/flow';

/** Bedingung im Verhaltensbaum; `v` ist Abstand, Anteil in Prozent, Anzahl oder Sekunden, `id` eine Fähigkeit oder ein Zustand */
export interface Cond { c: 'near' | 'far' | 'hurt' | 'foeHurt' | 'allyHurt' | 'alone' | 'crowd' | 'ready' | 'phase' | 'status' | 'foeStatus' | 'helpers' | 'chance' | 'sight' | 'behind'; v?: number; id?: string; /** gilt, wenn es nicht so ist */ not?: true }
export type Deed = 'use' | 'mend' | 'approach' | 'orbit' | 'keep' | 'retreat' | 'flank' | 'evade' | 'guard' | 'shelter' | 'post' | 'say' | 'wait' | 'orig';
/** Verhaltensbaum. `first` nimmt den ersten Zweig, der etwas tut; `all` geht alle durch, bis einer nichts tut; `pick` wählt von Zeit zu Zeit einen aus; `every` lässt seine Zweige höchstens alle `s` Sekunden zu. */
export type Mind =
  | { k: 'first' | 'all'; kids: Mind[]; note?: string } | { k: 'pick' | 'every'; s: number; kids: Mind[]; note?: string } | { k: 'when'; if: Cond[]; kids: Mind[]; note?: string }
  | { k: 'do'; what: Deed; /** Fähigkeit oder Hirn des Spiels */ id?: string; /** Meter, Tempo, Ruhe nach der Fähigkeit in s */ m?: number; speed?: number; rest?: [number, number]; /** Angriffsplatz: Wie viele gleichzeitig auf ein Ziel losgehen, begrenzt das Spiel */ slot?: 'melee' | 'ranged' | 'none'; text?: string };

export interface Move { id: string; w: number; phases?: number[]; min?: number; max?: number; then?: string[]; /** Stelle in der Angriffsliste des Vorbilds: Dessen Bedingung und Folgen gelten weiter */ orig?: number }
export interface Phase { /** beginnt unter diesem Lebensanteil; die erste bei 1 */ below: number; name?: string; line?: string; rest: [number, number]; speed: number; /** Verdunklung des Kampfplatzes und des Himmels, 0..1 */ arena: number; eclipse: number }
export interface BossCard { title: string; epitaph: string; keep: number; phases: Phase[]; moves: Move[]; intro?: string; death?: string; /** Boss des Spiels, dessen Eigenheiten (Sonderzustände, Laufwege) mitlaufen */ like?: string; /** vertritt den Boss dieses Gebiets */ stands?: string }
export interface Drop { /** Grundform, Einzelstück (`legend:<id>`), Set (`set:<id>`) oder Rohstoff (`res:<id>`) */ what: string; /** Prozent */ chance: number; n: number; rarity?: string }
export interface CreatureCard {
  name: string; desc: string; family: string; role: string; /** Figur, deren Modell und Bewegungen sie trägt */ figure: string; coat?: [string, number]; /** eigenes Modell mit Skelett, `asset:<Datei>` */ model?: string; /** Art des Spiels, deren Eigenheiten sie hat */ kin?: string;
  hp: number; power: number; armor: number; speed: number; radius: number; scale: number; poise: number; xp: number; cost: number; sense: number; keep: number; resist?: Record<string, number>;
  abilities: string[]; mind: Mind; boss?: BossCard; loot?: Drop[]; regions?: Record<string, number>; /** eigene Ereignisse: erscheint, Phase beginnt, stirbt … */ flow?: Flow;
}
export interface CreaturesData { made: Record<string, CreatureCard>; changed: Record<string, CreatureCard> }

export const CREATURE_LIMITS = { hp: [1, 1e7], power: [0, 1e5], armor: [0, 1e4], speed: [0, 30], radius: [0.15, 6], scale: [0.1, 6], poise: [1, 1e6], xp: [0, 1e6], cost: [0.1, 200], sense: [0, 120], keep: [0, 40] } satisfies Limits;
export const FAMILIES = ['lost', 'beast', 'knight', 'caster', 'demon', 'giant', 'boss'] as const, ROLES = ['swarm', 'skirmisher', 'tank', 'ranged', 'support', 'drainer', 'bruiser', 'boss', 'dummy'] as const;
export const CONDS = ['near', 'far', 'hurt', 'foeHurt', 'allyHurt', 'alone', 'crowd', 'ready', 'phase', 'status', 'foeStatus', 'helpers', 'chance', 'sight', 'behind'] as const, DEEDS = ['use', 'mend', 'approach', 'orbit', 'keep', 'retreat', 'flank', 'evade', 'guard', 'shelter', 'post', 'say', 'wait', 'orig'] as const;
/** Größe eines Verhaltensbaums */ export const MIND = { nodes: 200, depth: 12 } as const;
const share = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : d), pair = (v: unknown, d: [number, number], max: number): [number, number] => (Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === 'number' && Number.isFinite(x)) ? (() => { const [a, b] = v.map((x) => Math.min(max, Math.max(0, x as number))) as [number, number]; return a <= b ? [a, b] : [b, a]; })() : d);
const num = (v: unknown, lo: number, hi: number): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : undefined), slim = <T extends object>(o: T): T => { for (const k of Object.keys(o) as (keyof T)[]) if (o[k] === undefined) delete o[k]; return o; };

export function checkMind(raw: unknown, at: string, state = { n: 0 }, depth = 0): Mind {
  if (++state.n > MIND.nodes || depth > MIND.depth) throw new Error(`${at}: Der Verhaltensbaum ist zu groß.`); const o = plain(raw, at), note = text(o.note, 80), more = note ? { note } : {}, kids = () => { if (!Array.isArray(o.kids)) return []; return o.kids.map((k) => checkMind(k, at, state, depth + 1)); };
  switch (o.k) {
    case 'first': case 'all': return { k: o.k, kids: kids(), ...more }; case 'pick': case 'every': return { k: o.k, s: num(o.s, 0.1, 600) ?? 3, kids: kids(), ...more };
    case 'when': { if (!Array.isArray(o.if) || o.if.length > 8) throw new Error(`${at}: Eine Bedingung ist unlesbar.`); return { k: 'when', if: o.if.map((x): Cond => { const e = plain(x, at), c = CONDS.find((y) => y === e.c); if (!c) throw new Error(`${at}: Die Bedingung „${String(e.c).slice(0, 30)}“ gibt es nicht.`); return slim({ c, v: num(e.v, -1e6, 1e6), id: isId(e.id) ? e.id : undefined, not: e.not === true ? (true as const) : undefined }); }), kids: kids(), ...more }; }
    case 'do': { const what = DEEDS.find((d) => d === o.what); if (!what) throw new Error(`${at}: Die Handlung „${String(o.what).slice(0, 30)}“ gibt es nicht.`); return slim({ k: 'do' as const, what, id: isId(o.id) ? o.id : undefined, m: num(o.m, 0, 60), speed: num(o.speed, 0, 5), rest: o.rest === undefined ? undefined : pair(o.rest, [0.8, 1.6], 60), slot: (['melee', 'ranged', 'none'] as const).find((s) => s === o.slot), text: text(o.text, 200) }); }
    default: throw new Error(`${at}: Ein Zweig des Verhaltensbaums ist unlesbar.`);
  }
}
function checkBoss(raw: unknown, at: string): BossCard {
  const o = plain(raw, at); if (!Array.isArray(o.phases) || !o.phases.length || o.phases.length > 6) throw new Error(`${at}: Ein Boss braucht eine bis sechs Phasen.`); if (!Array.isArray(o.moves) || o.moves.length > 80) throw new Error(`${at}: Die Angriffe sind unlesbar.`); let last = 1;
  const phases = o.phases.map((p, i): Phase => { const e = plain(p, at), below = i ? Math.min(last - 0.01, share(e.below, last - 0.3)) : 1; if (below <= 0) throw new Error(`${at}: Jede Phase beginnt bei weniger Leben als die davor.`); last = below; return slim({ below, name: text(e.name, 60), line: text(e.line, 200), rest: pair(e.rest, [1, 1.8], 30), speed: num(e.speed, 0, 5) ?? 1, arena: num(e.arena, 0, 4) ?? 0, eclipse: share(e.eclipse, 0) }); });
  return slim({ title: text(o.title, 80) ?? 'Boss', epitaph: text(o.epitaph, 300) ?? '', keep: num(o.keep, 0, 30) ?? 2, phases, moves: o.moves.map((v): Move => { const e = plain(v, at); if (!isId(e.id)) throw new Error(`${at}: Ein Angriff nennt keine Fähigkeit.`); return slim({ id: e.id, w: num(e.w, 0, 1000) ?? 1, phases: Array.isArray(e.phases) ? [...new Set(e.phases.filter((n): n is number => Number.isInteger(n) && n > 0 && n <= 6))] : undefined, min: num(e.min, 0, 60), max: num(e.max, 0, 120), then: Array.isArray(e.then) && e.then.length ? e.then.filter(isId).slice(0, 8) : undefined, orig: Number.isInteger(e.orig) ? num(e.orig, 0, 200) : undefined }); }), intro: text(o.intro, 200), death: text(o.death, 200), like: isId(o.like) ? o.like : undefined, stands: isId(o.stands) ? o.stands : undefined });
}
export function checkCreature(raw: unknown, id: string): CreatureCard {
  const o = plain(raw, id), name = text(o.name, 60); if (!name) throw new Error(`Die Art „${id}“ braucht einen Namen.`); const at = `„${name}“`, n = numbers(o, CREATURE_LIMITS, at); if (!isId(o.figure)) throw new Error(`${at}: Das Aussehen fehlt.`);
  const out: CreatureCard = { name, desc: text(o.desc, 600) ?? '', family: FAMILIES.find((f) => f === o.family) ?? 'lost', role: ROLES.find((f) => f === o.role) ?? 'skirmisher', figure: o.figure, hp: 60, power: 8, armor: 5, speed: 3, radius: 0.45, scale: 1, poise: 50, xp: 10, cost: 1, sense: 11, keep: 2, ...n, abilities: Array.isArray(o.abilities) ? [...new Set(o.abilities.filter(isId))].slice(0, 80) : [], mind: checkMind(o.mind ?? { k: 'first', kids: [] }, at) };
  if (Array.isArray(o.coat) && typeof o.coat[0] === 'string' && /^#[0-9a-f]{6}$/i.test(o.coat[0])) out.coat = [o.coat[0], share(o.coat[1], 0.5)]; if (typeof o.model === 'string' && /^asset:[a-z0-9][\w-]{2,47}$/.test(o.model)) out.model = o.model; if (isId(o.kin)) out.kin = o.kin;
  if (o.resist !== undefined) { const r: Record<string, number> = {}; for (const [k, v] of Object.entries(plain(o.resist, at))) { const x = num(v, -3, 0.95); if (isId(k) && x) r[k] = x; } if (count(r)) out.resist = r; }
  if (o.regions !== undefined) { const r: Record<string, number> = {}; for (const [k, v] of Object.entries(plain(o.regions, at))) { const x = num(v, 0, 100); if (isId(k) && x) r[k] = x; } if (count(r)) out.regions = r; }
  if (Array.isArray(o.loot)) { const l = o.loot.slice(0, 40).map((d): Drop => { const e = plain(d, at); if (typeof e.what !== 'string' || !/^((legend|set|res):)?[\w-]{1,60}$/.test(e.what)) throw new Error(`${at}: Ein Fund ist unlesbar.`); return slim({ what: e.what, chance: num(e.chance, 0, 100) ?? 100, n: Math.round(num(e.n, 1, 100000) ?? 1), rarity: isId(e.rarity) ? e.rarity : undefined }); }); if (l.length) out.loot = l; }
  if (o.boss !== undefined && o.boss !== null) out.boss = checkBoss(o.boss, at); if (o.flow !== undefined) { const f = checkFlow(o.flow, name); if (f.nodes.length) out.flow = f; } return out;
}
export const shape: Shape<CreaturesData> = {
  id: 'creatures', title: 'Gegner und Bosse', empty: () => ({ made: {}, changed: {} }),
  check(raw) {
    const r = plain(raw, 'Gegner'), few = (l: Record<string, CreatureCard>) => { if (count(l) > 300) throw new Error('Höchstens 300 Gegnerarten.'); return l; };
    return { made: few(record(r.made, 'Neue Gegner', (v, id) => { if (!NEW_ID.test(id)) throw new Error(`„${id}“ ist keine gültige Kennung für eine neue Art.`); return checkCreature(v, id); })), changed: few(record(r.changed, 'Angepasste Gegner', (v, id) => { if (!isId(id) || NEW_ID.test(id)) throw new Error(`„${id}“ ist keine Art des Spiels.`); return checkCreature(v, id); })) };
  },
  count: (d) => count(d.made) + count(d.changed),
};
/** Alle Knoten eines Baums, von oben nach unten */ export function* walkMind(m: Mind): Generator<Mind> { yield m; if ('kids' in m) for (const k of m.kids) yield* walkMind(k); }
