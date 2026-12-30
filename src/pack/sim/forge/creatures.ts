import type { AbilityDef, EnemyDef } from '../../../contracts/defs';
import type { BossId, Element, EnemyId, Rarity, ResourceId } from '../../../contracts/ids';
import type { Actor, SimEvent } from '../../../contracts/sim';
import { foesAt } from '../story/foes';
import { findBase } from '../../../data/items';
import { LEGENDARIES } from '../../../data/legendaryIds';
import { SETS } from '../../../data/legendaries';
import { type BossMove, type BossSpec, bossBrain, bossSpecs } from '../../../sim/ai/bosses/core';
import { dropResource } from '../../../sim/world/api';
import type * as registry from '../../../sim/registry';
import type { World } from '../../../sim/World';
import type { Applier, Finding, SimHost } from '../../section';
import { type BossCard, type CreatureCard, type CreaturesData, type Drop, shape, walkMind } from '../../shape/creatures';
import type { Script } from '../../shape/scripts';
import { forge } from '../gameplay';
import { TICKS, attend, dropFlows, fire, outsOf, provideFlow } from './flow';
import { checkFlowLinks } from './links';
import { brainOf } from './mind';
import { ORDER, type Swaps, genuine, stage } from './shelf';

/** Beschreibung einer Art des Spiels: Werte und Angriffe als Daten, ihr Denken als „Verhalten von …“. */
export function cardOf(d: EnemyDef): CreatureCard {
  const s = d.boss ? bossSpecs.get(d.boss.id) : undefined, boss: BossCard | undefined = s && d.boss ? {
    title: d.boss.title, epitaph: d.boss.epitaph, keep: s.keep, like: d.boss.id, phases: [1, ...d.boss.phases].map((below, i) => ({ below, rest: [...(s.rest[i] ?? [1, 1.5])] as [number, number], speed: s.speed[i] ?? 1, arena: s.arena[i] ?? 0, eclipse: s.eclipse[i] ?? 0 })),
    moves: s.moves.map((m, i) => ({ id: m.id, w: m.w, ...(m.phases ? { phases: [...m.phases] } : {}), ...(m.min !== undefined ? { min: m.min } : {}), ...(m.max !== undefined ? { max: m.max } : {}), ...(Array.isArray(m.then) ? { then: [...m.then] } : {}), ...(m.when || typeof m.then === 'function' ? { orig: i } : {}) })),
  } : undefined;
  return { name: d.name, desc: d.desc, family: d.family, role: d.role, figure: d.figure ?? d.id, ...(d.coat ? { coat: [...d.coat] } : {}), kin: d.kin ?? d.id, hp: d.hp, power: d.power, armor: d.armor, speed: d.speed, radius: d.radius, scale: d.scale, poise: d.poise, xp: d.xp, cost: d.cost, sense: d.sense, keep: d.keep, ...(d.resist ? { resist: { ...d.resist } as Record<string, number> } : {}), abilities: [...d.abilities], mind: { k: 'do', what: 'orig', id: d.brain }, ...(boss ? { boss } : {}) };
}
/** Bossbeschreibung aus den Karten. Bedingungen und Sonderzustände des Vorbilds laufen weiter, solange es genannt ist. */
export function specOf(id: string, b: BossCard, like: BossSpec | undefined): BossSpec {
  const { onPhase, onSettle, tick, move, onLeave, onEnd } = like ?? ({} as Partial<BossSpec>), hooks = Object.fromEntries(Object.entries({ onPhase, onSettle, tick, move, onLeave, onEnd }).filter(([, f]) => f)), own = b.intro || b.death || b.phases.some((p) => p.line);
  return { id: id as BossId, keep: b.keep, rest: b.phases.map((p) => p.rest), speed: b.phases.map((p) => p.speed), arena: b.phases.map((p) => p.arena), eclipse: b.phases.map((p) => p.eclipse), ...hooks, moves: b.moves.map((m): BossMove => { const o = m.orig !== undefined && like?.moves[m.orig]?.id === m.id ? like.moves[m.orig] : undefined; return { id: m.id, w: m.w, ...(m.phases?.length ? { phases: m.phases } : {}), ...(m.min !== undefined ? { min: m.min } : {}), ...(m.max !== undefined ? { max: m.max } : {}), ...(o?.when ? { when: o.when } : {}), ...(m.then ? { then: m.then } : o && typeof o.then === 'function' ? { then: o.then } : {}) }; }), ...(own || !like ? { say: (when, phase) => (when === 'intro' ? b.intro : when === 'death' ? b.death : b.phases[phase - 1]?.line) ?? null } : {}) };
}
function build(id: string, c: CreatureCard, brain: string): EnemyDef {
  return { id: id as EnemyId, name: c.name, desc: c.desc, family: c.family as EnemyDef['family'], role: c.role as EnemyDef['role'], brain, hp: c.hp, power: c.power, armor: c.armor, speed: c.speed, radius: c.radius, scale: c.scale, poise: c.poise, xp: c.xp, abilities: [...c.abilities], sense: c.sense, keep: c.keep, cost: c.cost, ...(c.resist ? { resist: c.resist as Partial<Record<Element, number>> } : {}), ...(c.kin && c.kin !== id ? { kin: c.kin } : {}), ...(c.figure !== id ? { figure: c.figure } : {}), ...(c.coat ? { coat: c.coat } : {}), ...(c.boss ? { boss: { id: (c.boss.stands ? c.boss.stands : id) as BossId, title: c.boss.title, phases: c.boss.phases.slice(1).map((p) => p.below), epitaph: c.boss.epitaph } } : {}) };
}

