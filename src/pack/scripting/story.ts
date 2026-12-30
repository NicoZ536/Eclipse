import type { Script, ScriptNode, ScriptValue, ScriptVar, ScriptWire } from '../shape/scripts';
import { type Cond, type Deed, GOALS, type Quest, type StoryData, type Talk, type Way } from '../shape/story';

/**
 * Übersetzt Gespräche und Aufträge in ein visuelles Skript je Gebiet. So laufen sie mit demselben Läufer, in der Gruppe auf dem Spielserver, und eigene Skripte hören dieselben Signale.
 * Der Stand eines Auftrags ist eine Variable: leer, die Kennung des Schritts, `done` oder `failed`. Während die Folgen eines Wegs laufen, steht dort `…`; so zählt nichts doppelt.
 */
export const SCRIPT = 'story_', BUSY = '…';
export const questVar = (q: string) => `q:${q}`, flagVar = (f: string) => `f:${f}`, countVar = (q: string, s: string, w: number) => `n:${q}:${s}:${w}`;
/** Signal, mit dem ein Auftrag beginnt oder zu einem Schritt springt; auch der Editor nutzt es zum Ausprobieren */ export const jump = (q: string, to: string) => `auftrag>${q}>${to}`;
export const begin = (t: string) => `gespräch>${t}`;
const done = (q: string, s: string, w: number) => `weg>${q}>${s}>${w}`, ENDS = ['done', 'failed'];

interface End { n: string; p: string }
class Build {
  readonly nodes: ScriptNode[] = []; readonly wires: ScriptWire[] = [];
  add(type: string, values: Record<string, ScriptValue> = {}): string { const id = `k${this.nodes.length}`; this.nodes.push({ id, type, x: 0, y: 0, values }); return id; }
  wire(a: string, ap: string, b: string, bp = 'in') { this.wires.push({ a, ap, b, bp }); }
  /** hängt einen Baustein an ein Ende und gibt das neue Ende zurück */ after(e: End, type: string, values: Record<string, ScriptValue> = {}, out = 'out'): End { const n = this.add(type, values); this.wire(e.n, e.p, n); return { n, p: out }; }
  /** Vergleich einer Variable mit einem festen Wert */ is(name: string, b: ScriptValue, op = 'eq'): End { const v = this.add('getvar', { name }), c = this.add('compare', { op, b }); this.wire(v, 'v', c, 'a'); return { n: c, p: 'v' }; }
  both(type: 'and' | 'or', a: End, b: End): End { const n = this.add(type); this.wire(a.n, a.p, n, 'a'); this.wire(b.n, b.p, n, 'b'); return { n, p: 'v' }; }
  /** geht nur weiter, wenn die Bedingung stimmt */ when(e: End, c: End): { yes: End; no: End } { const n = this.add('if'); this.wire(e.n, e.p, n); this.wire(c.n, c.p, n, 'cond'); return { yes: { n, p: 'yes' }, no: { n, p: 'no' } }; }
  cond(c: Cond): End {
    if (c.of === 'flag') return this.is(flagVar(c.id), c.is === 'on'); const v = questVar(c.id); if (c.is === 'none') return this.is(v, ''); if (c.is !== 'active') return this.is(v, c.is);
    return this.both('and', this.is(v, '', 'ne'), this.both('and', this.is(v, 'done', 'ne'), this.is(v, 'failed', 'ne')));
  }
  deeds(e: End, l: readonly Deed[]): End { for (const d of l) e = this.deed(e, d); return e; }
  private deed(e: End, { kind, p }: Deed): End {
    switch (kind) {
      /* Der Sprung gilt erst im nächsten Schritt; danach sehen Antworten und Zeilen schon den neuen Stand */
      case 'quest': return p.id ? this.after(this.after(e, 'raise', { name: jump(String(p.id), String(p.to)) }), 'delay', { s: 0.05 }) : e; case 'flag': return p.id ? this.after(e, 'setvar', { name: flagVar(String(p.id)), v: p.v === 'on' }) : e;
      case 'give': return this.after(e, 'give', { who: 'players', what: p.what!, n: p.n! }); case 'xp': return this.after(e, 'xp', { who: 'players', n: p.n! }); case 'item': return this.after(e, 'item', { who: 'players', rarity: p.rarity! }); case 'heal': return this.after(e, 'heal', { who: 'players', amount: p.n!, share: true }); case 'boon': return this.after(e, 'boon', { who: 'players' });
      case 'foes': return this.after(e, 'spawn', { foe: p.foe!, n: p.n!, at: p.at || 'trigger', spread: 4 }); case 'gate': return this.after(e, 'gate', { gate: p.gate!, how: p.how! }); case 'scene': return this.after(e, 'scene', { what: p.what! });
      case 'hint': return this.after(e, 'hint', { text: p.text! }); case 'film': return this.after(e, 'film', { film: p.film! }); case 'sound': return this.after(e, 'sound', { name: p.name! }); case 'signal': return this.after(e, 'raise', { name: p.name! });
    }
  }
}
/** Erfüllt ein Ziel das benutzte Objekt? Ein Objekt, das es hier nicht gibt, passt auf nichts. */
const usedIs = (b: Build, ev: string, thing: string): End => { const o = b.add('object', { who: thing }), c = b.add('compare', { op: 'eq' }), there = b.add('compare', { op: 'ne', b: '' }); b.wire(ev, 'thing', c, 'a'); b.wire(o, 'v', c, 'b'); b.wire(o, 'v', there, 'a'); return b.both('and', { n: c, p: 'v' }, { n: there, p: 'v' }); };

