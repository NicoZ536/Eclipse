import { type Command, CommandFault, parseLine, type Value } from '../../core/commands';
import type { Logs } from '../../core/logs';
import type { Ctx, LogLine } from '../../core/module';
import { fillIn, lineOf, nearest, splitCommands } from './lines';
import { Memory, type Shortcut } from './memory';

/** Eine Zeile der Konsole: Meldung, eigene Eingabe oder deren Ergebnis */
export interface Row {
  id: number; at: number; kind: 'log' | 'in' | 'out' | 'menu'; level: LogLine['level']; text: string; from: string; count: number;
  /** Ergebnis oder Einzelheiten; `has` unterscheidet „kein Ergebnis“ von `undefined` */ value?: unknown; has?: boolean; stack?: string; /** ähnliche Befehle nach einem Tippfehler */ hints?: string[];
}
const MOST = 3000;
/** Wörter ohne Punkt, die jeder erwartet */
const WORDS: Record<string, string> = { help: 'console.help', hilfe: 'console.help', '?': 'console.help', clear: 'console.clear', cls: 'console.clear', leeren: 'console.clear' };

/** Führt Eingaben aus und sammelt, was die Konsole zeigt. Läuft auch, wenn das Fenster zu ist. */
export class Shell {
  rows: Row[] = []; readonly memory: Memory; readonly changed = new Set<(all: boolean) => void>();
  private nr = 0; private byLine = new WeakMap<LogLine, Row>(); private own = 0; private offs = new Map<string, () => void>();
  /** Aufnahme eines Makros aus allem, was gerade geschieht */ tape: string[] | null = null;

  constructor(readonly ctx: Ctx) {
    let store: Storage | null = null; try { store = localStorage; } catch { /* gesperrt */ }
    this.memory = new Memory(store);
    for (const l of ctx.logs.lines) this.take(l);
    ctx.logs.on((l) => { if (l) this.take(l); else { this.rows = this.rows.filter((r) => r.kind !== 'log'); this.tell(true); } });
    ctx.commands.heard.add((id, args, _r, error) => {
      if (error || id.startsWith('console.')) return;
      const line = lineOf(id, args);
      if (this.tape && !id.startsWith('kurz.')) { this.tape.push(line); this.tell(false); }
      if (!this.own) this.push({ kind: 'menu', level: 'info', text: line, from: 'Bedienung' });
    });
    this.register();
  }

  private tell(all: boolean) { for (const f of this.changed) f(all); }
  push(r: Partial<Row> & Pick<Row, 'kind' | 'level' | 'text' | 'from'>): Row {
    const row: Row = { id: ++this.nr, at: Date.now(), count: 1, ...r };
    this.rows.push(row); if (this.rows.length > MOST) this.rows.splice(0, this.rows.length - MOST);
    this.tell(false); return row;
  }
  private take(l: LogLine) {
    const have = this.byLine.get(l);
    if (have) { have.count = l.count; have.at = l.at; this.tell(false); return; }
    const d = l.detail as { stack?: string } | string | undefined, stack = typeof d === 'string' && /\n\s*at |@/.test(d) ? d : typeof d === 'object' && typeof d?.stack === 'string' ? d.stack : undefined;
    this.byLine.set(l, this.push({ kind: 'log', level: l.level, text: l.text, from: l.from, at: l.at, count: l.count, stack, ...(d !== undefined && !stack ? { value: d, has: true } : {}) }));
  }
  /** Meldung mit eigener Herkunft, ohne Hinweisfenster */
  log(level: LogLine['level'], text: string, from: string, detail?: unknown) { (this.ctx.logs as Logs).add(level, text, from, detail); }
  clear() { this.rows = []; this.ctx.logs.clear(); this.tell(true); }

