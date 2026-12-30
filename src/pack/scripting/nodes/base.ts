/**
 * Der allgemeine Teil der Bausteine: Form eines Bausteins, Ablauf, Bedingung und Rechnen, Variablen. Hier steht nichts, was ein bestimmtes Spiel voraussetzt;
 * darum laufen diese Bausteine in Eclipse und in jedem eigenen Spiel (src/pack/game) gleich. Aus dem Spiel kommen nur Typen.
 */
import type { Actor, SimEvent } from '../../../contracts/sim';
import type { World } from '../../../sim/World';
import type { ScriptValue } from '../../shape/scripts';
import type { Ref, Spot } from '../refs';

/** flow = Ablauf, any = nimmt jede Art */ export type PortType = 'flow' | 'number' | 'bool' | 'text' | 'object' | 'place' | 'any';
/** Auswahllisten: `sim` prüft auch das Einspielen, die übrigen kennt nur der Editor */
export type ListId = 'enemies' | 'elites' | 'statuses' | 'elements' | 'resources' | 'rarities' | 'clips' | 'regions' | 'vars' | 'places' | 'zones' | 'sounds' | 'music' | 'fx' | 'films' | 'speakers' | 'things' | 'scenes' | 'abilities';
export interface Port { id: string; label: string; type: PortType; /** Vorgabe, solange nichts eingetragen ist */ value?: ScriptValue; list?: ListId; options?: readonly (readonly [string, string])[]; min?: number; max?: number; step?: number; unit?: string; hint?: string; long?: boolean }
export type Group = 'event' | 'flow' | 'logic' | 'value' | 'world' | 'actor' | 'show' | 'reward';
export const GROUPS: Record<Group, string> = { event: 'Ereignisse', flow: 'Ablauf', logic: 'Bedingung und Rechnen', value: 'Werte lesen', actor: 'Wesen', world: 'Welt und Objekte', show: 'Bild, Klang, Text', reward: 'Belohnung' };

/** Zugriff eines Bausteins auf seine Eingänge, seinen Speicher und die Welt */
export interface Run {
  readonly w: World; /** Eingang beliebiger Art, Objekte bleiben Objekte */ raw(port: string): ScriptValue | Ref[]; /** Auslöser des Ablaufs */ readonly by: Ref; /** Exemplar, dem die Blaupause gehört; leer = keinem */ readonly self: Ref; /** eigener Speicher, bleibt über Schritte erhalten */ readonly mem: Record<string, ScriptValue | undefined>;
  num(port: string): number; text(port: string): string; bool(port: string): boolean; objects(port: string): Ref[]; actors(port: string): Actor[]; spot(port: string): Spot | null;
  /** Schreibt einen Ausgang */ out(port: string, v: ScriptValue | Ref[]): void; /** Variable des Skripts */ getVar(name: string): ScriptValue | Ref[]; setVar(name: string, v: ScriptValue | Ref[]): void;
  /** Setzt den Ablauf nach so vielen Sekunden an diesem Ausgang fort */ later(seconds: number, port: string): void;
  /** Der Baustein arbeitet ab jetzt über mehrere Schritte; `step` bekommt `job` in jedem Schritt */ begin(job: Record<string, ScriptValue>): void;
  /** Löst ein eigenes Ereignis in allen laufenden Skripten aus */ raise(name: string): void; /** Kennung für Antworten eines Gesprächs */ reply(): { s: string; n: string; by: Ref; o?: object };
}
/** Was als Nächstes läuft: Ausgänge der Reihe nach. `$again` ruft den Baustein selbst noch einmal auf, nachdem alles davor fertig ist. */ export type Follow = string | readonly string[] | void;
/** Ausgänge eines Bausteins */ export type Outs = Record<string, ScriptValue | Ref[]>;
/** Auslöser eines Ereignisses, auf Wunsch mit eigenen Ausgängen: Fallen drei Gegner zugleich, hat jeder Ablauf seinen Ort */ export type Hit = Ref | { by: Ref; out: Outs };
export interface EventCtx { w: World; events: readonly SimEvent[]; mem: Record<string, ScriptValue | undefined>; dt: number; run: Run }
export interface NodeDef {
  type: string; title: string; group: Group; hint: string; /** weitere Suchwörter */ words?: string; in: Port[]; out: Port[];
  /** Ereignis: Auslöser, für die der Ablauf jetzt beginnt */ when?(c: EventCtx): Hit[]; /** hört nur auf Meldungen der Welt und zählt keine Zeit */ quiet?: true;
  /** Baustein im Ablauf; `again` = zum wiederholten Mal über `$again` */ run?(r: Run, again: boolean, port: string): Follow;
  /** Arbeit über mehrere Schritte; ein Ausgang beendet sie */ step?(r: Run, job: Record<string, ScriptValue>, dt: number): Follow;
  /** reiner Wert, bei Bedarf gerechnet */ value?(r: Run, port: string): ScriptValue | Ref[]; /** ergibt jedes Mal etwas anderes: Die Fehlersuche liest nur den letzten Wert */ random?: boolean;
}

