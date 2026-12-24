/** Dekodierter Speicher je Lage, gerechnet aus den Wünschen der Klangregie und den gemessenen Längen (docs/SOUNDDESIGN.md, 9.1). */
import '../src/sim/content';
import { statSync } from 'node:fs';
import measured from '../tools/audio/messwerte.json';
import { MIB, postOf } from '../src/audio/bank';
import { Combat } from '../src/audio/combat';
import type { Scene } from '../src/audio/desk';
import { MANIFEST, SOUNDS } from '../src/audio/manifest';
import { planFor } from '../src/audio/preload';
import { WorldPart } from '../src/audio/world';
import { BOSS_IDS, CLASS_WEAPONS, EXPEDITION_REGIONS, type ClassId, type RegionId } from '../src/contracts/ids';

const length = measured as unknown as Record<string, [number]>;
/** Undekodiert im Vorrat, MiB */ const packed = (n: string) => (MANIFEST.sfx[n] ?? []).reduce((a, f) => a + statSync(new URL(`../public/audio/${f}`, import.meta.url)).size, 0) / MIB;
const size = (n: string) => ((MANIFEST.sfx[n] ?? []).reduce((a, f) => a + length[f]![0] * SOUNDS[n]!.rate * 4, 0)) / MIB;
/** Aufträge mit eigenen Klängen, das Halten je Ort */ const QUESTS = [['escort', 'geleit'], ['hold', 'feuer'], ['hold', 'valtheris_market'], ['hold', 'cit_gate'], ['salvage', 'bergen'], ['dark', 'dunkel']].map(([kind, id]) => ({ kind, id }));
export interface Load { place: string; all: number; posts: Record<string, number> }
/** Die teuerste Lage: jedes Gebiet, jede Klasse, unterwegs, am Tor und beim Boss, allein und zu viert; in der Basis auch mit gewähltem Ziel. `vorrat`: was undekodiert daneben liegt. */
export function worstLoad(speaker = false): Load {
  const classes = Object.keys(CLASS_WEAPONS) as ClassId[], act = (id: number, d: ClassId) => ({ id, kind: 'player', team: 'heroes', defId: d, level: 60, setup: null, look: { weapon: CLASS_WEAPONS[d][0], armorTier: 3 }, x: 0, z: 0 }); let top: Load = { place: '', all: 0, posts: {} };
  for (const [i, region] of (['hub', ...EXPEDITION_REGIONS] as RegionId[]).entries()) for (const c of classes) for (const stage of region === 'hub' ? [0] : [0, 1, 2, ...QUESTS.keys()].map((k, j) => (j < 3 ? k : k + 3))) for (const four of [false, true]) for (const aim of region === 'hub' ? [null, ...EXPEDITION_REGIONS] : [null]) {
    const me = act(1, c), boss = stage === 2 ? { id: 9, boss: { id: BOSS_IDS[i - 1], phase: 1 } } : null, rooms = stage && stage < 3 ? [{ id: 0, tags: ['key'], x: 0, z: 0, r: 3, type: 'fight' }] : [];
    const g = { localId: 1, map: { w: 0, ground: [], rooms, props: [], interactables: [] }, state: { spec: { regionId: region }, actors: [me, ...(four ? classes.filter((x) => x !== c).map((d, k) => act(k + 2, d)) : [])], pickups: [], interactables: [], gates: [], run: { cleared: stage && stage < 3 ? [0] : [], phase: 'active', ...(stage > 2 ? { quest: { ...QUESTS[stage - 3], done: 0, need: 3, complete: false, marks: [] } } : {}) } } };
    const s = { g, screen: 'game', me, boss, danger: 0, now: 0, phone: speaker, speaker, mood: {} } as unknown as Scene, posts: Record<string, number> = {};
const plan = planFor(s, [new Combat().wants(s), new WorldPart().wants(s)], aim, speaker), ready = new Set(plan.names); for (const n of ready) { const p = postOf(n, c); posts[p] = (posts[p] ?? 0) + size(n); } posts.vorrat = [...new Set(plan.later)].reduce((a, n) => a + (ready.has(n) ? 0 : packed(n)), 0);
    const all = Object.values(posts).reduce((a, b) => a + b, 0); if (all > top.all) top = { place: `${region}${aim ? ` nach ${aim}` : ''}, ${['unterwegs', 'am Tor', 'Boss'][stage] ?? `Auftrag ${QUESTS[stage - 3]!.id}`}, ${c}, ${four ? 'zu viert' : 'allein'}`, all, posts };
  }
  return top;
}
