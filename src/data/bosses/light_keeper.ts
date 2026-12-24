/** Nesrin, die Lichtwärterin: Sie prüft mit Lichtbahnen, dreht dann den Turm selbst und öffnet zuletzt die Linse. Ablauf: sim/ai/bosses/light_keeper */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { angleDiff, angleTo, dist } from '../../core/math';
import { area, callMinions, ringWave, shot } from '../../sim/ai/kit';
import { rayLen } from '../../sim/ai/light/kit';
import { visibleHeroes } from '../../sim/ai/senses';
import { lineClear } from '../../sim/movement';
import { inTurn, isGroup } from '../../sim/party';
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { bossDef, heavy } from './kit';

const phase = (a: Actor) => a.boss?.phase ?? 1;
/** Dauer, die der große Strahl für einen Zug durch die Arena braucht; Anlauf dafür */ export const PASS = 5.5, WIND = 1.4;
/** So lange kündigt sich das Licht der ganzen Linse an */ export const DAWN = 3.6;
/** Abstand der Bahnen in rad */ const FAN = 0.55;

reg(Abilities,
  heavy('lk_hook', 'Langer Haken', 5.4, 1, 2.6, { anim: 'sweep', turn: 2, hits: [{ at: 0.05, shape: { k: 'cone', r: 6.2, arc: 2 }, damage: 1.15, heavy: true, knockback: 1.8 }] }),
  heavy('lk_slam', 'Haken aufstoßen', 5.4, 1.1, 6, { anim: 'slam', turn: 1.6, unblockable: true, recover: 1, hits: [{ at: 0, shape: { k: 'circle', r: 3, offset: 2.4 }, damage: 1.45, heavy: true, knockback: 1.6, fx: 'keeper_slam' }],
    onActive: ({ w, a, aim }) => { w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.6 }); if (phase(a) > 1) ringWave(w, a, { x: a.x + Math.sin(aim) * 2.4, z: a.z + Math.cos(aim) * 2.4, look: 'hook_ring', element: 'physical', arm: 0.85, radii: [4.4], width: 1.8, delay: 0, dmg: 0.8 }); } }),
  // Jede Bahn gehört zu einem Spiegel hinter ihr. Ein Windstein fängt sie ab; dazwischen ist immer Platz.
  heavy('lk_rays', 'Licht aus den Spiegeln', 16, 0.8, 6, { element: 'fire', anim: 'castUp', turn: 2.4, telegraph: null, recover: 0.8, tags: ['light'], onActive: ({ w, a, aim }) => {
    const p = phase(a), n = p < 3 ? 3 : 5, dirs = Array.from({ length: n }, (_, i) => aim + (i - (n - 1) / 2) * FAN), salvo: number[] = [], put = (d: number, arm: number) => area(w, a, { x: a.x, z: a.z, rot: d, shape: { k: 'rect', l: rayLen(w, a.x, a.z, d, 16), w: 1.5 }, look: 'wreath_ray', element: 'fire', arm, life: 0.35, dmg: 1, tags: ['light'], mem: { salvo } });
    // In der Gruppe bekommt auch, wer woanders steht, eine eigene Bahn.
    if (isGroup(w)) for (const h of inTurn(a, 'rays', visibleHeroes(w, a), 3)) { const d = angleTo(a.x, a.z, h.x, h.z); if (dirs.every((q) => Math.abs(angleDiff(q, d)) > FAN * 0.7)) dirs.push(d); }
    for (const d of dirs) put(d, 1.1); if (p > 1) for (let i = 0; i < n - 1; i++) put(aim + (i - (n - 2) / 2) * FAN, 1.9);
  } }),
  heavy('lk_discs', 'Spiegel werfen', 12, 0.9, 8, { anim: 'throw', turn: 2.4, telegraph: { k: 'cone', r: 4.5, arc: 1.2 }, recover: 0.7, onActive: ({ w, a, aim }) => {
    for (const o of [-0.5, 0, 0.5]) { const d = aim + o; let l = 3; while (l < 9.5 && lineClear(w, a.x, a.z, a.x + Math.sin(d) * (l + 0.6), a.z + Math.cos(d) * (l + 0.6))) l += 0.5; const q = shot(w, a, { look: 'mirror_disc', element: 'physical', dir: d, speed: 11, dmg: 0.65, radius: 0.4, life: l / 11, pierce: 9 }); area(w, a, { x: q.x + Math.sin(d) * l, z: q.z + Math.cos(d) * l, shape: { k: 'circle', r: 1.9 }, look: 'disc_flash', element: 'fire', arm: l / 11 + 0.7, dmg: 0.8, tags: ['light'] }); }
  } }),
  heavy('lk_spots', 'Linsen richten', 18, 0.8, 7, { element: 'fire', anim: 'castGround', telegraph: null, turn: 2, recover: 0.6, tags: ['light'], onActive: ({ w, a }) => {
    const all = visibleHeroes(w, a), hs = isGroup(w) ? inTurn(a, 'spots', all, 3) : all, set: { x: number; z: number }[] = [], put = (x: number, z: number, arm: number) => { if (set.some((q) => dist(q.x, q.z, x, z) < (isGroup(w) ? 4 : 2.4))) return; set.push({ x, z }); area(w, a, { x, z, shape: { k: 'circle', r: 2 }, look: 'lens_spot', element: 'fire', arm, dmg: 0.95, heavy: true, tags: ['light'] }); };
    for (const h of hs) { put(h.x, h.z, 1.1); put(h.x + h.vx * 0.8, h.z + h.vz * 0.8, 1.5); const an = w.rng.range(0, 6.28); put(h.x + Math.sin(an) * 4, h.z + Math.cos(an) * 4, 1.9); }
  } }),
  heavy('lk_moths', 'Motten rufen', 99, 1, 28, { aim: 'self', anim: 'summon', turn: 0, telegraph: null, recover: 0.6, tags: ['summon'], onActive: ({ w, a }) => { w.emit({ type: 'fx', fx: 'moths_come', x: a.x, z: a.z, r: 4, element: 'physical' }); const n = Math.min(3, Math.max(1, w.players.length)); callMinions(w, a, 'lamp_moth', n, n, 4); } }),
  // Beides läuft über den Takt in sim/ai/bosses/light_keeper: Der Strahl zieht weiter, auch wenn sie dabei taumelt.
  heavy('lk_turn', 'Den Turm drehen', 99, WIND, 0, { element: 'fire', aim: 'self', anim: 'channel', turn: 0, active: PASS, recover: 0.6, telegraph: null, unblockable: true, tags: ['heavy', 'mechanic', 'light'], onActive: ({ a }) => { a.mem.passGo = true; } }),
  heavy('lk_dawn', 'Alles Licht auf einmal', 99, DAWN, 0, { element: 'fire', aim: 'self', anim: 'channel', turn: 0, active: 0.3, recover: 1.4, telegraph: null, unblockable: true, tags: ['heavy', 'mechanic', 'light'] }),
);
reg(Enemies, bossDef('light_keeper', 'Nesrin, die Lichtwärterin', 'Hütet das letzte Sonnenlicht', 'Sie wohnt seit über hundert Jahren im Leuchtturm. Einmal hat sie Karhaz geholfen, und er hat damit die Sonne angekettet. Darum traut sie niemandem mehr.', 'Sie hat die Augenbinde abgenommen und sich auf die Stufen gesetzt.', {
  hp: 6200, power: 15.5, armor: 26, speed: 2.6, radius: 1.2, scale: 2.2, poise: 520, xp: 700, resist: { fire: 0.5, arcane: 0.2, shadow: -0.25 }, abilities: ['lk_hook', 'lk_slam', 'lk_rays', 'lk_discs', 'lk_spots', 'lk_moths', 'lk_turn', 'lk_dawn'],
}));
