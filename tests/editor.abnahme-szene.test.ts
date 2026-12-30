/** Abnahme der Szene: Figuren der laufenden Welt als vollwertige Objekte, Verlauf über Szenenwechsel, geänderte Szenen wiederfinden, Wetter je Karte. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { MapSpec } from '../src/contracts/sim';
import { Commands } from '../src/editor/core/commands';
import { Docs, memoryShelf } from '../src/editor/core/docs';
import type { GameLink } from '../src/editor/core/game';
import { History } from '../src/editor/core/history';
import { chordText } from '../src/editor/core/keys';
import type { Ctx } from '../src/editor/core/module';
import { Project } from '../src/editor/core/project';
import { SceneIndex, Selection } from '../src/editor/core/scene';
import type { Kit } from '../src/editor/game/kit';
import entities from '../src/editor/modules/entities';
import entityPart, { type EntityPart } from '../src/editor/modules/entities/game';
import { liveOf } from '../src/editor/modules/entities/live';
import { editedScenes, parseScene } from '../src/editor/modules/scene/edited';
import { envOf } from '../src/pack/shape/environment';
import { type SceneData, emptyEdits, shape } from '../src/pack/shape/scene';
import { World, zeroStats } from '../src/sim/World';
import { emptyMap } from './physik-ki.kit';

const spec: MapSpec = { regionId: 'woods', seed: 5, difficulty: 'wanderer', buildings: {} as never };
const world = () => { const w = new World(spec, emptyMap()); w.addPlayer({ name: 'T', classId: 'guardian', level: 1, weapon: 'sword_shield', stats: { ...zeroStats(), maxHp: 1e6 }, abilities: ['', '', '', ''], ultimate: '', effects: [], potions: 0, special: null, look: { weapon: 'sword_shield', armorTier: 0, weaponTier: 0, tint: '#ffffff' } }); return w; };

/** Editor ohne Oberfläche: echter Verlauf, echte Szene, echte Welt */
function bench() {
  const ears = new Map<string, ((e: unknown) => void)[]>(), on = (type: string, fn: (e: never) => void) => { ears.set(type, [...(ears.get(type) ?? []), fn as (e: unknown) => void]); return () => {}; }, emit = (type: string, e: unknown = {}) => { for (const f of ears.get(type) ?? []) f(e); };
  const kit = { THREE, world: world(), on, view: { pickers: new Set() }, parts: {}, folk: () => undefined, catalog: { regions: [{ id: 'woods', name: 'Wälder' }], quests: [{ id: 'q1', name: 'Der Auftrag' }] } } as unknown as Kit & { world: World };
  const part = entityPart(kit) as EntityPart; (kit as unknown as { part: unknown }).part = () => part;
  const game = { kit, on, bus: { on }, need: () => kit, needWorld: () => kit.world } as unknown as GameLink, history = new History(), project = new Project(new Docs(memoryShelf(), null), history); history.world = () => kit.world; project.section(shape);
  const said: string[] = [], ctx = { game, history, project, scene: new SceneIndex(), selection: new Selection(), dialogs: { toast: (t: string) => { said.push(t); } } } as unknown as Ctx; entities.setup(ctx); const foe = () => `actor:${kit.world.spawnEnemy('lost' as never, 12, 12).id}`;
  return { ctx, said, kit, part, history, project, scene: ctx.scene, foe, frame: () => emit('frame', { dt: 0, ms: 0 }), other() { (kit as { world: World }).world = world(); emit('world', kit.world); }, src: ctx.scene.source('actor:')! };
}
const go = (b: ReturnType<typeof bench>, ref: string, x: number) => { const t = b.scene.transform(ref)!; b.src.setTransform!(ref, { ...t, position: { ...t.position, x } }, 'end'); };

