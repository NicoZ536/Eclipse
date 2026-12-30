/** Eigene Wirkungen: Werte, Faktoren und Abläufe werden zu Einträgen im Register der Effekte. Talente, Segen, Sets, Prägungen und Einzelstücke verweisen darauf wie auf die des Spiels. */
import type { AbilityDef, EffectCtx, EffectDef } from '../../../contracts/defs';
import type { Element } from '../../../contracts/ids';
import type { Actor, StatBlock } from '../../../contracts/sim';
import type { EffectCard, Mod } from '../../shape/classes';
import type { Ref } from '../../shape/gear';
import type { Run } from '../../scripting/nodes';
import { fire, outsOf, provideFlow } from './flow';

type Hit = { target?: Actor | null; element?: Element; heavy?: boolean; tags?: string[] };
const has = (a: Actor | null | undefined, id: string) => !!a?.statuses.some((s) => s.id === id), below = (a: Actor | null | undefined, v: number) => !!a && a.hp < (a.stats.maxHp * v) / 100;
/** Gilt der Faktor für diesen Treffer? `foe` ist immer die Gegenseite des Trägers. */
const fits = (m: Mod, a: Actor, foe: Actor | null | undefined, h: Hit) => (!m.element || m.element === h.element) && (!m.heavy || !!h.heavy) && (!m.tag || !!h.tags?.includes(m.tag)) && (!m.foe || has(foe, m.foe)) && (!m.self || has(a, m.self)) && (m.foeBelow === undefined || below(foe, m.foeBelow)) && (m.selfBelow === undefined || below(a, m.selfBelow)) && (!m.big || !!(foe && (foe.boss || foe.midboss || foe.elite.length)));
const grants = (l: readonly Ref[]) => (v: number) => l.map((r) => ({ id: r.id, value: r.value * v }));
/** Wirkung, die nur andere mitbringt: So bekommt jedes Einzelstück und jede Prägung ihren Eintrag */
export const bundle = (id: string, l: readonly Ref[]): EffectDef => ({ id, grants: grants(l) });
export function compileEffect(id: string, c: EffectCard): EffectDef {
  const d: EffectDef = { id }, mods = c.mods ?? [], of = (w: Mod['what']) => mods.filter((m) => m.what === w), times = (l: Mod[], v: number, a: Actor, foe: Actor | null | undefined, h: Hit) => { let k = 1; for (const m of l) if (fits(m, a, foe, h)) k *= Math.max(0, 1 + (m.pct * v) / 100); return k; };
  if (c.grants?.length) d.grants = grants(c.grants);
  if (c.stats?.length) d.stats = (s, v) => { for (const x of c.stats!) { const o: Record<string, number> = x.stat.startsWith('elem_') ? s.elem : (s as unknown as Record<string, number>), k = x.stat.startsWith('elem_') ? x.stat.slice(5) : x.stat; if (typeof o[k] !== 'number') { if (x.stat.startsWith('elem_')) o[k] = 0; else continue; } if (x.add) o[k]! += x.add * v; if (x.pct) o[k]! *= Math.max(0.01, 1 + (x.pct * v) / 100); } void (s satisfies StatBlock); };
  const out = of('out'), inn = of('in'), heal = of('heal'), crit = of('crit'), syn = of('synergy');
  if (out.length) d.outgoing = (x) => times(out, x.value, x.a, x.target, x); if (inn.length) d.incoming = (x) => times(inn, x.value, x.a, x.source, x); if (heal.length) d.healing = (x) => times(heal, x.value, x.a, x.target, x); if (syn.length) d.synergy = (x) => times(syn, x.value, x.a, null, {}); if (crit.length) d.crit = (x) => crit.reduce((n, m) => n + (fits(m, x.a, x.target, x) ? (m.pct * x.value) / 100 : 0), 0);
  if (!c.flow) return d; const flow = provideFlow('effect', id, c.name, c.flow), used = new Set(c.flow.nodes.filter((n) => n.type === 'k_on').map((n) => String(n.values?.on ?? 'hit')));
  /** Löst alle Ereignisse dieser Art aus; Chance und Sperrzeit stehen am Ereignis */
  const tell = (x: EffectCtx, on: string, target: Actor | null, n = 0, ability = '') => {
    if (!used.has(on)) return; const { w, a } = x, gaps = (a.mem.forgeGap ??= {}) as Record<string, number>;
    const go = (key: string, e: Run) => { if (e.text('on') !== on) return false; const at = `${id}.${key}`, gap = e.num('gap'), chance = e.num('chance'); if (gap > 0 && w.state.time < (gaps[at] ?? 0)) return false; if (chance < 100 && !w.rng.chance(chance / 100)) return false; if (gap > 0) gaps[at] = w.state.time + gap; return true; };
    fire(w, flow, 'k_on', outsOf(a, ability || `effect_${id}`, a.facing, target?.x ?? a.x, target?.z ?? a.z, target, { n, v: x.value }), a, (e, key) => go(key, e));
  };
  if (['hit', 'crit', 'heavy'].some((k) => used.has(k))) d.onHit = (x) => { tell(x, 'hit', x.target, x.amount); if (x.crit) tell(x, 'crit', x.target, x.amount); if (x.heavy) tell(x, 'heavy', x.target, x.amount); };
  if (used.has('kill')) d.onKill = (x) => tell(x, 'kill', x.target); if (used.has('hurt')) d.onHurt = (x) => tell(x, 'hurt', x.source, x.amount); if (used.has('cast')) d.onCast = (x) => { if ((x.ability as AbilityDef).slot === 'active' || x.ability.slot === 'ultimate') tell(x, 'cast', null, 0, x.ability.id); }; if (used.has('dodge')) d.onDodge = (x) => tell(x, 'dodge', null);
  if (used.has('evade') || used.has('perfect')) d.onEvade = (x) => { tell(x, 'evade', x.source); if (x.perfect) tell(x, 'perfect', x.source); }; if (used.has('parry')) d.onParry = (x) => tell(x, 'parry', x.source); if (used.has('block')) d.onBlock = (x) => tell(x, 'block', x.source); if (used.has('heal')) d.onHeal = (x) => tell(x, 'heal', x.target, x.amount); if (used.has('synergy')) d.onSynergy = (x) => tell(x, 'synergy', x.target);
  if (used.has('tick')) d.onTick = (x, dt) => { const t = x.w.state.time; if (Math.floor(t) !== Math.floor(t - dt)) tell(x, 'tick', null); };
  return d;
}
