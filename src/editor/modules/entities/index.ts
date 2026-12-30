import type { Actor, Interactable } from '../../../contracts/sim';
import type { Field } from '../../core/fields';
import type { Step } from '../../core/history';
import type { Ctx, EditorModule } from '../../core/module';
import { type Branch, type NodeSource, type SceneNode, type Transform, type Vec3, keyOf } from '../../core/scene';
import { onlyHere } from '../physics/controls';
import type { ActorCopy, EntityPart } from './game';
import { type Live, liveOf } from './live';

const DEG = 180 / Math.PI, BRANCH: Record<Actor['kind'], Branch> = { player: 'player', companion: 'entities', enemy: 'enemies', summon: 'entities' }, ICON: Record<Actor['kind'], string> = { player: 'person', companion: 'person', enemy: 'enemy', summon: 'effect' };

/** Objektquellen `actor` (Spieler, Begleiter, Gegner, Beschworene) und `thing` (Bewohner, Truhen, Schreine …). Sie zeigen die laufende Welt; Änderungen gelten, bis die Szene neu beginnt. */
export default { id: 'entities', title: 'Wesen', setup(ctx) {
  const { game, scene, history } = ctx, live = liveOf(ctx), part = () => game.need().part<EntityPart>('entities'); let sig = ''; const told = new WeakMap<object, Set<string>>();
  // Kommt oder geht etwas, zeichnet die Hierarchie neu.
  game.on('frame', () => { const w = game.kit?.world, s = w ? `${w.state.actors.map((a) => `${a.id}${a.dead ? 'x' : ''}`).join()}|${w.state.interactables.map((o) => o.id).join()}` : ''; if (s !== sig) { sig = s; scene.changed(); } }); game.bus.on('gone', () => { sig = ''; scene.changed(); });
  scene.add(source(ctx, 'actor', { list: () => [...(game.kit?.world?.state.actors ?? []), ...parked((p) => p.actor)], find: (id) => game.kit?.part<EntityPart>('entities').actor(id), node: (a: Actor): SceneNode => ({ ref: `actor:${a.id}`, name: a.name, branch: BRANCH[a.kind], parent: null, icon: ICON[a.kind], note: a.dead ? 'besiegt' : a.kind === 'enemy' ? `Level ${a.level}` : a.kind === 'companion' ? 'Begleiter' : undefined, tags: [a.defId, a.kind, ...a.elite] }), fields: actorFields, height: (a) => part().height(a.id), turn: { get: (a) => a.facing, set: (a, v) => { a.facing = a.pf = v; } } }));
  scene.add(source(ctx, 'thing', { list: () => [...(game.kit?.world?.state.interactables ?? []).filter((o) => !part().owner(o.id)), ...parked((p) => p.thing)], find: (id) => game.kit?.part<EntityPart>('entities').thing(id), node: (o: Interactable): SceneNode => ({ ref: `thing:${o.id}`, name: part().name(o), branch: o.kind === 'npc' ? 'npcs' : o.kind === 'building' ? 'buildings' : 'triggers', parent: null, icon: o.kind === 'npc' ? 'person' : 'trigger', note: o.kind, tags: [o.kind] }), fields: thingFields, height: (o) => (o.kind === 'npc' ? 1.8 : 0.8), turn: { get: (o) => o.rot, set: (o, v) => { o.rot = v; } } }));

  type Parked = EntityPart['parked'] extends ReadonlyMap<number, infer P> ? P : never;
  function parked<T>(of: (p: Parked) => T | undefined): T[] { return game.kit?.world ? [...part().parked.values()].map(of).filter((v): v is T & {} => !!v) : []; }
  interface Shape<T> { list(): T[]; find(id: number): T | undefined; node(v: T): SceneNode; fields(v: T): Field[]; height(v: T): number; turn: { get(v: T): number; set(v: T, r: number): void } }
  function source<T extends { id: number; x: number; z: number }>(c: Ctx, id: 'actor' | 'thing', s: Shape<T>): NodeSource {
    const numberOf = (ref: string) => Number(keyOf(ref)), find = (ref: string) => s.find(numberOf(ref)), must = (ref: string) => { const v = find(ref); if (!v) throw new Error('Dieses Objekt ist nicht mehr in der Szene.'); return v; }, before = new Map<string, Transform>();
    const read = (v: T): Transform => ({ position: { x: v.x, y: 0, z: v.z }, rotation: { x: 0, y: s.turn.get(v) * DEG, z: 0 }, scale: { x: 1, y: 1, z: 1 } }), write = (ref: string, t: Transform) => { const v = must(ref) as T & { px?: number; pz?: number; vx?: number; vz?: number }; v.x = t.position.x; v.z = t.position.z; if (v.px !== undefined) { v.px = v.x; v.pz = v.z; v.vx = v.vz = 0; } s.turn.set(v, t.rotation.y / DEG); scene.changed(ref); }, node = (v: T): SceneNode => live.dress(s.node(v), part().parked.has(v.id)), here = (step: Step) => onlyHere(c, step);
    return {
      id, list: () => s.list().map(node), get: (ref) => { const v = find(ref); return v ? node(v) : null; }, fields: (ref) => { const v = find(ref); return v ? [...place(c, ref), ...s.fields(v), ...liveFields(c, live, ref)] : []; },
      transform: (ref) => { const v = find(ref); return v ? read(v) : null; }, freedom: () => ({ move: ['x', 'z'], rotate: ['y'], scale: 'none' }),
      setTransform(ref, t, phase) { if (!before.has(ref)) before.set(ref, read(must(ref))); write(ref, t); if (phase === 'live') return; const from = before.get(ref)!, to = read(must(ref)); before.delete(ref); fleeting(ref, 'steht dort'); history.record(here({ label: `${s.node(must(ref)).name} bewegen`, scope: 'entities', here: true, merge: `move/${ref}`, redo: () => write(ref, to), undo: () => write(ref, from) })); },
      bounds: (ref) => { const v = find(ref); if (!v) return null; const h = s.height(v); return { center: { x: v.x, y: h / 2, z: v.z }, radius: Math.max(0.6, h / 2) }; },
      remove(refs) {
        const foe = refs.find((r) => part().actor(numberOf(r))?.kind === 'enemy'); if (foe) fleeting(foe, 'ist fort'); const back: (() => void)[] = [], label = refs.length > 1 ? `${refs.length} Objekte löschen` : `${s.node(must(refs[0]!)).name} löschen`;
        history.do(here({ label, scope: 'entities', here: true, redo: () => { back.length = 0; for (const r of refs) back.push(part().take(numberOf(r))); scene.changed(); }, undo: () => { for (const b of back.reverse()) b(); scene.changed(); } }));
      },
      setLocked: (ref, on) => live.tell([ref], on ? 'Sperren' : 'Entsperren', { locked: on }), setParent: (ref, to) => live.tell([ref], 'Umhängen', { parent: to ?? undefined }),
      setDisabled(ref, on) {
        const v = must(ref), id = numberOf(ref); if ((v as { kind?: string }).kind === 'player') throw new Error('Der Spieler lässt sich nicht deaktivieren.');
        const put = (off: boolean) => { if (off) part().park(id); else part().unpark(id); scene.changed(); };
        history.do(here({ label: `${s.node(v).name} ${on ? 'deaktivieren' : 'aktivieren'}`, scope: 'entities', redo: () => put(on), undo: () => put(!on) }));
      },
      ...(id === 'actor' ? {
        rename(ref: string, name: string) { const a = must(ref) as unknown as Actor, was = a.name, set = (n: string) => { a.name = n; scene.changed(); }; history.do(here({ label: `„${was}“ umbenennen`, scope: 'entities', redo: () => set(name), undo: () => set(was) })); },
        setHidden: (ref: string, on: boolean) => live.tell([ref], on ? 'Ausblenden' : 'Einblenden', { hidden: on }),
        duplicate: (refs: readonly string[]) => passing(add('Verdoppeln', refs.map((r) => { const a = must(r), data = part().copy(a.id); if (!data) throw new Error('Spieler lassen sich nicht verdoppeln.'); return { data, x: a.x + 1.2, z: a.z + 0.6 }; }))),
        copy: (ref: string) => part().copy(numberOf(ref)) ?? undefined,
        paste(data: unknown, at: Vec3 | null) { const p = game.needWorld().players[0], c = { ...(data as ActorCopy), room: undefined }; return passing(add('Einfügen', [{ data: c, x: at?.x ?? (p?.x ?? 0) + 2, z: at?.z ?? p?.z ?? 0 }]))[0] ?? null; },
      } satisfies Partial<NodeSource> : {}),
    };
    /** Gegner der Karte entstehen bei jedem Start neu. Das steht einmal je Szene da, wenn man einen verschiebt oder löscht. */
    function fleeting(ref: string, what: 'steht dort' | 'ist fort') { const a = id === 'actor' ? part().actor(numberOf(ref)) : undefined, w = game.kit?.world; if (a?.kind !== 'enemy' || a.mem.packSpawn || live.quiet || !w || told.get(w)?.has(what)) return; told.set(w, (told.get(w) ?? new Set()).add(what)); ctx.dialogs.toast(`„${a.name}“ ${what}, bis die Szene neu beginnt. ${what === 'ist fort' ? 'Dauerhaft änderst du die Gegner der Karte an ihrem Raum (Hierarchie › Gelände).' : 'Dauerhaft: „Fest auf der Karte behalten“ (Rechtsklick oder Inspektor).'}`); }
    /** Eine Kopie lebt nur in der laufenden Szene; das soll niemand erst nach dem Neustart merken. */
    function passing(refs: string[]): string[] { const foe = refs.some((r) => part().actor(numberOf(r))?.kind === 'enemy'); if (refs.length) ctx.dialogs.toast(`${refs.length > 1 ? 'Die Kopien bleiben' : 'Die Kopie bleibt'}, bis die Szene neu beginnt.${foe ? ' Dauerhaft wird sie mit „Fest auf der Karte behalten“ (Rechtsklick oder Inspektor).' : ''}`); return refs; }
    /** Neue Figuren. Wiederholen setzt genau dieselben wieder ein, sonst fänden spätere Schritte sie nicht mehr. */
    function add(label: string, l: { data: ActorCopy; x: number; z: number }[]): string[] {
      let made: number[] = [], back: (() => void)[] | null = null;
      history.do(here({ label, scope: 'entities', redo: () => { if (back) for (const b of back.reverse()) b(); else made = l.map((q) => part().create(q.data, q.x, q.z).id); back = null; scene.changed(); }, undo: () => { back = made.filter((m) => part().actor(m)).map((m) => part().take(m)); scene.changed(); } }));
      return made.map((m) => `actor:${m}`);
    }
  }
} } satisfies EditorModule;

