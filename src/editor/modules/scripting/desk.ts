/** Gemeinsamer Arbeitsplatz aller Ansichten einer Blaupause: offene Blaupause, offene Fläche, Änderungen mit Verlauf, Bedienfelder. */
import type { ListItem } from '../../../pack/scripting/nodes';
import type { Script, ScriptFn, ScriptGraph, ScriptNode, ScriptsData, ScriptValue } from '../../../pack/shape/scripts';
import type { Ctx } from '../../core/module';
import type { Control } from '../../ui/controls';
import type { PickItem } from '../../ui/picker';
import type { NodeMeta, ScriptingPart } from './game';

export type Port = NodeMeta['in'][number];
/** Offene Ansicht. `graph` ohne Kennung ist der Hauptablauf, sonst eine Funktion der Blaupause oder der Sammlung. */
export type Page = { kind: 'graph'; id: string } | { kind: 'say' } | { kind: 'machine' | 'tree' | 'line'; id: string };
export interface Desk {
  readonly ctx: Ctx; readonly script: Script | undefined; readonly data: ScriptsData; readonly page: Page; readonly part: ScriptingPart | null;
  /** Fläche, an der gerade gearbeitet wird */ readonly area: ScriptGraph | undefined; /** Funktion, wenn die Fläche zu einer gehört */ readonly fn: ScriptFn | undefined;
  /** Exemplar, das die Fehlersuche zeigt */ key: string | undefined;
  edit(label: string, fn: (s: Script, d: ScriptsData) => void, merge?: string): void; /** ändert die offene Fläche */ work(label: string, fn: (g: ScriptGraph, s: Script) => void, merge?: string): void; /** ändert den ganzen Abschnitt */ all(label: string, fn: (d: ScriptsData) => void, merge?: string): void;
  go(p: Page, node?: string): void; meta(type: string): NodeMeta | undefined; ports(n: Pick<ScriptNode, 'type' | 'values'>): { in: Port[]; out: Port[]; title?: string; hint?: string } | null;
  /** Bedienfeld zu einem Anschluss */ field(p: Port, get: () => ScriptValue, set: (v: ScriptValue, phase?: 'live' | 'end') => void, extra?: (values: Record<string, ScriptValue>) => void): Control | null;
  /** So heißt ein eingetragener Wert */ nameOf(p: Port, v: ScriptValue): string; choices(p: Port): PickItem[] | null; items(id: string): ListItem[];
  /** Baustein auswählen lassen */ ask(at: { x: number; y: number }, o: { only?: (m: NodeMeta) => boolean; placeholder?: string }, then: (m: NodeMeta, values: Record<string, ScriptValue>) => void): void;
  ask1(title: string, label: string, value: string, check?: (v: string) => string | null): Promise<string | null>; help(type: string): void; guard(work: () => unknown): void; redraw(): void;
}
export const PORT: Record<Port['type'], string> = { flow: '#f4efe2', number: '#8fd0a0', bool: '#e08b7d', text: '#d79ad8', object: '#79b0f0', place: '#f0c766', any: '#b7b1bf', color: '#f08fc0', enum: '#b9d36a', item: '#e0a35c', list: '#6fd0d0', table: '#8fa4e0', struct: '#c9a0ff' };
export const TYPE_NAME: Record<Port['type'], string> = { flow: 'Ablauf', number: 'Zahl', bool: 'Ja/Nein', text: 'Text', object: 'Figur oder Objekt', place: 'Ort', any: 'egal was', color: 'Farbe', enum: 'Auswahlliste', item: 'Gegenstand', list: 'Liste', table: 'Tabelle', struct: 'Struktur' };
export const GROUP: Record<string, string> = { event: '#c0483a', flow: '#8b8595', logic: '#5e9c6e', value: '#4f8f8a', data: '#3f94a8', actor: '#4a77bd', world: '#a8763a', show: '#8a5cb0', reward: '#c09a3e', own: '#b0568f', fight: '#c96a3a', story: '#7f8f3c', game: '#b5713c' };
export const ICONS: Record<string, string> = { event: 'record', flow: 'script', logic: 'check', value: 'tag', data: 'folder', actor: 'person', world: 'cube', show: 'effect', reward: 'chest', own: 'gear', fight: 'cut', story: 'world', game: 'gameplay' };
export const same = (a: Page, b: Page): boolean => a.kind === b.kind && ('id' in a ? a.id : '') === ('id' in b ? b.id : '');
/** Vorgabe für neue Variablen und Felder */
export const blank = (t: string): ScriptValue | [] | Record<string, never> => (t === 'number' ? 0 : t === 'bool' ? false : t === 'color' ? '#f2c766' : t === 'list' ? [] : t === 'table' || t === 'struct' ? {} : '');
