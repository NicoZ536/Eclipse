import type { Shape } from '../section';
import { checkKeys, type Key } from './keys';
import { PORT_TYPES, type PortType } from './ports';

/**
 * Blaupausen als reine Daten. Was ein Baustein tut, steht in `src/pack/scripting/nodes/*`; hier ist nur die Form.
 * Eingetragene Werte sind Zahl, Text oder Ja/Nein; Objekte und Orte stehen als Text darin (`src/pack/scripting/refs.ts`). Variablen dürfen auch Listen, Tabellen und eigene Strukturen halten (`Data`).
 * Alles, was nach dem ersten Stand dazukam, ist freiwillig: Alte Projekte öffnen unverändert.
 */
export type ScriptValue = number | string | boolean;
/** Jeder Wert, den eine Variable oder Leitung tragen kann */ export type Data = ScriptValue | Data[] | { [name: string]: Data };

/** Wem eine Blaupause gehört. Fehlt die Angabe, gilt `level`: wie bisher für Welt oder Gebiet. */
export type Owner =
  | { kind: 'level' }
  /** Spielregeln, läuft immer */ | { kind: 'game' }
  /** eigener Baustein, von dem Exemplare gesetzt oder erzeugt werden */ | { kind: 'type'; id: string }
  | { kind: 'ability' | 'item' | 'creature' | 'object' | 'quest' | 'dialogue' | 'menu'; id: string };
export type OwnerKindId = Owner['kind'];
export const OWNER_KINDS = ['level', 'game', 'type', 'ability', 'item', 'creature', 'object', 'quest', 'dialogue', 'menu'] as const satisfies readonly OwnerKindId[];

export interface ScriptNode { id: string; type: string; x: number; y: number; /** fest eingetragene Eingänge */ values?: Record<string, ScriptValue>; /** Kommentar am Baustein */ note?: string }
/** Leitung von einem Ausgang zu einem Eingang */ export interface ScriptWire { a: string; ap: string; b: string; bp: string }
export type VarType = Exclude<PortType, 'flow' | 'any'>;
export const VAR_TYPES: readonly VarType[] = PORT_TYPES.filter((t): t is VarType => t !== 'flow' && t !== 'any');
export interface ScriptVar {
  name: string; type: VarType; value: Data;
  /** Kennung der Struktur oder Auswahlliste; bei Listen und Tabellen die Art der Einträge */ of?: string;
  /** an jedem Exemplar einstellbar */ open?: true;
  /** bleibt über den Lauf hinaus erhalten, je Spieler */ saved?: true;
  note?: string;
}
/** Ort in der Szene. `zone` und `point` sieht nur das Skript, `gate` und `switch` stehen wirklich in der Welt. */
export interface ScriptPlace {
  id: string; name: string; kind: 'zone' | 'point' | 'gate' | 'switch'; x: number; z: number;
  /** Bezug: Karte, Startplatz oder Bossarena. So passt ein Skript auch auf gewürfelte Karten. */ base: 'map' | 'start' | 'boss';
  /** Radius in Metern (zone, switch) */ r?: number; /** Drehung in Grad (gate, switch) */ rot?: number; /** Breite in Metern (gate) */ len?: number; /** Aussehen (gate, switch) */ look?: string; /** Tor zu Beginn offen */ open?: boolean; /** Text der Aktionsanzeige (switch) */ prompt?: string;
}
/** Rahmen mit Titel hinter den Bausteinen; ohne Größe ein Zettel */ export interface ScriptFrame { id: string; title: string; x: number; y: number; w: number; h: number; tone: string }
/** Wo das Skript läuft. Leer = überall. */ export interface ScriptScope { region?: string; quest?: string; /** nur genau diese Karte */ seed?: number }

