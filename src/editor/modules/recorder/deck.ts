import type { World } from '../../../sim/World';
import type { SimEvent } from '../../../contracts/sim';
import type { Kit } from '../../game/kit';
import { safeFromFile } from '../../core/commands';
import type { DocHead } from '../../core/docs';
import { newDocId } from '../../core/docs';
import { placeName } from '../../core/game';
import type { Ctx } from '../../core/module';
import { same } from '../../core/diff';
import type { Mode } from '../gameplay/game/live';
import type { RecorderPart } from './game';
import { FRAME_WIDTH, LONGEST, PATCHES, type Mark, type Origin, Tape, type TapeFile, timeText } from './tape';
import { Watcher } from './watch';
import { bookmark } from '../states/keep';

export interface Settings { /** Rückschau in Sekunden */ back: number; /** bei Fehlern von selbst sichern */ auto: boolean; /** zusätzlich beobachtete Werte */ paths: string[]; on: boolean }
export interface Split { /** erster abweichender Schritt */ t: number; parts: string[]; text: string }
export type Replay = { tape: Tape; world: World | null; /** lädt: Szene entsteht · eilt: rechnet ohne Bild vor · läuft · fertig: Aufnahme zu Ende */ state: 'loading' | 'rushing' | 'running' | 'done'; /** hält hier an; null = am Ende */ until: number | null; split: Split | null; /** Hinweise zum Start, etwa ein geändertes Projekt */ notes: string[] };
const KEY = 'eclipse-editor-recorder', DEFAULT: Settings = { back: 30, auto: true, paths: [], on: true };
/** Befehle, die nichts an der Welt ändern: Sie gehören nicht in eine Wiederholung. Testzustände und Spielstände erst recht nicht, sonst überschriebe eine Wiedergabe Gesichertes. */
export const OUTSIDE = /^(state|save|settings|tool|brush|camera|cutscene|interface|materials|balance|dependencies|map|player\.teleportTool|console|kurz|window|editor|project|view|scene|recorder|tests?|debug|edit|profiler|network|assets?|audio|animation|physics\.toggle|game\.(pause|resume|togglePause|step|setTimeScale|wait|info))(\.|$)/;
/** Gilt beim Aufnehmen und beim Abspielen: Eine Aufzeichnung kann aus einer fremden Datei stammen. */ export const replayable = (id: string): boolean => !OUTSIDE.test(id) && safeFromFile(id);
/** Ihre Wirkung steht vollständig im mitgeschriebenen Stand; ein zweites Mal ausgeführt, meldeten sie sich nur doppelt. */
const IN_PATCH = /^(player|inventory|ability|quest|combat|entity|gameplay|thing|game)\./;
/** Abstand der Haltepunkte in Schritten */ const POINT = 300;
/** So viele gesicherte Fehler je Sitzung; mehr wären immer dieselben */ const SAVES = 12;

/** Herz des Recorders: nimmt jede Szene von Anfang an auf, sichert bei Fehlern und spielt Aufnahmen im echten Spiel nach. */
export class Deck {
  tape: Tape | null = null; watcher: Watcher | null = null; settings: Settings; replay: Replay | null = null; /** Schritt, bei dem die Aufnahme begann; null = nur Rückschau */ since: number | null = null;
  saved: DocHead[] = []; readonly changed = new Set<(what: 'state' | 'list') => void>();
  /** Warum die Rückschau nicht mehr weiterläuft */ torn = '';
  private world: World | null = null; private orders: { c: unknown }[] = []; private pending: { id: string; args: unknown[] }[] = []; private reported = new Set<string>(); private saves = 0; private due: { at: number; mark: Mark } | null = null; private snap: ((url: string) => void)[] = [];

