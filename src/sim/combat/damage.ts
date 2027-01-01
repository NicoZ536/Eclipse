import type { Element } from '../../contracts/ids';
import type { Actor } from '../../contracts/sim';
import type { StatusApply } from '../../contracts/defs';
import type { World } from '../World';
import { Abilities, Enemies } from '../registry';
import { STATUS_MODS, statusFactor } from './status';
import { FIGHT } from '../rules';
import { angleDiff, angleTo, clamp, hypot } from '../../core/math';
import { setAction, playAnim, refundCast } from './actions';
import { runEffects, mulEffects, critBonus, preventDeath, fv } from './effects';
import { checkSynergies } from './synergies';
import { knockDown } from './downed';
import { guardCheck, guardOf, rolls } from './guard';
import { chainLightning, shadowTouch, shareSoulbind } from './elements';
import { giveEnergy, giveUlt } from './kit';
import { GIANT } from '../colliders';
import { unheard } from './unheard';

export interface DamageSpec {
  /** Koeffizient auf src.stats.power (oder absoluter Wert mit flat) */ amount: number; flat?: boolean;
  element: Element; heavy?: boolean; tags?: string[]; knockback?: number; poise?: number; status?: StatusApply[];
  /** Herkunftspunkt für Rückstoß/Blockrichtung; Standard: Position der Quelle */ x?: number; z?: number;
  dot?: boolean; canCrit?: boolean; unblockable?: boolean; /** Folgeschaden löst keine weiteren Effekte/Synergien aus */ secondary?: boolean;
  /** auslösende Fähigkeit, für `dmg_<id>`-Boni */ ability?: string;
  /** Anteil einer Seelenbindung, wird nicht erneut geteilt */ linked?: boolean;
  /** `amount` stammt aus bereits verrechnetem Schaden: Boni der Quelle nicht erneut anwenden */ raw?: boolean;
  /** Folgeimpuls einer Dauerfläche: verbraucht und beendet keinen Hinterhalt, Ausweichen verhindert ihn ohne Belohnung */ ground?: boolean;
}

/** Eigene Schadensarten des Inhaltspakets; im Spiel leer. Sie sehen aus wie ihr Element, haben aber eigene Widerstände (`resist.<art>` der Gegner) und Boni (`elem_<art>`). */ export const DAMAGE_KINDS = new Set<string>();
export const armorFactor = (armor: number, level: number) => 1 - armor / (armor + 60 + 12 * level);
/** Zeitfenster nach Beginn der Rolle, in dem ein vermiedener Treffer als perfekt gilt. */
export const PERFECT_DODGE = 0.18;

/** Bonus des ersten Treffers aus der Unsichtbarkeit, zusätzlich zum sicheren kritischen Treffer. */
const AMBUSH = 1.35;

function evade(w: World, src: Actor | null, t: Actor, ground: boolean) {
  w.emit({ type: 'miss', dstId: t.id, reason: 'dodge' });
  if (ground || t.mem.evaded === t.action) return; // je Rolle nur einmal werten
  t.mem.evaded = t.action;
  const perfect = t.action!.t <= FIGHT.perfectDodge;
  if (perfect && t.kind === 'player') {
    giveEnergy(t, 10); t.stamina = Math.min(t.stats.maxStamina, t.stamina + 14);
    w.emit({ type: 'fx', fx: 'perfect_dodge', x: t.x, z: t.z, r: 1.4, element: 'arcane' });
  }
  runEffects(w, t, 'onEvade', { source: src, perfect });
}

function parry(w: World, src: Actor, t: Actor) {
  w.emit({ type: 'parry', srcId: src.id, dstId: t.id, x: t.x, z: t.z });
  t.mem.parries = (t.mem.parries ?? 0) + 1;
  // Je Angreifer und Deckung nur einmal belohnen: Pfeilhagel und Serien sind keine Energiequelle.
  const seen: number[] = (t.mem.parried ??= []); if (seen.includes(src.id)) return;
  seen.push(src.id); damagePoise(w, src, 60);
  t.stamina = Math.min(t.stats.maxStamina, t.stamina + 15); giveEnergy(t, 12); giveUlt(t, 4);
  runEffects(w, t, 'onParry', { source: src });
}

/** Sicherer kritischer Treffer aus Vorbereitung (Riposte, Hinterhalt). Gilt für alle Ziele desselben Ticks. */
function sureStrike(w: World, src: Actor): number {
  const s = src.mem.sure as { until: number; mul: number; tick: number } | undefined;
  if (!s) return 0;
  if (s.tick >= 0 ? s.tick !== w.state.tick : s.until < w.state.time) { src.mem.sure = undefined; return 0; }
  s.tick = w.state.tick; return s.mul;
}

