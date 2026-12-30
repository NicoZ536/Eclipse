import type { GameCommand, LevelMap, PlayerInput } from '../../../../contracts/sim';
import { World } from '../../../../sim/World';
import { putSim, quickSum, takeSim, type SimPack, type SimSnap } from './sim';

/** Eingabe als Zahlenliste, kurz genug für viele Tausend Schritte */
type Keys = [seq: number, mx: number, mz: number, aimX: number, aimZ: number, buttons: number, targetId: number];
/** `[n, Spieler, Eingabe]` = n Schritte mit dieser Eingabe · `c` Befehl · `p` Eingriff von außen: ab hier gilt dieser Stand */
export type Mark = { n: number; i: [number, Keys][] } | { c: [number, GameCommand] } | { p: SimPack };
/** Aufzeichnung seit einem Stand ohne offene Abläufe: Von dort gespielt, entsteht jede Funktion der Welt von selbst wieder. */
export interface Trace { base: SimPack; marks: Mark[]; ticks: number }

const keysOf = (i: PlayerInput): Keys => [i.seq, i.mx, i.mz, i.aimX, i.aimZ, i.buttons, i.targetId];
export const inputOf = (k: Keys): PlayerInput => ({ seq: k[0], mx: k[1], mz: k[2], aimX: k[3], aimZ: k[4], buttons: k[5], targetId: k[6] });
const equal = (a: [number, Keys][], b: [number, Keys][]) => a.length === b.length && a.every(([id, k], n) => b[n]![0] === id && k.every((v, j) => Object.is(v, b[n]![1][j])));
const bare = ({ graph, nav }: SimSnap): SimPack => ({ graph, nav });

/** So oft (in Schritten) sucht der Mitschnitt nach einem neuen, kürzeren Anfang */ const RENEW = 900;
/** Länger lässt sich kein Stand mehr zügig nachspielen; danach beginnt der Mitschnitt neu, sobald es geht */ export const TRACE_MAX = 54_000;

/**
 * Schreibt mit, was seit dem letzten Stand ohne offene Abläufe geschah. Nur damit lassen sich Stände mitten im Kampf auch nach einem Neuladen laden: Funktionen
 * selbst kann niemand speichern. Kostet je Schritt eine schnelle Prüfzahl; der Anfang erneuert sich in ruhigen Momenten von selbst.
 */
