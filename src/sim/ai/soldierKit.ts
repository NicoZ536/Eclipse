/** Handgriffe der Soldaten: Aufrichten, Marschtakt, Pfahlreihen. Ohne Bezug zu den Hirnen, damit die Daten sie benutzen können. */
import type { SoldierId } from '../../contracts/ids';
import type { Actor, Zone } from '../../contracts/sim';
import { rolls } from '../combat/guard';
import type { World } from '../World';
import { angleDiff, angleTo, clamp, dist } from '../../core/math';
import { playAnim } from '../combat/actions';
import { Abilities } from '../registry';
import { area, beam } from './kit';
import { navOf } from './nav';

// ---------------------------------------------------------------- Feldhelfer
/** s am Gefallenen */ export const RAISE = 4;
/** mit so viel Leben steht er wieder auf */ const RISEN_HP = 0.45;
/** so viel Schaden (Anteil des Lebens) während des Aufrichtens bringt den Helfer davon ab */ const DISTURB = 0.05;
/** Umkreis, in dem ein Helfer Gefallene im Blick behält */ export const TEND_R = 18;
const RAISABLE: Partial<Record<string, true>> = { sol_pike: true, sol_shield: true, sol_crossbow: true, sol_drum: true, sol_medic: true, sol_hook: true, sol_sapper: true } satisfies Partial<Record<SoldierId, true>>;
/** Ein Gefallener lässt sich genau einmal aufrichten, Elite und Helfer eines Hauptmanns gar nicht. */
export const raisable = (a: Actor, b: Actor) => b.dead && b.kind === 'enemy' && b.team === a.team && !!RAISABLE[b.defId] && !b.mem.risen && !b.ownerId && !b.elite.length && !b.boss && b.mem.roomId === a.mem.roomId;
/** Läuft für jeden Helfer: Gefallene in seiner Nähe bleiben liegen, statt zu vergehen. */
export function tend(w: World, a: Actor) { if ((w.state.tick + a.id) % 6) return; for (const b of w.state.actors) if (raisable(a, b) && dist(a.x, a.z, b.x, b.z) < TEND_R) { b.fallen = true; b.mem.tended = w.state.time; } }
/** Läuft für jeden Gefallenen: Ist kein Helfer mehr da, vergeht er wie jeder andere. */
export function layInWait(w: World, b: Actor) { if (w.state.time - b.mem.tended > 0.4) b.fallen = false; else b.deadT = Math.min(b.deadT, 0.9); }
/** Verbandstuch unter dem Gefallenen: So lange muss man den Helfer stören. */
export function dressing(w: World, a: Actor, onTick: unknown) { const b = w.actor(a.mem.patient); a.mem.raiseHp = a.hp + a.shield; if (b) w.spawnZone({ look: 'field_dressing', element: 'spirit', team: a.team, ownerId: a.id, x: b.x, z: b.z, rot: b.facing, shape: { k: 'circle', r: 1.3 }, life: RAISE, tags: ['mark'], mem: { onTick } }); }
export const raise = {
  /** false = gestört, abbrechen */
  tick(w: World, a: Actor, t: number, dt: number): boolean {
    const b = w.actor(a.mem.patient); if (!b?.dead || b.mem.risen) return false; b.fallen = true; b.mem.tended = w.state.time;
    if (a.hp + a.shield < a.mem.raiseHp - a.stats.maxHp * DISTURB) { w.emit({ type: 'fx', fx: 'raise_broken', x: b.x, z: b.z, r: 1.3, element: 'spirit' }); a.mem.next = Math.max(a.mem.next ?? 0, w.state.time + 1.2); return false; }
    if (t <= dt || Math.floor(t / 0.8) !== Math.floor((t - dt) / 0.8)) beam(w, 'raise_thread', a, b, 'spirit'); return true;
  },
  /** Dieselbe Person mit derselben Kennung: Der Kampf zählt sie wieder mit. Beute und Erfahrung gab es schon (mem.risen, siehe director). */
  done(w: World, a: Actor) {
    const b = w.actor(a.mem.patient); if (!b?.dead || b.mem.risen) return; a.mem.patient = 0;
    b.dead = false; b.deadT = 0; b.fallen = false; b.hp = b.stats.maxHp * RISEN_HP; b.poise = b.maxPoise; b.shield = 0; b.statuses = []; b.cooldowns = {}; b.kx = b.kz = 0; b.action = null; b.guarding = false; b.stamina = b.stats.maxStamina;
    Object.assign(b.mem, { risen: true, buried: false, alert: true, alarmed: true, empty: false, patient: 0, slotUntil: 0, lastCast: '', next: w.state.time + 1.1 }); playAnim(b, 'revive', 0.8); w.status(b, 'invulnerable', 0.5);
    w.emit({ type: 'fx', fx: 'raise_up', x: b.x, z: b.z, r: 1.6, element: 'spirit' });
  },
};

// ---------------------------------------------------------------- Trommlerin
export const DRUM_R = 7.5;
/** Jeder Schlag treibt alle im Kreis an; hört sie auf, ist es nach einer Sekunde vorbei. */
export function drumRoll(w: World, a: Actor, t: number, dt: number) {
  if (t > dt && Math.floor(t / 0.75) === Math.floor((t - dt) / 0.75)) return; w.emit({ type: 'fx', fx: 'drum_beat', x: a.x, z: a.z, r: DRUM_R, element: 'fire' });
  for (const b of w.query(a.x, a.z, DRUM_R, (x) => x.team === a.team && x !== a && !x.boss)) { w.status(b, 'haste', 1.1, { src: a }); w.status(b, 'empower', 1.1, { src: a }); }
}

