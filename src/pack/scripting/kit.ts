/**
 * Werkzeug für Bausteine: Formen, Anschlüsse und Umrechnungen. Jede Datei unter `./nodes/` benutzt nur dies (und die Regeln des Spiels), nie `../nodes` oder `../run`.
 * Alles muss auf jedem Gerät dasselbe ergeben: Zufall nur aus `w.rng`, keine Uhr, kein DOM, Winkel aus `core/exact`.
 */
import type { Actor, SimEvent } from '../../contracts/sim';
import type * as registry from '../../sim/registry';
import type { World } from '../../sim/World';
import type { PortType } from '../shape/ports';
import type { Data, Owner, OwnerKindId, Script, ScriptFn, ScriptNode, ScriptsData, ScriptValue } from '../shape/scripts';
import { nameOfRef, type Spot } from './realm';
import type { Outs, Ref } from './state';

export type { Data, Outs, PortType, Ref, Spot };
export { fits } from '../shape/ports';

/** Auswahllisten des Kerns. Pakete melden eigene mit `lists` an. */
export type ListId = 'enemies' | 'elites' | 'statuses' | 'elements' | 'resources' | 'rarities' | 'clips' | 'regions' | 'vars' | 'places' | 'zones' | 'sounds' | 'music' | 'fx' | 'films' | 'speakers' | 'things' | 'scenes' | 'abilities' | 'functions' | 'types' | 'structs' | 'enums' | 'timelines' | 'machines' | 'states' | 'trees' | 'stories' | (string & {});
export interface Port {
  id: string; label: string; type: PortType; /** Vorgabe, solange nichts eingetragen ist */ value?: ScriptValue; list?: ListId; options?: readonly (readonly [string, string])[]; min?: number; max?: number; step?: number; unit?: string; hint?: string; long?: boolean;
  /** Eine Auswahl aus `list`, die auch leer bleiben darf, meldet nichts; mit diesem Text verlangt die Prüfung eine Angabe */ need?: string;
}
/** Überschrift in der Auswahl. Pakete dürfen eigene anmelden. */
export type Group = 'event' | 'flow' | 'logic' | 'value' | 'data' | 'world' | 'actor' | 'show' | 'reward' | 'own' | (string & {});

/** Zugriff eines Bausteins auf seine Eingänge, seinen Speicher und die Welt */
export interface Run {
  readonly w: World;
  /** Auslöser des Ablaufs */ readonly by: Ref;
  /** Wem dieses Exemplar gehört: Figur, Ding oder `x:<nr>`; leer bei Welt, Gebiet und Spielregeln */ readonly self: Ref;
  readonly owner: Owner; /** Kennung des Exemplars */ readonly key: string;
  /** eigener Speicher des Bausteins, bleibt über Schritte erhalten; nur reines JSON */ readonly mem: Record<string, ScriptValue | undefined>;
  /** Eingang beliebiger Art, Objekte bleiben Objekte */ raw(port: string): Data;
  num(port: string): number; text(port: string): string; bool(port: string): boolean; objects(port: string): Ref[]; /** steht dort gar nichts, auch keine Leitung? Anders als ein Verweis, den es hier nicht gibt */ blank(port: string): boolean; actors(port: string): Actor[]; spot(port: string): Spot | null; list(port: string): Data[]; table(port: string): Record<string, Data>;
  /** Schreibt einen Ausgang */ out(port: string, v: Data): void;
  /** Variable dieser Blaupause */ getVar(name: string): Data; setVar(name: string, v: Data): void;
  /** die ganze Blaupause samt Geerbtem, und der übrige Inhalt */ readonly script: Script; readonly content: ScriptsData; /** eingetragene Werte dieses Bausteins, unverändert */ readonly values: Readonly<Record<string, ScriptValue>>;
  /** Beendet, was dieser Baustein noch vorhat; mit `prefix` auch alles, dessen Kennung so weitergeht (ein ganzer Ast) */ cancel(prefix?: string): void; /** … und das alles, was in diesem Exemplar noch wartet */ cancelAll(): void; /** Zeile im Protokoll der Fehlersuche */ note(text: string): void;
  /** Angaben, mit denen das Exemplar gestartet wurde (`startOwner(…, { data })`) */ data(name: string): Data | undefined;
  /** Zustandsautomat: jetziger Zustand und seit wann; `setState` wechselt im nächsten Schritt */ stateOf(machine: string): { s: string; t: number } | undefined; setState(machine: string, state: string): void;
  /** Setzt den Ablauf nach so vielen Sekunden an diesem Ausgang fort */ later(seconds: number, port: string): void;
  /** Der Baustein arbeitet ab jetzt über mehrere Schritte; `step` bekommt `job` in jedem Schritt */ begin(job: Record<string, ScriptValue>): void;
  /** Löst ein eigenes Ereignis aus: überall oder nur bei bestimmten Exemplaren */ raise(name: string, o?: { to?: readonly Ref[]; out?: Outs }): void;
  /** Ausgänge des Ereignisses, mit dem dieser Ablauf begann */ event(): Outs; /** Führt von oder zu diesem Anschluss eine Leitung? */ wired(port: string): boolean; /** Setzt den Ablauf an diesem Ausgang mit eigenen Werten fort, auch mehrmals */ send(port: string, out: Outs): void;
  /** Kennung für Antworten eines Gesprächs */ reply(): { s: string; n: string; by: Ref; o?: object };
}
/** Was als Nächstes läuft: Ausgänge der Reihe nach. `$again` ruft den Baustein selbst noch einmal auf, nachdem alles davor fertig ist. */ export type Follow = string | readonly string[] | void;
/** Auslöser eines Ereignisses, auf Wunsch mit eigenen Ausgängen: Fallen drei Gegner zugleich, hat jeder Ablauf seinen Ort */ export type Hit = Ref | { by: Ref; out: Outs };
export interface EventCtx { w: World; events: readonly SimEvent[]; mem: Record<string, ScriptValue | undefined>; dt: number; run: Run }
/** Woraus sich veränderliche Anschlüsse ergeben */ export interface PortCtx { script: Script; data: ScriptsData; /** Funktion, in deren Innerem der Baustein steht */ fn?: ScriptFn }
export interface Ports { in: Port[]; out: Port[]; title?: string; hint?: string }

