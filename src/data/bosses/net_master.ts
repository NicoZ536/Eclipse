/** Sönke, der Netzmeister (Heringsholm): Er fängt jeden ein, der hinausfahren will. Bei Ebbe wird ihm sein eigener Schlick zum Verhängnis. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { area } from '../../sim/ai/kit';
import { arenaOf } from '../../sim/ai/bosses/core';
import { falter, rush } from '../../sim/ai/bosses/captain';
import { visibleHeroes } from '../../sim/ai/senses';
import { inTurn } from '../../sim/party';
import { dist } from '../../core/math';
import { bossDef, heavy } from './kit';

/** So lange hängt er im Schlick fest */ export const BOGGED = 5;
const drag = rush({ dmg: 1.25, width: 1.7, knockback: 2.6, stunOnWall: 2 });

reg(Abilities,
  heavy('nm_hook', 'Bootshaken', 4.6, 0.85, 2.4, { anim: 'thrust', turn: 2.2, lunge: 0.8, hits: [{ at: 0.05, shape: { k: 'rect', l: 5.4, w: 1.7 }, damage: 1.15, heavy: true, knockback: 1.2 }] }),
  heavy('nm_swing', 'Bleigewichte schwingen', 4.4, 0.95, 4, { anim: 'sweep', turn: 1.8, recover: 0.8, hits: [{ at: 0.05, shape: { k: 'cone', r: 5.1, arc: 2.9 }, damage: 1, heavy: true, knockback: 2.8 }] }),
  // Zwei Netze auf wechselnde Helden, in der zweiten Phase drei.
  heavy('nm_net', 'Netz auswerfen', 15, 0.95, 8, { anim: 'throw', turn: 2.2, recover: 0.7, telegraph: null, onActive: ({ w, a }) => {
    for (const h of inTurn(a, 'net', visibleHeroes(w, a), (a.boss?.phase ?? 1) > 1 ? 3 : 2)) { const x = h.x + h.vx * 0.35, z = h.z + h.vz * 0.35; w.emit({ type: 'fx', fx: 'net_throw', x: a.x, z: a.z, r: 1, element: 'physical', x2: x, z2: z }); area(w, a, { x, z, shape: { k: 'circle', r: 2.3 }, look: 'fish_net', element: 'physical', arm: 1.1, life: 0.6, dmg: 0.6, status: [{ id: 'root', dur: 1.6 }] }); }
  } }),
  // Er rennt mit dem Schleppnetz los. Führt der Weg durch freiliegenden Schlick, bleibt er mitten im eigenen Netz stecken.
  heavy('nm_drag', 'Schleppnetz', 13, 1.05, 8, { anim: 'dash', turn: 1.8, active: 1, lunge: 13, recover: 0.9, unblockable: true, telegraph: { k: 'rect', l: 14.4, w: 3.4 }, tags: ['charge', 'heavy'], onEnd: drag.onEnd,
    onTick: (c, t, dt) => { const { w, a } = c, mud = w.state.zones.find((z) => z.look === 'mud_flat' && z.ownerId === a.id && dist(z.x, z.z, a.x, a.z) < 2.3); if (mud) { a.vx = a.vz = 0; w.emit({ type: 'fx', fx: 'mud_stuck', x: a.x, z: a.z, r: 2.4, element: 'physical' }); mud.mem.done = true; falter(w, a, BOGGED, 0.04); return; } drag.onTick!(c, t, dt); } }),
  // Netze quer über den ganzen Hof, Reihe für Reihe. In jeder Reihe klafft dieselbe Lücke, sie wandert nur ein Stück.
  heavy('nm_rows', 'Alle Netze einholen', 99, 1.2, 20, { aim: 'self', anim: 'roar', turn: 0, recover: 1.1, telegraph: null, onActive: ({ w, a }) => {
    const c = arenaOf(w, a), dir = w.rng.range(0, Math.PI * 2), ux = Math.sin(dir), uz = Math.cos(dir), n = 6, W = (c.r * 2) / n; let gap = w.rng.range(-c.r * 0.45, c.r * 0.45); const step = w.rng.chance(0.5) ? 1.7 : -1.7;
    for (let i = 0; i < n; i++) { const s = -c.r + W * i, half = c.r; for (const [from, to] of [[-half, gap - 2], [gap + 2, half]] as const) { const l = to - from; if (l < 1) continue; const x = c.x + ux * s + uz * from, z = c.z + uz * s - ux * from; area(w, a, { x: x + ux * W * 0.5, z: z + uz * W * 0.5, rot: dir + Math.PI / 2, shape: { k: 'rect', l, w: W * 0.8 }, look: 'net_row', element: 'physical', arm: 1.5 + i * 0.6, dmg: 0.9, heavy: true, knockback: 1, status: [{ id: 'slow', dur: 2 }] }); } gap = Math.max(-c.r * 0.6, Math.min(c.r * 0.6, gap + step)); }
  } }),
);
reg(Enemies, bossDef('net_master', 'Sönke, der Netzmeister', 'Lässt niemanden hinaus', 'Seine zwei Söhne sind hinausgefahren und nicht wiedergekommen. Seitdem spannt er Netze um den Hafen.', 'Das Netz liegt zusammengelegt neben ihm. Er schaut aufs Meer hinaus und wartet nicht mehr.', {
  hp: 6500, power: 23, armor: 24, speed: 2.8, radius: 1.1, scale: 1.8, poise: 420, xp: 235, resist: { lightning: -0.25, ice: 0.2 }, abilities: ['nm_hook', 'nm_swing', 'nm_net', 'nm_drag', 'nm_rows'],
}));
Enemies.get('net_master').boss!.phases = [0.5];