/** Anzeigename eines Verweises. Eine Welt, die ihre Dinge selbst benennt (eigenes Spiel), geht vor; für Eclipse trägt ihn `../nodes` ein. */
export const names: { of(w: World, r: Ref): string } = { of: (_w, r) => r };
const nameOf = (w: World, r: Ref): string => (w as { nameOf?(r: Ref): string }).nameOf?.(r) ?? names.of(w, r);

export const flow = (id: string, label = ''): Port => ({ id, label, type: 'flow' }), IN = flow('in'), OUT = flow('out');
export const num = (id: string, label: string, value: number, more: Partial<Port> = {}): Port => ({ id, label, type: 'number', value, ...more }), text = (id: string, label: string, value = '', more: Partial<Port> = {}): Port => ({ id, label, type: 'text', value, ...more }), yes = (id: string, label: string, value = false, more: Partial<Port> = {}): Port => ({ id, label, type: 'bool', value, ...more });
export const who = (id = 'who', label = 'Wen', value = 'trigger'): Port => ({ id, label, type: 'object', value }), where = (id = 'at', label = 'Wo', value = 'trigger'): Port => ({ id, label, type: 'place', value }), any = (id: string, label: string, value: ScriptValue = 0): Port => ({ id, label, type: 'any', value });
export const seconds = (id: string, label: string, value: number, more: Partial<Port> = {}): Port => num(id, label, value, { min: 0, max: 3600, step: 0.1, unit: 's', ...more }), pick = (id: string, label: string, value: string, options: Port['options']): Port => ({ id, label, type: 'text', value, options });
export const CAUSER: Port = { id: 'who', label: 'Auslöser', type: 'object' };