/** Kennzeichen, Ebene und Zugehörigkeit einer Figur der laufenden Welt */
function liveFields(ctx: Ctx, live: Live, ref: string): Field[] {
  const src = ctx.scene.source(ref)!, group = 'Objekt', now = () => ctx.scene.get(ref), mark = () => live.of(ref), all = () => live.peers(ref), hero = ctx.scene.get(ref)?.branch === 'player';
  return [
    ...(src.setHidden ? [{ kind: 'bool', key: 'visible', label: 'Sichtbar', group, own: true, hint: 'Unsichtbar heißt: Sie spielt weiter mit, man sieht sie nur nicht', get: () => !now()?.hidden, set: (v) => live.tell(all(), v ? 'Einblenden' : 'Ausblenden', { hidden: !v }) } satisfies Field] : []),
    ...(hero ? [] : [{ kind: 'bool', key: 'active', label: 'Aktiv', group, own: true, hint: 'Inaktiv heißt: aus dem Spiel genommen, bis du sie wieder aktivierst', get: () => !now()?.disabled, set: (v) => src.setDisabled!(ref, !v) } satisfies Field]),
    { kind: 'bool', key: 'locked', label: 'Gesperrt', group, own: true, hint: 'Im Bild nicht anzuklicken und nicht zu verschieben', get: () => !!now()?.locked, set: (v) => live.tell(all(), v ? 'Sperren' : 'Entsperren', { locked: v }) },
    { kind: 'select', key: 'layer', label: 'Ebene', group, own: true, hint: 'Ebenen lassen sich gemeinsam ausblenden und sperren (Menü Objekt › Ebenen)', options: () => [{ value: '', label: 'keine' }, ...live.layers.map((l) => ({ value: l, label: l })), { value: '\n', label: 'Neue Ebene …' }], get: () => mark().layer ?? '', set: (v) => { if (v === '\n') void ctx.commands.run('layer.new').catch((e) => ctx.log('error', e.message)); else live.tell(all(), 'Ebene', { layer: v || undefined }); } },
    { kind: 'tags', key: 'tags', label: 'Kennzeichen', group, own: true, suggestions: live.tags, get: () => mark().tags ?? [], set: (v) => live.tell(all(), 'Kennzeichen', { tags: [...v] }) },
    { kind: 'ref', key: 'parent', label: 'Hängt an', group, own: true, hint: 'Objekt aus der Hierarchie hierher ziehen: Die Figur geht dann mit. Entf löst sie.', accepts: (r) => live.fits(ref, r), get: () => mark().parent ?? null, set: (v) => live.tell(all(), 'Umhängen', { parent: v ?? undefined }) },
  ];
}

