import type { World } from '../../../sim/World';
import type { SimEvent } from '../../../contracts/sim';
import type { Start } from '../../game/kit';
import type { Ctx } from '../../core/module';
import { safeFromFile } from '../../core/commands';
import { shellOf } from '../console/shell';
import { splitCommands } from '../console/lines';
import { deckOf } from '../recorder/deck';
import { bookmark } from '../states/keep';
import type { RecorderPart } from '../recorder/game';
import { EVERY, GUARDS, Guards } from '../recorder/guards';
import { Tape } from '../recorder/tape';
import type { TestsPart } from './game';
import { BLOCKS, type Condition, type Env, LINES, type Report, type Step, type StepResult, type TestDef, type TestResult, conditionText, holds, metricOf, words } from './shape';

export type Pace = 'echt' | 'schnell';
export interface Item { id: string; def: TestDef }
export interface Progress { tests: number; at: number; name: string; steps: StepResult[]; total: number; /** wartet im Schrittbetrieb auf „Weiter“ */ waiting: boolean; done: TestResult[] }
class Fail extends Error {}
class Stopped extends Error { constructor() { super('Abgebrochen'); } }
interface NetPart { test(o: object): Promise<{ ok: boolean; results: { label: string; why: string[]; seats: { own: { p95: number }; others: { p95: number } }[] }[] }>; cancel(): void }

/** Führt Prüfungen im echten Spiel aus: Baustein für Baustein, in Echtzeit oder so schnell der Rechner kann. */
export class Runner {
  progress: Progress | null = null; pace: Pace = 'schnell'; single = false; keepTape = true; readonly changed = new Set<() => void>(); /** Ein Lauf hat ein Vergleichsbild angelegt */ learned: ((id: string, step: string, image: string) => void) | null = null;
  private stop = false; private wake: (() => void) | null = null; private drive: ((w: World) => void) | null = null; private seen: ((w: World, e: readonly SimEvent[]) => void) | null = null; private world: World | null = null; private counts = new Map<string, number>(); private errors = 0;
  constructor(readonly ctx: Ctx) {
    ctx.game.on('before', (w) => { if (w !== this.world || !this.progress) return; const id = ctx.game.kit!.session!.localId; if (this.drive) this.drive(w); else { const i = w.inputs.get(id); if (i) w.inputs.set(id, { ...i, mx: 0, mz: 0, buttons: 0, targetId: 0 }); } });
    ctx.game.on('after', (w) => { if (w !== this.world || !this.progress) return; for (const e of w.events) this.counts.set(e.type, (this.counts.get(e.type) ?? 0) + 1); this.seen?.(w, w.events); });
  }
  private tell() { for (const f of this.changed) f(); }
  get running() { return !!this.progress; }
  cancel() { this.stop = true; this.wake?.(); if (this.net()) this.net()!.cancel(); } next() { this.wake?.(); }
  private net(): NetPart | null { try { return this.ctx.game.need().part<NetPart>('network'); } catch { return null; } }
  private part() { return this.ctx.game.need().part<TestsPart>('tests'); }
  private need(): World { const w = this.ctx.game.kit?.world; if (!w) throw new Fail('Es läuft keine Szene. Setze „Szene starten“ davor.'); if (w !== this.world) this.world = w; return w; }
  private me() { return this.need().actor(this.ctx.game.kit!.session!.localId); }

  async run(items: Item[]): Promise<Report> {
    if (this.progress) throw new Error('Es läuft schon eine Prüfung.'); const { ctx } = this, kit = ctx.game.need(), deck = deckOf(ctx); if (deck.replay) deck.quit();
    const p: Progress = (this.progress = { tests: items.length, at: 0, name: '', steps: [], total: 0, waiting: false, done: [] }), at = Date.now(), was = { paused: kit.clock.paused, scale: kit.clock.scale, mode: ctx.game.mode, auto: deck.settings.auto, free: kit.view.free }, mark = bookmark(ctx), rec = () => ctx.game.need().part<RecorderPart>('recorder'), mode = rec().mode; this.stop = false; ctx.history.quiet++; ctx.game.mode = 'edit'; kit.clock.scale = 1; kit.view.free = false; deck.settings.auto = false; this.tell();
    try { for (const it of items) { if (this.stop) break; rec().dress(undefined, !!ctx.game.kit!.world); p.at++; p.done.push(await this.one(it)); this.tell(); } }
    finally { ctx.history.quiet--; this.progress = null; this.world = null; this.drive = null; this.seen = null; deck.settings.auto = was.auto; const k = ctx.game.kit; if (k) { k.clock.scale = was.scale; k.clock.paused = this.stop ? true : was.paused; } ctx.game.mode = was.mode; if (k) rec().dress(mode, !!k.world); mark(items.length === 1 ? `Prüfung „${items[0]!.def.name}“ ausführen` : `${items.length} Prüfungen ausführen`); this.tell(); }
    const good = p.done.filter((t) => t.ok).length, one = items.every((i) => i.id === items[0]?.id) ? items[0]?.def.name ?? '' : ''; return { app: 'eclipse-report', format: 1, name: items.length === 1 ? one : `${one ? `${one}: ` : ''}${good} von ${p.done.length} bestanden`, at, build: deck.tape?.made.build ?? '', tests: p.done };
  }