/** Was ein Fund bedeutet; null = gibt es nicht */
export function dropItem(w: World, p: Actor, d: Drop, level: number) {
  const [kind, id] = d.what.includes(':') ? (d.what.split(':') as [string, string]) : ['base', d.what], legend = kind === 'legend' ? LEGENDARIES.find((l) => l.id === id) : undefined, set = kind === 'set' ? SETS.find((s) => s.id === id) : undefined, base = legend?.base ?? (set ? set.pieces[w.rng.int(0, set.pieces.length - 1)]?.base : undefined) ?? (kind === 'base' ? id : undefined);
  if (!base || !findBase(base)) return null; const it = forge(w.rng, { baseId: base, level, classId: p.setup!.classId, ...(legend ? { legendary: legend.id } : {}), ...(set ? { set: set.id } : {}), ...(d.rarity ? { rarity: d.rarity as Rarity } : {}) });
  /* Die Kennung kommt aus dem Zufall der Welt, sonst liefen zwei Rechner auseinander */ it.uid = `i${Math.floor(w.rng.next() * 2 ** 32).toString(36)}${w.state.tick.toString(36)}`; return it;
}
function loot(w: World, a: { x: number; z: number; level: number }, l: readonly Drop[]) {
  for (const p of w.players) for (const d of l) { if (!w.rng.chance(d.chance / 100)) continue; if (d.what.startsWith('res:')) { dropResource(w, p.id, d.what.slice(4) as ResourceId, d.n, a.x, a.z); continue; } for (let i = 0; i < Math.min(8, d.n); i++) { const item = dropItem(w, p, d, a.level), s = w.freeSpot(a.x + w.rng.range(-1.5, 1.5), a.z + w.rng.range(-1.5, 1.5), 0.25); if (item) w.spawnPickup({ kind: 'item', item, amount: 1, ownerId: p.id, x: s.x, z: s.z }); } }
}

