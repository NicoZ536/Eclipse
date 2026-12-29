/**
 * Die zwölf Stellen der alten Straße. Jeder Schritt wartet auf seinen Auslöser, meldet Fertigstellung und lässt sich zurücksetzen.
 * Die Lage lehrt: Kein Schritt verlangt eine bestimmte Taste, jede Klasse kommt auch auf ihre eigene Weise durch.
 */
import { exact } from '../../../core/exact';
import type { Interactable } from '../../../contracts/sim';
import { CHIEF, GOALS } from '../../../data/prolog/lines';
import { angleTo, dist } from '../../../core/math';
import { knockDown } from '../../combat/downed';
import { stagger } from '../../combat/damage';
import { offerBoons } from '../api';
import { at, type PlaceId } from '../gen/prolog_sites';
import { nearestInteractable } from '../interactables';
import { order } from '../orders';
import { alive, bar, clearFoes, fetchStrays, isShut, say, spawn, speak, type Ctx, type Lesson } from './flow';
import { FIRST_BOONS, restore } from './things';
import { footing } from '../footing';

export interface Step {
  id: string; place: PlaceId; /** hier steht man nach einem Sturz oder Neustart wieder auf */ back: [number, number]; /** Wegweiser */ goal: [number, number]; /** Wegweiser zu etwas Beweglichem, solange es das gibt */ seek?: (c: Ctx) => { x: number; z: number } | null;
  aim(c: Ctx): string; /** Rastpunkt, den dieser Schritt eröffnet */ rest?: number;
  /** true = geschafft */ tick(c: Ctx): boolean; /** Was dieser Schritt an der Welt ändert, auch beim Fortsetzen */ done?(c: Ctx): void; /** zurück auf Anfang */ undo?(c: Ctx): void;
  /** Was hier weiterhilft */ need?(c: Ctx): Lesson | null;
}
/** So lange steht der Name der Mission im Bild (ui/hud/moments); vorher Gesagtes ginge unter, s */ const TITLE = 5.2;
const thing = (c: Ctx, event: string): Interactable | undefined => c.w.state.interactables.find((i) => i.data.event === event);
const used = (c: Ctx, event: string) => thing(c, event)?.state === 2;
/** Gefährte geht an einen Platz und schaut sich nach dem Spieler um. */
function post(c: Ctx, u: number, v: number, look = true) {
  const { mate, w, p } = c; if (!mate || !w.isAlive(mate)) return; const q = at(u, v); order(mate, q.x, q.z); if (look && dist(mate.x, mate.z, q.x, q.z) < 0.6) { const a = angleTo(mate.x, mate.z, p.x, p.z), d = exact.atan2(exact.sin(a - mate.facing), exact.cos(a - mate.facing)); mate.facing += d * Math.min(1, c.dt * 6); }
}
const start = (c: Ctx) => { if (c.f.on < 0) { c.f.on = 0; return true; } return false; };
const near = (c: Ctx): Lesson | null => (nearestInteractable(c.w.state.interactables, c.p.x, c.p.z) ? 'interact' : null);
/** Gemeinsamer Verlauf eines Kampfs: Auslöser, Aufstellung, bis alle liegen */
function fight(c: Ctx, begins: boolean, setup: () => void): boolean {
  if (c.f.on < 0) { if (!begins) return false; start(c); setup(); return false; } fetchStrays(c); return !alive(c).length;
}