  private async one({ id, def }: Item): Promise<TestResult> {
    const p = this.progress!, { ctx } = this, steps = def.steps.filter((s) => !s.off), r: TestResult = { id, name: def.name, ok: true, ms: 0, steps: p.steps = [], finds: [], logs: [] }, from = performance.now(); p.name = def.name; p.total = steps.length; this.world = null; this.errors = 0;
    const guards = new Guards((g, text, where) => { void where; const line = `${GUARDS[g].title}: ${text}`; if (GUARDS[g].level === 'error' && !r.finds.includes(line)) r.finds.push(line); }); let seen: World | null = null;
    const offs = [ctx.game.on('after', (w) => { if (w !== this.world) return; if (w !== seen) { seen = w; guards.reset(); } if (w.state.tick % EVERY === 0) guards.look(w.state, ctx.game.kit!.part<RecorderPart>('recorder')); }), ctx.logs.on((l) => { if (l?.level === 'error' && (l.from === 'Spiel' || l.from === 'Browser')) { this.errors++; if (r.logs.length < 20 && !r.logs.includes(l.text)) r.logs.push(l.text); } })];
    try {
      for (const s of steps) {
        const res: StepResult = { title: BLOCKS[s.kind].title, ok: null, ms: 0, ticks: 0, text: BLOCKS[s.kind].text(s) }; p.steps.push(res);
        if (this.single) { p.waiting = true; ctx.game.kit!.clock.paused = true; this.tell(); await new Promise<void>((ok) => { this.wake = ok; }); this.wake = null; p.waiting = false; } if (this.stop) throw new Stopped(); this.tell();
        const t = performance.now(), before = ctx.game.kit?.world?.state.tick ?? 0; this.counts.clear();
        try { await this.step(s, res, id); res.ok = true; } catch (e) { res.ok = false; r.ok = false; res.text = (e as Error).message; if (!(e instanceof Fail) && !(e instanceof Stopped)) r.logs.push((e as Error).stack ?? String(e)); throw e; } finally { const now = ctx.game.kit?.world?.state.tick ?? 0; res.ms = performance.now() - t; res.ticks = s.kind === 'start' || s.kind === 'tape' ? now : Math.max(0, now - before); this.drive = null; this.seen = null; if (ctx.game.kit) ctx.game.kit.clock.paused = true; this.tell(); }
      }
      if (def.guards && r.finds.length) { r.ok = false; p.steps.push({ title: 'Wächter', ok: false, ms: 0, ticks: 0, text: r.finds.join('; ') }); } if (this.errors) { r.ok = false; p.steps.push({ title: 'Fehlermeldungen', ok: false, ms: 0, ticks: 0, text: r.logs.join('; ') }); }
    } catch (e) { r.ok = false; if (!(e instanceof Stopped) && !p.steps.some((s) => s.ok === false)) r.logs.push((e as Error).message); }
    finally { for (const f of offs) f(); r.ms = performance.now() - from; }
    if (!r.ok && !this.stop && this.keepTape) { const deck = deckOf(ctx); if (deck.tape?.ticks) try { r.tape = await deck.catchIt(`Prüfung „${def.name}“ gescheitert`); } catch { /* ohne Aufzeichnung geht es auch */ } } return r;
  }