export class Recorder {
  private trace: Trace | null = null; private seal = 0; private known = false; private since = 0; private looked = false; private jumped = false;
  /** Der ganze Stand vor diesem Schritt, sofern seit dem vorigen jemand von außen eingegriffen hat. Die Aufzeichnung nimmt ihn mit auf. */ patch: SimPack | null = null;
  constructor(readonly world: World) { this.begin(); }
  /** Neuer Anfang, wenn der Stand vollständig aufschreibbar ist */
  private begin(): boolean { const s = takeSim(this.world); this.since = 0; if (s.loose.length && this.world.state.tick) { /* Offene Abläufe entstehen nur beim Bau der Welt von selbst wieder */ return false; } this.trace = { base: bare(s), marks: [], ticks: 0 }; this.settle(); return true; }
  private settle() { this.seal = quickSum(this.world); this.known = true; }
  /** Etwas hat die Welt von außen verändert, auch wenn man es an den üblichen Werten nicht sieht. */ touched() { this.known = false; }
  /** Wurde seit dem letzten Schritt eingegriffen, gehört der ganze Stand in den Mitschnitt. */
  private check() { const t = this.trace; if (!t || (this.known && quickSum(this.world) === this.seal)) return; if (!t.marks.length || !this.begin()) { const p = bare(takeSim(this.world)); if (t.marks.length) { const last = t.marks[t.marks.length - 1]!; if ('p' in last) last.p = p; else t.marks.push({ p }); } else t.base = p; } this.settle(); }
  /** Hat seit dem letzten Schritt jemand eingegriffen? Läuft als Erstes, noch vor den dauerhaften Eingriffen (`Live.before`), denn die wiederholen sich beim Nachspielen von selbst. */
  observe() { if (this.looked) return; this.looked = true; this.patch = this.jumped || !this.known || quickSum(this.world) !== this.seal ? bare(takeSim(this.world)) : null; this.jumped = false; }
  /** Vor jedem Schritt */
  before() {
    this.observe();
    this.check(); const t = this.trace; if (!t) return; if (++this.since >= RENEW && this.calm() && this.begin()) return this.note(this.trace!); if (t.ticks > TRACE_MAX) { this.trace = null; return; } this.note(t);
  }
  private note(t: Trace) { const i = [...this.world.inputs].map(([id, k]): [number, Keys] => [id, keysOf(k)]), last = t.marks[t.marks.length - 1]; if (last && 'n' in last && equal(last.i, i)) last.n++; else t.marks.push({ n: 1, i }); t.ticks++; }
  /** Nach jedem Schritt */
  after() { this.looked = false; if (this.trace) this.settle(); else { this.seal = quickSum(this.world); this.known = true; }
    if (this.trace) return; if (++this.since >= RENEW && this.calm()) this.begin(); }
  /** Umgibt einen Befehl des Spielers. */
  command(id: number, c: GameCommand, run: () => void) { this.check(); this.trace?.marks.push({ c: [id, structuredClone(c)] }); run(); if (this.trace) this.settle(); }
  /** Ein Neuanfang kostet ein paar Millisekunden: nicht mitten im Gefecht */
  private calm() { const s = this.world.state; return !s.projectiles.length && !s.actors.some((a) => a.team === 'foes' && !a.dead && a.mem.alert); }
  /** Nach dem Laden eines Stands: Von hier an gilt dieser Mitschnitt. */
  adopt(t: Trace | null) { this.jumped = true; this.trace = t && structuredClone(t); this.since = 0; if (this.trace) this.settle(); else this.begin(); }
  /** Mitschnitt bis jetzt, null = zu lang geworden */ get copy(): Trace | null { this.check(); return this.trace && { ...this.trace, marks: this.trace.marks.map((m) => ('n' in m ? { ...m } : m)) }; }
  get ticks() { return this.trace?.ticks ?? -1; }
}

/** Spielt einen Mitschnitt in einer frischen Welt nach. Gibt nach jedem Teilstück ab, damit das Bild nicht stehen bleibt; `next().value` ist der Anteil 0..1. */
export function* replay(map: LevelMap, base: SimPack, trace: Trace | null, chunk = 400): Generator<number, { world: World; missing: string[] }> {
  const spec = (putSpec(base)), world = new World(spec, map); let missing = putSim(world, trace?.base ?? base), n = 0, left = chunk;
  for (const m of trace?.marks ?? []) {
    if ('c' in m) world.command(m.c[0], structuredClone(m.c[1])); else if ('p' in m) missing = putSim(world, m.p);
    else for (let k = 0; k < m.n; k++) { world.inputs.clear(); for (const [id, keys] of m.i) world.inputs.set(id, inputOf(keys)); world.step(); world.drain(); n++; if (--left <= 0) { left = chunk; yield n / trace!.ticks; } }
  }
  return { world, missing };
}
/** Auftrag der Welt aus dem gepackten Stand; `World` braucht ihn schon beim Entstehen */
function putSpec(s: SimPack) { const at = (v: unknown): Record<string, unknown> => (s.graph.nodes[(v as [number])[0]] as { o: Record<string, unknown> }).o, go = (v: unknown): unknown => { if (!Array.isArray(v)) return v; const n = s.graph.nodes[v[0] as number]!; if ('a' in n) return n.a.map(go); return Object.fromEntries(Object.entries(at(v)).map(([k, x]) => [k, go(x)])); }; return go(at(at(s.graph.root).state).spec) as World['state']['spec']; }
