/**
 * Begleiter. Reihenfolge der Entscheidungen: Überleben (ausweichen) → Lagebefehl des Bosses → Wiederbeleben →
 * abgehängt? → Fähigkeiten je Rolle → Stellung halten → folgen.
 */
import type { CompanionId } from '../../contracts/ids';
import type { Actor } from '../../contracts/sim';
import type { World } from '../World';
import { COMPANION_LINES } from '../../data/story/companions';
import { findTrait } from '../../data/traits';
import { Abilities, Brains, Classes, Enemies } from '../registry';
import { angleDiff, angleTo, clamp, dist, hypot } from '../../core/math';
import { presentPlayers } from '../party';
import { canCast } from '../combat/actions';
import { BLEEDOUT } from '../combat/downed';
import { lineClear } from '../movement';
import { navOf, walkTo } from './nav';
import { dangersFor, pileAt, projectileThreat, safeSpot, threatAt, type Danger } from './danger';
import { currentOrder } from './orders';
import { seen, statusOf } from './senses';
import { bark } from './kit';
import { shadeFor } from './shade';
import { insight, type Verdict } from './insight';
import { barredFor, rangeOf } from './temper';

export interface Duo { w: World; a: Actor; /** Anführer (Besitzer) */ o: Actor; t: Actor | null; now: number; dt: number; dangers: Danger[] }

/** Nur wache Gegner zählen: Verbündete wecken keine schlafenden Gruppen und beginnen keinen Bosskampf. */
export const engaged = (b: Actor) => !!b.mem.alert;
/** Worauf kämpft der Spieler gerade? Gewähltes Ziel, sonst das zuletzt beschädigte in seiner Nähe. */
export function leaderFocus(w: World, o: Actor): Actor | null {
  const sel = o.intent.targetId ? w.actor(o.intent.targetId) : undefined; if (w.isAlive(sel) && sel.team !== o.team && engaged(sel)) return sel;
  let best: Actor | null = null, bs = 0; for (const b of w.state.actors) { if (b.team === o.team || !w.isAlive(b) || b.defId === 'training_dummy') continue; const d = dist(b.x, b.z, o.x, o.z); if (d > 14) continue; const s = (b.mem.threat?.[o.id] ?? 0) / b.stats.maxHp + (b.mem.target === o.id ? 0.4 : 0) - d * 0.02; if (s > bs) { bs = s; best = b; } }
  return best;
}
function chooseTarget(d: Duo): Actor | null {
  const { w, a, o } = d, m = a.mem; const cur = m.target ? w.actor(m.target) : undefined;
  if (d.now < (m.thinkAt ?? 0) && w.isAlive(cur) && seen(w, a, cur)) return cur; m.thinkAt = d.now + 0.3;
  const focus = leaderFocus(w, o); let best: Actor | null = null, bs = -Infinity;
  for (const b of w.state.actors) {
    if (b.team === a.team || !seen(w, a, b) || b.defId === 'training_dummy' || !(engaged(b) || b === focus) || (m.skipId === b.id && d.now < m.skipUntil)) continue; const dl = dist(b.x, b.z, o.x, o.z); if (dl > 18) continue;
    const s = (b === focus ? 6 : 0) + (b === cur ? 1.5 : 0) - dist(b.x, b.z, a.x, a.z) * 0.22 - dl * 0.1 + (b.mem.target === o.id && dl < 4 ? 1.5 : 0) + (1 - b.hp / b.stats.maxHp) * 1.5;
    insight.ear?.rate(a, b, s); if (s > bs) { bs = s; best = b; }
  }
  insight.ear?.target(a, best, false); m.target = best?.id ?? 0; return best;
}

