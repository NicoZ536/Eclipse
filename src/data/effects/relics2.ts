/** Verhalten der Einzelstücke mit eigenem Fundort, Teil 2: Rüstung, Schmuck und Mythisches. Helfer in relics.ts. */
import type { Element } from '../../contracts/ids';
import type { Actor, ActionState } from '../../contracts/sim';
import { TICK } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { angleTo, dist } from '../../core/math';
import { dodgeOf } from '../../sim/combat/actions';
import { healActor } from '../../sim/combat/damage';
import { knockDown } from '../../sim/combat/downed';
import { preventDeath } from '../../sim/combat/effects';
import { guardCheck } from '../../sim/combat/guard';
import { burst, field, foesNear, giveUlt, bolt } from '../../sim/combat/kit';
import { Statuses } from '../../sim/registry';
import { effect } from './build';
import { countHits, gate, spendCharge } from './procs';
import { SPRINT, WET, arm, bindOnce, chargeOnce, isSkill, keepZones, less, life, more, reelIn, sprintFor, stillFor, streak, walked } from './relics';

const now = (w: World) => w.state.time;
const foeNear = (w: World, a: Actor, r: number) => w.nearest(a.x, a.z, r, (b) => b.team !== a.team);

// ------------------------------------------------------------ Kopf
const JUDGE_HITS = 6, EYE = 8;
/** Sicherer kritischer Treffer ohne Ablauf (siehe `sure` in sim/combat/damage), falls kein anderer bereitliegt. */
function readyEye(w: World, a: Actor) { const s = a.mem.sure as { until: number; tick: number } | undefined; if (!s || s.until < now(w) || (s.tick >= 0 && s.tick !== w.state.tick)) a.mem.sure = { until: Infinity, mul: 1, tick: -1 }; }

effect(
  { id: 'lg_white_antlers',
    onTick: ({ w, a }, dt) => { if (sprintFor(w, a, dt) >= SPRINT) chargeOnce(w, a, 'lgAntlers'); },
    onCast: ({ w, a, ability }) => bindOnce(w, a, 'lgAntlers', ability),
    outgoing: ({ w, a, value, tags }) => (spendCharge(w, a, 'lgAntlers', tags) ? more(value) : 1) },
  { id: 'lg_judges_hood', // nach sechs Treffern voll
    outgoing: ({ a, value, target }) => { const s = a.mem.lgJudge as { id: number; n: number } | undefined; return s?.id === target.id ? more((value * Math.min(JUDGE_HITS, s.n)) / JUDGE_HITS) : 1; },
    onHit: ({ w, a, target }) => { streak(w, a, 'lgJudge', target); } },
  { id: 'lg_flood_crown', // ein Trank setzt seine kurze Sperre: Steigt sie, wurde getrunken
    onTick: ({ w, a, value }) => {
      const t = a.cooldowns.potion ?? 0, was = a.mem.lgPotion ?? t; a.mem.lgPotion = t;
      if (t > was) burst(w, a, a.x, a.z, 5, { amount: value / 100, element: 'ice', secondary: true, poise: 30, status: [{ id: 'wet', dur: WET }] }, 'water_burst');
    } },
  { id: 'lg_ashen_wreath', outgoing: ({ a, value, tags }) => (tags.includes('light') ? more(value * (1 - Math.min(1, a.energy / a.stats.maxEnergy))) : 1) },
  { id: 'lg_open_eye',
    onTick: ({ w, a }) => {
      if (!a.mem.lgOpen) { if ((a.mem.lgOpenT ?? -1) > now(w)) return; a.mem.lgOpen = true; w.emit({ type: 'fx', fx: 'open_eye', x: a.x, z: a.z, r: 0.9, element: 'arcane' }); }
      readyEye(w, a);
    },
    onHit: ({ w, a, value, target, crit }) => {
      if (!a.mem.lgOpen || !crit) return; a.mem.lgOpen = false; a.mem.lgOpenT = now(w) + EYE; if (a.mem.sure?.until === Infinity && a.mem.sure.tick < 0) a.mem.sure = undefined;
      burst(w, a, target.x, target.z, 2.5, { amount: value / 100, element: 'arcane', secondary: true, poise: 12 }, 'open_eye_strike');
    } },
);

