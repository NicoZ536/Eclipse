/** Verhalten der Einzelstücke mit eigenem Fundort, Teil 1: Waffen und Nebenhände, dazu die gemeinsamen Helfer. Rüstung, Schmuck und Mythisches stehen in relics2.ts. `value` = Prozentzahl aus data/legendaryIds.ts. */
import type { AbilityDef, EffectDef } from '../../contracts/defs';
import type { Element } from '../../contracts/ids';
import type { Actor, ActionState, Zone } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { dist, hypot } from '../../core/math';
import { energyOf } from '../../sim/combat/actions';
import { healActor, kill } from '../../sim/combat/damage';
import { alliesNear, away, bolt, burst, field, foesNear, giveEnergy, grantShield } from '../../sim/combat/kit';
import { wallBetween } from '../../sim/combat/shapes';
import { stacksOf } from '../../sim/combat/status';
import { effect } from './build';
import { announce, bindCharge, charge, countHits, gate, lendAura, performed, spendCharge } from './procs';

// ------------------------------------------------------------ Helfer
export const more = (value: number) => 1 + value / 100;
export const less = (value: number) => Math.max(0, 1 - value / 100);
export const life = (a: Actor) => a.hp / a.stats.maxHp;
/** Fähigkeiten im Sinn der Beschreibungen: die vier aktiven und die ultimative */
export const isSkill = (d: AbilityDef) => d.slot === 'active' || d.slot === 'ultimate';
/** Kann diese Aktion schwere Treffer landen? Leichte Schläge nur, wenn sie einen angeben. */
export const mayHeavy = (d: AbilityDef) => d.slot !== 'light' || !!d.hits?.some((h) => h.heavy);
/** Verkürzt laufende Abklingzeiten von Fähigkeiten um `sec`, auf Wunsch ohne eine davon. */
export function hasten(a: Actor, sec: number, except?: string) {
  for (const k in a.cooldowns) if (k !== except && k !== 'potion' && (a.cooldowns[k]! -= sec) <= 0) delete a.cooldowns[k];
}

/** Bindet einen Bonus an den eben begonnenen Angriff. `spendCharge` erkennt dessen Treffer, auch Geschosse und Zonen. In onCast aufrufen. */
export function arm(w: World, a: Actor, key: string, d: AbilityDef) {
  a.mem[key] = a.action ? { until: w.state.time + 2.5, at: [{ act: a.action, tags: d.tags }] } : undefined;
}
interface Bound { until: number; at: { act: ActionState; tags: string[] }[]; spent?: boolean; /** ausgezahlter Betrag */ paid?: number }
/** Zahlt mit dem ersten Treffer des gebundenen Angriffs den Vorrat `mem[bank]` aus; alle Treffer dieses Angriffs bekommen denselben Betrag. */
export function payOut(w: World, a: Actor, key: string, bank: string, tags: string[]): number {
  const c = a.mem[key] as Bound | undefined, fresh = !c?.spent; if (!c || !spendCharge(w, a, key, tags)) return 0;
  if (fresh) { c.paid = a.mem[bank] ?? 0; a.mem[bank] = 0; } return c.paid ?? 0;
}
/** Aufladung ohne Ablauf: Sie wartet auf den ersten Angriff, der trifft. */
export function chargeOnce(w: World, a: Actor, key: string) { const c = a.mem[key] as Bound | undefined; if (!c || c.spent || c.until < w.state.time) charge(w, a, key, 1e9); }
export function bindOnce(w: World, a: Actor, key: string, d: AbilityDef) { bindCharge(w, a, key, d); const c = a.mem[key] as Bound | undefined; if (c && c.at.length > 8) c.at.shift(); }

/** Sekunden, die der Held schon steht. Zählt den eigenen Weg wie die Anzeige „steht“; Geschobenwerden zählt nicht. Je Tick mindestens einmal aufrufen (onTick). */
export function stillFor(w: World, a: Actor): number {
  const m = a.mem, now = w.state.time; m.lgStillAt ??= now;
  if (m.lgStillTick !== w.state.tick) { m.lgStillTick = w.state.tick; if (hypot(a.vx, a.vz) > 0.4) m.lgStillAt = now; }
  return now - m.lgStillAt;
}
/** Dauer des laufenden Sprints in Sekunden. In onTick aufrufen. */
export function sprintFor(w: World, a: Actor, dt: number): number {
  const m = a.mem; if (m.lgRunTick !== w.state.tick) { m.lgRunTick = w.state.tick; m.lgRun = a.anim.clip === 'sprint' ? (m.lgRun ?? 0) + dt : 0; } return m.lgRun;
}
export const SPRINT = 1.5 - 1e-6;
/** In diesem Tick zurückgelegter Weg; Versetzungen setzen auch den alten Ort und zählen nicht. */
export const walked = (a: Actor) => Math.min(1, dist(a.x, a.z, a.px, a.pz));