const gapTo = (a: Actor, b: Actor) => Math.max(0, dist(a.x, a.z, b.x, b.z) - a.radius - b.radius);
export function cast(d: Duo, id: string, t: Actor, aim?: { x: number; z: number }): boolean {
  const { w, a } = d, ab = Abilities.get(id); if (a.action && a.action.phase !== 'recover') return false; const range = rangeOf(a, ab); if (gapTo(a, t) + a.radius > range || canCast(w, a, ab) !== 'ok') { if (insight.ear) explain(d, id, gapTo(a, t), range - a.radius); return false; }
  if (ab.range > 4 && t.team !== a.team && !lineClear(w, a.x, a.z, t.x, t.z)) { insight.ear?.weigh(a, id, 'sight'); return false; }
  insight.ear?.weigh(a, id, 'ok', gapTo(a, t), range - a.radius); const i = a.intent; i.cast = id; i.targetId = t.id; i.aimX = aim?.x ?? t.x; i.aimZ = aim?.z ?? t.z; i.mx = i.mz = 0; return true;
}
function explain(d: Duo, id: string, gap: number, far: number) {
  const { w, a } = d, ab = Abilities.get(id), can = canCast(w, a, ab), say = (v: Verdict, have?: number, need?: number) => insight.ear!.weigh(a, id, v, have, need);
  if (gap > far) say('far', gap, far); else if (barredFor(a, id)) say('barred'); else if (can !== 'ok') say(can === 'none' ? 'disabled' : can, can === 'cooldown' ? a.cooldowns[id] : can === 'energy' ? a.energy : a.stamina, can === 'energy' ? ab.energy : ab.stamina);
}
const off = (d: Duo, id: string) => (d.a.cooldowns[id] ?? 0) <= 0;
/** Mitte der dichtesten Gegnergruppe um das Ziel */
function cluster(d: Duo, t: Actor, r: number): { x: number; z: number; n: number } {
  let x = 0, z = 0, n = 0; for (const b of d.w.query(t.x, t.z, r, (e) => e.team !== d.a.team && engaged(e))) { x += b.x; z += b.z; n++; } return n ? { x: x / n, z: z / n, n } : { x: t.x, z: t.z, n: 1 };
}

// ---------------------------------------------------------------- Überleben
/**
 * Ging eine Gruppe auseinander, kämpfen Begleiter und Letzter gegen Wellen, die für drei oder vier bemessen sind. Wer dort jedem Hieb und Pfeil
 * ausweicht, kommt nie beim Gefallenen an: Liegt er schon eine Weile, zählt nur noch Schweres.
 */
