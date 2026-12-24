/** Verhalten der legendären und mythischen Gegenstände. `value` = Prozentzahl aus data/legendaryIds.ts. */
import type { EffectDef } from '../../contracts/defs';
import type { Element } from '../../contracts/ids';
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { angleTo, dist } from '../../core/math';
import { armorFactor, healActor } from '../../sim/combat/damage';
import { fv, mulEffects } from '../../sim/combat/effects';
import { burst, callSpirit, field, reduceCooldowns, spiritsOf, foesNear } from '../../sim/combat/kit';
import { gaveStatus } from '../../sim/combat/status';
import { hitShape } from '../../sim/combat/shapes';
import { isGroup } from '../../sim/party';
import { effect } from './build';
import { announce, bindCharge, chainBolt, charge, countHits, gate, lendAura, partnerNear, performed, spendCharge } from './procs';

const TWIN_RANGE = 6, WATCH_LOCK = 90, HUNGER_TIME = 10, HUNGER_MAX = 5, CHOIR_MAX = 6;

// ------------------------------------------------------------ Glutschwur
/** Verbrennung springt vom Toten auf alle Gegner im Umkreis über, je Leiche nur einmal. */
function spreadBurn(w: World, a: Actor, t: Actor, stacks: number) {
  if (t.mem.lgEmberDone) return;
  t.mem.lgEmberDone = true;
  w.emit({ type: 'fx', fx: 'ember_oath', x: t.x, z: t.z, r: 5, element: 'fire' });
  for (const f of foesNear(w, a, t.x, t.z, 5)) if (f.id !== t.id) w.status(f, 'burn', 4, { src: a, stacks });
}

// ------------------------------------------------------------ Echoklinge
interface Echo { at: number; id: number; amount: number; element: Element }
/** Rechnet die Verteidigung des Ziels aus einem Treffer heraus, damit das Echo sie nicht doppelt abzieht. */
function beforeDefense(w: World, a: Actor, t: Actor, amount: number, el: Element): number {
  let k = el === 'physical' ? armorFactor(t.stats.armor, a.level) : 1 - Math.min(0.75, Math.max(0, t.stats.resist));
  if (w.has(t, 'vulnerable')) k *= 1.25; if (w.has(t, 'mark')) k *= 1.2; if (w.has(t, 'fortify')) k *= 0.5; if (el === 'lightning' && w.has(t, 'wet')) k *= 1.25;
  return amount / Math.max(0.05, k * mulEffects(w, t, 'incoming', { source: a, element: el }));
}

// ------------------------------------------------------------ Zwillingsschicksal
interface Twin { until: number; value: number; by: number }
/** Wirkt über diese Aura auch auf den Gefährten; sie erlischt, sobald der Träger sie nicht mehr erneuert. In der Gruppe stapelt sie sich nicht mit dem eigenen Amulett. */
const twinAura: EffectDef = { id: 'lg_twin_fates_aura', outgoing: ({ w, a }) => {
  const m = a.mem.lgTwin as Twin | undefined; if (!m || m.until < w.state.time) return 1;
  const own = isGroup(w) && partnerNear(w, a, TWIN_RANGE) ? fv(a, 'lg_twin_fates') : 0;
  return (1 + Math.max(own, m.value) / 100) / (1 + own / 100);
} };
/** Von mehreren Trägern zählt der stärkste. */
function lendTwin(w: World, a: Actor, b: Actor, value: number, dur: number) {
  const now = w.state.time, m = b.mem.lgTwin as Twin | undefined;
  if (!m || m.until < now || m.by === a.id || m.value <= value) b.mem.lgTwin = { until: now + dur, value, by: a.id } satisfies Twin;
  lendAura(w, b, twinAura, value);
}

