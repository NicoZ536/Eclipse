import type { AudioApi, GameSession, ScreenId } from '../../../contracts/app';
import type { Tone } from '../../../contracts/sim';
import type { Bank } from '../../../audio/bank';
import type { BusName, Cue, LoopCue, Part, Point } from '../../../audio/desk';
import type { Ducking } from '../../../audio/ducking';
import { infoOf } from '../../../audio/mix';
import type { Reverb } from '../../../audio/reverb';
import type { RoomClass, RoomMap } from '../../../audio/rooms';
import { PIECES } from '../../../audio/manifest';
import type { Score, ScoreInput, ScoreState, State } from '../../../audio/score';
import { dbToGain } from '../../../audio/space';
import { type Moment, type MusicPlan, SOUND_BUSES, type SoundBus, type SoundEdit, type SqueezeEdit } from '../../shape/sounds';

/** Innenteile der Klangausgabe, die im Spiel privat sind. Sie stehen nur hier, damit eine Umbenennung an einer Stelle auffällt (tests/pack.sounds.test.ts prüft sie). */
export interface Voice { name: string; group: string; prio: number; vol: number; dist: number; start: number; src: AudioBufferSourceNode; gain: GainNode; until: number; id?: string; rate: number; range: number; fade?: number; pan?: AudioParam }
export interface LoopRun { id: string; cue: LoopCue; loud: number; wall: number; on: boolean; live: { src: AudioBufferSourceNode; gain: GainNode; pan: StereoPannerNode | null; base: number } | null }
export interface DeckRun { el: HTMLAudioElement; track: { paused: boolean; ended: boolean; position(t: number): number | null } | null; bed: { gain: GainNode } | null; stems: GainNode[]; gain: GainNode; file: string; level: number; trim: number; section: number; set: string }
export interface DeckSide { decks: DeckRun[]; current: DeckRun | null; want(file: string | undefined, loop: boolean, trim: number, dt: number, cue?: object, fall?: number): void; voice(v: { level: number; bed: number; at: number }): void; readonly layered: boolean; readonly barTime?: number }
export interface Wish { person: string; tone: Tone; rank: number; at?: Point; dist: number; up: number }
export interface UtterRun { playing: { src: AudioBufferSourceNode; gain: GainNode; at: number } | null; pick(w: Wish): string | undefined; start(w: Wish): Promise<void>; say(person: string | null, tone: Tone, text: string, dialog: string): void; stop(): void; close(id?: string): void }
export interface FilmPiece { file: string; gain: number; speed: number }
export interface Engine {
  ctx: AudioContext | null; bank: Pick<Bank, 'has' | 'hasFile' | 'duration' | 'failed' | 'load' | 'pick' | 'bytes' | 'takes'> & { known: Map<string, unknown> }; desk: { duck: Ducking }; parts: Part[]; score: Score; rooms: RoomMap | null; lot: string; tape: { place(p: FilmPiece, b: AudioBuffer): void; live: Set<{ src: AudioBufferSourceNode }>; on: boolean } | null;
  mixer: { inputs: Record<BusName, GainNode>; bed: AudioNode; sliders: { air: GainNode }; music: GainNode; voice: GainNode; hall: GainNode; hallReturn: GainNode; duck: Ducking };
  player: { voices: Voice[]; again: boolean; play(c: Cue): boolean; ear: Point; stop(id: string, fade?: number): void; crowded(now: number, prio: number): boolean };
  loops: { all: Map<string, LoopRun>; want(id: string, c: LoopCue): void; start(l: LoopRun, hold: boolean): void; stop(l: LoopRun): void };
  reverb: Omit<Reverb, 'load' | 'fit' | 'enter'> & { halls: { room: RoomClass; send: GainNode; out: GainNode }[]; done: { room: RoomClass; buffer: AudioBuffer }[]; now: { room: RoomClass } | null; map: unknown; free(h: unknown): void; load(m: RoomMap): Promise<void>; fit(r: RoomClass): void; enter(r: RoomClass): void };
  utter: UtterRun; preload: { key: string; ask(name: string, vital?: boolean): void; soon(name: string): boolean }; decks: { music?: DeckSide; ambience?: DeckSide };
  open(c: AudioContext): void; film(): unknown; unlock(): void; handle(e: unknown, g: GameSession): void; update(g: GameSession | null, s: ScreenId, dt: number): void; ui(n: string, v?: number): void; stir(n: { who?: string; what?: string }): void;
}
/** Lage der Musik zu einem Zustand der Partitur; Sieg und Niederlage behalten ihr Stück */
const MOMENT: Partial<Record<State, Moment>> = { menu: 'calm', still: 'calm', roam: 'calm', tense: 'calm', gate: 'calm', fight: 'fight', high: 'fight', boss: 'boss', after: 'after' };
/** Zustand mit dem festgelegten Stück. `db` und `fade` liest der Plattenteller. */ export type Led = ScoreState & { db?: number; fade?: number };
export function lead(plans: Readonly<Record<string, MusicPlan>>, r: ScoreState, i: Pick<ScoreInput, 'region' | 'screen'>): Led {
  const plan = plans[i.region ?? (r.piece === 'title' ? 'title' : '')], m = MOMENT[r.state], cue = m && r.piece ? plan?.[m] : undefined; if (!plan) return r; const fade = plan.fade === undefined ? {} : { fade: plan.fade };
  if (!cue || (cue.piece && !PIECES[cue.piece])) return { ...r, ...fade }; return { ...r, ...fade, piece: cue.piece, ...(cue.db ? { db: cue.db } : {}) };
}
export const semitones = (st: number) => 2 ** (st / 12);

