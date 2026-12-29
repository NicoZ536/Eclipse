/** Edda, die Amme: große alte Frau im Glockenrock, Haube, Schultertuch, leere Kinderdecke; am Stab die Laterne mit allem Feuer der Burg. */
import * as THREE from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { glide } from '../anim/biped';
import { Sculpt } from '../core/sculpt';
import type { ExtraCtx, FigureModel } from '../model';
import { boot, fist, hairCap, torso } from '../parts/body';
import { limbPaint, visage } from '../parts/face';
import { CLIPS, MOVES, STANCE1, ease, mood, nurseLife } from './bosses_c_nurse_moves';
import { BODICE, BUTT, COLS, CROOK, FACE, FLAMES, FALL, FROST, HAIR, LAMP, LINEN, LOCKS, SHOE, SEGS, blanket, blanketChains, bonnet, bundle, frost, frostBones, gown, gownChains, hair, hairBones, lamp, lampBones, lids, lightUp, parting, shawl, staff } from './bosses_c_nurse_parts';
import { sleeve } from './npcs_parts';
import { gowned } from './force_kit';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), V = new THREE.Vector3(), U = new THREE.Vector3(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), REST = new THREE.Vector3(...FALL).normalize(), LAID = new THREE.Quaternion(), SPOT = new THREE.Vector3(), UPRIGHT = new THREE.Quaternion();
/** Schub des Stabs durch die Faust je Clip: weit gefasst reicht die Laterne weit */
const REACH: Record<string, number> = { sweep: 0.74, attack1: 0.5, attack2: 0.74, throw: 0.42, cast: 0.42, castGround: 0.34, castUp: 0.4 }, REACH3: Record<string, number> = { slam: 0.42, heavy: 0.42, attack3: 0.42, throw: 0.6, cast: 0.6 };
/** Clips, in denen das Stabende auf dem Boden steht */
const PLANT = new Set(['channel', 'summon', 'shout', 'stagger']);
/** Glut der Laterne über den Clip */
const BLAZE: Record<string, number> = { sweep: 0.7, throw: 0.8, cast: 0.8, castGround: 0.8, slam: 0.6, heavy: 0.6, attack3: 0.6, attack2: 0.6, castUp: 1.5 };
const surge = (u: number) => ease(u, 0.45, 1) * (1 - ease(u, 1.5, 2.6));

