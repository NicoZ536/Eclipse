/**
 * Der Anfang: Film „Die Kette“, erste Mission, Szene „Die Laterne“, Aufwachen am Feuer. Bauplan: docs/ANFANG.md
 * Die Welten bauen sich hinter dem Film auf. Läuft keiner (Platzhalter, Fehler), deckt das gewöhnliche Ladebild den Aufbau zu.
 */
import type { GameSession, LoadView, PrologApi, ScreenId } from '../contracts/app';
import type { ClassId, CompanionId } from '../contracts/ids';
import type { CharacterSave, ProfileSave } from '../contracts/meta';
import type { MapSpec } from '../contracts/sim';
import { FILM_SEEN, type FilmApi, type FilmCast, type FilmId, type FilmPlay } from '../contracts/film';
import { newCharacter } from '../meta/profile';
import { PROLOG_REST, completeProlog, ownsFound, prologDone, prologState, seasoned } from '../meta/prolog';
import { buildSetup } from '../meta/setup';
import { Companions } from '../sim/registry';
import { resumeProlog } from '../sim/world/prolog';
import { charts } from './charts';
import type { FilmDue } from './chapterFilm';
import { LocalSession } from './LocalSession';

/** Was die Ablaufsteuerung dafür hergibt */
export interface PrologHost {
  readonly profile: ProfileSave; readonly character: CharacterSave | null; readonly session: GameSession | null; readonly screen: ScreenId; /** In einer gemeinsamen Mission gilt nur deren Welt */ readonly roomed: boolean;
  spec(seed: number): MapSpec; hubSpec(): MapSpec; /** Zuflucht für den aktiven Wanderer */ home(): LocalSession;
  /** Räumt die bisherige Welt und Reste einer gemeinsamen Mission ab. false = gerade nicht möglich */ clear(): boolean;
  /** Baut eine Welt auf und liefert den Schritt hinein. `quiet`: ohne Ladebild, ein Film deckt den Aufbau */ stage(view: LoadView, make: () => GameSession, quiet: boolean, spec: MapSpec | null): Promise<() => void>;
  turn(s: ScreenId): void; failed(e: unknown): void; /** Spielstand geändert: melden und sichern */ changed(): void; /** Fragt, ob jetzt gespielt werden soll. false = niemand kann fragen */ offer(): boolean; enterHub(): void; prepareSounds(): void; /** Film bis zum Ende gesehen oder übersprungen */ filmed(id: FilmId): void;
}
/** Die Karte ist von Hand gebaut, der Startwert streut nur das Beiwerk. */ const SEED = 11;
/** Nach dem Ende der Mission: so lange wird das Bild dunkel, s */ const FADE = 0.8;
/** So lange wartet ein Film höchstens auf den Kartenhelfer, ehe die Karte im Hauptfaden entsteht, ms */ const CHART_MS = 8000;
export const isProlog = (s: GameSession | null): boolean => s instanceof LocalSession && s.map.scene === 'prolog';
/** Aldric geht mit; den Wächter begleitet Ilvara. */ const mateOf = (c: CharacterSave): CompanionId => (c.classId === 'guardian' ? 'c_arcanist' : 'c_guardian');

export class Prolog implements PrologApi {
  /** zählt die Abläufe: Ein neuer oder ein Abbruch entwertet den laufenden */ private nr = 0; private ending: GameSession | null = null; private dusk = 0; /** Ein Film oder der Weg in die nächste Welt ist unterwegs */ going = false;
  constructor(private film: FilmApi, private h: PrologHost) {}
  get active() { return isProlog(this.h.session) && this.h.screen === 'game' && this.ending !== this.h.session; }
  get filming() { return !!this.film.playing; }
  get canWatch() { const { h } = this, s = h.session; return !h.roomed && !this.film.playing && (!s || s.state.run.phase === 'hub'); }
  private get cast(): FilmCast { return this.castOf(this.h.character ?? newCharacter('', 'guardian')); }
  private castOf(c: CharacterSave): FilmCast { const id = mateOf(c); return { hero: { classId: c.classId, look: buildSetup(this.h.profile, c).look }, mate: { defId: id, look: Companions.get(id).look! } }; }

