/** Rurik: Bootsrümpfe sind Deckung vor seinen Splittern und Köder für seine Axt. Jede Flut spült neue an. */
import { hulls } from '../../../data/bosses/wreck_bosun';
import { between } from '../../../data/bosses/sea_kit';
import { ebbing } from '../../../data/enemies/mistsea';
import { angleTo, dist } from '../../../core/math';
import { giveOrder } from '../orders';
import { placeThing, takeBack } from './captain';
import { arenaPoint, defineBoss, type Boss } from './core';

function wash(b: Boss) {
  const { w, a, m } = b, flood = !ebbing(w), first = m.flood === undefined; if (!first && m.flood === flood) return; m.flood = flood; if (!first && !flood) return;
  const have = hulls(w, a); for (let k = have.length, i = 0; k < 3 && i < 8; i++) { const p = arenaPoint(b, (m.hullN = (m.hullN ?? 0) + 1) * 2.3, b.arena.r * 0.55, 1.2); if (have.some((h) => dist(h.x, h.z, p.x, p.z) < 5) || dist(p.x, p.z, a.x, a.z) < 3) continue; const h = placeThing(w, a, 'boat_hull', p.x, p.z); h.facing = h.pf = (m.hullN * 1.9) % 6.28; have.push(h); k++; w.emit({ type: 'fx', fx: 'hull_wash', x: p.x, z: p.z, r: 2.4, element: 'physical' }); }
  for (const p of w.players) w.toast(p.id, first ? 'Bootsrümpfe schützen euch vor Splittern. Und schlägt Rurik in einen hinein, steckt seine Axt fest.' : 'Die Flut spült neue Bootsrümpfe an.', 'info');
}
/** Steht ein Rumpf zwischen ihm und dem Ziel, haut er am liebsten von oben zu. */
const blocked = (b: Boss) => between(b.a, b.t, hulls(b.w, b.a).map((h) => ({ x: h.x, z: h.z, r: 1.6 })));
defineBoss({
  id: 'wreck_bosun',
  keep: 1.5, rest: [[1.1, 1.8], [0.8, 1.4]], speed: [1, 1.2], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'wb_chop', w: 4, then: (b) => (b.phase > 1 && b.w.rng.chance(0.4) ? ['wb_split'] : []) }, { id: 'wb_split', w: 3 }, { id: 'wb_split', w: 9, when: blocked }, { id: 'wb_ram', w: 4, min: 3.5, when: (b) => !blocked(b) },
    { id: 'wb_hail', w: 5, min: 1.5, when: (b) => hulls(b.w, b.a).length > 0 }, { id: 'wb_masts', w: 5, phases: [2], max: 99 }, { id: 'wb_crew', w: 3, phases: [2], max: 99 },
  ],
  tick(b) {
    const { w, a, m } = b; wash(b); if (a.action?.id !== 'wb_hail' || a.action.phase !== 'windup' || m.hailed === a.anim.seq) return; m.hailed = a.anim.seq;
    giveOrder(w, { kind: 'safe', points: hulls(w, a).map((h) => { const d = angleTo(a.x, a.z, h.x, h.z); return { x: h.x + Math.sin(d) * 1.9, z: h.z + Math.cos(d) * 1.9, r: 1.2 }; }), r: 1.2, dur: 1.8, by: a.id });
  },
  onEnd(w, a) { for (const h of hulls(w, a)) takeBack(w, h.id, 'hull_break'); },
});
