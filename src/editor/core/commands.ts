/** Befehlsregister: eine Liste für Konsole, Befehlssuche, Tastenkürzel und visuelle Skripte. Es führt nur aus, was hier angemeldet ist; Text wird nie als Programm ausgewertet. */
export type ArgType = 'number' | 'integer' | 'string' | 'boolean' | 'json';
export interface ArgDef { name: string; type: ArgType; optional?: boolean; /** erlaubte Werte oder Vorschläge */ options?: readonly string[] | (() => readonly string[]); /** andere Werte als `options` ablehnen */ strict?: boolean; min?: number; max?: number; hint?: string }
export type Value = number | string | boolean | null | Value[] | { [k: string]: Value };
export interface Command { /** wie in der Konsole, etwa `player.teleport` */ id: string; title: string; group: string; args?: readonly ArgDef[]; /** z. B. `Ctrl+D` */ key?: string; /** gilt das Kürzel auch, während das Spiel die Tasten bekommt? */ always?: boolean; when?(): boolean; /** Gilt nur in seinem Werkzeug oder Fenster (`when`): Sein Kürzel geht dann allen übrigen vor und zählt nicht als doppelt belegt. */ local?: boolean; /** verändert oder löscht etwas, das nicht rückgängig zu machen ist */ danger?: boolean; run(...args: never[]): unknown }
export class CommandFault extends Error { constructor(message: string, readonly at = 0) { super(message); this.name = 'CommandFault'; } }

/**
 * Befehle, die eine Aufzeichnung oder Prüfung auslösen darf. Beide kommen auch als fremde Datei: Sie sollen die laufende Szene steuern, aber weder Gespeichertes ersetzen
 * oder löschen noch Dateien ausgeben, Fenster umbauen oder den Editor verlassen. Kurzbefehle prüft die Konsole Zeile für Zeile, darum ist ihr Sammelname hier gesperrt.
 */
const NEVER_FROM_FILE = /^(editor|release|window|settings|layer|help|kurz|tests|save\.(?!(check|compare|list)$)|game\.(new|newScript|export|play|playAll)$|project\.(?!startScene$)|state\.(?!(restore|quickLoad|compare|list|checksum)$)|map\.(?!start$)|recorder\.(?!list$)|assets\.(import|library)$|profiler\.export|console\.(clear|toggleMacro)$)/;
export const safeFromFile = (id: string): boolean => !NEVER_FROM_FILE.test(id);

export class Commands {
  private map = new Map<string, Command>(); /** mitlesen: Konsole, Aufzeichnung */ readonly heard = new Set<(id: string, args: readonly unknown[], result: unknown, error: Error | null) => void>();
  /** Was fehlt, damit der Befehl geht? Setzt der Rahmen, der Szene und Auswahl kennt */ why: (c: Command) => string = () => '';
  add(...list: Command[]): () => void { for (const c of list) { if (!/^[a-z][\w-]*(\.[a-zA-Z][\w-]*)+$/.test(c.id)) throw new Error(`Unzulässiger Befehlsname „${c.id}“`); if (this.map.has(c.id)) throw new Error(`Der Befehl „${c.id}“ ist schon vergeben.`); this.map.set(c.id, c); } return () => { for (const c of list) this.map.delete(c.id); }; }
  /** Nur diese Befehle haben gerade einen Sinn (eigenes Spiel); null = alle. Suche und Kürzel richten sich danach. */ only: ((c: Command) => boolean) | null = null;
  get listed(): Command[] { const { only } = this; return only ? this.all.filter(only) : this.all; }
  get(id: string) { return this.map.get(id); }
  get all(): Command[] { return [...this.map.values()].sort((a, b) => a.id.localeCompare(b.id)); }
  /** Prüft jeden Wert, ehe der Befehl läuft. */
  check(c: Command, args: readonly unknown[]): unknown[] {
    const defs = c.args ?? []; if (args.length > defs.length) throw new CommandFault(`${c.id} nimmt höchstens ${defs.length} Angaben.`);
    return defs.map((d, i) => {
      const v = args[i]; if (v === undefined || v === null) { if (d.optional) return undefined; throw new CommandFault(`${c.id}: „${d.name}“ fehlt.`); } const bad = (what: string) => new CommandFault(`${c.id}: „${d.name}“ ${what}.`);
      if (d.type === 'number' || d.type === 'integer') { if (typeof v !== 'number' || !Number.isFinite(v)) throw bad('muss eine Zahl sein'); if (d.type === 'integer' && !Number.isInteger(v)) throw bad('muss eine ganze Zahl sein'); if (d.min !== undefined && v < d.min) throw bad(`darf nicht kleiner als ${d.min} sein`); if (d.max !== undefined && v > d.max) throw bad(`darf nicht größer als ${d.max} sein`); }
      else if (d.type === 'boolean') { if (typeof v !== 'boolean') throw bad('muss true oder false sein'); } else if (d.type === 'string') { if (typeof v !== 'string') throw bad('muss Text in Anführungszeichen sein'); const o = typeof d.options === 'function' ? d.options() : d.options; if (d.strict && o && !o.includes(v)) throw bad(`kennt „${v}“ nicht`); }
      return v;
    });
  }
  async run(id: string, ...args: unknown[]): Promise<unknown> {
    const c = this.map.get(id); let result: unknown, error: Error | null = null;
    try { if (!c) throw new CommandFault(`Den Befehl „${id}“ gibt es nicht.`); if (c.when && !c.when()) throw new CommandFault(`${c.title} ist gerade nicht möglich.${this.why(c)}`); result = await (c.run as (...a: unknown[]) => unknown)(...this.check(c, args)); return result; }
    catch (e) { error = e instanceof Error ? e : new Error(String(e)); throw error; } finally { for (const f of this.heard) f(id, args, result, error); }
  }
  /** Liest eine Zeile der Form `name(wert, …)` oder `name wert …` und führt sie aus. */
  line(text: string): Promise<unknown> { const { id, args } = parseLine(text); return this.run(id, ...args); }
}

