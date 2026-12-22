/** Effektmodule der Schattenläufer-Talente. */
import { SPARE } from '../abilities/shade';
import { healActor, isBehind } from '../../sim/combat/damage';
import { giveEnergy, readyStrike, reduceCooldowns } from '../../sim/combat/kit';
import { stacksOf } from '../../sim/combat/status';
import { effect, flags } from './build';

// Von den Fähigkeiten selbst abgefragt
flags(
  's_blades_more', // Todesklingen: zusätzliche Hiebe (Anzahl)
  's_verdict', // Vollstreckung als Schneise
  's_venomblades', // Todesklingen vergiften statt zu bluten
  's_fan_more', // Giftfächer: zusätzliche Dolche (Anzahl)
  's_snare_poison', // Schattenfalle: Giftstapel (Anzahl)
  's_mist_dur', // Nebeltritt: Sekunden länger
  's_image', // Nebeltritt lässt ein Schattenbild zurück
  's_charges', // Schattenstoß mit zwei Ladungen
);

// ------------------------------------------------------------ Klinge
effect(
  { id: 's_back', outgoing: ({ a, target, value }) => (isBehind(a, target) ? 1 + value / 100 : 1) },
  { id: 's_prey_crit', crit: ({ w, target, value }) => (w.has(target, 'mark') ? value / 100 : 0) },
  { id: 's_rite', onSynergy: ({ w, a, id, value }) => { if (id === 'pincer' || id === 'blood_rite') readyStrike(w, a, value); } },
  // Schlüssel: höchstens fünf Verkürzungen je Sekunde
  { id: 's_flow', onHit: ({ w, a, crit, value }) => {
    if (!crit) return;
    const now = w.state.time; let s = a.mem.sFlow as { from: number; n: number } | undefined;
    if (!s || now - s.from >= 1) s = a.mem.sFlow = { from: now, n: 0 };
    if (s.n++ < 5) reduceCooldowns(a, value);
  } },
);

// ------------------------------------------------------------ Gift
const PLAGUE = { stacks: 8, r: 3, amount: 3, splash: 1 };
effect(
  { id: 's_touch', onHit: ({ w, a, target, tags, value }) => { if (tags.includes('light') && w.rng.chance(value / 100)) w.status(target, 'poison', 5, { src: a }); } },
  { id: 's_leech', onHit: ({ w, a, target, amount, value }) => { if (w.has(target, 'poison')) healActor(w, a, a, (amount * value) / 100, true); } },
  { id: 's_spread', onKill: ({ w, a, target, value }) => {
    const n = Math.ceil((stacksOf(target, 'poison') * value) / 100); if (!n) return;
    for (const b of w.query(target.x, target.z, 5, (x) => x.team !== a.team && x.id !== target.id)) {
      w.emit({ type: 'fx', fx: 'poison_leap', x: target.x, z: target.z, x2: b.x, z2: b.z, r: 1, element: 'poison' }); w.status(b, 'poison', 6, { src: a, stacks: n });
    }
  } },
  { id: 's_spark', onSynergy: ({ w, a, id, target, value }) => { if (id === 'toxic_blast') w.status(target, 'poison', 6, { src: a, stacks: value }); } },
  // Schlüssel: volles Gift bricht aus. Entfernt wird es erst danach, damit ein Todesstoß es noch weitergeben kann.
  { id: 's_plague',
    onTick: ({ w, a }) => {
      for (const t of w.state.actors) {
        if (t.team === a.team || t.dead || !t.statuses.some((s) => s.id === 'poison' && s.srcId === a.id && s.stacks >= PLAGUE.stacks)) continue;
        w.emit({ type: 'fx', fx: 'plague_burst', x: t.x, z: t.z, r: PLAGUE.r, element: 'poison' }); w.emit({ type: 'shake', x: t.x, z: t.z, power: 0.3 });
        const spec = { element: 'poison', secondary: true, tags: ['aoe', 'poison'], x: t.x, z: t.z } as const, near = w.query(t.x, t.z, PLAGUE.r, (b) => b.team !== a.team && b.id !== t.id);
        w.damage(a, t, { ...spec, tags: [...spec.tags], amount: PLAGUE.amount, poise: 30 });
        for (const b of near) w.damage(a, b, { ...spec, tags: [...spec.tags], amount: PLAGUE.splash, poise: 12 });
        w.clearStatus(t, 'poison');
      }
    },
    incoming: ({ w, source, value }) => (source && w.has(source, 'poison') ? 1 - value / 100 : 1) },
);

// ------------------------------------------------------------ Nebel
effect(
  { id: 's_instinct', onEvade: ({ w, a, perfect, value }) => { if (perfect) w.status(a, 'empower', value, { src: a }); } },
  { id: 's_kill_step', onKill: ({ a, value }) => { reduceCooldowns(a, value, 'shadowstrike'); reduceCooldowns(a, value, SPARE); } },
  { id: 's_kill_energy', onKill: ({ a, value }) => giveEnergy(a, value) },
  { id: 's_mist_rush', onSynergy: ({ a, id, value }) => { if (id === 'shadowburn' || id === 'mist_reaping') reduceCooldowns(a, value, 'miststep'); } },
  // Schlüssel: Hinterhalt aus der Rolle, höchstens alle 4 s
  { id: 's_ambush', onDodge: ({ w, a, value }) => {
    if ((a.mem.sAmbush ?? 0) > w.state.time) return;
    a.mem.sAmbush = w.state.time + 4; readyStrike(w, a, value); w.emit({ type: 'fx', fx: 'ambush_ready', x: a.x, z: a.z, r: 1.2, element: 'shadow' });
  } },
);
