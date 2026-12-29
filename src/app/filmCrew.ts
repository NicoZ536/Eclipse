/**
 * Ein Film, den mehrere aus der Gruppe zugleich sehen: gemeinsam beginnen, gemeinsam überspringen, gemeinsam enden (docs/ZUSAMMENSPIEL.md, „Filme“).
 * Gezählt und entschieden wird auf dem Server (server/social/Reels.ts); hier steht nur, wie weit dieses Gerät ist und was der Server zuletzt sagte.
 * Antwortet er nicht oder ist niemand sonst da, läuft der Film wie allein. Keine Frist hängt allein am Server.
 */
import { SOCIAL, type FilmAt, type FilmVerdict, type SocialClientMsg, type SocialServerMsg } from '../contracts/social';

export interface FilmCrewHost { send(m: SocialClientMsg): boolean; /** Leitung steht, und in der Gruppe ist noch jemand da */ shared(): boolean }
export interface FilmVotes { /** so viele sehen den Film */ n: number; /** so viele wollen überspringen */ yes: number; /** … dieser Spieler auch */ mine: boolean }
type View = Extract<SocialServerMsg, { t: 'film' }>;
/** So lange wartet der Anfang auf die erste Antwort (s) */ const HUSH = 2; /** Bleibt eine Zusage unbestätigt, geht sie noch einmal hinaus (s) */ const AGAIN = 1.5; /** So viel länger als der Server wartet dieses Gerät, falls dessen Bescheid ausbleibt (s) */ const SLACK = 3;

export class FilmCrew {
  private film = ''; private on: FilmAt | null = null; private skip = false; private away = false; private view: View | null = null; private verdict: FilmVerdict | null = null; private toldAt = -Infinity; private since = 0; private was = false;
  /** Es wird übersprungen: wirkt sofort, nicht erst mit dem nächsten Bild, damit der Film überall zugleich endet */ onSkip: (() => void) | null = null;
  constructor(private h: FilmCrewHost, private now: () => number = () => performance.now() / 1000) {}
  /** Dieser Film steht nach dem Ergebnis bevor: Wer schon weiter ist, wartet kurz. null = doch nicht. Darf in jedem Bild gerufen werden. */
  expect(film: string | null) { if (this.on && this.on !== 'soon') return; if (!film) { if (this.on) this.close(); return; } if (this.on && this.film === film) return; this.begin(film, 'soon'); }
  /** Der Film ist bestellt und baut sich vor */ open(film: string) { this.begin(film, 'load'); }
  private begin(film: string, on: FilmAt) { const same = this.film === film && this.on; this.film = film; this.on = on; this.skip = this.away = false; this.verdict = null; if (!same) this.view = null; this.since = this.now(); this.was = this.h.shared(); this.tell(); }
  /** ready: könnte beginnen · run: läuft · end: am Haltepunkt, das Danach ist bereit */
  at(on: 'ready' | 'run' | 'end') { if (!this.on || this.on === on) return; this.on = on; this.since = this.now(); this.tell(); }
  /** Sieht gerade nicht hin: Seite verdeckt oder Telefon hochkant. Solange zählt er nicht mit. */
  rest(v: boolean) { if (!this.on || this.away === v) return; this.away = v; this.tell(); }
  close() { if (!this.on) return; this.on = 'out'; this.tell(); this.on = null; this.film = ''; this.view = null; this.verdict = null; this.skip = this.away = false; }
  private tell() { this.toldAt = this.now(); if (this.on && this.h.shared()) this.h.send({ t: 'film', film: this.film, on: this.away && this.on !== 'out' ? 'away' : this.on, skip: this.skip }); }

  private act() { if (this.on !== 'soon' && this.skipped) this.onSkip?.(); }
  hear(m: View) { if (!this.on || m.film !== this.film) return; if (m.over) this.verdict = m.over; else { this.view = m; if (m.mine !== this.skip && this.now() - this.toldAt > AGAIN) this.tell(); } this.act(); }
  /** Gruppe oder Leitung haben sich geändert. Neu dabei oder wieder da: noch einmal melden. */
  changed() { if (!this.on) return; const v = this.h.shared(); if (v === this.was) return; this.was = v; this.view = null; if (v) this.tell(); this.act(); }
  /** Die Leitung steht wieder: Der Server hat uns vergessen. */ again() { if (!this.on) return; this.view = null; this.was = this.h.shared(); this.tell(); }

  /** Sieht ihn noch jemand? */ get together() { return !this.verdict && !!this.view && this.view.n > 1 && this.h.shared(); }
  get votes(): FilmVotes | null { const v = this.view; if (!v || !this.together) return null; return { n: v.n, yes: Math.max(0, Math.min(v.n, v.yes + (this.skip === v.mine ? 0 : this.skip ? 1 : -1))), mine: this.skip }; }
  /** Auf wen der Anfang noch wartet */ get waits(): readonly string[] { return this.on === 'ready' ? this.view?.wait ?? [] : []; }
  /** Halten hat den Ring gefüllt. true = zählt als Stimme, der Film läuft weiter; false = niemand sonst sieht zu */
  vote(): boolean { if (!this.together) return false; this.skip = !this.skip; this.tell(); return true; }
  /** Alle haben zugestimmt, oder die Übrigen sind fort und dieser Spieler wollte schon */
  get skipped() { return this.verdict === 'skip' || (this.skip && !this.verdict && (!this.h.shared() || this.view?.n === 1)); }
  get mayStart() { if (!this.on || this.verdict || !this.h.shared() || this.view?.go) return true; const t = this.now() - this.since; return t > (this.view ? SOCIAL.filmStart + SLACK : HUSH); }
  get mayEnd() { return !this.together || (this.on === 'end' && this.now() - this.since > SOCIAL.filmEnd + SLACK); }
}
