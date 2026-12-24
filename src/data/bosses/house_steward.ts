/** Albrecht, der Haushofmeister: Er schließt Fenster, damit er sich nicht erinnern muss. Ablauf der Regelprobe: sim/ai/bosses/house_steward */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { angleTo, dist } from '../../core/math';
import { area, bark, callMinions, groundWave, ringWave, shot } from '../../sim/ai/kit';
import { aimToClose, brightOf, closeAimed } from '../../sim/ai/bosses/daylight';
import { arenaOf } from '../../sim/ai/bosses/core';
import { visibleHeroes } from '../../sim/ai/senses';
import { aliveHeroes } from '../../sim/ai/util';
import { inTurn, isGroup } from '../../sim/party';
import type { Actor, Interactable, Zone } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { bossDef, heavy } from './kit';

const phase = (a: Actor) => a.boss?.phase ?? 1;
/** Ansagezeiten beim Schließen einzelner Plätze und beim großen Rundgang */ const CLOSE = 1.7, CURFEW = 2;
/** So viele Plätze schließt er nach dem Knien wieder */ export const CURFEW_N = 4;
const byDist = (a: Actor) => (p: Interactable, q: Interactable) => dist(p.x, p.z, a.x, a.z) - dist(q.x, q.z, a.x, a.z) || p.id - q.id;
const pull = (w: World, z: Zone, dt: number) => { for (const h of aliveHeroes(w)) { const d = dist(h.x, h.z, z.x, z.z); if (d > 2.2 && d < (z.shape as { r: number }).r) { const an = angleTo(h.x, h.z, z.x, z.z); h.kx += Math.sin(an) * 13 * dt; h.kz += Math.cos(an) * 13 * dt; } } };

