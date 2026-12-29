/** Hirne der normalen Gegner. Jede Rolle hat ein eigenes, erkennbares Verhalten. */
import type { World } from '../World';
import type { Actor } from '../../contracts/sim';
import { Abilities, Brains } from '../registry';
import { angleDiff, angleTo, dist, hypot } from '../../core/math';
import { lineClear } from '../movement';
import { begin, approach, flank, holdsSlot, keepDistance, orbit, ready, releaseSlot, requestSlot, retreat, sidestep, use, weakestAlly, type Ctx } from './tactics';
import { navOf, walkTo } from './nav';
import { area } from './kit';
import { mendable } from '../combat/damage';

export const brain = (id: string, think: (c: Ctx) => void, always?: (w: World, a: Actor, dt: number) => void) => Brains.add(id, (w, a, dt) => { always?.(w, a, dt); const c = begin(w, a, dt); if (!c) return; if (c.gap < 5 && c.def.keep < 4 && !lineClear(w, a.x, a.z, c.t.x, c.t.z, 0.1, true)) approach(c); else think(c); }); // Wand oder Tor dazwischen: erst herumlaufen
/** Wartet auf einen Angriffsplatz, umkreist solange das Ziel. */
export const press = (c: Ctx, wait: number, speed = 1): boolean => { if (c.gap < 7 && !requestSlot(c)) { orbit(c, wait, 0.55); return false; } if (c.gap > 0.35) approach(c, speed); else c.a.intent.face = c.dir; return true; };
/** eigene lebende Helfer */
const minions = (c: Ctx) => c.w.state.actors.filter((b) => b.ownerId === c.a.id && !b.dead).length;
/** Schaut das Ziel weg oder ist es mit einem anderen beschäftigt? */
const unaware = (c: Ctx) => Math.abs(angleDiff(c.t.facing, c.dir + Math.PI)) > 1.7;

// Scharen drängen nach, springen aus der zweiten Reihe und verteilen sich um das Ziel.
brain('lost', (c) => {
  if (c.gap > 1.6 && c.gap < 3.4 && c.w.rng.chance(0.03) && requestSlot(c) && use(c, 'lost_lunge', [1.2, 2.2])) return;
  if (holdsSlot(c) && use(c, 'lost_claw', [0.9, 1.9])) return; press(c, 2.8 + (c.a.id % 3) * 0.7);
});
brain('shadeling', (c) => {
  if (c.gap > 1.2 && requestSlot(c) && use(c, 'sl_leap', [0.8, 1.6])) return;
  if (requestSlot(c) && use(c, 'sl_scratch', [0.6, 1.3])) return; press(c, 2 + (c.a.id % 3) * 0.6);
});

// Der Jäger meidet die Front, sucht den Rücken, sticht zu und löst sich wieder.
brain('shadow_hunter', (c) => {
  const m = c.a.mem; if (sidestep(c, true)) return;
  if (m.lastCast === 'sh_slash' || m.lastCast === 'sh_backstab') { m.lastCast = ''; m.fleeUntil = c.now + c.w.rng.range(0.9, 1.6) * (m.tempo ?? 1); m.fleeSide = c.w.rng.chance(0.5) ? 1 : -1; releaseSlot(c.a); }
  if (m.fleeUntil > c.now && c.gap >= 4.4) return orbit(c, 4.8, 0.7); // weit genug gelöst: umkreisen statt zwischen Flucht und Annäherung zu pendeln
  if (m.fleeUntil > c.now && c.gap < 5) { if (retreat(c)) return; }
  if (c.gap > 3 && requestSlot(c) && use(c, 'sh_shadowstep', [0, 0.05])) return;
  if (!requestSlot(c)) return orbit(c, 4.4, 0.7);
  if (unaware(c) && use(c, 'sh_backstab', [0.9, 1.6])) return;
  const behind = flank(c, 1.1); if (!behind && c.gap > 1) { m.flankT = (m.flankT ?? 0) + c.dt; if (m.flankT < 2.2) return; }
  if (use(c, 'sh_slash', [0.9, 1.7])) { m.flankT = 0; return; } approach(c);
});

