/** Mechthild, die Weberin (Zwischenboss): Sie spannt Fäden und hängt jedes Tuch wieder auf. Im Licht verliert sie schnell den Halt. Ablauf: sim/ai/bosses/cloth_weaver */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { dist } from '../../core/math';
import { area, bark, callMinions, fan, ringWave } from '../../sim/ai/kit';
import { navOf } from '../../sim/ai/nav';
import { aimToClose, brightOf, closeAimed } from '../../sim/ai/bosses/daylight';
import { arenaOf } from '../../sim/ai/bosses/core';
import { visibleHeroes } from '../../sim/ai/senses';
import { aliveHeroes } from '../../sim/ai/util';
import { inTurn, isGroup } from '../../sim/party';
import { isLit } from '../../sim/world/light';
import type { Actor, Zone } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { lane } from './frost_nurse';
import { bossDef, heavy } from './kit';

const late = (a: Actor) => (a.boss?.phase ?? 1) > 1;
/** Gespannte Fäden bremsen jeden, der darin steht. Im Licht sind sie morsch und halten niemanden. */
const snare = (w: World, z: Zone) => { if (z.t < (z.mem.next ?? 0)) return; z.mem.next = z.t + 0.3; const l = (z.shape as { l: number }).l, sx = Math.sin(z.rot), cz = Math.cos(z.rot); for (const h of aliveHeroes(w)) { const f = (h.x - z.x) * sx + (h.z - z.z) * cz, s = Math.abs((h.x - z.x) * cz - (h.z - z.z) * sx); if (f > -0.3 && f < l + 0.3 && s < 0.35 + h.radius && !isLit(w, h.x, h.z)) w.status(h, 'slow', 0.5); } };
/** Flugzeit des Schiffchens in eine Richtung und sein Tempo */ const FLY = 0.85, SHUTTLE = 13;
/** So lange hängt sie an einem Tuch */ const MEND = 2.2;

