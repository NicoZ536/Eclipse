/** Hirne der Gegner im Nebelmeer: Haken, Panzer, Anker, Lied und Köder. Der Aal richtet sich nach Ebbe und Flut. */
import type { World } from '../World';
import type { Actor } from '../../contracts/sim';
import { dist, hypot } from '../../core/math';
import { LURE, ebbing, shellPlate } from '../../data/enemies/mistsea';
import { passive } from './bosses/captain';
import { brain, press, shelter } from './enemies';
import { clearsight, mound } from './frostKit';
import { navOf, walkTo } from './nav';
import { approach, flank, holdsSlot, keepDistance, orbit, releaseSlot, requestSlot, retreat, sidestep, use, weakestAlly, type Ctx } from './tactics';

// Der Matrose holt sich, wer weit weg steht. Hat der Haken getroffen, schlägt er sofort nach.
brain('wreck_sailor', (c) => {
  const { a, now } = c; if (a.mem.caught && now - a.mem.caught < 1.4) { if (use(c, 'ws_slash', [0.7, 1.4])) return; approach(c, 1.3); return; }
  if (c.gap > 3 && navOf(c.w).walkable(a.x, a.z, c.t.x, c.t.z, 0.3) && requestSlot(c, true) && use(c, 'ws_hook', [0.4, 0.9])) return;
  if (requestSlot(c) && use(c, 'ws_slash', [0.8, 1.6])) return; press(c, 2.6 + (a.id % 3) * 0.5);
});

// Die Krabbe hält den Panzer zum Ziel und dreht sich langsam mit: Wer zu zweit kommt, kommt hinter sie.
brain('shell_crab', (c) => {
  if (requestSlot(c)) { if (c.w.rng.chance(0.4) && use(c, 'sc_slam', [0.9, 1.7])) return; if (use(c, 'sc_pinch', [0.8, 1.6])) return; }
  if (c.gap > 3 && navOf(c.w).walkable(c.a.x, c.a.z, c.t.x, c.t.z, c.a.radius) && requestSlot(c, false, 2.6, true) && use(c, 'sc_scuttle', [0.7, 1.4])) return; press(c, 2.8, 1);
}, (_w, a) => passive(a, shellPlate));

// Möwen kreisen weit und stoßen einzeln herab. Danach steigen sie wieder auf.
brain('storm_gull', (c) => {
  const { a, now, w } = c, m = a.mem, mates = w.query(a.x, a.z, 10, (b) => b.team === a.team && b.defId === 'storm_gull' && b !== a);
  if (m.lastCast === 'sg_dive' || m.lastCast === 'sg_peck') { m.upUntil = now + (m.lastCast === 'sg_dive' ? 1.4 : 0.9); m.lastCast = ''; }
  if (now < (m.upUntil ?? 0) && c.gap < 4.5 && retreat(c)) return;
  if (c.gap > 3 && mates.length > 1 && use(c, 'sg_cry', [0.4, 0.9], { sight: false })) return;
  if (c.gap > 2.5 && c.gap < 8 && clearsight(c) && requestSlot(c) && use(c, 'sg_dive', [0.9, 1.8])) return;
  if (c.gap < 1.4 && requestSlot(c) && use(c, 'sg_peck', [0.6, 1.3])) return; if (c.gap > 1.4 && !clearsight(c)) return approach(c); /* etwas steht dazwischen: näher heran, statt auf freie Bahn zu warten */ orbit(c, 5 + (a.id % 3) * 0.6, holdsSlot(c) ? 1 : 0.75);
});

// Der Ankerträger wirft auf Abstand. Steckt der Anker, reißt er ihn zurück, sobald er sich gefangen hat.
brain('anchor_hauler', (c) => {
  const { w, a } = c, p = a.mem.anchor as { x: number; z: number } | null; requestSlot(c, false, 2.6, true);
  if (p) { a.mem.next = 0; a.cooldowns.ah_drag = 0; a.facing = Math.atan2(p.x - a.x, p.z - a.z); if (use(c, 'ah_drag', [0.8, 1.5], { aim: p, sight: false })) return; a.intent.cast = 'ah_drag'; a.intent.aimX = p.x; a.intent.aimZ = p.z; return; }
  if (c.gap > 3.5 && use(c, 'ah_throw', [0.2, 0.4])) return; if (w.rng.chance(0.45) && use(c, 'ah_slam', [0.9, 1.7])) return; if (use(c, 'ah_sweep', [0.9, 1.7])) return; if (use(c, 'ah_slam', [0.9, 1.7])) return;
  if (c.gap > 1.2) approach(c); else a.intent.face = c.dir;
}, (_w, a) => { if (a.action?.id === 'stagger') a.mem.anchor = null; });