/** Halbmesser des Saums am Boden, samt Stab */ const HEM = 0.72, CLEAR = new THREE.Quaternion();
function live(c: ExtraCtx, ids: Ids) {
  const S = c.S, m = mood(c), t = c.t, dt = c.dt, dead = c.clip === 'death' ? c.u : 0, phased = c.u, key = c.clip, storm = m.a * (1 - 0.55 * m.b), k = (r: number) => 1 - Math.exp(-r * dt);
  // ---- Stab: gleitet durch die Faust, steht beim Aufstoßen auf dem Boden, taucht nie ein
  const wp = S.p[ids.wpn]!, wq = S.q[ids.wpn]!; V.copy(Z).applyQuaternion(wq);
  const far = (m.b > 0.5 ? REACH3[key] : undefined) ?? REACH[key] ?? 0, want = far * ease(phased, 0.15, 0.8) * (1 - ease(phased, 2, 2.8)); m.slide += (want - m.slide) * k(26);
  const slam = (key === 'slam' || key === 'heavy' || key === 'attack3' || (key === 'summon' && m.b > 0.5)) && far === 0, stand = slam ? ease(phased, 0.98, 1.05) * (1 - ease(phased, 2.1, 2.7)) : PLANT.has(key) ? 1 : 0; m.plant += Math.max(-4 * dt, Math.min((slam ? 60 : 4) * dt, stand - m.plant)); // Beginnt oder endet die Handlung, gleitet der Stab, statt durch die Faust zu springen
  let push = m.slide; if (V.y > 0.35) { const foot = BUTT - wp.y / V.y, up = ease(V.y, 0.35, 0.55); push += Math.max(0, foot - push) * up; push += (foot - push) * (slam ? m.plant : ease(m.plant, 0, 1)) * ease(V.y, 0.7, 0.88); /* schräg gehalten reichte er nur bis zur Laterne */ }
  CLEAR.identity(); if (V.y > 0.4) { // Der Fuß des Stabs setzt neben dem Rock auf, nicht darin
    U.copy(V).multiplyScalar(push - BUTT).add(wp); const hip = S.p[0]!, x = U.x - hip.x, z = U.z - hip.z, r = Math.hypot(x, z), hx = wp.x - hip.x, hz = wp.z - hip.z, h = Math.hypot(hx, hz) || 1, need = HEM * (1 - 0.55 * Math.min(1, Math.max(0, U.y))) * ease(V.y, 0.4, 0.75);
    if (r < need) { const k = 0.35 * need, ox = x + (hx / h) * k, oz = z + (hz / h) * k, o = Math.hypot(ox, oz) || 1, out = need - r; U.x += (ox / o) * out; U.z += (oz / o) * out; U.subVectors(wp, U).normalize(); CLEAR.setFromUnitVectors(V, U); }
  }
  glide(m.clear, m.swing, CLEAR, dt, 40); wq.premultiply(m.clear); V.applyQuaternion(m.clear);
  const low = (CROOK + 0.03 - wp.y) / (push + LAMP); if (V.y < low) { const y = Math.min(0.9, low), f = Math.sqrt((1 - y * y) / (V.x * V.x + V.z * V.z || 1)); U.set(V.x * f, y, V.z * f); wq.premultiply(Q.setFromUnitVectors(V, U)); V.copy(U); } // die Krücke rollt über den Boden, statt darin zu versinken
  const lay = dead ? ease(dead, 0.43, 0.56) : 0; wp.addScaledVector(V, push);
  if (lay) { SPOT.set(-0.62, 0.345, 0.62); U.set(-0.62 + 0.25, 0.04, 0.62 - LAMP - BUTT + 0.03); V.copy(SPOT).sub(U).normalize(); LAID.setFromUnitVectors(Z, V); wq.slerp(LAID, lay); SPOT.addScaledVector(V, -LAMP); wp.lerp(SPOT, lay); } // die Laterne steht neben ihr am Boden
  // ---- Laterne: hängt immer aufrecht, pendelt träge gegen die Bewegung
  let i = ids.lamp; S.follow(i); const lp = S.p[i]!; if (Number.isNaN(m.px)) { m.px = lp.x; m.pz = lp.z; } const vx = dt > 1e-4 ? (lp.x - m.px) / dt : 0, vz = dt > 1e-4 ? (lp.z - m.pz) / dt : 0; m.px = lp.x; m.pz = lp.z;
  const h = Math.min(dt, 0.033), gx = Math.max(-0.9, Math.min(0.9, vx * 0.13)), gz = Math.max(-0.9, Math.min(0.9, vz * 0.13 + c.speed * 0.3)); m.vx += ((gx - m.ax) * 90 - m.vx * 5.5) * h; m.vz += ((gz - m.az) * 90 - m.vz * 5.5) * h; m.ax += m.vx * h; m.az += m.vz * h;
  S.q[i]!.setFromEuler(E.set(m.az + 0.03 * Math.sin(t * 1.9), 0.12, -m.ax + 0.03 * Math.sin(t * 1.4 + 1) + 0.12 * storm * Math.sin(t * 5.1) - lay * 0.03));
  const flick = key === 'stagger' ? 0.45 + 0.4 * Math.sin(t * 27) * Math.sin(t * 11.3) : 1, calm = key === 'channel' ? 0.6 : 1; let hot = (1 + (BLAZE[key] ?? 0) * surge(phased)) * flick * calm; if (key === 'castUp') hot -= 0.45 * ease(phased, 0.1, 0.4) * (1 - ease(phased, 0.5, 0.95)); if ((c.act === 'phase' || key === 'roar') && c.phase > 1) hot += 0.9 * ease(c.pt > 20 ? phased / 3 : c.pt / 3.2, 0.32, 0.36) * (1 - ease(c.pt > 20 ? phased / 3 : c.pt / 3.2, 0.5, 0.9)); if (dead) hot = 0.85 + 0.25 * Math.exp(-dead * 9);
  m.fire += (hot - m.fire) * k(key === 'stagger' ? 40 : 12); const pulse = 1 + 0.05 * Math.sin(t * 7.3) + 0.04 * Math.sin(t * 12.1), open = m.b;
  i = ids.roof; S.follow(i); S.q[i]!.multiply(Q.setFromAxisAngle(Z, 1.15 * open)).multiply(Q.setFromAxisAngle(X, 0.25 * open)); i = ids.grid; S.follow(i); if (open > 0.5) S.s[i] = 0.001; i = ids.burst; S.follow(i); if (open <= 0.5) S.s[i] = 0.001;
  i = ids.core; S.follow(i); S.s[i] = Math.min(1.5, (0.82 + 0.2 * m.fire + 0.3 * open) * pulse); const tongue = Math.max(0, 0.42 * m.a + 0.62 * m.b + (m.fire - 1) * 0.55) * (dead ? 1 - 0.75 * ease(dead, 0.35, 0.7) : 1);
  for (let j = 0; j < FLAMES; j++) { i = ids.flame + j; S.follow(i); const f = tongue * (1 + 0.2 * Math.sin(t * 9 + j * 2.1)) * (open > 0.5 || j % 2 === 0 || m.fire > 1.3 ? 1 : 0.6); if (f < 0.08) { S.s[i] = 0.001; continue; } S.s[i] = Math.min(1.7, f); S.q[i]!.setFromEuler(E.set(-m.az * 0.9 - 0.2 * storm - 0.12 * open * Math.cos(j * 1.257), 0.25 * Math.sin(t * 2.3 + j), 0.8 * m.ax - 0.3 * storm + 0.12 * Math.sin(t * 6.1 + j * 1.7))); if (open < 0.5) S.p[i]!.y += 0.24 * S.s[ids.lamp]!; } // geschlossen schlagen sie nur oben hinaus
  // ---- Haube: fliegt im Phasenwechsel davon
  i = ids.cap; const fly = c.phase > 1 ? (c.pt > 20 || c.phase > 2 ? 1 : ease(c.pt, 1.05, 1.15) * Math.min(1, Math.max(0, (c.pt - 1.05) / 1.3))) : 0; if (fly > 0) { V.set(1.5, 1.1, -2.6).multiplyScalar(fly * 1.25); S.p[i]!.add(V); S.p[i]!.y += 0.3 * Math.sin(fly * 9); S.q[i]!.multiply(Q.setFromEuler(E.set(-5 * fly, 3 * fly, 4 * fly))); S.s[i] = fly >= 0.98 ? 0.001 : 1 - 0.75 * fly * fly; if (fly >= 0.98) S.p[i]!.copy(S.p[2]!); }
  // ---- Haar: folgt dem Sturm, nicht dem Kopf
  const loose = c.phase > 1 ? (c.pt > 20 || c.phase > 2 ? 1 : ease(c.pt, 1.05, 1.5)) : 0, gust = 0.75 + 0.25 * Math.sin(t * 1.3) + 0.12 * Math.sin(t * 3.7), blow = (0.3 + 0.7 * storm) * gust * (dead ? 1 - 0.8 * ease(dead, 0.3, 0.7) : 1);
  for (let j = 0; j < LOCKS.length; j++) for (let n = 0; n < 3; n++) { i = ids.hair + j * 3 + n; S.follow(i); if (loose < 0.02) { S.s[i] = 0.001; S.p[i]!.copy(S.p[ids.head]!); continue; } const p = t * 4.6 + j * 1.3 - n * 1.15, a = (0.1 + 0.13 * n) * (0.35 + blow); const f = j / (LOCKS.length - 1) - 0.5; V.set((0.85 + 1.1 * f) * blow + a * Math.sin(p), -1 + (0.6 + 0.5 * ((j * 0.618) % 1)) * blow * (0.7 + 0.12 * n) + a * Math.cos(p * 0.8 + 1), -0.4 - (0.6 - 0.7 * f) * blow - 0.7 * c.speed + a * 0.6 * Math.sin(p * 1.2 + 2)).normalize(); S.q[i]!.setFromUnitVectors(REST, V); if (!n) S.s[i] = Math.max(0.05, loose); }
  // ---- Lider: zu beim Wiegenlied, beim Blick auf die Decke und am Ende
  const shut = key === 'channel' ? ease(phased, 0.5, 0.9) * (1 - ease(phased, 2.3, 2.6)) : dead ? ease(dead, 0.78, 0.92) : (c.act === 'intro' ? 1 - ease(c.u, 0.3, 0.4) : Math.sin(t * 0.83) > 0.988 ? 1 : 0); m.lull += (shut - m.lull) * k(18); S.s[ids.lids] = m.lull < 0.06 ? 0.001 : 0.7 + 0.3 * m.lull;
  // ---- Decke: lose über dem Arm oder zum leeren Bündel gewickelt
  const wrap = Math.max(m.b, key === 'channel' ? ease(phased, 0.2, 0.7) * (1 - ease(phased, 2.35, 2.8)) : 0, dead ? ease(dead, 0.1, 0.3) : 0, c.act === 'intro' ? 1 - ease(c.u, 0.36, 0.5) : key === 'roar' && c.phase < 2 ? 1 - ease(phased, 1.1, 1.5) : 0); m.wrap += (wrap - m.wrap) * k(14); i = ids.bundle;
  if (m.wrap < 0.04) { S.s[i] = 0.001; S.p[i]!.copy(S.p[2]!); } else { const e = S.p[ids.foreL]!, w = S.p[ids.handL]!; V.copy(e).lerp(w, 0.62); U.set(0, 0.1, 0.27).applyQuaternion(S.q[2]!).add(S.p[2]!); V.lerp(U, 0.6); V.y += 0.12; S.p[i]!.copy(V); S.q[i]!.copy(S.q[2]!).multiply(Q.setFromEuler(E.set(-0.15, 0.3, -0.42 - 0.25 * m.b))); S.s[i] = 0.25 + 0.75 * m.wrap; }
  // ---- Eis: wächst am Saum, haftet an der Lage des Stoffs im letzten Bild
  const grow = Math.max(0, m.a + 0.25 * m.b); for (let j = 0; j < FROST.length; j++) { i = ids.ice + j; const o = FROST[j]![0] * 7, b = m.hem; if (grow < 0.03 || Number.isNaN(b[o]!)) { S.s[i] = 0.001; S.p[i]!.set(0, 0.5, 0); continue; } const g = ids.tail[FROST[j]![0]]!, a = S.rest[i]!, r = S.rest[g]!; Q.set(b[o + 3]!, b[o + 4]!, b[o + 5]!, b[o + 6]!); V.set(a.x - r.x, a.y - r.y, a.z - r.z).applyQuaternion(Q); const y = Math.max(0.055, b[o + 1]! + V.y - 0.03); S.p[i]!.set(b[o]! + V.x, y, b[o + 2]! + V.z); S.q[i]!.copy(Q.slerp(UPRIGHT, 0.88)); S.s[i] = Math.min(1.25, grow * (0.8 + 0.2 * Math.min(1, m.a * 2))); }
  // ---- Rock: der Sturm drückt die Glocke zur Seite und bläht sie
  m.gale += (storm * (dead ? 0 : 1) - m.gale) * k(3); if (m.gale > 0.01) { const g = m.gale; R.setFromEuler(E.set(-(0.07 + 0.045 * Math.sin(t * 2.3)) * g - 0.16 * c.speed * g, 0.05 * Math.sin(t * 1.7) * g, (0.1 + 0.05 * Math.sin(t * 1.9 + 1)) * g)); S.q[0]!.premultiply(R); S.s[0] = 1 + (0.05 + 0.03 * Math.sin(t * 3.1)) * g; }
  const slant = Math.acos(Math.max(0.2, Math.min(0.94, (S.p[0]!.y + 0.05) / 1.34))) - 0.348; // sinkt sie, legt sich die Glocke ringsum aus
  for (let j = 0; j < COLS; j++) { i = ids.rock[j]!; S.follow(i); const a = (j / COLS) * 2 * Math.PI; S.q[i]!.multiply(Q.setFromAxisAngle(V.set(Math.cos(a), 0, -Math.sin(a)), -Math.max(0, slant) * 0.84)); }
}
interface Ids { wpn: number; lamp: number; roof: number; grid: number; burst: number; core: number; flame: number; cap: number; hair: number; head: number; lids: number; bundle: number; foreL: number; handL: number; ice: number; tail: number[]; rock: number[] }