interface Streak { id: number; n: number; tick: number; wasId: number; wasN: number }
/** Zählt Treffer hintereinander gegen dasselbe Ziel. Ein Schwung durch mehrere Gegner bricht die Serie nicht, solange er auch das Ziel trifft. Liefert die neue Zahl, sonst 0. */
export function streak(w: World, a: Actor, key: string, t: Actor): number {
  const s = (a.mem[key] ??= { id: 0, n: 0, tick: -1, wasId: 0, wasN: 0 }) as Streak, tick = w.state.tick;
  if (s.tick !== tick) { s.tick = tick; if (s.id === t.id) { s.wasId = 0; return ++s.n; } s.wasId = s.id; s.wasN = s.n; s.id = t.id; return (s.n = 1); }
  if (s.wasId !== t.id) return 0;
  s.id = t.id; s.wasId = 0; return (s.n = s.wasN + 1);
}

/** Hält höchstens `max` eigene Zonen einer Art; die älteste weicht. */
export function keepZones(a: Actor, key: string, z: Zone, max: number) { const l = (a.mem[key] ??= []) as Zone[]; l.push(z); if (l.length > max) l.shift()!.mem.done = true; }

/** Zieht alle Gegner im Umkreis zu sich und trifft sie. Bosse und Schwergewichte bleiben stehen. */
export function reelIn(w: World, a: Actor, r: number, amount: number, element: Element, fx: string, wet = 0) {
  w.emit({ type: 'fx', fx, x: a.x, z: a.z, r, element });
  for (const t of foesNear(w, a, a.x, a.z, r)) w.damage(a, t, { amount, element, secondary: true, poise: 15, knockback: -Math.max(0, dist(a.x, a.z, t.x, t.z) - 1.6), status: wet ? [{ id: 'wet', dur: wet }] : undefined });
}

interface Lent { until: number; value: number; by: number }
/** Schutz, den ein Träger anderen leiht. Er erlischt, sobald ihn niemand erneuert; von mehreren Trägern zählt der stärkste. */
export function shelter(id: string, counts: (b: Actor) => boolean = () => true) {
  const key = `${id}_lent`, aura: EffectDef = { id: `${id}_aura`, incoming: ({ w, a }) => { const m = a.mem[key] as Lent | undefined; return m && m.until >= w.state.time && counts(a) ? less(m.value) : 1; } };
  return (w: World, by: Actor, to: Actor, value: number, dur: number) => {
    const now = w.state.time, m = to.mem[key] as Lent | undefined;
    if (!m || m.until < now || m.by === by.id || m.value <= value) to.mem[key] = { until: now + dur, value, by: by.id } satisfies Lent;
    lendAura(w, to, aura, value);
  };
}

/** So lange bleiben Gegner nass */
export const WET = 5;

// ------------------------------------------------------------ Wächter
const DEBT_FULL = 0.15; // ab so viel verlorenem Leben (Anteil) ist die Schuld voll
const BARK_TIME = 5, PROMISE = 5;
const gateShelter = shelter('lg_half_gate');

