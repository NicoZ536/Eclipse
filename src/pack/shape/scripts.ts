import type { Shape } from '../section';

/**
 * Visuelle Skripte als reine Daten. Was ein Baustein tut, steht in `src/pack/scripting/nodes.ts`; hier ist nur die Form.
 * Werte sind Zahl, Text oder Ja/Nein. Objekte und Orte stehen als Text darin (`src/pack/scripting/refs.ts`).
 */
export type ScriptValue = number | string | boolean;
export interface ScriptNode { id: string; type: string; x: number; y: number; /** fest eingetragene Eingänge */ values?: Record<string, ScriptValue>; /** Kommentar am Baustein */ note?: string }
/** Leitung von einem Ausgang zu einem Eingang */ export interface ScriptWire { a: string; ap: string; b: string; bp: string }
export type VarType = 'number' | 'text' | 'bool' | 'object';
export interface ScriptVar { name: string; type: VarType; value: ScriptValue }
/** Ort in der Szene. `zone` und `point` sieht nur das Skript, `gate` und `switch` stehen wirklich in der Welt. */
export interface ScriptPlace {
  id: string; name: string; kind: 'zone' | 'point' | 'gate' | 'switch'; x: number; z: number;
  /** Bezug: Karte, Startplatz oder Bossarena. So passt ein Skript auch auf gewürfelte Karten. */ base: 'map' | 'start' | 'boss';
  /** Radius in Metern (zone, switch) */ r?: number; /** Drehung in Grad (gate, switch) */ rot?: number; /** Breite in Metern (gate) */ len?: number; /** Aussehen (gate, switch) */ look?: string; /** Tor zu Beginn offen */ open?: boolean; /** Text der Aktionsanzeige (switch) */ prompt?: string;
}
/** Rahmen mit Titel hinter den Bausteinen; ohne Größe ein Zettel */ export interface ScriptFrame { id: string; title: string; x: number; y: number; w: number; h: number; tone: string }
/** Wo das Skript läuft. Leer = überall. */ export interface ScriptScope { region?: string; quest?: string; /** nur genau diese Karte */ seed?: number }
/** Wem die Blaupause gehört. Fehlt er, gilt sie wie bisher für Welt oder Gebiet. */
export type Owner = { kind: 'level' } | { /** Spielregeln, läuft immer */ kind: 'game' } | { /** eigener Baustein, von dem Exemplare gesetzt werden */ kind: 'type'; id: string } | { kind: 'ability' | 'item' | 'creature' | 'object' | 'quest' | 'dialogue' | 'menu'; id: string };
export interface Script { id: string; name: string; on: boolean; scope: ScriptScope; owner?: Owner; nodes: ScriptNode[]; wires: ScriptWire[]; vars: ScriptVar[]; places: ScriptPlace[]; frames: ScriptFrame[] }
export interface ScriptsData { scripts: Script[] }

export const SCRIPT_LIMITS = { scripts: 100, nodes: 400, wires: 1200, vars: 60, places: 60, frames: 60, text: 600 } as const;
const ID = /^[a-z0-9][\w-]{0,39}$/i, bad = (t: string): never => { throw new Error(t); };
const obj = (v: unknown, what: string): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : bad(`${what} ist unlesbar.`));
const num = (v: unknown, what: string, min = -1e5, max = 1e5): number => (typeof v === 'number' && v >= min && v <= max ? v : bad(`${what} ist keine brauchbare Zahl.`));
const text = (v: unknown, what: string, max: number = SCRIPT_LIMITS.text): string => (typeof v === 'string' && v.length <= max ? v : bad(`${what} fehlt oder ist zu lang.`));
const id = (v: unknown, what: string): string => (typeof v === 'string' && ID.test(v) && !['__proto__', 'constructor', 'prototype'].includes(v) ? v : bad(`${what} hat keine brauchbare Kennung.`));
const value = (v: unknown, what: string): ScriptValue => (typeof v === 'boolean' ? v : typeof v === 'number' && Number.isFinite(v) ? v : text(v, what));
const list = <T>(v: unknown, what: string, max: number, one: (x: Record<string, unknown>) => T): T[] => { if (v === undefined) return []; if (!Array.isArray(v)) bad(`${what} fehlen.`); const l = v as unknown[]; if (l.length > max) bad(`${what}: höchstens ${max}.`); return l.map((x) => one(obj(x, what))); };
const unique = <T extends { id: string }>(l: T[], what: string): T[] => { if (new Set(l.map((x) => x.id)).size !== l.length) bad(`${what}: Eine Kennung kommt doppelt vor.`); return l; };
const maybe = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