  /** Lässt die Welt laufen, bis `done` zutrifft. Grenze ist die Spielzeit, damit ein langsamer Rechner kein anderes Ergebnis liefert. */
  private pass(most: number, done: (w: World) => boolean, drive: ((w: World) => void) | null = null, seen: typeof this.seen = null, real = false): Promise<boolean> {
    const w = this.need(), kit = this.ctx.game.need(), end = w.state.tick + Math.max(1, Math.round(most * 60)), rec = kit.part<RecorderPart>('recorder'); this.drive = drive; let over: boolean | null = null, last = w.state.tick, idle = 0, looked = performance.now(), crash: unknown = null;
    this.seen = (x, e) => { seen?.(x, e); if (over !== null) return; if (done(x)) over = true; else if (x.state.tick >= end) over = false; if (over !== null) kit.clock.paused = true; };
    const fast = this.pace === 'schnell' && !real && !this.single; kit.clock.paused = fast;
    return new Promise((ok, no) => {
      const off = this.ctx.game.on('frame', () => {
        const fin = (f: () => void) => { off(); this.drive = null; this.seen = null; kit.clock.paused = true; f(); };
        if (this.stop) return fin(() => no(new Stopped())); if (this.ctx.game.kit?.world !== w) return fin(() => no(new Fail('Die Szene hat gewechselt.'))); if (crash) return fin(() => no(crash)); if (over !== null) return fin(() => ok(over!));
        if (fast) { try { rec.rush(w, 24, () => over !== null || this.stop); } catch (e) { crash = e; } }
        /* Ein Bild, das selbst lange rechnet, ist kein Stillstand */ const now = performance.now(); idle += Math.min(now - looked, 250); looked = now; if (w.state.tick !== last) { last = w.state.tick; idle = 0; } else if (idle > 20_000) fin(() => no(new Fail('Das Spiel steht still.')));
      });
    });
  }
  private env(since: number): Env { return { since, count: (t) => this.counts.get(t) ?? 0, errors: this.errors }; }
  private check(c: Condition, since: number) { const w = this.need(); return holds(c, w.state, this.me(), this.env(since)); }