// ------------------------------------------------------------ Brust
/** Meldet onHurt gerade Statusschaden? Der Haken sagt es nicht, das eben gemeldete Trefferereignis schon. */
function fromStatus(w: World, a: Actor): boolean { for (let i = w.events.length - 1; i >= 0; i--) { const e = w.events[i]!; if (e.type === 'hit' && e.dstId === a.id) return e.dot; } return false; }
/** Dasselbe für `incoming`, wo es noch kein Ereignis gibt: Der Takt des Status wurde unmittelbar vor seinem Schaden weitergestellt. */
function statusTick(w: World, a: Actor, element: Element): boolean {
  for (const s of a.statuses) { const d = Statuses.get(s.id); if (d.tick && !d.good && d.element === element && (a.mem.dots?.[s.id] ?? 0) - now(w) > d.tick - TICK * 0.999) return true; } return false;
}

effect(
  { id: 'lg_bramble_mail',
    onHurt: ({ w, a, value, source }) => { if (source && source.team !== a.team && dist(a.x, a.z, source.x, source.z) <= 3.5 + source.radius && !fromStatus(w, a)) w.damage(a, source, { amount: value / 100, element: 'physical', secondary: true, poise: 8 }); } },
  { id: 'lg_quiet_robe', onHurt: ({ w, a }) => { a.mem.lgQuiet = now(w); }, outgoing: ({ w, a, value }) => (now(w) - (a.mem.lgQuiet ?? -9) >= 2 ? more(value) : 1) },
  { id: 'lg_pearl_coat', // Geblocktes und Statusschaden verbrauchen die Perle nicht
    incoming: ({ w, a, value, source, element }) => {
      if ((a.mem.lgPearl ?? -1) >= now(w) || statusTick(w, a, element) || (source && a.guarding && guardCheck(w, a, angleTo(source.x, source.z, a.x, a.z)) !== 'none')) return 1;
      gate(w, a, 'lgPearl', 12); healActor(w, a, a, (a.stats.maxHp * value) / 100, true); w.emit({ type: 'fx', fx: 'pearl_coat', x: a.x, z: a.z, r: 1.4, element: 'ice' }); return 0;
    } },
  { id: 'lg_oven_heart',
    onTick: ({ w, a, value }) => {
      if (!gate(w, a, 'lgOven', 1)) return; const l = foesNear(w, a, a.x, a.z, 3); if (!l.length) return;
      w.emit({ type: 'fx', fx: 'oven_heart', x: a.x, z: a.z, r: 3, element: 'fire' }); for (const t of l) w.damage(a, t, { amount: value / 100, element: 'fire', secondary: true, poise: 0 });
    } },
  { id: 'lg_mended_sky', outgoing: ({ a, value }) => (a.shield > 0 ? more(value) : 1) },
);

// ------------------------------------------------------------ Hände
const HANDS = ['lgHands0', 'lgHands1', 'lgHands2'] as const;