/** Lage, wie sie jede Quelle zeigt: schreibt über `setTransform`, damit Anfasser und Felder denselben Weg gehen. */
export function place(ctx: Ctx, ref: string): Field[] {
  const s = ctx.scene.source(ref); if (!s?.transform) return []; const f = s.freedom?.(ref) ?? { move: ['x', 'y', 'z'] as const, rotate: ['x', 'y', 'z'] as const, scale: 'free' as const }, now = (): Transform => s.transform!(ref) ?? { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, axes = ['x', 'y', 'z'] as const, set = (part: keyof Transform) => (v: Transform['position']) => s.setTransform?.(ref, { ...now(), [part]: v }, 'end');
  return [{ kind: 'vec', key: 'position', label: 'Position', group: 'Lage', unit: 'm', step: 0.1, own: true, get: () => now().position, set: set('position'), locked: axes.filter((a) => !(f.move as readonly string[]).includes(a)) }, { kind: 'vec', key: 'rotation', label: 'Drehung', group: 'Lage', unit: '°', step: 1, own: true, get: () => now().rotation, set: set('rotation'), locked: axes.filter((a) => !(f.rotate as readonly string[]).includes(a)) }, ...(f.scale === 'none' ? [] : [{ kind: 'vec' as const, key: 'scale', label: 'Größe', group: 'Lage', step: 0.05, own: true, get: () => now().scale, set: set('scale') }])];
}
const num = <T extends object>(o: T, key: keyof T & string, label: string, group: string, more: object = {}): Field => ({ kind: 'number', key, label, group, get: () => Number(o[key] ?? 0), set: (v: number) => { (o as Record<string, unknown>)[key] = v; }, ...more });
function actorFields(a: Actor): Field[] {
  return [num(a, 'level', 'Level', 'Werte', { min: 1, max: 100, step: 1 }), { kind: 'number', key: 'hp', label: 'Leben', group: 'Werte', min: 0, step: 1, get: () => a.hp, set: (v) => { a.hp = Math.min(v, a.stats.maxHp); } }, num(a.stats, 'maxHp', 'Höchstes Leben', 'Werte', { min: 1, step: 1 }), num(a, 'shield', 'Schild', 'Werte', { min: 0, step: 1 }), ...(a.kind === 'player' ? [num(a, 'energy', 'Energie', 'Werte', { min: 0, step: 1 }), num(a, 'stamina', 'Ausdauer', 'Werte', { min: 0, step: 1 }), num(a, 'ult', 'Ultimative', 'Werte', { min: 0, max: 100, step: 1 }), num(a, 'potions', 'Tränke', 'Werte', { min: 0, max: 99, step: 1 })] : []),
    num(a.stats, 'moveSpeed', 'Tempo', 'Werte', { min: 0, max: 40, step: 0.1, unit: 'm/s' }), num(a.stats, 'power', a.kind === 'player' ? 'Angriff' : 'Schaden', 'Werte', { min: 0, step: 1 }), num(a.stats, 'armor', 'Rüstung', 'Werte', { min: 0, step: 1 }), num(a, 'scale', 'Modellgröße', 'Körper', { min: 0.1, max: 6, step: 0.05 }), num(a, 'radius', 'Halbmesser', 'Körper', { min: 0.05, max: 6, step: 0.05, unit: 'm' }), { kind: 'text', key: 'defId', label: 'Art', group: 'Kennung', hint: 'Kennung der Art, auch für Befehle in der Konsole', get: () => a.defId }, { kind: 'text', key: 'team', label: 'Seite', group: 'Kennung', get: () => (a.team === 'heroes' ? 'Helden' : 'Gegner') }, { kind: 'text', key: 'clip', label: 'Bewegung', group: 'Kennung', get: () => a.anim.clip }];
}
function thingFields(o: Interactable): Field[] {
  return [{ kind: 'text', key: 'kind', label: 'Art', group: 'Objekt', get: () => o.kind }, { kind: 'text', key: 'prompt', label: 'Aktionstext', group: 'Objekt', get: () => o.prompt, set: (v) => { o.prompt = v; } }, num(o, 'state', 'Zustand', 'Objekt', { min: 0, max: 9, step: 1, hint: '0 = unbenutzt, 1 = aktiv oder offen, 2 = verbraucht' }), num(o, 'hold', 'Haltezeit', 'Objekt', { min: 0, max: 30, step: 0.1, unit: 's' }), num(o, 'radius', 'Reichweite', 'Objekt', { min: 0.1, max: 20, step: 0.1, unit: 'm' }), { kind: 'json', key: 'data', label: 'Daten', group: 'Objekt', get: () => o.data, set: (v) => { o.data = v as Interactable['data']; } }];
}