// Der Ritter rückt gedeckt vor, stellt sich vor Zauberer und öffnet die Deckung nur zum Schlag.
brain('cursed_knight', (c) => {
  const { w, a } = c, m = a.mem;
  if (a.stamina <= 5) m.guardBroken = c.now + 3; if (a.stamina <= 25) m.shieldDown = true; else if (a.stamina > 55) m.shieldDown = false; const guard = c.gap < 7 && !(m.guardBroken > c.now) && !m.shieldDown;
  m.guardOff = c.now; // Gegner blocken, sie parieren nicht: Die Deckung gilt nie als frisch gehoben.
  a.intent.guard = guard;
  if (requestSlot(c)) {
    if (m.lastCast !== m.planned || m.plan === undefined) { m.planned = m.lastCast; m.plan = w.rng.chance(0.4); } // Vorsatz: diesmal heran und mit dem Schild zustoßen
    if (m.plan && ready(c, 'ck_bash') && c.gap < 2.6) { if (use(c, 'ck_bash', [0.5, 1.1])) { m.plan = undefined; return; } if (c.gap > 0.5) approach(c, guard ? 1.8 : 1); return; }
    if (c.gap > 0.6 && use(c, 'ck_judgement', [1.2, 2.2])) return; if (use(c, 'ck_cleave', [1, 1.9])) return;
    if (c.gap > 0.4) approach(c, guard ? 1.5 : 1); else a.intent.face = c.dir; return;
  }
  // Schützt den nächsten Fernkämpfer, indem er sich dazwischen stellt.
  const ward = w.nearest(a.x, a.z, 9, (b) => b.team === a.team && b !== a && ['mist_witch', 'ruin_archer', 'eclipse_acolyte', 'tide_priest', 'ash_shaman', 'crown_archer', 'frost_weaver'].includes(b.defId));
  if (ward && dist(ward.x, ward.z, c.t.x, c.t.z) > 3) { const h = angleTo(ward.x, ward.z, c.t.x, c.t.z), x = ward.x + Math.sin(h) * 2, z = ward.z + Math.cos(h) * 2; if (navOf(w).walkable(ward.x, ward.z, x, z, a.radius)) { if (dist(a.x, a.z, x, z) > 0.8) walkTo(w, a, x, z, 1.4); a.intent.face = c.dir; return; } }
  orbit(c, 3, 1);
});

// Die Hexe bleibt fern, ruft Schattlinge aus der Deckung und entweicht, wenn man sie stellt.
brain('mist_witch', (c) => {
  if (c.gap < 3.2 && use(c, 'mw_mist', [0.1, 0.4])) return; if (sidestep(c, false)) return;
  if (c.gap > 3.5 && minions(c) <= 2 && use(c, 'mw_call', [0.8, 1.4], { sight: false })) return;
  if (c.gap > 2 && requestSlot(c, true)) { if (use(c, 'mw_hex', [0.8, 1.6])) return; if (use(c, 'mw_bolt', [0.9, 1.8])) return; }
  keepDistance(c); if (c.gap < 1.4 && hypot(c.a.intent.mx, c.a.intent.mz) < 0.1 && requestSlot(c, true)) use(c, 'mw_bolt', [1, 1.6]);
});

// Der Seelenfresser hängt sich an Energie, zieht sich verletzt zurück und regeneriert, wenn man ihn lässt.
brain('soul_eater', (c) => {
  const { a } = c, m = a.mem, f = a.hp / a.stats.maxHp;
  if (f < 0.4 && !m.fed && c.gap < 6) { m.fleeUntil = m.fleeUntil ?? c.now + 5; if (c.now < m.fleeUntil && retreat(c, 1.05)) return; m.fed = true; }
  if (f > 0.75) { m.fed = false; m.fleeUntil = undefined; }
  if (c.gap > 1.2 && !c.w.state.actors.some((b) => b !== a && b.action?.id === 'se_drain' && b.action.targetId === c.t.id) && requestSlot(c, true) && use(c, 'se_drain', [0.6, 1.2])) return;
  if (requestSlot(c)) { if (c.gap < 1.6 && c.w.rng.chance(0.5) && use(c, 'se_burst', [0.8, 1.5])) return; if (use(c, 'se_bite', [0.8, 1.6])) return; }
  press(c, 3.6);
}, (w, a, dt) => {
  const m = a.mem; if (m.hpWas === undefined || a.hp < m.hpWas - 0.01) m.hurtAt = w.state.time;
  if (w.state.time - (m.hurtAt ?? 0) > 2.5 && a.hp < a.stats.maxHp) { a.hp += mendable(a, Math.min(a.stats.maxHp - a.hp, a.stats.maxHp * 0.035 * dt)); if ((w.state.tick + a.id) % 45 === 0) w.emit({ type: 'fx', fx: 'regen', x: a.x, z: a.z, r: 0.8, element: 'spirit' }); }
  m.hpWas = a.hp;
});

