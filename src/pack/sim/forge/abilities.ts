import type { AbilityCtx, AbilityDef, HitSpec } from '../../../contracts/defs';
import type { AnimClip, ClassId, Element, WeaponType } from '../../../contracts/ids';
import type { Applier, Finding, SimHost } from '../../section';
import { type AbilitiesData, type AbilityCard, shape } from '../../shape/abilities';
import { type Flow, after, noFlow } from '../../shape/kit/flow';
import type { ScriptNode, ScriptValue } from '../../shape/scripts';
import { NODES } from '../../scripting/nodes';
import { hitOf, valuesOfHit } from '../../scripting/nodes/kampf';
import { checkFlowLinks } from './links';
import { attend, castOuts, dropFlows, fire, provideFlow } from './flow';
import { ORDER, genuine, stage } from './shelf';

type Part = 'start' | 'active' | 'tick' | 'end';
const EVENT: Record<Part, string> = { start: 'k_start', active: 'k_act', tick: 'k_pulse', end: 'k_end' }, HOOK = { start: 'onStart', active: 'onActive', tick: 'onTick', end: 'onEnd' } as const, PARTS: Part[] = ['start', 'active', 'tick', 'end'];
const valueOf = (n: ScriptNode, k: string): ScriptValue => n.values?.[k] ?? NODES.get(n.type)?.in.find((p) => p.id === k)?.value ?? '';
const valuesOf = (n: ScriptNode) => ({ ...Object.fromEntries((NODES.get(n.type)?.in ?? []).filter((p) => p.type !== 'flow').map((p) => [p.id, p.value ?? ''])), ...n.values });

/** Macht aus einer Fähigkeit des Spiels ihre Beschreibung. Was sie im Programm tut, steht als Baustein „Originalablauf“ darin: So beginnt jede angepasste Fassung mit genau demselben Verhalten. */
export function cardOf(d: AbilityDef): AbilityCard {
  const f: Flow = noFlow(); let n = 0, row = 0;
  const event = (part: Part) => { const id = `e${++n}`; f.nodes.push({ id, type: EVENT[part], x: 20, y: 20 + row * 300, ...(part === 'tick' ? { values: { every: 0.05 } } : {}) }); return id; }, put = (from: string, i: number, type: string, values: Record<string, ScriptValue>) => { const id = `b${++n}`; f.nodes.push({ id, type, x: 300 + i * 270, y: 20 + row * 300, values }); f.wires.push({ a: from, ap: 'out', b: id, bp: 'in' }); };
  for (const p of PARTS) { const hits = p === 'active' ? d.hits ?? [] : []; if (!d[HOOK[p]] && !hits.length) continue; const e = event(p); let i = 0; if (d[HOOK[p]]) put(e, i++, 'k_orig', { of: d.id, part: p }); for (const h of hits) put(e, i++, 'k_strike', valuesOfHit(h)); row++; }
  if (!f.nodes.length) event('active');
  const { id, name, desc, icon, slot, element, cooldown, windup, active, recover, anim, range, aim, tags } = d, more: Partial<AbilityCard> = {};
  for (const k of ['energy', 'stamina', 'hasted', 'move', 'lunge', 'turn', 'fan', 'unblockable', 'armored', 'dodgeCancel', 'commit', 'next', 'classId', 'weapon'] as const) if (d[k]) (more as Record<string, unknown>)[k] = d[k]; if (d.move === 0) more.move = 0;
  return { name, desc, icon, slot, element, cooldown, windup, active, recover, anim, range, aim, tags: [...tags], ...more, ...(d.telegraph !== undefined ? { warn: d.telegraph && { ...d.telegraph } } : {}), like: d.like ?? id, ...f };
}