export interface NodeDef {
  type: string; title: string; group: Group; hint: string; /** weitere Suchwörter */ words?: string; in: Port[]; out: Port[];
  /** Der Baustein als Satz; `{anschluss}` steht für den Wert: „Öffne {gate}“ */ say?: string;
  /** Ein Beispiel aus dem Alltag, steht in der Hilfe */ example?: string;
  /** Nur für diese Besitzer angeboten; fehlt = überall */ owners?: readonly OwnerKindId[];
  /** Anschlüsse, die von den eingetragenen Werten abhängen (eigene Funktionen, Zeitleisten) */ ports?(n: Pick<ScriptNode, 'type' | 'values'>, c: PortCtx): Ports;
  /** Ereignis, das andere mit `signal()` auslösen. `when` wird dann nicht gefragt; `match` entscheidet, ob es gemeint ist. */ signal?: true; match?(r: Run, out: Outs): boolean;
  /** Ereignis: Auslöser, für die der Ablauf jetzt beginnt */ when?(c: EventCtx): Hit[];
  /** Baustein im Ablauf; `again` = zum wiederholten Mal über `$again` */ run?(r: Run, again: boolean, port: string): Follow;
  /** Arbeit über mehrere Schritte; ein Ausgang beendet sie, mit `+` davor läuft sie weiter */ step?(r: Run, job: Record<string, ScriptValue>, dt: number): Follow;
  /** reiner Wert, bei Bedarf gerechnet */ value?(r: Run, port: string): Data; /** ergibt jedes Mal etwas anderes: Die Fehlersuche liest nur den letzten Wert */ random?: boolean;
}
export interface ListItem { id: string; name: string; group?: string; note?: string }
/** Auswahlliste eines Pakets. Der Editor bietet sie an, die Prüfung verlangt, dass der Wert darin steht. */
export interface ListDef { id: string; /** steht in anderen Abschnitten des Projekts: Geprüft wird dort, wo das ganze Projekt bekannt ist (./links) */ foreign?: true; items(c: { registry: typeof registry; script: Script; data: ScriptsData; sections: Readonly<Record<string, unknown>> }): readonly ListItem[] }
/** Was eine Datei unter `./nodes/` als Standardexport liefert */
export interface NodePack { /** Stelle in der Auswahl; der Kern steht vorn */ order?: number; nodes: readonly NodeDef[]; lists?: readonly ListDef[]; groups?: Readonly<Record<string, string>> }