/** Eine Fläche mit Bausteinen: der Hauptablauf oder das Innere einer Funktion */ export interface ScriptGraph { nodes: ScriptNode[]; wires: ScriptWire[]; frames: ScriptFrame[] }
/** Anschluss einer eigenen Funktion */ export interface FnPort { id: string; name: string; type: PortType; value?: ScriptValue; /** Struktur, Auswahlliste oder Art der Einträge */ of?: string }
/** Eigene Funktion oder eigener Baustein. Ohne Ablaufanschluss (`pure`) rechnet sie nur einen Wert aus. */
export interface ScriptFn extends ScriptGraph { id: string; name: string; hint?: string; pure?: true; in: FnPort[]; out: FnPort[]; /** nur während des Aufrufs bekannt */ vars: ScriptVar[] }

export interface TimelineTrack { id: string; name: string; /** Kurve, Farbverlauf (drei Teilwerte 0..1) oder Stichwörter, an denen ein Ausgang läuft */ kind: 'number' | 'color' | 'event'; keys: Key[] }
export interface Timeline { id: string; name: string; dur: number; loop?: true; tracks: TimelineTrack[] }

/** Wann ein Zustand in den nächsten wechselt */
export type LinkWhen =
  | { kind: 'after'; s: number }
  /** ein eigenes Ereignis mit diesem Namen */ | { kind: 'signal'; name: string }
  | { kind: 'var'; name: string; op: 'eq' | 'ne' | 'lt' | 'le' | 'gt' | 'ge'; value: ScriptValue }
  /** eine Funktion ohne Ablauf, deren erster Ausgang wahr wird */ | { kind: 'fn'; fn: string }
  /** nur auf Anweisung des Bausteins „Zustand wechseln“ */ | { kind: 'hand' };
export interface MachineState { id: string; name: string; x: number; y: number }
export interface MachineLink { id: string; from: string; to: string; when: LinkWhen }
/** Zustandsautomat: Zu jeder Zeit gilt genau ein Zustand. */ export interface Machine { id: string; name: string; start: string; states: MachineState[]; links: MachineLink[] }

/** `select` = das Erste, was klappt · `sequence` = eins nach dem anderen · `parallel` = alles zugleich · `do` = ein Baustein oder eine Funktion · `cond` = nur wenn · `guard` = nur solange · `repeat` · `not` · `wait` */
export const TREE_KINDS = ['select', 'sequence', 'parallel', 'random', 'repeat', 'not', 'guard', 'do', 'cond', 'wait'] as const;
export type TreeKind = (typeof TREE_KINDS)[number];
export interface TreeNode { id: string; kind: TreeKind; name?: string; /** Baustein bei `do`, `cond`, `guard`; `call` mit `values.fn` ruft eine Funktion */ type?: string; values?: Record<string, ScriptValue>; /** Sekunden (wait) oder Anzahl (repeat, 0 = immer) */ n?: number; kids?: TreeNode[] }
/** Verhaltensbaum */ export interface Tree { id: string; name: string; root: TreeNode }

/** Bestandteil eines eigenen Bausteins (`owner.kind = 'type'`), Lage bezogen auf das Exemplar */
export interface Part {
  id: string; name: string; kind: 'look' | 'zone' | 'gate' | 'switch' | 'creature' | 'light' | 'behaviour'; x: number; z: number; rot?: number;
  r?: number; len?: number; /** Modell, Aussehen des Tors, Gegnerart oder Kennung des angehängten eigenen Bausteins */ look?: string; open?: boolean; prompt?: string; color?: string;
}
/** Gesetztes Exemplar */ export interface Placed { id: string; name: string; scope: ScriptScope; x: number; z: number; base: ScriptPlace['base']; rot?: number; /** abweichende Anfangswerte */ vars?: Record<string, Data> }

