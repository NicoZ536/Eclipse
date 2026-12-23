/** Karhaz: Ascheregen, Weißglut (Glutschild rechtzeitig brechen), jagende Spalten und die überlaufende Esse. */
import { arenaPoint, defineBoss, every, expose, force, toCenter, type Boss } from './core';
import { addShield, area, bark } from '../kit';
import { clearOrder, giveOrder } from '../orders';
import { navOf } from '../nav';
import { seen } from '../senses';
import { activeHeroes, aliveHeroes } from '../util';
import { playAnim, shapeHits } from '../../combat/actions';
import { angleTo, dist, TAU, turnTowards } from '../../../core/math';
import type { Actor, Shape } from '../../../contracts/sim';
import type { World } from '../../World';
import { PARTY, isGroup, partyOf } from '../../party';
import { burn, ground, visibleHeroes } from '../../../data/bosses/ash_tyrant';

/** Anteil der Bosslebenspunkte, den der Glutschild schluckt: allein, zu zweit */
const SHIELD = [0.047, 0.07];
/** In der Gruppe trägt jeder kampffähige Held so viel Schild wie zu zweit; der Anteil sinkt, weil der Boss dort mehr Leben hat. */
const glow = (w: World, n: number) => { const p = partyOf(w); return isGroup(w) ? ((SHIELD[1]! / 2) * n * PARTY[2].foeHp * PARTY[2].bossHp) / (p.foeHp * p.bossHp) : SHIELD[n < 2 ? 0 : 1]!; };
/** Glühendes Metall ist weich: Schaden am Schild zählt mehr. */
const SOFT = 1.5;
const OPEN = 7;

// ---------------------------------------------------------------- Ascheregen
function rain(b: Boss) {
  const { w, a, m } = b; if (!m.rain) return; if (b.now > m.rain) { m.rain = 0; return; }
  const drop = (x: number, z: number, r: number, arm: number) => area(w, a, { x, z, shape: { k: 'circle', r }, look: 'ash_meteor', element: 'fire', arm, dmg: 0.85, status: burn(a) });
  if (every(b, 'rainHero', 1.25 * partyOf(w).salvo, 0)) for (const h of visibleHeroes(w, a)) drop(h.x, h.z, 1.9, 1.15);
  if (every(b, 'rainWild', 0.3, 0)) { const p = arenaPoint(b, w.rng.range(0, TAU), Math.sqrt(w.rng.next()) * (b.arena.r - 1)); drop(p.x, p.z, w.rng.range(1.4, 2), w.rng.range(1.1, 1.5)); }
}

// ---------------------------------------------------------------- Weißglut
/** Sprung zum Amboss in der Mitte, dort schmieden. Zustand: m.forge = { work, until, strokes, warned, n = Helden, g = Schildanteil } */
function startForge(b: Boss) {
  b.m.rain = 0; b.m.forge = { work: false, until: b.now + 4 }; bark(b.w, b.a, 'Zum Amboss! Die nächste Krone schmiede ich aus mir selbst!', 0, 'ash_tyrant');
  if (dist(b.a.x, b.a.z, b.arena.x, b.arena.z) > 1.2) force(b, 'at_leap', { x: b.arena.x, z: b.arena.z });
}
function forge(b: Boss) {
  const { w, a, m } = b, f = m.forge;
  if (!f.work) {
    if (a.action && b.now < f.until) return; if (a.action?.id === 'at_leap') return;
    if (dist(a.x, a.z, b.arena.x, b.arena.z) > 1.5) toCenter(b, 'ember_step'); const n = activeHeroes(w).length || (isGroup(w) ? 1 : 0); f.n = n; f.g = glow(w, n);
    force(b, 'at_forge', a); f.work = true; f.until = b.now + 11; m.ev_stroke = b.now + 0.9;
    addShield(w, a, a.stats.maxHp * f.g); return;
  }
  // Fällt oder geht ein Held, schrumpft der Schild mit: Was zwei begannen, kann einer noch zu Ende bringen.
  // Gerechnet wird mit dem gemerkten Anteil: Geht einer ganz, ist das Höchstleben schon gesunken, und der alte Anteil gälte sonst für die falsche Gruppengröße.
  const left = activeHeroes(w).length, n = Math.min(left, f.n), g = glow(w, n); if (left && g !== f.g) { a.shield *= (g / f.g) * (left < 2 && w.players.length < 2 ? 0.6 : 1); f.n = n; f.g = g; }
  a.poise = a.maxPoise; m.taken = SOFT; const act = a.action?.id === 'at_forge' ? a.action : null;
  if (a.shield <= 0) {
    m.forge = null; m.next = b.now + OPEN + 0.5; w.emit({ type: 'fx', fx: 'shield_break', x: a.x, z: a.z, r: 4, element: 'fire' }); w.emit({ type: 'shake', x: a.x, z: a.z, power: 1.2 });
    expose(w, a, OPEN, 'Der Amboss … er trägt mich nicht mehr …'); return;
  }
  if (!act || b.now > f.until) { a.shield = 0; m.forge = null; m.next = b.now + 0.8; return; } // Glutstoß beendet die Weißglut selbst (at_forge); hier nur das Netz für Abbrüche
  // Hammerschläge auf den Amboss: Takt für die Spieler; jeder zweite wirft Glut unter die Helden und zwingt zum Umsetzen
  if (every(b, 'stroke', 1.5 * partyOf(w).salvo)) {
    playAnim(a, 'slam', 1.4); w.emit({ type: 'fx', fx: 'forge_strike', x: a.x, z: a.z, r: 2.4, element: 'fire' }); w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.35 });
    if ((f.strokes = (f.strokes ?? 0) + 1) % 2 === 0) for (const h of visibleHeroes(w, a)) area(w, a, { x: h.x, z: h.z, shape: { k: 'circle', r: 1.6 }, look: 'forge_embers', element: 'fire', arm: 1, dmg: 0.6, status: burn(a) });
  }
  if (!f.warned && act.t > act.windup - 2.6) { f.warned = true; bark(w, a, 'Heißer … noch heißer … JETZT!', 0, 'ash_tyrant'); }
}

