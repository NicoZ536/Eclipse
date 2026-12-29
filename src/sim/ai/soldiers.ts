/** Hirne von Karhaz' Soldaten. Sie kämpfen als Trupp: Schild vorn, Piken daneben, Schützen und Helfer dahinter. */
import type { Actor } from '../../contracts/sim';
import { angleDiff, angleTo, dist } from '../../core/math';
import { brain, press } from './enemies';
import { navOf, walkTo } from './nav';
import { TEND_R, raisable, tend } from './soldierKit';
import { approach, flank, keepDistance, orbit, releaseSlot, requestSlot, retreat, sidestep, use, weakestAlly, type Ctx } from './tactics';
import { lineClear } from '../movement';

const FRONT = ['sol_shield', 'sol_pike', 'sol_sapper', 'sol_hook'], WARDS = ['sol_crossbow', 'sol_drum', 'sol_medic'];
/** Platz hinter der eigenen Reihe, vom Ziel aus gesehen. false: keine Reihe mehr da oder kein Platz. */
function behindLine(c: Ctx, back: number): boolean {
  const { w, a, t } = c; let x = 0, z = 0, n = 0; for (const b of w.query(a.x, a.z, 12, (o) => o.team === a.team && FRONT.includes(o.defId))) { x += b.x; z += b.z; n++; }
  if (!n) return false; x /= n; z /= n; const h = angleTo(t.x, t.z, x, z), px = x + Math.sin(h) * back, pz = z + Math.cos(h) * back;
  if (!navOf(w).fits(px, pz, a.radius)) return false; if (dist(a.x, a.z, px, pz) > 1) walkTo(w, a, px, pz); a.intent.face = c.dir; return true;
}
/** Sieht das Ziel gerade woandershin? */
const turned = (c: Ctx) => Math.abs(angleDiff(c.t.facing, c.dir + Math.PI)) > 1.6;

// Der Pikenier hält drei Meter Abstand: Wer ihm zu nahe kommt, wird zurückgestoßen.
brain('sol_pike', (c) => {
  if (c.gap < 1.5) { if (use(c, 'pike_shaft', [0.2, 0.6])) return; if (retreat(c)) return; }
  if (requestSlot(c)) {
    if (c.gap > 3.4 && navOf(c.w).walkable(c.a.x, c.a.z, c.t.x, c.t.z, c.a.radius) && use(c, 'pike_lunge', [1, 1.9])) return; if (use(c, 'pike_thrust', [0.7, 1.5])) return;
    if (c.gap > 3.6) return approach(c);
  }
  orbit(c, 3.1, 0.55);
});

// Der Schildknecht deckt Schützen und Helfer. Ohne sie rückt er selbst vor. Beim Zuschlagen ist er offen.
brain('sol_shield', (c) => {
  const { w, a, t } = c, m = a.mem; if (a.stamina <= 5) m.open = true; else if (a.stamina > 50) m.open = false; // erschöpfte Deckung braucht eine Pause
  m.guardOff = c.now; let up = c.gap < 14 && !m.open; a.intent.guard = up; // blocken, nie parieren
  if (c.gap < 2.2 && requestSlot(c)) { if (w.rng.chance(0.4) && use(c, 'shield_edge', [0.9, 1.7])) return; if (use(c, 'shield_shove', [0.8, 1.5])) return; if (use(c, 'shield_edge', [0.9, 1.7])) return; }
  const ward = w.nearest(a.x, a.z, 11, (b) => b.team === a.team && WARDS.includes(b.defId));
  if (ward && dist(ward.x, ward.z, t.x, t.z) > 3) {
    const h = angleTo(ward.x, ward.z, t.x, t.z), x = ward.x + Math.sin(h) * 2.2, z = ward.z + Math.cos(h) * 2.2;
    if (navOf(w).walkable(ward.x, ward.z, x, z, a.radius)) { const off = dist(a.x, a.z, x, z); if (off > 2.5 && c.gap > 3) a.intent.guard = up = false; /* erst hinlaufen */ if (off > 0.7) walkTo(w, a, x, z, up ? 1.9 : 1.15); a.intent.face = c.dir; return; }
  }
  if (requestSlot(c)) { if (c.gap > 0.5) approach(c, (a.intent.guard = c.gap < 7 && up) ? 1.8 : 1); else a.intent.face = c.dir; } else orbit(c, 3, 1);
});

// Ein Schuss, dann spannen. Dafür sucht der Schütze Schutz hinter der Reihe.
brain('sol_crossbow', (c) => {
  const { a } = c; if (c.gap < 1.2 && use(c, 'xbow_kick', [0.1, 0.4])) return; if (sidestep(c, false)) return;
  if (a.mem.empty) { if ((c.gap > 3 || c.now > (a.mem.emptyT ??= c.now + 2.5)) && use(c, 'xbow_reload', [0.1, 0.4], { sight: false })) { a.mem.emptyT = undefined; return; } if (c.gap < 5) { retreat(c); return; } a.intent.face = c.dir; return; }
  if (c.gap > 2 && requestSlot(c, true) && use(c, 'xbow_bolt', [0.2, 0.7])) return; keepDistance(c);
});

// Die Trommlerin braucht jemanden, den sie antreiben kann. Allein haut sie mit der Trommel um sich.
brain('sol_drum', (c) => {
  const { w, a } = c, near = w.query(a.x, a.z, 7, (b) => b.team === a.team && b !== a && !b.boss).length;
  if (c.gap < 2.6 && requestSlot(c) && use(c, 'drum_boom', [0.4, 0.9])) return;
  if (near && c.gap > 2 && c.gap < 9 && use(c, 'drum_march', [0.6, 1.2], { sight: false })) return; if (sidestep(c, false)) return;
  if (w.nearest(a.x, a.z, 14, (b) => b.team === a.team && b !== a)) { if (c.gap < 3.5 || !behindLine(c, 3)) keepDistance(c); return; }
  press(c, 3.4);
});