// Die Sängerin schützt die Ihren und singt, wenn jemand vor ihr steht, der zu ihr gelangen kann.
brain('fog_singer', (c) => {
  const { w, a } = c, bare = weakestAlly(c, 10, 0.8); if (bare && bare.shield <= 0 && use(c, 'fs_veil', [0.5, 1], { target: bare })) return;
  if (c.gap > 3 && c.gap < 9 && !w.state.actors.some((b) => b !== a && b.action?.id === 'fs_song') && requestSlot(c, true) && use(c, 'fs_song', [0.8, 1.5])) return;
  if (sidestep(c, false)) return; if (requestSlot(c, true) && use(c, 'fs_wisp', [0.9, 1.8])) return; if (c.gap < 4 || !shelter(c)) keepDistance(c);
});

// Der Fischer legt seinen Köder dorthin, wo das Ziel hinläuft, und stellt sich dahinter.
brain('lure_fisher', (c) => {
  const { w, a, t } = c; if (c.gap < 2.2) { const x = a.x - Math.sin(c.dir) * 5, z = a.z - Math.cos(c.dir) * 5; if (navOf(w).walkable(a.x, a.z, x, z, a.radius) && slip(c, x, z)) return; }
  const lure = w.state.zones.find((q) => q.ownerId === a.id && q.look === 'lure');
  if (!lure && requestSlot(c, true)) { const k = Math.min(LURE.near + 0.9, c.d * 0.5), h = hypot(t.vx, t.vz) > 1 ? { x: t.x + t.vx * 0.9, z: t.z + t.vz * 0.9 } : { x: t.x - Math.sin(c.dir) * k, z: t.z - Math.cos(c.dir) * k }; if (use(c, 'lf_cast', [0.5, 1.1], { aim: h })) return; }
  if (c.gap < 4.8 && requestSlot(c) && use(c, 'lf_whip', [0.8, 1.6])) return; releaseSlot(a); if (sidestep(c, false)) return;
  if (lure) { const h = Math.atan2(lure.x - t.x, lure.z - t.z), x = lure.x + Math.sin(h) * 3.4, z = lure.z + Math.cos(h) * 3.4; if (navOf(w).fits(x, z, a.radius) && dist(x, z, a.x, a.z) > 1) { walkTo(w, a, x, z); a.intent.face = c.dir; return; } } keepDistance(c);
});
/** Rückwärts weg: Das Ziel im Blick, die Bewegung in die andere Richtung */
function slip(c: Ctx, x: number, z: number): boolean { const { a, now } = c; if (a.action || (a.cooldowns.lf_slip ?? 0) > 0 || (a.mem.next ?? 0) > now) return false; const i = a.intent; i.cast = 'lf_slip'; i.targetId = 0; i.aimX = x; i.aimZ = z; i.face = null; i.mx = i.mz = 0; a.mem.next = now + 1; return true; }

// Bei Flut taucht der Aal und kommt von unten. Bei Ebbe muss er kriechen und beißen.
brain('creek_eel', (c) => {
  const { w, a, now } = c, m = a.mem, dry = ebbing(w);
  if (m.under) {
    const long = now - m.under > 4; if ((c.gap < 0.45 && now - m.under > 1) || long || dry) { m.under = 0; mound(w, a); w.clearStatus(a, 'invulnerable'); m.next = 0; delete a.cooldowns.ee_burst; a.intent.cast = 'ee_burst'; a.intent.targetId = c.t.id; a.intent.aimX = c.t.x; a.intent.aimZ = c.t.z; m.diveAt = now + w.rng.range(4, 7); return; }
    if (c.gap > 0.2) walkTo(w, a, c.t.x, c.t.z, 1.4, c.t.id); return;
  }
  if (!dry && now > (m.diveAt ?? 0) && clearsight(c) && use(c, 'ee_dive', [0, 0], { sight: false })) return;
  if (requestSlot(c) && use(c, 'ee_bite', dry ? [1.2, 2.2] : [0.7, 1.5])) return; if (!dry && !flank(c, 1.5)) return; press(c, 3, dry ? 0.55 : 1);
}, (w, a) => surface(w, a));
/** Unterbrochen oder ohne Ziel: nie unter dem Boden stecken bleiben */
function surface(w: World, a: Actor) {
  const m = a.mem; if (a.y < 0 && !m.under && a.action?.id !== 'ee_dive' && a.action?.id !== 'ee_burst') a.y = Math.min(0, a.y + 0.12);
  if (m.under && (w.state.time - m.under > 5.5 || a.action?.id === 'stagger')) { m.under = 0; mound(w, a); w.clearStatus(a, 'invulnerable'); }
}