effect(
  { id: 'lg_juggler', // ohne zweiten Gegner bleibt das Messer in der Hand
    onHit: ({ w, a, value, target }) => {
      if (countHits(w, a, 'lgJuggle') < 4) return; const t = foesNear(w, a, a.x, a.z, 9, (b) => b.id !== target.id).reduce<Actor | null>((p, b) => (p && dist(p.x, p.z, a.x, a.z) <= dist(b.x, b.z, a.x, a.z) ? p : b), null); if (!t) return;
      a.mem.lgJuggle = 0; bolt(w, a, { look: 'dagger', element: 'physical', amount: value / 100, dir: angleTo(a.x, a.z, t.x, t.z), speed: 20, range: 12, homing: 12, targetId: t.id, secondary: true, poise: 6 });
    } },
  { id: 'lg_root_grip', outgoing: ({ w, value, target }) => (w.has(target, 'root') ? more(value) : 1), onHit: ({ w, a, target, tags }) => { if (tags.includes('finisher')) w.status(target, 'root', 1, { src: a }); } },
  { id: 'lg_slag_hands',
    onHit: ({ w, a, value, target, heavy }) => { if (heavy && gate(w, a, 'lgSlag', 2)) field(w, a, { look: 'burning_ground', element: 'fire', x: target.x, z: target.z, r: 1.8, life: 3, every: 0.5, spec: { amount: value / 100, element: 'fire', secondary: true, poise: 0 } }); } },
  { id: 'lg_borrowed_hands',
    onCast: ({ w, a, ability }) => {
      if (isSkill(ability)) { a.mem.lgHands = 3; return; } if (ability.slot !== 'light') return;
      for (const k of HANDS) if (a.mem[k]?.at[0]?.tags === ability.tags) a.mem[k] = undefined; // derselbe Schlag noch einmal ist ein neuer Angriff
      if (a.mem.lgHands > 0) arm(w, a, HANDS[--a.mem.lgHands as 0 | 1 | 2], ability);
    },
    outgoing: ({ w, a, value, tags }) => (tags.includes('light') && (spendCharge(w, a, HANDS[0], tags) || spendCharge(w, a, HANDS[1], tags) || spendCharge(w, a, HANDS[2], tags)) ? more(value) : 1) },
);

// ------------------------------------------------------------ Beine und Füße
const MARCH = 25, GRAVE = 2;
interface Pass { act: ActionState; seen: number[] }

effect(
  { id: 'lg_long_march',
    onTick: ({ w, a }) => { const was = a.mem.lgMarch ?? 0; a.mem.lgMarch = Math.min(MARCH, was + walked(a)); if (was < MARCH && a.mem.lgMarch >= MARCH) w.emit({ type: 'fx', fx: 'charge_ready', x: a.x, z: a.z, r: 0.9, element: 'lightning' }); },
    onHit: ({ w, a, value, target }) => {
      if ((a.mem.lgMarch ?? 0) < MARCH) return; a.mem.lgMarch = 0;
      w.emit({ type: 'fx', fx: 'lightning_strike', x: target.x, z: target.z, r: 1.5, element: 'lightning' }); w.damage(a, target, { amount: value / 100, element: 'lightning', secondary: true, poise: 25 });
    } },
  { id: 'lg_drowned_train',
    onDodge: ({ w, a }) => { field(w, a, { look: 'cold_spring', element: 'ice', x: a.x, z: a.z, r: 2.4, life: 4, onTick: (w2, z) => { if (z.t < (z.mem.next ?? 0)) return; z.mem.next = z.t + 0.25; for (const t of foesNear(w2, a, z.x, z.z, 2.4)) w2.status(t, 'wet', WET, { src: a }); } }); },
    outgoing: ({ w, value, target }) => (w.has(target, 'wet') ? more(value) : 1) },
  { id: 'lg_ember_apron',
    onHurt: ({ w, a, value, amount }) => { const line = a.stats.maxHp * 0.6; if (a.hp > 0 && a.hp < line && a.hp + amount >= line && gate(w, a, 'lgApron', 10)) burst(w, a, a.x, a.z, 5, { amount: value / 100, element: 'fire', secondary: true, poise: 40 }, 'ember_apron'); } },
  { id: 'lg_hare_leap', // paarweise: Die dritte Rolle ist wieder eine erste
    onDodge: ({ w, a, value }) => {
      if (now(w) - (a.mem.lgHare ?? -9) > 1.5) { a.mem.lgHare = now(w); return; }
      a.mem.lgHare = -9; a.stamina = Math.min(a.stats.maxStamina, a.stamina + (dodgeOf(a).stamina * Math.min(100, value)) / 100); w.status(a, 'haste', 3, { src: a });
    } },
  { id: 'lg_star_steps', // je Rolle und Gegner einmal
    onTick: ({ w, a, value }) => {
      const act = a.action; if (act?.id !== 'dodge') return; let p = a.mem.lgSteps as Pass | undefined; if (p?.act !== act) p = a.mem.lgSteps = { act, seen: [] };
      for (const t of w.query(a.x, a.z, a.radius, (b) => b.team !== a.team && !p.seen.includes(b.id))) { p.seen.push(t.id); if (p.seen.length === 1) w.emit({ type: 'fx', fx: 'star_steps', x: t.x, z: t.z, r: 1.2, element: 'arcane' }); w.damage(a, t, { amount: value / 100, element: 'arcane', secondary: true, poise: 10, status: [{ id: 'mark', dur: 4 }] }); }
    } },
  { id: 'lg_gravewalker', // mehrere Lichter heilen nicht mehrfach
    onKill: ({ w, a, value, target }) => { keepZones(a, 'lgLights', field(w, a, { look: 'life_thread', element: 'spirit', x: target.x, z: target.z, r: GRAVE, life: 6, onTick: (w2, z) => { if (w2.isAlive(a) && life(a) < 1 && dist(a.x, a.z, z.x, z.z) <= GRAVE && gate(w2, a, 'lgGrave', 1)) healActor(w2, a, a, (a.stats.maxHp * value) / 100, true); } }), 5); } },
);

