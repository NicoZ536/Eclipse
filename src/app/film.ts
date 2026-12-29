/** Steuerung der Filmszenen: Vorbau, Uhr, Ton, Balken, Überspringen, Übergabe an die Spielwelt. Löst immer auf und räumt immer auf. */
import type { AudioApi, RenderApi } from '../contracts/app';
import type { FilmApi, FilmCast, FilmEnd, FilmId, FilmPlay } from '../contracts/film';
import type { SettingsSave } from '../contracts/meta';
import { makeDeck, theDeck, type Deck } from '../film/deck';
import type { FilmCrew } from './filmCrew';
import { scriptLost, scriptOf, whenScript } from '../film/late';
import { createFilmScreen, type FilmScreen } from '../ui/film';

export interface FilmDeps { render: Pick<RenderApi, 'setBackdrop' | 'prepareFilm'>; audio: Pick<AudioApi, 'film' | 'unlock'>; root: HTMLElement; settings(): SettingsSave | null; /** Werkzeug und Tests */ screen?: FilmScreen; now?: () => number; /** Der Film soll gerade stillstehen (Telefon hochkant) */ rests?(): boolean; /** Wer aus der Gruppe ihn mit ansieht */ crew?(): FilmCrew | null }
/** Ton, der nicht rechtzeitig lädt, hält den Anfang höchstens so lange auf (s) */ const HEAR = 3;
/** So lange darf der Vorbau stillstehen und so lange insgesamt dauern (s): Langsame Geräte sollen den Film sehen, nicht verlieren */ const BUILD = 25, LONGEST = 180;
/** So lange darf ein Bild ausbleiben, ehe die Uhr ohne Bild weiterläuft; Takt des Wächters (s) */ const STALL = 1.2, WATCH = 0.2;
/** Warten am Haltepunkt, falls das Danach nie kommt (s) */ const NEVER = 90;
/** So lange vor dem Haltepunkt meldet er sich fertig (s): Sind alle gleichauf, hält der Film dort nicht erst an */ const NEAR = 0.7;
/** Abblenden beim Überspringen und Aufblenden danach (s) */ const OUT = 0.3, IN = 0.6;