/** Kleiner Leser für Befehlszeilen: Zahlen, Texte, true/false/null, Listen und Objekte. Kein `eval`, keine Ausdrücke. */
export function parseLine(text: string): { id: string; args: Value[] } {
  let i = 0; const s = text.trim().replace(/;\s*$/, ''), fail = (m: string): never => { throw new CommandFault(m, i); }, space = () => { while (/\s/.test(s[i] ?? '')) i++; };
  const m = /^[a-zA-Z][\w.-]*/.exec(s); if (!m) return fail('Hier fehlt ein Befehl.'); const id = m[0]; i = id.length;
  const value = (depth = 0): Value => {
    if (depth > 20) return fail('Zu tief verschachtelt.'); space(); const c = s[i];
    if (c === '"' || c === "'") { let out = ''; i++; for (;;) { const k = s[i++]; if (k === undefined) return fail('Das Anführungszeichen wird nicht geschlossen.'); if (k === c) return out; if (k === '\\') { const e = s[i++]; out += e === 'n' ? '\n' : e === 't' ? '\t' : e ?? ''; } else out += k; } }
    if (c === '[') { const l: Value[] = []; i++; for (;;) { space(); if (s[i] === ']') { i++; return l; } l.push(value(depth + 1)); space(); if (s[i] === ',') i++; else if (s[i] !== ']') return fail('In der Liste fehlt ein Komma oder „]“.'); } }
    if (c === '{') { const o: { [k: string]: Value } = {}; i++; for (;;) { space(); if (s[i] === '}') { i++; return o; } const q = s[i] === '"' || s[i] === "'" ? String(value(depth + 1)) : /^[\w-]+/.exec(s.slice(i))?.[0]; if (!q) return fail('Hier fehlt ein Name.'); if (s[i - 1] !== '"' && s[i - 1] !== "'") i += q.length; space(); if (s[i] !== ':') return fail('Hier fehlt „:“.'); i++; if (q === '__proto__') return fail('Unzulässiger Name.'); o[q] = value(depth + 1); space(); if (s[i] === ',') i++; else if (s[i] !== '}') return fail('Im Objekt fehlt ein Komma oder „}“.'); } }
    const w = /^[^\s,()[\]{}]+/.exec(s.slice(i))?.[0]; if (!w) return fail('Hier fehlt ein Wert.'); i += w.length;
    if (/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(w)) return Number(w); if (w === 'true') return true; if (w === 'false') return false; if (w === 'null') return null; return w;
  };
  const args: Value[] = []; space();
  if (s[i] === '(') { i++; for (;;) { space(); if (s[i] === ')') { i++; break; } if (i >= s.length) return fail('Hier fehlt „)“.'); args.push(value()); space(); if (s[i] === ',') i++; else if (s[i] !== ')') return fail('Hier fehlt ein Komma oder „)“.'); } space(); if (i < s.length) return fail('Nach „)“ steht noch etwas.'); }
  else while (i < s.length) { args.push(value()); space(); if (s[i] === ',') i++; space(); }
  return { id, args };
}
