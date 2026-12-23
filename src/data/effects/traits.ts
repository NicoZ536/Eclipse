/** Verhalten der Prägungen (data/traits.ts). `value` = Summe aller getragenen Stücke, hier noch einmal auf die Obergrenze der Prägung begrenzt. */
import type { EffectDef } from '../../contracts/defs';
import type { StatusId } from '../../contracts/ids';
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { angleTo, dist } from '../../core/math';
import { healActor } from '../../sim/combat/damage';
import { alliesNear, burst, foesNear, giveEnergy, grantShield, reduceCooldowns, woundedMate } from '../../sim/combat/kit';
import { findTrait } from '../traits';
import { effect } from './build';
import { chainBolt, countHits, gate, lendAura } from './procs';

const LOW = 0.35, HIGH = 0.8, FAR = 5, PACK = 8;
/** Zeitfenster nach dem Ausweichen: 2 s ab dem Ende der Rolle */
const AFTER_DODGE = 2.4, AFTER_GUARD = 3, AFTER_KILL = 4;
const life = (a: Actor) => a.hp / a.stats.maxHp;
const more = (value: number) => 1 + value / 100, less = (value: number) => Math.max(0, 1 - value / 100);
const mighty = (a: Actor | null | undefined) => !!a && (!!a.boss || a.elite.length > 0);
/** Zeitfenster öffnen und abfragen */
const open = (w: World, a: Actor, key: string, dur: number) => { a.mem[key] = w.state.time + dur; };
const isOpen = (w: World, a: Actor, key: string) => (a.mem[key] ?? -1) >= w.state.time;
/** Heilung ohne Folgewirkungen: Sie löst keine Heileffekte aus und wächst nicht mit der Heilkraft. */
const mend = (w: World, src: Actor, t: Actor, value: number) => { healActor(w, src, t, (t.stats.maxHp * value) / 100, true); };

/** Jeder Haken sieht höchstens die Obergrenze, auch wenn eine fremde Ausrüstung mehr behauptet. */
function trait(d: EffectDef): EffectDef {
  const cap = findTrait(d.id)!.cap, out: Record<string, unknown> = { id: d.id };
  for (const [k, f] of Object.entries(d)) if (typeof f === 'function') out[k] = k === 'grants' ? (v: number) => f(Math.min(cap, Math.max(0, v))) : (c: { value: number }, ...rest: unknown[]) => f({ ...c, value: Math.min(cap, Math.max(0, c.value)) }, ...rest);
  return out as unknown as EffectDef;
}
const grant = (id: string, flag: string): EffectDef => ({ id, grants: (value) => [{ id: flag, value }] });
const afflict = (id: string, status: StatusId, dur: number): EffectDef => ({ id, onHit: ({ w, a, value, target }) => { if (w.isAlive(target) && w.rng.chance(value / 100)) w.status(target, status, dur, { src: a }); } });

// ------------------------------------------------------------ Aura für Gefährten
interface Lent { until: number; value: number; by: number }
/** Hängt allen Gefährten im Umkreis eine Aura an; von mehreren Trägern zählt der stärkste. Sie erlischt, sobald der Träger sie nicht mehr erneuert. */
function banner(id: string, hook: 'outgoing' | 'incoming'): EffectDef {
  const key = `${id}_lent`, aura: EffectDef = { id: `${id}_aura`, [hook]: ({ w, a }: { w: World; a: Actor }) => {
    const m = a.mem[key] as Lent | undefined; if (!m || m.until < w.state.time) return 1; return hook === 'outgoing' ? more(m.value) : less(m.value);
  } };
  return { id, onTick: ({ w, a, value }) => {
    if (!gate(w, a, `${id}T`, 0.25)) return; const now = w.state.time;
    for (const b of alliesNear(w, a, a.x, a.z, PACK, false)) {
      const m = b.mem[key] as Lent | undefined; if (!m || m.until < now || m.by === a.id || m.value <= value) b.mem[key] = { until: now + 0.6, value, by: a.id } satisfies Lent;
      lendAura(w, b, aura, value);
    }
  } };
}

const guarded: Pick<EffectDef, 'onBlock' | 'onParry'> = { onBlock: ({ w, a }) => open(w, a, 'trGuard', AFTER_GUARD), onParry: ({ w, a }) => open(w, a, 'trGuard', AFTER_GUARD) };

