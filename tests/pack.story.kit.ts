import './helpers';
import '../src/data/npcs';
import { packCells } from '../src/data/lands';
import type { MapSpec } from '../src/contracts/sim';
import { Pack } from '../src/pack/pack';
import type { Applier, SimHost } from '../src/pack/section';
import { shape as campaignShape } from '../src/pack/shape/campaign';
import { shape as dialogueShape } from '../src/pack/shape/dialogue';
import { shape as questShape } from '../src/pack/shape/quests';
import { shape as regionShape } from '../src/pack/shape/regions';
import campaign from '../src/pack/sim/campaign';
import dialogue from '../src/pack/sim/dialogue';
import quests from '../src/pack/sim/quests';
import regions from '../src/pack/sim/regions';
import * as registry from '../src/sim/registry';
import { makeLevel } from '../src/sim/world/maker';
import { World } from '../src/sim/World';
import { setupFor } from './helpers';

/** Baukasten für Tests der Geschichte: dieselben Abschnitte wie im Spiel, von Hand gefüllt */
export const SHAPES = { regions: regionShape, quests: questShape, dialogue: dialogueShape, campaign: campaignShape };
export const pack = () => new Pack<SimHost>({ registry }, [regions, quests, dialogue, campaign] as unknown as Applier<object, SimHost>[], (e) => { throw e; });
export const put = (p: Pack<SimHost>, id: keyof typeof SHAPES, raw: object, w: World | null = null) => { p.enter(w); p.set(id, SHAPES[id].check(raw) as object); p.enter(null); };
export const clear = (p: Pack<SimHost>) => { for (const id of ['campaign', 'dialogue', 'quests', 'regions'] as const) p.set(id, SHAPES[id].empty()); };
export const BUILDINGS = { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 };
export const spec = (regionId: string, seed = 7, quest?: MapSpec['quest']): MapSpec => ({ regionId: regionId as MapSpec['regionId'], seed, difficulty: 'wanderer', buildings: BUILDINGS, ...(quest ? { quest } : {}) });
/** Von Hand gezeichnet: Wald, 60 × 40, drei Kammern an einem Gang, rechts unten eine abgetrennte */
export function handLand(o: { boss?: boolean } = {}) {
  const w = 60, h = 40, cells = new Uint8Array(w * h).fill(2 + 32), dig = (x0: number, z0: number, x1: number, z1: number, v = 0) => { for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) cells[z * w + x] = v; };
  dig(4, 4, 18, 18); dig(22, 4, 36, 18); dig(40, 4, 56, 20); dig(18, 9, 22, 13); dig(36, 9, 40, 13); dig(6, 26, 18, 36);
  return { w, h, cells: packCells(cells), start: { x: 8, z: 11, facing: 1.57 }, rooms: [{ id: 0, type: 'start', x: 11, z: 11, r: 6, name: 'Anfang' }, { id: 1, type: 'combat', x: 29, z: 11, r: 6, name: 'Lichtung' }, { id: 2, type: o.boss ? 'boss' : 'treasure', x: 48, z: 12, r: 7, name: 'Ende' }, { id: 3, type: 'treasure', x: 12, z: 31, r: 5, name: 'Keller' }], props: [['tree_dead', 26, 6, 1, 1, 2], ['rock_large', 33, 15, 0, 1, 0]], doors: [{ x: 11, z: 5, rot: 0, tx: 12, tz: 34, name: 'Hinab', look: 'altar', back: true }] };
}
export const region = (o: object = {}) => ({ name: 'Nebelhain', subtitle: 'Hinter dem Wald', desc: 'Ein stiller Hain.', base: 'woods', level: 3, boss: '', foes: [{ id: 'lost', w: 1 }], map: { x: 200, y: 300, from: 'woods' }, gate: { needs: [], text: '' }, lines: {}, ...o });
export const step = (id: string, kind: string, o: object = {}) => ({ id, kind, text: `Tu ${id}`, ...o });
export const quest = (steps: object[], o: object = {}) => ({ name: 'Der Bote', why: 'Weil.', region: 'woods', steps, reward: [], needs: [], ...o });
export function enter(p: Pack<SimHost>, s: MapSpec, players = 1): World { const w = new World(s, makeLevel(s)); for (let i = 0; i < players; i++) w.addPlayer(setupFor()); p.enter(w); p.enter(null); return w; }
export const run = (w: World, s: number, each?: () => void) => { for (let i = 0; i < s * 60; i++) { w.step(1 / 60); each?.(); } };
export const to = (w: World, x: number, z: number, n = 0) => { const p = w.players[n]!, q = w.freeSpot(x, z, p.radius); p.x = p.px = q.x; p.z = p.pz = q.z; };
export const strip = (w: World) => { for (const a of w.state.actors) if (a.team === 'foes') a.dead = true; };