const OWNERS = ['type', 'ability', 'item', 'creature', 'object', 'quest', 'dialogue', 'menu'] as const;
function checkOwner(v: unknown, what: string): Owner | undefined {
  if (v === undefined) return undefined; const o = obj(v, what); if (o.kind === 'level' || o.kind === 'game') return { kind: o.kind };
  const kind = OWNERS.find((k) => k === o.kind) ?? bad(`${what} ist unbekannt.`); return { kind, id: id(o.id, what) } as Owner;
}
export function checkScript(raw: unknown): Script {
  const s = obj(raw, 'Ein Skript'), name = text(s.name, 'Der Name eines Skripts', 80), at = (t: string) => `„${name}“: ${t}`, scope = obj(s.scope ?? {}, at('Der Geltungsbereich'));
  const nodes = unique(list(s.nodes, at('Bausteine'), SCRIPT_LIMITS.nodes, (n): ScriptNode => maybe({ id: id(n.id, at('Ein Baustein')), type: id(n.type, at('Die Art eines Bausteins')), x: num(n.x, at('Die Lage eines Bausteins')), y: num(n.y, at('Die Lage eines Bausteins')), values: n.values === undefined ? undefined : Object.fromEntries(Object.entries(obj(n.values, at('Die Werte eines Bausteins'))).map(([k, v]) => [id(k, at('Ein Eingang')), value(v, at(`Der Wert „${k}“`))])), note: n.note === undefined ? undefined : text(n.note, at('Ein Kommentar')) })), at('Bausteine')), known = new Set(nodes.map((n) => n.id));
  const owner = checkOwner(s.owner, at('Der Besitzer'));
  return {
    id: id(s.id, 'Ein Skript'), name, on: s.on !== false, ...(owner ? { owner } : {}),
    scope: maybe({ region: scope.region ? id(scope.region, at('Das Gebiet')) : undefined, quest: scope.quest ? id(scope.quest, at('Der Auftrag')) : undefined, seed: scope.seed === undefined ? undefined : num(scope.seed, at('Der Startwert'), 0, 2 ** 32) }),
    nodes, wires: list(s.wires, at('Leitungen'), SCRIPT_LIMITS.wires, (w): ScriptWire => { const o = { a: id(w.a, at('Eine Leitung')), ap: id(w.ap, at('Eine Leitung')), b: id(w.b, at('Eine Leitung')), bp: id(w.bp, at('Eine Leitung')) }; if (!known.has(o.a) || !known.has(o.b)) bad(at('Eine Leitung führt ins Leere.')); return o; }),
    vars: list(s.vars, at('Variablen'), SCRIPT_LIMITS.vars, (v): ScriptVar => ({ name: text(v.name, at('Der Name einer Variable'), 40), type: (['number', 'text', 'bool', 'object'] as const).find((t) => t === v.type) ?? bad(at('Eine Variable hat keine brauchbare Art.')), value: value(v.value, at('Eine Variable')) })),
    places: unique(list(s.places, at('Orte'), SCRIPT_LIMITS.places, (p): ScriptPlace => maybe({ id: id(p.id, at('Ein Ort')), name: text(p.name, at('Der Name eines Orts'), 60), kind: (['zone', 'point', 'gate', 'switch'] as const).find((k) => k === p.kind) ?? bad(at('Ein Ort hat keine brauchbare Art.')), x: num(p.x, at('Ein Ort')), z: num(p.z, at('Ein Ort')), base: (['map', 'start', 'boss'] as const).find((k) => k === (p.base ?? 'map')) ?? bad(at('Ein Ort hat keinen brauchbaren Bezug.')), r: p.r === undefined ? undefined : num(p.r, at('Ein Radius'), 0.3, 60), rot: p.rot === undefined ? undefined : num(p.rot, at('Eine Drehung'), -720, 720), len: p.len === undefined ? undefined : num(p.len, at('Eine Breite'), 1, 30), look: p.look === undefined ? undefined : id(p.look, at('Ein Aussehen')), open: p.open === true ? true : undefined, prompt: p.prompt === undefined ? undefined : text(p.prompt, at('Ein Aktionstext'), 60) })), at('Orte')),
    frames: unique(list(s.frames, at('Rahmen'), SCRIPT_LIMITS.frames, (f): ScriptFrame => ({ id: id(f.id, at('Ein Rahmen')), title: text(f.title, at('Ein Rahmen')), x: num(f.x, at('Ein Rahmen')), y: num(f.y, at('Ein Rahmen')), w: num(f.w, at('Ein Rahmen'), 40, 2e4), h: num(f.h, at('Ein Rahmen'), 30, 2e4), tone: text(f.tone ?? 'gold', at('Ein Rahmen'), 12) })), at('Rahmen')),
  };
}
export const shape: Shape<ScriptsData> = {
  id: 'scripts', title: 'Skripte', empty: () => ({ scripts: [] }),
  check: (raw) => ({ scripts: unique(list(obj(raw, 'Der Abschnitt').scripts, 'Skripte', SCRIPT_LIMITS.scripts, checkScript), 'Skripte') }),
  count: (d) => d.scripts.length,
};
