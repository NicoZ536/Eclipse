/** Verhalten der Sets mit eigenem Fundort (Definitionen und die drei älteren Sets: data/legendaries.ts). `value` steht dort je Bonus. */
import type { EffectDef } from '../../contracts/defs';
import { angleTo } from '../../core/math';
import { healActor } from '../../sim/combat/damage';
import { fv } from '../../sim/combat/effects';
import { burst, callSpirit, field, giveUlt, spiritsOf } from '../../sim/combat/kit';
import { effect } from './build';
import { countHits, gate, partnerNear } from './procs';
import { every, fighting, within } from './relics3';
import { lightLane } from './relics4';
import { SPRINT, WET, arm, less, life, mayHeavy, more, payOut, reelIn, shelter, sprintFor, walked } from './relics';

const STONES = 5, STONE_WARD = 3, DARK_TIME = 5, DIGGERS = 6, ROAD_STEP = 60, PAIR = 6;
const addStone: NonNullable<EffectDef['onBlock']> = ({ w, a }) => {
  const n = a.mem.setStones ?? 0; if (n >= STONES) return; a.mem.setStones = n + 1;
  if (gate(w, a, 'setStoneFx', 0.5)) w.emit({ type: 'fx', fx: 'kings_gate_stone', x: a.x, z: a.z, r: 1.1, element: 'physical' });
};
/** Kommt der Treffer von einem Waffenangriff? Dessen erstes Schlagwort ist immer die Art des Angriffs. */
const byWeapon = (tags: string[]) => tags[0] === 'light' || tags[0] === 'heavy';
/** Wer das Set selbst trägt, schützt sich schon selbst: nicht doppelt. */
const pairShelter = shelter('set_back_to_back_4', (b) => !fv(b, 'set_back_to_back_4'));