effect(
  { id: 'lg_oak_oath',
    onBlock: ({ w, a, value }) => { if (gate(w, a, 'lgOak', 4)) burst(w, a, a.x, a.z, 3, { amount: value / 100, element: 'physical', secondary: true, poise: 15, status: [{ id: 'root', dur: 1 }] }, 'oak_roots'); } },
  { id: 'lg_death_knell', // zählt Angriffe, nicht Treffer
    onCast: ({ a, ability }) => { if (mayHeavy(ability)) a.mem.lgKnellArmed = true; },
    onHit: ({ w, a, value, heavy }) => {
      if (!heavy || !a.mem.lgKnellArmed) return; a.mem.lgKnellArmed = false;
      if ((a.mem.lgKnell = (a.mem.lgKnell ?? 0) + 1) < 3) return; a.mem.lgKnell = 0;
      burst(w, a, a.x, a.z, 6, { amount: value / 100, element: 'physical', secondary: true, poise: 20, status: [{ id: 'slow', dur: 3 }] }, 'death_knell');
    } },
  { id: 'lg_horizon', // auch ein Schlag ins Leere schickt die Welle los
    onCast: ({ a, ability }) => { if (ability.tags.includes('finisher')) announce(a, 'lgHorizon', ability); },
    onTick: ({ w, a, value }) => { if (performed(a, 'lgHorizon')) bolt(w, a, { look: 'crescent', element: 'physical', amount: value / 100, dir: a.action!.aim, speed: 15, range: 10, radius: 0.9, pierce: 99, poise: 10, secondary: true }); } },
  { id: 'lg_anvil_song',
    onTick: ({ w, a }) => { stillFor(w, a); },
    onCast: ({ w, a, ability }) => { if (!mayHeavy(ability)) return; if (stillFor(w, a) >= 0.5) arm(w, a, 'lgAnvil', ability); else a.mem.lgAnvil = undefined; },
    outgoing: ({ w, a, value, heavy, tags }) => (heavy && spendCharge(w, a, 'lgAnvil', tags) ? more(value) : 1) },
  { id: 'lg_long_debt',
    onHurt: ({ a, amount }) => { a.mem.lgDebt = Math.min(1, (a.mem.lgDebt ?? 0) + amount / a.stats.maxHp / DEBT_FULL); },
    onCast: ({ w, a, ability }) => { if (mayHeavy(ability)) arm(w, a, 'lgDebtHit', ability); },
    outgoing: ({ w, a, value, heavy, tags }) => (heavy ? 1 + (value / 100) * payOut(w, a, 'lgDebtHit', 'lgDebt', tags) : 1) },
  { id: 'lg_half_gate',
    onTick: ({ w, a, value }) => { if (a.guarding && gate(w, a, 'lgHalfGate', 0.1)) for (const b of alliesNear(w, a, a.x, a.z, 6, false)) gateShelter(w, a, b, value, 0.15); } },
  { id: 'lg_living_bark', // wächst in 5 s auf volle Stärke; größere Schilde bleiben unberührt
    onTick: ({ w, a, value }, dt) => {
      const full = (a.stats.maxHp * value) / 100; if (stillFor(w, a) < 0.3 || a.shield > full + 1e-6 || w.state.run.phase === 'hub') return;
      if (a.shield <= 0 && gate(w, a, 'lgBarkFx', 2)) w.emit({ type: 'fx', fx: 'living_bark', x: a.x, z: a.z, r: 1.3, element: 'poison' });
      a.shield = Math.min(full, a.shield + (full * dt) / BARK_TIME); a.mem.shieldT = Math.max(a.mem.shieldT ?? 0, 1);
    } },
  { id: 'lg_kings_promise', // Machtwort: Antwort, Schutz für alle in Reichweite und neue Fähigkeiten zugleich
    onParry: ({ w, a, value }) => {
      if (!gate(w, a, 'lgPromise', 4)) return;
      for (const k in a.cooldowns) if (k !== 'potion') a.cooldowns[k]! *= 1 - Math.min(0.9, value / 100);
      for (const b of alliesNear(w, a, a.x, a.z, PROMISE)) grantShield(w, a, b, b.stats.maxHp * 0.1, 5);
      burst(w, a, a.x, a.z, PROMISE, { amount: 2, element: 'physical', secondary: true, poise: 40 }, 'kings_promise');
    } },
);