export interface Script extends ScriptGraph {
  id: string; name: string; on: boolean; scope: ScriptScope; vars: ScriptVar[]; places: ScriptPlace[];
  owner?: Owner; note?: string;
  /** Kennung (`owner.id`) des eigenen Bausteins, von dem dieser alles erbt */ extends?: string; /** geerbte Ereignisse, die hier schweigen */ mute?: string[];
  functions?: ScriptFn[]; timelines?: Timeline[]; machines?: Machine[]; trees?: Tree[]; parts?: Part[]; placed?: Placed[];
}
/** Eigene Struktur: mehrere benannte Werte in einem */ export interface Struct { id: string; name: string; fields: ScriptVar[] }
/** Eigene Auswahlliste */ export interface EnumList { id: string; name: string; options: { id: string; name: string }[] }
export interface ScriptsData { scripts: Script[]; /** Bausteinsammlung: Funktionen, die in jeder Blaupause zur Wahl stehen */ library?: ScriptFn[]; structs?: Struct[]; enums?: EnumList[] }

export const ownerOf = (s: Script): Owner => s.owner ?? { kind: 'level' };
/** Ein benutzter Baustein, egal ob auf der Fläche, in einer Funktion oder an einem Ast */
export interface Used { id: string; type: string; values?: Record<string, ScriptValue>; /** Funktion oder Baum, worin er steht; leer = Hauptablauf */ graph: string; /** Eingänge, an denen eine Leitung hängt */ wired: ReadonlySet<string> }
const usedIn = (g: ScriptGraph, graph: string): Used[] => g.nodes.map((n) => ({ id: n.id, type: n.type, ...(n.values ? { values: n.values } : {}), graph, wired: new Set(g.wires.filter((w) => w.b === n.id).map((w) => w.bp)) }));
/** Alles, was eine Blaupause benutzt, samt der Funktionen aus der Sammlung, die sie aufruft */
export function usedNodes(s: Pick<Script, 'nodes' | 'wires' | 'frames' | 'functions' | 'trees'>, library: readonly ScriptFn[] = []): Used[] {
  const out = [...usedIn(s, ''), ...(s.functions ?? []).flatMap((f) => usedIn(f, f.id))]; const branch = (n: TreeNode, tree: string): void => { if (n.type) out.push({ id: n.id, type: n.type, ...(n.values ? { values: n.values } : {}), graph: tree, wired: new Set() }); for (const k of n.kids ?? []) branch(k, tree); }; for (const t of s.trees ?? []) branch(t.root, t.id);
  const seen = new Set((s.functions ?? []).map((f) => f.id)); for (let i = 0; i < out.length; i++) { const n = out[i]!, f = n.type === 'call' && !seen.has(String(n.values?.fn)) ? library.find((x) => x.id === n.values?.fn) : undefined; if (f) { seen.add(f.id); out.push(...usedIn(f, f.id)); } } return out;
}
export const ownerId = (o: Owner): string => ('id' in o ? o.id : '');

