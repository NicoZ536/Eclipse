import type { Actor, Interactable } from '../../../contracts/sim';
import type { Kit } from '../../game/kit';
import type { World } from '../../../sim/World';
import { refOfUse } from '../../../pack/sim/scene/things';

export interface EntityPart { actor(id: number): Actor | undefined; thing(id: number): Interactable | undefined; height(id: number): number; clone(id: number, dx: number, dz: number): Actor; take(id: number): () => void; name(t: Interactable): string; /** Eintrag der Szene, zu dem ein Ding gehört: Dort lässt es sich dauerhaft ändern (Modul scene) */ owner(id: number): string | null }
/** Wesen und Objekte der laufenden Welt: finden, auswählen, verdoppeln, entfernen und wieder einsetzen. */
export default (kit: Kit): EntityPart => {
  const { THREE } = kit, box = new THREE.Box3(), at = new THREE.Vector3(), low = new THREE.Vector3(), high = new THREE.Vector3(), world = (): World => { if (!kit.world) throw new Error('Es läuft keine Szene.'); return kit.world; };
  const actor = (id: number) => kit.world?.state.actors.find((a) => a.id === id), thing = (id: number) => kit.world?.state.interactables.find((o) => o.id === id);
  const heights = new Map<string, number>(), height = (id: number) => { const a = actor(id), f = kit.parts.stage?.figs.get(id); if (!a) return 1; const key = `${a.defId}/${a.scale}`; let h = heights.get(key); if (h === undefined && f) { h = f.tall?.() || undefined; if (h) heights.set(key, (h = Math.min(8, Math.max(0.6, h)))); } return h ?? 1.8 * (a.scale || 1); };
  kit.view.pickers.add((ray) => {
    const w = kit.world; if (!w) return null; let best: { ref: string; distance: number } | null = null; const test = (ref: string, x: number, y: number, z: number, r: number, h: number) => { box.set(low.set(x - r, y, z - r), high.set(x + r, y + h, z + r)); if (!ray.intersectBox(box, at)) return; const distance = at.distanceTo(ray.origin); if (!best || distance < best.distance) best = { ref, distance }; };
    for (const a of w.state.actors) test(`actor:${a.id}`, a.x, a.y, a.z, Math.max(0.3, a.radius), height(a.id)); for (const o of w.state.interactables) test(refOfUse(w, o.id) ?? `thing:${o.id}`, o.x, 0, o.z, 0.45, o.kind === 'npc' ? 1.8 : 0.8); return best;
  });
  return {
    actor, thing, height, owner: (id) => (kit.world ? refOfUse(kit.world, id) : null),
    name: (o) => { const npc = o.data.npc as string | undefined, folk = npc ? kit.folk(npc) : undefined; return folk ?? (o.prompt.trim() || o.kind); },
    clone(id, dx, dz) {
      const w = world(), a = actor(id); if (!a) throw new Error('Dieses Wesen gibt es nicht mehr.'); let c: Actor;
      if (a.kind === 'enemy') c = w.spawnEnemy(a.defId as never, a.x + dx, a.z + dz, { level: a.level, elite: [...a.elite], roomId: a.mem.roomId }); else if (a.kind === 'companion') c = w.addCompanion(a.ownerId, a.defId as never, a.level); else if (a.kind === 'summon') { const o = actor(a.ownerId); if (!o) throw new Error('Der Beschwörer fehlt.'); c = w.spawnSummon(a.defId as never, o, a.x + dx, a.z + dz); } else throw new Error('Spieler lassen sich nicht verdoppeln.');
      c.hp = a.hp; c.facing = c.pf = a.facing; Object.assign(c.stats, structuredClone(a.stats)); return c;
    },
    /** Nimmt etwas aus der Welt; der Rückgabewert setzt genau dasselbe wieder ein. */
    take(id) {
      const w = world(), a = actor(id); if (a) { if (a.kind === 'player') throw new Error('Der Spieler lässt sich nicht löschen.'); w.removeActor(id); return () => { if (kit.world !== w) throw new Error('Diese Szene läuft nicht mehr.'); if (actor(id)) return; w.state.actors.push(a); (w as unknown as { byId: Map<number, Actor> }).byId.set(id, a); }; }
      const l = w.state.interactables, i = l.findIndex((o) => o.id === id); if (i < 0) throw new Error('Das gibt es nicht mehr.'); const [o] = l.splice(i, 1); return () => { if (kit.world !== w) throw new Error('Diese Szene läuft nicht mehr.'); if (!thing(id)) l.splice(Math.min(i, l.length), 0, o!); };
    },
  };
};