// ---------------------------------------------------------------- Schanzgräber
/** Halbe Länge der Reihe */ const HALF = 2.4;
/** Schläge bis zum Bruch; schwere zählen doppelt */ const TOUGH = 3;
/** s, die die Reihe steht */ export const STAKES = 8;
/**
 * Eine Pfahlreihe quer vor dem Ziel. Sie ist keine Wand, sondern drückt Helden zurück und bremst sie: Mit Mühe kommt jeder hindurch,
 * eine Ausweichrolle geht glatt durch. So sperrt sie niemanden ein, und der Wegfinder braucht nichts von ihr zu wissen.
 */
export function driveStakes(w: World, a: Actor, x: number, z: number, aim: number) {
  const n = navOf(w), rot = aim + Math.PI / 2, fx = Math.sin(rot), fz = Math.cos(rot); if (!n.fits(x, z, 0.3)) return; const reach = [0, 0];
  [1, -1].forEach((s, i) => { while (reach[i]! < HALF && n.fits(x + fx * s * (reach[i]! + 0.4), z + fz * s * (reach[i]! + 0.4), 0.3)) reach[i]! += 0.4; });
  const l = reach[0]! + reach[1]!; if (l < 1.2) return; for (const o of w.state.zones) if (o.ownerId === a.id && o.look === 'stakes') o.mem.done = true; // jeder hält nur eine Reihe
  area(w, a, { x: x - fx * reach[1]!, z: z - fz * reach[1]!, rot, shape: { k: 'rect', l, w: 0.9 }, look: 'stakes', element: 'physical', arm: 0.8, life: STAKES, dmg: 0.7, knockback: 0, tags: ['stakes'], mem: { left: TOUGH, seen: {}, onTick: holdLine } });
}
function holdLine(w: World, z: Zone, dt: number) {
  const m = z.mem; if (m.spec) { m.spec = undefined; z.tags.push('mark'); } // nach dem Aufbrechen nur noch ein Hindernis
  const len = z.shape.k === 'rect' ? z.shape.l : 0, fx = Math.sin(z.rot), fz = Math.cos(z.rot);
  for (const h of w.query(z.x + fx * len / 2, z.z + fz * len / 2, len / 2 + 0.5, (b) => b.team !== z.team)) {
    if (rolls(w, h)) continue; const dx = h.x - z.x, dz = h.z - z.z, along = dx * fx + dz * fz, side = dx * fz - dz * fx; if (along < -0.2 || along > len + 0.2 || Math.abs(side) > 0.45 + h.radius) continue;
    w.push(h, z.rot + (side >= 0 ? Math.PI / 2 : -Math.PI / 2), 2.2 * dt); if (!w.has(h, 'slow')) w.status(h, 'slow', 0.3);
  }
  for (const h of w.state.actors) {
    if (h.team === z.team || h.dead || h.action?.phase !== 'active' || m.seen[h.id] === h.anim.seq) continue; const d = Abilities.find(h.action.id), s = d?.hits?.[0]; if (!s) continue;
    const k = clamp((h.x - z.x) * fx + (h.z - z.z) * fz, 0, len), px = z.x + fx * k, pz = z.z + fz * k, ox = s.origin === 'aim' ? h.action.aimX : h.x, oz = s.origin === 'aim' ? h.action.aimZ : h.z, gap = dist(ox, oz, px, pz), sh = s.shape, off = Math.abs(angleDiff(h.action.aim, angleTo(ox, oz, px, pz)));
    const hit = gap < 0.6 || (sh.k === 'cone' ? gap < sh.r + 0.3 && off < sh.arc / 2 + 0.3 : sh.k === 'rect' ? gap < sh.l + 0.3 && off < 0.5 : gap < sh.r + (sh.k === 'circle' ? sh.offset ?? 0 : 0)); if (!hit) continue;
    m.seen[h.id] = h.anim.seq; chop(w, z, s.heavy || d!.tags.includes('heavy') ? 2 : 1, px, pz);
  }
  for (const p of w.state.projectiles) { if (p.team === z.team || p.mem.stakes === z.id) continue; const dx = p.x - z.x, dz = p.z - z.z, along = dx * fx + dz * fz; if (along < -0.2 || along > len + 0.2 || Math.abs(dx * fz - dz * fx) > 0.5 + p.radius) continue; p.mem.stakes = z.id; chop(w, z, p.mem.spec?.heavy ? 2 : 1, p.x, p.z); }
}
/** `progress` zeigt den Schaden der Reihe: 0 heil, 1 zerschlagen */
function chop(w: World, z: Zone, n: number, x: number, y: number) {
  const m = z.mem; if (m.left <= 0) return; m.left -= n; z.progress = clamp(1 - m.left / TOUGH, 0, 1); w.emit({ type: 'fx', fx: m.left > 0 ? 'stakes_hit' : 'stakes_break', x, z: y, r: m.left > 0 ? 0.8 : 2.4, element: 'physical', dir: z.rot }); if (m.left <= 0) m.done = true;
}