  /** Allein losspielen. true = Der Anfang übernimmt (oder fragt erst), false = ans Feuer */
  begin(): boolean {
    const { h } = this; if (!h.character || h.roomed) return false; const st = this.state();
    if (st === 'none' || (st === 'offer' && !h.offer())) return false; if (st === 'new') this.accept(); return true;
  }
  /** Es geht zuerst zu anderen: Der Anfang bleibt vermerkt und wird später angeboten. */
  passed() { if (this.h.character) this.state(); }
  /** Setzt die Frage einen Merker, wird gleich gespeichert: Ein ungesicherter Merker sähe nach der ersten gemeinsamen Mission aus wie ein eigener, abweichender Stand, und das Spiel fragte, welcher gelten soll. */
  private state() { const { h } = this, was = JSON.stringify(h.profile.story.flags), st = prologState(h.profile); if (was !== JSON.stringify(h.profile.story.flags)) h.changed(); return st; }
  /** Vor der ersten Einstellung: Bild und Karte im Hintergrund vorbereiten. Mit `cls` für ein neues Spiel, das immer am Anfang beginnt */
  prepare(cls?: ClassId) {
    const { profile: p, character } = this.h, f = p.story.flags, c = cls ? newCharacter('', cls) : character; if (!c || this.h.roomed || this.h.session || (!cls && (prologDone(p) || seasoned(p) || f[FILM_SEEN] || f[PROLOG_REST]))) return;
    charts.plan([this.h.spec(SEED)]); this.film.prepare('kette', this.castOf(c));
  }
  /** Karte der ersten Mission, falls das nächste Losspielen allein dorthin führt */
  get first(): MapSpec | null { const { profile: p, session, roomed } = this.h; return session || roomed || prologDone(p) || seasoned(p) ? null : this.h.spec(SEED); }
  accept() { const f = this.h.profile.story.flags; void this.road(!f[FILM_SEEN] && !f[PROLOG_REST], false); }
  /** Nein danke: Der Lohn gilt trotzdem, das Angebot kommt nicht wieder. */
  decline() { this.book(); this.h.enterHub(); }
  repeat() { if (this.canWatch && this.h.character) void this.road(false, true); }

  private async road(film: boolean, again: boolean) {
    const { h } = this, c = h.character; if (!c || !h.clear()) return; const rest = again ? 0 : h.profile.story.flags[PROLOG_REST] ?? 0;
    h.prepareSounds(); await this.cross(film ? [{ id: 'kette', cast: this.cast }] : [], { place: 'woods', scene: 'prolog' }, h.spec(SEED), () => {
      const s = new LocalSession(h.spec(SEED), buildSetup(h.profile, c), mateOf(c)); if (rest > 0) resumeProlog(s.world, rest, !ownsFound(c)); return s;
    });
  }
  /** Ein Film mitten in der Zuflucht; danach geht es dort weiter, wo man war. */
  interlude(id: FilmId, cast: FilmCast) { if (!this.film.playing) void this.show(id, cast); }
  /** Diesen Film schon vorbauen */
  ahead(id: FilmId, cast: FilmCast) { this.film.prepare(id, cast); }
  /** Film an einer Nahtstelle, dahinter baut sich die nächste Welt auf: nach einem Kapitel die eigene Zuflucht, beim Aufbruch das Gebiet. */
  closing(due: FilmDue, view: LoadView, spec: MapSpec | null, make: () => GameSession) { const l: FilmDue[] = []; for (let f: FilmDue | undefined = due; f; f = f.then) l.push(f); return this.cross(l, view, spec, make); }
  /** Von hier in eine neue Welt, mit Film dazwischen oder ohne. */
  private async cross(films: readonly FilmDue[], view: LoadView, spec: MapSpec | null, make: () => GameSession) {
    const { h, film } = this, nr = ++this.nr, last = films.at(-1)?.id; let ready!: (f: () => void) => void, broken!: (e: unknown) => void, enter: (() => void) | null = null, inside = false; this.going = true;
    const next = new Promise<() => void>((a, b) => { ready = a; broken = b; }); next.then((f) => { enter = f; }, () => {});
    const over = () => { if (inside || nr !== this.nr || !enter) return; inside = true; this.going = false; if (last === 'kette') this.seen(); enter(); };
    const end = films.length ? this.reel(films, { next, handover: over }, nr) : null, quiet = !!end && !!film.playing;
    if (quiet) { h.turn('film'); if (spec) await this.charted(spec, nr); if (nr !== this.nr) return; } h.stage(view, make, quiet, spec).then(ready, broken);
    await end; if (nr !== this.nr || inside) return; // übersprungen oder nicht zeigbar: sobald die Welt steht, geht es ohne Übergabe hinein
    try { await next; over(); } catch (e) { if (nr === this.nr) { this.nr++; this.going = false; film.stop(); h.failed(e); } }
  }
  /** Mehrere Filme laufen gleich nacheinander; erst der letzte gibt an die neue Welt ab. */
  private async reel(films: readonly FilmDue[], how: FilmPlay, nr: number) {
    for (const f of films) { if (nr !== this.nr) return; const end = await this.film.play(f.id, f.cast, f === films.at(-1) ? how : {}); if (nr === this.nr && end !== 'failed') this.h.filmed(f.id); }
  }
  /** Die Karte soll der Helfer rechnen, sonst stockt der Film. */
  private async charted(spec: MapSpec, nr: number) { charts.want(spec); for (const until = performance.now() + CHART_MS; !charts.has(spec) && !charts.off && nr === this.nr && performance.now() < until; ) await new Promise((ok) => setTimeout(ok, 60)); }
  private seen() { const { h } = this; if (!h.profile.story.flags[FILM_SEEN]) { h.profile.story.flags[FILM_SEEN] = 1; h.changed(); } }