reg(Abilities,
  heavy('me_sweep', 'Vier Arme', 4.6, 0.95, 2.4, { anim: 'sweep', turn: 2, hits: [{ at: 0.05, shape: { k: 'cone', r: 5.3, arc: 2.7 }, damage: 1.15, heavy: true, knockback: 2.4 }] }),
  // Sie schlägt das halbfertige Tuch wie Flügel auf. In Phase 2 laufen zwei Stoffwellen weiter nach außen.
  heavy('me_flap', 'Weg von mir', 3.6, 1, 6, { anim: 'roar', aim: 'self', turn: 0, recover: 0.8, unblockable: true, hits: [{ at: 0, shape: { k: 'circle', r: 4.4 }, damage: 0.95, heavy: true, knockback: 4, fx: 'cloth_flap' }],
    onActive: ({ w, a }) => { if (late(a)) ringWave(w, a, { look: 'cloth_gust', element: 'physical', arm: 0.85, radii: [5.6, 8.8], width: 1.6, delay: 0.5, dmg: 0.8, heavy: true, knockback: 1.6 }); } }),
  // Das Schiffchen fliegt hinaus und auf derselben Bahn zurück.
  heavy('me_shuttle', 'Weberschiffchen', 12, 0.95, 5, { anim: 'throw', turn: 2.2, active: FLY + 0.1, recover: 0.5, telegraph: { k: 'rect', l: 12, w: 1.3 },
    onActive: ({ w, a, aim }) => { a.mem.shuttle = { x: a.x, z: a.z }; const n = late(a) ? 2 : 1; fan(w, a, n, n > 1 ? 0.5 : 0, { look: 'weaving_shuttle', element: 'physical', dir: aim, speed: SHUTTLE, dmg: 0.95, radius: 0.55, life: FLY, pierce: 9, heavy: true, knockback: 0.8 }); },
    onEnd: ({ w, a, aim }) => { const o = a.mem.shuttle ?? a, n = late(a) ? 2 : 1, d = a.radius + 0.2 + SHUTTLE * FLY; for (let i = 0; i < n; i++) { const dir = aim + (n > 1 ? (i - 0.5) * 0.5 : 0); let k = d; while (k > 3 && navOf(w).clearance(o.x + Math.sin(dir) * k, o.z + Math.cos(dir) * k) < 0) k -= 0.5; fan(w, a, 1, 0, { look: 'weaving_shuttle', element: 'physical', dir: dir + Math.PI, speed: SHUTTLE, dmg: 0.7, radius: 0.55, life: k / SHUTTLE, pierce: 9, x: o.x + Math.sin(dir) * k, z: o.z + Math.cos(dir) * k }); } } }),
  // Fadenbahnen: Stoffstreifen rollen von ihr aus über den Boden, einer je Held. Allein kommen zwei daneben hinzu.
  heavy('me_lanes', 'Fadenbahnen', 14, 0.85, 7, { anim: 'throw', turn: 2.2, telegraph: null, onActive: ({ w, a }) => {
    const all = visibleHeroes(w, a), hs = isGroup(w) ? inTurn(a, 'lanes', all, 3) : all, dirs: number[] = []; for (const h of hs) dirs.push(Math.atan2(h.x - a.x, h.z - a.z)); if (hs.length === 1) dirs.push(dirs[0]! + 0.55, dirs[0]! - 0.55);
    dirs.forEach((rot, i) => area(w, a, { x: a.x, z: a.z, rot, shape: { k: 'rect', l: 14, w: 1.7 }, look: 'thread_lane', element: 'physical', arm: 1 + i * 0.22, dmg: 0.9, heavy: true, status: [{ id: 'slow', dur: 1.5 }] }));
  } }),
  // Fäden quer durch den Raum bremsen, tun aber nicht weh. In Phase 2 reißt sie sie nach einer Weile hoch.
  heavy('me_threads', 'Fäden spannen', 16, 1, 13, { anim: 'castGround', telegraph: null, recover: 0.6, onActive: ({ w, a }) => {
    const c = arenaOf(w, a), dir = w.rng.range(0, Math.PI), hs = visibleHeroes(w, a), t = hs.length ? inTurn(a, 'threads', hs, 1)[0]! : a; let k = 0;
    for (const [turn, off] of [[0, -2.2], [0, 2.2], [Math.PI / 2, -2.2], [Math.PI / 2, 2.2]] as const) { const d = dir + turn, p = lane(c, t.x + Math.cos(d) * off, t.z - Math.sin(d) * off, d); area(w, a, { x: p.x, z: p.z, rot: d, shape: { k: 'rect', l: p.l, w: 0.5 }, look: 'floor_thread', element: 'physical', arm: 0.6, life: 7, tags: ['mark', 'thread'], mem: { onTick: snare } }); if (late(a)) area(w, a, { x: p.x, z: p.z, rot: d, shape: { k: 'rect', l: p.l, w: 1.1 }, look: 'thread_snap', element: 'physical', arm: 2.4 + k++ * 0.25, dmg: 0.75, status: [{ id: 'root', dur: 0.6 }] }); }
  } }),
  // Tücher fallen von oben auf die Helden.
  heavy('me_shroud', 'Tuch fallen lassen', 16, 0.8, 9, { anim: 'castGround', telegraph: null, recover: 0.6, onActive: ({ w, a }) => {
    const all = visibleHeroes(w, a), hs = isGroup(w) ? inTurn(a, 'shroud', all, 3) : all, set: { x: number; z: number }[] = []; for (const h of hs) for (const s of late(a) ? [0, 0.9] : [0]) { const x = h.x + h.vx * s, z = h.z + h.vz * s; if (set.some((q) => dist(q.x, q.z, x, z) < 3)) continue; set.push({ x, z }); area(w, a, { x, z, shape: { k: 'circle', r: 2.2 }, look: 'falling_cloth', element: 'shadow', arm: 1.1 + s * 0.3, dmg: 0.95, heavy: true, status: [{ id: 'root', dur: 0.8 }] }); }
  } }),
  // Hängt ein Tuch wieder auf. Sie steht dabei ungeschützt: Wer sie ins Taumeln bringt, behält das Licht.
  heavy('me_mend', 'Tuch wieder aufhängen', 99, MEND, 9, { element: 'shadow', aim: 'self', anim: 'channel', turn: 0, armored: false, recover: 0.6, telegraph: null, tags: ['snuff'],
    onStart: ({ w, a }) => { const l = brightOf(w, a).sort((p, q) => dist(p.x, p.z, a.x, a.z) - dist(q.x, q.z, a.x, a.z)); aimToClose(w, a, l.slice(0, 1), MEND); bark(w, a, 'Dieses Tuch gehört wieder an seinen Platz!', 20, 'cloth_weaver', 'angry'); },
    onActive: ({ w, a }) => { closeAimed(w, a); } }),
  heavy('me_call', 'Kommt unter mein Tuch', 99, 1.1, 26, { element: 'shadow', aim: 'self', anim: 'summon', turn: 0, recover: 0.6, telegraph: null, tags: ['summon'], onActive: ({ w, a }) => { const n = Math.max(1, Math.min(3, aliveHeroes(w).length)); callMinions(w, a, 'veil_walker', n, n, 3.5); } }),
);
reg(Enemies, bossDef('cloth_weaver', 'Mechthild, die Weberin', 'Webt das Tal dunkel', 'Albrecht hat ihr gesagt, dass die Toten im Licht verschwinden. Seitdem webt sie Tücher, um sie zu beschützen.', 'Sie sitzt in der Sonne, die Hände im Schoß, und webt nichts mehr.', {
  hp: 6400, power: 35, armor: 16, speed: 2.7, radius: 1.1, scale: 1.7, poise: 420, xp: 230, resist: { fire: -0.2, shadow: 0.3 }, abilities: ['me_sweep', 'me_flap', 'me_shuttle', 'me_lanes', 'me_threads', 'me_shroud', 'me_mend', 'me_call'],
}));
Enemies.get('cloth_weaver').boss!.phases = [0.5];