/** Zentrale Schadensberechnung. Gibt den tatsächlich verursachten Schaden zurück. */
export function dealDamage(w: World, src: Actor | null, t: Actor, s: DamageSpec): number {
  if (t.dead || t.downed || t.hp <= 0) return 0;
  if (w.state.run.phase === 'victory' && t.team === 'heroes') return 0; // wer schon auf dem Heimweg ist, fällt nicht mehr
  if (w.has(t, 'invulnerable')) { if (!s.dot) w.emit({ type: 'miss', dstId: t.id, reason: 'invulnerable' }); return 0; }
  if (rolls(w, t) && t.action!.phase === 'active' && !s.dot && !s.linked) { evade(w, src, t, !!s.ground); return 0; }
  const ox = s.x ?? src?.x ?? t.x, oz = s.z ?? src?.z ?? t.z;
  // Fläche genau unter den Füßen: Der Treffer gilt als von vorn, sonst entschiede die Himmelsrichtung über die Deckung.
  const dir = hypot(t.x - ox, t.z - oz) < 1e-3 ? t.facing + Math.PI : angleTo(ox, oz, t.x, t.z);
  const tags = s.tags ?? [], direct = !!src && !s.dot && !s.secondary;

  const guard = s.dot || s.unblockable || s.linked ? 'none' : guardCheck(w, t, dir);
  if (guard === 'parry' && src) { parry(w, src, t); return 0; }
  const blocked = guard !== 'none';

  // Hinterhalt: Der erste Treffer aus der Unsichtbarkeit ist sicher kritisch und enttarnt.
  const strike = direct && !s.ground;
  if (strike && w.has(src, 'invisible')) { w.clearStatus(src, 'invisible'); src.mem.sure = { until: w.state.time + 0.1, mul: Math.max(AMBUSH, sureStrike(w, src)), tick: w.state.tick }; }

  let v = s.flat ? s.amount : s.amount * (src?.stats.power ?? 10), crit = false;
  if (src && !s.dot) {
    const sure = strike ? sureStrike(w, src) : 0;
    crit = s.canCrit !== false && (sure > 0 || w.rng.chance(src.stats.critChance + critBonus(w, src, t, s.element)));
    if (crit) v *= src.stats.critDamage * (sure || 1);
    if (!s.secondary) v *= mulEffects(w, src, 'outgoing', { target: t, element: s.element, heavy: !!s.heavy, tags });
  }
  if (src && !s.raw) {
    v *= 1 + (src.stats.elem[s.element] ?? 0);
    if (s.ability) v *= 1 + fv(src, `dmg_${s.ability}`) / 100;
    if (w.has(src, 'weaken')) v *= 0.75; if (w.has(src, 'empower')) v *= 1.3; if (w.has(src, 'enrage')) v *= 1.25; if (w.has(src, 'warm')) v *= 1.12;
  }
  v *= s.element === 'physical' ? armorFactor(t.stats.armor, src?.level ?? t.level) : 1 - clamp(t.stats.resist, 0, 0.75);
  if (w.has(t, 'vulnerable')) v *= 1.25; if (w.has(t, 'dazzled')) v *= 1.3 + ((src?.mem.glare as number | undefined) ?? 0); if (w.has(t, 'mark')) v *= 1.2; if (w.has(t, 'fortify')) v *= 0.5; if (src?.mem.rivets && t.boss && w.mem.door) v *= 1 + src.mem.rivets; /* Ragnas Nieten */
  if (t.mem.calmT !== undefined) v *= 1 + unheard(w, src, t);
  if (s.element === 'lightning' && w.has(t, 'wet')) v *= 1.25;
  v *= mulEffects(w, t, 'incoming', { source: src, element: s.element, ability: s.ability, heavy: !!s.heavy, tags });
  if (STATUS_MODS.size) v *= statusFactor(t, 'taken') * (src && !s.raw ? statusFactor(src, 'dealt') : 1);
  if (DAMAGE_KINDS.size && s.ability) { const kind = Abilities.find(s.ability)?.kind; if (kind && DAMAGE_KINDS.has(kind)) v *= (1 + fv(src, `elem_${kind}`) / 100) * (1 - ((Enemies.find(t.defId)?.resist as Record<string, number> | undefined)?.[kind] ?? 0)); }
  if (blocked) {
    const g = guardOf(t);
    t.stamina -= Math.min(50, ((v * g.cost) / t.stats.maxHp) * 220 + (s.heavy ? 12 : 5) * g.effort); v *= g.leak;
    if (t.stamina <= 0) { t.stamina = 0; t.guarding = false; stagger(w, t); }
  }
  if (!s.dot) v *= w.rng.range(1 - FIGHT.spread, 1 + FIGHT.spread);
  v = Math.max(0, v);

  let shielded = false; const total = v;
  if (t.shield > 0) { const ab = Math.min(t.shield, v); t.shield -= ab; v -= ab; shielded = ab > 0; }
  if (v >= t.hp && t.setup && preventDeath(w, t, src)) return 0;
  const amount = Math.min(t.hp, v); t.hp -= amount;
  const stop = s.dot || s.secondary || blocked ? 0 : t.hp <= 0 ? 0.09 : crit && s.heavy ? 0.1 : s.heavy ? 0.075 : crit ? 0.05 : 0.02;
  w.emit({ type: 'hit', srcId: src?.id ?? 0, dstId: t.id, x: t.x, z: t.z, amount: Math.round(total), crit, element: s.element, heavy: !!s.heavy, blocked, shielded, dot: !!s.dot, dir, ...(stop ? { stop } : {}) });
  if (s.heavy && !s.dot && src?.kind === 'player') w.emit({ type: 'shake', x: t.x, z: t.z, power: crit ? 0.35 : 0.22 });

  if (src) credit(w, src, t, s, amount);

  // Vor den neuen Status prüfen: Der Treffer reagiert auf das, was schon da war.
  if (direct && !blocked) checkSynergies(w, src, t, s, amount);
  if (!s.dot && !blocked) {
    if (s.knockback) w.push(t, dir, s.knockback);
    damagePoise(w, t, (s.poise ?? (s.heavy ? 34 : 12)) * (1 + fv(src, 'poise_damage') / 100));
    for (const st of s.status ?? []) if (st.chance === undefined || w.rng.chance(st.chance)) w.status(t, st.id, st.dur, { src, stacks: st.stacks, value: st.value });
  }
  if (src && !s.dot && amount > 0 && s.element === 'lightning' && !s.secondary) chainLightning(w, src, t, amount);
  if (direct && amount > 0 && s.element === 'shadow') shadowTouch(w, src!, t);
  if (!s.linked && amount > 0) shareSoulbind(w, src, t, amount);
  if (direct && !blocked) runEffects(w, src, 'onHit', { target: t, amount, crit, heavy: !!s.heavy, element: s.element, tags });
  if (blocked && src && src !== t) runEffects(w, t, 'onBlock', { source: src });
  if (amount > 0) runEffects(w, t, 'onHurt', { source: src, amount });
  if (t.hp <= 0 && !t.dead && !t.downed) { if (t.kind === 'player' || t.kind === 'companion') knockDown(w, t); else kill(w, t, src); }
  return amount;
}

