/**
 * „Die alte Straße“: Ablauf der ersten Mission. Eine Folge von Stellen (steps.ts) mit Auslöser, Fortschritt und Rückfall.
 * Niemand verliert hier: Wer fällt, steht am letzten sicheren Platz wieder auf, und die Gegner dieser Stelle sind schwächer.
 */
import { exact } from '../../../core/exact';
import type { Actor } from '../../../contracts/sim';
import type { World } from '../../World';
import { Abilities } from '../../registry';
import { dist } from '../../../core/math';
import { reviveActor } from '../../combat/downed';
import { storyOf } from '../api';
import { at, placeId } from '../gen/prolog_sites';
import { STEPS, stepAt } from './steps';
import { clearFoes, flowOf, hush, newFlow, roadOf, say, updateLines, view, type Ctx, type Flow, type Lesson } from './flow';
import { dropWeapon, restore } from './things';
import './brains';

/** Merker im Spielstand; derselbe Name wie in contracts/film */ const DONE = 'prolog_done';
export const PROLOG_RESTS = 4;
export function initProlog(w: World) { w.mem.prolog = newFlow(); w.mem.level = 1; w.mem.reward = 1; w.mem.keepGate = {}; view(w); aim(w, flowOf(w)); }

function ctx(w: World, dt: number): Ctx | null {
  const p = w.players[0]; if (!p) return null; const r = roadOf(p.x, p.z); return { w, f: flowOf(w), dt, p, mate: w.state.actors.find((a) => a.kind === 'companion') ?? null, u: r.u, v: r.v };
}
/** Fortsetzen am Rastpunkt, bevor die Welt läuft. `weapon`: Die gefundene Waffe ist noch nicht im Gepäck. */
export function resumeProlog(w: World, rest: number, weapon = true) {
  const c = ctx(w, 0); if (!c) return; const { f } = c, i = stepAt(Math.min(PROLOG_RESTS, Math.max(0, Math.floor(rest) || 0))); if (i <= 0) return;
  for (let k = 0; k < i; k++) { f.s = {}; STEPS[k]!.done?.(c); w.state.run.cleared.push(placeId(STEPS[k]!.place)); } w.state.run.cleared = [...new Set(w.state.run.cleared)]; w.events.length = 0;
  f.i = i; f.t = 0; f.on = -1; f.s = { id: STEPS[i]!.id, resumed: true }; f.rest = view(w).rest = STEPS[i]!.rest!; place(c, STEPS[i]!.back);
  if (i > STEPS.findIndex((s) => s.id === 'inn') && weapon && !storyOf(w, c.p.id).has(DONE)) dropWeapon(w, c.p, c.p.x, c.p.z); aim(w, f);
}
function place(c: Ctx, [u, v]: [number, number]) {
  const { w, p, mate } = c, q = at(u, v), a = w.freeSpot(q.x, q.z, p.radius); for (const [h, s] of [[p, a], [mate, mate && w.freeSpot(q.x + 1.3, q.z - 0.4, mate.radius, { ...p, ...a } as Actor)]] as const) if (h && s) { h.x = h.px = s.x; h.z = h.pz = s.z; h.vx = h.vz = h.kx = h.kz = 0; h.facing = h.pf = exact.atan2(-1, -1); h.action = null; h.mem.order = undefined; h.mem.target = 0; }
}
/** Der Gefährte beginnt dort, wo ihn das letzte Bild des Films zeigt. */
function beside(w: World, p: Actor, m: Actor) { const s = w.freeSpot(p.x + 1.4, p.z, m.radius, p); m.x = m.px = s.x; m.z = m.pz = s.z; m.facing = m.pf = p.facing; m.vx = m.vz = 0; }
function aim(w: World, f: Flow) { const s = STEPS[f.i]; if (!s) return; const run = w.state.run, c = ctx(w, 0), q = (c && s.seek?.(c)) ?? at(...s.goal); view(w).step = s.id; if (c) run.objective = s.aim(c); if (run.goal?.x !== q.x || run.goal.z !== q.z) run.goal = q; }

export function updateProlog(w: World, dt: number) {
  const c = ctx(w, dt); if (!c) return; const { f, p, mate } = c, run = w.state.run, v = view(w);
  if (!f.s.id) f.s.id = STEPS[f.i]!.id; if (f.potions < 0) { if (mate && !f.s.resumed) beside(w, p, mate); f.potions = p.potions; f.again = storyOf(w, p.id).has(DONE); if (mate) mate.stats.power *= 0.6; /* Der Spieler soll es selbst schaffen */ }
  listen(c); const here = w.room(p.x, p.z); if (here >= 0) w.mem.here = here; updateLines(c); if (p.downed && STEPS[f.i]!.id !== 'many') return fallen(c); f.down = 0; if (v.dark && f.t > 0.35) v.dark = false;
  f.t += dt; if (f.on >= 0) f.on += dt; if (f.i < STEPS.length - 2) p.ult = Math.min(p.ult, 70); // voll wird sie erst an der Straßensperre
  const s = STEPS[f.i]!, waiting = new Set(f.lines);
  if (s.tick(c)) {
    f.lines = f.lines.filter((l) => !waiting.has(l)); // Geschafft: Ein Rat, der noch wartete, käme zu spät. Was gerade erst dazukam, gilt dem Erfolg.
    if (f.i === STEPS.length - 1) { v.dark = true; v.hint = null; f.over = true; w.endRun(true); return; }
    s.done?.(c); const room = placeId(s.place); if (!run.cleared.includes(room)) { run.cleared.push(room); if (f.foes.length) w.emit({ type: 'room', roomId: room, what: 'cleared' }); }
    f.i++; f.t = 0; f.on = -1; f.foes = []; f.quiet = 0; f.need = null; f.idle = 0; const next = STEPS[f.i]!; f.s = { id: next.id }; if (next.rest !== undefined) f.rest = v.rest = next.rest;
  }
  if (w.state.tick % 15 === 0) aim(w, f); teach(c);
}