  /** Führt eine Eingabe aus, bei mehreren Befehlen der Reihe nach; der erste Fehler hält an. */
  async enter(text: string): Promise<boolean> {
    this.memory.add(text);
    for (const p of splitCommands(text)) {
      this.push({ kind: 'in', level: 'info', text: p.text, from: 'Eingabe' });
      this.own++;
      try { const v = await this.run(p.text); this.push({ kind: 'out', level: 'info', text: '', from: 'Eingabe', value: v, has: v !== undefined }); }
      catch (e) { this.fail(e, p.text); return false; }
      finally { this.own--; }
    }
    return true;
  }
  private fail(e: unknown, line: string) {
    const x = e as Error, word = /^[^\s(]+/.exec(line)?.[0] ?? '', lost = !this.ctx.commands.get(word) && !WORDS[word] && !this.memory.find(word);
    const at = x instanceof CommandFault && x.at ? `\n${line}\n${' '.repeat(x.at)}↑` : '';
    this.push({ kind: 'out', level: 'error', from: 'Eingabe', text: `${x?.message ?? String(e)}${at}`, stack: x instanceof CommandFault ? undefined : x?.stack, hints: lost ? nearest(word, [...this.ctx.commands.all.map((c) => c.id), ...this.memory.shortcuts.map((s) => s.name)]) : undefined });
  }
  /** Führt eine einzelne Zeile aus: Befehl, Kurzbefehl oder Wort. `@` steht für das gewählte Objekt. */
  async run(line: string, depth = 0, /** nur diese Befehle, auch innerhalb von Kurzbefehlen */ may?: (id: string) => boolean): Promise<unknown> {
    if (depth > 8) throw new Error('Kurzbefehle rufen sich gegenseitig auf.');
    const first = /^[^\s(]+/.exec(line)?.[0] ?? '', cut = this.memory.find(first);
    if (cut) {
      const { args } = parseLine(`x.y${line.slice(first.length)}`); let last: unknown;
      for (const p of splitCommands(fillIn(cut.text, this.resolve(args)))) last = await this.run(p.text, depth + 1, may);
      return last;
    }
    const { id, args } = parseLine((WORDS[first] ?? first) + line.slice(first.length));
    if (may && !may(id)) throw new CommandFault(`„${id}“ ist hier gesperrt: Der Befehl greift über die laufende Szene hinaus. Führe ihn selbst in der Konsole aus.`);
    const c = this.ctx.commands.get(id);
    return this.ctx.commands.run(id, ...this.resolve(args, c));
  }
  private resolve(args: Value[], c?: Command): Value[] {
    return args.map((v, i) => {
      if (v !== '@') return v;
      const ref = this.ctx.selection.main; if (!ref) throw new Error('„@“ steht für das gewählte Objekt, aber es ist keines gewählt.');
      const type = c?.args?.[i]?.type; return type === 'integer' || type === 'number' ? Number(ref.slice(ref.indexOf(':') + 1)) : ref;
    });
  }

  // ---- Kurzbefehle sind zugleich echte Befehle (`kurz.<name>`), damit Suche, Menü und Tasten sie kennen.
  private register() {
    for (const f of this.offs.values()) f(); this.offs.clear();
    for (const s of this.memory.shortcuts) {
      const id = `kurz.${s.name.replace(/ä/gi, 'ae').replace(/ö/gi, 'oe').replace(/ü/gi, 'ue').replace(/ß/g, 'ss')}`; if (this.ctx.commands.get(id)) continue;
      const open = /\$([1-9]|\*)/.test(s.text);
      this.offs.set(s.name, this.ctx.commands.add({ id, title: `Kurzbefehl „${s.name}“`, group: 'Kurzbefehle', key: s.key, always: true, args: open ? [{ name: 'angaben', type: 'json', hint: 'Liste der Angaben, etwa [1, 2]' }] : [], run: (a?: unknown) => this.run([s.name, ...(Array.isArray(a) ? a.map((v) => JSON.stringify(v)) : [])].join(' ')) }));
    }
    this.tell(true);
  }
  saveShortcut(s: Shortcut, was?: string) {
    if (WORDS[s.name.toLowerCase()]) throw new Error(`„${s.name}“ gehört schon zur Konsole.`);
    this.memory.put(s, was); this.register();
  }
  dropShortcut(name: string) { this.memory.drop(name); this.register(); }
}
const shells = new WeakMap<Ctx, Shell>();
/** Die eine Konsole dieses Editors, auch für andere Module (Prüfungen führen Zeilen aus) */
export function shellOf(ctx: Ctx): Shell { let s = shells.get(ctx); if (!s) shells.set(ctx, (s = new Shell(ctx))); return s; }