/** Hält die Klangausgabe an wenigen Stellen fest: Einstellungen je Klang, ein Regler je Bus, die drei Verdichter. Ohne Einträge klingt alles wie zuvor. */
export class Grip {
  /** Einstellungen je Klangkennung */ edits = new Map<string, SoundEdit>(); /** Kennung zu einer Datei von Laut und Film */ readonly voiceOf = new Map<string, string>(); /** Ausgleich in dB, wenn eine fremde Aufnahme anders laut ist */ readonly even = new Map<string, number>();
  readonly faders = {} as Record<SoundBus, GainNode>; /** dB je Bus */ buses: Partial<Record<SoundBus, number>> = {}; /** Zuschlag der Prüfung, linear: stumm und solo */ trial: Partial<Record<SoundBus, number>> = {};
  squeezers: DynamicsCompressorNode[] = []; squeeze: SqueezeEdit[] = []; private first: SqueezeEdit[] = []; roomDb = new Map<string, number>();
  /** vorübergehend stumme Klänge (Prüfung) */ readonly hush = new Set<string>();
  /** hört mit: jeder Auftrag und die Stimme daraus, null = nicht erklungen */ heard: ((c: Cue, v: Voice | null) => void) | null = null;
  /** Musik je Gebiet und Lage */ music: Readonly<Record<string, MusicPlan>> = {}; /** was die Partitur ohne Festlegung wollte */ plain: ScoreState | null = null; private led: DeckSide | null = null;
  private ears = new Set<() => void>(); wired = false;
  constructor(readonly e: Engine) { const open = e.open; e.open = (c) => { const made: DynamicsCompressorNode[] = [], make = c.createDynamicsCompressor; c.createDynamicsCompressor = function () { const n = make.call(this); made.push(n); return n; }; try { open.call(e, c); } finally { c.createDynamicsCompressor = make; } this.wire(c, made); }; const film = e.film; e.film = () => { const t = film.call(e); this.tape(); return t; }; if (e.tape) this.tape(); }
  /** Läuft `fn`, sobald der Ton frei ist */ whenOpen(fn: () => void) { if (this.wired) fn(); else this.ears.add(fn); }

