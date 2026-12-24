/**
 * Der Weg zum Boss: Die Siegel sind längst gebrochen, das Tor steht offen. Den Kampf selbst führt der Director.
 */
import { addQuest } from '../../sim/world/quests';
import { REGION_TEXT } from '../story/regions';

addQuest('boss', {
  setup(w) { const b = w.map.rooms.find((r) => r.type === 'boss'); if (b) for (const g of w.state.gates) if (g.roomId === b.id) g.closed = false; },
  update() {},
  aim(w) { const b = w.map.rooms.find((r) => r.type === 'boss'); return { text: REGION_TEXT[w.state.spec.regionId]?.toBoss ?? 'Geht zum Boss', rooms: b ? [b.id] : [] }; },
});
