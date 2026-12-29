/**
 * Der Weg zum Boss: Die Siegel sind längst gebrochen, das Tor steht offen. Den Kampf selbst führt der Director. Spielen mehrere dieselbe Klasse, fehlt
 * ihnen Heilung oder Schutz; dafür liegt nach jedem Sechstel seines Lebens ein Seelenlicht in der Arena.
 */
import { healOrb } from '../../sim/world/api';
import { addQuest } from '../../sim/world/quests';
import { bars, hold } from '../../sim/world/shared';
import { REGION_TEXT } from '../story/regions';

const STEPS = 6;
addQuest('boss', {
  setup(w) { const b = w.map.rooms.find((r) => r.type === 'boss'); if (b) for (const g of w.state.gates) if (bars(g, b.id)) hold(w, g, b.id, false, true); },
  update(w) {
    const ps = w.players, boss = w.state.run.bossId ? w.actor(w.state.run.bossId) : null; if (!boss || boss.dead || new Set(ps.map((p) => p.defId)).size === ps.length) return;
    const step = Math.floor((1 - boss.hp / boss.stats.maxHp) * STEPS); if (step <= (w.mem.bossOrbs ?? 0)) return; w.mem.bossOrbs = step; const a = w.map.arena ?? boss; for (const x of [-3, 3]) healOrb(w, a.x + x, a.z, 0.3);
  },
  aim(w) { const b = w.map.rooms.find((r) => r.type === 'boss'); return { text: REGION_TEXT[w.state.spec.regionId]?.toBoss ?? 'Geht zum Boss', rooms: b ? [b.id] : [] }; },
});
