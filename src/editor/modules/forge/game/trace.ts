/** Liest ab, was der Programmteil einer Fähigkeit tut: Sie läuft einmal in einem leeren Hof gegen stehende Puppen, und jeder Griff in die Welt wird notiert. */
import type { AbilityCtx, AbilityDef } from '../../../../contracts/defs';
import type { Actor, Projectile, Zone } from '../../../../contracts/sim';
import { angleDiff } from '../../../../core/math';
import { newCharacter, newProfile } from '../../../../meta/profile';
import { buildSetup } from '../../../../meta/setup';
import { BOLTS, FIELDS, toDeg, toPct, valuesOfHit } from '../../../../pack/scripting/nodes/kampf';
import type { AbilityCard } from '../../../../pack/shape/abilities';
import type { ScriptValue } from '../../../../pack/shape/scripts';
import { Swaps } from '../../../../pack/sim/forge/shelf';
import { tryCast } from '../../../../sim/combat/actions';
import type { DamageSpec } from '../../../../sim/combat/damage';
import { Abilities, Brains, Classes, Companions, Enemies } from '../../../../sim/registry';
import { World } from '../../../../sim/World';
import { arena } from '../../balance/game/fight';

const STILL = 'werkbank_steht';
export interface Step { /** s nach Beginn der Wirkung, vor null im Ausholen */ at: number; type: string; values: Record<string, ScriptValue>; text: string }
export interface Reading { steps: Step[]; /** in Worten, für Einsteiger */ words: string[]; /** was die Bausteine nicht genau abbilden */ gaps: string[] }
const r2 = (v: number) => Math.round(v * 100) / 100, de = (v: number, d = 1) => String(Math.round(v * 10 ** d) / 10 ** d).replace('.', ',');

