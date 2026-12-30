import { afterEach, describe, expect, it } from 'vitest';
import '../src/sim/content';
import { BTN, type LevelMap } from '../src/contracts/sim';
import { Pack } from '../src/pack/pack';
import type { Applier, SimHost } from '../src/pack/section';
import { stateOf } from '../src/pack/scripting/run';
import { RULES } from '../src/pack/scripting/nodes/spiel';
import { type GameData, shape } from '../src/pack/shape/game';
import { newCard } from '../src/pack/shape/game/cards';
import { TEMPLATES } from '../src/pack/shape/game/templates';
import { checkScript } from '../src/pack/shape/scripts';
import game from '../src/pack/sim/game';
import scripts from '../src/pack/sim/scripts';
import * as registry from '../src/sim/registry';
import { World } from '../src/sim/World';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { setupFor, spec } from './helpers';

const pack = new Pack<SimHost>({ registry }, [scripts, game] as unknown as Applier<object, SimHost>[], (e) => { throw e; });
afterEach(() => { pack.enter(null); pack.set('game', shape.empty()); pack.set('scripts', { scripts: [] }); });
const map = new Map<string, LevelMap>(), world = (d: Partial<GameData>, list: unknown[] = []) => {
  pack.enter(null); pack.set('scripts', { scripts: list.map((s) => checkScript(s)) }); pack.set('game', shape.check({ ...shape.empty(), ...d })); const w = new World(spec('woods', 5), map.get('a')); map.set('a', w.map); pack.enter(w); const p = w.addPlayer(setupFor()); w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); return { w, p };
};
const go = (w: World, sec: number) => { const all = []; for (let i = 0; i < Math.round(sec * 60); i++) { w.step(); all.push(...w.drain()); } return all; };
const told = (l: ReturnType<typeof go>, what: string) => l.flatMap((e) => (e.type === 'script' && e.what === what ? [e] : []));

describe('Spielregeln in Eclipse', () => {
  it('ohne Regeln entsteht kein Stand', () => { const { w } = world({}); go(w, 0.1); expect(w.mem.skripte?.rules).toBeUndefined(); });
  it('die Uhr läuft ab und beendet die Mission', () => { const { w } = world({ cards: [newCard('time', 'zeit', { s: 5, end: 'lose', text: 'Zu spät' })] }), l = go(w, 5.3); expect(told(l, 'ende').map((e) => e.name)).toEqual(['lost']); expect(w.state.run.phase).toBe('failed'); expect(told(l, 'wert').filter((e) => e.name === 'zeit').length).toBeGreaterThanOrEqual(5); });
  it('Punkte für Besiegte führen zum Sieg', () => { const { w, p } = world({ cards: [newCard('kills', 'k', { n: 5 }), newCard('score', 's', { n: 10 })] }); go(w, 0.1); for (let i = 0; i < 2; i++) { const e = w.spawnEnemy('lost', p.x + 2, p.z); w.damage(p, e, { amount: 1e6, element: 'physical' } as never); go(w, 0.1); } expect(RULES.of(w)!.get('punkte')).toBe(10); expect(w.state.run.phase).toBe('victory'); });
  it('„Ohne Kampf“ nimmt nur die Kampftasten', () => {
    const { w, p } = world({ cards: [newCard('peace', 'p')] }); go(w, 0.1); w.inputs.set(p.id, { seq: 1, mx: 0, mz: 0, aimX: p.x + 1, aimZ: p.z, buttons: BTN.attack | BTN.a1 | BTN.dodge, targetId: 0 }); w.step(); expect(w.inputs.get(p.id)!.buttons).toBe(BTN.dodge); });
  it('gemerkte Werte landen im Spielstand und gelten in der nächsten Welt', () => { const d = { values: [{ name: 'rekord', label: 'Rekord', type: 'number' as const, value: 0, save: true }] }, { w } = world(d); RULES.of(w)!.set('rekord', 7); const flag = go(w, 0.02).find((e) => e.type === 'story'); expect(flag).toMatchObject({ flag: 'x=rekord=7' }); const next = new World(spec('woods', 5), w.map); pack.enter(next); next.addPlayer({ ...setupFor(), own: { rekord: 7 } }); expect(RULES.of(next)!.get('rekord')).toBe(7); });
  it('unbekannte Werte halten nur ihre Blaupause an', () => { const { w } = world({}); expect(() => RULES.of(w)!.set('gibtsnicht', 1)).toThrow(/gibt es nicht/); });
  it('eine eigene Taste löst eine Blaupause aus, Unsinn und Dauerfeuer nicht', () => {
    const { w, p } = world({}, [{ id: 's', name: 'T', on: true, scope: {}, nodes: [{ id: 'a', type: 'g_action', x: 0, y: 0, values: { name: 'pfiff' } }, { id: 'b', type: 'g_change', x: 1, y: 0, values: { name: 'punkte', by: 1 } }], wires: [{ a: 'a', ap: 'out', b: 'b', bp: 'in' }], vars: [], places: [], frames: [] }]); go(w, 0.1);
    w.command(p.id, { cmd: 'act', what: 'taste', name: 'pfiff', down: true }); go(w, 0.1); expect(RULES.of(w)!.get('punkte')).toBe(1);
    for (const bad of [{ cmd: 'act', what: 'fenster', name: 'x' }, { cmd: 'act', what: 'taste', name: { a: 1 } }, { cmd: 'act', what: 'taste', name: 'x'.repeat(900) }, { cmd: 'act' }]) w.command(p.id, bad as never); w.command(9999, { cmd: 'act', what: 'taste', name: 'pfiff', down: true }); go(w, 0.1); expect(RULES.of(w)!.get('punkte')).toBe(1);
    for (let i = 0; i < 500; i++) w.command(p.id, { cmd: 'act', what: 'taste', name: 'x', down: true }); expect(told(w.drain(), 'taste').length).toBeLessThan(42);
  });
  it('der Stand zieht mit auf den Spielserver', () => { const { w, p } = world({ cards: [newCard('lives', 'l', { n: 4 }), newCard('peace', 'p')] }); go(w, 0.2); expect(RULES.of(w)!.get('leben')).toBe(4); RULES.of(w)!.set('leben', 2); const raw = readHandover(JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'o', ...giveHandover(w, p.id) }))); const n = new World(spec('woods', 5), w.map); pack.enter(n); n.addPlayer(setupFor()); takeHandover(n, n.players[0]!, raw!, { repair: () => null, known: new Set() }); go(n, 0.2); expect(RULES.of(n)!.get('leben')).toBe(2); expect(stateOf(n).rules!.peace).toBe(true); });
});
describe('Ein eigenes Spiel im Projekt', () => {
  it('lässt Eclipse unberührt und lässt sich nicht einspielen', () => { for (const t of TEMPLATES) { const s = t.make('Probe'), { w } = world({}); pack.set('game', s.game); pack.set('scripts', s.scripts); go(w, 0.2); expect(Object.keys(stateOf(w).state), t.id).toEqual([]); } expect(game.verify!(TEMPLATES[0]!.make('x').game, { registry }).some((f) => f.level === 'error')).toBe(true); });
});