// ---------------------------------------------------------------- Jagende Spalten
interface Hunter { id: number; dir: number; x: number; z: number; left: number }
/** Eine Spalte je Held frisst sich mit begrenzter Wendigkeit hinterher: Haken schlagen, nicht geradeaus fliehen. */
function hunt(b: Boss) {
  const { w, a, m } = b, l = m.hunt as Hunter[] | undefined; if (!l?.length || !every(b, 'hunt', 0.26, 0)) return;
  for (const h of l) {
    const t = w.actor(h.id); if (w.isAlive(t) && seen(w, a, t)) h.dir = turnTowards(h.dir, angleTo(h.x, h.z, t.x, t.z), 0.42); h.x += Math.sin(h.dir) * 1.5; h.z += Math.cos(h.dir) * 1.5; h.left--;
    if (navOf(w).clearance(h.x, h.z) < 0) { h.left = 0; continue; }
    area(w, a, { x: h.x, z: h.z, rot: h.dir, shape: { k: 'circle', r: 1.15 }, look: 'hunting_fissure', element: 'fire', arm: 0.8, life: 1.8, every: 0.6, dmg: 0.5, status: burn(a) });
  }
  m.hunt = l.filter((h) => h.left > 0);
}

// ---------------------------------------------------------------- Die Esse läuft über
/** Ankündigung, Brenndauer, Zeit zum Wechseln zwischen den beiden Wellen */
const WARN = 2.4, HOLD = 3.2, SWAP = 1.7, NEXT = WARN + HOLD + SWAP;
/** Überflutete Flächen einer Welle: Art 0 Mitte und Rand im Wechsel, Art 1 drei von sechs Sektoren, dann die anderen drei. */
function lava(b: Boss, kind: number, side: number, turn: number): { shape: Shape; rot: number }[] {
  const R = b.arena.r + 7, half = b.arena.r * 0.52; if (kind === 0) return [{ rot: 0, shape: side ? { k: 'ring', r: R, inner: half } : { k: 'circle', r: half } }];
  return [0, 1, 2].map((i) => ({ rot: turn + (i * 2 + side) * (TAU / 6), shape: { k: 'cone', r: R, arc: TAU / 6 } }));
}
/** Zeitplan: Welle 1 legen und Helden schicken → Welle 2 zeigen, solange Welle 1 noch brennt → umschicken, sobald sie erlischt → Ende. */
function flood(b: Boss) {
  const { w, a, m } = b, f = m.flood; if (!f) return; const t = b.now - f.at;
  if (t >= NEXT + HOLD) { m.flood = null; clearOrder(w); return; }
  const now = (step: number, at: number) => f.step === step && t >= at && ++f.step > 0;
  // Am zartesten Helden gedeckelt: Wer eine ganze Welle steht, verliert höchstens rund die Hälfte.
  const dmg = Math.min(0.42, (0.05 * Math.min(...aliveHeroes(w).map((h) => h.stats.maxHp))) / a.stats.power);
  const lay = (wave: number, arm: number) => { for (const s of lava(b, f.kind, (wave + f.flip) % 2, f.turn)) area(w, a, { x: b.arena.x, z: b.arena.z, ...s, look: 'lava_flood', element: 'fire', arm, life: HOLD, every: 0.5, dmg, status: burn(a), tags: ['flood'] }); };
  const send = (wave: number, dur: number) => {
    const list = lava(b, f.kind, (wave + f.flip) % 2, f.turn), points: { x: number; z: number; r: number }[] = [];
    for (let i = 0; i < 12; i++) for (const d of [0.26, 0.45, 0.76]) { const p = arenaPoint(b, f.turn + (i * TAU) / 12, b.arena.r * d); if (!list.some((s) => shapeHits(s.shape, b.arena.x, b.arena.z, s.rot, p.x, p.z, 1.1))) points.push({ ...p, r: 1.6 }); }
    if (points.length) giveOrder(w, { kind: 'safe', points, r: 1.6, dur, by: a.id });
  };
  if (now(0, 0)) { lay(0, WARN); send(0, WARN + HOLD); bark(w, a, w.rng.pick(['Die Esse läuft über!', 'Mein Reich steigt aus dem Boden!']), 0, 'ash_tyrant'); }
  if (now(1, NEXT - WARN - 0.6)) lay(1, WARN + 0.6);
  if (now(2, WARN + HOLD)) send(1, SWAP + HOLD);
}

