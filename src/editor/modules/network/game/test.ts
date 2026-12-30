import type { LevelMap, MapSpec } from '../../../../contracts/sim';
import type { LineSettings } from '../line';
import { PERFECT } from '../line';
import { Bench, type Tally } from './bench';
import { differences } from './sync';

export interface Spread { mid: number; p95: number; max: number }
export interface SeatResult { name: string; /** eigene Figur gegenüber dem Host nach derselben Eingabe, m */ own: Spread; /** andere Figuren zur selben Weltzeit, m */ others: Spread; ping: Spread; lag: Spread; /** KB/s */ up: number; down: number; tally: Omit<Tally, 'traffic'>; /** Was am Ende verschieden war; leer = alles gleich */ end: string[]; ready: boolean }
export type Verdict = 'good' | 'fair' | 'bad';
export interface LineResult { label: string; line: LineSettings; seats: SeatResult[]; verdict: Verdict; /** Begründung in Sätzen */ why: string[] }
export interface SyncReport { app: 'eclipse-netz'; v: 1; id: string; name: string; at: number; region: string; seed: number; players: number; foes: number; seconds: number; results: LineResult[]; ok: boolean }
export interface TestOptions { spec: MapSpec; players: number; foes: number; seconds: number; lines: { label: string; line: LineSettings }[]; seed?: number; kinds?: string[]; prepare?(m: LevelMap, s: MapSpec): void; progress?(text: string, share: number): void; stopped?(): boolean }
/** Grenzen des Urteils: So weit darf die eigene Figur in 95 % der Zeit abweichen (m), ehe man es merkt bzw. ehe es stört */ export const NOTICE = 0.25, DISTURB = 1.5;
/** Erst Anlauf, am Ende Ruhe auf ideal gestellter Leitung: Danach muss überall dasselbe stehen. */ const LEAD = 1.5, CALM = 6;

export const spread = (l: number[]): Spread => { const s = l.filter(Number.isFinite).sort((a, b) => a - b), at = (p: number) => s[Math.min(s.length - 1, Math.floor(s.length * p))] ?? NaN; return { mid: at(0.5), p95: at(0.95), max: s[s.length - 1] ?? NaN }; };
const m = (v: number) => `${v.toFixed(v < 0.995 ? 2 : 1).replace('.', ',')} m`;
/** Urteilt über eine Leitung. Ein Fehler ist nur, was auch bei schlechter Leitung nicht sein darf: verschiedener Endstand, verlorene Treffer ohne Unterbrechung, kein Wiederverbinden. */
export function judge(line: LineSettings, seats: SeatResult[]): { verdict: Verdict; why: string[] } {
  const why: string[] = []; let verdict: Verdict = 'good'; const worse = (v: Verdict, text: string) => { if (v === 'bad' || verdict === 'good') verdict = v; why.push(text); }, broken = line.corrupt > 0;
  for (const s of seats) {
    if (!s.ready) { worse('bad', `${s.name} kam nicht in die Welt.`); continue; } if (s.end.length) worse('bad', `${s.name}: Endstand verschieden. ${s.end.slice(0, 3).join('; ')}${s.end.length > 3 ? ` und ${s.end.length - 3} weitere` : ''}`);
    const lost = s.tally.hostEvents - s.tally.seenEvents, gone = s.tally.drops > 0 || line.holeEvery > 0 || broken; if (lost > 0 && !gone) worse('bad', `${s.name}: ${lost} von ${s.tally.hostEvents} Treffern kamen nie an.`);
    if (s.tally.bad && !broken) worse('bad', `${s.name}: ${s.tally.bad} unlesbare Nachrichten, obwohl die Leitung nichts beschädigt.`);
    if (s.own.p95 > DISTURB) worse('fair', `${s.name}: Die eigene Figur weicht oft um bis zu ${m(s.own.p95)} ab und springt zurück.`); else if (s.own.p95 > NOTICE) worse('fair', `${s.name}: Die eigene Figur weicht zeitweise um ${m(s.own.p95)} ab, meist weil ein Treffer sie stößt, den ihr Gerät noch nicht kennt.`);
    if (s.tally.drops) worse('fair', `${s.name}: ${s.tally.drops} ${s.tally.drops === 1 ? 'Abbruch' : 'Abbrüche'}, längste Unterbrechung ${(Math.max(0, ...s.tally.away) / 1000).toFixed(1).replace('.', ',')} s.`);
  }
  if (!why.length) why.push('Alle sehen dasselbe, und niemand springt.'); return { verdict, why };
}
/** Lässt für jede Leitung einen eigenen Prüfstand mit demselben Startwert laufen, so schnell der Rechner kann. */
export async function syncTest(o: TestOptions): Promise<SyncReport> {
  const results: LineResult[] = [], all = Math.round((LEAD + o.seconds + CALM) * 60), stopped = () => !!o.stopped?.();
  for (const [k, l] of o.lines.entries()) {
    o.progress?.(`${l.label}: Welt bauen`, k / o.lines.length); await pause(); if (stopped()) break; const b = new Bench({ spec: structuredClone(o.spec), players: o.players, foes: o.foes, seed: o.seed ?? 1, prepare: o.prepare, kinds: o.kinds });
    try {
      for (const s of b.seats) s.settings = { ...l.line }; let slice = performance.now(); const calm = Math.round((LEAD + o.seconds) * 60);
      for (let i = 0; i < all; i++) { if (i === calm) { b.foes = 0; b.hostDrive = 'still'; for (const s of b.seats) { s.drive = 'still'; s.settings = { ...PERFECT }; } } b.step(); if (performance.now() - slice > 10) { o.progress?.(`${l.label}: ${Math.floor(i / 60)} von ${Math.round(all / 60)} s`, (k + i / all) / o.lines.length); await pause(); if (stopped()) break; slice = performance.now(); } }
      if (stopped()) break; const seats = b.seats.map((s): SeatResult => { const part = s.samples.slice(Math.round(LEAD * 10), Math.round((LEAD + o.seconds) * 10)), col = (f: (x: (typeof part)[number]) => number) => part.map(f), avg = (l2: number[]) => { const v = l2.filter(Number.isFinite); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : 0; }, { traffic: _, ...tally } = s.tally, c = s.client; return { name: s.name, own: spread(col((x) => x.own)), others: spread(col((x) => x.others)), ping: spread(col((x) => x.ping)), lag: spread(col((x) => x.lag)), up: avg(col((x) => x.up)), down: avg(col((x) => x.down)), tally, end: c?.ready ? differences(b.world.state, c.state, c.localId) : [], ready: !!c?.ready }; });
      results.push({ label: l.label, line: { ...l.line }, seats, ...judge(l.line, seats) });
    } finally { b.dispose(); }
  }
  o.progress?.('Fertig', 1); return { app: 'eclipse-netz', v: 1, id: '', name: '', at: Date.now(), region: o.spec.regionId, seed: o.spec.seed, players: o.players, foes: o.foes, seconds: o.seconds, results, ok: results.length === o.lines.length && results.every((r) => r.verdict !== 'bad') };
}
const pause = () => new Promise<void>((ok) => { setTimeout(ok); });
