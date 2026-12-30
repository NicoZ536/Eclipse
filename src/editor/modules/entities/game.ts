import type { Actor, Interactable } from '../../../contracts/sim';
import type { Kit } from '../../game/kit';
import type { World } from '../../../sim/World';
import { refOfUse } from '../../../pack/sim/scene/things';

/** Figur als reine Daten, für Kopieren, Einfügen und Verdoppeln */
export interface ActorCopy { kind: 'enemy' | 'companion' | 'summon'; defId: string; name: string; level: number; elite: string[]; team: Actor['team']; hp: number; scale: number; radius: number; facing: number; stats: Actor['stats']; owner: number; room?: number; /** Lebenszeit einer Beschworenen */ life?: number }
export interface EntityPart { /** auch deaktivierte */ actor(id: number): Actor | undefined; /** auch deaktivierte */ thing(id: number): Interactable | undefined; height(id: number): number; /** null bei Spielern */ copy(id: number): ActorCopy | null; create(c: ActorCopy, x: number, z: number): Actor;
  /** Unsichtbar, spielt aber weiter mit */ readonly hidden: Set<number>; /** im Bild nicht anzuklicken */ readonly locked: Set<number>; /** Aus dem Spiel genommen, aber noch in der Hierarchie */ readonly parked: ReadonlyMap<number, Parked>; park(id: number): void; unpark(id: number): void; take(id: number): () => void; name(t: Interactable): string; /** Eintrag der Szene, zu dem ein Ding gehört: Dort lässt es sich dauerhaft ändern (Modul scene) */ owner(id: number): string | null }
interface Parked { actor?: Actor; thing?: Interactable; back(): void }
/** Wesen und Objekte der laufenden Welt: finden, auswählen, verdoppeln, entfernen und wieder einsetzen. */
export default (kit: Kit): EntityPart => {
  const { THREE } = kit, box = new THREE.Box3(), at = new THREE.Vector3(), low = new THREE.Vector3(), high = new THREE.Vector3(), world = (): World => { if (!kit.world) throw new Error('Es läuft keine Szene.'); return kit.world; };
  const hidden = new Set<number>(), locked = new Set<number>(), parked = new Map<number, Parked>(); let veiled = new Set<number>();
  const actor = (id: number) => kit.world?.state.actors.find((a) => a.id === id) ?? parked.get(id)?.actor, thing = (id: number) => kit.world?.state.interactables.find((o) => o.id === id) ?? parked.get(id)?.thing;
  kit.on('world', () => { hidden.clear(); locked.clear(); parked.clear(); veiled.clear(); });
  // Figuren entstehen erst beim Zeichnen und bekommen Teile nach: Darum jedes Bild, aber nur für ausgeblendete
  kit.on('frame', () => { if (!hidden.size && !veiled.size) return; for (const id of new Set([...veiled, ...hidden])) kit.parts.stage?.figs.get(id)?.root.traverse((o) => { if (hidden.has(id)) o.layers.disableAll(); else o.layers.set(0); }); veiled = new Set(hidden); });
  const heights = new Map<string, number>(), height = (id: number) => { const a = actor(id), f = kit.parts.stage?.figs.get(id); if (!a) return 1; const key = `${a.defId}/${a.scale}`; let h = heights.get(key); if (h === undefined && f) { h = f.tall?.() || undefined; if (h) heights.set(key, (h = Math.min(8, Math.max(0.6, h)))); } return h ?? 1.8 * (a.scale || 1); };
  kit.view.pickers.add((ray) => {
    const w = kit.world; if (!w) return null; let best: { ref: string; distance: number } | null = null; const test = (ref: string, x: number, y: number, z: number, r: number, h: number) => { box.set(low.set(x - r, y, z - r), high.set(x + r, y + h, z + r)); if (!ray.intersectBox(box, at)) return; const distance = at.distanceTo(ray.origin); if (!best || distance < best.distance) best = { ref, distance }; };
    for (const a of w.state.actors) if (!hidden.has(a.id) && !locked.has(a.id)) test(`actor:${a.id}`, a.x, a.y, a.z, Math.max(0.3, a.radius), height(a.id)); for (const o of w.state.interactables) if (!locked.has(o.id)) test(refOfUse(w, o.id) ?? `thing:${o.id}`, o.x, 0, o.z, 0.45, o.kind === 'npc' ? 1.8 : 0.8); return best;
  });
  const part: EntityPart = {
    actor, thing, height, owner: (id) => (kit.world ? refOfUse(kit.world, id) : null),
    name: (o) => { const npc = o.data.npc as string | undefined, folk = npc ? kit.folk(npc) : undefined; return folk ?? (o.prompt.trim() || o.kind); },
    hidden, locked, parked,
    copy(id) { const a = actor(id); return !a || a.kind === 'player' ? null : { kind: a.kind, defId: a.defId, name: a.name, level: a.level, elite: [...a.elite], team: a.team, hp: a.hp, scale: a.scale, radius: a.radius, facing: a.facing, stats: structuredClone(a.stats), owner: a.ownerId, room: a.mem.roomId as number | undefined, life: a.mem.life as number | undefined }; },
    create(c, x, z) {
      const w = world(), owner = actor(c.owner) ?? w.players[0]; let a: Actor;
      if (c.kind === 'enemy') a = w.spawnEnemy(c.defId as never, x, z, { level: c.level, elite: [...c.elite] as never, roomId: c.room });
      else if (!owner) throw new Error('Dafür muss ein Held in der Szene sein.');
      else if (c.kind === 'companion') { a = w.addCompanion(owner.id, c.defId as never, c.level); const at = w.freeSpot(x, z, a.radius); a.x = a.px = at.x; a.z = a.pz = at.z; }
      else a = w.spawnSummon(c.defId as never, owner, x, z, c.life);
      Object.assign(a, { name: c.name, hp: c.hp, team: c.team, scale: c.scale, radius: c.radius, facing: c.facing, pf: c.facing }); Object.assign(a.stats, structuredClone(c.stats)); return a;
    },
    park(id) { if (parked.has(id)) return; const a = actor(id), o = a ? undefined : thing(id), back = part.take(id); parked.set(id, { actor: a, thing: o, back }); },
    unpark(id) { const p = parked.get(id); if (!p) return; parked.delete(id); p.back(); },
    /** Nimmt etwas aus der Welt; der Rückgabewert setzt genau dasselbe wieder ein. */
    take(id) {
      const w = world(), off = parked.get(id); if (off) { parked.delete(id); return () => { if (kit.world === w) parked.set(id, off); }; }
      const a = actor(id); if (a) { if (a.kind === 'player') throw new Error('Der Spieler lässt sich nicht löschen.'); w.removeActor(id); return () => { if (kit.world !== w) throw new Error('Diese Szene läuft nicht mehr.'); if (w.actor(id)) return; w.state.actors.push(a); (w as unknown as { byId: Map<number, Actor> }).byId.set(id, a); }; }
      const l = w.state.interactables, i = l.findIndex((o) => o.id === id); if (i < 0) throw new Error('Das gibt es nicht mehr.'); const [o] = l.splice(i, 1); return () => { if (kit.world !== w) throw new Error('Diese Szene läuft nicht mehr.'); if (!thing(id)) l.splice(Math.min(i, l.length), 0, o!); };
    },
  };
  return part;
};