effect(
  { id: 'lg_fallen_king', // eine Schockwelle je Angriff, auch wenn er mehrere Gegner oder mehrfach trifft
    onCast: ({ a, ability }) => { if (ability.slot !== 'light' || ability.hits?.some((h) => h.heavy)) a.mem.lgKing = true; },
    onHit: ({ w, a, value, target, heavy }) => {
      if (!heavy || !a.mem.lgKing) return;
      a.mem.lgKing = false; w.emit({ type: 'shake', x: target.x, z: target.z, power: 0.35 });
      burst(w, a, target.x, target.z, 3.2, { amount: value / 100, element: 'physical', secondary: true, knockback: 0.3, poise: 18 }, 'king_shockwave');
    } },
  { id: 'lg_thousand_shadows', // Schatten bleibt am Absprungort und springt dreimal im Sekundentakt den nächsten Gegner an
    onDodge: ({ w, a, value }) => { field(w, a, { look: 'shadow_echo', element: 'shadow', x: a.x, z: a.z, r: 1.6, arm: 0.35, life: 2.2,
      onTick: (w2, zone) => {
        if (zone.t < (zone.mem.next ?? 0)) return;
        zone.mem.next = zone.t + 1;
        const t = w2.nearest(zone.x, zone.z, 5, (b) => b.team !== a.team); if (!t) return;
        w2.emit({ type: 'fx', fx: 'shadow_echo_leap', x: zone.x, z: zone.z, x2: t.x, z2: t.z, r: 1.6, element: 'shadow', dir: angleTo(zone.x, zone.z, t.x, t.z) });
        zone.x = t.x; zone.z = t.z; burst(w2, a, t.x, t.z, 1.6, { amount: value / 100, element: 'shadow', secondary: true, poise: 12 }, 'shadow_echo_strike');
      } }); } },
  { id: 'lg_eclipse_eye',
    onHit: ({ w, a, value, target, element }) => {
      if (element === 'physical' || (a.mem.lgEye ?? -1) >= w.state.time || !w.rng.chance(0.2)) return;
      gate(w, a, 'lgEye', 1); burst(w, a, target.x, target.z, 2, { amount: value / 100, element: 'shadow', secondary: true, poise: 16 }, 'eclipse_eye');
    } },
  { id: 'lg_soul_anchor', healing: ({ a, value, target }) => (target.id !== a.id && target.kind !== 'summon' ? 1 + value / 100 : 1) },
  { id: 'lg_ember_oath',
    onKill: ({ w, a, target }) => { const s = target.statuses.find((x) => x.id === 'burn'); if (s) spreadBurn(w, a, target, s.stacks); },
    grants: (value) => [{ id: 'pow_burn', value }],
    onTick: (c) => {
      // Auch wenn jemand anderes das brennende Ziel tötet: Stand des letzten Ticks merken.
      const { w, a } = c, tick = w.state.tick;
      for (const t of w.state.actors) {
        if (t.team === a.team) continue;
        const m = t.mem.lgEmber as { by: number; stacks: number; tick: number } | undefined;
        if (t.dead) { if (m?.by === a.id && tick - m.tick <= 1) spreadBurn(w, a, t, m.stacks); continue; }
        const s = gaveStatus(w, t, 'burn', a.id) ? t.statuses.find((x) => x.id === 'burn') : undefined;
        if (s) t.mem.lgEmber = { by: a.id, stacks: s.stacks, tick };
      }
    } },
  { id: 'lg_winters_grip', outgoing: ({ w, value, target }) => (w.has(target, 'freeze') ? 1 + value / 100 : 1), onHit: ({ w, a, target, crit }) => { if (crit) w.status(target, 'chill', 4, { src: a, stacks: 2 }); } },
  { id: 'lg_storm_crown', // springt auf zwei weitere Gegner, je Sprung halb so stark
    onHit: ({ w, a, value, target }) => {
      if (countHits(w, a, 'lgStorm') >= 5) { a.mem.lgStorm = 0; chainBolt(w, a, target, value / 100, 2, 0.5); }
    } },
  { id: 'lg_mirror_bulwark',
    onParry: ({ w, a, value, source }) => {
      const dir = angleTo(a.x, a.z, source.x, source.z), l = Math.max(10, dist(a.x, a.z, source.x, source.z) + 1);
      w.emit({ type: 'fx', fx: 'mirror_beam', x: a.x, z: a.z, x2: a.x + Math.sin(dir) * l, z2: a.z + Math.cos(dir) * l, r: l, element: 'arcane', dir });
      for (const t of hitShape(w, a, { k: 'rect', l, w: 1.6 }, a.x, a.z, dir)) w.damage(a, t, { amount: value / 100, element: 'arcane', secondary: true, knockback: 0.8, poise: 20 });
    } },
  { id: 'lg_wanderer_boots',
    onDodge: ({ w, a }) => charge(w, a, 'lgBoots', 4),
    onCast: ({ w, a, ability }) => bindCharge(w, a, 'lgBoots', ability),
    outgoing: ({ w, a, value, tags }) => (spendCharge(w, a, 'lgBoots', tags) ? 1 + value / 100 : 1) },
  { id: 'lg_blood_moon', // stiehlt 5 % des Schadens als Leben
    outgoing: ({ a, value }) => (a.hp < a.stats.maxHp * 0.5 ? 1 + value / 100 : 1),
    onHit: ({ w, a, amount }) => { if (a.hp < a.stats.maxHp * 0.5) healActor(w, a, a, amount * 0.05, true); } },
  { id: 'lg_grave_choir', // zählt nur eigene Chorseelen, damit Beschwörungen des Seelenrufers nicht weichen
    onKill: ({ w, a, value, target }) => {
      const choir = spiritsOf(w, a).filter((s) => s.mem.choir && s.mem.life > 0); if (choir.length >= CHOIR_MAX) choir[0]!.mem.life = 0;
      callSpirit(w, a, 'lost_soul', target.x, target.z, { life: 10, power: value / 100 }).mem.choir = true;
      w.emit({ type: 'fx', fx: 'grave_choir', x: target.x, z: target.z, r: 1.4, element: 'spirit' });
    } },
  { id: 'lg_plague_thread', grants: (value) => [{ id: 'pow_poison', value }, { id: 'add_poison', value: 1 }] },
  { id: 'lg_last_watch',
    onLethal: ({ w, a, value }) => {
      if (!gate(w, a, 'lgWatch', WATCH_LOCK)) return false;
      a.hp = (a.stats.maxHp * value) / 100; w.emit({ type: 'fx', fx: 'last_watch', x: a.x, z: a.z, r: 3, element: 'spirit' });
      return true;
    } },
  { id: 'lg_twin_fates',
    outgoing: ({ w, a, value }) => (partnerNear(w, a, TWIN_RANGE) ? 1 + value / 100 : 1),
    onTick: ({ w, a, value }, dt) => { const b = partnerNear(w, a, TWIN_RANGE); if (b) lendTwin(w, a, b, value, dt * 1.5); } },
  { id: 'lg_kingbreaker', outgoing: ({ value, target }) => (target.boss || target.action?.id === 'stagger' ? 1 + value / 100 : 1) },
  { id: 'lg_hunger', // jeder Kill läuft für sich ab
    onKill: ({ w, a }) => { a.mem.lgHunger = [...((a.mem.lgHunger as number[] | undefined) ?? []), w.state.time + HUNGER_TIME].slice(-HUNGER_MAX); w.emit({ type: 'fx', fx: 'hunger', x: a.x, z: a.z, r: 1, element: 'shadow' }); },
    outgoing: ({ w, a, value }) => 1 + (((a.mem.lgHunger as number[] | undefined) ?? []).filter((t) => t > w.state.time).length * value) / 100 },
  { id: 'lg_echo_blade',
    onHit: ({ w, a, value, target, amount, element, tags }) => {
      if (tags.includes('finisher')) (a.mem.lgEcho ??= [] as Echo[]).push({ at: w.state.time + 0.25, id: target.id, amount: (beforeDefense(w, a, target, amount, element) * value) / 100, element } satisfies Echo);
    },
    onTick: ({ w, a }) => {
      const q = a.mem.lgEcho as Echo[] | undefined; if (!q?.length) return;
      a.mem.lgEcho = q.filter((e) => e.at > w.state.time + 1e-6);
      for (const e of q) {
        const t = e.at > w.state.time + 1e-6 ? undefined : w.actor(e.id); if (!w.isAlive(t)) continue;
        w.emit({ type: 'fx', fx: 'echo_blade', x: t.x, z: t.z, r: 1.6, element: e.element, dir: angleTo(a.x, a.z, t.x, t.z) });
        w.damage(a, t, { amount: e.amount, flat: true, raw: true, element: e.element, secondary: true, canCrit: false, poise: 10 });
      }
    } },
  { id: 'lg_void_heart',
    onCast: ({ a, ability }) => { if (ability.slot === 'ultimate') announce(a, 'lgVoid', ability); },
    onTick: ({ w, a, value }) => {
      const act = a.action; if (!performed(a, 'lgVoid')) return;
      field(w, a, { look: 'void_heart', element: 'arcane', x: a.x, z: a.z, r: 7, life: Math.max(1.4, act!.active + 0.8), followId: a.id, tags: ['pull'], pull: 5,
        onEnd: (w2, z) => {
          w2.emit({ type: 'shake', x: z.x, z: z.z, power: 0.7 });
          burst(w2, a, z.x, z.z, 7, { amount: value / 100, element: 'arcane', heavy: true, secondary: true, knockback: 1.2, poise: 60 }, 'void_implosion');
        } });
    } },
  { id: 'lg_unbroken_sun', synergy: ({ value }) => 1 + value / 100, onSynergy: ({ w, a }) => { if (gate(w, a, 'lgSun')) reduceCooldowns(a, 1); } },
  { id: 'lg_first_shadow',
    onEvade: ({ w, a, perfect }) => {
      if (!perfect) return;
      a.mem.lgFirst = w.state.time + 3; w.emit({ type: 'fx', fx: 'first_shadow', x: a.x, z: a.z, r: 5, element: 'shadow' });
      for (const t of foesNear(w, a, a.x, a.z, 5)) w.status(t, 'slow', 3, { src: a });
    },
    crit: ({ w, a }) => ((a.mem.lgFirst ?? -1) > w.state.time ? 1 : 0) } // „garantiert“, auch wenn der Fund unter 100 % gewürfelt ist,
);
