/** Gemeinsame Taktik der Gegner: Angriffsplätze, Umkreisen, Abstand, Flanken, Rückzug, Fähigkeitswahl. */
import type { Actor } from '../../contracts/sim';
import type { AbilityDef, EnemyDef } from '../../contracts/defs';
import type { World } from '../World';
import { Abilities, Enemies } from '../registry';
import { angleDiff, angleTo, dist, hypot } from '../../core/math';
import { canCast, setAction } from '../combat/actions';
import { lineClear } from '../movement';
import { heading, navOf, walkTo } from './nav';
import { grope, isBlind, lured } from '../world/noise';
import { pickTarget, statusOf } from './senses';
import { isGroup } from '../party';
import { dangersFor, safeSpot, threatAt } from './danger';
import { insight, type Verdict } from './insight';
import { barredFor, rangeOf, temper } from './temper';

/** Situation eines Gegners in diesem Tick */
export interface Ctx { w: World; a: Actor; def: EnemyDef; t: Actor; /** Abstand Rand zu Rand */ gap: number; d: number; dir: number; now: number; dt: number }

// ---------------------------------------------------------------- Angriffsplätze
/** So viele Angreifer dürfen gleichzeitig auf ein Ziel losgehen; der Rest umkreist es. */
const MELEE_CAP = { wanderer: 2.4, veteran: 3, nightmare: 3.5, eclipse: 4 } as const, RANGED_CAP = { wanderer: 2, veteran: 3, nightmare: 3, eclipse: 4 } as const;
const slotCost = (d: EnemyDef, a: Actor) => (d.role === 'swarm' ? (d.cost <= 0.5 ? 0.5 : 0.8) : d.role === 'tank' || d.role === 'bruiser' ? 1.4 : 1) * (a.elite.length ? 1.2 : 1);
/** So lange (s) steht jemand in der Gruppe höchstens an, bevor andere ihm den Vortritt lassen */
const PATIENCE = 4;
/** Globaler Taktgeber für Atempausen normaler Gegner */
const REST = 0.7;
export const holdsSlot = (c: Ctx) => c.a.mem.slotOn === c.t.id && c.a.mem.slotUntil > c.now;
/** `force`: Schwergewichte warten nicht, belegen aber ihren Anteil, sodass andere zurückstehen. */
export function requestSlot(c: Ctx, ranged = false, hold = 2.6, force = false): boolean {
  const { w, a, t, now } = c, m = a.mem; if (a.mem.freeSlots || temper(a, 'eager') || (holdsSlot(c) && !!m.slotRanged === ranged)) return true; if ((m.next ?? 0) > now) return false;
  // In der Gruppe versperrt ein Schwergewicht niemandem für immer den Weg: Wer lange ansteht, rechnet es nicht mehr mit.
  const group = isGroup(w), wait = m.wait?.[+ranged] as Wait | undefined, late = group && wait?.on === t.id && now - wait.at < 3 && now - wait.from > PATIENCE;
  let used = 0; for (const b of w.state.actors) if (b !== a && !b.dead && b.mem.slotOn === t.id && b.mem.slotUntil > now && !!b.mem.slotRanged === ranged && !(late && b.mem.slotForce)) used += b.mem.slotCost;
  const cost = slotCost(c.def, a), cap = (ranged ? RANGED_CAP : MELEE_CAP)[w.state.spec.difficulty];
  if (!force && ((used > 0 && used + cost > cap + 0.01) || (group && yieldsTo(w, a, t, now, ranged)))) { if (group) { if (wait && now - wait.at < 3) { wait.on = t.id; wait.at = now; } /* die Wartezeit zählt auch nach einem Zielwechsel weiter */ else (m.wait ??= {})[+ranged] = { on: t.id, from: now, at: now } satisfies Wait; } insight.ear?.slot(a, t, false, used, cap); return false; }
  insight.ear?.slot(a, t, true, used, cap); if (m.wait) delete m.wait[+ranged]; if (group) m.slotForce = force; m.slotOn = t.id; m.slotUntil = now + hold; m.slotCost = cost; m.slotRanged = ranged; return true;
}
/** Anstehen je Platzart: bei wem, seit wann, zuletzt gefragt */ interface Wait { on: number; from: number; at: number }
/** In der Gruppe bleibt es voll: Leichte schlüpften sonst in jede Lücke, und ein Ritter käme den ganzen Kampf nicht dran. Wer lange ansteht, bekommt den nächsten Platz. */
function yieldsTo(w: World, a: Actor, t: Actor, now: number, ranged: boolean): boolean {
  const own = a.mem.wait?.[+ranged] as Wait | undefined, mine = own?.on === t.id ? own.from : now;
  for (const b of w.state.actors) { const q = b.mem.wait?.[+ranged] as Wait | undefined; if (q && b !== a && !b.dead && b.team === a.team && q.on === t.id && now - q.at < 0.2 && now - q.from > PATIENCE && q.from < mine) return true; }
  return false;
}
export function releaseSlot(a: Actor) { a.mem.slotUntil = 0; }

