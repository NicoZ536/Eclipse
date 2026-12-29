/** Hirne der Gegner im Land im Morgen: Tuch als Schutz, Deckung mit dem Laden, Flucht vor dem Licht, Licht löschen, Läuten, Stillstehen. */
import type { World } from '../World';
import type { Actor } from '../../contracts/sim';
import { angleTo, dist, hypot } from '../../core/math';
import { Brains } from '../registry';
import { setAction } from '../combat/actions';
import { SNUFF_REACH, fightKey } from '../../data/enemies/morningland';
import { isLit, litCover } from '../world/light';
import { shadeNear } from './morningKit';
import { brain, press, shelter } from './enemies';
import { approach, begin, holdsSlot, keepDistance, orbit, ready, requestSlot, sidestep, use, type Ctx } from './tactics';
import { navOf, walkTo } from './nav';
import { heroNear } from './util';
import { raiseAlarm } from './senses';

/** Anteil am Leben, den das Leintuch abhält */ const VEIL = 0.35;
/** Steht er im Licht? `veiled` schützt davor wie in der Regel. */ const bright = (w: World, a: Actor) => !a.mem.veiled && isLit(w, a.x, a.z, a.radius * 0.3);

// Tuchgänger gehen unter ihrem Leintuch geradewegs durchs Licht. Ohne Tuch sind sie gewöhnliche Verlorene.
brain('veil_walker', (c) => {
  if (requestSlot(c)) { if (c.w.rng.chance(0.35) && use(c, 'vk_smother', [1, 1.9])) return; if (use(c, 'vk_grasp', [0.9, 1.8])) return; }
  press(c, 2.4 + (c.a.id % 3) * 0.5);
}, (w, a) => {
  const m = a.mem; if (!m.clothed) { m.clothed = m.veiled = true; a.shield = Math.max(a.shield, a.stats.maxHp * VEIL); return; }
  if (!m.veiled || a.shield > 0) return; m.veiled = false; w.emit({ type: 'fx', fx: 'veil_torn', x: a.x, z: a.z, r: a.radius + 0.8, element: 'physical', dir: a.facing + Math.PI }); w.status(a, 'vulnerable', 2);
});

/** Diener, vor die er sich stellt */ const WARDS = ['candle_snuffer', 'bell_footman'];
// Der Ladenträger rückt gedeckt vor. Im Licht lässt er den Laden sinken und deckt niemanden mehr.
brain('shutter_guard', (c) => {
  const { w, a, now } = c, m = a.mem, lit = bright(w, a);
  if (lit && !m.lowered) w.emit({ type: 'fx', fx: 'shutter_lowered', x: a.x, z: a.z, r: 1.2, element: 'fire', dir: a.facing }); m.lowered = lit;
  if (a.stamina <= 5) m.guardBroken = now + 3; if (a.stamina <= 25) m.shieldDown = true; else if (a.stamina > 55) m.shieldDown = false;
  const guard = !lit && c.gap < 7 && !(m.guardBroken > now) && !m.shieldDown; m.guardOff = now; /* Gegner blocken, sie parieren nicht */ a.intent.guard = guard;
  if (requestSlot(c)) {
    if (w.rng.chance(0.04) || c.gap > 1.4) { if (use(c, 'ld_crush', [1.1, 2])) return; } if (use(c, 'ld_shove', [0.8, 1.6])) return; if (c.gap < 1 && use(c, 'ld_crush', [1.1, 2])) return;
    if (c.gap > 0.4) approach(c, guard ? 1.5 : 1); else a.intent.face = c.dir; return;
  }
  const ward = w.nearest(a.x, a.z, 9, (b) => b.team === a.team && b !== a && WARDS.includes(b.defId));
  if (ward && dist(ward.x, ward.z, c.t.x, c.t.z) > 3) { const h = angleTo(ward.x, ward.z, c.t.x, c.t.z), x = ward.x + Math.sin(h) * 2, z = ward.z + Math.cos(h) * 2; if (navOf(w).walkable(ward.x, ward.z, x, z, a.radius)) { if (dist(a.x, a.z, x, z) > 0.8) walkTo(w, a, x, z, 1.4); a.intent.face = c.dir; return; } }
  orbit(c, 3, 1);
});