/** Fertige Fähigkeit aus ihrer Beschreibung. `orig` = Eintrag des Spiels mit derselben Kennung, `find` liefert die Eigenheiten der Vorbilder. */
export function compile(id: string, c: AbilityCard, find: (id: string) => AbilityDef | undefined): AbilityDef {
  const like = c.like ? find(c.like) : undefined, lock = c.lock !== undefined ? () => c.lock! : like?.lock;
  const d: AbilityDef = { id, name: c.name, desc: c.desc, icon: c.icon, slot: c.slot, element: c.element as Element, cooldown: c.cooldown, windup: c.windup, active: c.active, recover: c.recover, anim: (c.anim.startsWith('own:') ? 'cast' : c.anim) as AnimClip, range: c.range, aim: c.aim, tags: [...c.tags], ...(c.energy ? { energy: c.energy } : {}), ...(c.stamina ? { stamina: c.stamina } : {}), ...(c.hasted ? { hasted: true } : {}), ...(c.move !== undefined ? { move: c.move } : {}), ...(c.lunge ? { lunge: c.lunge } : {}), ...(c.turn ? { turn: c.turn } : {}), ...(lock ? { lock } : {}), ...(c.fan ? { fan: c.fan } : {}), ...(c.unblockable ? { unblockable: true } : {}), ...(c.armored ? { armored: true } : {}), ...(c.dodgeCancel ? { dodgeCancel: true } : {}), ...(c.commit ? { commit: c.commit } : {}), ...(c.next ? { next: c.next } : {}), ...(c.classId ? { classId: c.classId as ClassId } : {}), ...(c.weapon ? { weapon: c.weapon as WeaponType } : {}), ...(c.warn !== undefined ? { telegraph: c.warn } : {}), ...(c.like && c.like !== id ? { like: c.like } : {}), ...(c.kind ? { kind: c.kind } : {}) };
  // Direkt am Ereignis hängende Treffer und Originalteile laufen auf dem Weg des Spiels, der Rest als Ablauf
  const direct = new Set<string>(), hooks: Record<Part, ((c: AbilityCtx, t: number, dt: number) => void)[]> = { start: [], active: [], tick: [], end: [] }, hits: HitSpec[] = [], follows: { node: string; hit: HitSpec }[] = [];
  for (const p of PARTS) for (const e of c.nodes.filter((n) => n.type === EVENT[p])) for (const n of after(c, e.id)) {
    const fed = c.wires.some((w) => w.b === n.id && w.bp !== 'in');
    if (n.type === 'k_orig' && !fed && !after(c, n.id).length) { const o = find(String(valueOf(n, 'of'))), part = valueOf(n, 'part') as Part, h = o?.[HOOK[part]]; if (part !== p && (part === 'tick' || p === 'tick')) continue; if (h) hooks[p].push(h as (c: AbilityCtx, t: number, dt: number) => void); direct.add(n.id); }
    else if (n.type === 'k_strike' && p === 'active' && !fed && !after(c, n.id).length) { const h = hitOf(valuesOf(n)); if (c.wires.some((w) => w.a === n.id)) follows.push({ node: n.id, hit: h }); hits.push(h); direct.add(n.id); }
  }
  if (hits.length) d.hits = hits.map((h, i) => ({ h, i })).sort((x, y) => x.h.at - y.h.at || x.i - y.i).map((x) => x.h);
  /* Was auf einen solchen Treffer folgt, beginnt im Ablauf beim Getroffenen */ const heads = new Set(follows.map((f) => f.node)), marks: string[] = Object.values(EVENT);
  const flow = follows.length || c.nodes.some((n) => !direct.has(n.id) && !marks.includes(n.type)) ? provideFlow('ability', id, c.name, { vars: c.vars, nodes: c.nodes.filter((n) => !direct.has(n.id) || heads.has(n.id)).map((n) => (heads.has(n.id) ? { id: n.id, type: 'k_struck', x: 0, y: 0 } : n)), wires: c.wires.filter((w) => !direct.has(w.b)).map((w) => (!heads.has(w.a) ? w : { ...w, ap: w.ap === 'hit' ? 'out' : 'target' })) }) : null;
  const has = (p: Part) => !!flow && c.nodes.some((e) => e.type === EVENT[p] && after(c, e.id).some((n) => !direct.has(n.id)));
  for (const { node, hit } of follows) hit.after = (x, list) => { for (const t of list) fire(x.w, flow!, 'k_struck', castOuts({ ...x, target: t }), x.a, (_e, at) => at === node); };
  /* Eigene Bewegung und eigene Klänge sagt das Ereignis der Skripte an */
  if (c.anim.startsWith('own:')) hooks.start.push((x) => x.w.emit({ type: 'script', what: 'clip', name: c.anim.slice(4), actorId: x.a.id, v: x.a.action ? x.a.action.windup + x.a.action.active + x.a.action.recover : c.windup + c.active + c.recover }));
  for (const p of ['start', 'active'] as const) { const name = c.sounds?.[p]; if (name) hooks[p].push((x) => x.w.emit({ type: 'script', what: 'sound', name, x: x.a.x, z: x.a.z })); }
  const run = (p: Part) => (x: AbilityCtx) => fire(x.w, flow!, EVENT[p], castOuts(x), x.a);
  for (const p of ['start', 'active', 'end'] as const) { const l = hooks[p], all = has(p) ? [...l, run(p)] : l; if (all.length === 1) d[HOOK[p]] = all[0] as never; else if (all.length) d[HOOK[p]] = (x: AbilityCtx) => { for (const f of all) (f as (c: AbilityCtx) => void)(x); }; }
  const pulse = has('tick') ? (x: AbilityCtx, t: number, dt: number) => fire(x.w, flow!, 'k_pulse', castOuts(x), x.a, (e) => { const every = Math.max(0.05, e.num('every')); return Math.floor(t / every + 1e-6) !== Math.floor((t - dt) / every + 1e-6) || t < dt; }) : null, ticks = pulse ? [...hooks.tick, pulse] : hooks.tick;
  if (ticks.length === 1) d.onTick = ticks[0]!; else if (ticks.length) d.onTick = (x, t, dt) => { for (const f of ticks) f(x, t, dt); };
  return d;
}