describe('Figuren als Objekte', () => {
  it('Wiederholen setzt dieselbe Figur ein, spätere Schritte finden sie', async () => {
    const b = bench(), [copy] = b.src.duplicate!([b.foe()]); go(b, copy!, 20); await b.history.undo(); await b.history.undo(); expect(b.scene.get(copy!)).toBeNull(); await b.history.redo(); await b.history.redo(); expect(b.scene.transform(copy!)!.position.x).toBe(20);
  });
  it('nach einem Szenenwechsel bleibt der Verlauf begehbar und rührt die neue Szene nicht an', async () => {
    const b = bench(), ref = b.foe(); go(b, ref, 20); b.src.remove!([ref]); b.other(); const again = b.foe(), x = b.scene.transform(again)!.position.x; while (b.history.canUndo) await b.history.undo(); expect(b.scene.transform(again)!.position.x).toBe(x); while (b.history.canRedo) await b.history.redo(); expect(b.scene.get(again)).not.toBeNull();
  });
  it('eine Kopie sagt, dass sie mit der Szene endet und wie sie bleibt; Wiederholen schweigt', async () => {
    const b = bench(); b.src.duplicate!([b.foe()]); expect(b.said).toEqual(['Die Kopie bleibt, bis die Szene neu beginnt. Dauerhaft wird sie mit „Fest auf der Karte behalten“ (Rechtsklick oder Inspektor).']); await b.history.undo(); await b.history.redo(); expect(b.said).toHaveLength(1);
  });
  it('Verschieben und Löschen eines Gegners der Karte sagt je Szene einmal, dass es nicht bleibt', () => {
    const b = bench(), one = b.foe(), two = b.foe(); go(b, one, 20); go(b, two, 21); expect(b.said).toHaveLength(1); expect(b.said[0]).toMatch(/steht dort, bis die Szene neu beginnt.*Fest auf der Karte behalten/); b.src.remove!([one]); b.src.remove!([two]); expect(b.said).toHaveLength(2); expect(b.said[1]).toMatch(/ist fort, bis die Szene neu beginnt.*an ihrem Raum/);
    b.other(); go(b, b.foe(), 20); expect(b.said).toHaveLength(3); b.said.length = 0; const c = b.foe(); b.kit.world.actor(Number(c.slice(6)))!.mem.packSpawn = 'x'; go(b, c, 22); b.src.remove!([c]); expect(b.said).toEqual([]);
  });
  it('umbenennen, ausblenden, sperren, deaktivieren, alles zurück', async () => {
    const b = bench(), ref = b.foe(), id = Number(ref.slice(6)); b.src.rename!(ref, 'Wache'); b.src.setHidden!(ref, true); b.src.setLocked!(ref, true); expect(b.scene.get(ref)).toMatchObject({ name: 'Wache', hidden: true, locked: true }); expect(b.part.hidden.has(id) && b.part.locked.has(id)).toBe(true);
    b.src.setDisabled!(ref, true); expect(b.kit.world.actor(id)).toBeUndefined(); expect(b.scene.get(ref)).toMatchObject({ disabled: true }); while (b.history.canUndo) await b.history.undo(); expect(b.kit.world.actor(id)?.name).not.toBe('Wache'); expect(b.scene.get(ref)).not.toMatchObject({ hidden: true }); expect(b.part.hidden.size + b.part.locked.size).toBe(0);
  });
  it('der Spieler lässt sich weder deaktivieren noch kopieren', () => { const b = bench(), ref = `actor:${b.kit.world.players[0]!.id}`; expect(() => b.src.setDisabled!(ref, true)).toThrow(/Spieler/); expect(b.src.copy!(ref)).toBeUndefined(); });
  it('Kopien behalten Art, Name, Stufe und Werte, auch in einer anderen Szene', () => {
    const b = bench(), ref = b.foe(), a = b.kit.world.actor(Number(ref.slice(6)))!; a.name = 'Alt'; a.stats.power = 77; a.hp = 5; const data = JSON.parse(JSON.stringify(b.src.copy!(ref))); b.other(); const c = b.kit.world.actor(Number(b.src.paste!(data, { x: 14, y: 0, z: 13 })!.slice(6)))!; expect(c).toMatchObject({ defId: 'lost', name: 'Alt', hp: 5, x: 14, z: 13 }); expect(c.stats.power).toBe(77);
  });
  it('was an einer Figur hängt, geht mit und dreht mit; Kreise gibt es nicht', async () => {
    const b = bench(), live = liveOf(b.ctx), up = b.foe(), kid = b.foe(); go(b, kid, 14); b.src.setParent!(kid, up); expect(live.fits(up, kid)).toBe(false); b.frame(); const z = b.scene.transform(kid)!.position.z, dx = b.scene.transform(kid)!.position.x - b.scene.transform(up)!.position.x; go(b, up, 30); b.frame(); expect(b.scene.transform(kid)!.position.x).toBeCloseTo(30 + dx, 3); expect(b.scene.transform(kid)!.position.z).toBeCloseTo(z, 3); await b.history.undo(); b.frame(); expect(b.scene.transform(kid)!.position.x).toBeCloseTo(14, 3);
  });
  it('Ebenen des Projekts gelten auch für Figuren', () => { const b = bench(), ref = b.foe(); liveOf(b.ctx).tell([ref], 'Ebene', { layer: 'Wachen' }); b.project.edit('scene', 'Ebene', (d) => { (d as SceneData).layers.Wachen = { hidden: true, locked: true }; }); b.frame(); expect(b.scene.get(ref)).toMatchObject({ hidden: true, locked: true }); expect(b.part.hidden.size).toBe(1); });
});

