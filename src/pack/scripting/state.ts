/**
 * Stand aller Blaupausen einer Welt, reines JSON in `w.mem.skripte`. Damit steht er in jeder gesicherten Lage und reist beim Umzug einer Gruppe mit (./carry).
 */
import type { World } from '../../sim/World';
import type { Data, Script, ScriptsData, ScriptValue } from '../shape/scripts';
import type { Rest } from './rest';

/** Verweis im Lauf: `a:12` Wesen, `t:7` Ding, `g:3` Tor, `x:5` Exemplar einer Blaupause */ export type Ref = string;
/** Ausgänge eines Bausteins */ export type Outs = Record<string, Data>;
/** Was die Bausteine davor in genau diesem Ablauf ergeben haben. So bleibt „Ort“ der des eigenen Gegners, auch wenn drei zugleich fallen oder der Ablauf erst nach einer Pause weitergeht. */ export type Env = Readonly<Record<string, Outs>>;
/** Offener Aufruf: dieser Baustein an diesem Eingang; `via` = Leitung, über die er kam */ export interface Task { n: string; p: string; by: Ref; via?: number; o?: Env }
export interface Later extends Task { t: number }
export interface Job { n: string; by: Ref; d: Record<string, ScriptValue>; o?: Env }
export type Memory = Record<string, ScriptValue | undefined>;
/** Zugestelltes Ereignis: Art des Bausteins, Auslöser, Ausgänge */ export interface Signal { type: string; by: Ref; out: Outs }

/** Stand eines Exemplars. Skripte für Welt und Gebiet haben genau eines, unter ihrer eigenen Kennung. */
export interface ScriptState {
  vars: Record<string, Data>; mem: Record<string, Memory>; out: Record<string, Outs>; stack: Task[]; later: Later[]; jobs: Job[];
  /** angehalten von der Fehlersuche */ halt?: true; /** wegen eines Fehlers aus, samt Grund */ dead?: string; /** Baustein, an dem es scheiterte */ at?: string;
  /** Blaupause, wenn der Schlüssel nicht ihre Kennung ist */ of?: string; /** laufende Nummer, `x:<nr>` */ nr?: number; /** Figur oder Ding, dem es gehört */ self?: Ref;
  /** Angaben des Starts */ data?: Outs; /** Lage eines eigenen Bausteins */ pos?: { x: number; z: number; rot: number }; /** endet, sobald nichts mehr zu tun ist */ once?: true;
  inbox?: Signal[]; /** hat seinen ersten Schritt hinter sich */ begun?: true; /** räumt im nächsten Schritt auf */ ending?: true;
  /** Zustandsautomaten: laufender Zustand und seit wann */ machines?: Record<string, { s: string; t: number }>;
}
/** Kennung eines Dings, Tors oder Wesens, das ein Ort oder Bestandteil in der Welt hinterlassen hat: `skript/ort` → Kennung */ export interface Made { [key: string]: number }
/** Eigenes Ereignis unterwegs. `to`: nur an diese Figuren oder Exemplare */ export interface Raised { name: string; by: Ref; to?: readonly Ref[]; out?: Outs }
/** Spielregeln einer Welt (./rules): Werte, Richtung der Uhr, Kampf aus, zu Ende, wer die Werte schon kennt */ export interface RuleState { vals: Record<string, ScriptValue>; clock: -1 | 0 | 1; peace?: true; over?: true; seen?: number[] }
export interface ScriptWorld {
  /** nur, wenn ein Baustein der Spielregeln lief */ rules?: RuleState;
  state: Record<string, ScriptState>; made: Made; /** eigene Ereignisse, die noch zuzustellen sind */ raised: Raised[]; /** Film, während dem die gemeinsame Welt ruht */ rest?: Rest;
  /** letzte vergebene Nummer */ nr?: number; /** Dinge und Tore, die ein Baustein hinstellte, und solche der Karte, die einer veränderte (Kennungen): Sie ziehen mit um */ built?: number[]; touched?: number[]; /** Exemplare, die sich von selbst ergeben: `skript|besitzer` → Schlüssel */ auto?: Record<string, string>;
  /** Blaupausen, die hier nicht mehr anlaufen, samt Grund */ faults?: Record<string, string>;
  /** Werte, die sich alle Blaupausen teilen */ shared?: Record<string, Data>;
  /** Dauerhaftes Bild (Licht, Wetter, Anzeigen): Wer dazukommt, bekommt es nachgereicht */ stage?: Record<string, { what: string; name: string; data?: Outs; x?: number; z?: number; v?: number; playerId?: number }>; /** wie viele Spieler es schon haben */ shownTo?: number[];
}
/** Merkt sich Hingestelltes und Verändertes für den Umzug */
export function mark(w: World, what: 'built' | 'touched', id: number): void { const l = (stateOf(w)[what] ??= []); if (!l.includes(id) && l.length < 1000) l.push(id); }
export const stateOf = (w: World): ScriptWorld => (w.mem.skripte ??= { state: {}, made: {}, raised: [] } satisfies ScriptWorld) as ScriptWorld;

