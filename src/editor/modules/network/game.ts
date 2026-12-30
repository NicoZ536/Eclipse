import { TICK, type MapSpec, type PlayerInput } from '../../../contracts/sim';
import type { RegionId } from '../../../contracts/ids';
import type { ClientSession } from '../../../net/ClientSession';
import { emptyInput } from '../../../sim/World';
import type { Kit, Start } from '../../game/kit';
import { Bench, MOST, type Seat } from './game/bench';
import { drive } from './game/drive';
import { brief, decode } from './game/read';
import { type SyncReport, type TestOptions, syncTest } from './game/test';
import { type LineSettings, type Msg, PRESETS, STATES } from './line';

export interface StartOptions { players: number; foes: number; region?: RegionId; seed?: number }
export interface NetworkPart {
  /** laufender Prüfstand oder null */ readonly bench: Bench | null; readonly most: number; paused: boolean; speed: number;
  start(o?: Partial<StartOptions>): Bench; stop(): Promise<void>; /** genau `n` Schritte, dann Pause */ step(n?: number): void;
  /** Datenmenge aller Leitungen in KB/s; NaN = kein Prüfstand */ readonly rate: number;
  /** Zeigt im Bild des Spiels die Welt eines Mitspielers; null = zurück zur vorigen Szene */ show(slot: number | null): Promise<void>; readonly shown: number | null; readonly showing: boolean;
  brief(m: Msg): string; decode(m: Msg): unknown; stateOf(m: Msg): string;
  /** Synchronisationstest: eigener Prüfstand je Leitung, unabhängig vom laufenden */ test(o?: Partial<Pick<TestOptions, 'players' | 'foes' | 'seconds' | 'seed' | 'progress'>> & { lines?: { label: string; line: LineSettings }[] }): Promise<SyncReport>; cancel(): void; readonly testing: boolean;
  /** Kennwerte je Mitspieler, für Prüfungen */ summary(): { name: string; status: string; ping: number; lag: number; own: number; others: number; up: number; down: number; drops: number; bad: number }[];
}
interface AppInner { session: unknown; screen: string; prolog?: { stop(): void }; line: { world: ClientSession | null; status: string; ping: number }; quitToTitle(): void; enterRoom(s: ClientSession): void }
/** So viel Rechenzeit je Bild darf der Prüfstand höchstens nehmen, ms */ const BUDGET = 14;