class Run {
  readonly deck: Deck; readonly end: Promise<FilmEnd>; private done!: (e: FilmEnd) => void; private seen: number; private waited = 0; /** Vorbau: Zeit seit dem letzten Fortschritt */ private still = 0; private steps = 0; private resting = false; private held = false; private heldFor = 0; private ready: boolean; private given = false; /** Schlussbild ist bestellt */ private asked = false; private timer: ReturnType<typeof setInterval>; private frames = 0; /** Es kommen keine Bilder mehr */ private alone = false; over = false; private lock: { release(): Promise<void> } | null = null; private crew: FilmCrew | null; private look = () => { this.crew?.rest(!!globalThis.document?.hidden || this.resting); };
  constructor(id: FilmId, cast: FilmCast, private how: FilmPlay, private d: FilmDeps, private ui: FilmScreen, private left: (r: Run) => void) {
    this.end = new Promise((ok) => { this.done = ok; }); const s = d.settings(), k = (this.deck = makeDeck(id, cast)); k.calm = !!s?.reducedMotion; k.zoom = s?.cameraZoom ?? 1; theDeck.now = k; this.ready = !how.next; how.next?.then(() => { this.ready = true; }, () => { this.ready = true; });
    this.crew = d.crew?.() ?? null; this.crew?.open(id); if (this.crew) this.crew.onSkip = () => { if (!this.given) this.finish('skipped'); }; globalThis.document?.addEventListener?.('visibilitychange', this.look); this.seen = this.now(); k.onFrame = (dt) => this.frame(dt); this.timer = setInterval(() => this.guard(), WATCH * 1000);
    ui.open({ subtitles: () => this.d.settings()?.subtitles !== false || !this.heard, onSkip: () => { if (this.crew?.vote()) return false; this.finish('skipped'); return true; }, votes: () => this.crew?.votes ?? null, waits: () => this.crew?.waits ?? [] }); this.tone?.prepare(id); void (globalThis.navigator as Navigator | undefined)?.wakeLock?.request('screen').then((l) => { if (this.over) void l.release().catch(() => {}); else this.lock = l; }, () => {});
    try { d.render.setBackdrop({ kind: 'film', id, cast }); } catch (e) { console.warn('Film: kein Bild', e); k.stage = 'failed'; }
  }
  private now() { return (this.d.now ?? (() => performance.now()))() / 1000; }
  private get tone() { return this.d.audio.film?.() ?? null; }
  /** Ist die Erzählerin zu hören? Stumm, gesperrt oder nicht geladen tragen allein die Untertitel die Geschichte. */
  private get heard() { const s = this.d.settings(), v = s?.volume, tone = this.tone; return !s?.muted && (!v || (v.master > 0 && v.voice > 0)) && !!tone && (tone.audible ?? tone.time() !== null); }
  /** Wächter: Kommen keine Bilder mehr (3D-Bild entzogen, Übergabe erfolgt), läuft die Uhr mit Ton und Text allein weiter. */
  private guard() { if (this.over) return; const t = this.now(), gap = t - this.seen; if (globalThis.document?.hidden) { this.seen = t; return; } if (gap > (this.given || this.alone ? 0.05 : STALL)) { this.alone = !this.given; this.seen = t; this.step(Math.min(gap, 2)); } }
  private frame(dt: number) { this.seen = this.now(); this.frames++; this.alone = false; this.step(dt); }
  private step(dt: number) {
    if (this.over) return; const { deck: k, ui, crew } = this, { clock } = k, tone = this.tone; if (crew?.skipped && !this.given) return this.finish('skipped');
    if ((k.rolling || k.stage === 'ready') && this.d.rests?.()) { if (!this.resting && k.rolling) tone?.hold?.(null); this.resting = true; this.look(); return; }
    if (this.resting) { this.resting = false; this.look(); if (k.rolling) tone?.hold?.(clock.t); }
    if (!k.rolling) {
      if (!k.script.cuts.length) { const s = scriptOf(k.id); if (s) { k.script = s; tone?.prepare(k.id); } else if (scriptLost(k.id)) return this.finish('failed'); }
      this.waited += dt; this.still += dt; if (k.steps !== this.steps) { this.steps = k.steps; this.still = 0; }
      if (k.stage === 'failed' || this.still > BUILD || this.waited > LONGEST) return this.finish('failed');
      if (k.stage === 'ready' && k.script.cuts.length && (!tone || tone.ready || this.waited > HEAR)) { this.still = 0; /* ab hier wartet er höchstens auf andere */ crew?.at('ready'); if (!crew || crew.mayStart) { k.rolling = true; crew?.at('run'); tone?.start(); } } ui.frame(k, dt); return;
    }
    const { script } = k, sound = this.held ? null : tone?.time() ?? null; if (clock.behind(sound)) tone?.seek(clock.t); if (this.ready && clock.t >= script.hold - NEAR) crew?.at('end'); const free = this.ready && (!crew || crew.mayEnd); clock.step(dt, sound, free ? Infinity : script.hold);
    if (clock.t >= script.hold - 1e-6) { this.held = true; if (free) { if (k.lift === Infinity) k.lift = script.hold; /* nicht erst ab diesem Bild: Stockt es gerade, käme die Kamera sonst zu spät in der Spielsicht an */ } else if (!this.ready && (this.heldFor += dt) > NEVER) return this.finish('failed'); }
    ui.frame(k, dt); if (clock.t >= script.handover && !this.given) { if (this.how.handover && !this.asked && !this.alone) { this.asked = true; k.onDrawn = (p) => this.give(p); } else this.give(null); if (this.over) return; }
    if (clock.t >= script.dur) this.finish('done');
  }
  /** Übergabe an die Spielwelt: Das letzte Filmbild bleibt darüber liegen und blendet in sie über, das deckt auch ihr erstes Bild zu. */
  private give(picture: HTMLCanvasElement | null) {
    if (this.given || this.over) return; this.given = true; this.deck.onDrawn = null; if (picture) this.ui.melt(picture);
    try { this.how.handover?.(); } catch (e) { console.warn('Film: Übergabe', e); } if (!this.over) this.bars();
  }
  /** Nach der Übergabe zeichnet die Spielwelt: Die Balken fahren im Bildtakt der Anzeige auf. */
  private bars() { const raf = globalThis.requestAnimationFrame; if (!raf) return; let last = this.now(), n = this.frames; const go = () => { if (this.over) return; const t = this.now(), dt = Math.min(0.1, t - last); last = t; if (this.frames === n) { this.seen = t; this.step(dt); } n = this.frames; raf(go); }; raf(go); }
  finish(e: FilmEnd, now = false) {
    if (this.over) return; this.over = true; if (this.crew) { this.crew.onSkip = null; this.crew.close(); } globalThis.document?.removeEventListener?.('visibilitychange', this.look); clearInterval(this.timer); this.deck.onFrame = () => {}; this.deck.onDrawn = null; this.deck.over = true; this.tone?.stop(e === 'done' ? 1.2 : OUT); void this.lock?.release().catch(() => {}); this.lock = null;
    // Nach dem Überspringen bleibt es dunkel, bis das Danach zu sehen ist
    const until = this.how.next?.then(() => {}, () => {}) ?? Promise.resolve(); if (now || e === 'failed') this.ui.close(); else if (e === 'done') this.ui.close(this.deck.script.soft ?? 0.2); else this.ui.leave(OUT, IN, until);
    const out = () => { this.left(this); this.done(e); }; if (e === 'skipped' && !now) setTimeout(out, OUT * 1000); else out();
  }
}
export function createFilm(d: FilmDeps): FilmApi {
  let run: Run | null = null; const ui = d.screen ?? createFilmScreen(d.root); const left = (r: Run) => { if (run === r) run = null; if (theDeck.now === r.deck) theDeck.now = null; };
  return {
    get playing() { return run ? run.deck.id : null; },
    prepare(id, cast) { try { d.render.prepareFilm?.(id, cast); if (scriptOf(id)) d.audio.film?.().prepare(id); else void whenScript(id).then(() => { if (!run || run.deck.id === id) d.audio.film?.().prepare(id); }); } catch (e) { console.warn('Film: Vorbau', e); } },
    async play(id, cast, how = {}) { run?.finish('skipped', true); try { run = new Run(id, cast, how, d, ui, left); return await run.end; } catch (e) { console.warn('Film', e); run?.finish('failed', true); run = null; theDeck.now = null; ui.close(); return 'failed'; } },
    stop() { run?.finish('skipped', true); },
  };
}