// ------------------------------------------------------------ Schattenläufer
effect(
  { id: 'lg_needle_thread',
    onHit: ({ w, a, value, target }) => {
      if (streak(w, a, 'lgNeedle', target) < 5) return; a.mem.lgNeedle.n = 0;
      w.emit({ type: 'fx', fx: 'needle_thread', x: target.x, z: target.z, r: 1.2, element: 'physical' });
      w.damage(a, target, { amount: value / 100, element: 'physical', secondary: true, poise: 10, status: [{ id: 'bleed', dur: 4 }] });
    } },
  { id: 'lg_last_word', // entscheidend ist das Leben vor dem Treffer; Elite, Bosse und Zwischengegner sterben nicht sofort, spüren die Grenze aber auch
    outgoing: ({ a, value, target }) => {
      a.mem.lgWord = 0; if (life(target) >= value / 100 || target.defId === 'training_dummy') return 1;
      if (target.boss || target.midboss || target.elite.length) return 1.4; a.mem.lgWord = target.id; return 1;
    },
    onHit: ({ w, a, target }) => { if (a.mem.lgWord === target.id && w.isAlive(target)) kill(w, target, a); },
    onKill: ({ w, a, target }) => {
      if (a.mem.lgWord !== target.id) return; a.mem.lgWord = 0; for (const k in a.cooldowns) if (k !== 'potion' && (a.cooldowns[k]! -= 1) <= 0) delete a.cooldowns[k];
      if (gate(w, a, 'lgWordFx', 0.4)) w.emit({ type: 'fx', fx: 'last_word', x: target.x, z: target.z, r: 1.4, element: 'shadow' });
    } },
  { id: 'lg_second_moon', // erneutes Ausweichen verlängert; der Takt hängt am Helden, zwei Klingen treffen nie doppelt
    onDodge: ({ w, a, value }) => {
      const old = a.mem.lgMoon as Zone | undefined; if (old) old.mem.done = true;
      a.mem.lgMoon = field(w, a, { look: 'prey_mark', element: 'arcane', x: a.x, z: a.z, r: 2.5, life: 4, followId: a.id, onTick: (w2, z) => {
        if (z.t < z.life - 1e-6 && gate(w2, a, 'lgMoonT', 0.5)) for (const t of foesNear(w2, a, z.x, z.z, 2.5)) w2.damage(a, t, { amount: value / 100, element: 'arcane', secondary: true, poise: 4 });
      } });
    } },
  { id: 'lg_smoke_mirror',
    onEvade: ({ w, a, perfect }) => { if (perfect) { w.status(a, 'invisible', 1.5, { src: a }); charge(w, a, 'lgMirror', 4); } },
    onCast: ({ w, a, ability }) => bindCharge(w, a, 'lgMirror', ability),
    outgoing: ({ w, a, value, tags }) => (spendCharge(w, a, 'lgMirror', tags) ? more(value) : 1) },
  { id: 'lg_venom_ledger', // höchstens vier Wolken zugleich
    onKill: ({ w, a, value, target }) => { if (stacksOf(target, 'poison')) keepZones(a, 'lgClouds', field(w, a, { look: 'venom_wake', element: 'poison', x: target.x, z: target.z, r: 2.4, life: 4, every: 0.5, spec: { amount: value / 100, element: 'poison', secondary: true, poise: 0, status: [{ id: 'poison', dur: 3 }] } }), 4); } },
);

// ------------------------------------------------------------ Arkanist
const CIRCLE = 2.5, STAR_TIME = 3;
interface Star { id: number; at: number; sum: number; x: number; z: number }