export const FLOW: NodeDef[] = [
  { type: 'if', title: 'Verzweigung', group: 'flow', hint: 'Geht je nach Bedingung den einen oder den anderen Weg', words: 'wenn dann sonst bedingung branch', in: [IN, yes('cond', 'Bedingung')], out: [flow('yes', 'wahr'), flow('no', 'falsch')], run: (r) => (r.bool('cond') ? 'yes' : 'no') },
  { type: 'chance', title: 'Zufällig', group: 'flow', hint: 'Mit dieser Wahrscheinlichkeit der eine Weg, sonst der andere', words: 'würfel wahrscheinlichkeit', in: [IN, num('p', 'Chance', 50, { min: 0, max: 100, step: 1, unit: '%' })], out: [flow('yes', 'ja'), flow('no', 'nein')], run: (r) => (r.w.rng.next() * 100 < r.num('p') ? 'yes' : 'no') },
  { type: 'delay', title: 'Verzögern', group: 'flow', hint: 'Wartet und macht dann weiter', words: 'warten pause sekunden', in: [IN, seconds('s', 'Dauer', 1)], out: [OUT], run: (r) => { r.later(r.num('s'), 'out'); } },
  { type: 'wait', title: 'Warten bis', group: 'flow', hint: 'Wartet, bis die Bedingung wahr ist oder die Frist abläuft', words: 'bedingung', in: [IN, yes('cond', 'Bedingung'), seconds('max', 'höchstens', 60, { min: 0.1 })], out: [flow('out', 'wahr'), flow('late', 'Frist um')], run: (r) => { if (r.bool('cond')) return 'out'; r.begin({ t: r.num('max') }); return undefined; }, step: (r, job, dt) => { if (r.bool('cond')) return 'out'; job.t = Number(job.t) - dt; return Number(job.t) <= 0 ? 'late' : undefined; } },
  { type: 'sequence', title: 'Reihenfolge', group: 'flow', hint: 'Ruft die Ausgänge nacheinander auf', words: 'sequenz schritte', in: [IN], out: [flow('a', '1.'), flow('b', '2.'), flow('c', '3.'), flow('d', '4.')], run: () => ['a', 'b', 'c', 'd'] },
  { type: 'repeat', title: 'Wiederholen', group: 'flow', hint: 'Läuft so oft durch die Schleife, höchstens 200-mal', words: 'schleife for anzahl', in: [IN, num('n', 'Anzahl', 3, { min: 0, max: 200, step: 1 })], out: [flow('body', 'je Durchgang'), flow('out', 'danach'), { id: 'i', label: 'Durchgang', type: 'number' }], run: (r, again) => { const i = again ? Number(r.mem.i ?? 0) + 1 : 1; if (i > Math.min(200, Math.round(r.num('n')))) { r.mem.i = 0; return 'out'; } r.mem.i = i; r.out('i', i); return ['body', '$again']; } },
  { type: 'each', title: 'Für jeden', group: 'flow', hint: 'Läuft einmal je gewähltem Objekt', words: 'schleife alle spieler gegner', in: [IN, who('who', 'Wen', 'players')], out: [flow('body', 'je Objekt'), flow('out', 'danach'), { id: 'one', label: 'dieses', type: 'object' }], run: (r, again) => { const l = again ? String(r.mem.rest ?? '').split(',').filter(Boolean) : r.objects('who').slice(0, 200), one = l.shift(); r.mem.rest = l.join(); if (!one) return 'out'; r.out('one', [one]); return ['body', '$again']; } },
  { type: 'while', title: 'Solange', group: 'flow', hint: 'Wiederholt, solange die Bedingung wahr ist, mit einer Pause dazwischen', words: 'schleife while', in: [IN, yes('cond', 'Bedingung'), seconds('gap', 'Pause', 0.5, { min: 0.05 }), num('max', 'höchstens', 100, { min: 1, max: 10000, step: 1, unit: '×' })], out: [flow('body', 'je Durchgang'), flow('out', 'danach')], run: (r) => { r.mem.n = 0; if (!r.bool('cond')) return 'out'; r.begin({ t: 0 }); return undefined; }, step: (r, job, dt) => { job.t = Number(job.t) - dt; if (Number(job.t) > 0) return undefined; if (!r.bool('cond') || Number(r.mem.n) >= r.num('max')) return 'out'; r.mem.n = Number(r.mem.n) + 1; job.t = Math.max(0.05, r.num('gap')); return '+body'; } },
  { type: 'once', title: 'Nur einmal', group: 'flow', hint: 'Lässt den Ablauf ein einziges Mal durch', words: 'do once', in: [IN, flow('reset', 'zurücksetzen')], out: [OUT], run: (r, _a, port) => { if (port === 'reset') { r.mem.done = false; return undefined; } if (r.mem.done) return undefined; r.mem.done = true; return 'out'; } },
  { type: 'cooldown', title: 'Sperrzeit', group: 'flow', hint: 'Lässt erst nach Ablauf der Zeit wieder etwas durch', words: 'abklingzeit', in: [IN, seconds('s', 'Dauer', 5)], out: [OUT, flow('no', 'gesperrt')], run: (r) => { const now = r.w.state.time; if (now < Number(r.mem.until ?? -1)) return 'no'; r.mem.until = now + r.num('s'); return 'out'; } },
  { type: 'toggle', title: 'Wechseln', group: 'flow', hint: 'Abwechselnd der eine und der andere Weg', words: 'flip flop umschalten', in: [IN], out: [flow('a', 'erst'), flow('b', 'dann')], run: (r) => { r.mem.on = !r.mem.on; return r.mem.on ? 'a' : 'b'; } },
  { type: 'count', title: 'Zählen bis', group: 'flow', hint: 'Zählt mit und meldet, wenn die Zahl erreicht ist; dann beginnt es von vorn', words: 'zähler', in: [IN, num('n', 'Zahl', 3, { min: 1, max: 9999, step: 1 })], out: [flow('out', 'erreicht'), flow('more', 'noch nicht'), { id: 'have', label: 'Stand', type: 'number' }], run: (r) => { const n = Number(r.mem.n ?? 0) + 1, full = n >= r.num('n'); r.mem.n = full ? 0 : n; r.out('have', n); return full ? 'out' : 'more'; } },
  { type: 'raise', title: 'Ereignis auslösen', group: 'flow', hint: 'Startet alle „Eigenes Ereignis“ mit diesem Namen, auch in anderen Skripten', words: 'signal nachricht senden', in: [IN, text('name', 'Name', 'signal')], out: [OUT], run: (r) => { r.raise(r.text('name')); return 'out'; } },
  { type: 'setvar', title: 'Variable setzen', group: 'flow', hint: 'Schreibt einen Wert in eine Variable', words: 'merken speichern zuweisen', in: [IN, text('name', 'Variable', '', { list: 'vars' }), any('v', 'Wert')], out: [OUT], run: (r) => { r.setVar(r.text('name'), r.raw('v')); return 'out'; } },
  { type: 'addvar', title: 'Variable erhöhen', group: 'flow', hint: 'Zählt zu einer Zahl dazu; mit Minus zieht es ab', words: 'zähler plus', in: [IN, text('name', 'Variable', '', { list: 'vars' }), num('by', 'um', 1)], out: [OUT, { id: 'v', label: 'neuer Wert', type: 'number' }], run: (r) => { const v = toNumber(r.getVar(r.text('name'))) + r.num('by'); r.setVar(r.text('name'), v); r.out('v', v); return 'out'; } },
];
export const toNumber = (v: ScriptValue | Ref[] | undefined): number => (typeof v === 'number' ? v : typeof v === 'boolean' ? (v ? 1 : 0) : Array.isArray(v) ? v.length : Number.isFinite(Number(v)) ? Number(v) : 0);
export const toBool = (v: ScriptValue | Ref[] | undefined): boolean => (Array.isArray(v) ? v.length > 0 : typeof v === 'string' ? !['', '0', 'false', 'nein', 'falsch', 'aus'].includes(v.trim().toLowerCase()) : !!v);
export const toText = (w: World, v: ScriptValue | Ref[] | undefined): string => (Array.isArray(v) ? v.map((x) => nameOf(w, x)).join(', ') : typeof v === 'number' ? String(Math.round(v * 100) / 100).replace('.', ',') : typeof v === 'boolean' ? (v ? 'ja' : 'nein') : v ?? '');