  constructor(readonly ctx: Ctx) {
    let raw: Partial<Settings> | null = null; try { raw = JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { /* Vorgaben */ }
    this.settings = { ...DEFAULT, ...raw, paths: Array.isArray(raw?.paths) ? raw.paths.map(String) : [] };
    const { game } = ctx;
    game.on('world', (w) => this.enter(w)); game.on('before', (w) => this.before(w)); game.on('after', (w) => this.after(w)); game.on('frame', () => this.frame());
    game.on('command', (c) => { if (game.kit?.world === this.world) this.orders.push({ c: structuredClone(c) }); });
    game.on('fault', (f) => this.mark({ why: 'fault', text: f.message, stack: f.stack }));
    game.bus.on('gone', () => { this.enter(null); this.replay = null; this.tell('state'); });
    let heardAt = 0; ctx.commands.heard.add((id, args, _r, error) => { heardAt = performance.now(); if (!error && this.world && replayable(id)) { this.pending.push({ id, args: args.map((v) => v ?? null) }); this.tape?.events.push({ t: this.world.state.tick, k: 'input', text: `Editor: ${id}(${args.map((v) => JSON.stringify(v) ?? '').join(', ')})` }); } });
    // Handgriffe im Inspektor sind keine Befehle. Sie lassen sich nicht einspielen, erklären aber eine spätere Abweichung.
    let last = ''; ctx.history.bus.on('change', () => { const e = ctx.history.entries.filter((x) => x.done).pop(), key = e ? `${e.id}/${e.at}` : ''; const fresh = e && key !== last && !['recorder', 'tests'].includes(e.scope); last = key; if (fresh) setTimeout(() => { if (this.world && performance.now() - heardAt > 60) this.tape?.events.push({ t: this.world.state.tick, k: 'input', text: `Editor, von Hand: ${e.label}` }); }); });
    void this.refresh();
  }
  private tell(what: 'state' | 'list') { for (const f of this.changed) f(what); }
  part(kit: Kit = this.ctx.game.need()) { return kit.part<RecorderPart>('recorder'); }
  set(s: Partial<Settings>) { Object.assign(this.settings, s); try { localStorage.setItem(KEY, JSON.stringify(this.settings)); } catch { /* gilt bis zum Schließen */ } if (this.watcher) this.watcher.paths = this.settings.paths; if (s.on === false) this.enter(null); this.tell('state'); }

  // ---------------------------------------------------------------- Aufnehmen
  private enter(w: World | null) {
    this.torn = ''; this.world = null; this.tape = null; this.watcher = null; this.since = null; this.orders = []; this.pending = []; this.reported.clear(); this.due = null; if (this.replay?.world && w !== this.replay.world) { this.replay = null; this.giveBack(); }
    const kit = this.ctx.game.kit; if (!w || !kit || !this.settings.on || w.state.tick > 0) { this.tell('state'); return; } this.open(w, kit);
  }
  private open(w: World, kit: Kit, base?: Origin['base']) {
    const sections = this.ctx.project.toJSON().sections; this.world = w; this.tape = new Tape({ ...this.part(kit).origin(w, sections), ...(base ? { base } : {}) }, this.circumstance(kit)); this.tape.place = placeName(kit); this.modeKey = JSON.stringify(this.part(kit).mode); this.tape.begin(w.state, this.part(kit).seed(w)); this.watcher = new Watcher(this.tape, this.tape.origin.hero.id, this.part(kit)); this.watcher.paths = this.settings.paths; this.tell('state');
  }
  /** zuletzt mitgeschriebene Schalter */ private modeKey = '';
  private circumstance(kit: Kit) { const script = [...document.scripts].map((s) => s.src).find((s) => /editor\/.*-[\w-]+\.js/.test(s)); return { build: this.build || script?.split('/').pop() || 'Entwicklungsbetrieb', browser: navigator.userAgent, at: Date.now(), ...this.part(kit).device() }; }
  private build = '';
  async askBuild() { try { this.build = (await this.ctx.docs.remote?.info())?.build ?? ''; } catch { /* ohne Server gilt der Name des Programms */ } }

  private after(w: World) {
    if (w !== this.world || !this.tape) return; const tape = this.tape, p = this.part(), t = w.state.tick, i = w.inputs.get(tape.origin.hero.id); if (!i || t !== tape.ticks + 1) { this.world = null; this.torn = 'Die Rückschau endet hier, weil die Welt auf einen anderen Stand gesetzt wurde.'; this.tell('state'); return; } if (t > LONGEST) return;
    for (const o of this.orders) tape.orders.push({ t, c: o.c as never }); for (const o of this.pending) tape.tools.push({ t, ...o }); if (this.orders.length) this.orders = []; if (this.pending.length) this.pending = [];
    const cut = p.patch; if (cut && !(tape.origin.base && t === tape.first + 1)) { const mode = p.mode, key = JSON.stringify(mode); if (tape.patches.length < PATCHES) tape.patches.push({ t, sim: cut, ...(key === this.modeKey ? {} : { mode }) }); else if (!this.torn) this.torn = 'Sehr viele Eingriffe von Hand: Ab hier lässt sich die Aufnahme nicht mehr genau nachspielen.'; this.modeKey = key; }
    tape.step(i, w.state, p.seed(w)); const seen = tape.events.length, shots = tape.frames.length; this.watcher!.look(w.state, i, w.events as readonly SimEvent[]); if (this.replay?.world === w) this.fill(this.replay.tape, tape, seen, shots, t);
    if (t % 60 === 0) { const keep = this.settings.back * 60; tape.forget(Math.min(this.since ?? Infinity, t - keep)); }
    if (this.replay?.world === w) this.check(w); if (this.due && t >= this.due.at) void this.autosave();
  }
  /** Ohne Bild gerechnete Läufe bringen nur Eingaben mit. Beim Nachspielen kommen Ereignisse und Orte dazu. */
  private fill(into: Tape, from: Tape, seen: number, shots: number, t: number) { if (into.filled === null && !into.events.length && !into.frames.length && t === 1) into.filled = 0; if (into.filled === null || t <= into.filled) return; into.filled = t; into.events.push(...from.events.slice(seen)); into.frames.push(...from.frames.slice(shots)); into.cast = from.cast; }
  /** Lässt sich jetzt aufnehmen? Auch gleich nach dem Laden eines Testzustands, wenn das Band noch fehlt. */ get ready() { return !!this.tape || (this.settings.on && !!this.ctx.game.kit?.world); }
  get recording() { return this.since !== null; }
  start() {
    // Eben geladen und noch angehalten: Das Band beginnt sofort bei diesem Stand, nicht erst mit dem nächsten Schritt.
    const w = this.ctx.game.kit?.world; if (this.settings.on && w && w.state.tick !== this.tape?.ticks) this.resume(w);
    if (!this.tape) throw new Error(this.settings.on ? 'Dafür muss eine Szene laufen. Starte oben eine.' : 'Das Mitschreiben ist ausgeschaltet.'); this.since = this.world!.state.tick; this.tell('state'); }
  /** Beendet die Aufnahme und legt sie ab. */
  async stop(): Promise<string | null> { const { tape, since } = this; if (!tape || since === null) return null; this.since = null; this.tell('state'); return this.keep(tape, `${tape.place}, ${timeText(tape.ticks - since)} min`, since); }

  /** Merkt eine Stelle vor. Fehler sichern sich kurz danach selbst, damit auch zu sehen ist, wie es weiterging. */
  mark(m: Omit<Mark, 't'>, save = this.settings.auto) {
    if (!this.tape || !this.world) return; const mark: Mark = { t: this.world.state.tick, ...m }; if (this.reported.has(`${m.why}/${m.text}`) && m.why !== 'hand') return; this.reported.add(`${m.why}/${m.text}`);
    this.tape.marks.push(mark); this.tape.events.push({ t: mark.t, k: 'fault', text: m.text, ...(m.stack ? { d: { stapel: m.stack } } : {}) }); this.tell('state');
    if (save && !this.due && this.saves < SAVES && !this.replay) this.due = { at: mark.t + 60, mark };
  }
  private async autosave() { const { due, tape } = this; this.due = null; if (!due || !tape) return; this.saves++; await this.keep(tape, `Fehler: ${due.mark.text.slice(0, 60)}`, Math.max(tape.from, due.mark.t - this.settings.back * 60)).then(() => due.mark.why === 'guard' || this.ctx.dialogs.toast('Ein Fehler ist aufgetreten. Die Sekunden davor liegen im Fenster „Aufzeichnung“.', 'info')).catch(() => {}); }
  /** „Das war ein Fehler“: sichert die letzten Sekunden sofort. */
  async catchIt(text = 'Von Hand gemeldet'): Promise<string> { if (!this.tape || !this.world) throw new Error('Es läuft keine Szene, die mitgeschrieben wird.'); const tape = this.tape, t = this.world.state.tick; this.mark({ why: 'hand', text }, false); return this.keep(tape, `${text} · ${tape.place}`, Math.max(tape.from, t - this.settings.back * 60)); }
  private async keep(tape: Tape, name: string, from: number): Promise<string> {
    tape.picture = await this.shot(); tape.logs = this.ctx.logs.lines.slice(-60).map(({ at, level, from: f, text, count }) => ({ at, level, from: f, text: text.slice(0, 500), count }));
    const file = tape.toFile(from); file.name = name; return this.store(file);
  }
  /** Bild der Szene. Es muss unmittelbar nach dem Zeichnen entstehen, danach ist der Bildspeicher leer. */
  shot(): Promise<string | undefined> { return new Promise((ok) => { const t = setTimeout(() => ok(undefined), 1500); this.snap.push((u) => { clearTimeout(t); ok(u); }); }); }
  private frame() { if (this.snap.length) { let url = ''; try { url = this.part().picture(960); } catch { /* kein Bild */ } for (const f of this.snap.splice(0)) f(url); } this.drive(); }

  // ---------------------------------------------------------------- Ablage
  async refresh() { this.saved = await this.ctx.docs.list('recording').catch(() => []); this.tell('list'); }
  async store(file: TapeFile, id = newDocId('recording')): Promise<string> {
    try { const d = await this.ctx.docs.save(id, 'recording', file.name.slice(0, 80), file, { force: true }); if (d.dirty && this.ctx.docs.remote) this.ctx.log('warn', `„${file.name}“ liegt nur auf diesem Rechner: Der Server ist nicht erreichbar.`); }
    catch (e) { this.ctx.log('warn', `„${file.name}“ liegt nur auf diesem Rechner: ${(e as Error).message}`); }
    await this.refresh(); return id;
  }
  async load(id: string): Promise<Tape> { const d = await this.ctx.docs.read<TapeFile>(id); if (!d) throw new Error('Diese Aufzeichnung gibt es nicht mehr.'); const t = Tape.fromFile(d.body); t.name = d.head.name; return t; }
  async remove(id: string) { await this.ctx.docs.remove(id); await this.refresh(); }

  // ---------------------------------------------------------------- Wiedergeben
  /** Spielt eine Aufnahme im echten Spiel nach: dieselbe Szene von vorn, dieselben Eingaben, Schritt für Schritt. `to` rechnet erst schnell dorthin und hält dann an. */
  async play(tape: Tape, o: { to?: number; run?: boolean } = {}): Promise<void> {
    const kit = this.ctx.game.need(), here = this.replay; if (this.recording) await this.stop();
    const { base } = tape.origin, to = o.to === undefined ? tape.first : Math.max(tape.first, Math.min(tape.ticks, Math.round(o.to)));
    if (here?.world && here.tape === tape && here.state !== 'loading' && here.world === kit.world && (here.world.state.tick <= to || this.back(here, to))) { this.part().mute(true); here.until = o.run ? null : to; here.state = 'rushing'; this.goal = to; kit.clock.paused = true; this.tell('state'); return; }
    const notes: string[] = [], now = this.ctx.project.toJSON().sections; if (!same(clean(now), clean(tape.origin.project))) notes.push('Das Projekt hat sich seit der Aufnahme geändert. Abweichungen können daher kommen.');
    const r: Replay = { tape, world: null, state: 'loading', until: o.run ? null : to, split: null, notes }; this.replay = r; this.goal = to; this.points = []; this.tell('state'); const mark = bookmark(this.ctx);
    try {
      kit.clock.paused = true;
      const armed = (w: World) => { r.world = w; this.part(kit).mute(true); this.part(kit).settle(); this.lend(tape.origin.mode); const d = tape.differs(tape.first, w.state, this.part(kit).seed(w)); if (d.length) r.split = { t: tape.first, parts: d, text: 'Schon der Anfang ist anders: Held, Karte oder Spielregeln haben sich seit der Aufnahme geändert.' }; };
      if (!base) await this.part(kit).begin(tape.origin, armed); else { const s = this.states(); if (!s) throw new Error('Diese Aufnahme beginnt mit einem Testzustand, und das Modul dafür fehlt in dieser Fassung.'); await s.restore(base.file); armed(this.ctx.game.needWorld()); }
      mark(`Aufzeichnung abspielen: ${tape.name || tape.place}`); if (this.replay !== r) return; this.ctx.game.mode = 'edit'; r.state = 'rushing'; this.tell('state');
    } catch (e) { if (this.replay === r) { this.replay = null; this.giveBack(); } this.tell('state'); throw e; }
  }
  /** Die Welt steht auf einem anderen Stand, als das Band erwartet: Ein Testzustand wurde geladen. Kennt das Band diese Lage, spult es zurück; sonst beginnt ein neues, das mit diesem Zustand anfängt. */
  private resume(w: World) {
    const t = w.state.tick, tape = this.tape, kit = this.ctx.game.need(); if (w !== kit.world) return;
    if (w === this.world && tape && t < tape.ticks && t >= tape.first && !tape.differs(t, w.state, this.part().seed(w)).length) { tape.rewind(t); if (this.since !== null) this.since = Math.min(this.since, t); this.watcher = new Watcher(tape, tape.origin.hero.id, this.part()); this.watcher.paths = this.settings.paths; return; }
    const s = this.states(); if (!s) { this.world = null; this.torn = 'Die Rückschau endet hier, weil die Welt auf einen anderen Stand gesetzt wurde.'; this.tell('state'); return; }
    this.since = null; this.reported.clear(); this.due = null; try { this.open(w, kit, { t, file: s.toFile(s.capture()) }); } catch (e) { this.world = this.tape = null; this.torn = `Dieser Stand lässt sich nicht mitschreiben: ${(e as Error).message}`; this.tell('state'); }
  }
  /** Eigene Schalter des Benutzers (Unverwundbar …), solange die der Aufnahme gelten */ private own: Mode | null = null;
  private lend(mode: unknown) { const p = this.part(); this.own ??= p.mode; p.dress(mode as Mode | undefined); }
  private giveBack() { const { own } = this; this.own = null; if (own && this.ctx.game.kit) this.part().dress(own, !!this.ctx.game.kit.world); }
  private goal = 0;
  /** Haltepunkte der laufenden Wiedergabe: Mit ihnen springt sie zurück, ohne die Szene neu zu laden. */ private points: { t: number; s: unknown; mode: Mode }[] = [];
  /** Exakte Zustände liefert das Modul „Testzustände“, sofern es da ist. */ private states(): { capture(): unknown; toFile(s: unknown): unknown; restoreNow(s: unknown): unknown; restore(s: unknown): Promise<unknown> } | null { try { return this.ctx.game.need().part('states'); } catch { return null; } }
  private remember(w: World) { const r = this.replay; if (!r || r.world !== w || (w.state.tick % POINT && w.state.tick !== r.tape.first) || r.split || this.points.some((p) => p.t === w.state.tick)) return; const s = this.states(); if (!s) return; this.points.push({ t: w.state.tick, s: s.capture(), mode: this.part().mode }); if (this.points.length > 40) this.points = this.points.filter((_p, i) => i % 2 === 0); }
  /** Springt in derselben Welt zurück; false = kein Haltepunkt davor */
  private back(r: Replay, to: number): boolean { const p = [...this.points].reverse().find((x) => x.t <= to), s = this.states(); if (!p || !s || !r.world || r.world.state.tick < p.t) return false; try { if (!s.restoreNow(p.s)) return false; this.part().settle(); this.lend(p.mode); } catch { return false; } if (r.split && r.split.t > p.t) r.split = null; return this.ctx.game.kit?.world === r.world; }
  private before(w: World) {
    if (this.settings.on && !this.torn && (w !== this.world || w.state.tick !== this.tape?.ticks)) this.resume(w);
    this.remember(w);
    const r = this.replay; if (!r || r.world !== w || r.state === 'done') return; const t = w.state.tick + 1; if (t > r.tape.ticks) return; const { id } = r.tape.origin.hero;
    for (const o of within(r.tape.orders, t)) w.command(id, structuredClone(o.c)); const { history } = this.ctx, cut = within(r.tape.patches, t)[0]; history.quiet++; try { for (const o of within(r.tape.tools, t)) if (!replayable(o.id)) r.notes.push(`${o.id}: wird beim Nachspielen nicht ausgeführt, denn der Befehl greift über die Szene hinaus.`); else if (!cut || !IN_PATCH.test(o.id)) this.ctx.commands.run(o.id, ...o.args).catch((e) => r.notes.push(`${o.id}: ${(e as Error).message}`)); } finally { history.quiet--; } if (cut) { try { this.part().place(cut); } catch (e) { return this.broken(r, t, e as Error); } /* Auch das Band dieser Wiedergabe soll sich nachspielen lassen. */ if (this.tape && this.world === w) this.tape.patches.push(cut); }
    w.inputs.set(id, r.tape.input(t));
  }
  /** Ein Eingriff aus der Datei ließ sich nicht setzen. Er kann die Welt halb umgebaut haben: zurück zum letzten Haltepunkt, und die Wiedergabe endet. */
  private broken(r: Replay, t: number, e: Error) {
    const back = this.back(r, t - 1); this.quit(); const { clock } = this.ctx.game.need(); clock.paused = true;
    this.ctx.log('error', `Die Aufzeichnung ist bei ${timeText(t)} beschädigt, die Wiedergabe endet hier (${e.message}).${back ? '' : ' Starte die Szene neu, ehe du weiterarbeitest.'}`);
  }
  private check(w: World) {
    const r = this.replay!, t = w.state.tick; if (t > r.tape.ticks) return;
    if (!r.split) { const d = r.tape.differs(t, w.state, this.part().seed(w)); if (d.length) { r.split = { t, parts: d, text: this.explain(r.tape, w, t) }; this.tape?.events.push({ t, k: 'fault', text: `Abweichung von der Aufnahme: ${d.join(', ')}` }); this.tell('state'); } }
    if (t === r.tape.ticks) { r.state = 'done'; this.part().mute(false); this.giveBack(); this.ctx.game.need().clock.paused = true; this.tell('state'); }
  }
  /** Welche Figur steht woanders als damals? */
  private explain(tape: Tape, w: World, t: number): string {
    const f = tape.frameAt(t); if (!f || t - f.t > 5) return ''; let worst = { d: 0, text: '' };
    for (let i = 0; i < f.a.length; i += FRAME_WIDTH) { const a = w.actor(f.a[i]!), name = tape.cast[f.a[i]!]?.name ?? `Figur ${f.a[i]}`; if (!a) return `${name} fehlt.`; const d = Math.hypot(a.x - f.a[i + 1]!, a.z - f.a[i + 2]!), hp = Math.abs(a.hp - f.a[i + 4]!); if (d > worst.d && d > 0.3) worst = { d, text: `${name} steht ${d.toFixed(1).replace('.', ',')} m neben der Aufnahme.` }; else if (hp > 1 && !worst.text) worst = { d: 0, text: `${name} hat ${Math.round(a.hp)} statt ${f.a[i + 4]} Leben.` }; }
    return worst.text;
  }
  /** Je Bild: schneller Vorlauf und Halt am Ziel */
  private drive() {
    const r = this.replay, kit = this.ctx.game.kit; if (!r?.world || !kit || r.state === 'done' || r.state === 'loading') return; if (kit.world !== r.world) { this.replay = null; this.giveBack(); this.tell('state'); return; }
    if (r.state === 'rushing') {
      if (r.world.state.tick < this.goal) this.part().rush(r.world, 24, () => r.world!.state.tick >= this.goal || this.replay !== r);
      if (this.replay === r && r.world.state.tick >= this.goal) { const ended = (r.state as Replay['state']) === 'done' || r.world.state.tick >= r.tape.ticks; if (ended) { r.state = 'done'; this.part().mute(false); this.giveBack(); } if (!ended) r.state = 'running'; this.part().reopen(r.world); kit.clock.paused = r.until !== null || ended; } this.tell('state');
    }
  }
  /** Weiterlaufen lassen oder anhalten */ toggle() { const c = this.ctx.game.need().clock; c.paused = !c.paused; this.tell('state'); }
  /** Beendet die Führung durch die Aufnahme; ab hier spielt der Benutzer selbst weiter. */
  takeOver() { const r = this.replay; if (!r?.world) throw new Error('Es läuft keine Wiedergabe.'); const w = r.world; this.replay = null; this.part().mute(false); this.giveBack(); const i = w.inputs.get(r.tape.origin.hero.id); if (i) w.inputs.set(r.tape.origin.hero.id, { ...i, mx: 0, mz: 0, buttons: 0 }); this.part().reopen(w); const k = this.ctx.game.need(); k.clock.paused = false; k.view.free = false; this.ctx.game.mode = 'play'; this.tell('state'); }
  /** Bricht die Wiedergabe ab, die Szene bleibt stehen. */ quit() { if (!this.replay) return; if (this.replay.world) { this.part().mute(false); this.giveBack(); } this.replay = null; this.tell('state'); }
  /** Wartet, bis die Wiedergabe am Ziel oder am Ende ist. */
  settled(signal?: AbortSignal): Promise<Split | null> { const r = this.replay; if (!r) return Promise.resolve(null); return new Promise((ok, no) => { const f = () => { if (signal?.aborted) { end(); no(new Error('Abgebrochen')); } else if (r.state === 'done' || (this.replay === r && r.state === 'running' && r.until !== null)) { end(); ok(r.split); } else if (this.replay !== r) { end(); no(new Error('Die Wiedergabe wurde beendet.')); } }, t = setInterval(f, 40), end = () => clearInterval(t); f(); }); }
}
const clean = (s: Record<string, unknown>) => JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(s).filter(([, v]) => v && JSON.stringify(v) !== '{}'))));
/** Einträge genau dieses Schritts; die Listen sind nach Schritten geordnet. */
export function within<T extends { t: number }>(l: readonly T[], t: number): T[] { let a = 0, b = l.length; while (a < b) { const m = (a + b) >> 1; if (l[m]!.t < t) a = m + 1; else b = m; } const out: T[] = []; for (; a < l.length && l[a]!.t === t; a++) out.push(l[a]!); return out; }
const decks = new WeakMap<Ctx, Deck>();
export function deckOf(ctx: Ctx): Deck { let d = decks.get(ctx); if (!d) decks.set(ctx, (d = new Deck(ctx))); return d; }
