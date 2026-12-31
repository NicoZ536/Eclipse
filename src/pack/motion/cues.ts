/** Auslöser eigener Filme im Spiel: beim Betreten eines Gebiets, an einer Stelle, nach einem Sieg oder nach einem anderen Film. In gemeinsamen Missionen ruhen sie, denn dort hält kein Film die Welt an; nur wer beim Betreten läuft, läuft auch dort: für alle gemeinsam, vor der Ankunft. */
import type { FilmId } from '../../contracts/film';
import { partyOf } from '../../app/chapterFilm';
import type { ViewHost } from '../section';
import type { CutsceneData, FilmDoc, UseDoc } from '../shape/cutscenes';

/** Trifft der Auslöser gerade zu? Reine Rechnung für Tests */
export function due(u: UseDoc | undefined, at: { region: string; won: boolean; x: number; z: number; ended: string | null }): boolean {
  if (!u) return false; switch (u.on) { case 'enter': return u.region === at.region; case 'win': return u.region === at.region && at.won; case 'near': return u.region === at.region && Math.hypot(u.x - at.x, u.z - at.z) <= u.r; case 'after': return at.ended === u.film; default: return false; }
}
/** Film vor der Ankunft einer Gruppe: der erste, der beim Betreten dieses Gebiets läuft und nicht schon gesehen ist */
export const beforeArrival = (list: readonly (readonly [string, Pick<FilmDoc, 'use'>])[], region: string, seen: (id: string) => boolean): string | null => list.find(([id, { use: u }]) => u?.on === 'enter' && u.region === region && !(u.once && seen(id)))?.[0] ?? null;
/** Merker im Spielstand: diesen eigenen Film schon gesehen */ export const seenFlag = (id: string) => `film_${id}`;
export class Cues {
  private list: [string, FilmDoc][] = []; /** in dieser Welt schon gezeigt */ private shown = new Set<string>(); private was: string | null = null; private ended: string | null = null; private wait = 0; private off: (() => void) | null = null; /** Der Editor zeigt gerade selbst etwas */ quiet = false;
  constructor(private host: ViewHost) {}
  set(d: Readonly<CutsceneData>) {
    this.list = Object.entries(d.films).filter(([, f]) => f.own && f.use && f.use.on !== 'call' && f.use.on !== 'replace'); const { app } = this.host; if (app) app.ownDepart = this.list.length ? (region, seen) => beforeArrival(this.list, region, (id) => !!app.profile.story.flags[seenFlag(id)] || seen(id)) as FilmId | null : null;
    if (this.list.length && !this.off) this.off = this.host.on('frame', ({ dt }) => this.look(dt)); else if (!this.list.length && this.off) { this.off(); this.off = null; }
  }
  world() { this.shown.clear(); this.ended = null; this.wait = 0.8; }
  private look(dt: number) {
    const { host } = this, { app } = host, now = host.film.playing; if (this.was && !now) this.ended = this.was; this.was = now; if (now || this.quiet || app.screen !== 'game') return; const s = app.session, me = s?.state.actors.find((a) => a.id === s.localId); if (!s || !me || !app.prolog || app.prolog.filming || app.prolog.going || app.line.seated) return; if ((this.wait -= dt) > 0) return;
    const at = { region: s.state.run.regionId, won: s.state.run.phase === 'victory', x: me.x, z: me.z, ended: this.ended }; this.ended = null; const { flags } = app.profile.story;
    for (const [id, f] of this.list) { const u = f.use!; if (this.shown.has(id) || !due(u, at) || ('once' in u && u.once && flags[seenFlag(id)])) continue; const cast = partyOf(s); if (!cast) return; if (u.on !== 'after') this.shown.add(id); if ('once' in u && u.once) { flags[seenFlag(id)] = 1; (app as unknown as { touch(): void }).touch(); } this.wait = 0.5; app.prolog.interlude(id as FilmId, cast); return; }
  }
}