describe('Weiterarbeiten', () => {
  it('liest Kennungen von Szenen', () => { expect(parseScene('woods#7')).toEqual({ region: 'woods', quest: '', seed: 7 }); expect(parseScene('woods/woods.fog')).toEqual({ region: 'woods', quest: 'woods.fog' }); expect(parseScene('hub')).toEqual({ region: 'hub', quest: '' }); expect(parseScene('7#woods')).toBeNull(); });
  it('nennt eigene Karten zuerst und lässt die allgemeine Szene weg, wenn eine bestimmte dasteht', () => {
    const b = bench(); b.project.edit('scene', '', (d) => { const s = (d as SceneData).scenes; s['woods#7'] = emptyEdits(); s.woods = emptyEdits(); s['woods/q1'] = emptyEdits(); s['woods#900000001'] = { ...emptyEdits(), blank: { title: 'Meine Karte', w: 48, h: 48, ground: 0, fill: 2, room: 0 } }; }); expect(editedScenes(b.ctx).map((e) => e.label)).toEqual(['Meine Karte', 'Wälder · Der Auftrag', 'Wälder · Karte 7']);
  });
  it('ein nachgeladenes Projekt überschreibt keine begonnene Arbeit', async () => {
    const docs = new Docs(memoryShelf(), null), a = new Project(docs, new History()); a.section(shape); a.rename('Alt'); await a.save(); const p = new Project(docs, new History()); p.section(shape); let calm = true; const opening = p.open(a.id, () => calm); calm = false; p.rename('Neu'); expect(await opening).toBe(false); expect(p.name).toBe('Neu'); expect(await p.open(a.id)).toBe(true); expect(p.name).toBe('Alt');
  });
});

describe('Kleinigkeiten', () => {
  it('Wetter einer Karte geht dem Gebiet vor und bleibt auf ihr', () => { const d = { scenes: { woods: { fogNear: 1, fogFar: 9 }, 'woods#8': { fogFar: 5 } } }; expect(envOf(d, { regionId: 'woods', seed: 8 })).toEqual({ fogNear: 1, fogFar: 5 }); expect(envOf(d, { regionId: 'woods', seed: 9 })).toEqual({ fogNear: 1, fogFar: 9 }); });
  it('ein Befehl sagt, was ihm fehlt', async () => { const c = new Commands(); c.add({ id: 'object.x', title: 'Löschen', group: '', when: () => false, run: () => 0 }); c.why = () => ' Wähle zuerst ein Objekt.'; await expect(c.run('object.x')).rejects.toThrow('Löschen ist gerade nicht möglich. Wähle zuerst ein Objekt.'); });
  it('Kürzel stehen da wie auf der deutschen Tastatur', () => { expect(chordText('Ctrl+V')).toBe('Strg+V'); expect(chordText('Alt+Enter')).toBe('Alt+Eingabe'); });
});
