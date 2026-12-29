/** Verhalten der Segen (Präfix b_). Reine Werte kommen aus stats.ts; Zahlen und Texte stehen in data/boons.ts. */
import { isBehind } from '../../sim/combat/damage';
import { bolt, burst, callSpirit, field, giveEnergy, grantShield, partnerOf, reduceCooldowns, spiritsOf, foesNear } from '../../sim/combat/kit';
import type { Actor } from '../../contracts/sim';
import { angleTo, dist2, hypot } from '../../core/math';
import { effect } from './build';
import { announce, bindCharge, chainBolt, charge, countHits, gate, partnerNear, performed, spendCharge } from './procs';

const CLOSE = 8;
const frozen = (t: Actor) => (t.boss || t.midboss ? 'chill' : 'freeze');

effect(
  // ---------------------------------------------------------- Allgemein
  { id: 'b_ember_touch', onHit: ({ w, a, value, target, tags }) => { if (tags.includes('light') && w.rng.chance(value / 100)) w.status(target, 'burn', 4, { src: a }); } },
  { id: 'b_stone_calm',
    onTick: ({ w, a }, dt) => {
      const was = a.mem.bCalm ?? 0; a.mem.bCalm = hypot(a.intent.mx, a.intent.mz) < 0.1 && a.action?.id !== 'dodge' ? was + dt : 0;
      if (was >= 1 || a.mem.bCalm < 1) return;
      // Steinkreis zu Füßen zeigt, solange der Schutz gilt.
      field(w, a, { look: 'stone_calm', element: 'physical', x: a.x, z: a.z, r: 1.1, life: 3600, followId: a.id, onTick: (_w, z) => { if (a.downed) a.mem.bCalm = 0; if (a.mem.bCalm < 1) z.mem.done = true; } });
    },
    incoming: ({ a, value }) => ((a.mem.bCalm ?? 0) >= 1 ? 1 - value / 100 : 1) },
  { id: 'b_gathered_force',
    onCast: ({ w, a, ability }) => { if (ability.slot === 'active') charge(w, a, 'bForce', 6); else if (ability.slot === 'heavy') bindCharge(w, a, 'bForce', ability); },
    outgoing: ({ w, a, value, tags }) => (tags.includes('heavy') && spendCharge(w, a, 'bForce', tags) ? 1 + value / 100 : 1) },
  { id: 'b_crimson_ebb', onHit: ({ w, a, value, amount }) => { if (a.hp < a.stats.maxHp * 0.4) w.heal(null, a, (amount * value) / 100); } },
  { id: 'b_frost_trail',
    onDodge: ({ w, a, value }) => { field(w, a, { look: 'frost_trail', element: 'ice', x: a.x, z: a.z, r: 2.4, life: 3, every: 1, tags: ['frost'], spec: { amount: value / 100, element: 'ice', secondary: true, poise: 3, status: [{ id: 'chill', dur: 2.5 }] } }); } },
  { id: 'b_venom_wake',
    onDodge: ({ w, a, value }) => { field(w, a, { look: 'venom_wake', element: 'poison', x: a.x, z: a.z, r: 2.4, life: 4, every: 1, spec: { amount: 0.1, element: 'poison', secondary: true, poise: 2, status: [{ id: 'poison', dur: 5, stacks: value }] } }); } },
  { id: 'b_close_ranks', outgoing: ({ w, a, value }) => (partnerNear(w, a, CLOSE) ? 1 + value / 100 : 1) },
  { id: 'b_close_ranks_guard', incoming: ({ w, a, value }) => (partnerNear(w, a, CLOSE) ? 1 - value / 100 : 1) },
  { id: 'b_moon_ward', // erster Schild mit Kampfbeginn, dann alle 12 s
    onTick: ({ w, a, value }) => { if ((a.mem.bMoon ?? -1) < w.state.time && w.nearest(a.x, a.z, 12, (b) => b.team !== a.team) && gate(w, a, 'bMoon', 12)) grantShield(w, a, a, (a.stats.maxHp * value) / 100, 6); } },
  { id: 'b_storm_tally',
    onHit: ({ w, a, value, target }) => {
      if (countHits(w, a, 'bStorm') >= 6 && gate(w, a, 'bStormT', 1.5)) { a.mem.bStorm = 0; chainBolt(w, a, target, value / 100, 2); }
    } },
  { id: 'b_bursting_husks', onKill: ({ w, a, value, target }) => { burst(w, a, target.x, target.z, 3, { amount: value / 100, element: 'shadow', secondary: true, knockback: 0.4, poise: 14 }, 'bursting_husk', target.id); } },
  // Sperrzeit, sonst hielte schnelles Parieren zusammen mit Abklingzeitverkürzung alle Fähigkeiten dauerhaft bereit.
  { id: 'b_perfect_moment',
    onEvade: ({ w, a, value, perfect }) => { if (perfect && gate(w, a, 'bMoment', 4)) reduceCooldowns(a, value); },
    onParry: ({ w, a, value }) => { if (gate(w, a, 'bMoment', 4)) reduceCooldowns(a, value); } },
  { id: 'b_accord',
    onSynergy: ({ w, a, value, mateId }) => {
      if (!gate(w, a, 'bAccord', 1)) return;
      // Liegt der Beteiligte am Boden, geht die Heilung an den nächsten Gefährten.
      const mate = w.actor(mateId ?? 0), b = w.isAlive(mate) ? mate : partnerOf(w, a); for (const h of b ? [a, b] : [a]) w.heal(null, h, (h.stats.maxHp * value) / 100);
    } },
  { id: 'b_black_sun', onCast: ({ a, ability }) => { if (ability.slot === 'ultimate') announce(a, 'bSun', ability); }, onTick: ({ w, a, value }) => { if (performed(a, 'bSun')) w.status(a, 'empower', value, { src: a }); } },
  { id: 'b_last_ember',
    onLethal: ({ w, a, value }) => {
      if (a.mem.bEmber) return false;
      a.mem.bEmber = true; a.hp = (a.stats.maxHp * value) / 100; w.status(a, 'invulnerable', 1.5, { src: a });
      w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.6 }); w.toast(a.id, 'Der Segen „Die letzte Glut“ hat dich vor dem Tod gerettet!', 'epic');
      burst(w, a, a.x, a.z, 5, { amount: 2, element: 'fire', secondary: true, heavy: true, knockback: 2, poise: 60 }, 'last_ember');
      return true;
    } },
  { id: 'b_dusk_harvest', onKill: ({ a, value }) => giveEnergy(a, value) },

  // ---------------------------------------------------------- Wächter
  { id: 'b_iron_answer', onParry: ({ w, a, value }) => { w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.4 }); burst(w, a, a.x, a.z, 3.5, { amount: value / 100, element: 'physical', heavy: true, secondary: true, knockback: 1.4, poise: 40 }, 'iron_answer'); } },
  { id: 'b_unbowed',
    onCast: ({ a, ability }) => { if (ability.id === 'unyielding' || ability.id === 'challenge') announce(a, 'bUnbowed', ability); },
    onTick: ({ w, a, value }) => { if (performed(a, 'bUnbowed')) grantShield(w, a, a, (a.stats.maxHp * value) / 100, 6); } },
  // ---------------------------------------------------------- Schattenläufer
  { id: 'b_night_venom', onHit: ({ w, a, value, target }) => { if (isBehind(a, target) && w.rng.chance(value / 100)) w.status(target, 'poison', 4, { src: a }); } },
  { id: 'b_mist_dancer', onEvade: ({ w, a, value, perfect }) => { if (!perfect) return; w.status(a, 'invisible', value, { src: a }); delete a.cooldowns.miststep; } },
  { id: 'b_twin_shades', // zählt nur eigene Bilder, andere Schattenbilder bleiben unberührt
    onKill: ({ w, a, value, target }) => {
      const own = spiritsOf(w, a).filter((s) => s.mem.twin && s.mem.life > 0); if (own.length >= 2) own[0]!.mem.life = 0;
      callSpirit(w, a, 'shadow_clone', target.x, target.z, { life: 6, power: value / 100 }).mem.twin = true;
    } },
  // ---------------------------------------------------------- Arkanist
  { id: 'b_prism_tear',
    onHit: ({ w, a, value, target, element }) => {
      const last = a.mem.bPrism; a.mem.bPrism = element;
      if (last && last !== element && gate(w, a, 'bPrismT', 0.7)) burst(w, a, target.x, target.z, 2.2, { amount: value / 100, element: 'arcane', secondary: true, poise: 10 }, 'prism_tear');
    } },
  { id: 'b_deep_winter', // Bosse werden nur unterkühlt; mem.thaw = so lange wirkt die Kälte nach
    onTick: ({ w, a }) => { for (const t of w.state.actors) if (t.team !== a.team && t.statuses.length && w.has(t, frozen(t))) t.mem.thaw = w.state.time + 3; },
    outgoing: ({ w, value, target }) => (w.has(target, frozen(target)) || (target.mem.thaw ?? -1) >= w.state.time ? 1 + value / 100 : 1) },
  { id: 'b_third_verse',
    onCast: ({ a, ability }) => { if (ability.slot === 'active') announce(a, 'bVerse', ability); },
    onTick: ({ w, a, value }) => {
      if (performed(a, 'bVerse')) a.mem.bVerseN = (a.mem.bVerseN ?? 0) + 1;
      if ((a.mem.bVerseN ?? 0) < 3) return;
      const foes = foesNear(w, a, a.x, a.z, 10).sort((p, q) => dist2(p.x, p.z, a.x, a.z) - dist2(q.x, q.z, a.x, a.z) || p.id - q.id);
      if (!foes.length) return; // wartet, bis jemand zuhört
      a.mem.bVerseN = 0;
      for (let i = 0; i < 3; i++) { const t = foes[i % foes.length]!; bolt(w, a, { look: 'verse_star', element: 'arcane', amount: value / 100, dir: angleTo(a.x, a.z, t.x, t.z) + (i - 1) * 0.3, side: (i - 1) * 0.35, speed: 15, range: 14, homing: 9, targetId: t.id, secondary: true, poise: 12 }); }
    } },
  // ---------------------------------------------------------- Seelenrufer
  { id: 'b_open_gate',
    onKill: ({ w, a, value, target }) => {
      if (!w.rng.chance(value / 100)) return;
      const own = spiritsOf(w, a).filter((s) => s.mem.gate && s.mem.life > 0); if (own.length >= 5) own[0]!.mem.life = 0;
      callSpirit(w, a, 'lost_soul', target.x, target.z, { life: 12 }).mem.gate = true;
    } },
  { id: 'b_soul_tide', onHeal: ({ w, a, value, target, amount }) => { if (target.kind !== 'summon') grantShield(w, a, target, (amount * value) / 100, 6); } },
);