export const LOGIC: NodeDef[] = [
  { type: 'compare', title: 'Vergleich', group: 'logic', hint: 'Vergleicht zwei Werte', words: 'gleich größer kleiner', in: [any('a', 'A'), pick('op', '', 'eq', [['eq', '='], ['ne', '≠'], ['lt', '<'], ['le', '≤'], ['gt', '>'], ['ge', '≥']]), any('b', 'B')], out: [{ id: 'v', label: 'Ergebnis', type: 'bool' }], value: (r) => { const a = r.raw('a'), b = r.raw('b'), op = r.text('op'); if (op === 'eq' || op === 'ne') { const same = typeof a === 'boolean' || typeof b === 'boolean' ? toBool(a) === toBool(b) : typeof a === 'string' || typeof b === 'string' || Array.isArray(a) || Array.isArray(b) ? String(a) === String(b) : toNumber(a) === toNumber(b); return same === (op === 'eq'); } const x = toNumber(a), y = toNumber(b); return op === 'lt' ? x < y : op === 'le' ? x <= y : op === 'gt' ? x > y : x >= y; } },
  { type: 'and', title: 'Und', group: 'logic', hint: 'Wahr, wenn beide wahr sind', in: [yes('a', 'A', true), yes('b', 'B', true)], out: [{ id: 'v', label: 'Ergebnis', type: 'bool' }], value: (r) => r.bool('a') && r.bool('b') },
  { type: 'or', title: 'Oder', group: 'logic', hint: 'Wahr, wenn mindestens eines wahr ist', in: [yes('a', 'A'), yes('b', 'B')], out: [{ id: 'v', label: 'Ergebnis', type: 'bool' }], value: (r) => r.bool('a') || r.bool('b') },
  { type: 'not', title: 'Nicht', group: 'logic', hint: 'Dreht wahr und falsch um', words: 'gegenteil', in: [yes('a', 'Wert')], out: [{ id: 'v', label: 'Ergebnis', type: 'bool' }], value: (r) => !r.bool('a') },
  { type: 'math', title: 'Rechnen', group: 'logic', hint: 'Rechnet mit zwei Zahlen', words: 'plus minus mal geteilt', in: [num('a', 'A', 0), pick('op', '', 'add', [['add', '+'], ['sub', '−'], ['mul', '×'], ['div', '÷'], ['mod', 'Rest'], ['min', 'kleinere'], ['max', 'größere']]), num('b', 'B', 0)], out: [{ id: 'v', label: 'Ergebnis', type: 'number' }], value: (r) => { const a = r.num('a'), b = r.num('b'); switch (r.text('op')) { case 'sub': return a - b; case 'mul': return a * b; case 'div': return b ? a / b : 0; case 'mod': return b ? a % b : 0; case 'min': return Math.min(a, b); case 'max': return Math.max(a, b); default: return a + b; } } },
  { type: 'round', title: 'Runden', group: 'logic', hint: 'Macht eine ganze Zahl daraus', in: [num('a', 'Zahl', 0), pick('how', '', 'round', [['round', 'kaufmännisch'], ['floor', 'ab'], ['ceil', 'auf']])], out: [{ id: 'v', label: 'Ergebnis', type: 'number' }], value: (r) => { const h = r.text('how'), a = r.num('a'); return h === 'floor' ? Math.floor(a) : h === 'ceil' ? Math.ceil(a) : Math.round(a); } },
  { type: 'random', title: 'Zufallszahl', group: 'logic', hint: 'Würfelt mit dem Zufall der Welt: Gleicher Startwert, gleiche Zahlen', words: 'würfel', random: true, in: [num('a', 'von', 1), num('b', 'bis', 6), yes('whole', 'ganze Zahl', true)], out: [{ id: 'v', label: 'Zahl', type: 'number' }], value: (r) => { const a = Math.min(r.num('a'), r.num('b')), b = Math.max(r.num('a'), r.num('b')); return r.bool('whole') ? Math.floor(r.w.rng.range(Math.ceil(a), Math.floor(b) + 1)) : r.w.rng.range(a, b); } },
  { type: 'select', title: 'Auswählen', group: 'logic', hint: 'Der eine oder der andere Wert, je nach Bedingung', words: 'wenn dann sonst wert', in: [yes('cond', 'Bedingung'), any('a', 'wahr', 1), any('b', 'falsch', 0)], out: [{ id: 'v', label: 'Wert', type: 'any' }], value: (r) => r.raw(r.bool('cond') ? 'a' : 'b') },
  { type: 'join', title: 'Text verbinden', group: 'logic', hint: 'Setzt zwei Werte zu einem Text zusammen', words: 'verketten string', in: [any('a', 'A', ''), any('b', 'B', '')], out: [{ id: 'v', label: 'Text', type: 'text' }], value: (r) => toText(r.w, r.raw('a')) + toText(r.w, r.raw('b')) },
];

export const VARIABLES: NodeDef[] = [
  { type: 'getvar', title: 'Variable', group: 'value', hint: 'Liest eine Variable des Skripts', words: 'lesen wert', in: [text('name', '', '', { list: 'vars' })], out: [{ id: 'v', label: 'Wert', type: 'any' }], value: (r) => r.getVar(r.text('name')) },
];
/** Welche Arten passen zusammen? Zahlen, Ja/Nein und Objekte lassen sich als Text zeigen, ein Objekt ist zugleich der Ort, an dem es steht. */
export function fits(from: PortType, to: PortType): boolean { if (from === to) return true; if (from === 'flow' || to === 'flow') return false; if (from === 'any' || to === 'any') return true; if (to === 'text') return from !== 'place'; if (to === 'bool') return from === 'number' || from === 'object'; if (to === 'number') return from === 'bool'; return to === 'place' && from === 'object'; }
