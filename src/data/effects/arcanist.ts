/** Effektmodule der Arkanisten-Talente. Kennwerte ohne Haken fragt data/abilities/arcanist.ts ab. */
import type { ActionState, Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { Abilities } from '../../sim/registry';
import { cooldownOf, energyOf } from '../../sim/combat/actions';
import { burst, grantShield } from '../../sim/combat/kit';
import { stacksOf } from '../../sim/combat/status';
import { effect, flags } from './build';

flags(
  'a_mantle', // Flammenkreis folgt dem Arkanisten
  'a_split', // Sternenfall zerspringt in drei Meteore
  'a_nova_far', // Frostnova am Zielpunkt
  'a_nova_echo', // zweite Nova, Schaden in Prozent der ersten
  'a_lance', // ein großes Geschoss statt fünf kleiner
  'a_hungry', // Implosion des Risses: Prozent je Gegner darin
);

// ------------------------------------------------------------ Glut
/** Jeder Gegner erleidet Zündungen höchstens alle 2 s – so schaukeln sich dichte Gruppen nicht auf. */
const IGNITE_LOCK = 2, IGNITE_R = 3;
effect(
  { id: 'a_scorched', outgoing: ({ w, value, target }) => (w.has(target, 'burn') ? 1 + value / 100 : 1) },
  { id: 'a_deathfire', onKill: ({ w, a, value, target }) => {
    if (!w.has(target, 'burn')) return;
    burst(w, a, target.x, target.z, 3, { amount: value / 100, element: 'fire', secondary: true, knockback: 0.5, poise: 14, status: [{ id: 'burn', dur: 3 }] }, 'burning_death', target.id);
  } },
  { id: 'a_ignite', onHit: ({ w, a, value, target, element }) => {
    const now = w.state.time, free = (e: Actor) => (e.mem.a_ignite ?? 0) <= now;
    if (element !== 'fire' || stacksOf(target, 'burn') < 5 || !free(target)) return;
    w.emit({ type: 'fx', fx: 'ignition', x: target.x, z: target.z, r: IGNITE_R, element: 'fire' }); w.emit({ type: 'shake', x: target.x, z: target.z, power: 0.3 });
    const { x, z } = target;
    for (const e of w.query(x, z, IGNITE_R, (b) => b.team !== a.team && free(b))) { e.mem.a_ignite = now + IGNITE_LOCK; w.damage(a, e, { amount: value / 100, element: 'fire', secondary: true, knockback: 0.4, poise: 24, x, z }); }
  } },
);

// ------------------------------------------------------------ Frost
const chilled = (w: World, t: Actor) => w.has(t, 'freeze') || w.has(t, 'chill');
function freezeAround(w: World, a: Actor, t: Actor, sec: number) {
  w.emit({ type: 'fx', fx: 'frost_spread', x: t.x, z: t.z, r: 4, element: 'ice' });
  for (const e of w.query(t.x, t.z, 4, (b) => b.team !== a.team && b.id !== t.id)) w.status(e, 'freeze', sec, { src: a });
}
effect(
  { id: 'a_crit_frozen', crit: ({ w, value, target }) => (w.has(target, 'freeze') ? value / 100 : 0) },
  { id: 'a_brittle', outgoing: ({ w, value, target }) => (chilled(w, target) ? 1 + value / 100 : 1) },
  // Neue Vereisungen erkennt der Haken daran, dass der Status-Eintrag noch nicht gewertet wurde.
  { id: 'a_ice_skin', onTick: ({ w, a, value }) => {
    for (const e of w.state.actors) {
      if (e.team === a.team || e.dead || !e.statuses.length) continue;
      const s = e.statuses.find((x) => x.id === 'freeze');
      if (s && s.srcId === a.id && e.mem.a_iceSeen !== s) { e.mem.a_iceSeen = s; grantShield(w, a, a, (a.stats.maxHp * value) / 100, 5); }
    }
  } },
  { id: 'a_endless_winter',
    onSynergy: ({ w, a, value, id, target }) => { if (id === 'shatter') freezeAround(w, a, target, value); },
    onKill: ({ w, a, value, target }) => { if (w.has(target, 'freeze')) freezeAround(w, a, target, value); } },
);

// ------------------------------------------------------------ Leere
/** Energie der teuersten ausgerüsteten Fähigkeit. */
const dearest = (a: Actor) => Math.max(0, ...(a.setup?.abilities ?? []).map((id) => { const d = Abilities.find(id); return d ? energyOf(a, d) : 0; }));
effect(
  { id: 'a_shocked', outgoing: ({ w, value, target }) => (w.has(target, 'shock') ? 1 + value / 100 : 1) },
  // Zwei Ladungen: Der Phasenschritt selbst verbraucht sie, hier läuft die Aufladung der zweiten nach.
  { id: 'a_twin_step', onTick: ({ a }, dt) => {
    const m = a.mem; if (m.a_step === undefined) return;
    if (m.a_stepEmpty) { if (!a.cooldowns.phase_step) { m.a_stepEmpty = false; m.a_step = cooldownOf(a, Abilities.get('phase_step')); } return; }
    if ((m.a_step -= dt) <= 0) m.a_step = undefined;
  } },
  /*
   * Jede vierte aktive Fähigkeit ist frei und verstärkt (mem.a_surged = die verstärkte Aktion, siehe `surge` in den Fähigkeiten).
   * Damit sie auch ohne Energie gewirkt werden kann, leiht der Haken den fehlenden Betrag (mem.a_lent) und nimmt ihn beim Wirken zurück.
   * Gezählt wird erst nach dem Ausholen (mem.a_spell = noch offene Aktion): Ein Abbruch vorher zählt nicht und verbraucht die freie Fähigkeit nicht.
   */
  { id: 'a_surge',
    onTick: ({ w, a }) => {
      const m = a.mem, spell = m.a_spell as ActionState | undefined;
      if (spell && (spell.phase !== 'windup' || a.action !== spell)) {
        m.a_spell = undefined;
        if (spell.phase !== 'windup') m.a_casts = m.a_surged === spell ? 0 : (m.a_casts ?? 0) + 1;
        if (m.a_casts === 3) w.emit({ type: 'fx', fx: 'surge_ready', x: a.x, z: a.z, r: 1.6, element: 'arcane' });
      }
      const real = Math.max(0, a.energy - (m.a_lent ?? 0)), need = m.a_casts >= 3 && !m.a_spell ? Math.min(a.stats.maxEnergy, dearest(a)) : 0;
      m.a_lent = Math.max(0, need - real); a.energy = real + m.a_lent;
    },
    onCast: ({ w, a, ability }) => {
      if (ability.slot !== 'active') return;
      const m = a.mem; m.a_spell = a.action;
      if ((m.a_casts ?? 0) < 3) return;
      a.energy = Math.max(0, a.energy + (m.cost?.energy ?? 0) - (m.a_lent ?? 0));
      if (m.cost) m.cost.energy = 0; // nichts bezahlt, also auch nichts zu erstatten
      m.a_lent = 0; m.a_surged = a.action;
      w.emit({ type: 'fx', fx: 'surge_cast', x: a.x, z: a.z, r: 2.4, element: 'arcane' });
    } },
);