/** Gefallener, um den sich noch kein anderer kümmert */
function patient(c: Ctx): Actor | null {
  const { w, a, now } = c; let best: Actor | null = null, bd = TEND_R; for (const b of w.state.actors) { if (!raisable(a, b) || (b.mem.medic !== a.id && b.mem.medicAt > now - 0.5)) continue; const d = dist(a.x, a.z, b.x, b.z); if (d < bd) { bd = d; best = b; } } return best;
}
// Der Feldhelfer läuft zu jedem Gefallenen und kniet sich hin. Dort ist er wehrlos.
brain('sol_medic', (c) => {
  const { w, a, now } = c, m = a.mem, b = (a.cooldowns.medic_raise ?? 0) <= 1.5 ? patient(c) : null;
  if (b) {
    b.mem.medic = a.id; b.mem.medicAt = now; const d = dist(a.x, a.z, b.x, b.z);
    if (d < 1.9 && lineClear(w, a.x, a.z, b.x, b.z)) { m.patient = b.id; const dir = angleTo(a.x, a.z, b.x, b.z); a.intent.face = dir; if (Math.abs(angleDiff(a.facing, dir)) < 0.5) use(c, 'medic_raise', [0.5, 1], { target: b, aim: b }); return; }
    if (d >= 1.9 && walkTo(w, a, b.x, b.z, 1.15)) return;
  }
  const hurt = weakestAlly(c, 9, 0.65); if (hurt && use(c, 'medic_salve', [0.6, 1.2], { target: hurt })) return;
  if (c.gap < 1.4 && requestSlot(c) && use(c, 'medic_knife', [0.7, 1.4])) return; if (sidestep(c, false)) return;
  if (w.nearest(a.x, a.z, 14, (o) => o.team === a.team && o !== a)) { if (c.gap < 4 || !behindLine(c, 3.8)) keepDistance(c); return; }
  if (requestSlot(c) && use(c, 'medic_knife', [0.7, 1.4])) return; press(c, 3.4);
}, tend);

// Der Kettenwerfer steht in der zweiten Reihe, holt sich einen heran und schlägt sofort nach.
brain('sol_hook', (c) => {
  const { w, a } = c; if (c.now - (a.mem.caught ?? -9) < 2.5 && c.gap < 2.4) { if (requestSlot(c, false, 2.6, true) && use(c, 'hook_lash', [0.8, 1.5])) return; approach(c); return; }
  if (c.gap > 2.4 && !w.state.actors.some((b) => b !== a && b.action?.id === 'hook_throw' && b.action.targetId === c.t.id) && requestSlot(c, true) && use(c, 'hook_throw', [0.7, 1.4])) return;
  if (c.gap < 3 && requestSlot(c) && use(c, 'hook_lash', [0.8, 1.6])) return;
  if ((a.cooldowns.hook_throw ?? 0) < 2.5) { if (c.gap >= 5 && c.gap < 7.5 && !lineClear(w, a.x, a.z, c.t.x, c.t.z)) return approach(c); /* kreist er auf 6 m hinter einer Ecke, käme er sonst nie dahinter hervor */ if (c.gap < 4 ? !retreat(c, 0.8) : true) orbit(c, 6, 0.6); return; } press(c, 3.6);
});

// Der Schanzgräber setzt die Reihe zwischen das Ziel und die eigenen Schützen, sonst hinter das Ziel.
brain('sol_sapper', (c) => {
  const { w, a, t } = c;
  if (c.gap > 1.5 && c.gap < 8) {
    const ward = w.nearest(a.x, a.z, 11, (b) => b.team === a.team && WARDS.includes(b.defId)), far = ward && dist(ward.x, ward.z, t.x, t.z) > 4, dir = far ? angleTo(t.x, t.z, ward.x, ward.z) : c.dir;
    if (use(c, 'sapper_stakes', [0.6, 1.2], { aim: { x: t.x + Math.sin(dir) * 1.9, z: t.z + Math.cos(dir) * 1.9 } })) return;
  }
  requestSlot(c, false, 2.6, true); if (w.rng.chance(0.5) && use(c, 'sapper_hammer', [0.9, 1.7])) return; if (use(c, 'sapper_spade', [0.8, 1.6])) return; if (use(c, 'sapper_hammer', [0.9, 1.7])) return;
  if (c.gap > 0.9) approach(c); else a.intent.face = c.dir;
});

// Hunde laufen im Kreis, bis das Ziel ihnen den Rücken zeigt, beißen und sind wieder weg.
brain('war_hound', (c) => {
  const { w, a, now } = c, m = a.mem; if (m.lastCast === 'hound_heel' || m.lastCast === 'hound_snap') { m.lastCast = ''; m.offUntil = now + w.rng.range(0.7, 1.3); m.fleeSide = w.rng.chance(0.5) ? 1 : -1; m.waitT = 0; releaseSlot(a); }
  if (now < (m.offUntil ?? 0)) { if (c.gap < 3 && retreat(c)) return; return orbit(c, 3.8, 0.9); }
  if (c.gap > 5) return approach(c); if (!requestSlot(c)) return orbit(c, 3.6, 0.9); m.waitT = (m.waitT ?? 0) + c.dt;
  if (turned(c) && use(c, 'hound_heel', [0.5, 1.1])) return; if (m.waitT < 2.4 && !flank(c, 1.6)) return;
  if (use(c, 'hound_snap', [0.5, 1.2])) return; approach(c);
});