// ------------------------------------------------------------ Schmuck
const CHAIN_TIME = 5, CHAIN_RANGE = 6;
/** Steht ein anderer Held im Umkreis? */
function mateNear(w: World, a: Actor, r: number): boolean { const l = w.heroes; for (let i = 0; i < l.length; i++) { const h = l[i]!; if (h !== a && w.isAlive(h) && dist(a.x, a.z, h.x, h.z) <= r) return true; } return false; }
/** Glück im Angriff (gerade Zeitabschnitte) oder in der Abwehr */
const luckyBlow = (w: World) => Math.floor(now(w) / 6) % 2 === 0;

effect(
  { id: 'lg_empty_locket', outgoing: ({ w, a, value }) => (mateNear(w, a, 8) ? 1 : more(value)) },
  { id: 'lg_frozen_tear',
    onKill: ({ w, a, value, target }) => { if (w.has(target, 'chill') || w.has(target, 'freeze')) burst(w, a, target.x, target.z, 3.5, { amount: value / 100, element: 'ice', secondary: true, poise: 12, status: [{ id: 'chill', dur: 3 }] }, 'frozen_tear', target.id); } },
  { id: 'lg_tyrants_chain', // der auslösende Treffer selbst springt noch nicht über
    onHit: ({ w, a, value, target, amount, crit }) => {
      const until = (target.mem.lgChained ??= {}) as Record<number, number>;
      if ((until[a.id] ?? -1) >= now(w) && amount > 0) {
        let one = 0;
        for (let k = 0; k < 2; k++) {
          const t = w.nearest(target.x, target.z, CHAIN_RANGE, (b) => b.team !== a.team && b.id !== target.id && b.id !== one); if (!t) break; one = t.id;
          if (gate(w, a, 'lgChainFx', 0.5)) w.emit({ type: 'fx', fx: 'tyrants_chain', x: target.x, z: target.z, x2: t.x, z2: t.z, r: 1, element: 'fire' });
          w.damage(a, t, { amount: (amount * value) / 100, flat: true, raw: true, canCrit: false, element: 'fire', secondary: true, poise: 2 });
        }
      }
      if (crit) until[a.id] = now(w) + CHAIN_TIME;
    } },
  { id: 'lg_wager',
    outgoing: ({ w, value }) => (luckyBlow(w) ? more(value) : 1), incoming: ({ w, value }) => (luckyBlow(w) ? 1 : less(value)),
    onTick: ({ w, a }) => { const p = luckyBlow(w); if (a.mem.lgWager === p) return; a.mem.lgWager = p; if (foeNear(w, a, 12)) w.emit({ type: 'fx', fx: p ? 'wager_blow' : 'wager_ward', x: a.x, z: a.z, r: 1.1, element: p ? 'fire' : 'arcane' }); } },
  { id: 'lg_last_coal', onKill: ({ a, value }) => giveUlt(a, value) },
);

// ------------------------------------------------------------ Mythisches
const HEART_TIME = 5, LINKS = 25, GLOW = 6, DUSK = 6;
interface Later { until: number; rate: number }