// ---------------------------------------------------------------- Sturz
/** So lange darf der Gefährte versuchen zu helfen */ const HELP = 11, FADE = 0.55;
function fallen(c: Ctx) {
  const { w, f, p, mate, dt } = c, v = view(w); v.hint = null; f.down += dt; p.bleedout = 45; const help = w.isAlive(mate) && dist(mate.x, mate.z, p.x, p.z) < 14;
  if (f.down < (help ? HELP : 2.4)) return; if (!v.dark) { v.dark = true; f.s.fade = f.down; return; } if (f.down < (f.s.fade ?? 0) + FADE) return;
  const s = STEPS[f.i]!; f.tries[s.id] = (f.tries[s.id] ?? 0) + 1; clearFoes(c); s.undo?.(c); hush(c); f.said = { ...f.said, fallen: undefined as never }; delete f.said.fallen;
  f.t = 0; f.on = -1; f.s = { id: s.id }; f.need = null; f.idle = 0; f.quiet = 0; f.down = 0; reviveActor(w, p, 0, 1); if (mate?.downed) reviveActor(w, mate, 0, 1); restore(w); place(c, s.back); say(c, 'fallen', 0.7); aim(w, f);
}

// ---------------------------------------------------------------- Hinweise durch die Lage
/** Sekunden ohne Fortschritt, bis ein Hinweis kommt */
const WAIT: Record<Lesson, number> = { move: 4, attack: 4, heavy: 6, dodge: 6, block: 5, abilities: 4.5, potion: 2.5, interact: 3, revive: 3, ultimate: 4, inventory: 12, /* erst wenn die Fundzeile weg ist, die selbst schon dorthin führt */ map: 7, target: 5 };
/** So lange steht er höchstens, danach Ruhe */ const SHOW = 12, REST = 10;
function teach(c: Ctx) {
  const { w, f, p, mate, dt } = c, v = view(w), low = p.hp < p.stats.maxHp * 0.42 && p.potions > 0;
  const need: Lesson | null = low ? 'potion' : STEPS[f.i]!.need?.(c) ?? (mate?.downed && STEPS[f.i]!.id !== 'many' && dist(mate.x, mate.z, p.x, p.z) < 12 ? 'revive' : null) ?? (w.state.actors.some((x) => x.team === 'foes' && !x.dead) ? null : 'move');
  if (low && w.isAlive(mate)) say(c, 'potion', 1.5); if (need !== f.need) { f.need = need; f.idle = Math.min(0, f.idle); f.shown = 0; v.hint = null; } if (!need) return; f.idle += dt;
  if (v.hint) { if ((f.shown += dt) > SHOW) { v.hint = null; f.idle = -REST; f.shown = 0; } return; }
  if (f.idle >= WAIT[need] * (f.did[need] ? 2.2 : 1)) { v.hint = need; f.shown = 0; } // wer es schon kann, wird in Ruhe gelassen
}
/** Der Spieler hat es getan: Der Hinweis geht weg. */
function did(c: Ctx, l: Lesson) { const { f, w } = c; f.did[l] = (f.did[l] ?? 0) + 1; if (f.need !== l) return; f.idle = -4; f.shown = 0; view(w).hint = null; }
const SLOT: Record<string, Lesson> = { light: 'attack', heavy: 'heavy', active: 'abilities', ultimate: 'ultimate' };
function listen(c: Ctx) {
  const { w, f, p } = c, m = w.mem; if (m.prologList !== w.events) { m.prologList = w.events; m.prologSeen = 0; } // drain() tauscht das Feld aus
  for (; m.prologSeen < w.events.length; m.prologSeen++) {
    const e = w.events[m.prologSeen]!;
    if (e.type === 'cast' && e.actorId === p.id && e.phase === 'active') { const l = SLOT[Abilities.find(e.ability)?.slot ?? '']; if (l) did(c, l); }
    else if (e.type === 'dodge' && e.actorId === p.id) did(c, 'dodge'); else if (e.type === 'interact' && e.actorId === p.id) did(c, 'interact'); else if (e.type === 'revived' && e.byId === p.id) did(c, 'revive');
    else if (e.type === 'hit' && e.dstId === p.id && !e.dot && !e.blocked) f.s.struck = true; else if (e.type === 'hit' && e.srcId === p.id && e.heavy && e.blocked) f.s.heavy = true;
  }
  if (p.guarding) { if (!f.s.guard) { f.s.guard = true; did(c, 'block'); } } else f.s.guard = false; if (p.potions < f.potions) did(c, 'potion'); f.potions = p.potions; if (exact.hypot(p.vx, p.vz) > 1 && !p.downed) { if (c.u > 3) f.did.move ??= 1; if (f.need === 'move') { f.idle = 0; f.shown = 0; view(w).hint = null; } } // wer steht, bekommt den Weg erst nach längerer Ruhe erklärt
}