/** Netzwerk-Prüfstand im Spielrahmen. Er läuft neben dem Spiel und hat keinerlei Verbindung nach außen: Beide Enden jeder Leitung liegen in diesem Fenster. */
export default (kit: Kit): NetworkPart => {
  let bench: Bench | null = null, off: (() => void) | null = null, acc = 0, owed = 0, shown: Seat | null = null, before: Start | null = null, moving = false, testing = false, stop = false; const app = () => kit.app as unknown as AppInner;
  const base = (o: Partial<StartOptions>): MapSpec => { const now = kit.world?.state.spec, run = now && now.regionId !== 'hub' && !now.scene ? now : null, fresh: MapSpec = { regionId: 'woods', seed: 42, difficulty: 'wanderer', buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 } }, s = structuredClone(run ?? fresh); if (o.region && o.region !== s.regionId) return { ...fresh, regionId: o.region, seed: o.seed ?? 42 }; if (o.seed !== undefined) s.seed = o.seed; return s; };
  const kinds = (r: RegionId) => kit.registry.Regions.find(r)?.enemies.map((e) => e.id as string), prepare: Bench['o']['prepare'] = (map, spec) => { kit.pack.map(map, spec); for (const edit of kit.mapEdits.values()) edit(map, spec); };
  const live = () => shown?.client && app().session === shown.client;
  const frame = ({ dt }: { dt: number }) => {
    if (!bench) return; for (const s of bench.seats) s.shown = s === shown && !!live(); if (shown) { const l = app().line; l.status = shown.status; l.ping = shown.line.ping; /* die Verbindungsanzeige des Spiels gilt dem gezeigten Mitspieler */ } if (shown && !moving && !live()) { leave(); return; } // die Szene wurde von anderer Stelle gewechselt
    const held = part.paused || (live() && kit.clock.paused); if (held) { acc = 0; for (; owed > 0; owed--) bench.step(); return; } acc = Math.min(acc + dt * part.speed, 0.25 * Math.max(1, part.speed)); const from = performance.now(); while (acc >= TICK) { acc -= TICK; bench.step(); if (performance.now() - from > BUDGET) { acc = 0; break; } }
  };
  /** Nimmt die Umleitung an der gezeigten Welt wieder weg */
  const leave = () => { const c = shown?.client as (ClientSession & Record<string, unknown>) | null | undefined; if (c) for (const k of ['update', 'drain', 'command']) delete c[k]; /* `dispose` bleibt stumm: Gleich verabschiedet sich das Spiel von dieser Welt, sie gehört aber weiter dem Prüfstand */ if (shown) { shown.shown = false; shown.out = []; } const l = app().line; l.world = null; l.status = 'off'; l.ping = 0; shown = null; };
  const until = (ok: () => boolean) => new Promise<void>((done, no) => { const from = performance.now(), t = setInterval(() => { if (ok()) { clearInterval(t); done(); } else if (performance.now() - from > 60_000) { clearInterval(t); no(new Error('Die Welt des Mitspielers wurde nicht rechtzeitig fertig.')); } }, 50); });

  const part: NetworkPart = {
    get bench() { return bench; }, most: MOST, paused: false, speed: 1, get rate() { return bench ? bench.kbs : NaN; }, get shown() { return shown?.slot ?? null; }, get showing() { return moving; }, get testing() { return testing; },
    start(o = {}) { if (bench) throw new Error('Der Prüfstand läuft schon.'); const spec = base(o); bench = new Bench({ spec, players: Math.max(1, Math.min(MOST, o.players ?? 2)), foes: o.foes ?? 6, prepare, kinds: kinds(spec.regionId) }); part.paused = false; acc = 0; off = kit.on('frame', frame); return bench; },
    async stop() { const b = bench; if (!b) return; if (shown) await part.show(null); off?.(); off = null; bench = null; b.dispose(); },
    step(n = 1) { part.paused = true; owed += Math.max(0, Math.floor(n)); },
    async show(slot) {
      if (moving) throw new Error('Das Bild wechselt gerade.'); if (slot === (shown?.slot ?? null)) return; moving = true;
      try {
        if (shown) leave(); if (slot === null) { const back = before; before = null; if (back) await kit.start(back); return; }
        if (!bench) throw new Error('Starte zuerst den Prüfstand.'); const s = bench.seat(slot), c = s.client; if (!c?.ready) throw new Error(`${s.name} steht noch in keiner Welt.`); before ??= kit.where(); const a = app(), b = bench; a.prolog?.stop(); if (a.session) a.quitToTitle();
        // Die Welt gehört weiter dem Prüfstand: Das Spiel zeigt sie, liefert auf Wunsch die Eingabe und bekommt ihre Ereignisse.
        const own = c.command.bind(c); Object.assign(c, { update: (dt: number, i: PlayerInput) => { const t = part.paused ? 0 : dt * part.speed; b.play(s, t, kit.gate.editing() ? { ...emptyInput(), ...drive(s.drive, c.state, c.localId, b.tick, s.slot, s.hand) } : i); }, drain: () => { const e = s.out; s.out = []; return e; }, dispose: () => {}, command: (x: Parameters<ClientSession['command']>[0]) => { if (x.cmd !== 'setup') own(x); } });
        shown = s; a.line.world = c; a.enterRoom(c); await until(() => a.session === c && a.screen === 'game');
      } catch (e) { if (shown) leave(); throw e; } finally { moving = false; }
    },
    brief, decode: (m) => decode(m.data), stateOf: (m) => STATES[m.state],
    async test(o = {}) { if (testing) throw new Error('Der Synchronisationstest läuft schon.'); testing = true; stop = false; try { const spec = base({}); return await syncTest({ spec, players: o.players ?? 3, foes: o.foes ?? 6, seconds: o.seconds ?? 20, seed: o.seed, lines: o.lines ?? PRESETS.map((p) => ({ label: p.label, line: p.line })), kinds: kinds(spec.regionId), prepare, progress: o.progress, stopped: () => stop }); } finally { testing = false; } },
    cancel() { stop = true; },
    summary: () => (bench?.seats ?? []).map((s) => { const l = s.samples[s.samples.length - 1]; return { name: s.name, status: s.status, ping: l?.ping ?? NaN, lag: l?.lag ?? NaN, own: l?.own ?? NaN, others: l?.others ?? NaN, up: l?.up ?? 0, down: l?.down ?? 0, drops: s.tally.drops, bad: s.tally.bad }; }),
  };
  return part;
};