/** Startet eine Fähigkeit, wenn Reichweite, Abklingzeit und Sicht passen. Setzt die Atempause danach. */
const SPELL_ANIMS = ['cast', 'castUp', 'castGround', 'channel', 'summon', 'shout'];
/** Festgesetzte stürmen und springen nicht, Verstummte zaubern nicht. */
function hindered(a: Actor, d: AbilityDef): boolean {
  if (((d.lunge ?? 0) > 1 || d.tags.includes('blink')) && statusOf(a, 'root')) return true;
  return d.element !== 'physical' && SPELL_ANIMS.includes(d.anim) && !!statusOf(a, 'silence');
}
export function use(c: Ctx, id: string, rest: [number, number] = [0.8, 1.6], o: { min?: number; sight?: boolean; aim?: { x: number; z: number }; target?: Actor } = {}): boolean {
  const { w, a, now } = c, d = Abilities.get(id), t = o.target ?? c.t, gap = o.target ? Math.max(0, dist(a.x, a.z, t.x, t.z) - a.radius - t.radius) : c.gap, range = rangeOf(a, d);
  if (a.action || (a.mem.next ?? 0) > now || gap + a.radius > range || (o.min && gap < o.min) || canCast(w, a, d) !== 'ok' || hindered(a, d)) { if (insight.ear) explain(c, d, gap, range, o.min ?? 0); return false; }
  if ((o.sight ?? true) && !lineClear(w, a.x, a.z, t.x, t.z, 0.1, true)) { insight.ear?.weigh(a, id, 'sight'); return false; }
  // Erst ausrichten, dann zuschlagen: kein Angriff aus dem Rücken heraus.
  const dir = angleTo(a.x, a.z, t.x, t.z); if (t.team !== a.team && d.aim !== 'self' && Math.abs(angleDiff(a.facing, dir)) > 0.9) { a.intent.face = dir; insight.ear?.weigh(a, id, 'turn'); return false; }
  insight.ear?.weigh(a, id, 'ok', gap, range - a.radius); const i = a.intent; i.cast = id; i.targetId = t.id; i.aimX = o.aim?.x ?? t.x; i.aimZ = o.aim?.z ?? t.z; i.mx = i.mz = 0; i.face = null; i.guard = false;
  const len = d.windup + d.active + d.recover; a.mem.next = now + len + (w.rng.range(rest[0], rest[1]) * REST * (a.mem.tempo ?? 1)) / (temper(a, 'aggression') ?? 1); if ((a.mem.slotUntil ?? 0) > now) a.mem.slotUntil = now + len + 0.1; a.mem.lastCast = id; if (a.mem.tempo < 1) a.mem.hurry = id; return true;
}
/** Nennt der Meldestelle den ersten Grund, in derselben Reihenfolge wie die Prüfung in `use` */
function explain(c: Ctx, d: AbilityDef, gap: number, range: number, min: number) {
  const { a, w, now } = c, say = (v: Verdict, have?: number, need?: number) => insight.ear!.weigh(a, d.id, v, have, need), can = canCast(w, a, d);
  if (a.action) say('busy'); else if ((a.mem.next ?? 0) > now) say('rest', a.mem.next - now); else if (gap + a.radius > range) say('far', gap, range - a.radius); else if (min && gap < min) say('near', gap, min);
  else if (barredFor(a, d.id)) say('barred'); else if (can !== 'ok') say(can === 'none' ? 'disabled' : can, can === 'cooldown' ? a.cooldowns[d.id] : can === 'energy' ? a.energy : a.stamina, can === 'energy' ? d.energy : d.stamina); else say('hindered');
}
export const ready = (c: Ctx, id: string) => (c.a.cooldowns[id] ?? 0) <= 0 && (c.a.mem.next ?? 0) <= c.now;