/** Ladung folgt der Schadensleistung relativ zur eigenen Kraft. Je Tick gedeckelt, damit Fläche nicht explodiert; Ultimates laden sich nicht selbst. */
const ULT_PER_TICK = 1.8;
function chargeUlt(w: World, a: Actor, v: number) {
  if (a.mem.ultTick !== w.state.tick) { a.mem.ultTick = w.state.tick; a.mem.ultGain = 0; }
  const gain = Math.min(v, ULT_PER_TICK - a.mem.ultGain); if (gain <= 0) return;
  a.mem.ultGain += gain; giveUlt(a, gain);
}
/** Statistik, Bedrohung, Lebensraub und Ultimate-Ladung. */
function credit(w: World, src: Actor, t: Actor, s: DamageSpec, amount: number) {
  const owner = ownerOf(w, src);
  if (owner.kind === 'player') w.lootOf(owner.id).damage += amount;
  if (src.team === t.team) return;
  (t.mem.threat ??= {})[src.id] = (t.mem.threat[src.id] ?? 0) + amount * (1 + fv(src, 'threat') / 100); t.mem.alert = true;
  if (!s.dot && src.stats.lifesteal > 0) healActor(w, src, src, amount * src.stats.lifesteal, true);
  if (owner.kind === 'player' && !(s.ability && Abilities.find(s.ability)?.slot === 'ultimate')) chargeUlt(w, owner, (amount / Math.max(1, owner.stats.power)) * (s.dot || s.secondary || src !== owner ? 0.25 : 0.55));
}

/** Greift `src` das Ziel von hinten an? */
export const isBehind = (src: Actor, t: Actor) => Math.abs(angleDiff(t.facing, angleTo(src.x, src.z, t.x, t.z))) < 1.05;

export function ownerOf(w: World, a: Actor): Actor { return a.ownerId && a.kind === 'summon' ? w.actor(a.ownerId) ?? a : a; }