export const SCRIPT_LIMITS = {
  scripts: 100, nodes: 400, wires: 1200, vars: 60, places: 60, frames: 60, text: 600,
  functions: 60, ports: 16, timelines: 30, tracks: 16, keys: 200, machines: 20, states: 40, links: 160, trees: 20, treeNodes: 200, treeDepth: 12, parts: 40, placed: 200, library: 200, structs: 60, enums: 60, options: 100, entries: 500, depth: 5,
} as const;
const ID = /^[a-z0-9][\w-]{0,39}$/i, FORBIDDEN = ['__proto__', 'constructor', 'prototype'];
const bad = (t: string): never => { throw new Error(t); };
type Raw = Record<string, unknown>;
const obj = (v: unknown, what: string): Raw => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Raw) : bad(`${what} ist unlesbar.`));
const num = (v: unknown, what: string, min = -1e5, max = 1e5): number => (typeof v === 'number' && v >= min && v <= max ? v : bad(`${what} ist keine brauchbare Zahl.`));
const text = (v: unknown, what: string, max: number = SCRIPT_LIMITS.text): string => (typeof v === 'string' && v.length <= max ? v : bad(`${what} fehlt oder ist zu lang.`));
const id = (v: unknown, what: string): string => (typeof v === 'string' && ID.test(v) && !FORBIDDEN.includes(v) ? v : bad(`${what} hat keine brauchbare Kennung.`));
/** Schlüssel einer Tabelle oder Name einer Variable: frei, aber nie ein Name, der an das Objekt selbst rührt */
const key = (v: string, what: string): string => (v.length > 60 || FORBIDDEN.includes(v) ? bad(`${what}: Der Name „${v.slice(0, 20)}“ ist nicht brauchbar.`) : v);
const value = (v: unknown, what: string): ScriptValue => (typeof v === 'boolean' ? v : typeof v === 'number' && Number.isFinite(v) ? v : text(v, what));
const one = <T extends string>(l: readonly T[], v: unknown, what: string): T => l.find((x) => x === v) ?? bad(what);
const opt = <T>(v: unknown, read: (v: unknown) => T): T | undefined => (v === undefined ? undefined : read(v));
const list = <T>(v: unknown, what: string, max: number, read: (x: Raw) => T): T[] => {
  if (v === undefined) return []; if (!Array.isArray(v)) return bad(`${what} fehlen.`);
  if (v.length > max) bad(`${what}: höchstens ${max}.`); return v.map((x) => read(obj(x, what)));
};
/** Liste, die im Projekt fehlt, solange sie leer ist */
const extra = <T>(v: unknown, what: string, max: number, read: (x: Raw) => T): T[] | undefined => { const l = list(v, what, max, read); return l.length ? l : undefined; };
const unique = <T extends { id: string }, L extends T[] | undefined>(l: L & (T[] | undefined), what: string): L => { if (l && new Set(l.map((x) => x.id)).size !== l.length) bad(`${what}: Eine Kennung kommt doppelt vor.`); return l; };
const maybe = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
const yes = (v: unknown): true | undefined => (v === true ? true : undefined);

/** Prüft einen beliebigen Wert auf Tiefe und Menge */
export function checkData(raw: unknown, what: string, left = { n: SCRIPT_LIMITS.entries as number }, depth = 0): Data {
  if (typeof raw !== 'object' || raw === null) return value(raw, what);
  if (depth >= SCRIPT_LIMITS.depth) bad(`${what} ist zu tief verschachtelt.`);
  const size = Array.isArray(raw) ? raw.length : Object.keys(raw).length; left.n -= size; if (left.n < 0) bad(`${what}: höchstens ${SCRIPT_LIMITS.entries} Einträge.`);
  if (Array.isArray(raw)) return raw.map((x) => checkData(x, what, left, depth + 1));
  return Object.fromEntries(Object.entries(raw).map(([k, v]) => [key(k, what), checkData(v, what, left, depth + 1)]));
}
const values = (raw: unknown, what: string) => (raw === undefined ? undefined : Object.fromEntries(Object.entries(obj(raw, what)).map(([k, v]) => [id(k, `${what}: Ein Eingang`), value(v, `${what}: Der Wert „${k}“`)])));
const checkVar = (at: (t: string) => string) => (v: Raw): ScriptVar => maybe({
  name: key(text(v.name, at('Der Name einer Variable'), 40), at('Eine Variable')), type: one(VAR_TYPES, v.type, at('Eine Variable hat keine brauchbare Art.')), value: checkData(v.value, at('Eine Variable')),
  of: opt(v.of, (x) => id(x, at('Die Art einer Variable'))), open: yes(v.open), saved: yes(v.saved), note: opt(v.note, (x) => text(x, at('Die Notiz einer Variable'))),
});
const checkScope = (raw: unknown, at: (t: string) => string): ScriptScope => {
  const s = obj(raw ?? {}, at('Der Geltungsbereich'));
  return maybe({ region: s.region ? id(s.region, at('Das Gebiet')) : undefined, quest: s.quest ? id(s.quest, at('Der Auftrag')) : undefined, seed: opt(s.seed, (x) => num(x, at('Der Startwert'), 0, 2 ** 32)) });
};
const checkBase = (raw: unknown, at: (t: string) => string) => one(['map', 'start', 'boss'] as const, raw ?? 'map', at('Ein Ort hat keinen brauchbaren Bezug.'));