function reset(w: World, a: Actor) { ground(w, a); a.shield = 0; a.mem.rain = 0; a.mem.hunt = []; a.mem.forge = a.mem.flood = null; }

defineBoss({
  id: 'ash_tyrant', intro: 'Kniet nieder! In meinem Reich steht keiner außer mir!', lines: ['Schlagt nur zu! Eisen wird davon bloß härter!', 'Dann herrsche ich eben über Asche, und ihr liegt mit darin!'], death: 'Die Krone … sie ist noch … warm …',
  keep: 1.4, rest: [[1.1, 1.8], [0.9, 1.5], [0.8, 1.3]], speed: [1, 1.1, 1.2], arena: [0, 1, 2], eclipse: [0.15, 0.3, 0.55],
  onLeave: ground,
  moves: [
    { id: 'at_hammer', w: 4, then: (b) => (b.phase < 3 ? [] : b.w.rng.chance(0.5) ? ['at_hammer_chain', 'at_hammer_chain'] : ['at_hammer_chain', 'at_sweep']) },
    { id: 'at_sweep', w: 3.5, then: (b) => (b.phase > 1 && b.w.rng.chance(0.4) ? ['at_hammer'] : []) },
    { id: 'at_sparks', w: 2.5 }, { id: 'at_leap', w: 3.5, max: 99, when: (b) => !b.m.rain && visibleHeroes(b.w, b.a).some((h) => dist(h.x, h.z, b.a.x, b.a.z) > 5.5) },
    { id: 'at_fissures', w: 3, when: (b) => !b.m.flood && !b.m.hunt?.length },
    { id: 'at_ashrain', w: 4, phases: [2, 3], when: (b) => !b.m.flood }, { id: 'at_call', w: 2, phases: [2, 3], when: (b) => !b.m.flood && !(b.phase > 2 && b.m.ev_flood - b.now < 8) },
    { id: 'at_hunt', w: 8, phases: [3], when: (b) => !b.m.flood && !b.m.rain },
  ],
  onPhase(b) { reset(b.w, b.a); },
  onSettle(b) { b.m.ev_forge = b.now + (b.phase === 2 ? 5 : 26); b.m.ev_flood = b.now + 1.5; },
  onEnd(w, a) { reset(w, a); },
  tick(b) {
    const { a, m } = b; if (a.action?.id !== 'at_leap') ground(b.w, a);
    rain(b); hunt(b); flood(b); if (m.forge) { forge(b); return true; }
    if (b.phase < 2 || a.action || m.queue.length || m.flood || m.exposed > b.now) return;
    if (every(b, 'forge', b.phase === 2 ? 40 : 52)) { startForge(b); return true; }
    if (b.phase < 3 || !every(b, 'flood', 24)) return; m.rain = 0; m.hunt = []; force(b, 'at_flood', a); m.next = b.now + 3.4; return true;
  },
});