interface Living { card: CreatureCard; flow: Script | null }
const live = new Map<string, Living>();
/** Bis wohin die Ereignisse einer Welt gelesen sind */ const read = new WeakMap<World, { list: SimEvent[]; seen: number }>();
function fresh(w: World): SimEvent[] { const r = read.get(w), list = w.events, out = !r ? list.slice() : r.list === list ? list.slice(r.seen) : [...r.list.slice(r.seen), ...list]; read.set(w, { list, seen: list.length }); return out; }
/** Augenblicke eigener Gegner: Beute, Ereignisse ihres Ablaufs */
function watch(w: World, dt: number): void {
  const events = fresh(w), of = (id: number) => w.actor(id), tell = (a: Actor, on: string, target: Actor | null, fits: (e: { num(p: string): number }) => boolean = () => true) => { const l = live.get(a.defId); if (l?.flow) fire(w, l.flow, 'k_life', outsOf(a, `mind_${a.defId}`, a.facing, target?.x ?? a.x, target?.z ?? a.z, target), a, (e) => e.text('on') === on && fits(e)); };
  for (const e of events) {
    if (e.type === 'death' && e.kind === 'enemy') { const l = live.get(e.defId), a = of(e.actorId); if (l?.card.loot && a && a.team === 'foes' && !a.ownerId) loot(w, a, l.card.loot); if (a) tell(a, 'death', of(e.killerId) ?? null); }
    else if (e.type === 'spawn') { const a = of(e.actorId); if (a && live.has(a.defId)) { if (live.get(a.defId)!.card.boss?.phases.length) a.mem.ownLines = true; tell(a, 'spawn', null); } }
    else if (e.type === 'bossPhase') { const a = of(e.actorId); if (a) tell(a, 'phase', of(a.mem.target as number) ?? null, (n) => !n.num('phase') || n.num('phase') === e.phase); }
    else if (e.type === 'hit' && e.amount > 0) { const a = of(e.dstId); if (a && live.has(a.defId)) tell(a, 'hurt', of(e.srcId) ?? null); }
  }
  for (const a of w.state.actors) {
    const l = a.kind === 'enemy' && !a.dead ? live.get(a.defId) : undefined; if (!l?.flow) continue; const m = a.mem, t = of(m.target as number) ?? null; if (m.alert && !m.toldAlert) { m.toldAlert = true; tell(a, 'alert', t); }
    if (m.alert) { m.fightT = ((m.fightT as number | undefined) ?? 0) + dt; tell(a, 'tick', t, (n) => { const s = Math.max(0.2, n.num('every')), x = m.fightT as number; return Math.floor(x / s) !== Math.floor((x - dt) / s) && (!n.num('phase') || n.num('phase') === (a.boss?.phase ?? 1)); }); }
    tell(a, 'low', t, (n) => { const s = n.num('share'), key = `low${s}`, under = a.hp < (a.stats.maxHp * s) / 100, was = !!m[key]; m[key] = under; return under && !was; });
  }
}