const SKIRTED_CLIPS = gowned(CLIPS), SKIRTED = gowned(MOVES);
export function frostNurse(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.56, legL: 0.55, ankle: 0.09, hipW: 0.11, spine: 0.15, chest: 0.2, neckH: 0.245, neck: 0.085, shH: 0.2, shW: 0.205, armU: 0.36, armL: 0.35, head: 0.31, foot: 0.17 }));
  const cols = gownChains(rig); blanketChains(rig); lampBones(rig); const h = rig.at('head'), ch = rig.at('chest'); rig.bone('x_haube', 'head', [h[0], h[1] + 0.14, h[2]]); hairBones(rig); for (const [n, m] of [['zopfl', 1], ['zopfr', -1]] as const) rig.chain(n, 'head', [0.05, -0.35, -0.75, -1.15].map((y): V3 => [h[0] + m * 0.13, h[1] + rig.body.head * y, h[2] + 0.12]), { hair: true, stiff: 0.05, gravity: 8, drag: 2.6, pad: 0.03, radial: [m * 0.3, 0, 1], onto: 'chest' }); /* hängen nur im Netz der Modelldatei */ rig.bone('x_lider', 'head', [h[0], h[1] + 0.15, h[2] + 0.02]); rig.bone('x_buendel', 'chest', [0, ch[1] + 0.1, 0.35]); frostBones(rig);
  const s = new Sculpt(rig, detail);
  gown(s, cols); s.both(() => boot(s, SHOE, { shaft: 0.35, size: 1.05 }));
  torso(s, BODICE, { chest: 0.98, waist: 1.1, hip: 1.05, depth: 1.02, bust: 0.7, muscle: 0.2 }); s.both(() => { sleeve(s, BODICE, { r0: 0.078, r1: 0.064, puff: 0.34, bell: 0.05, cuff: LINEN, cuffLen: 0.13, cuffR: 0.008, to: 0.95, lining: BODICE }); fist(s, limbPaint(FACE), { size: 1.22 }); });
  shawl(s); visage(s, FACE); hairCap(s, HAIR, { r: 1.07, front: 0.02, back: 0.95 }); parting(s); lids(s, 'x_lider'); bonnet(s, 'x_haube'); hair(s); staff(s); s.keep(() => { blanket(s); bundle(s, 'x_buendel'); lamp(s); frost(s); });
  const ids: Ids = { wpn: rig.id('wpnR'), lamp: rig.id('x_lampe'), roof: rig.id('x_dach'), grid: rig.id('x_gitter'), burst: rig.id('x_bruch'), core: rig.id('x_kern'), flame: rig.id('x_zunge0'), cap: rig.id('x_haube'), hair: rig.id('x_haar0_0'), head: rig.id('head'), lids: rig.id('x_lider'), bundle: rig.id('x_buendel'), foreL: rig.id('foreL'), handL: rig.id('handL'), ice: rig.id('x_eis0'), tail: Array.from({ length: COLS }, (_, i) => rig.id(cols[i]! + (SEGS - 1))), rock: Array.from({ length: COLS }, (_, i) => rig.id('x_rock' + i)) };
  const glowAt: V3 = [-0.42, 1.62, 0.95];
  return { key: 'frost_nurse', geometry: s.finish({ then: (g) => lightUp(g, rig, glowAt) }), rig, style: 'staff', height: 2.25, size: 1.08, bound: 3, tip: [0, 0, LAMP], extra: (c) => live(c, ids), life: nurseLife, clips: SKIRTED_CLIPS, moves: SKIRTED, stance: STANCE1, dissolve: '#ffb45e', wind: 1.1, gait: { swing: 0.05, swingR: 0.03, lean: 0.5, sway: 0.7 }, opts: { toeOut: 0.12, handL: 'up', skirt: 0.56 } };
}