// Der Koloss kennt nur vorwärts. Wer sich entfernt, bekommt Felsen.
brain('colossus', (c) => {
  requestSlot(c, false, 2.6, true); const { w, a } = c, near = w.enemiesOf(a, a.x, a.z, 4.5).length;
  if (near > 1 && c.gap < 3.5 && use(c, 'co_quake', [1, 1.8])) return;
  if (c.gap > 6 && use(c, 'co_boulder', [0.8, 1.6])) return;
  if (w.rng.chance(0.5) && use(c, 'co_slam', [0.9, 1.7])) return; if (use(c, 'co_sweep', [0.9, 1.7])) return; if (c.gap < 3.5 && use(c, 'co_quake', [1, 1.8])) return;
  if (c.gap > 1.2) approach(c); else a.intent.face = c.dir;
});

/**
 * Ein gerammter Held fängt den Sturm ab: Kommt die Bestie an seinem Körper kaum noch voran, ist sofort Schluss.
 * Sonst glitte sie an einem Helden vor der Wand je nach Hundertstelgrad vorbei und taumelte trotz Treffer.
 * Wer der Bestie ausweicht, fängt sie nicht ab: Dann soll sie gegen die Wand krachen.
 */
function stopAtBody(w: World, a: Actor, dt: number) {
  const m = a.mem, act = a.action; if (act?.id !== 'tb_charge' || act.phase !== 'active' || !m.chargeHit?.length) return; const d = Abilities.get(act.id);
  if ((a.x - m.chargeX) * Math.sin(act.aim) + (a.z - m.chargeZ) * Math.cos(act.aim) > (d.lunge! / d.active) * dt * 0.3) return;
  if (m.chargeHit.some((id: number) => { const b = w.actor(id); return b && dist(a.x, a.z, b.x, b.z) < a.radius + b.radius + 0.15; })) { act.phase = 'recover'; act.t = act.windup + act.active; a.vx = a.vz = 0; }
}
// Die Bestie nimmt Anlauf: erst Abstand, dann Sturm. Nach einem Treffer bricht sie zur Seite aus.
brain('thorn_beast', (c) => {
  const { w, a } = c, m = a.mem;
  if (ready(c, 'tb_charge')) {
    if (c.gap > 2.8 && navOf(w).walkable(a.x, a.z, c.t.x, c.t.z, a.radius) && requestSlot(c, false, 3) && use(c, 'tb_charge', [1, 1.8])) return;
    if (c.gap <= 2.8 && c.now > (m.backNext ?? 0)) { m.backUntil = c.now + 1.3; m.backNext = c.now + 5; }
  }
  if (c.now < (m.backUntil ?? 0) && c.gap < 4.3 && retreat(c)) return;
  if (c.gap > 2 && requestSlot(c, true) && use(c, 'tb_spikes', [0.9, 1.6])) return; if (requestSlot(c) && use(c, 'tb_bite', [0.7, 1.5])) return; press(c, 3.8, 1);
}, stopAtBody);

// Der Schütze braucht freie Sicht und Abstand; im Nahkampf tritt er sich frei.
brain('ruin_archer', (c) => {
  if (c.gap < 1.2 && use(c, 'ra_kick', [0.1, 0.4])) return; if (sidestep(c, false)) return;
  if (c.gap > 2.5 && requestSlot(c, true)) { if (hypot(c.t.vx, c.t.vz) < 1.5 && use(c, 'ra_volley', [0.8, 1.6])) return; if (use(c, 'ra_shot', [0.7, 1.6])) return; }
  keepDistance(c);
});

// Ertrunkene rücken als träge Wand vor; einer hält fest, die anderen schlagen zu.
brain('drowned', (c) => {
  if (requestSlot(c)) { if (c.gap > 0.8 && use(c, 'dr_grab', [0.8, 1.6])) return; if (c.w.enemiesOf(c.a, c.a.x, c.a.z, 4).length > 1 && use(c, 'dr_spew', [0.8, 1.5])) return; if (use(c, 'dr_slam', [0.9, 1.8])) return; if (use(c, 'dr_spew', [0.8, 1.5])) return; }
  press(c, 2.4 + (c.a.id % 3) * 0.5);
});