// ---------------------------------------------------------------- Bewegung
const faceTarget = (c: Ctx) => { c.a.intent.face = c.dir; c.a.intent.targetId = c.t.id; c.a.intent.aimX = c.t.x; c.a.intent.aimZ = c.t.z; };
/** Abstoßung von Gefährten, damit Gruppen nicht verklumpen */
export function spread(c: Ctx, r = 1.5) {
  const { w, a } = c, i = a.intent, near = w.grid.take(), n = w.grid.collect(a.x, a.z, r + a.radius, near); let sx = 0, sz = 0;
  for (let k = 0; k < n; k++) { const b = near[k]!; if (b === a || b.dead || b.team !== a.team) continue; const dx = a.x - b.x, dz = a.z - b.z, d = hypot(dx, dz) || 0.01, rr = r + (a.radius + b.radius) * 0.5; if (d < rr) { sx += (dx / d) * (1 - d / rr); sz += (dz / d) * (1 - d / rr); } }
  w.grid.give(near);
  if (!sx && !sz) return; i.mx += sx * 0.8; i.mz += sz * 0.8; const l = hypot(i.mx, i.mz); if (l > 1) { i.mx /= l; i.mz /= l; }
}
export function approach(c: Ctx, speed = 1) {
  const m = c.a.mem; insight.ear?.does(c.a, 'approach', c.t);
  if (walkTo(c.w, c.a, c.t.x, c.t.z, speed, c.t.id)) m.shutOut = 0;
  else if ((m.shutOut = (m.shutOut ?? 0) + c.dt) > 2.5) { m.shutOut = 0; m.skipId = c.t.id; m.skipUntil = c.now + 6; m.target = 0; } // ausgesperrt: anderes Ziel oder Suche
  if (c.gap < 5) faceTarget(c); spread(c, 1);
}
/** Umkreist das Ziel im gewünschten Abstand und wechselt gelegentlich die Richtung. */
export function orbit(c: Ctx, r: number, speed = 0.6) {
  const { w, a, now } = c, m = a.mem; if (c.gap > r + 4) return approach(c, 1); insight.ear?.does(a, 'orbit', c.t);
  if (m.orbitUntil === undefined || now > m.orbitUntil) { m.orbitUntil = now + w.rng.range(1.4, 3.2); m.orbitSide = w.rng.chance(0.5) ? 1 : -1; m.orbitPause = w.rng.chance(0.3); }
  const err = c.gap - r, radial = Math.max(-1, Math.min(1, err * 0.7)), side = m.orbitPause ? 0 : m.orbitSide * (1 - Math.abs(radial) * 0.6);
  const vx = Math.sin(c.dir) * radial + Math.cos(c.dir) * side, vz = Math.cos(c.dir) * radial - Math.sin(c.dir) * side;
  if (side && now > (m.sightAt ?? 0) && !lineClear(w, a.x + Math.cos(c.dir) * Math.sign(side) * 0.8, a.z - Math.sin(c.dir) * Math.sign(side) * 0.8, c.t.x, c.t.z, 0.1, true)) { m.orbitSide = -m.orbitSide; m.orbitUntil = now + 1.5; m.sightAt = now + 0.4; } // nicht um die Ecke kreisen
  stepSafely(c, vx, vz, speed); faceTarget(c); spread(c);
}
/** Geht in Richtung (vx, vz), sofern dort Boden ist; sonst kreist er andersherum und findet zurück zum Weg. */
function stepSafely(c: Ctx, vx: number, vz: number, speed: number) {
  const { w, a } = c, l = hypot(vx, vz); if (l < 0.05) return; const n = navOf(w), k = 1.3 / l;
  if (n.walkable(a.x, a.z, a.x + vx * k, a.z + vz * k, a.radius)) { const s = Math.min(1, l) / l; a.intent.mx = vx * s; a.intent.mz = vz * s; a.intent.speed = speed; } else { a.mem.orbitSide = -a.mem.orbitSide; if (!n.fits(a.x, a.z, a.radius)) walkTo(w, a, c.t.x, c.t.z, speed, c.t.id); }
}
/** Hält Schussabstand und Sichtlinie. Liefert true, wenn die Stellung taugt. */
export function keepDistance(c: Ctx, keep = c.def.keep, speed = 1): boolean {
  const { w, a } = c, sight = lineClear(w, a.x, a.z, c.t.x, c.t.z, 0.1, true); if (!sight) c.a.mem.closeUntil = c.now + 0.5; if (c.a.mem.closeUntil > c.now || c.gap > keep * 1.25) { approach(c, speed); return sight; }
  if (c.gap < keep * 0.6) { retreat(c, speed); return true; }
  orbit(c, keep * 0.95, 0.5 * speed); return true;
}
/** Versuchte Richtungen, vom Ziel weg gerechnet */ const FAN = [0, 0.5, -0.5, 1, -1, 1.5, -1.5];
/** Weicht vom Ziel zurück und wählt die freieste Richtung. */
export function retreat(c: Ctx, speed = 1): boolean {
  const { w, a } = c, n = navOf(w), away = c.dir + Math.PI; let best = NaN, bs = -Infinity;
  for (const o of FAN) { const an = away + o; let free = 0; for (let s = 1; s <= 4; s++) { if (!n.fits(a.x + Math.sin(an) * s, a.z + Math.cos(an) * s, a.radius)) break; free = s; } const v = free - Math.abs(o) * 1.1 + (a.mem.fleeSide ?? 0) * o * 0.2; if (free >= 1 && v > bs) { bs = v; best = an; } }
  faceTarget(c); if (Number.isNaN(best)) return false; insight.ear?.does(a, 'retreat', c.t); a.intent.mx = Math.sin(best); a.intent.mz = Math.cos(best); a.intent.speed = speed; a.intent.face = c.gap > 5 ? null : c.dir; spread(c, 1); return true;
}
/** Bewegt sich in den Rücken des Ziels. true, sobald die Flanke erreicht ist. */
export function flank(c: Ctx, r = 1.4, speed = 1): boolean {
  const { a, t } = c, off = angleDiff(t.facing + Math.PI, angleTo(t.x, t.z, a.x, a.z)); if (Math.abs(off) < 0.75) return true;
  if (c.gap > 5) { approach(c, speed); return false; } insight.ear?.does(a, 'flank', t);
  if (Math.abs(off) < 2.4 || !a.mem.flankSide) a.mem.flankSide = off > 0 ? -1 : 1; // frontal gegenüber: bei der gewählten Seite bleiben
  const s = a.mem.flankSide as number, an = angleTo(t.x, t.z, a.x, a.z) + s * 0.7, R = Math.max(r, Math.min(c.gap, 3)) + t.radius + a.radius;
  if (!walkTo(c.w, a, t.x + Math.sin(an) * R, t.z + Math.cos(an) * R, speed)) approach(c, speed); faceTarget(c); return false;
}
/** Vorlauf in Sekunden: reicht zu Fuß aus der Mitte einer üblichen Fläche */
const EVADE_AHEAD = 1.1;
/** Verlässt feindliche Flächen und angekündigte Hiebe. */
export function sidestep(c: Ctx, useDodge: boolean): boolean {
  const { w, a } = c, list = dangersFor(w, a.team), hit = list.length ? threatAt(list, a.x, a.z, a.radius, EVADE_AHEAD) : null; if (!hit) return false;
  if (a.mem.evadeSrc !== hit.srcId || (a.mem.evadeAt ?? 0) + 1.2 < c.now) { a.mem.evadeSrc = hit.srcId; a.mem.evadeAt = c.now; a.mem.evade = w.rng.chance(useDodge ? 0.45 : 0.6); }
  if (!a.mem.evade) return false; const p = safeSpot(w, a, list, undefined, EVADE_AHEAD); if (!p) return false; insight.ear?.does(a, 'evade', hit.srcId);
  const an = angleTo(a.x, a.z, p.x, p.z); a.intent.mx = Math.sin(an); a.intent.mz = Math.cos(an); a.intent.speed = 1; a.intent.face = useDodge ? null : c.dir;
  if (useDodge && hit.in > 0 && hit.in < 0.3 && (a.mem.dodgeAt ?? 0) < c.now) { a.intent.dodge = true; a.mem.dodgeAt = c.now + w.rng.range(3.5, 5.5); } return true;
}
/** Wer gerade ausgewichen ist, wartet vor der Fläche, statt vor dem Einschlag wieder hineinzulaufen. */
export function holdOutside(w: World, a: Actor) {
  const m = a.mem, i = a.intent, l = hypot(i.mx, i.mz); if (!m.evade || l < 0.05 || i.dodge || w.state.time - (m.evadeAt ?? -9) > 1.5) return;
  const list = dangersFor(w, a.team), k = (a.radius + 0.3) / l; if (!list.length || threatAt(list, a.x, a.z, a.radius, EVADE_AHEAD)) return;
  if (threatAt(list, a.x + i.mx * k, a.z + i.mz * k, a.radius, EVADE_AHEAD)) { i.mx = i.mz = 0; insight.ear?.does(a, 'hold'); }
}
/** Gefährte im Umkreis, der die Bedingung erfüllt; der mit dem kleinsten Lebensanteil zuerst */
export function weakestAlly(c: Ctx, r: number, max: number): Actor | null {
  let best: Actor | null = null, bf = max; for (const b of c.w.query(c.a.x, c.a.z, r, (x) => x.team === c.a.team && x !== c.a && !x.boss)) { const f = b.hp / b.stats.maxHp; if (f < bf) { bf = f; best = b; } } return best;
}