  private async step(s: Step, res: StepResult, id: string): Promise<void> {
    const { ctx } = this, kit = ctx.game.need(), n = (k: string) => Number(s[k]), t = (k: string) => String(s[k] ?? '');
    switch (s.kind) {
      case 'start': {
        const quest = t('quest') === '@first' ? this.part().firstQuest(t('region')) : t('quest'), start = (t('place') === 'hub' ? { place: 'hub' } : { place: 'run', region: t('region'), difficulty: t('difficulty'), seed: n('seed') >>> 0, ...(quest ? { quest } : {}) }) as Start;
        // Erst anhalten: So beginnt die Prüfung immer genau bei Schritt null.
        kit.clock.paused = true; await kit.part<RecorderPart>('recorder').begin({ start, profile: this.part().profile(t('cls'), n('level')) }, (w) => { this.world = w; if (s.quiet && t('place') !== 'hub') this.part().quiet(w); if (s.solo) for (const a of w.state.actors.filter((x) => x.kind === 'companion')) w.removeActor(a.id); }); return;
      }
      case 'state': { await ctx.commands.run('state.restore', t('state')); this.world = ctx.game.kit!.world; return; }
      case 'command': { const shell = shellOf(ctx); for (const c of splitCommands(t('line'))) { try { const v = await shell.run(c.text, 0, safeFromFile); if (v !== undefined) res.text = `${t('line')} → ${words(typeof v === 'object' ? JSON.stringify(v)?.slice(0, 160) : v)}`; } catch (e) { throw new Fail(`${c.text}: ${(e as Error).message}`); } } return; }
      case 'spawn': this.need(); this.part().spawn(t('type'), n('count'), n('dist')); return;
      case 'hold': { const from = this.need().state.tick, part = this.part(); await this.pass(n('seconds'), () => false, (w) => { const k = w.state.tick - from; part.hold(t('dir'), t('action'), !s.repeat || k % 12 < 4); }); return; }
      case 'walk': { const part = this.part(); let lost = 0, left = Infinity; const there = await this.pass(n('seconds'), () => left <= n('near') || lost > 90, () => { const r = part.steer(t('to'), n('x'), n('z')); left = r.left; lost = r.lost ? lost + 1 : 0; }); if (left <= n('near')) { res.data = { 'Abstand m': left }; return; } throw new Fail(lost > 90 ? 'Dorthin führt kein Weg.' : there ? 'Nicht angekommen.' : `Nach ${words(n('seconds'))} s noch ${words(left)} m entfernt.`); }
      case 'bot': { const c = s.until as Condition, from = this.need().state.tick; this.part().strengthen(n('strength')); const bot = this.part().bot(), ok = await this.pass(n('minutes') * 60, (w) => !!bot.stuck || holds(c, w.state, this.me(), this.env(from)).ok || w.state.run.phase === 'failed', () => bot.before(), (_w, e) => bot.after(e)); res.data = { 'Spielzeit s': (this.need().state.tick - from) / 60, 'Zu Boden': bot.downs }; if (this.check(c, from).ok) return; throw new Fail(bot.stuck ? `Der Bot hängt fest: ${bot.stuck}` : ok ? 'Der Held ist gefallen.' : `Nach ${words(n('minutes'))} min nicht erreicht: ${conditionText(c)}`); }
      case 'wait': { const c = s.until as Condition, from = this.need().state.tick; if (this.check(c, from).ok) return; const ok = await this.pass(n('seconds'), (w) => holds(c, w.state, this.me(), this.env(from)).ok); res.data = { 'Gewartet s': (this.need().state.tick - from) / 60 }; if (!ok) throw new Fail(`Nicht eingetreten: ${conditionText(c)}. Zuletzt: ${words(this.check(c, from).now)}${metricOf(c.what).unit ? ` ${metricOf(c.what).unit}` : ''}`); return; }
      case 'check': { const c = s.is as Condition, r = this.check(c, this.need().state.tick); if (!r.ok) throw new Fail(`Stimmt nicht: ${conditionText(c)}. Es ist ${words(r.now)}${metricOf(c.what).unit ? ` ${metricOf(c.what).unit}` : ''}`); return; }
      case 'image': {
        this.need(); const now = await new Promise<string>((ok) => { let k = 0; const off = ctx.game.on('frame', () => { if (++k < 3) return; off(); ok(this.part().shot(640)); }); }), want = t('want'); if (!want) { this.learned?.(id, s.id, now); res.text = 'Vergleichsbild angelegt'; res.picture = now; return; }
        const { share, picture } = await this.part().compare(want, now); res.data = { 'Unterschied %': share }; res.text = `${words(share)} % anders`; if (share > n('tolerance')) { res.picture = picture; throw new Fail(`${words(share)} % des Bilds sind anders, erlaubt sind ${words(n('tolerance'))} %.`); } return;
      }
      case 'perf': {
        this.need(); const ms: number[] = [], dt: number[] = [], off = ctx.game.on('frame', (e) => { ms.push(e.ms); dt.push(e.dt); }); try { await this.pass(n('seconds'), () => false, null, null, true); } finally { off(); }
        const cut = ms.slice(5).sort((a, b) => a - b), p95 = cut[Math.floor(cut.length * 0.95)] ?? 0, mid = cut[cut.length >> 1] ?? 0, total = dt.slice(5).reduce((a, b) => a + b, 0), fps = total ? (dt.length - 5) / total : 0; res.data = { 'Rechenzeit ms': mid, 'Rechenzeit 95 % ms': p95, 'Bilder je s': fps }; res.text = `${words(mid)} ms je Bild (95 %: ${words(p95)}), ${words(fps)} Bilder/s`; if (p95 > n('ms')) throw new Fail(`95 von 100 Bildern brauchen bis zu ${words(p95)} ms Rechenzeit, erlaubt sind ${words(n('ms'))}.`); if (fps < n('fps')) throw new Fail(`Nur ${words(fps)} Bilder je Sekunde, verlangt sind ${words(n('fps'))}.`); return;
      }
      case 'ui': { this.need(); kit.clock.paused = false; const l = await this.part().ui(t('panels').split(/[\s,]+/).filter(Boolean)); if (l.length) throw new Fail(l.slice(0, 12).map((f) => `${f.panel}: ${f.text}`).join('; ') + (l.length > 12 ? ` und ${l.length - 12} weitere` : '')); return; }
      case 'tape': { if (!s.tape) throw new Fail('Diesem Baustein fehlt die Aufzeichnung.'); const deck = deckOf(ctx), tape = Tape.fromFile(s.tape), stop = new AbortController(), t_ = setInterval(() => { if (this.stop) stop.abort(); }, 100); try { this.world = null; await deck.play(tape, this.pace === 'schnell' && !this.single ? { to: tape.ticks } : { run: true }); const split = await deck.settled(stop.signal); this.world = ctx.game.kit!.world; deck.quit(); if (split && s.exact) throw new Fail(`Weicht ab Schritt ${split.t} ab: ${split.parts.join(', ')}. ${split.text}`); if (split) res.text = `Durchgelaufen, ab Schritt ${split.t} anders als damals`; } catch (e) { deck.quit(); if (this.stop) throw new Stopped(); throw e; } finally { clearInterval(t_); } return; }
      case 'net': { const net = this.net(); if (!net) throw new Fail('Der Netzwerk-Prüfstand ist in dieser Fassung nicht enthalten.'); const l = LINES[t('line') as keyof typeof LINES] ?? LINES.wlan, none = { down: 0, up: 0, swap: 0, corrupt: 0, holeEvery: 0, holeFor: 0, ordered: true }, r = await net.test({ players: n('players'), foes: n('foes'), seconds: n('seconds'), lines: [{ label: l.label, line: { ...none, ...l.line } }] }), one = r.results[0]; if (this.stop) throw new Stopped(); if (!one) throw new Fail('Der Abgleich lieferte kein Ergebnis.'); res.data = { 'Eigene Figur m': Math.max(0, ...one.seats.map((q) => q.own.p95 || 0)), 'Andere Figuren m': Math.max(0, ...one.seats.map((q) => q.others.p95 || 0)) }; res.text = one.why.join(' ') || 'Alle sehen dieselbe Welt.'; if (!r.ok) throw new Fail(one.why.join(' ')); return; }
    }
  }
}