export function kill(w: World, t: Actor, src: Actor | null) {
  if (t.dead) return;
  t.hp = 0; t.dead = true; t.deadT = 0; t.action = null; t.y = 0; t.vx = t.vz = 0; playAnim(t, 'death', 1.2);
  w.emit({ type: 'death', actorId: t.id, killerId: src?.id ?? 0, kind: t.kind, defId: t.defId, x: t.x, z: t.z, elite: t.elite.length > 0, boss: !!t.boss });
  if (!src || src.team === t.team) return;
  const o = ownerOf(w, src);
  if (o.kind === 'player') { w.lootOf(o.id).kills++; giveUlt(o, t.boss ? 0 : t.elite.length || t.midboss ? 6 : 1.5); }
  runEffects(w, o, 'onKill', { target: t });
}

/** Haltungsschaden; bei 0 taumelt das Ziel. */
export function damagePoise(w: World, t: Actor, v: number) {
  if (t.dead || t.downed || t.action?.id === 'stagger') return;
  if (t.action && t.mem.armored) v *= 0.25;
  t.poise -= v / (t.mem.steady ?? 1); t.mem.poiseT = 2.5; // Standfestigkeit nach Gruppengröße, siehe sim/party
  if (t.poise <= 0) { t.poise = t.maxPoise; stagger(w, t); return; }
  // Kurzes Zucken: nur kleine Gegner, nur außerhalb eigener Angriffe und nicht in Dauerschleife.
  if (t.kind === 'enemy' && !t.boss && !t.midboss && !t.action && t.maxPoise < 120 && v >= 5 && (t.mem.flinchT ?? 0) <= w.state.time) {
    t.mem.flinchT = w.state.time + 0.75; setAction(t, 'hit', 0, 0, 0.2, 'hit');
  }
}
export function stagger(w: World, t: Actor) {
  const d = t.boss ? 2.4 : t.midboss ? 2 : t.kind === 'player' ? 0.45 : 1.1;
  refundCast(t); setAction(t, 'stagger', 0, 0, d, 'stagger'); t.guarding = false; w.emit({ type: 'stagger', actorId: t.id });
}

/** Wie viel seines Lebens ein Gegner in einem Kampf höchstens zurückgewinnt, über alle Quellen zusammen: gewöhnlich, Elite, groß (Riesen, Zwischengegner, Bosse) */
const MEND = { foe: 1, elite: 0.6, big: 0.3 };
export const isBig = (a: Actor) => !!(a.boss || a.midboss) || a.radius >= GIANT;
/**
 * Heilung eines Gegners aus seinem Vorrat. Jede fällt schwächer aus als die davor, die Summe erreicht den Vorrat nie: Kein Kampf dauert ewig,
 * auch nicht, wenn sich Merkmale, Helfer und eigene Fähigkeiten zusammentun. Helden bleiben unberührt.
 */
export function mendable(a: Actor, v: number): number {
  if (a.team !== 'foes' || v <= 0) return v; const pool = a.stats.maxHp * (isBig(a) ? MEND.big : a.elite.length ? MEND.elite : MEND.foe), used: number = a.mem.mended ?? 0, out = Math.max(0, Math.min(v * (1 - used / pool), pool - used)); a.mem.mended = used + out; return out;
}
export function healActor(w: World, src: Actor | null, t: Actor, amount: number, secondary = false): number {
  if (t.dead || t.downed || t.hp <= 0) return 0;
  if (src && !secondary) amount *= src.stats.healPower * mulEffects(w, src, 'healing', { target: t });
  if (w.has(t, 'curse')) amount *= 0.5;
  const v = mendable(t, Math.min(amount, t.stats.maxHp - t.hp)); if (v <= 0) return 0;
  t.hp += v;
  // Kleinstheilungen (Lebensraub, Regeneration) sammeln, damit keine Ereignisflut entsteht.
  const acc = (t.mem.healAcc ?? 0) + v;
  if (!secondary || acc >= t.stats.maxHp * 0.02) { w.emit({ type: 'heal', srcId: src?.id ?? 0, dstId: t.id, amount: Math.max(1, Math.round(acc)) }); t.mem.healAcc = 0; } else t.mem.healAcc = acc;
  if (src) {
    const o = ownerOf(w, src);
    if (o.kind === 'player') { w.lootOf(o.id).healing += v; if (!secondary && src !== t) giveUlt(o, Math.min(4, (v / t.stats.maxHp) * 25)); }
    if (!secondary) runEffects(w, src, 'onHeal', { target: t, amount: v });
  }
  return v;
}