export function compile(data: Readonly<StoryData>, region: string): Script | null {
  const here = (x: { on: boolean; region: string }) => x.on && (!x.region || x.region === region), quests = Object.entries(data.quests).filter(([, q]) => here(q) && q.steps.length), talks = Object.entries(data.talks).filter(([, t]) => here(t) && t.lines.length); if (!quests.length && !talks.length) return null;
  const b = new Build(), vars: ScriptVar[] = [], hears = new Map<string, End[]>();
  // Auch Aufträge anderer Gebiete haben einen Stand: Gespräche dürfen danach fragen.
  for (const id of Object.keys(data.quests)) vars.push({ name: questVar(id), type: 'text', value: '' }); for (const id of Object.keys(data.flags)) vars.push({ name: flagVar(id), type: 'bool', value: false });

  for (const [id, q] of quests) quest(b, id, q, vars, hears);
  // Ein Takt für alle Orte, die jemand erreichen soll, und zum Auffrischen der Auftragszeilen (wer später dazukommt, sieht sie dann auch)
  for (const [id, t] of talks) talk(b, id, t, hears.get(id) ?? []);
  return { id: SCRIPT + region, name: 'Gespräche und Aufträge', on: true, scope: { region }, nodes: b.nodes, wires: b.wires, vars, places: [], frames: [] };
}

function quest(b: Build, id: string, q: Quest, vars: ScriptVar[], hears: Map<string, End[]>): void {
  const v = questVar(id), line = { id, title: q.name }, counted = (w: Way) => w.n > 1 && GOALS[w.kind].many;
  /** Zeile im Bild, solange der Schritt gilt */ const shown = new Map(q.steps.map((s) => { const first = s.ways.findIndex(counted), n = b.add('if'), c = b.is(v, s.id), t = b.add('task', { ...line, text: s.text, state: 'open', need: first < 0 ? 0 : s.ways[first]!.n }); b.wire(c.n, c.p, n, 'cond'); b.wire(n, 'yes', t); if (first >= 0) { const g = b.add('getvar', { name: countVar(id, s.id, first) }); b.wire(g, 'v', t, 'have'); } return [s.id, n]; }));
  /** Ankunft in einem Schritt oder am Ende */ const arrive = new Map<string, string>();
  for (const s of q.steps) { const n = b.add('setvar', { name: v, v: s.id }); let e: End = { n, p: 'out' }; s.ways.forEach((w, i) => { if (counted(w)) { const name = countVar(id, s.id, i); vars.push({ name, type: 'number', value: 0 }); e = b.after(e, 'setvar', { name, v: 0 }); } }); b.wire(e.n, e.p, shown.get(s.id)!); arrive.set(s.id, n); }
  { const n = b.add('setvar', { name: v, v: 'done' }); let e: End = { n, p: 'out' }; e = b.after(e, 'task', { ...line, text: 'Erfüllt', state: 'done' }); e = b.after(e, 'hint', { who: 'players', text: `Auftrag erfüllt: ${q.name}`, tone: 'epic' }); b.deeds(e, q.reward); arrive.set('done', n); }
  { const n = b.add('setvar', { name: v, v: 'failed' }); let e: End = { n, p: 'out' }; e = b.after(e, 'task', { ...line, text: 'Gescheitert', state: 'failed' }); b.after(e, 'hint', { who: 'players', text: `Auftrag gescheitert: ${q.name}`, tone: 'bad' }); arrive.set('failed', n); }
  // Beginn, nur einmal je Lauf
  const news = b.add('hint', { who: 'players', text: `Neuer Auftrag: ${q.name}`, tone: 'good' }), first = arrive.get(q.steps[0]!.id)!; b.wire(news, 'out', first); const start = b.when({ n: b.add('custom', { name: jump(id, 'start') }), p: 'out' }, b.is(v, '')); b.wire(start.yes.n, start.yes.p, news); if (q.auto) b.wire(b.add('start'), 'out', start.yes.n);
  // Sprung aus einem Gespräch: Auch wer noch nicht begonnen hat, bekommt den Auftrag damit
  for (const to of [...q.steps.map((s) => s.id), ...ENDS]) { const open = b.when({ n: b.add('custom', { name: jump(id, to) }), p: 'out' }, b.both('and', b.is(v, 'done', 'ne'), b.is(v, 'failed', 'ne'))), fresh = ENDS.includes(to) ? null : b.when(open.yes, b.is(v, '')); if (fresh) { const h = b.after(fresh.yes, 'hint', { who: 'players', text: `Neuer Auftrag: ${q.name}`, tone: 'good' }); b.wire(h.n, h.p, arrive.get(to)!); b.wire(fresh.no.n, fresh.no.p, arrive.get(to)!); } else b.wire(open.yes.n, open.yes.p, arrive.get(to)!); }
  const tick = b.add('timer', { after: 0.25, repeat: true }), slow = b.add('timer', { after: 4, repeat: true }); for (const n of shown.values()) b.wire(slow, 'out', n);
  for (const s of q.steps) s.ways.forEach((w, i) => {
    // Vollzug: Stand sperren, Folgen, weiter
    const act = b.when({ n: b.add('custom', { name: done(id, s.id, i) }), p: 'out' }, b.is(v, s.id)), e = b.deeds(b.after(act.yes, 'setvar', { name: v, v: BUSY }), w.deeds), to = arrive.get(w.to); if (to) b.wire(e.n, e.p, to);
    if (w.kind === 'talk') { const l = hears.get(w.what) ?? []; l.push({ n: act.yes.n, p: 'in' }); hears.set(w.what, l); return; }
    const active = b.is(v, s.id); let from: End;
    switch (w.kind) {
      case 'kill': from = b.when({ n: b.add('killed', { foe: w.what }), p: 'out' }, active).yes; break; case 'clear': from = b.when({ n: b.add('cleared'), p: 'out' }, active).yes; break; case 'signal': from = b.when({ n: b.add('custom', { name: w.what }), p: 'out' }, active).yes; break;
      case 'use': { const ev = b.add('used', { thing: w.what }); from = b.when({ n: ev, p: 'out' }, b.both('and', active, usedIs(b, ev, w.what))).yes; break; }
      case 'reach': from = b.when({ n: tick, p: 'out' }, b.both('and', active, { n: b.add('inside', { who: 'players', zone: w.what }), p: 'v' })).yes; break;
    }
    if (counted(w)) { const name = countVar(id, s.id, i), up = b.after(from, 'addvar', { name, by: 1 }), full = b.when(up, b.is(name, w.n, 'ge')); b.wire(full.no.n, full.no.p, shown.get(s.id)!); from = full.yes; }
    b.after(from, 'raise', { name: done(id, s.id, i) });
  });
}