effect(
  // ---------------------------------------------------------- Fährte des Weißen Hirsches
  { id: 'set_white_trail_2', stats: (s, v) => { s.moveSpeed *= more(v); }, grants: () => [{ id: 'dodge_cost', value: 20 }] },
  { id: 'set_white_trail_4', // geladen bis zum nächsten Treffer
    onTick: ({ w, a }, dt) => { if (sprintFor(w, a, dt) < SPRINT || a.mem.setHoof) return; a.mem.setHoof = true; w.emit({ type: 'fx', fx: 'charge_ready', x: a.x, z: a.z, r: 0.9, element: 'physical' }); },
    onHit: ({ w, a, value, target }) => { if (!a.mem.setHoof) return; a.mem.setHoof = false; burst(w, a, target.x, target.z, 3.5, { amount: value / 100, element: 'physical', secondary: true, poise: 25 }, 'white_trail_hoof'); w.status(a, 'haste', 3, { src: a }); } },
  // ---------------------------------------------------------- Wacht am Königstor
  { id: 'set_kings_gate_2', stats: (s, v) => { s.armor *= more(v); }, grants: () => [{ id: 'st_poise', value: 20 }] },
  { id: 'set_kings_gate_4', onBlock: addStone, onParry: addStone,
    incoming: ({ a }) => less(STONE_WARD * (a.mem.setStones ?? 0)),
    onCast: ({ w, a, ability }) => { if (mayHeavy(ability)) arm(w, a, 'setStoneHit', ability); },
    outgoing: ({ w, a, value, heavy, tags }) => (heavy ? more(value * payOut(w, a, 'setStoneHit', 'setStones', tags)) : 1) },
  // ---------------------------------------------------------- Gebete der Ertrunkenen
  { id: 'set_drowned_prayers_2', stats: (s, v) => { s.maxEnergy *= more(v); s.healPower *= more(v); } },
  { id: 'set_drowned_prayers_4', outgoing: ({ w, value, target }) => (w.has(target, 'wet') ? more(value) : 1), onHit: ({ w, a, target, tags }) => { if (!byWeapon(tags)) w.status(target, 'wet', WET, { src: a }); } },
  // ---------------------------------------------------------- Kette des Aschefürsten
  { id: 'set_ash_chain_2', stats: (s, v) => { s.elem.physical += v / 100; s.elem.fire += v / 100; } },
  { id: 'set_ash_chain_4', onHit: ({ w, a, value }) => { if (countHits(w, a, 'setChain') < 12) return; a.mem.setChain = 0; reelIn(w, a, 6, value / 100, 'physical', 'ash_chain'); } },
  // ---------------------------------------------------------- Halbe Finsternis
  { id: 'set_half_dark_2', stats: (s, v) => { s.critChance += v / 100; s.elem.shadow += 0.1; } },
  { id: 'set_half_dark_4', // in der Finsternis wird nicht gezählt
    outgoing: ({ w, a, value }) => ((a.mem.setDark ?? -1) > w.state.time ? more(value) : 1),
    onHit: ({ w, a, crit }) => {
      if (!crit || (a.mem.setDark ?? -1) > w.state.time || (a.mem.setCrits = (a.mem.setCrits ?? 0) + 1) < 5) return;
      a.mem.setCrits = 0; a.mem.setDark = w.state.time + DARK_TIME; w.status(a, 'haste', DARK_TIME, { src: a }); w.emit({ type: 'fx', fx: 'half_dark', x: a.x, z: a.z, r: 2.5, element: 'shadow' });
    } },
  // ---------------------------------------------------------- Totengräberzunft
  { id: 'set_gravediggers_2', stats: (s, v) => { s.lifesteal += v / 100; s.maxHp *= 1.06; } },
  { id: 'set_gravediggers_4', // zählt nur die eigenen Seelen, höchstens sechs
    onKill: ({ w, a, value, target }) => {
      if ((a.mem.setGraves = (a.mem.setGraves ?? 0) + 1) < 5) return; a.mem.setGraves = 0;
      const own = spiritsOf(w, a).filter((s) => s.mem.digger && s.mem.life > 0); for (let i = 0; i < own.length - (DIGGERS - 2); i++) own[i]!.mem.life = 0;
      for (const side of [-0.7, 0.7]) callSpirit(w, a, 'lost_soul', target.x + side, target.z, { life: 12, power: value / 100 }).mem.digger = true;
      w.emit({ type: 'fx', fx: 'gravediggers', x: target.x, z: target.z, r: 1.6, element: 'spirit' });
    } },
  // ---------------------------------------------------------- Straße ohne Ende
  { id: 'set_endless_road_2', grants: (v) => [{ id: 'find_gold', value: v }, { id: 'find_reach', value: 40 }] },
  { id: 'set_endless_road_4', // jede Reise ist eine neue Welt und beginnt bei null
    onTick: ({ w, a }) => { if (w.state.run.phase === 'active') a.mem.setRoad = (a.mem.setRoad ?? 0) + walked(a); },
    outgoing: ({ a, value }) => more(Math.min(value, Math.floor((a.mem.setRoad ?? 0) / ROAD_STEP))) },
  // ---------------------------------------------------------- Rücken an Rücken
  { id: 'set_back_to_back_2', stats: (s, v) => { s.maxHp *= more(v); s.resist = Math.min(0.75, s.resist + v / 100); } },
  { id: 'set_back_to_back_4',
    incoming: ({ w, a, value }) => (partnerNear(w, a, PAIR) ? less(value) : 1),
    onTick: ({ w, a, value }, dt) => { const b = partnerNear(w, a, PAIR); if (b) pairShelter(w, a, b, value, dt * 1.5); },
    onSynergy: ({ w, a }) => { if (gate(w, a, 'setPair')) giveUlt(a, 3); } },
  // ---------------------------------------------------------- Linns Schlittenfahrt
  { id: 'set_sledge_ride_2', stats: (s, v) => { s.maxHp *= more(v); s.elem.ice += 0.1; } },
  { id: 'set_sledge_ride_4', // immer nur eine Laterne; sie vertreibt auch die Kälte der Frostkrone
    onTick: ({ w, a }) => {
      if (every(w, a, 'setLampT', 12, () => fighting(w, a, 10))) a.mem.setLamp = field(w, a, { look: 'linn_lantern', element: 'fire', x: a.x, z: a.z, r: 4, arm: 0.3, life: 8, tags: ['warmth'] });
      if (life(a) < 1 && within(a, a.mem.setLamp) && gate(w, a, 'setLampHeal', 1)) healActor(w, a, a, a.stats.maxHp * 0.01, true);
    },
    outgoing: ({ a, value }) => (within(a, a.mem.setLamp) ? more(value) : 1) },
  // ---------------------------------------------------------- Die Zunft der Lampenmacher
  { id: 'set_lampwrights_2', stats: (s, v) => { s.critChance += v / 100; s.elem.fire += 0.1; } },
  { id: 'set_lampwrights_4', onTick: ({ w, a, value }) => { let t = null as ReturnType<typeof w.nearest>; if (every(w, a, 'setBeam', 8, () => !!(t = w.nearest(a.x, a.z, 10, (b) => b.team !== a.team && !!b.mem.alert)))) lightLane(w, a, a.x, a.z, angleTo(a.x, a.z, t!.x, t!.z), 10, 3, value / 100, 2, 'mirror_flash'); } },
);