/** Grenzen des Laufs. Wird eine erreicht, hält nur diese Blaupause an und sagt, warum. */
export const RUN_LIMITS = {
  /** ausgeführte Bausteine je Exemplar und Schritt: Eine Endlosschleife hält das Spiel nicht an */ budget: 3000,
  /** … und zusammen je Schritt; was darüber liegt, kommt im nächsten dran */ total: 30_000,
  /** Tiefe verschachtelter Werte */ depth: 40, /** wartende und arbeitende Abläufe je Exemplar */ later: 500, jobs: 200,
  /** Exemplare je Welt */ instances: 400, /** Einträge je Liste oder Tabelle */ entries: 500, /** Wesen, bis zu denen Blaupausen neue erzeugen */ actors: 60,
  /** Bausteine einer Blaupause, wenn alle Funktionen aufgeklappt sind */ flat: 8000,
} as const;

/** Der Inhalt, der gerade gilt (src/pack/sim/scripts.ts setzt ihn) */
export const live: { data: ScriptsData; scripts: readonly Script[] } = { data: { scripts: [] }, scripts: [] };
export const scriptOf = (key: string, st: ScriptState): Script | undefined => live.scripts.find((s) => s.id === (st.of ?? key));
/** Exemplar zu einem Verweis `x:<nr>` */
export function instanceOf(w: World, r: Ref): { key: string; st: ScriptState } | undefined {
  if (!r.startsWith('x:')) return undefined; const nr = Number(r.slice(2)); for (const [key, st] of Object.entries(stateOf(w).state)) if (st.nr === nr) return { key, st }; return undefined;
}
/** Eigener Baustein zu seiner Kennung */ export const typeScript = (id: string, scripts: readonly Script[] = live.scripts): Script | undefined => scripts.find((s) => s.owner?.kind === 'type' && s.owner.id === id);
/** Die Blaupause und alles, wovon sie erbt, vom Nächsten zum Fernsten. Ein Kreis endet, wo er sich schließt. */
export function lineage(s: Script, scripts: readonly Script[] = live.scripts): Script[] {
  const out = [s]; for (let p = s.extends; p && out.length < 8;) { const up = typeScript(p, scripts); if (!up || out.includes(up)) break; out.push(up); p = up.extends; } return out;
}
export const isType = (s: Script, id: string): boolean => lineage(s).some((x) => x.owner?.kind === 'type' && x.owner.id === id);
/** Alle Exemplare eines eigenen Bausteins, auch die seiner Abkömmlinge */
export function ofType(w: World, id: string): Ref[] {
  return Object.entries(stateOf(w).state).flatMap(([key, st]) => { const s = st.nr && !st.ending ? scriptOf(key, st) : undefined; return s && isType(s, id) ? [`x:${st.nr}`] : []; });
}
