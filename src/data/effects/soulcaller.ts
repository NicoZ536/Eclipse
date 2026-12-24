/** Effektmodule des Seelenrufers (Präfix c_). */
import type { EffectCtx, EffectDef } from '../../contracts/defs';
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { healActor } from '../../sim/combat/damage';
import { effectsOf, fv } from '../../sim/combat/effects';
import { burst, callSpirit, reduceCooldowns, spiritsOf, foesNear } from '../../sim/combat/kit';
import { effect, flags } from './build';
import { gate } from './procs';

// Kennwerte, die die Fähigkeiten selbst abfragen
flags(
  'c_twin_guard', // zusätzliche Geisterwächter bzw. Seelen je Schar (Anzahl)
  'c_swarm', // Geisterwächter kommt als Schar
  'c_spark_gift', 'c_spark_gift_ally', // zusätzliche Energie des Seelenfunkens
  'c_spark_mend', // Seelenfunke heilt (Prozent des Lebens)
  'c_overflow', // Überheilung wird Schild (Prozent)
  'c_return_leap', // zweites Ziel der Lebensrückgabe (Prozent der Menge)
  'c_well_might', // Seelenbrunnen ermächtigt (Nachwirkung in Sekunden)
  'c_bind_depth', // Seelenbindung teilt mehr (Prozentpunkte)
  'c_bind_chain', // Seelenbindung verkettet drei Gegner
  'c_storm_bind', // Seelenbindung elektrisiert
  'c_lament_round', // Klagelied rundum
  'c_grasp_more', // weitere Schläge des Griffs der Gräber (Anzahl)
);

/** Hängt einem Akteur ohne eigene Effekte (Geist, Gegner) ein Modul an, höchstens einmal. */
function attach(w: World, t: Actor, def: EffectDef, value: number) {
  const list = effectsOf(w, t), cur = list.find((e) => e.def === def); if (cur) return cur;
  const e = { def, value }; list.push(e); return e;
}
const cursed = (w: World, t: Actor) => w.has(t, 'curse') && w.has(t, 'weaken');

// ------------------------------------------------------------ Rufer
const MAX_SPIRITS = 8, CHOIR = 3;
const choirSings = (w: World, a: Actor) => spiritsOf(w, a).length >= CHOIR;
/** Anteil des Chors, der an den Geistern hängt: Element des Rufers und Heilung. */
const choirVoice: EffectDef = {
  id: 'c_choir_voice',
  onHit: ({ w, a, target, amount }) => {
    const o = w.actor(a.ownerId); if (!w.isAlive(o) || !fv(o, 'c_choir') || !choirSings(w, o)) return;
    w.damage(a, target, { amount: amount * 0.15, flat: true, raw: true, element: o.mem.c_choirEl ?? 'spirit', secondary: true, canCrit: false, poise: 0 });
    healActor(w, a, o, o.stats.maxHp * 0.005, true);
  },
};
effect(
  { id: 'c_reap', onKill: ({ w, a, value, target }) => { if (spiritsOf(w, a).length < MAX_SPIRITS && w.rng.chance(value / 100)) callSpirit(w, a, 'lost_soul', target.x, target.z, { life: 10 }); } },
  // Vergangene Geister bleiben noch 3 s in der Welt; jeder zerbirst genau einmal.
  { id: 'c_last_breath', onTick: ({ w, a, value }) => {
    for (const s of [...w.state.actors]) if (s.kind === 'summon' && s.dead && s.ownerId === a.id && !s.mem.c_burst) {
      s.mem.c_burst = true; burst(w, a, s.x, s.z, 3, { amount: value / 100, element: 'spirit', secondary: true, knockback: 0.4, poise: 12 }, 'last_breath');
    }
  } },
  { id: 'c_harvest_soul', onSynergy: ({ w, a, id, target }) => { if (id === 'soul_harvest' && spiritsOf(w, a).length < MAX_SPIRITS) callSpirit(w, a, 'lost_soul', target.x, target.z, { life: 8 }); } },
  { id: 'c_choir',
    onTick: ({ w, a, value }) => {
      const spirits = spiritsOf(w, a), sings = spirits.length >= CHOIR; for (const s of spirits) attach(w, s, choirVoice, value);
      if (sings && !a.mem.c_sings) w.emit({ type: 'fx', fx: 'soul_choir', x: a.x, z: a.z, r: 2.4, element: 'spirit' });
      a.mem.c_sings = sings;
    },
    outgoing: ({ w, a, value }) => (choirSings(w, a) ? 1 + value / 100 : 1),
    onHit: ({ a, element }) => { a.mem.c_choirEl = element; } },
);

// ------------------------------------------------------------ Hüter
effect(
  // Gesperrt, weil Flächenmagie die Aufladung an jedem Gegner einzeln auslöst.
  { id: 'c_covenant', onSynergy: ({ w, a, value, id }) => { if ((id === 'charged_bulwark' || id === 'blood_rite') && gate(w, a, 'cCovenant', 2)) reduceCooldowns(a, value); } },
  { id: 'c_benediction', onHeal: ({ w, a, target, amount }) => {
    if (amount <= target.stats.maxHp * 0.1 || (target.mem.c_blessed ?? 0) > w.state.time) return;
    target.mem.c_blessed = w.state.time + 8;
    w.status(target, 'empower', 4, { src: a }); w.status(target, 'haste', 4, { src: a });
    w.emit({ type: 'fx', fx: 'benediction', x: target.x, z: target.z, r: 1.6, element: 'spirit' });
  } },
);

// ------------------------------------------------------------ Fluch
/** Hängt am Gegner, damit auch der Partner und Geister profitieren. `value` = ID des Rufers. */
const verdict: EffectDef = {
  id: 'c_verdict_mark',
  incoming: ({ w, a, value, source }) => (source?.team === 'heroes' && cursed(w, a) ? 1 + fv(w.actor(value), 'c_verdict') / 100 : 1),
};
effect(
  { id: 'c_torment', outgoing: ({ w, target, value }) => (w.has(target, 'curse') || w.has(target, 'weaken') ? 1 + value / 100 : 1) },
  { id: 'c_contagion', onKill: ({ w, a, target, value }) => {
    if (!w.has(target, 'curse')) return;
    const near = foesNear(w, a, target.x, target.z, 6, (b) => b.id !== target.id && !w.has(b, 'curse')).slice(0, 2);
    for (const t of near) {
      w.emit({ type: 'fx', fx: 'curse_leap', x: target.x, z: target.z, x2: t.x, z2: t.z, r: 1, element: 'shadow' });
      w.damage(a, t, { amount: value / 100, element: 'shadow', secondary: true, poise: 8, x: target.x, z: target.z, status: [{ id: 'curse', dur: 5 }] });
    }
  } },
  { id: 'c_verdict', onTick: ({ w, a }: EffectCtx) => { for (const t of w.state.actors) if (t.team === 'foes' && !t.dead && t.statuses.length > 1 && cursed(w, t)) {
    const m = attach(w, t, verdict, a.id); if (fv(w.actor(m.value), 'c_verdict') < fv(a, 'c_verdict')) m.value = a.id; // von mehreren Rufern zählt der stärkste, auch wenn der erste ging
  } } },
);