function checkGraph(s: Raw, at: (t: string) => string): ScriptGraph {
  const nodes = unique(list(s.nodes, at('Bausteine'), SCRIPT_LIMITS.nodes, (n): ScriptNode => maybe({
    id: id(n.id, at('Ein Baustein')), type: id(n.type, at('Die Art eines Bausteins')), x: num(n.x, at('Die Lage eines Bausteins')), y: num(n.y, at('Die Lage eines Bausteins')),
    values: values(n.values, at('Die Werte eines Bausteins')), note: opt(n.note, (x) => text(x, at('Ein Kommentar'))),
  })), at('Bausteine')), known = new Set(nodes.map((n) => n.id));
  return {
    nodes,
    wires: list(s.wires, at('Leitungen'), SCRIPT_LIMITS.wires, (w): ScriptWire => {
      const o = { a: id(w.a, at('Eine Leitung')), ap: id(w.ap, at('Eine Leitung')), b: id(w.b, at('Eine Leitung')), bp: id(w.bp, at('Eine Leitung')) };
      if (!known.has(o.a) || !known.has(o.b)) bad(at('Eine Leitung führt ins Leere.')); return o;
    }),
    frames: unique(list(s.frames, at('Rahmen'), SCRIPT_LIMITS.frames, (f): ScriptFrame => ({ id: id(f.id, at('Ein Rahmen')), title: text(f.title, at('Ein Rahmen')), x: num(f.x, at('Ein Rahmen')), y: num(f.y, at('Ein Rahmen')), w: num(f.w, at('Ein Rahmen'), 40, 2e4), h: num(f.h, at('Ein Rahmen'), 30, 2e4), tone: text(f.tone ?? 'gold', at('Ein Rahmen'), 12) })), at('Rahmen')),
  };
}
export function checkFunction(raw: unknown): ScriptFn {
  const f = obj(raw, 'Eine Funktion'), name = text(f.name, 'Der Name einer Funktion', 60), at = (t: string) => `Funktion „${name}“: ${t}`;
  const ports = (v: unknown, what: string) => unique(list(v, at(what), SCRIPT_LIMITS.ports, (p): FnPort => maybe({ id: id(p.id, at(what)), name: text(p.name, at(what), 40), type: one(PORT_TYPES, p.type, at('Ein Anschluss hat keine brauchbare Art.')), value: opt(p.value, (x) => value(x, at(what))), of: opt(p.of, (x) => id(x, at(what))) })), at(what));
  return maybe({ id: id(f.id, 'Eine Funktion'), name, hint: opt(f.hint, (x) => text(x, at('Die Beschreibung'))), pure: yes(f.pure), in: ports(f.in, 'Eingänge'), out: ports(f.out, 'Ausgänge'), vars: list(f.vars, at('Variablen'), SCRIPT_LIMITS.vars, checkVar(at)), ...checkGraph(f, at) });
}
const checkTimeline = (at: (t: string) => string) => (t: Raw): Timeline => maybe({
  id: id(t.id, at('Eine Zeitleiste')), name: text(t.name, at('Eine Zeitleiste'), 60), dur: num(t.dur, at('Die Dauer einer Zeitleiste'), 0.05, 600), loop: yes(t.loop),
  tracks: unique(list(t.tracks, at('Spuren'), SCRIPT_LIMITS.tracks, (s): TimelineTrack => {
    const kind = one(['number', 'color', 'event'] as const, s.kind, at('Eine Spur hat keine brauchbare Art.')), keys = checkKeys(s.keys ?? [], kind === 'color' ? 3 : 1, at('Eine Spur')); if (keys.length > SCRIPT_LIMITS.keys) bad(at(`Eine Spur hat mehr als ${SCRIPT_LIMITS.keys} Schlüssel.`));
    return { id: id(s.id, at('Eine Spur')), name: text(s.name, at('Eine Spur'), 40), kind, keys };
  }), at('Spuren')),
});
function checkWhen(raw: unknown, at: (t: string) => string): LinkWhen {
  const w = obj(raw, at('Ein Übergang')), kind = one(['after', 'signal', 'var', 'fn', 'hand'] as const, w.kind, at('Ein Übergang hat keine brauchbare Bedingung.'));
  switch (kind) {
    case 'after': return { kind, s: num(w.s, at('Ein Übergang'), 0, 3600) };
    case 'signal': return { kind, name: text(w.name, at('Ein Übergang'), 60) };
    case 'var': return { kind, name: text(w.name, at('Ein Übergang'), 40), op: one(['eq', 'ne', 'lt', 'le', 'gt', 'ge'] as const, w.op, at('Ein Übergang vergleicht unlesbar.')), value: value(w.value, at('Ein Übergang')) };
    case 'fn': return { kind, fn: id(w.fn, at('Ein Übergang')) };
    default: return { kind };
  }
}
const checkMachine = (at: (t: string) => string) => (m: Raw): Machine => {
  const states = unique(list(m.states, at('Zustände'), SCRIPT_LIMITS.states, (s): MachineState => ({ id: id(s.id, at('Ein Zustand')), name: text(s.name, at('Ein Zustand'), 40), x: num(s.x, at('Ein Zustand')), y: num(s.y, at('Ein Zustand')) })), at('Zustände')), known = new Set(states.map((s) => s.id));
  const state = (v: unknown) => { const s = id(v, at('Ein Zustand')); return known.has(s) ? s : bad(at('Ein Übergang führt zu einem Zustand, den es nicht gibt.')); };
  return { id: id(m.id, at('Ein Zustandsautomat')), name: text(m.name, at('Ein Zustandsautomat'), 60), start: state(m.start), states, links: unique(list(m.links, at('Übergänge'), SCRIPT_LIMITS.links, (l): MachineLink => ({ id: id(l.id, at('Ein Übergang')), from: state(l.from), to: state(l.to), when: checkWhen(l.when, at) })), at('Übergänge')) };
};
const checkTree = (at: (t: string) => string) => (t: Raw): Tree => {
  const seen = new Set<string>(), node = (raw: unknown, depth: number): TreeNode => {
    const n = obj(raw, at('Ein Verhaltensbaum')), own = id(n.id, at('Ein Ast')); if (seen.has(own)) bad(at('Eine Kennung im Verhaltensbaum kommt doppelt vor.')); seen.add(own);
    if (seen.size > SCRIPT_LIMITS.treeNodes) bad(at(`Ein Verhaltensbaum hat mehr als ${SCRIPT_LIMITS.treeNodes} Äste.`)); if (depth > SCRIPT_LIMITS.treeDepth) bad(at('Ein Verhaltensbaum ist zu tief.'));
    return maybe({ id: own, kind: one(TREE_KINDS, n.kind, at('Ein Ast hat keine brauchbare Art.')), name: opt(n.name, (x) => text(x, at('Ein Ast'), 60)), type: opt(n.type, (x) => id(x, at('Ein Ast'))), values: values(n.values, at('Ein Ast')), n: opt(n.n, (x) => num(x, at('Ein Ast'), 0, 1e4)), kids: n.kids === undefined ? undefined : list(n.kids, at('Äste'), SCRIPT_LIMITS.treeNodes, (k) => node(k, depth + 1)) });
  };
  return { id: id(t.id, at('Ein Verhaltensbaum')), name: text(t.name, at('Ein Verhaltensbaum'), 60), root: node(t.root, 0) };
};
const checkPlace = (at: (t: string) => string) => (p: Raw): ScriptPlace => maybe({
  id: id(p.id, at('Ein Ort')), name: text(p.name, at('Der Name eines Orts'), 60), kind: one(['zone', 'point', 'gate', 'switch'] as const, p.kind, at('Ein Ort hat keine brauchbare Art.')), x: num(p.x, at('Ein Ort')), z: num(p.z, at('Ein Ort')), base: checkBase(p.base, at),
  r: opt(p.r, (x) => num(x, at('Ein Radius'), 0.3, 60)), rot: opt(p.rot, (x) => num(x, at('Eine Drehung'), -720, 720)), len: opt(p.len, (x) => num(x, at('Eine Breite'), 1, 30)), look: opt(p.look, (x) => id(x, at('Ein Aussehen'))), open: yes(p.open), prompt: opt(p.prompt, (x) => text(x, at('Ein Aktionstext'), 60)),
});
const COLOR = /^#[0-9a-f]{6}$/i, checkColor = (v: unknown, what: string): string => (typeof v === 'string' && COLOR.test(v) ? v : bad(`${what} ist keine Farbe.`));
const checkPart = (at: (t: string) => string) => (p: Raw): Part => maybe({
  id: id(p.id, at('Ein Bestandteil')), name: text(p.name, at('Ein Bestandteil'), 60), kind: one(['look', 'zone', 'gate', 'switch', 'creature', 'light', 'behaviour'] as const, p.kind, at('Ein Bestandteil hat keine brauchbare Art.')), x: num(p.x, at('Ein Bestandteil'), -60, 60), z: num(p.z, at('Ein Bestandteil'), -60, 60),
  rot: opt(p.rot, (x) => num(x, at('Eine Drehung'), -720, 720)), r: opt(p.r, (x) => num(x, at('Ein Radius'), 0.1, 60)), len: opt(p.len, (x) => num(x, at('Eine Breite'), 1, 30)), look: opt(p.look, (x) => id(x, at('Ein Aussehen'))), open: yes(p.open), prompt: opt(p.prompt, (x) => text(x, at('Ein Aktionstext'), 60)), color: opt(p.color, (x) => checkColor(x, at('Eine Farbe'))),
});
const checkPlaced = (at: (t: string) => string) => (p: Raw): Placed => maybe({
  id: id(p.id, at('Ein Exemplar')), name: text(p.name, at('Ein Exemplar'), 60), scope: checkScope(p.scope, at), x: num(p.x, at('Ein Exemplar')), z: num(p.z, at('Ein Exemplar')), base: checkBase(p.base, at), rot: opt(p.rot, (x) => num(x, at('Eine Drehung'), -720, 720)),
  vars: p.vars === undefined ? undefined : checkData(obj(p.vars, at('Ein Exemplar')), at('Ein Exemplar')) as Record<string, Data>,
});
function checkOwner(raw: unknown, at: (t: string) => string): Owner | undefined {
  if (raw === undefined) return undefined; const o = obj(raw, at('Der Besitzer')), kind = one(OWNER_KINDS, o.kind, at('Der Besitzer hat keine brauchbare Art.'));
  /* Kennungen des Spiels enthalten Punkte und Doppelpunkte (`woods.fog`, `made:abc`) */
  if (kind === 'level' || kind === 'game') return { kind }; const own = text(o.id, at('Der Besitzer'), 80); if (!/^[\w.:-]+$/.test(own) || FORBIDDEN.includes(own)) bad(at('Der Besitzer hat keine brauchbare Kennung.')); return { kind, id: own };
}