/** Stellung hinter der Gruppe, vom Ziel aus gesehen */
export function shelter(c: Ctx): boolean {
  const { w, a } = c; let x = 0, z = 0, n = 0; for (const b of w.query(a.x, a.z, 11, (o) => o.team === a.team && o !== a && !['tide_priest', 'ash_shaman', 'mist_witch', 'frost_weaver'].includes(o.defId))) { x += b.x; z += b.z; n++; }
  if (!n) return false; x /= n; z /= n; const h = angleTo(c.t.x, c.t.z, x, z), px = x + Math.sin(h) * 3.5, pz = z + Math.cos(h) * 3.5;
  if (!navOf(w).fits(px, pz, a.radius)) return false; if (dist(a.x, a.z, px, pz) > 1.2) walkTo(w, a, px, pz); a.intent.face = c.dir; return true;
}
brain('tide_priest', (c) => {
  /* Trugbilder (quests/beats/clues) helfen niemandem: Zu dritt hielten sie sich sonst ohne Ende am Leben */ const { a } = c, real = !a.mem.phantom, hurt = real ? weakestAlly(c, 11, 0.7) : null;
  if (hurt && a.mem.next > c.now && hurt.hp < hurt.stats.maxHp * 0.5) a.mem.next = Math.min(a.mem.next, c.now + 0.2);
  if (hurt && use(c, 'tp_mend', [0.5, 1], { target: hurt })) return;
  if (real && c.gap < 9 && weakestAlly(c, 7.5, 1.01) && use(c, 'tp_veil', [0.6, 1.2], { sight: false })) return;
  if (c.gap < 3 && use(c, 'tp_wave', [0.4, 0.9])) return; if (sidestep(c, false)) return;
  if (requestSlot(c, true) && use(c, 'tp_bolt', [0.9, 1.8])) return; if (c.gap < 4 || !shelter(c)) keepDistance(c);
});
brain('ash_shaman', (c) => {
  if (c.gap < 9 && c.w.query(c.a.x, c.a.z, 7.5, (b) => b.team === c.a.team && b !== c.a).length > 1 && use(c, 'as_rally', [0.5, 1], { sight: false })) return;
  if (sidestep(c, false)) return; if (requestSlot(c, true)) { if (use(c, 'as_pool', [0.6, 1.3])) return; if (use(c, 'as_embers', [0.8, 1.7])) return; }
  if (c.gap < 4 || !shelter(c)) keepDistance(c);
});

// Glutteufel jagen im Zickzack; angeschlagen zünden sie sich selbst.
brain('ember_fiend', (c) => {
  const { a } = c, dying = a.hp < a.stats.maxHp * 0.4;
  if (dying) { a.mem.freeSlots = true; a.mem.next = Math.min(a.mem.next, c.now + 0.1); if (c.gap < 1.8 && use(c, 'ef_detonate', [0, 0])) return; approach(c, 1.15); return; }
  if (c.gap > 1.8 && c.gap < 4.6 && requestSlot(c) && use(c, 'ef_dash', [0.6, 1.2])) return; if (requestSlot(c) && use(c, 'ef_slash', [0.5, 1.2])) return;
  if (press(c, 3) && c.gap > 2) { const s = Math.sin(c.now * 5 + a.id) * 0.7, i = a.intent, x = i.mx, z = i.mz; i.mx = x * Math.cos(s) + z * Math.sin(s); i.mz = z * Math.cos(s) - x * Math.sin(s); }
});

// Der Akolyth wechselt nach jedem Zauber die Stellung und bestraft gerade Linien.
brain('eclipse_acolyte', (c) => {
  const m = c.a.mem; if (c.gap < 3.5 && use(c, 'ea_blink', [0, 0.2])) return; if (sidestep(c, true)) return;
  if (requestSlot(c, true) && lineClear(c.w, c.a.x, c.a.z, c.t.x, c.t.z, 0.1, true)) { if (use(c, 'ea_beam', [0.7, 1.4])) return; if (use(c, 'ea_rifts', [0.7, 1.4])) return; if (use(c, 'ea_orb', [0.8, 1.6])) return; }
  if (m.lastCast && m.lastCast !== 'ea_blink' && c.gap < 6 && c.w.rng.chance(0.02) && use(c, 'ea_blink', [0.2, 0.5])) return; keepDistance(c);
});

/** Nachwirkungen beim Tod, unabhängig von Elite-Modifikatoren */
export const AFTERMATH: Record<string, (w: World, a: Actor) => void> = {
  // Wer den Glutteufel vor der Zündung fällt, bekommt den kleineren Knall mit Vorwarnung.
  ember_fiend: (w, a) => { if (!a.mem.detonated) area(w, a, { x: a.x, z: a.z, shape: { k: 'circle', r: 2.2 }, look: 'ember_burst', element: 'fire', arm: 0.95, dmg: 0.9, status: [{ id: 'burn', dur: 3 }] }); },
};
Brains.add('dummy', (_w, a, dt) => { a.hp = Math.min(a.stats.maxHp, a.hp + a.stats.maxHp * 0.2 * dt); a.poise = a.maxPoise; });
