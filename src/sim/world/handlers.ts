import { InteractableHandlers } from '../registry';
/** Basis-Handler. Paket „Welt“ ergänzt die übrigen Arten. */
InteractableHandlers.add('building', { use(w, i, by) { w.emit({ type: 'panel', playerId: by.id, panel: i.data.building }); } });
InteractableHandlers.add('exit_portal', { use(w) { w.endRun(true); } });
InteractableHandlers.add('chest', { use(w, i) { i.state = 2; for (const p of w.players) w.spawnPickup({ kind: 'resource', resource: 'gold', amount: 40, ownerId: p.id, x: i.x, z: i.z + 1 }); } });
