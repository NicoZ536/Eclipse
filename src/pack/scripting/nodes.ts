/**
 * Die eine Anmeldestelle für Bausteine. Eine neue Art entsteht als Eintrag in einer Datei unter `./nodes/`; jede Datei dort wird von selbst gefunden (Standardexport `NodePack`).
 * Der Editor zeichnet daraus Liste und Bedienfelder, das Spiel führt sie aus (./run). Werkzeug und Formen: ./kit. Anleitung: docs/debugging/SCHNITTSTELLEN.md
 */
import { ELEMENTS, RESOURCE_IDS } from '../../contracts/ids';
import type { ListDef, NodeDef, NodePack, PortCtx, Ports } from './kit';
import type { ScriptNode } from '../shape/scripts';

import { clearAway, evenOut, furnish } from './furnish';
import { appliesInEclipse } from './owners';
import { enterRealm } from './realm';
import { actorOf, nameOfRef, placeOf, resolve, resolveSpot, spotOf } from './refs';
import { RUN_LIMITS } from './state';
import './rules';

export * from './kit';
import { SAY } from './say';
export { CLIPS, OWN_CLIP } from './nodes/zeigen';

const PACKS = Object.entries(import.meta.glob<NodePack>('./nodes/*.ts', { eager: true, import: 'default' })).sort(([a, p], [b, q]) => (p.order ?? 100) - (q.order ?? 100) || (a < b ? -1 : 1)).map(([, p]) => p);

export const GROUPS: Record<string, string> = { event: 'Ereignisse', flow: 'Ablauf', logic: 'Bedingung und Rechnen', value: 'Werte lesen', data: 'Text, Listen und Tabellen', actor: 'Wesen', world: 'Welt und Objekte', show: 'Bild, Klang, Text', reward: 'Belohnung', own: 'Eigene Bausteine' };
const collect = <T>(title: string, all: readonly (readonly [string, T])[]): Map<string, T> => { const m = new Map<string, T>(); for (const [id, v] of all) { if (m.has(id)) throw new Error(`${title} doppelt angemeldet: ${id}`); m.set(id, v); } return m; };
for (const p of PACKS) for (const [id, title] of Object.entries(p.groups ?? {})) GROUPS[id] ??= title;
/** Satz und Beispiel dazu; Ereignisse auf Zuruf fragen selbst nie nach */
const spoken = (d: NodeDef): NodeDef => { const s = SAY[d.type]; return { ...(d.signal ? { when: () => [] } : {}), ...d, ...(d.say ?? s?.[0] ? { say: d.say ?? s![0] } : {}), ...(d.example ?? s?.[1] ? { example: d.example ?? s![1] } : {}) }; };
export const NODES: ReadonlyMap<string, NodeDef> = collect('Baustein', PACKS.flatMap((p) => p.nodes.map((d) => [d.type, spoken(d)] as const)));
/** Auswahllisten der Pakete */ export const LISTS: ReadonlyMap<string, ListDef> = collect('Auswahlliste', PACKS.flatMap((p) => (p.lists ?? []).map((l) => [l.id, l] as const)));

/** Anschlüsse eines Bausteins, auch wenn sie von seinen Werten abhängen */
export function portsOf(n: Pick<ScriptNode, 'type' | 'values'>, c: PortCtx): Ports | null { const d = NODES.get(n.type); return d ? (d.ports ? d.ports(n, c) : d) : null; }

export const SIM_LISTS = { elements: ELEMENTS as readonly string[], resources: RESOURCE_IDS as readonly string[], rarities: ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'] as readonly string[] };
/** Ab hier laufen Blaupausen in Eclipse */
enterRealm({ nodes: NODES, resolve, resolveSpot, actorOf, nameOfRef, placeOf, spotOf, applies: appliesInEclipse, furnish, evenOut, clearAway, instances: RUN_LIMITS.instances });