/** Wer setzt diese Fähigkeit im Spiel ein? */
export function userOf(id: string): { kind: 'hero' | 'foe' | 'mate'; id: string } {
  const d = Abilities.get(id), like = d.like ?? id, has = (l: readonly string[]) => l.includes(id) || l.includes(like); if (d.slot === 'companion') return { kind: 'mate', id: Companions.all().find((c) => has(c.abilities))?.id ?? 'c_guardian' }; if (d.slot === 'enemy') return { kind: 'foe', id: Enemies.all().find((e) => has(e.abilities))?.id ?? 'lost' };
  return { kind: 'hero', id: d.classId ?? Classes.all().find((c) => [...c.abilities, ...c.ultimates].some((a) => a.id === id))?.id ?? 'guardian' };
}
export function readAbility(id: string): Reading {
  if (!Brains.find(STILL)) Brains.add(STILL, () => { /* steht still */ }); const d = Abilities.get(id), who = userOf(id), born = World.born, swaps = new Swaps(); World.born = null;
  /** Nur was unmittelbar aus dem Programmteil kommt, zählt; Folgen eines Treffers nicht */ let inside = false; const watched = <A extends unknown[]>(f: ((...a: A) => void) | undefined) => f && ((...a: A) => { inside = true; try { f(...a); } finally { inside = false; } });
  try {
    swaps.put(Abilities, id, { ...d, onStart: watched<[AbilityCtx]>(d.onStart), onActive: watched<[AbilityCtx]>(d.onActive), onTick: watched<[AbilityCtx, number, number]>(d.onTick), onEnd: watched<[AbilityCtx]>(d.onEnd) } as AbilityDef);
    const w = new World({ regionId: 'woods', seed: 5, difficulty: 'wanderer', buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 } }, arena('woods', 5, 16)); w.mem.spawned = { 0: true };
    const hero = w.addPlayer({ ...buildSetup(newProfile(), newCharacter('Probe', (who.kind === 'hero' ? who.id : 'guardian') as 'guardian')), ...(d.weapon ? { weapon: d.weapon } : {}) }), still = (a: Actor) => { a.mem.brain = STILL; a.stats.maxHp = a.hp = 1e7; return a; }; hero.stats.maxHp = hero.hp = 1e7;
    const foe = still(w.spawnEnemy(who.kind === 'foe' ? (who.id as 'lost') : 'lost', hero.x, hero.z - 3, { level: 1, roomId: 0 })), mate = who.kind === 'mate' ? still(w.addCompanion(hero.id, who.id as 'c_guardian', 1)) : null, a = mate ?? (who.kind === 'foe' ? foe : hero), t = who.kind === 'foe' ? hero : foe; still(w.spawnEnemy('lost', hero.x + 1.4, hero.z - 4, { level: 1, roomId: 0 }));
    a.energy = a.stats.maxEnergy = 1000; a.ult = 100; a.stats.critChance = 0; a.facing = Math.atan2(t.x - a.x, t.z - a.z); for (let i = 0; i < 3; i++) w.step(); w.drain(); a.action = null;
    const steps: Step[] = [], gaps = new Set<string>(); let start = Infinity; const note = (type: string, values: Record<string, ScriptValue>, text: string) => { const at = start === Infinity ? -0.1 : r2(w.state.time - start); if (steps.some((s) => s.type === type && s.at === at && JSON.stringify(s.values) === JSON.stringify(values))) return; steps.push({ at, type, values, text }); };
    const power = Math.max(1e-6, a.stats.power), share = (s: DamageSpec | undefined) => (s ? r2(toPct(s.flat ? s.amount / power : s.amount)) : 0), state = (s: DamageSpec | undefined): Record<string, ScriptValue> => { const x = s?.status?.[0]; return x ? { status: x.id, dur: x.dur, ...(x.stacks ? { stacks: x.stacks } : {}), ...(x.chance !== undefined ? { chance: toPct(x.chance) } : {}) } : {}; }, el = (e: string): Record<string, ScriptValue> => (e === d.element ? {} : { element: e }), aim = () => a.action?.aim ?? a.facing;
    const spawnP = w.spawnProjectile.bind(w), spawnZ = w.spawnZone.bind(w), hurt = w.damage.bind(w), status = w.status.bind(w), heal = w.heal.bind(w), foes = w.spawnEnemy.bind(w), spirit = w.spawnSummon.bind(w), aside = <T,>(f: () => T): T => { const was = inside; inside = false; try { return f(); } finally { inside = was; } };
    w.spawnProjectile = (p) => { const o: Projectile = spawnP(p), s = o.mem.spec as DamageSpec | undefined, turn = Math.round(toDeg(angleDiff(aim(), o.dir))); if (o.ownerId === a.id) { if (o.mem.onHit) gaps.add('ein Geschoss mit eigener Wirkung beim Aufprall'); note('k_bolt', { look: BOLTS.some(([b]) => b === o.look) ? o.look : 'arcane_bolt', dmg: share(s), speed: o.speed, range: r2(o.speed * o.life), size: o.radius, ...(o.pierce ? { pierce: o.pierce } : {}), ...(o.homing ? { homing: o.homing } : {}), ...(o.mem.explode ? { boom: o.mem.explode.r, boomDmg: r2(toPct(o.mem.explode.amount / (s?.flat ? power : 1))) } : {}), ...(Math.abs(turn) > 1 ? { turn } : {}), ...state(s), ...el(o.element) }, `schießt ein Geschoss mit ${de(share(s), 0)} % Schaden`); } return o; };
    w.spawnZone = (p) => { const o: Zone = spawnZ(p), s = o.mem.spec as DamageSpec | undefined, r = 'r' in o.shape ? o.shape.r : o.shape.l / 2; if (o.ownerId !== a.id) return o; if (o.shape.k !== 'circle') gaps.add('eine Fläche, die kein Kreis ist'); if (o.mem.onTick || o.mem.onArm || o.mem.onEnd || o.mem.allies) gaps.add('eine Fläche mit eigener Mechanik'); note('k_field', { look: FIELDS.some(([b]) => b === o.look) ? o.look : 'quake', where: o.followId === a.id ? 'follow' : Math.hypot(o.x - a.x, o.z - a.z) < 0.6 ? 'self' : 'aim', r: r2(r), arm: r2(o.arm), life: Math.min(120, r2(o.life)), every: Number(o.mem.every ?? 0), dmg: share(s), ...(o.mem.pull ? { pull: o.mem.pull } : {}), ...state(s), ...el(o.element) }, `legt eine Fläche von ${de(r)} m, die ${s?.amount ? `${de(share(s), 0)} % Schaden verursacht` : 'nicht verletzt'}`); return o; };
    w.damage = (src, x, s) => { if (inside && src === a && !s.dot) note('k_burst', { where: 'target', r: 1.5, dmg: share(s), ...(s.heavy ? { heavy: true } : {}), ...(s.knockback ? { push: s.knockback } : {}), ...state(s), ...el(s.element), fx: '' }, `trifft mit ${de(share(s), 0)} % Schaden`); return aside(() => hurt(src, x, s)); };
    w.status = (x, sid, dur, o) => { if (inside) note('k_boost', { whom: x === a ? 'self' : x.team === a.team ? 'allies' : 'target', status: sid, dur: r2(dur), ...(o?.stacks ? { stacks: o.stacks } : {}) }, `gibt ${x === a ? 'sich selbst' : x.team === a.team ? 'der eigenen Seite' : 'dem Ziel'} ${de(dur)} s lang „${sid}“`); return aside(() => status(x, sid, dur, o)); };
    w.heal = (src, x, v, ...rest) => { if (inside && src === a) note('k_mend', { whom: x === a ? 'self' : 'ally', heal: Math.min(100, r2((v / x.stats.maxHp) * 100)) }, `heilt ${x === a ? 'sich selbst' : 'Verbündete'}`); return aside(() => heal(src, x, v, ...rest)); };
    w.spawnEnemy = (e, x, z, o) => { note('k_call', { what: e, n: 1, max: 6, life: 0 }, `ruft ${Enemies.get(e).name}`); return foes(e, x, z, o); }; w.spawnSummon = (e, o, x, z, l) => { note('k_call', { what: e, n: 1, max: 6, life: l ?? 15 }, 'ruft einen Helfer'); return spirit(e, o, x, z, l); };
    if (!tryCast(w, a, id, t.x, t.z, t.id)) return { steps: [], words: [], gaps: ['ihre Bedingungen: Hier ließ sie sich nicht auslösen'] };
    const act = a.action as Actor['action'], begin = act?.windup ?? 0, len = begin + (act?.active ?? 0) + 0.05, from = w.state.time + begin; if (!begin) start = from; let dash: object | null = null, x0 = a.x, z0 = a.z;
    for (let i = 0; i < Math.min(900, Math.ceil(len * 60)); i++) {
      if (w.state.time + 1 / 60 >= from - 1e-6) start = Math.min(start, from); w.step(); const m = a.mem.dash as { speed: number; dur: number; h: number; dir: number } | undefined; if (m && m !== dash) { dash = m; note('k_dash', { to: Math.abs(angleDiff(aim(), m.dir)) > 2 ? 'back' : 'forward', m: r2(m.speed * m.dur), s: r2(m.dur), h: r2(m.h) }, `springt ${de(m.speed * m.dur)} m weit`); }
      const far = Math.hypot(a.x - x0, a.z - z0); if (far > 1.2 && !dash) note('k_blink', { to: 'aim', m: r2(far) }, 'versetzt sich'); x0 = a.x; z0 = a.z; w.drain(); if (steps.length > 60) { gaps.add('sehr viele Einzelschritte'); break; }
    }
    const words = [...(d.hits ?? []).map((h) => `trifft ${{ cone: 'im Kegel', rect: 'auf einer Bahn', ring: 'in einem Ring', circle: 'im Umkreis' }[h.shape.k]} mit ${de(toPct(h.damage), 0)} % Schaden`), ...steps.map((s) => s.text)].filter((x, i, l) => l.indexOf(x) === i); return { steps, words, gaps: [...gaps] };
  } finally { swaps.back(); World.born = born; }
}
/** Zerlegt eine Fähigkeit in Bausteine. Das Ergebnis ist eine Vorlage zum Weiterbauen: Was von Talenten oder der Lage abhängt, kennt sie nicht. */
export function takeApart(id: string, card: AbilityCard): { card: AbilityCard; gaps: string[] } {
  const d = Abilities.get(id), { steps, gaps } = readAbility(id), out: AbilityCard = { ...structuredClone(card), nodes: [], wires: [] }; let n = 0, col = 0; const put = (type: string, values: Record<string, ScriptValue> | undefined, x: number, y: number) => { const k = `b${++n}`; out.nodes.push({ id: k, type, x, y, ...(values && Object.keys(values).length ? { values } : {}) }); return k; }, wire = (a: string, b: string) => out.wires.push({ a, ap: 'out', b, bp: 'in' });
  const act = put('k_act', undefined, 20, 20); for (const h of d.hits ?? []) wire(act, put('k_strike', valuesOfHit(h), 290 + col++ * 260, 20)); const wait = new Map<number, string>();
  for (const s of steps.filter((x) => x.at >= -0.05)) { const at = Math.max(0, Math.round(s.at * 20) / 20); if (at <= 0.03) { wire(act, put(s.type, s.values, 290 + col++ * 260, 20)); continue; } let from = wait.get(at); if (!from) { from = put('delay', { s: at }, 290, 20 + (wait.size + 1) * 270); wire(act, from); wait.set(at, from); } wire(from, put(s.type, s.values, 560 + (n % 4) * 260, 20 + wait.size * 270)); }
  const early = steps.filter((s) => s.at < -0.05); if (early.length) { const e = put('k_start', undefined, 20, 40 + (wait.size + 1) * 270); early.slice(0, 12).forEach((s, i) => wire(e, put(s.type, s.values, 290 + i * 260, 40 + (wait.size + 1) * 270))); } return { card: out, gaps };
}