effect(
  { id: 'lg_kindled_crown', // nur der jüngste Kreis brennt
    onCast: ({ w, a, ability }) => {
      if (!isSkill(ability)) return; const old = a.mem.lgCrown as Zone | undefined; if (old) old.mem.done = true;
      a.mem.lgCrown = field(w, a, { look: 'flame_circle', element: 'fire', x: a.x, z: a.z, r: CIRCLE, life: 5 });
    },
    onTick: ({ a, value }, dt) => { const z = a.mem.lgCrown as Zone | undefined; if (z && z.t < z.life && dist(a.x, a.z, z.x, z.z) <= CIRCLE) hasten(a, (dt * value) / 100); } },
  { id: 'lg_flood_staff',
    onHit: ({ w, a, value, target }) => { if (countHits(w, a, 'lgFlood') < 8) return; a.mem.lgFlood = 0; burst(w, a, target.x, target.z, 3.5, { amount: value / 100, element: 'ice', secondary: true, poise: 12, status: [{ id: 'wet', dur: WET }] }, 'water_burst'); } },
  { id: 'lg_clockwork', // zählt ausgeführte Fähigkeiten mit Energiekosten: Die ultimative kostet keine, ein Abbruch gibt sie ohnehin zurück
    onCast: ({ a, ability }) => { if (ability.slot === 'active' && ability.energy) { announce(a, 'lgClock', ability); a.mem.lgClockCost = energyOf(a, ability); a.mem.lgClockId = ability.id; } },
    onTick: ({ w, a, value }) => {
      if (!performed(a, 'lgClock') || (a.mem.lgClockN = (a.mem.lgClockN ?? 0) + 1) < 3) return; a.mem.lgClockN = 0;
      giveEnergy(a, (a.mem.lgClockCost * Math.min(100, value)) / 100); if (a.cooldowns[a.mem.lgClockId]) a.cooldowns[a.mem.lgClockId]! *= 0.5;
      w.emit({ type: 'fx', fx: 'clockwork', x: a.x, z: a.z, r: 1.2, element: 'arcane' });
    } },
  { id: 'lg_hollow_star', // ein Stern zur Zeit; stirbt sein Träger, entlädt er sich dort zur selben Zeit
    onHit: ({ w, a, target, amount }) => {
      const s = a.mem.lgStar as Star | undefined; if (s) { if (s.id === target.id) s.sum += amount; return; }
      a.mem.lgStar = { id: target.id, at: w.state.time + STAR_TIME, sum: amount, x: target.x, z: target.z } satisfies Star;
    },
    onTick: ({ w, a, value }) => {
      const s = a.mem.lgStar as Star | undefined; if (!s) return; const t = w.actor(s.id); if (w.isAlive(t)) { s.x = t.x; s.z = t.z; }
      if (w.state.time < s.at - 1e-6) return; a.mem.lgStar = undefined;
      burst(w, a, s.x, s.z, 3, { amount: (s.sum * value) / 100, flat: true, raw: true, canCrit: false, element: 'arcane', secondary: true, poise: 15 }, 'hollow_star');
    } },
  { id: 'lg_borrowed_hour',
    onCast: ({ a, ability }) => { if (ability.slot === 'ultimate') announce(a, 'lgHour', ability); },
    onTick: ({ w, a, value }, dt) => {
      if (performed(a, 'lgHour')) { a.mem.lgHourT = w.state.time + 6; w.emit({ type: 'fx', fx: 'borrowed_hour', x: a.x, z: a.z, r: 2, element: 'arcane' }); }
      if ((a.mem.lgHourT ?? -1) > w.state.time) hasten(a, (dt * value) / 100, a.setup?.ultimate);
    } },
);

// ------------------------------------------------------------ Seelenrufer
effect(
  { id: 'lg_ferryman',
    onHeal: ({ w, a, value }) => {
      if ((a.mem.lgFerry ?? -1) >= w.state.time) return;
      const t = w.nearest(a.x, a.z, 9, (b) => b.team !== a.team && !wallBetween(w, a.x, a.z, b.x, b.z)); if (!t) return;
      gate(w, a, 'lgFerry', 1); w.emit({ type: 'fx', fx: 'ferryman', x: a.x, z: a.z, x2: t.x, z2: t.z, r: 1, element: 'spirit' }); w.damage(a, t, { amount: value / 100, element: 'spirit', secondary: true, poise: 8 });
    } },
  { id: 'lg_ancestor_drum', // gleich, ob die Zeit abläuft oder ein Gegner ihn vertreibt
    onTick: ({ w, a, value }) => {
      const l = w.state.actors;
      for (let i = 0, n = l.length; i < n; i++) {
        const s = l[i]!; if (s.kind !== 'summon' || !s.dead || s.ownerId !== a.id || s.mem.lgDrummed) continue; s.mem.lgDrummed = true;
        burst(w, a, s.x, s.z, 3, { amount: value / 100, element: 'spirit', secondary: true, poise: 10 }, gate(w, a, 'lgDrumFx', 0.4) ? 'ancestor_drum' : undefined);
      }
    } },
  { id: 'lg_unwritten_name',
    onKill: ({ w, a, value }) => { if ((a.mem.lgNames = (a.mem.lgNames ?? 0) + 1) < 8) return; a.mem.lgNames = 0; burst(w, a, a.x, a.z, 8, { amount: value / 100, element: 'shadow', secondary: true, poise: 40 }, 'unwritten_name'); } },
  { id: 'lg_name_lantern', // hilft dem am schwersten Verletzten
    onTick: ({ w, a, value }) => {
      if ((a.mem.lgLantern ?? -1) >= w.state.time) return; let t: Actor | null = null; const l = w.heroes;
      for (let i = 0; i < l.length; i++) { const h = l[i]!; if (w.isAlive(h) && !away(w, h) && life(h) < (t ? life(t) : 0.35) && dist(a.x, a.z, h.x, h.z) <= 12) t = h; }
      if (!t) return; gate(w, a, 'lgLantern', 20); healActor(w, a, t, (t.stats.maxHp * value) / 100, true); w.emit({ type: 'fx', fx: 'name_lantern', x: t.x, z: t.z, r: 1.6, element: 'spirit' });
    } },
);