/** So lange traut sich ein Falter nicht ins Licht oder zu einem Ziel, das dort steht; danach sticht er einmal zu, damit kein Kampf hängen bleibt */ const SHY = 7;
// Nachtfalter stoßen herab und flattern wieder davon. Aus dem Licht fliegen sie sofort heraus.
brain('night_moth', (c) => {
  const { w, a, t, now } = c, m = a.mem, shy = isLit(w, t.x, t.z, t.radius); m.shyT = shy ? (m.shyT ?? 0) + c.dt : 0; const lit = isLit(w, a.x, a.z, a.radius); if (lit || m.shade) m.hideT = (m.hideT ?? 0) + c.dt; /* Liegt eine helle Bahn zwischen ihm und dem Ziel, flöhe er sonst ohne Ende davor */ const bold = m.shyT >= SHY || m.hideT >= SHY;
  if (!bold && lit) {
    if (!(now < (m.shadeUntil ?? 0)) || !m.shade) { m.shade = shadeNear(w, a, t); m.shadeUntil = now + 0.6; if (m.shade && !(now < (m.fled ?? 0))) { m.fled = now + 3; w.emit({ type: 'fx', fx: 'moth_flutter', x: a.x, z: a.z, r: 1, element: 'poison' }); } }
    if (m.shade) { if (dist(a.x, a.z, m.shade.x, m.shade.z) > 0.4) { walkTo(w, a, m.shade.x, m.shade.z, 1.2); return; } m.shade = null; }
  } else m.shade = null;
  if (shy && !bold && shadeNear(w, a, null, 1.6)) { // Er wartet am Rand des Lichts, immer im Dunkeln.
    if (c.gap > 7) { const h = angleTo(a.x, a.z, t.x, t.z), k = 1.4; if (!isLit(w, a.x + Math.sin(h) * k, a.z + Math.cos(h) * k, a.radius)) { approach(c, 0.8); return; } }
    orbit(c, Math.max(3.4, c.gap), 0.7); const i = a.intent, l = hypot(i.mx, i.mz) || 1; if (isLit(w, a.x + (i.mx / l) * 0.9, a.z + (i.mz / l) * 0.9, a.radius)) { i.mx = i.mz = 0; m.orbitSide = -(m.orbitSide ?? 1); } return;
  }
  if (c.gap > 1.8 && requestSlot(c)) { if (w.rng.chance(0.4) && use(c, 'nm_dust', [0.9, 1.7])) { m.shyT = m.hideT = 0; return; } if (use(c, 'nm_dive', [0.9, 1.7])) { m.shyT = m.hideT = 0; return; } }
  if (m.lastCast === 'nm_sting' || m.lastCast === 'nm_dive') { m.lastCast = ''; m.upUntil = now + 1.1; } if (now < (m.upUntil ?? 0)) return orbit(c, 3.6, 1);
  if (requestSlot(c) && use(c, 'nm_sting', [0.6, 1.3])) { m.shyT = m.hideT = 0; return; }
  if (!holdsSlot(c)) return orbit(c, 3.4 + (a.id % 3) * 0.5, 0.9); press(c, 3.4);
});