export default { shape, mount({ registry: { Abilities } }) {
  const settle = stage(ORDER.abilities);
  return {
    set(data, world) {
      const own = [...Object.keys(data.made), ...Object.keys(data.changed)].length;
      dropFlows('ability'); settle(own ? (swaps) => {
        dropFlows('ability'); const find = (id: string) => { const d = Abilities.find(id); return d && genuine(d); };
        for (const [id, c] of Object.entries(data.made)) if (!Abilities.find(id)) swaps.add(Abilities, id, compile(id, c, find)); for (const [id, c] of Object.entries(data.changed)) if (Abilities.find(id)) swaps.put(Abilities, id, compile(id, c, find));
      } : null); if (world) attend(world);
    },
    world: attend,
  };
}, verify(data, { registry: r }) {
  const out: Finding[] = [];
  for (const [id, c] of [...Object.entries(data.made), ...Object.entries(data.changed)]) {
    const say = (level: Finding['level'], text: string) => out.push({ level, text: `Fähigkeit „${c.name}“: ${text}` }); if (data.changed[id] && !r.Abilities.find(id)) say('error', 'Diese Fähigkeit gibt es im Spiel nicht mehr.'); if (c.next && !r.Abilities.find(c.next) && !data.made[c.next]) say('error', `Der nächste Schlag „${c.next}“ fehlt.`);
    if (!c.nodes.some((n) => n.type.startsWith('k_') && !Object.values(EVENT).includes(n.type)) && c.wires.length === 0) say('warn', 'Sie bewirkt noch nichts.'); if (c.slot === 'enemy' && c.windup < 0.4 && c.nodes.some((n) => n.type === 'k_strike')) say('warn', `Nur ${c.windup} s Vorwarnung: Kaum jemand kann dem ausweichen. Üblich sind mindestens 0,45 s, bei schweren Angriffen 0,8 s.`); out.push(...checkFlowLinks(c, `Fähigkeit „${c.name}“`, r));
  }
  return out;
} } satisfies Applier<AbilitiesData, SimHost>;