export function checkScript(raw: unknown): Script {
  const s = obj(raw, 'Ein Skript'), name = text(s.name, 'Der Name eines Skripts', 80), at = (t: string) => `„${name}“: ${t}`, graph = checkGraph(s, at);
  return maybe({
    id: id(s.id, 'Ein Skript'), name, on: s.on !== false, scope: checkScope(s.scope, at), nodes: graph.nodes, wires: graph.wires,
    vars: list(s.vars, at('Variablen'), SCRIPT_LIMITS.vars, checkVar(at)), places: unique(list(s.places, at('Orte'), SCRIPT_LIMITS.places, checkPlace(at)), at('Orte')), frames: graph.frames,
    owner: checkOwner(s.owner, at), note: opt(s.note, (x) => text(x, at('Die Notiz'))), extends: opt(s.extends, (x) => id(x, at('Der Elterntyp'))),
    mute: s.mute === undefined ? undefined : (Array.isArray(s.mute) && s.mute.length <= SCRIPT_LIMITS.nodes ? s.mute.map((x) => id(x, at('Ein stummes Ereignis'))) : bad(at('Die stummen Ereignisse sind unlesbar.'))),
    functions: unique(extra(s.functions, at('Funktionen'), SCRIPT_LIMITS.functions, checkFunction), at('Funktionen')), timelines: unique(extra(s.timelines, at('Zeitleisten'), SCRIPT_LIMITS.timelines, checkTimeline(at)), at('Zeitleisten')),
    machines: unique(extra(s.machines, at('Zustandsautomaten'), SCRIPT_LIMITS.machines, checkMachine(at)), at('Zustandsautomaten')), trees: unique(extra(s.trees, at('Verhaltensbäume'), SCRIPT_LIMITS.trees, checkTree(at)), at('Verhaltensbäume')),
    parts: unique(extra(s.parts, at('Bestandteile'), SCRIPT_LIMITS.parts, checkPart(at)), at('Bestandteile')), placed: unique(extra(s.placed, at('Exemplare'), SCRIPT_LIMITS.placed, checkPlaced(at)), at('Exemplare')),
  });
}
const checkStruct = (s: Raw): Struct => { const name = text(s.name, 'Der Name einer Struktur', 60), at = (t: string) => `Struktur „${name}“: ${t}`; return { id: id(s.id, 'Eine Struktur'), name, fields: list(s.fields, at('Felder'), SCRIPT_LIMITS.vars, checkVar(at)) }; };
const checkEnum = (e: Raw): EnumList => { const name = text(e.name, 'Der Name einer Auswahlliste', 60), at = (t: string) => `Auswahlliste „${name}“: ${t}`; return { id: id(e.id, 'Eine Auswahlliste'), name, options: unique(list(e.options, at('Einträge'), SCRIPT_LIMITS.options, (o) => ({ id: id(o.id, at('Ein Eintrag')), name: text(o.name, at('Ein Eintrag'), 60) })), at('Einträge')) }; };
/** Zwei eigene Bausteine mit derselben Kennung wären nicht zu unterscheiden */
function distinct(l: Script[]): Script[] { const ids = l.flatMap((s) => (s.owner?.kind === 'type' ? [s.owner.id] : [])); if (new Set(ids).size !== ids.length) bad('Zwei eigene Bausteine tragen dieselbe Kennung.'); return l; }

export const shape: Shape<ScriptsData> = {
  id: 'scripts', title: 'Blaupausen', empty: () => ({ scripts: [] }),
  check: (raw) => {
    const s = obj(raw, 'Der Abschnitt');
    return maybe({
      scripts: distinct(unique(list(s.scripts, 'Skripte', SCRIPT_LIMITS.scripts, checkScript), 'Skripte')), library: unique(extra(s.library, 'Bausteinsammlung', SCRIPT_LIMITS.library, checkFunction), 'Bausteinsammlung'),
      structs: unique(extra(s.structs, 'Strukturen', SCRIPT_LIMITS.structs, checkStruct), 'Strukturen'), enums: unique(extra(s.enums, 'Auswahllisten', SCRIPT_LIMITS.enums, checkEnum), 'Auswahllisten'),
    });
  },
  count: (d) => d.scripts.length + (d.library?.length ?? 0) + (d.structs?.length ?? 0) + (d.enums?.length ?? 0),
};