// ---------------------------------------------------------------- Anschlüsse
export const flow = (id: string, label = ''): Port => ({ id, label, type: 'flow' });
export const IN = flow('in'), OUT = flow('out');
export const num = (id: string, label: string, value: number, more: Partial<Port> = {}): Port => ({ id, label, type: 'number', value, ...more });
export const text = (id: string, label: string, value = '', more: Partial<Port> = {}): Port => ({ id, label, type: 'text', value, ...more });
export const yes = (id: string, label: string, value = false, more: Partial<Port> = {}): Port => ({ id, label, type: 'bool', value, ...more });
export const who = (id = 'who', label = 'Wen', value = 'trigger'): Port => ({ id, label, type: 'object', value });
export const where = (id = 'at', label = 'Wo', value = 'trigger'): Port => ({ id, label, type: 'place', value });
export const any = (id: string, label: string, value: ScriptValue = 0): Port => ({ id, label, type: 'any', value });
export const color = (id: string, label: string, value = '#f2c766'): Port => ({ id, label, type: 'color', value });
export const listIn = (id: string, label: string): Port => ({ id, label, type: 'list', value: '' });
export const tableIn = (id: string, label: string): Port => ({ id, label, type: 'table', value: '' });
export const seconds = (id: string, label: string, value: number, more: Partial<Port> = {}): Port => num(id, label, value, { min: 0, max: 3600, step: 0.1, unit: 's', ...more });
export const pick = (id: string, label: string, value: string, options: Port['options']): Port => ({ id, label, type: 'text', value, options });
/** Ausgang */ export const gives = (id: string, label: string, type: PortType): Port => ({ id, label, type });
export const CAUSER: Port = gives('who', 'Auslöser', 'object');

// ---------------------------------------------------------------- Umrechnen
export const isTable = (v: Data | undefined): v is Record<string, Data> => typeof v === 'object' && !Array.isArray(v);
export const toNumber = (v: Data | undefined): number => (typeof v === 'number' ? v : typeof v === 'boolean' ? (v ? 1 : 0) : Array.isArray(v) ? v.length : isTable(v) ? Object.keys(v).length : v !== undefined && v !== '' && Number.isFinite(Number(v)) ? Number(v) : 0);
export const toBool = (v: Data | undefined): boolean => (Array.isArray(v) ? v.length > 0 : typeof v === 'string' ? !['', '0', 'false', 'nein', 'falsch', 'aus'].includes(v.trim().toLowerCase()) : isTable(v) ? Object.keys(v).length > 0 : !!v);
/** Verweis auf etwas in der Welt: Wesen, Ding, Tor oder Exemplar */ export const isRef = (v: unknown): v is Ref => typeof v === 'string' && /^[atgx]:\d+$/.test(v);
/** Höchstlänge eines gerechneten Texts */ export const LONGEST_TEXT = 2000;
export const toText = (w: World, v: Data | undefined): string => {
  if (typeof v === 'number') return String(Math.round(v * 100) / 100).replace('.', ',');
  if (typeof v === 'boolean') return v ? 'ja' : 'nein';
  if (Array.isArray(v)) return v.map((x) => (isRef(x) ? nameOfRef(w, x) : toText(w, x))).join(', ').slice(0, LONGEST_TEXT);
  if (isTable(v)) return Object.entries(v).map(([k, x]) => `${k}: ${toText(w, x)}`).join(', ').slice(0, LONGEST_TEXT);
  return isRef(v) ? nameOfRef(w, v) : v ?? '';
};
export const refOf = (a: { id: number }): Ref => `a:${a.id}`;
/** Ohne eigenen Auslöser steht der erste Spieler dafür */ export const firstPlayer = (w: World): Ref => (w.players[0] ? refOf(w.players[0]) : '');
export const spotText = (x: number, z: number): string => `@${Math.round(x * 100) / 100},${Math.round(z * 100) / 100}`;
/** Ereignisse des Spiels einer Art */ export const of = <T extends SimEvent['type']>(c: EventCtx, type: T) => c.events.filter((e): e is Extract<SimEvent, { type: T }> => e.type === type);
/** Belohnungen, Anzeigen und Texte gelten immer Spielern */ export const heroes = (r: Run, port = 'who') => r.actors(port).filter((a) => a.kind === 'player');