function talk(b: Build, id: string, t: Talk, goals: readonly End[]): void {
  let e: End; const own = b.add('custom', { name: begin(id) }), enter: End[] = [{ n: own, p: 'out' }];
  switch (t.start) {
    case 'use': { const ev = b.add('used', { thing: t.at }); enter.push(b.when({ n: ev, p: 'out' }, usedIs(b, ev, t.at)).yes); break; }
    case 'reach': enter.push({ n: b.add('enter', { zone: t.at, kind: 'players', once: false }), p: 'out' }); break; case 'signal': if (t.at) enter.push({ n: b.add('custom', { name: t.at }), p: 'out' }); break; case 'start': enter.push(b.after({ n: b.add('start'), p: 'out' }, 'delay', { s: 1.5 })); break;
  }
  const gate = t.once ? b.add('once') : b.add('sequence'), out = t.once ? 'out' : 'a'; for (const x of enter) b.wire(x.n, x.p, gate); e = { n: gate, p: out };
  // Wer mit jemandem sprechen soll, hat das hiermit getan. Alles in diesem Augenblick, damit die erste Zeile den neuen Stand schon kennt.
  for (const g of goals) b.wire(e.n, e.p, g.n);
  const lines = new Map(t.lines.map((l) => [l.id, b.add('say', { who: 'trigger', single: true, title: l.speaker || t.name, face: l.face ?? '', text: l.text, a: '', b: '', c: '' })]));
  for (const f of t.first) { const w = b.when(e, b.cond(f.when)), n = lines.get(f.to); if (n) b.wire(w.yes.n, w.yes.p, n); e = w.no; } b.wire(e.n, e.p, lines.get(t.lines[0]!.id)!);
  for (const l of t.lines) {
    const n = lines.get(l.id)!, node = b.nodes.find((x) => x.id === n)!; if (!l.answers.length) node.values!.a = 'Weiter';
    l.answers.slice(0, 3).forEach((a, i) => { const port = 'abc'[i]!; if (a.when) { const s = b.add('select', { a: a.text, b: '' }), c = b.cond(a.when); b.wire(c.n, c.p, s, 'cond'); b.wire(s, 'v', n, port); } else node.values![port] = a.text; const end = b.deeds({ n, p: port }, a.deeds), to = a.to && lines.get(a.to); if (to) b.wire(end.n, end.p, to); });
  }
}