export const STEPS: Step[] = [
  {
    id: 'road', place: 'road', back: [0, 0], goal: [26, 3.4], rest: 0, aim: () => GOALS.road,
    tick(c) {
      const { f, u } = c; if (f.t > TITLE) { say(c, 'road'); if (u > 11) say(c, 'road2'); }
      const way = [[7.5, 0.2], [15.5, 3], [22.8, 5.8]] as const, k = (f.s.k ??= 0) as number, [a, b] = way[k]!; if (f.t > 1.1) post(c, a, b); else if (c.mate && !f.s.resumed) order(c.mate, c.mate.x, c.mate.z); // steht erst wie im letzten Filmbild, geht dann voraus, bleibt stehen, wartet
      if (c.mate && k < 2 && exact.hypot(a - u, b - c.v) < 5.5) f.s.k = k + 1; return u > 20.5;
    },
    need: (c) => (c.u < 3 ? 'move' : null),
  },
  {
    id: 'crates', place: 'cart', back: [18, 4.2], goal: [28, 3.5], aim: () => GOALS.crates,
    tick(c) {
      const { w, f } = c; say(c, 'crates'); if (f.t < 25) post(c, 23.4, 6.1); else { say(c, 'crates2'); post(c, 25.8, 3.6, false); }
      const stack = w.state.interactables.filter((i) => i.data.stack); return stack.some((i) => i.state === 2) || f.t > 30;
    },
    done(c) {
      const { w } = c, stack = w.state.interactables.filter((i) => i.data.stack && i.state !== 2); for (const i of stack) { i.state = 2; w.emit({ type: 'fx', fx: 'break_crate', x: i.x, z: i.z, r: 0.8, element: 'physical' }); } bar(w, 'stack', false);
      if (c.f.s.id !== 'crates') return; for (const [u, v] of [[31, 3], [31.6, 4.4]] as const) { const q = at(u, v); w.spawnPickup({ kind: 'resource', resource: 'gold', ownerId: c.p.id, amount: 9, x: q.x, z: q.z }); } const q = at(32.4, 3.6); w.spawnPickup({ kind: 'potion', ownerId: c.p.id, amount: 1, x: q.x, z: q.z });
    },
    need: (c) => (c.u > 19 ? 'attack' : 'move'),
  },
  {
    id: 'first', place: 'cart', back: [22, 4], goal: [40, 2.8], aim: (c) => (c.f.on < 0 ? GOALS.road : GOALS.first),
    tick(c) {
      const { f } = c, won = fight(c, c.u > 31.2, () => { spawn(c, 'first', 38.5, -0.4); say(c, 'first', 0.4); });
      if (f.on >= 0 && f.on < 14 && !won) post(c, 31.4, 6.4, false); if (won) say(c, 'firstDone', 0.8); return won;
    },
    need: (c) => (c.f.on >= 0 ? 'attack' : null),
  },
  {
    id: 'shield', place: 'gorge', back: [47, -2.4], goal: [62, -3.6], aim: (c) => (c.f.on < 0 ? GOALS.road : GOALS.shield),
    tick(c) {
      const { f } = c, won = fight(c, c.u > 51, () => { spawn(c, 'shield', 61.5, -3.8); say(c, 'shield', 1.6); }), foe = alive(c)[0];
      if (foe && f.s.heavy) { f.s.heavy = false; foe.mem.broken = c.w.state.time + 3.5; foe.stamina = Math.min(foe.stamina, 40); stagger(c.w, foe); } // der schwere Hieb hat die Deckung gebrochen
      if (f.on > 9 && !f.did.heavy) say(c, 'shieldHint'); if (f.on >= 0 && f.on < 7 && !won) post(c, 52.5, -7, false); if (won) say(c, 'shieldDone', 0.6); return won;
    },
    done: (c) => bar(c.w, 'gorge', false), need: (c) => (c.f.on >= 0 ? 'heavy' : null),
  },
  {
    id: 'hollow', place: 'hollow', back: [68, -1.8], goal: [84, 2], aim: (c) => (c.f.on < 0 ? GOALS.road : GOALS.hollow),
    tick(c) {
      const { w, f } = c, won = fight(c, c.u > 73, () => { bar(w, 'cross', true); const q = at(83.5, -5); w.emit({ type: 'shake', x: q.x, z: q.z, power: 0.5 }); spawn(c, 'brute', 84.5, 1.4); say(c, 'hollow', 0.5); });
      if (f.s.struck) { f.s.struck = false; f.idle += 4; say(c, 'hollowHint'); } if (won) say(c, 'hollowDone', 0.8); return won;
    },
    done(c) { bar(c.w, 'cross', true); bar(c.w, 'hollow', false); }, need: (c) => (c.f.on >= 0 ? 'dodge' : null),
  },
  {
    id: 'bridge', place: 'bridge', back: [87.5, 2.8], goal: [112, 3], rest: 1, aim: (c) => (c.f.on < 0 ? GOALS.road : GOALS.bridge),
    tick(c) {
      const { f } = c, won = fight(c, c.u > 91.2, () => { spawn(c, 'archer', 113, 0.9); spawn(c, 'archer', 113.4, 4.9).mem.odd = true; say(c, 'bridge', 0.3); });
      if (f.s.struck) { f.s.struck = false; f.idle += 2.5; } if (won) say(c, 'bridgeDone', 0.6); return won;
    },
    done: (c) => bar(c.w, 'bridge', false), need: (c) => (c.f.on >= 0 && c.u < 108 ? 'block' : null),
  },
  {
    id: 'inn', place: 'inn', back: [121, 1.2], goal: [133.2, 6.2], rest: 2, aim: () => GOALS.inn,
    tick(c) {
      const { f, w, p } = c, open = used(c, 'prolog_chest'), found = w.lootOf(p.id).items.some((i) => i.uid.startsWith('strasse_')) || f.again; if (c.u > 119) { start(c); say(c, 'inn'); }
      if (f.on < 0) return false; if (f.on > 5 && !open) say(c, 'innChest'); if (open && found && !f.again) say(c, 'innWeapon', 0.4); if (open && f.again) say(c, 'again', 0.4); if (open || f.on > 40) say(c, 'innLever', 7);
      if (!open && f.on < 60) post(c, 129.6, -4.8); else post(c, 131.2, 4.4); return used(c, 'prolog_lever');
    },
    done(c) { for (const id of ['prolog_chest', 'prolog_lever']) { const i = thing(c, id); if (i && c.f.s.id !== 'inn') i.state = 2; } bar(c.w, 'yardIn', false); },
    need(c) { const it = c.w.lootOf(c.p.id).items.find((i) => i.uid.startsWith('strasse_')); if (it && c.p.setup && c.f.s.setup === undefined) c.f.s.setup = c.p.setup; if (it && c.f.s.setup === c.p.setup) return 'inventory'; return near(c); },
  },
  {
    id: 'yard', place: 'yard', back: [131, 0.6], goal: [156, -1], aim: (c) => (c.f.on < 0 ? GOALS.shrine : GOALS.yard),
    tick(c) {
      const { p } = c, won = fight(c, c.u > 142.5, () => { p.energy = p.stats.maxEnergy; p.cooldowns = {}; [[154, -1.6], [155, 0], [154, 1.6], [156.2, -2.6], [156.4, -0.8], [156.2, 1]].forEach(([u, v]) => spawn(c, 'pack', u!, v!)); say(c, 'yard', 0.3); });
      if (won) say(c, 'yardDone', 0.6); return won;
    },
    done: (c) => bar(c.w, 'yardOut', false), need: (c) => (c.f.on >= 0 && c.p.energy > 25 ? 'abilities' : null),
  },
  {
    id: 'shrine', place: 'shrine', back: [165.5, -4.6], goal: [170, -7], rest: 3, aim: () => GOALS.shrine,
    tick(c) {
      const { f, w, p } = c, given = (w.state.run.boons[p.id]?.length ?? 0) > 0; if (c.u > 162) { start(c); say(c, 'shrine', 0.4); }
      if (given) say(c, 'shrineDone', 0.5); if (f.on >= 0 && !given && f.on < 40) post(c, 168.6, -5.6); return given ? c.u > 172 || (f.s.t = (f.s.t ?? 0) + c.dt) > 3 : c.u > 177; // wer vorbeiläuft, läuft vorbei
    },
    need: near,
  },
  {
    id: 'ambush', place: 'windfall', back: [175.5, -3.4], goal: [195, 2.2], aim: (c) => (c.f.on < 0 ? GOALS.shrine : alive(c).length ? GOALS.ambush : GOALS.help.replace('{mate}', c.mate?.name ?? 'ihm')), seek: (c) => (c.f.on >= 0 && c.mate?.downed && !alive(c).length ? { x: c.mate.x, z: c.mate.z } : null),
    tick(c) {
      const { w, f, mate } = c;
      if (f.on < 0) {
        if (c.u < 184.5) return false; start(c); bar(w, 'trunk', true); const q = at(182.6, -2.2); w.emit({ type: 'shake', x: q.x, z: q.z, power: 0.8 });
        if (mate && !mate.dead) { const s = w.freeSpot(q.x, q.z, mate.radius); mate.x = mate.px = s.x; mate.z = mate.pz = s.z; mate.mem.order = undefined; if (!mate.downed) knockDown(w, mate); } say(c, 'ambush', 0.2); spawn(c, 'weak', 192.4, -2.6); spawn(c, 'weak', 193, 5.4); return false;
      }
      fetchStrays(c); const left = alive(c).length; if (left) { if (mate?.downed) mate.bleedout = 45; return false; }
      if (!mate || mate.dead) return true; if (mate.downed) { say(c, 'ambushDown', 0.5); f.s.wait = (f.s.wait ?? 0) + c.dt; mate.bleedout = f.s.wait > 45 ? 1 : 45; return false; } // liegt er zu lange, rafft er sich selbst auf
      say(c, 'ambushUp', 0.4); return true;
    },
    done(c) { bar(c.w, 'trunk', true); bar(c.w, 'windfall', false); },
    need: (c) => (c.f.on < 0 ? null : alive(c).length > 1 ? 'target' : !alive(c).length && c.mate?.downed ? 'revive' : null),
  },
  {
    id: 'cross', place: 'cross', back: [204, 2.2], goal: [218, 3.6], rest: 4, aim: () => GOALS.cross,
    tick(c) {
      const { f, w, p } = c; if (c.u > 202) { start(c); say(c, 'cross', 0.4); } if (used(c, 'prolog_fire')) say(c, 'crossFire', 0.4); if (used(c, 'prolog_cache')) say(c, 'cache', 0.3);
      if (f.s.resumed && !f.s.gift && f.t > 1.5 && !(w.state.run.boons[p.id]?.length ?? 0)) { f.s.gift = true; offerBoons(w, p.id, { title: 'Der Segen des Schreins', text: 'Wähle einen Segen. Er wirkt, bis diese Nacht vorbei ist.', list: FIRST_BOONS }); }
      if (f.on > 0 && f.on < 6) post(c, 206, 4.2); return c.u > 215;
    },
    need: (c) => near(c) ?? (c.f.on > 0 && c.u > 202 && c.f.on < 60 ? 'map' : null),
  },
  {
    id: 'block', place: 'block', back: [216.5, 3.4], goal: [240, 1], aim: (c) => (c.f.on < 0 ? GOALS.cross : c.f.s.chief ? GOALS.chief : GOALS.block),
    tick(c) {
      const { w, f, p, mate } = c;
      if (f.on < 0) {
        if (c.u < 228) { if (c.u > 219) say(c, 'block'); return false; } start(c); bar(w, 'blockIn', true); if (mate && !mate.dead && dist(mate.x, mate.z, p.x, p.z) > 5) { const q = w.freeSpot(p.x + 1.2, p.z + 1.2, mate.radius, p); mate.x = mate.px = q.x; mate.z = mate.pz = q.z; }
        for (const [u, v] of [[241, -6], [243, 1], [241, 7.5]] as const) spawn(c, 'guard', u, v); f.s.wave = 1; return false;
      }
      fetchStrays(c); if (f.s.wave === 3) { const ch = w.actor(f.s.chief); if (ch?.action?.id === 'pl_ram' && !f.s.ram && f.on - f.s.met > 9) { f.s.ram = true; speak(c, ch.id, CHIEF.ram); } if (ch && ch.hp < ch.stats.maxHp * 0.25 && !f.s.bye) { f.s.bye = true; speak(c, ch.id, CHIEF.death); } }
      if (f.s.wave > 1 && p.ult >= 100 && f.on - f.s.from > 7 && !f.did.ultimate) say(c, 'blockUlt');
      if (alive(c).length) return false; f.s.gap = (f.s.gap ?? 0) + c.dt; if (f.s.gap < (f.s.wave === 3 ? 2.4 : 1.4)) return false; f.s.gap = 0;
      if (f.s.wave === 1) { f.s.wave = 2; f.s.from = f.on; p.ult = 100; say(c, 'blockWave'); for (const [u, v] of [[242, -7], [244, -2.4], [244, 3.6], [242, 8.6]] as const) spawn(c, 'guard', u, v); spawn(c, 'raider', 246, 0.6); return false; }
      if (f.s.wave === 2) { f.s.wave = 3; p.ult = 100; const a = spawn(c, 'chief', 244.4, 0.8); f.s.chief = a.id; f.s.met = f.on; w.state.run.bossId = a.id; w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.7 }); speak(c, a.id, CHIEF.intro, 0.5); say(c, 'blockChief', 4); return false; }
      w.state.run.bossId = 0; return true;
    },
    undo(c) { bar(c.w, 'blockIn', false); c.w.state.run.bossId = 0; },
    need: (c) => ((c.f.s.wave ?? 0) > 1 && c.p.ult >= 100 ? 'ultimate' : null),
  },
  {
    // Kein Sieg, keine Niederlage: Es kommen immer mehr, bis der Held in die Knie geht. Dann kommt das Licht.
    id: 'many', place: 'block', back: [234, 1], goal: [236, 1], aim: () => GOALS.many,
    tick(c) {
      const { w, f, p, mate, dt } = c; if (f.s.end !== undefined) return ending(c); if (f.t < 2.6) return false; if (start(c)) { say(c, 'many'); w.state.mood.arena = 1; }
      const n = alive(c).length, cap = Math.min(16, 9 + f.on / 5);
      if ((f.s.next = (f.s.next ?? 0) - dt) <= 0 && n < cap) for (let k = 0; k < 2; k++) { f.s.next = 0.35; const an = w.rng.range(0, Math.PI * 2), r = w.rng.range(5.5, 9.5), q = at(236, 1), a = spawn(c, 'horde', 0, 0), s = footing(w, q.x + exact.sin(an) * r, q.z + exact.cos(an) * r, a.radius); a.x = a.px = s.x; a.z = a.pz = s.z; a.mem.homeX = s.x; a.mem.homeZ = s.z; a.stats.power *= 1 + f.on / 20; a.mem.freeSlots = f.on > 20; }
      if (mate && !mate.downed && f.on > 34) { knockDown(w, mate); say(c, 'manyDown', 0.2); } if (mate?.downed) mate.bleedout = 45;
      if (f.on > 65 && (f.s.drain = (f.s.drain ?? 0) - dt) <= 0) { f.s.drain = 0.7; w.damage(null, p, { amount: p.stats.maxHp * (0.05 + (f.on - 65) * 0.004), flat: true, element: 'shadow', unblockable: true, secondary: true }); }
      if (f.on > 105 && !p.downed) knockDown(w, p); if (p.downed) f.s.end = 0; return false;
    },
  },
];
/** Das Licht kommt die Straße herunter, die Verlorenen weichen zurück. Danach übernimmt der Film. */
function ending(c: Ctx): boolean {
  const { w, f, p, mate, dt } = c, was = f.s.end as number, t = (f.s.end = was + dt); if (mate && !mate.downed && !mate.dead) knockDown(w, mate); p.bleedout = 45; if (mate) mate.bleedout = 45;
  if (was === 0) { for (const a of alive(c)) { a.action = null; a.mem.brain = 'prolog_still'; } w.state.projectiles = w.state.projectiles.filter((q) => q.team !== 'foes'); w.state.zones = w.state.zones.filter((q) => q.team !== 'foes'); }
  if (t > 0.9) say(c, 'manyLast'); const k = Math.floor((t - 1) / 0.35); if (t > 1 && k !== f.s.beam && k < 7) { f.s.beam = k; const q = at(223 + k * 1.8, 2); w.emit({ type: 'fx', fx: 'shrine_bless', x: q.x, z: q.z, r: 2 + k * 0.5, element: 'spirit' }); for (const a of alive(c)) if (dist(a.x, a.z, q.x, q.z) < 5 + k) w.damage(null, a, { amount: 1e6, flat: true, element: 'spirit', secondary: true }); }
  return t > 4;
}
export const stepAt = (rest: number) => Math.max(0, STEPS.findIndex((s) => s.rest === rest));
export { clearFoes, isShut, restore };