// Der Kerzenlöscher geht einmal je Kampf dem Licht nach. Sonst hält er euch mit der Stange auf Abstand.
brain('candle_snuffer', (c) => {
  const { w, a, now } = c, m = a.mem;
  if (!w.mem.snuffed?.[fightKey(a)] && ready(c, 'ks_snuff') && c.gap > 1.5) {
    const i = litCover(w, a, 16, (q) => !q.data.arena && (q.roomId === m.roomId || m.roomId < 0 || dist(q.x, q.z, a.x, a.z) < SNUFF_REACH));
    if (i && !w.state.actors.some((b) => b !== a && b.action?.id === 'ks_snuff')) { if (dist(a.x, a.z, i.x, i.z) < SNUFF_REACH) { if (use(c, 'ks_snuff', [0.6, 1.2], { aim: i, sight: false })) return; } else if ((m.seekT = (m.seekT ?? 0) + c.dt) < 6 && walkTo(w, a, i.x, i.z)) return; }
  }
  if (now < (m.next ?? 0) && sidestep(c, false)) return;
  if (requestSlot(c, true)) { if (use(c, 'ks_wax', [0.7, 1.4])) return; if (c.gap > 3.5 && use(c, 'ks_smoke', [0.8, 1.6])) return; if (use(c, 'ks_pole', [0.8, 1.6])) return; if (use(c, 'ks_smoke', [0.8, 1.6])) return; }
  keepDistance(c);
});

// Der Glockendiener bleibt hinter den anderen und läutet, sobald jemand da ist, der ihn hört.
brain('bell_footman', (c) => {
  const { w, a } = c;
  if (c.gap > 2.5 && w.query(a.x, a.z, 8, (b) => b.team === a.team && b !== a && b.defId !== 'bell_footman').length && use(c, 'bf_ring', [0.6, 1.2], { sight: false })) return;
  if (c.gap < 1.4 && use(c, 'bf_board', [0.3, 0.8])) return; if (sidestep(c, false)) return;
  if (requestSlot(c, true) && use(c, 'bf_chime', [0.9, 1.8])) return; if (c.gap < 4 || !shelter(c)) keepDistance(c);
});

/** So nah muss man kommen, damit die Vogelscheuche sich bewegt */ export const WAKE = 5.5;
/** Vogelscheuchen lassen sich weder vom Alarm noch vom Beginn des Kampfs wecken: nur durch Nähe, einen Treffer oder wenn sonst niemand mehr steht. */
function sleeps(w: World, a: Actor, dt: number): boolean {
  const m = a.mem, now = w.state.time; if (m.awake) return false; m.born ??= now || 1e-3; m.alarmAt = 0;
  const near = heroNear(w, a.x, a.z, WAKE + a.radius), hurt = a.hp < a.stats.maxHp - 1 /* das Erwachen rundet */ || Object.keys(m.threat ?? {}).length > 0 || a.statuses.some((s) => s.id === 'taunt');
  const alone = m.roomId >= 0 && !w.state.actors.some((b) => b !== a && b.team === a.team && !b.dead && b.mem.roomId === m.roomId && (b.defId !== 'scarecrow' || b.mem.awake)); m.aloneT = alone && w.players.some((p) => w.isAlive(p) && w.room(p.x, p.z) === m.roomId) ? (m.aloneT ?? 0) + dt : 0;
  if (!near && !hurt && m.aloneT < 4) return true;
  m.awake = m.alert = true; raiseAlarm(w, a); if (near) a.facing = angleTo(a.x, a.z, near.x, near.z); setAction(a, 'spawn', 0, 0, 1, 'spawn'); m.next = now + 1.1; w.emit({ type: 'fx', fx: 'scarecrow_wakes', x: a.x, z: a.z, r: a.radius + 1, element: 'physical' }); return true;
}
Brains.add('scarecrow', (w, a, dt) => {
  if (sleeps(w, a, dt)) return; const c: Ctx | null = begin(w, a, dt); if (!c) return; requestSlot(c, false, 2.6, true);
  if (c.gap > 4.5 && use(c, 'vs_crows', [0.9, 1.7])) return;
  if (w.rng.chance(0.5) && use(c, 'vs_slam', [0.9, 1.7])) return; if (use(c, 'vs_sweep', [0.9, 1.7])) return; if (use(c, 'vs_slam', [0.9, 1.7])) return;
  if (c.gap > 1.2) approach(c); else a.intent.face = c.dir;
});