const LINGER = 4;
/** Ab so vielen Flächen auf einmal lässt er den Gefallenen kurz los, so viele Sekunden vorher */ const PILE = 3, PILE_IN = 1;
const pressing = (w: World) => !!w.mem.wasGroup && w.players.some((p) => p.downed && !p.dead && p.bleedout < BLEEDOUT - LINGER);
function evade(d: Duo): boolean {
  const { w, a } = d, m = a.mem, frac = a.hp / a.stats.maxHp, urgent = pressing(w), saving = !!m.reviving || urgent, tough = a.defId === 'c_guardian' && frac > 0.3;
  // Am Gefallenen zählen nur wirklich gefährliche Treffer und nur im letzten Moment; Aldric nimmt blockbare Hiebe mit dem Schild.
  const ho = currentOrder(w), pinned = ho?.kind === 'hold' && frac > 0.35 && ho.points.some((p) => dist(p.x, p.z, a.x, a.z) < p.r); // Wer ein Siegel hält, weicht nur Schwerem
  const away = ho?.kind === 'hold' && !ho.points.some((p) => dist(p.x, p.z, a.x, a.z) < p.r); if (!away) m.driven = 0;
  const rush = urgent || (away && !!w.mem.wasGroup); // zum Siegel: Störer, die einer Gruppe galten, hielten ihn sonst mit leichten Hieben auf
  /** Wer neben dem Gefallenen selbst fällt, hilft niemandem */ const piled = saving && pileAt(d.dangers, a.x, a.z, a.radius, PILE_IN) >= PILE;
  const care = piled ? (h: Danger) => h.zone || h.heavy : pinned || (rush && !urgent && frac > 0.35) ? (h: Danger) => h.heavy : saving && frac > 0.4 ? (h: Danger) => h.heavy : tough ? (h: Danger) => h.zone || h.unblockable || (h.heavy && !statusOf(a, 'fortify')) : undefined;
  const horizon = piled ? PILE_IN : saving ? 0.6 : 1.5, hit = threatAt(d.dangers, a.x, a.z, a.radius + 0.15, horizon, care);
  if (!hit && tough && !saving && !a.action && a.stamina > 25) { const blow = threatAt(d.dangers, a.x, a.z, a.radius, 0.35, (h) => !h.zone && !h.unblockable), src = blow ? w.actor(blow.srcId) : undefined; if (src) { a.intent.guard = true; a.intent.face = angleTo(a.x, a.z, src.x, src.z); return true; } }
  if (!hit) { m.sawAt = undefined; const p = !rush && !a.action && a.stamina > 55 && (m.dodgeAt ?? 0) < d.now ? projectileThreat(w, a, 0.32) : null; if (p !== null) { m.dodgeAt = d.now + 2.4; if (w.rng.chance(0.55)) { a.intent.mx = Math.sin(p); a.intent.mz = Math.cos(p); a.intent.dodge = true; return true; } } return false; }
  m.sawAt ??= d.now; if (d.now - m.sawAt < 0.16) return false; // Reaktionszeit
  // Ein kreisender Strahl triebe ihn sonst endlos von seinem Siegel weg: Nach gut einer Sekunde rollt er hindurch.
  if (away && frac > 0.35 && hit.zone && (hit.shape.k === 'rect' || hit.shape.k === 'cone') && (m.driven = (m.driven ?? 0) + d.dt) > 1.2) {
    if (m.driven > 2.6) m.driven = 0; if (obey(d)) { if (hit.in < 0.05 && !a.action && a.stamina > 30) a.intent.dodge = true; return true; }
  }
  if (m.fleeTo === undefined || d.now > m.fleeEnd || threatAt(d.dangers, m.fleeTo.x, m.fleeTo.z, a.radius, 1.5)) { m.fleeTo = safeSpot(w, a, d.dangers, d.o, 1.5) ?? undefined; m.fleeEnd = d.now + 0.5; }
  if (!m.fleeTo) return false; insight.ear?.does(a, 'evade', hit.srcId);
  const an = angleTo(a.x, a.z, m.fleeTo.x, m.fleeTo.z), far = dist(a.x, a.z, m.fleeTo.x, m.fleeTo.z), i = a.intent; i.mx = Math.sin(an); i.mz = Math.cos(an); i.speed = 1.08; i.face = null;
  if (hit.in > -0.05 && far / (a.stats.moveSpeed * 1.08) > hit.in && hit.in < 0.4 && a.stamina > 30) i.dodge = true; return true;
}
// ---------------------------------------------------------------- Lagebefehl
function obey(d: Duo): boolean {
  const { w, a, o } = d, ord = currentOrder(w); if (!ord) return false; const i = a.intent;
  if (ord.kind === 'near') { if (dist(a.x, a.z, o.x, o.z) <= ord.r * 0.6 || !w.isAlive(o)) return false; insight.ear?.does(a, 'obey', ord.by); walkTo(w, a, o.x, o.z, 1.1, o.id); return true; }
  const open = ord.points.filter((p) => !p.done); if (!open.length) return false;
  const partner = w.players.filter((p) => w.isAlive(p)); let best = open[0]!, bs = Infinity;
  for (const p of open) {
    const own = dist(a.x, a.z, p.x, p.z), other = Math.min(99, ...partner.map((h) => dist(h.x, h.z, p.x, p.z)));
    // Beim Halten nimmt der Begleiter den Punkt, der den Spielern am fernsten liegt; steht dort schon jemand, den anderen.
    const s = ord.kind === 'safe' ? own : own * 0.25 - other + (other < p.r ? 40 : 0); if (s < bs) { bs = s; best = p; }
  }
  if (dist(a.x, a.z, best.x, best.z) > best.r * 0.4) { insight.ear?.does(a, 'obey', ord.by); walkTo(w, a, best.x, best.z, 1.1); i.face = null; return true; }
  a.mem.holding = d.now; return false; // auf Position: weiterkämpfen, aber nicht mehr weglaufen
}
// ---------------------------------------------------------------- Wiederbeleben
/** Der Gefallene, dem am ehesten zu helfen ist; Spieler zuerst. */
function fallen(d: Duo): Actor | null {
  const { w, a } = d; let t: Actor | null = null, bd = 28;
  for (const h of w.heroes) if (h !== a && h.downed && !h.dead) { const k = dist(h.x, h.z, a.x, a.z) - (h.kind === 'player' ? 12 : 0); if (k < bd) { bd = k; t = h; } }
  return t;
}
/** So viele Sekunden vor dem Ende des Gefallenen wartet er auf nichts mehr */ const IN_TIME = 14;
function rescue(d: Duo): boolean {
  const { w, a } = d, t = fallen(d); a.mem.reviving = 0; if (!t) return false; insight.ear?.does(a, 'rescue', t); if (!a.mem.rescueBark) { a.mem.rescueBark = true; const l = COMPANION_LINES[a.defId as CompanionId]?.rescue; if (l) bark(w, a, l.text, 0, undefined, l.tone); }
  if (a.defId === 'c_guardian' && dist(a.x, a.z, t.x, t.z) < 5 && cast(d, 'cg_challenge', a)) return true;
  // Brennt es am Gefallenen noch, wartet er am Rand: Beim ständigen Hinein und Hinaus verbrannte er sonst selbst
  const gap = dist(a.x, a.z, t.x, t.z), k = Math.min(1, 1.5 / Math.max(0.1, gap)); if (gap > 1.5 && gap < 7 && t.bleedout > IN_TIME && threatAt(d.dangers, t.x + (a.x - t.x) * k, t.z + (a.z - t.z) * k, a.radius + 0.15, 0.3, (h) => h.zone)) { a.intent.face = angleTo(a.x, a.z, t.x, t.z); return true; }
  if (dist(a.x, a.z, t.x, t.z) > 1.5) { if (walkTo(w, a, t.x, t.z, 1.15, t.id)) a.mem.cutOff = 0; else if ((a.mem.cutOff = (a.mem.cutOff ?? 0) + d.dt) > 1) { a.mem.cutOff = 0; warp(d, t); } } else a.intent.face = angleTo(a.x, a.z, t.x, t.z);
  if (dist(a.x, a.z, t.x, t.z) < 2.1) a.mem.reviving = t.id; return true;
}
// ---------------------------------------------------------------- Folgen
function follow(d: Duo): boolean {
  insight.ear?.does(d.a, 'follow', d.o); const { w, a, o } = d, m = a.mem, dl = dist(a.x, a.z, o.x, o.z), i = a.intent;
  // Schräg hinter dem Spieler, damit weder Weg noch Sicht verstellt sind.
  const side = (m.side ??= a.id % 2 ? 1 : -1), back = o.facing + Math.PI - side * 0.7, moving = hypot(o.vx, o.vz) > 1; let x = o.x + Math.sin(back) * 2.4, z = o.z + Math.cos(back) * 2.4; if (!navOf(w).walkable(o.x, o.z, x, z, a.radius)) { x = o.x; z = o.z; }
  if (dl < 1.3) { const an = angleTo(o.x, o.z, a.x, a.z); i.mx = Math.sin(an); i.mz = Math.cos(an); i.speed = 0.6; i.face = null; return true; }
  if (m.following ? dl < 2.8 && !moving : dl < 4.2) { m.following = false; if (!moving && d.now > (m.lookAt ?? 0)) { m.lookAt = d.now + w.rng.range(2, 5); m.look = o.facing + w.rng.range(-1, 1); } i.face = m.look ?? null; return true; }
  m.following = true; walkTo(w, a, dl > 8 ? o.x : x, dl > 8 ? o.z : z, dl > 7 ? 1.3 : dl > 3.5 ? 1.05 : 0.8, dl > 8 ? o.id : 0); return true;
}
/** Rückt sofort neben einen Verbündeten. */
function warp(d: Duo, o: Actor) {
  insight.ear?.does(d.a, 'warp', o);
  const { w, a } = d, m = a.mem, n = navOf(w); let p = w.freeSpot(o.x, o.z, a.radius);
  search: for (const k of [Math.PI, 2.4, -2.4, 1.6, -1.6, 0.8, -0.8, 0]) for (const r of [2, 1.2]) { const x = o.x + Math.sin(o.facing + k) * r, z = o.z + Math.cos(o.facing + k) * r; if (n.fits(x, z, a.radius) && n.walkable(o.x, o.z, x, z, a.radius)) { p = { x, z }; break search; } }
  w.emit({ type: 'fx', fx: 'companion_step', x: a.x, z: a.z, r: 1, element: 'spirit', x2: p.x, z2: p.z }); a.x = a.px = p.x; a.z = a.pz = p.z; a.vx = a.vz = 0; m.navUntil = 0; m.lostT = 0; m.target = 0; m.reach = true;
}
function catchUp(d: Duo): boolean {
  const { w, a, o } = d, m = a.mem, dl = dist(a.x, a.z, o.x, o.z), n = navOf(w);
  if (d.now > (m.reachAt ?? 0)) { m.reachAt = d.now + 0.25; m.reach = dl < 24 && n.waypoint(a.x, a.z, o.x, o.z, a.radius, o.id) !== null; }
  if (dl < 12 && m.reach) { m.lostT = 0; return false; }
  m.lostT = (m.lostT ?? 0) + d.dt * (m.reach ? (dl > 16 ? 1 : 0.3) : 2.5); if (dl < 26 && m.lostT < 3) return false;
  warp(d, o); return true;
}