effect(
  { id: 'lg_white_heart', // der aufgeschobene Teil kann töten, löst aber selbst nichts aus
    incoming: ({ value }) => less(Math.min(90, value)),
    onHurt: ({ w, a, value, amount }) => { const v = Math.min(90, value) / 100; ((a.mem.lgLater ??= []) as Later[]).push({ until: now(w) + HEART_TIME, rate: (amount * v) / (1 - v) / HEART_TIME }); },
    onKill: ({ a }) => { for (const e of (a.mem.lgLater ?? []) as Later[]) e.rate *= 0.5; },
    onTick: ({ w, a }, dt) => {
      const q = a.mem.lgLater as Later[] | undefined; if (!q?.length) return; let pay = 0, n = 0;
      for (const e of q) if (e.until > now(w) - dt + 1e-6) { pay += e.rate * dt; q[n++] = e; } q.length = n; if (!pay) return;
      if (pay < a.hp) a.hp -= pay; else { q.length = 0; if (!preventDeath(w, a, null)) { knockDown(w, a); return; } }
      a.mem.lgLaterSum = (a.mem.lgLaterSum ?? 0) + pay; if (a.mem.lgLaterSum < 1 || !gate(w, a, 'lgLaterT', 1)) return;
      w.emit({ type: 'hit', srcId: 0, dstId: a.id, x: a.x, z: a.z, amount: Math.round(a.mem.lgLaterSum), crit: false, element: 'physical', heavy: false, blocked: false, shielded: false, dot: true, dir: 0 }); a.mem.lgLaterSum = 0;
    } },
  { id: 'lg_deep_voice', // nur wache Gegner: Schlafende weckt die Flut nicht
    onTick: ({ w, a, value }) => {
      if ((a.mem.lgDeep ?? -1) >= now(w) || !gate(w, a, 'lgDeepT', 0.25) || !w.nearest(a.x, a.z, 8, (b) => b.team !== a.team && !!b.mem.alert)) return;
      gate(w, a, 'lgDeep', 10); reelIn(w, a, 8, value / 100, 'ice', 'water_burst', WET);
    } },
  { id: 'lg_final_link', // während der Glut wird nicht gezählt, sonst höchstens fünf Treffer je Sekunde: Salven und Flächen des Arkanisten hielten sie sonst dauernd am Glühen
    outgoing: ({ w, a, value }) => ((a.mem.lgGlow ?? -1) > now(w) ? more(value) : 1),
    onHit: ({ w, a, target }) => {
      if ((a.mem.lgGlow ?? -1) > now(w)) { w.status(target, 'burn', 3, { src: a }); return; }
      if (!gate(w, a, 'lgLinkT', 0.2) || countHits(w, a, 'lgLinks') < LINKS) return; a.mem.lgLinks = 0; a.mem.lgGlow = now(w) + GLOW; w.emit({ type: 'fx', fx: 'final_link', x: a.x, z: a.z, r: 2, element: 'fire' });
    } },
  { id: 'lg_black_sun', // nach 1 s 2 m, dann jede Sekunde 1 m mehr
    onTick: ({ w, a, value }) => {
      const beat = Math.floor(stillFor(w, a) + 1e-6), was = a.mem.lgSunBeat ?? 0; if (beat === was) return; a.mem.lgSunBeat = beat; if (beat < was || !foeNear(w, a, DUSK)) return;
      burst(w, a, a.x, a.z, Math.min(DUSK, 1 + beat), { amount: value / 100, element: 'shadow', secondary: true, poise: 5 }, 'black_sun');
    } },
  { id: 'lg_two_shadows', // beginnt im Licht
    onCast: ({ w, a, ability }) => { if (!isSkill(ability)) return; const dark = (a.mem.lgDark = !a.mem.lgDark); w.emit({ type: 'fx', fx: dark ? 'two_shadows' : 'one_light', x: a.x, z: a.z, r: 1.3, element: dark ? 'shadow' : 'spirit' }); },
    incoming: ({ a, value }) => (a.mem.lgDark ? 1 : less(value)), outgoing: ({ a, value }) => (a.mem.lgDark ? more(value) : 1) },
);