effect(...([
  // ---------------------------------------------------------- Angriff
  { id: 'tr_hunter', outgoing: ({ value, target }) => (mighty(target) ? more(value) : 1) },
  { id: 'tr_opener', outgoing: ({ a, value, target }) => { const met: Record<number, boolean> = (target.mem.trMet ??= {}); if (met[a.id]) return 1; met[a.id] = true; return more(value); } },
  { id: 'tr_mercy', outgoing: ({ value, target }) => (life(target) < LOW ? more(value) : 1) },
  { id: 'tr_pursuit', onDodge: ({ w, a }) => open(w, a, 'trDodge', AFTER_DODGE), outgoing: ({ w, a, value }) => (isOpen(w, a, 'trDodge') ? more(value) : 1) },
  { id: 'tr_riposte', ...guarded, outgoing: ({ w, a, value }) => (isOpen(w, a, 'trGuard') ? more(value) : 1) },
  { id: 'tr_bloodrush', onKill: ({ w, a }) => open(w, a, 'trKill', AFTER_KILL), outgoing: ({ w, a, value }) => (isOpen(w, a, 'trKill') ? more(value) : 1) },
  { id: 'tr_unbroken', outgoing: ({ a, value }) => (life(a) > HIGH ? more(value) : 1) },
  afflict('tr_ember', 'burn', 4), afflict('tr_rime', 'chill', 3), afflict('tr_venom', 'poison', 4), afflict('tr_gash', 'bleed', 4),
  { id: 'tr_shards', onKill: ({ w, a, value, target }) => { burst(w, a, target.x, target.z, 2.5, { amount: value / 100, element: 'physical', secondary: true, poise: 8 }, 'bursting_husk', target.id); } },
  { id: 'tr_flow', onHit: ({ w, a, value, crit }) => { if (crit && Object.keys(a.cooldowns).length && gate(w, a, 'trFlow', 2)) reduceCooldowns(a, value); } },
  { id: 'tr_breach', outgoing: ({ value, target }) => (target.action?.id === 'stagger' ? more(value) : 1) },
  { id: 'tr_arc', onHit: ({ w, a, value, crit, target }) => {
    if (!crit || isOpen(w, a, 'trArc')) return; const near = foesNear(w, a, target.x, target.z, 6, (b) => b.id !== target.id); if (!near.length) return;
    const next = near.sort((p, q) => dist(p.x, p.z, target.x, target.z) - dist(q.x, q.z, target.x, target.z) || p.id - q.id)[0]!;
    gate(w, a, 'trArc', 2); chainBolt(w, a, next, value / 100, 0);
  } },
  { id: 'tr_echo', onHit: ({ w, a, value, target, element }) => {
    if (countHits(w, a, 'trEcho') < 8) return; a.mem.trEcho = 0;
    w.emit({ type: 'fx', fx: 'echo_blade', x: target.x, z: target.z, r: 1.6, element, dir: angleTo(a.x, a.z, target.x, target.z) }); w.damage(a, target, { amount: value / 100, element, secondary: true, poise: 8 });
  } },
  // ---------------------------------------------------------- Verteidigung
  { id: 'tr_ward', onHurt: ({ w, a, value }) => { if (life(a) < LOW && w.isAlive(a) && a.hp > 0 && gate(w, a, 'trWard', 30)) grantShield(w, a, a, (a.stats.maxHp * value) / 100, 6); } },
  { id: 'tr_feast', onKill: ({ w, a, value }) => mend(w, a, a, value) },
  { id: 'tr_thorns', onBlock: ({ w, a, value, source }) => { w.damage(a, source, { amount: value / 100, element: 'physical', secondary: true, poise: 10 }); } },
  { id: 'tr_bastion', incoming: ({ value, source }) => (mighty(source) ? less(value) : 1) },
  { id: 'tr_deflect', incoming: ({ a, value, source }) => (source && dist(a.x, a.z, source.x, source.z) > FAR ? less(value) : 1) },
  { id: 'tr_respite', onEvade: ({ w, a, value }) => { if (life(a) < 1 && gate(w, a, 'trRespite', 3)) mend(w, a, a, value); } },
  { id: 'tr_brace', ...guarded, incoming: ({ w, a, value }) => (isOpen(w, a, 'trGuard') ? less(value) : 1) },
  grant('tr_draught', 'potion_power'),
  { id: 'tr_vigil', onTick: ({ w, a, value }) => { if (isOpen(w, a, 'trVigil') || !gate(w, a, 'trVigilT', 0.2) || !w.nearest(a.x, a.z, PACK, (b) => b.team !== a.team)) return; gate(w, a, 'trVigil', 25); grantShield(w, a, a, (a.stats.maxHp * value) / 100, 6); } },
  { id: 'tr_defiance', incoming: ({ a, value }) => (life(a) < LOW ? less(value) : 1) },
  // ---------------------------------------------------------- Bewegung
  grant('tr_lightfoot', 'dodge_cost'), grant('tr_stride', 'sprint_cost'),
  { id: 'tr_rush', onKill: ({ w, a, value }) => { if (gate(w, a, 'trRush', 8)) w.status(a, 'haste', value, { src: a }); } },
  { id: 'tr_burrs', onDodge: ({ w, a, value }) => { if (gate(w, a, 'trBurrs', 2)) burst(w, a, a.x, a.z, 2.5, { amount: value / 100, element: 'physical', secondary: true, poise: 8 }, 'bursting_husk'); } },
  // ---------------------------------------------------------- Ertrag
  grant('tr_gold', 'find_gold'), grant('tr_gather', 'find_matter'), grant('tr_reach', 'find_reach'),
  { id: 'tr_spark', onKill: ({ a, value }) => giveEnergy(a, value) },
  // ---------------------------------------------------------- Gefährten
  banner('tr_banner', 'outgoing'), banner('tr_aegis', 'incoming'),
  { id: 'tr_share', onKill: ({ w, a, value }) => { const t = woundedMate(w, a, 12); if (t && life(t) < 1) mend(w, a, t, value); } },
] satisfies EffectDef[]).map(trait));