// ---------------------------------------------------------------- Stellung im Kampf
/** Nahkampf: gegenüber dem Spieler, damit das Ziel in die Zange gerät und niemand im Weg steht. */
function meleeSpot(d: Duo, t: Actor) {
  insight.ear?.does(d.a, 'position', t);
  const { w, a, o } = d, gap = gapTo(a, t); if (gap > 4) { walkTo(w, a, t.x, t.z, 1.05, t.id); return; }
  const mine = angleTo(t.x, t.z, a.x, a.z), leader = angleTo(t.x, t.z, o.x, o.z), sep = angleDiff(leader, mine), r = t.radius + a.radius + 0.7;
  const want = dist(o.x, o.z, t.x, t.z) < 6 && Math.abs(sep) < 1.5 ? mine + (sep >= 0 ? 0.6 : -0.6) : mine; a.intent.face = mine + Math.PI;
  if (want === mine && gap < 0.9) return; walkTo(w, a, t.x + Math.sin(want) * r, t.z + Math.cos(want) * r, 1);
}
/** Fernkampf: Abstand und freie Sicht, seitlich versetzt zur Schusslinie des Spielers. Bei Bossen weiter weg. */
function rangedSpot(d: Duo, t: Actor, keep: number) {
  insight.ear?.does(d.a, 'position', t);
  const { w, a, o } = d, n = navOf(w), m = a.mem, gap = gapTo(a, t); if (t.boss || t.midboss) keep += 1.5; a.intent.face = angleTo(a.x, a.z, t.x, t.z);
  const inLine = Math.abs(angleDiff(angleTo(o.x, o.z, t.x, t.z), angleTo(o.x, o.z, a.x, a.z))) < 0.3 && dist(o.x, o.z, a.x, a.z) < dist(o.x, o.z, t.x, t.z), ok = gap > keep * 0.6 && gap < keep * 1.3 && !inLine && lineClear(w, a.x, a.z, t.x, t.z);
  if (ok) { m.spot = undefined; return; }
  if (!m.spot || d.now > m.spotEnd) {
    let bs = Infinity; m.spot = undefined; m.spotEnd = d.now + 0.8; const base = angleTo(t.x, t.z, a.x, a.z);
    for (let i = 0; i < 12; i++) for (const r of [keep, keep * 0.75]) { const an = base + (i / 12) * 6.283, x = t.x + Math.sin(an) * (r + t.radius), z = t.z + Math.cos(an) * (r + t.radius); if (!n.fits(x, z, a.radius) || !lineClear(w, x, z, t.x, t.z)) continue;
      const line = Math.abs(angleDiff(angleTo(o.x, o.z, t.x, t.z), angleTo(o.x, o.z, x, z))) < 0.35 ? 4 : 0, s = dist(a.x, a.z, x, z) + line + Math.max(0, dist(x, z, o.x, o.z) - 9) * 1.5 + (threatAt(d.dangers, x, z, a.radius, 3) ? 8 : 0) - w.query(x, z, 3, (b) => b.team !== a.team).length * -2; if (s < bs) { bs = s; m.spot = { x, z }; } }
  }
  if (m.spot) walkTo(w, a, m.spot.x, m.spot.z, 1); else walkTo(w, a, t.x, t.z, 1, t.id);
}

