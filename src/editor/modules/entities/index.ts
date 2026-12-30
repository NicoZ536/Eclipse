import type { Actor, Interactable } from '../../../contracts/sim';
import type { Field } from '../../core/fields';
import type { Ctx, EditorModule } from '../../core/module';
import { type Branch, type NodeSource, type SceneNode, type Transform, keyOf } from '../../core/scene';
import type { EntityPart } from './game';

const DEG = 180 / Math.PI, BRANCH: Record<Actor['kind'], Branch> = { player: 'player', companion: 'entities', enemy: 'enemies', summon: 'entities' }, ICON: Record<Actor['kind'], string> = { player: 'person', companion: 'person', enemy: 'enemy', summon: 'effect' };

/** Objektquellen `actor` (Spieler, Begleiter, Gegner, Beschworene) und `thing` (Bewohner, Truhen, Schreine …). Sie zeigen die laufende Welt; Änderungen gelten, bis die Szene neu beginnt. */
export default { id: 'entities', title: 'Wesen', setup(ctx) {
  const { game, scene, history } = ctx, part = () => game.need().part<EntityPart>('entities'); let sig = '';
  // Kommt oder geht etwas, zeichnet die Hierarchie neu.
  game.on('frame', () => { const w = game.kit?.world, s = w ? `${w.state.actors.map((a) => `${a.id}${a.dead ? 'x' : ''}`).join()}|${w.state.interactables.map((o) => o.id).join()}` : ''; if (s !== sig) { sig = s; scene.changed(); } }); game.bus.on('gone', () => { sig = ''; scene.changed(); });
  scene.add(source(ctx, 'actor', { list: () => game.kit?.world?.state.actors ?? [], find: (id) => game.kit?.part<EntityPart>('entities').actor(id), node: (a: Actor): SceneNode => ({ ref: `actor:${a.id}`, name: a.name, branch: BRANCH[a.kind], parent: null, icon: ICON[a.kind], note: a.dead ? 'besiegt' : a.kind === 'enemy' ? `Stufe ${a.level}` : a.kind === 'companion' ? 'Begleiter' : undefined, tags: [a.defId, a.kind, ...a.elite] }), fields: actorFields, height: (a) => part().height(a.id), turn: { get: (a) => a.facing, set: (a, v) => { a.facing = a.pf = v; } } }));
  scene.add(source(ctx, 'thing', { list: () => game.kit?.world?.state.interactables ?? [], find: (id) => game.kit?.part<EntityPart>('entities').thing(id), node: (o: Interactable): SceneNode => ({ ref: `thing:${o.id}`, name: part().name(o), branch: o.kind === 'npc' ? 'npcs' : o.kind === 'building' ? 'buildings' : 'triggers', parent: null, icon: o.kind === 'npc' ? 'person' : 'trigger', note: o.kind, tags: [o.kind] }), fields: thingFields, height: (o) => (o.kind === 'npc' ? 1.8 : 0.8), turn: { get: (o) => o.rot, set: (o, v) => { o.rot = v; } } }));

  interface Shape<T> { list(): T[]; find(id: number): T | undefined; node(v: T): SceneNode; fields(v: T): Field[]; height(v: T): number; turn: { get(v: T): number; set(v: T, r: number): void } }
  function source<T extends { id: number; x: number; z: number }>(c: Ctx, id: 'actor' | 'thing', s: Shape<T>): NodeSource {
    const find = (ref: string) => s.find(Number(keyOf(ref))), must = (ref: string) => { const v = find(ref); if (!v) throw new Error('Dieses Objekt ist nicht mehr in der Szene.'); return v; }, before = new Map<string, Transform>();
    const read = (v: T): Transform => ({ position: { x: v.x, y: 0, z: v.z }, rotation: { x: 0, y: s.turn.get(v) * DEG, z: 0 }, scale: { x: 1, y: 1, z: 1 } }), write = (ref: string, t: Transform) => { const v = must(ref) as T & { px?: number; pz?: number; vx?: number; vz?: number }; v.x = t.position.x; v.z = t.position.z; if (v.px !== undefined) { v.px = v.x; v.pz = v.z; v.vx = v.vz = 0; } s.turn.set(v, t.rotation.y / DEG); scene.changed(ref); };
    return {
      id, list: () => s.list().map(s.node), get: (ref) => { const v = find(ref); return v ? s.node(v) : null; }, fields: (ref) => { const v = find(ref); return v ? [...place(c, ref), ...s.fields(v)] : []; },
      transform: (ref) => { const v = find(ref); return v ? read(v) : null; }, freedom: () => ({ move: ['x', 'z'], rotate: ['y'], scale: 'none' }),
      setTransform(ref, t, phase) { if (!before.has(ref)) before.set(ref, read(must(ref))); write(ref, t); if (phase === 'live') return; const from = before.get(ref)!, to = read(must(ref)); before.delete(ref); history.record({ label: `${s.node(must(ref)).name} bewegen`, scope: 'entities', merge: `move/${ref}`, redo: () => write(ref, to), undo: () => write(ref, from) }); },
      bounds: (ref) => { const v = find(ref); if (!v) return null; const h = s.height(v); return { center: { x: v.x, y: h / 2, z: v.z }, radius: Math.max(0.6, h / 2) }; },
      remove(refs) { const back: (() => void)[] = [], go = () => { back.length = 0; for (const r of refs) back.push(part().take(Number(keyOf(r)))); scene.changed(); }; history.do({ label: refs.length > 1 ? `${refs.length} Objekte löschen` : `${s.node(must(refs[0]!)).name} löschen`, scope: 'entities', redo: go, undo: () => { for (const b of back.reverse()) b(); scene.changed(); } }); },
      ...(id === 'actor' ? { duplicate(refs: readonly string[]) { let made: number[] = []; const go = () => { made = refs.map((r) => part().clone(Number(keyOf(r)), 1.2, 0.6).id); scene.changed(); }; history.do({ label: 'Verdoppeln', scope: 'entities', redo: go, undo: () => { for (const m of made) if (part().actor(m)) part().take(m); scene.changed(); } }); return made.map((m) => `actor:${m}`); } } : {}),
    };
  }
} } satisfies EditorModule;