  private wire(c: AudioContext, made: DynamicsCompressorNode[]) {
    const { e } = this, m = e.mixer; this.wired = true;
    for (const b of Object.keys(m.inputs) as BusName[]) { const f = c.createGain(); f.connect(m.inputs[b]); m.inputs[b] = f; this.faders[b] = f; }
    m.bed.disconnect(); m.bed.connect(this.faders.air); this.faders.music = m.music; this.faders.voice = m.voice; this.faders.hall = m.hallReturn;
    this.squeezers = made.slice(0, 3); this.first = this.squeezers.map((s) => ({ threshold: s.threshold.value, ratio: s.ratio.value, attack: s.attack.value, release: s.release.value }));
    this.score(); this.player(); this.loops(); this.utter(); this.hall(); this.mix(0); this.press(); for (const fn of this.ears) fn(); this.ears.clear();
  }
  private score() { const s = this.e.score, update = s.update; s.update = (i) => lead(this.music, (this.plain = update.call(s, i)), i); }
  /** Pegel und Übergang der festgelegten Musik. Bosstod und Abbruch schneiden weiter so schnell, wie das Spiel es will. */
  private turn() { const m = this.e.decks.music; if (!m || m === this.led) return; this.led = m; const want = m.want; m.want = (file, loop, trim, dt, cue, fall) => { const { db, fade } = (cue ?? {}) as Partial<Led>; want.call(m, file, loop, db ? trim * dbToGain(db) : trim, dt, cue, fall ?? (fade ? 3 / fade : undefined)); }; }
  private tune<T extends { name: string; rate?: number; bus: BusName; range?: number; db?: number }>(c: T): T { if (this.hush.has(c.name)) return { ...c, db: -200 }; const t = this.edits.get(c.name); if (!t || (t.pitch === undefined && !t.bus && t.range === undefined)) return c; return { ...c, rate: t.pitch ? (c.rate ?? 1) * semitones(t.pitch) : c.rate, bus: t.bus ?? c.bus, range: t.range ?? c.range }; }
  private player() {
    const p = this.e.player, play = p.play; p.play = (c) => {
      const cue = p.again ? c : this.tune(c), last = p.voices[p.voices.length - 1], ok = play.call(p, cue), v = p.voices[p.voices.length - 1], fresh = ok && v && v !== last ? v : null;
      if (fresh) this.repeat(fresh, cue); this.heard?.(cue, fresh); return ok;
    };
  }
  /** Einzelklang mehrmals hintereinander, ohne Lücke */
  private repeat(v: Voice, c: Cue) {
    const n = this.edits.get(c.name)?.repeat ?? 1, b = v.src.buffer; if (n < 2 || !b || c.len !== undefined || c.end !== undefined) return; v.src.loop = true; v.src.loopStart = 0; v.src.loopEnd = b.duration; const end = v.start + (b.duration * Math.round(n)) / v.src.playbackRate.value; v.src.stop(end); v.until = end + 0.2;
  }
  private loops() {
    const l = this.e.loops, { want, start } = l; l.want = (id, c) => want.call(l, id, this.tune(c)); l.start = (r, hold) => { start.call(l, r, hold); if (r.live && this.edits.get(r.cue.name)?.loop === false) r.live.src.loop = false; };
  }
  /** Stand der laufenden Dauerklänge vor einer Änderung, für `follow` */
  running(): { l: LoopRun; level: number; loop: readonly [number, number][]; edit: SoundEdit }[] { return this.wired ? [...this.e.loops.all.values()].filter((l) => l.live).map((l) => { const s = infoOf(l.cue.name); return { l, level: s.level, loop: s.loop ?? [], edit: this.edits.get(l.cue.name) ?? {} }; }) : []; }
  /** Laufende Dauerklänge übernehmen eine Änderung sofort. Lautstärke und Schleife gehen im Lauf, ohne Aussetzer beim Ziehen; anderer Bus, andere Aufnahme und eine wieder eingeschaltete Schleife brauchen einen neuen Beginn. */
  follow(was: ReturnType<Grip['running']>) {
    for (const { l, level, loop, edit } of was) {
      const v = l.live, now = this.edits.get(l.cue.name) ?? {}, s = infoOf(l.cue.name); if (!v) continue; if (now.bus !== edit.bus || JSON.stringify(now.files) !== JSON.stringify(edit.files) || (edit.loop === false && now.loop !== false)) { this.e.loops.stop(l); continue; }
      v.base *= dbToGain(s.level - level); v.src.loop = now.loop !== false; const at = loop.findIndex(([a, b]) => Math.abs(a - v.src.loopStart) < 1e-3 && Math.abs(b - v.src.loopEnd) < 1e-3), next = s.loop?.[Math.max(0, at)]; if (next) [v.src.loopStart, v.src.loopEnd] = next;
    }
  }
  private utter() {
    const u = this.e.utter, { pick, start } = u; let file: string | undefined;
    u.pick = (w) => { file = pick.call(u, w); if (file) { w.up += (this.edits.get(this.voiceOf.get(file) ?? '')?.db ?? 0) + (this.even.get(file) ?? 0); } return file; };
    u.start = async (w) => { const before = u.playing, done = start.call(u, w), f = file; await done; const st = this.edits.get(this.voiceOf.get(f ?? '') ?? '')?.pitch; if (st && u.playing && u.playing !== before) u.playing.src.playbackRate.value *= semitones(st); };
  }
  private tape() { const t = this.e.tape as (NonNullable<Engine['tape']> & { gripped?: boolean }) | null; if (!t || t.gripped) return; t.gripped = true; const place = t.place; t.place = (p, b) => { const e = this.edits.get(this.voiceOf.get(p.file) ?? ''), db = (e?.db ?? 0) + (this.even.get(p.file) ?? 0); place.call(t, db || e?.pitch ? { ...p, gain: p.gain * dbToGain(db), speed: p.speed * semitones(e?.pitch ?? 0) } : p, b); }; }
  private hall() { const r = this.e.reverb, fit = r.fit; r.fit = (room) => { fit.call(r, room); this.halls(); }; }
  /** Pegel der Hallräume */ halls() { for (const h of this.e.reverb.halls) h.out.gain.value = dbToGain(this.roomDb.get(h.room) ?? 0); }