/**
 * Begleiter wachsen mit der Ausrüstung ihres Anführers: Übertrifft er einen nackten Helden seiner Stufe um x %,
 * gilt das auch für Kraft und Leben des Begleiters. Sonst wären sie ab Veteran bedeutungslos.
 */
function keepPace(a: Actor, o: Actor) {
  const m = a.mem, su = o.setup!, c = Classes.get(su.classId), n = su.level - 1, plain = (m.plain ??= { power: a.stats.power, maxHp: a.stats.maxHp, armor: a.stats.armor }), at = c.startAttributes;
  // Mittlerer Schaden je Zeit aus Kraft, Krit, Tempo und stärkstem Element; Talente und Effekte pauschal, Prägungen nicht: Sie helfen dem Träger und dürfen den Begleiter nicht nebenbei stärken
  const force = (s: { power: number; critChance: number; critDamage: number; attackSpeed: number }, elem: number, effects: number) => s.power * (1 + s.critChance * (s.critDamage - 1)) * s.attackSpeed * (1 + elem) * (1 + Math.min(0.6, effects * 0.02));
  const bare = force({ ...c.base, power: (c.base.power + (c.perLevel.power ?? 0) * n) * (1 + at[c.primary] * 0.004) }, 0, 0), hp = c.base.maxHp + (c.perLevel.maxHp ?? 0) * n + at.vitality * 7;
  const k = clamp(force(su.stats, Math.max(0, ...Object.values(su.stats.elem)), su.effects.filter((e) => !findTrait(e.id)).length) / bare, 1, 25), kh = clamp(su.stats.maxHp / hp, 1, 12), f = a.hp / a.stats.maxHp, armor = c.base.armor + (c.perLevel.armor ?? 0) * n;
  a.stats.power = plain.power * k; a.stats.maxHp = Math.round(plain.maxHp * kh); a.stats.armor = plain.armor * clamp(su.stats.armor / Math.max(1, armor), 1, 12); a.stats.resist = Math.max(a.stats.resist, su.stats.resist * 0.8); a.hp = a.stats.maxHp * f;
}
/** Wem folgt er? Seinem Besitzer; ist der tot oder fort, dem ersten Lebenden, unter mehreren dem nächsten, der wirklich da ist. */
function leaderOf(w: World, a: Actor): Actor | undefined {
  const own = w.actor(a.ownerId); if (own && !own.dead && !own.mem.absent) return own; if (w.players.length < 2) return own;
  const here = presentPlayers(w), up = here.filter((p) => w.isAlive(p)); return (up.length ? up : here).reduce((b, p) => (dist(p.x, p.z, a.x, a.z) < dist(b.x, b.z, a.x, a.z) ? p : b));
}
function brain(id: string, act: (d: Duo) => boolean, place: (d: Duo, t: Actor) => void) {
  Brains.add(id, (w, a, dt) => {
    a.stamina = Math.min(a.stats.maxStamina, a.stamina + 22 * dt); const o = leaderOf(w, a); if (!o) return;
    if (o.setup) { const mark = `${o.id}:${o.setup.level}:${o.setup.stats.power.toFixed(2)}:${o.setup.stats.maxHp.toFixed(0)}`; if (a.mem.tuned !== mark) { a.mem.tuned = mark; keepPace(a, o); } }
    const d: Duo = { w, a, o, t: null, now: w.state.time, dt, dangers: dangersFor(w, 'heroes') };
    if (a.action?.id === 'dodge' || a.action?.id === 'stagger') return; if (w.state.run.phase === 'hub') { if (!catchUp(d)) follow(d); return; }
    if (evade(d)) return; const busy = !!a.action && a.action.phase !== 'recover'; if (busy) return;
    // Aufheben geht vor Mechanik: Zu zweit ist sie leichter. Nur vor einer Flut muss es vorher zu Ende gehen, sonst erst in Sicherheit.
    const ord = currentOrder(w), down = ord ? fallen(d) : null, first = !!down && (ord!.kind !== 'safe' || dist(a.x, a.z, down.x, down.z) / a.stats.moveSpeed + (1 - down.revive) * 3 + 1.6 < ord!.until - d.now);
    if (first && rescue(d)) return; if (obey(d)) return; if (rescue(d)) return; const holding = d.now - (a.mem.holding ?? -9) < 0.3; if (holding) a.mem.lostT = 0; else if (catchUp(d)) return;
    // Wüste: erst aus dem Licht, dann kämpfen; wer im Schatten abkühlt, greift von dort aus an
    d.t = chooseTarget(d); const cool = shadeFor(w, a, !!d.t, o); if (cool && dist(a.x, a.z, cool.x, cool.z) > 0.5) { insight.ear?.does(a, 'shade'); walkTo(w, a, cool.x, cool.z, 1.1); a.intent.face = null; return; }
    if (act(d)) return; const t = d.t; if (!t) { if (!cool) follow(d); return; } if (cool) { a.intent.face = angleTo(a.x, a.z, t.x, t.z); return; }
    if ((ord && ord.kind !== 'near' && holding) || (ord?.kind === 'near' && a.defId !== 'c_guardian' && dist(a.x, a.z, o.x, o.z) > ord.r * 0.35)) { a.intent.face = angleTo(a.x, a.z, t.x, t.z); return; } // im Lichtkreis bleiben statt pendeln
    place(d, t); if (a.mem.navOk === false && !a.intent.cast && !lineClear(w, a.x, a.z, t.x, t.z)) { a.mem.skipId = t.id; a.mem.skipUntil = d.now + 4; a.mem.target = 0; follow(d); }
  });
}
const lowest = (d: Duo, max: number): Actor | null => { let b: Actor | null = null, bf = max; for (const h of d.w.heroes) { if (!d.w.isAlive(h)) continue; const f = h.hp / h.stats.maxHp; if (f < bf) { bf = f; b = h; } } return b; };
/** Wirkung ohne Vorbereitung erst, wenn die Fähigkeit schon `sec` Sekunden bereitsteht: Bis dahin wartet sie auf eine Kombination. */
function idle(d: Duo, id: string, sec: number): boolean { const r = (d.a.mem.readyAt ??= {}) as Record<string, number>; if (!off(d, id)) { delete r[id]; return false; } r[id] ??= d.now; return d.now - r[id]! >= sec; }