  // ---- Während der Mission
  /** Je Bild: Rastpunkt merken, Ende erkennen */
  follow(dt: number) {
    const s = this.h.session; if (!s || !isProlog(s) || this.h.screen !== 'game') return; const run = s.state.run, { profile } = this.h, rest = run.prolog?.rest ?? 0;
    if (run.phase === 'active') { if (!prologDone(profile) && rest > (profile.story.flags[PROLOG_REST] ?? 0)) { profile.story.flags[PROLOG_REST] = rest; this.h.changed(); } return; }
    if (this.ending !== s) { this.ending = s; this.dusk = 0; this.book(); charts.plan([this.h.hubSpec()]); this.film.prepare('laterne', this.cast); } else if (this.dusk >= 0 && (this.dusk += dt) > FADE) { this.dusk = -1; void this.wake('laterne'); }
  }
  /** Aufwachen am Feuer; Reesa ist schon da. */
  private wake(film: FilmId | null) { return this.cross(film ? [{ id: film, cast: this.cast }] : [], { place: 'hub' }, this.h.hubSpec(), () => { const s = this.h.home(); s.world.mem.wake = true; return s; }); }
  /** Lohn und Merker, höchstens einmal */
  private book() {
    const { h } = this, c = h.character; if (!c || !completeProlog(h.profile, c)) return; const set = h.profile.settings; if (c.classId === 'guardian' && set.companion === 'c_guardian') set.companion = mateOf(c); // wer mitkam, bleibt
    h.changed();
  }
  skip() { if (!this.active) return; this.ending = this.h.session; this.dusk = -1; this.book(); void this.wake(null); }

  /** Den Anfangsfilm noch einmal ansehen; danach geht es dort weiter, wo man war. */
  watch() { if (this.canWatch) void this.show('kette', this.cast); }
  private async show(id: FilmId, cast: FilmCast) { const { h, film } = this, nr = ++this.nr, from = h.screen, end = film.play(id, cast); if (film.playing) h.turn('film'); const e = await end; if (nr !== this.nr) return; if (e !== 'failed') h.filmed(id); if (h.screen === 'film') h.turn(from); }

  /** Es kommt anders (Einladung, Titel, anderer Spielstand): Der Film endet sofort, der Rest des Ablaufs verfällt. */
  stop() { this.nr++; this.going = false; if (this.film.playing) this.film.stop(); }
}