// ---------------------------------------------------------------- Rahmen
/** Gemeinsamer Vorlauf: Schlaf, Regeneration, Alarm, Suche, Rückkehr. Liefert null, wenn das Hirn nichts weiter tun soll. */
export function begin(w: World, a: Actor, dt: number): Ctx | null {
  const m = a.mem, now = w.state.time, usual = Enemies.get(a.defId), keep = temper(a, 'keep'), def = keep === undefined ? usual : { ...usual, keep };
  a.stamina = Math.min(a.stats.maxStamina, a.stamina + (a.guarding ? 0 : 14) * dt);
  if (!m.born) { m.born = now || 1e-3; if (w.state.time > 1 && w.nearest(a.x, a.z, 20, (b) => b.team !== a.team)) setAction(a, 'spawn', 0, 0, a.ownerId ? 0.5 : 0.7, 'spawn'); m.next = now + w.rng.range(0.5, 1.3); return null; }
  // Rasende und Windschnelle erholen auch ihre Fähigkeiten schneller; die Ausholzeit bleibt fair.
  if (m.hurry && a.cooldowns[m.hurry]) { a.cooldowns[m.hurry]! *= Math.max(0.5, m.tempo); m.hurry = undefined; }
  if (m.lure && !a.action && isBlind(w, a) && !statusOf(a, 'taunt') && lured(w, a)) return null;
  if (!m.alert) a.hp = Math.min(a.stats.maxHp, a.hp + a.stats.maxHp * 0.08 * dt);
  if (!m.alert && !m.alarmAt && !statusOf(a, 'taunt')) { if ((w.state.tick + a.id) % 12) { if (m.hunch && isBlind(w, a) && grope(w, a)) return null; stroll(w, a, now); return null; } }
  if (a.action) { const t = m.target ? w.actor(m.target) : undefined; if (t && a.action.phase === 'windup') { const h = angleTo(a.x, a.z, t.x, t.z); a.intent.mx = Math.sin(h); a.intent.mz = Math.cos(h); } return null; }
  const t = pickTarget(w, a, def);
  if (!t) { if (m.alert) search(w, a, dt, now); else stroll(w, a, now); return null; }
  const d = dist(a.x, a.z, t.x, t.z); return { w, a, def, t, d, gap: Math.max(0, d - a.radius - t.radius), dir: angleTo(a.x, a.z, t.x, t.z), now, dt };
}
/** Ziel verloren: letzte bekannte Stelle absuchen, dann heimkehren und genesen. */
function search(w: World, a: Actor, dt: number, now: number) {
  const m = a.mem; if (!m.lostAt) m.lostAt = now; insight.ear?.does(a, now - m.lostAt < 3.5 && m.lastX !== undefined ? 'search' : 'home');
  if (now - m.lostAt < 3.5 && m.lastX !== undefined) { if (dist(a.x, a.z, m.lastX, m.lastZ) > 1) walkTo(w, a, m.lastX, m.lastZ, 0.7); else a.intent.face = a.facing + Math.sin(now * 2 + a.id) * 0.8; return; }
  if (dist(a.x, a.z, m.homeX, m.homeZ) > 1.5) { if (!walkTo(w, a, m.homeX, m.homeZ, 0.9)) m.homeX = a.x, m.homeZ = a.z; a.hp = Math.min(a.stats.maxHp, a.hp + a.stats.maxHp * 0.08 * dt); return; }
  m.alert = false; m.alarmed = false; m.alarmAt = 0; m.threat = {}; m.lostAt = 0;
}
/** Ruhiges Umherstreifen um den Ausgangspunkt; Gegner fern aller Helden schlafen. */
function stroll(w: World, a: Actor, now: number) {
  const m = a.mem; if ((w.state.tick + a.id) % 30 === 0) m.near = w.state.actors.some((h) => h.kind === 'player' && dist(h.x, h.z, a.x, a.z) < 38); if (!m.near) { insight.ear?.does(a, 'sleep'); return; } insight.ear?.does(a, 'stroll');
  if (m.strollAt === undefined || now > m.strollAt) { m.strollAt = now + w.rng.range(2.5, 6); m.strolling = w.rng.chance(0.55); const an = w.rng.range(0, 6.283), r = w.rng.range(0.5, 3); m.strollX = m.homeX + Math.sin(an) * r; m.strollZ = m.homeZ + Math.cos(an) * r; }
  if (m.strolling && dist(a.x, a.z, m.strollX, m.strollZ) > 0.5) { const h = heading(w, a, m.strollX, m.strollZ); if (h) { a.intent.mx = Math.sin(h); a.intent.mz = Math.cos(h); a.intent.speed = 0.35; } }
}