brain('c_guardian', (d) => {
  const { w, a, o, t } = d; const hurt = lowest(d, 0.6); if (hurt && cast(d, 'cg_ward', hurt)) return true; if (!t) return false;
  const near = w.enemiesOf(a, a.x, a.z, 6.5).filter(engaged); if (off(d, 'cg_challenge') && (near.length >= 3 || near.some((b) => b.mem.target === o.id && (b.elite.length > 0 || o.hp < o.stats.maxHp * 0.6))) && a.hp > a.stats.maxHp * 0.3 && cast(d, 'cg_challenge', a)) return true;
  if ((statusOf(t, 'freeze') || t.action?.id === 'stagger' || idle(d, 'cg_crush', statusOf(t, 'chill') ? 7 : 3)) && cast(d, 'cg_crush', t)) return true;
  if ((t.action?.phase === 'windup' || w.enemiesOf(a, a.x, a.z, 3).length > 2) && !t.boss && cast(d, 'cg_bash', t)) return true; return cast(d, 'cg_strike', t);
}, meleeSpot);
brain('c_arcanist', (d) => {
  const { t } = d; if (!t) return false; const c = cluster(d, t, 4);
  if (statusOf(t, 'wet') && cast(d, 'ca_chain', t)) return true;
  if (c.n >= 3 && off(d, 'ca_rift') && cast(d, 'ca_rift', t, c)) return true;
  if ((statusOf(t, 'mark') || statusOf(t, 'poison') || c.n >= 2 || t.boss) && !statusOf(t, 'chill') && cast(d, 'ca_fire', t, c.n > 1 ? c : undefined)) return true;
  if ((c.n >= 2 || t.elite.length > 0 || t.boss) && cast(d, 'ca_frost', t, c.n > 1 ? c : undefined)) return true;
  if (idle(d, 'ca_chain', 4) && cast(d, 'ca_chain', t)) return true; return cast(d, 'ca_bolt', t);
}, (d, t) => rangedSpot(d, t, 7.5));
brain('c_hunter', (d) => {
  const { w, a, t } = d; if (!t) return false; const close = w.nearest(a.x, a.z, 3, (b) => b.team !== a.team && engaged(b) && !b.boss);
  if (close && cast(d, 'ch_trap', close)) return true;
  if (off(d, 'ch_mark')) {
    // Steht etwas Gefährliches in der Nähe, gilt das Zeichen ihm und Renn nimmt es selbst aufs Korn, solange der Spieler nichts anderes angreift.
    const peril = (b: Actor) => (b.boss ? 100 : 0) + (b.elite.length ? 20 : 0) + (Enemies.find(b.defId)?.cost ?? 0), prey = w.query(a.x, a.z, 14, (b) => b.team !== a.team && engaged(b) && seen(w, a, b)).sort((p, q) => peril(q) - peril(p))[0];
    if (prey && !statusOf(prey, 'mark') && (peril(prey) >= 4 || prey === t) && cast(d, 'ch_mark', prey)) { if (!leaderFocus(w, d.o)) a.mem.target = prey.id; return true; }
  }
  if ((statusOf(t, 'freeze') || statusOf(t, 'mark') || idle(d, 'ch_pierce', 4)) && cast(d, 'ch_pierce', t)) return true; if (idle(d, 'ch_venom', 1.5) && cast(d, 'ch_venom', t)) return true; return cast(d, 'ch_arrow', t);
}, (d, t) => rangedSpot(d, t, 8.5));
brain('c_healer', (d) => {
  const { w, a, o, t } = d, hurt = lowest(d, 0.68); if (hurt && cast(d, 'he_heal', hurt)) return true;
  if (w.isAlive(o) && t && o.shield <= 0 && (o.hp < o.stats.maxHp * 0.8 || !!threatAt(d.dangers, o.x, o.z, o.radius, 1)) && cast(d, 'he_shield', o)) return true;
  if (!t) { const some = lowest(d, 0.9); return !!some && cast(d, 'he_heal', some); }
  if (w.isAlive(o) && dist(o.x, o.z, t.x, t.z) < 6 && cast(d, 'he_bless', o)) return true;
  if (cluster(d, t, 6).n >= 2 && !statusOf(t, 'soulbind') && cast(d, 'he_bind', t)) return true; void a; return cast(d, 'he_bolt', t);
}, (d, t) => rangedSpot(d, t, 7.5));