export default { shape, mount({ registry: r }) {
  const settle = stage(ORDER.creatures); let stand = new Map<string, string>();
  /** Stellvertreter: Wo das Spiel den Boss des Gebiets aufstellt, erscheint der eigene */
  const enter = (w: World) => { attend(w); if (!stand.size || w.mem.forgeStands) return; w.mem.forgeStands = true; const spawn = w.spawnEnemy.bind(w); w.spawnEnemy = (id, x, z, o) => spawn((stand.get(id) ?? id) as EnemyId, x, z, o); };
  return {
    set(data, world) {
      const wear = (swaps: Swaps) => {
      dropFlows('creature'); live.clear(); stand = new Map(); const find = (id: string) => { const d = r.Enemies.find(id); return d && genuine(d); };
      for (const [id, card] of [...Object.entries(data.made), ...Object.entries(data.changed)]) {
        let c = card; const known = find(id), own = !known; if (own !== id.startsWith('x_')) continue; let brain = `mind_${id}`;
        if (c.boss) { const s = specOf(id, c.boss, c.boss.like ? bossSpecs.get(c.boss.like) : undefined), was = bossSpecs.get(id); brain = `boss_${id}`; swaps.do(() => bossSpecs.set(id, s), () => { if (was) bossSpecs.set(id, was); else bossSpecs.delete(id); }); swaps.put(r.Brains, brain, bossBrain(s)); if (c.boss.stands) { const reg = r.Regions.find(c.boss.stands)?.boss; if (reg) stand.set(reg, id); c = { ...c, boss: { ...c.boss, stands: reg ?? undefined } }; } }
        else if (c.mind.k === 'do' && c.mind.what === 'orig' && c.mind.id && r.Brains.find(c.mind.id)) brain = c.mind.id; else swaps.add(r.Brains, brain, brainOf(c.mind));
        const d = build(id, c, brain); if (known?.midboss) d.midboss = known.midboss; if (own) swaps.add(r.Enemies, id, d); else swaps.put(r.Enemies, id, d);
        for (const [g, w] of Object.entries(c.regions ?? {})) { const l = foesAt(g); if (l) swaps.push(l, { id: id as EnemyId, w }); }
        live.set(id, { card: c, flow: c.flow ? provideFlow('creature', id, c.name, c.flow) : null });
      }
      };
      dropFlows('creature'); live.clear(); stand = new Map(); settle(Object.keys(data.made).length + Object.keys(data.changed).length ? wear : null); if (live.size) TICKS.set('creatures', watch); else TICKS.delete('creatures');
      if (world) { enter(world); for (const a of [...world.state.actors]) if (a.kind === 'enemy' && !r.Enemies.find(a.defId)) world.removeActor(a.id); }
    },
    world: enter,
  };
}, verify(data, { registry: r }) {
  const out: Finding[] = [], stands = new Map<string, string>();
  for (const [id, c] of [...Object.entries(data.made), ...Object.entries(data.changed)]) {
    const say = (level: Finding['level'], text: string) => out.push({ level, text: `${c.boss ? 'Boss' : 'Gegner'} „${c.name}“: ${text}` }), skill = (x: string): boolean => x.startsWith('x_') || !!r.Abilities.find(x), gone = new Set<string>();
    if (data.changed[id] && !r.Enemies.find(id)) say('error', 'Diese Art gibt es im Spiel nicht mehr.'); if (!r.Enemies.find(c.figure)) say('error', `Die Figur „${c.figure}“ gibt es nicht.`); for (const x of c.abilities) if (!skill(x)) gone.add(x);
    for (const m of walkMind(c.mind)) if (m.k === 'do') { if ((m.what === 'use' || m.what === 'mend') && !skill(m.id ?? '')) gone.add(m.id ?? '(leer)'); if (m.what === 'orig' && !r.Brains.find(m.id ?? '')) say('error', `Das Verhalten „${m.id}“ gibt es nicht.`); }
    for (const m of c.boss?.moves ?? []) for (const x of [m.id, ...(m.then ?? [])]) if (!skill(x)) gone.add(x); for (const x of gone) say('error', `Die Fähigkeit „${x}“ gibt es nicht.`);
    if (!c.boss && c.mind.k !== 'do' && ![...walkMind(c.mind)].some((m) => m.k === 'do' && (m.what === 'use' || m.what === 'orig'))) say('warn', 'Das Verhalten enthält keinen Angriff.'); if (c.boss) c.boss.phases.forEach((_p, i) => { if (!c.boss!.moves.some((m) => !m.phases?.length || m.phases.includes(i + 1))) say('error', `In Phase ${i + 1} hat er keinen Angriff.`); });
    if (c.boss?.stands) { if (!r.Regions.find(c.boss.stands)?.boss) say('error', 'Dieses Gebiet hat keinen Boss, den er vertreten könnte.'); const other = stands.get(c.boss.stands); if (other) say('error', `Dasselbe Gebiet vertritt schon „${other}“.`); stands.set(c.boss.stands, c.name); }
    for (const g of Object.keys(c.regions ?? {})) if (!g.startsWith('x_') && !r.Regions.find(g)) say('warn', `Das Gebiet „${g}“ gibt es nicht.`); for (const d of c.loot ?? []) { const [k, x] = d.what.includes(':') ? d.what.split(':') as [string, string] : ['base', d.what]; if (k === 'base' ? !findBase(x) && !x.startsWith('x_') : k === 'legend' ? !LEGENDARIES.some((l) => l.id === x) && !x.startsWith('x_') : k === 'set' ? !SETS.some((l) => l.id === x) && !x.startsWith('x_') : false) say('error', `Den Fund „${x}“ gibt es nicht.`); }
    if (c.flow) out.push(...checkFlowLinks(c.flow, `„${c.name}“`, r));
  }
  return out;
} } satisfies Applier<CreaturesData, SimHost>;