/** Lage, wie sie jede Quelle zeigt: schreibt über `setTransform`, damit Anfasser und Felder denselben Weg gehen. */
export function place(ctx: Ctx, ref: string): Field[] {
  const s = ctx.scene.source(ref); if (!s?.transform) return []; const f = s.freedom?.(ref) ?? { move: ['x', 'y', 'z'] as const, rotate: ['x', 'y', 'z'] as const, scale: 'free' as const }, now = (): Transform => s.transform!(ref) ?? { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, axes = ['x', 'y', 'z'] as const, set = (part: keyof Transform) => (v: Transform['position']) => s.setTransform?.(ref, { ...now(), [part]: v }, 'end');
  return [{ kind: 'vec', key: 'position', label: 'Position', group: 'Lage', unit: 'm', step: 0.1, own: true, get: () => now().position, set: set('position'), locked: axes.filter((a) => !(f.move as readonly string[]).includes(a)) }, { kind: 'vec', key: 'rotation', label: 'Drehung', group: 'Lage', unit: '°', step: 1, own: true, get: () => now().rotation, set: set('rotation'), locked: axes.filter((a) => !(f.rotate as readonly string[]).includes(a)) }, ...(f.scale === 'none' ? [] : [{ kind: 'vec' as const, key: 'scale', label: 'Größe', group: 'Lage', step: 0.05, own: true, get: () => now().scale, set: set('scale') }])];
}
const num = <T extends object>(o: T, key: keyof T & string, label: string, group: string, more: object = {}): Field => ({ kind: 'number', key, label, group, get: () => Number(o[key] ?? 0), set: (v: number) => { (o as Record<string, unknown>)[key] = v; }, ...more });
function actorFields(a: Actor): Field[] {
  return [num(a, 'level', 'Stufe', 'Werte', { min: 1, max: 100, step: 1 }), { kind: 'number', key: 'hp', label: 'Leben', group: 'Werte', min: 0, step: 1, get: () => a.hp, set: (v) => { a.hp = Math.min(v, a.stats.maxHp); } }, num(a.stats, 'maxHp', 'Höchstes Leben', 'Werte', { min: 1, step: 1 }), num(a, 'shield', 'Schild', 'Werte', { min: 0, step: 1 }), ...(a.kind === 'player' ? [num(a, 'energy', 'Energie', 'Werte', { min: 0, step: 1 }), num(a, 'stamina', 'Ausdauer', 'Werte', { min: 0, step: 1 }), num(a, 'ult', 'Ultimative', 'Werte', { min: 0, max: 100, step: 1 }), num(a, 'potions', 'Tränke', 'Werte', { min: 0, max: 99, step: 1 })] : []),
    num(a.stats, 'moveSpeed', 'Tempo', 'Werte', { min: 0, max: 40, step: 0.1, unit: 'm/s' }), num(a.stats, 'power', 'Angriff', 'Werte', { min: 0, step: 1 }), num(a.stats, 'armor', 'Rüstung', 'Werte', { min: 0, step: 1 }), num(a, 'scale', 'Modellgröße', 'Körper', { min: 0.1, max: 6, step: 0.05 }), num(a, 'radius', 'Radius', 'Körper', { min: 0.05, max: 6, step: 0.05, unit: 'm' }), { kind: 'text', key: 'defId', label: 'Art', group: 'Kennung', get: () => a.defId }, { kind: 'text', key: 'team', label: 'Seite', group: 'Kennung', get: () => (a.team === 'heroes' ? 'Helden' : 'Gegner') }, { kind: 'text', key: 'clip', label: 'Bewegung', group: 'Kennung', get: () => a.anim.clip }];
}
function thingFields(o: Interactable): Field[] {
  return [{ kind: 'text', key: 'kind', label: 'Art', group: 'Objekt', get: () => o.kind }, { kind: 'text', key: 'prompt', label: 'Aktionstext', group: 'Objekt', get: () => o.prompt, set: (v) => { o.prompt = v; } }, num(o, 'state', 'Zustand', 'Objekt', { min: 0, max: 9, step: 1, hint: '0 = unbenutzt, 1 = aktiv oder offen, 2 = verbraucht' }), num(o, 'hold', 'Haltezeit', 'Objekt', { min: 0, max: 30, step: 0.1, unit: 's' }), num(o, 'radius', 'Reichweite', 'Objekt', { min: 0.1, max: 20, step: 0.1, unit: 'm' }), { kind: 'json', key: 'data', label: 'Daten', group: 'Objekt', get: () => o.data, set: (v) => { o.data = v as Interactable['data']; } }];
}