reg(Abilities,
  heavy('al_sweep', 'Leuchter schwingen', 5, 1, 2.5, { anim: 'sweep', turn: 1.9, hits: [{ at: 0.05, shape: { k: 'cone', r: 6, arc: 2.5 }, damage: 1.2, heavy: true, knockback: 2 }] }),
  heavy('al_thrust', 'Bitte zurücktreten', 6.4, 0.9, 4.5, { anim: 'thrust', turn: 2.1, lunge: 1.2, recover: 0.8, hits: [{ at: 0.06, shape: { k: 'rect', l: 7, w: 1.9 }, damage: 1.1, heavy: true, knockback: 3.4 }] }),
  // Wo der Leuchter aufschlägt, läuft schwarzes Wachs in Bahnen weiter.
  heavy('al_slam', 'Ruhe im Haus', 6, 1.15, 6, { turn: 1.6, unblockable: true, recover: 1, hits: [{ at: 0, shape: { k: 'circle', r: 3, offset: 2.7 }, damage: 1.55, heavy: true, knockback: 1.4, fx: 'candle_slam' }],
    onActive: ({ w, a, aim }) => { w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.7 }); for (const o of phase(a) > 1 ? [-0.7, 0, 0.7] : [0]) groundWave(w, a, aim + o, { look: 'wax_run', element: 'fire', len: 13, width: 1.8, speed: 11, from: 4.8, arm: 0.5, dmg: 0.85, status: [{ id: 'slow', dur: 1.5 }] }); } }),
  heavy('al_wax', 'Schwarzes Wachs', 16, 0.85, 7, { element: 'fire', anim: 'castUp', telegraph: null, recover: 0.6, onActive: ({ w, a }) => {
    const apart = isGroup(w) ? 4 : 2.8, set: { x: number; z: number }[] = [], put = (x: number, z: number, arm: number) => { if (set.some((q) => dist(q.x, q.z, x, z) < apart)) return; set.push({ x, z }); area(w, a, { x, z, shape: { k: 'circle', r: 1.9 }, look: 'wax_drop', element: 'fire', arm, dmg: 0.9, heavy: true, status: [{ id: 'slow', dur: 1.5 }] }); };
    for (const h of visibleHeroes(w, a)) { put(h.x, h.z, 1); put(h.x + h.vx * 0.8, h.z + h.vz * 0.8, 1.25); } for (let i = 0; i < 9 && set.length < 7; i++) { const an = w.rng.range(0, 6.283), r = w.rng.range(3, 10); put(a.x + Math.sin(an) * r, a.z + Math.cos(an) * r, 1.15 + i * 0.09); }
  } }),
  // Er lässt alle antreten: Teppichbahnen quer durch den Raum, erst jede zweite, dann die übrigen.
  heavy('al_rows', 'Alle in eine Reihe', 99, 1, 17, { aim: 'self', anim: 'castGround', turn: 0, recover: 0.7, telegraph: null, onActive: ({ w, a }) => {
    const c = arenaOf(w, a), dir = w.rng.range(0, Math.PI), n = 6, W = (c.r * 2) / n; bark(w, a, 'Stellt euch zwischen die Teppiche!', 30, 'house_steward', 'threat');
    for (let i = 0; i < n; i++) { const s = (i - (n - 1) / 2) * W, x = c.x + Math.cos(dir) * s - Math.sin(dir) * c.r, z = c.z - Math.sin(dir) * s - Math.cos(dir) * c.r; area(w, a, { x, z, rot: dir, shape: { k: 'rect', l: c.r * 2, w: W - 0.4 }, look: 'carpet_run', element: 'physical', arm: i % 2 ? 3.3 : 1.7, dmg: 1.05, heavy: true, knockback: 1 }); }
  } }),
  // Schließt die nächsten hellen Plätze. Er lässt sich dabei stören: Taumelt er, bleiben sie offen.
  heavy('al_close', 'Licht aussperren', 99, CLOSE, 13, { element: 'shadow', aim: 'self', anim: 'castUp', turn: 0, armored: false, recover: 0.7, telegraph: null, tags: ['snuff'],
    onStart: ({ w, a }) => { aimToClose(w, a, brightOf(w, a).sort(byDist(a)).slice(0, phase(a) > 1 ? 2 : 1), CLOSE); bark(w, a, phase(a) > 1 ? 'Es muss dunkel sein! Geht mir aus dem Weg!' : 'Hier ist es zu hell. Stört mich nicht, ich mache zu!', 25, 'house_steward', phase(a) > 1 ? 'angry' : 'threat'); },
    onActive: ({ w, a }) => { closeAimed(w, a); } }),
  heavy('al_curfew', 'Alle Läden zu', 99, CURFEW, 0, { element: 'shadow', aim: 'self', anim: 'castUp', turn: 0, recover: 0.8, telegraph: null, tags: ['heavy', 'mechanic'],
    onStart: ({ w, a }) => { const l = brightOf(w, a), pick: Interactable[] = []; while (l.length && pick.length < CURFEW_N) pick.push(...l.splice(w.rng.int(0, l.length - 1), 1)); aimToClose(w, a, pick, CURFEW); },
    onActive: ({ w, a }) => { closeAimed(w, a); a.mem.mustClose = false; } }),
  heavy('al_staff', 'Nach den Dienern rufen', 99, 1.1, 27, { element: 'shadow', aim: 'self', anim: 'summon', turn: 0, recover: 0.6, telegraph: null, tags: ['summon'], onActive: ({ w, a }) => { const h = aliveHeroes(w).length, n = h > 2 ? h - 1 : Math.max(1, h), turn = (a.mem.staff = (a.mem.staff ?? 0) + 1) as number; if (turn % 2 === 0) callMinions(w, a, 'bell_footman', 1, 1, 5); callMinions(w, a, 'veil_walker', n, Math.max(2, n), 4); } }),
  // ---- ab Phase 2
  // Der Bund schlägt ein und platzt auf, die Schlüssel fliegen sternförmig weiter.
  heavy('al_keys', 'Schlüsselbund werfen', 15, 1, 8, { anim: 'throw', turn: 2, recover: 0.8, telegraph: null, onActive: ({ w, a }) => {
    const all = visibleHeroes(w, a), hs = inTurn(a, 'keys', all, isGroup(w) ? 2 : 1); hs.forEach((h, i) => { const x = h.x + h.vx * 0.3, z = h.z + h.vz * 0.3; w.emit({ type: 'fx', fx: 'keys_thrown', x: a.x, z: a.z, r: 1, element: 'physical', x2: x, z2: z }); area(w, a, { x, z, shape: { k: 'circle', r: 2.6 }, look: 'keys_landing', element: 'physical', arm: 1.05 + i * 0.3, dmg: 1.15, heavy: true, knockback: 1.6, mem: { onArm: (w2: World, q: Zone) => { for (let k = 0; k < 8; k++) shot(w2, a, { look: 'house_key', element: 'physical', dir: (k / 8) * Math.PI * 2 + 0.2, speed: 8.5, dmg: 0.5, radius: 0.28, life: 0.9, x: q.x, z: q.z }); } } }); });
  } }),
  // Er reißt einen Vorhang an sich. Der Stoff zieht alle heran, dann schlägt er zu.
  heavy('al_curtain', 'Vorhang an sich reißen', 11, 0.95, 15, { element: 'shadow', aim: 'self', anim: 'castGround', turn: 0, active: 1.5, recover: 0.9, telegraph: null, onActive: ({ w, a }) => {
    area(w, a, { x: a.x, z: a.z, shape: { k: 'circle', r: 10 }, look: 'curtain_pull', element: 'shadow', arm: 0, life: 1.3, tags: ['mark'], mem: { onTick: pull } }); area(w, a, { x: a.x, z: a.z, shape: { k: 'circle', r: 4.6 }, look: 'curtain_snap', element: 'shadow', arm: 1.5, dmg: 1.3, heavy: true, knockback: 3 });
  } }),
  // ---- Phase 3: Er hält sich die Augen zu.
  // Vier Hiebe in zufällige Richtungen; zwischen ihnen ist Platz, und wer weit genug weg ist, steht sicher.
  heavy('al_blind', 'Blind um sich schlagen', 6.5, 0.9, 5, { aim: 'self', anim: 'sweep', turn: 0, active: 2.1, recover: 0.9, telegraph: null, onActive: ({ w, a }) => {
    const first = w.rng.range(0, Math.PI * 2), side = w.rng.chance(0.5) ? 1 : -1; for (let i = 0; i < 4; i++) area(w, a, { x: a.x, z: a.z, rot: first + side * i * 2.2, shape: { k: 'cone', r: 7, arc: 1.5 }, look: 'blind_swing', element: 'physical', arm: 0.85 + i * 0.4, dmg: 1.05, heavy: true, knockback: 1.8 });
  } }),
  heavy('al_grief', 'Es war mein Befehl', 12, 1.2, 13, { element: 'spirit', aim: 'self', anim: 'roar', turn: 0, recover: 1, unblockable: true, hits: [{ at: 0, shape: { k: 'circle', r: 3.6 }, damage: 1.2, heavy: true, knockback: 3, fx: 'grief_burst' }],
    onActive: ({ w, a }) => { w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.9 }); ringWave(w, a, { look: 'grief_ring', element: 'spirit', arm: 0.9, radii: [5, 8.4, 11.8], width: 1.7, delay: 0.5, dmg: 0.9, heavy: true, knockback: 1.4 }); } }),
);
reg(Enemies, bossDef('house_steward', 'Albrecht, der Haushofmeister', 'Hält das Sommerhaus dunkel', 'Er hat Linns Schlitten bei Schnee losgeschickt. Im Licht erinnert er sich daran, darum schließt er jeden Laden.', 'Er sitzt am offenen Fenster und sieht zu, wie die Sonne über das Tal steigt.', {
  hp: 14500, power: 25, armor: 18, speed: 2.6, radius: 1.35, scale: 2.2, xp: 660, resist: { shadow: 0.4, fire: -0.15 },
  abilities: ['al_sweep', 'al_thrust', 'al_slam', 'al_wax', 'al_rows', 'al_close', 'al_curfew', 'al_staff', 'al_keys', 'al_curtain', 'al_blind', 'al_grief'],
}));
Enemies.get('house_steward').boss!.phases = [0.66, 0.33];