  /** Setzt alle Busregler; `glide` in s */
  mix(glide = 0.03) { if (!this.wired) return; const t = this.e.ctx!.currentTime; for (const b of SOUND_BUSES) { const g = this.faders[b].gain, v = dbToGain(this.buses[b] ?? 0) * (this.trial[b] ?? 1); if (glide) g.setTargetAtTime(v, t, glide); else g.value = v; } }
  press() { this.squeezers.forEach((n, i) => { const d = this.first[i]!, s = this.squeeze[i] ?? {}; for (const k of ['threshold', 'ratio', 'attack', 'release'] as const) n[k].value = s[k] ?? d[k]!; }); }
  /** Werte der Verdichter ohne Änderung */ get rest(): readonly SqueezeEdit[] { return this.first; }
  /** Je Bild: Tonhöhe und Schleife gestreamter Stücke. Zerlegte Musik läuft auf der Uhr des Takts und behält ihre Tonhöhe. */
  frame() {
    this.turn();
    for (const side of [this.e.decks.ambience, this.e.decks.music]) for (const d of side?.decks ?? []) { if (!d.file || d.track) continue; const e = this.edits.get(this.voiceOf.get(d.file) ?? ''), rate = semitones(e?.pitch ?? 0); if (d.el.playbackRate !== rate) { d.el.preservesPitch = false; d.el.playbackRate = rate; } }
  }
  /** Neue Aufnahmen holen: Die Klangausgabe plant ihre Ladeliste neu. */
  reload(names: Iterable<string>) { const { e } = this; if (!this.wired) return; e.bank.known.clear(); e.lot = ''; e.preload.key = ''; for (const n of names) if (!e.bank.has(n)) e.preload.soon(n); }
}
const grips = new WeakMap<object, Grip>();
/** Der eine Zugriff auf die Klangausgabe, geteilt von Paket und Editor */
export function gripOf(a: AudioApi): Grip { let g = grips.get(a); if (!g) grips.set(a, (g = new Grip(a as unknown as Engine))); return g; }
