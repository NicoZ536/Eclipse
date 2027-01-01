/**
 * Veränderte und eigene Filme im echten Filmsystem. `SCRIPTS` liefert statt des Originals den veränderten Stand, die Kamerafahrten werden an Ort und Stelle getauscht, und um jeden Schauplatz
 * liegt eine dünne Hülle, die fremde Schnitte übersetzt und die Truppe (./troupe) nachrechnet. Ohne veränderte Filme hängt nichts davon im Spiel.
 */
import type { FilmCast, FilmId } from '../../contracts/film';
import type { CamPath } from '../../film/camera';
import { theDeck } from '../../film/deck';
import { addFilms, camOf, type Cut, cutAt, type Script, SCRIPTS } from '../../film/script';
import { FilmScene, films, filmSets } from '../../render/film/film';
import type { Make } from '../../render/film/sets';
import type { FilmSet, Shot } from '../../render/film/sets/common';
import type { FilmStage } from '../../render/film/stage';
import { type Compiled, type CutDoc, type CutsceneData, type FilmDoc, type Reel, GROUNDS, STAGE, compile, isOwn, merge, noLight, noVeils, setOf, sortKeys, starts } from '../shape/cutscenes';
import type { Motion } from './clips';
import { groundSet } from './grounds';
import { landSet } from './landset';
import { landOf } from './landspot';
import { Troupe } from './troupe';

type Table = Record<string, Script | undefined>;
const TABLE = SCRIPTS as unknown as Table, FORMATS = ['wide', 'tall'] as const;
/** Ein geltender Film: Stand zum Bearbeiten und Drehbuch fürs Filmsystem */ export interface Now { reel: Reel; script: Script; cuts: Map<string, CutDoc> }

/** Original in der Form des Editors. Alles darin ist kopiert, die Vorlage bleibt unberührt. */
export function reelOf(s: Script, cam: (c: Cut) => CamPath | undefined = camOf): Reel {
  const veils = noVeils(); for (const v of s.veils) veils[v.color] = structuredClone(v.keys);
  return { dur: s.dur, hold: s.hold, handover: s.handover, bars: s.bars, soft: s.soft ?? 0.2, cuts: s.cuts.map((c): CutDoc => ({ id: c.id, dur: c.dur, set: c.set, film: s.id, cut: c.id, shot: c.shot, ...(c.jolts ? { jolts: structuredClone(c.jolts) } : {}) })), cams: Object.fromEntries(s.cuts.flatMap((c) => { const p = cam(c); return p ? [[c.id, structuredClone(p)]] : []; })), voice: structuredClone(s.voice), captions: structuredClone(s.captions), cues: structuredClone(s.cues), score: structuredClone(s.score), beds: structuredClone(s.beds), veils, moods: [], drifts: [], light: noLight(), roles: [] };
}

export class Reels {
  private data: Readonly<CutsceneData> = { films: {} }; private origs = new Map<string, Script | undefined>(); private made = new Map<string, { of: Script | undefined; doc: FilmDoc; now: Now | null }>(); private paths = new Map<CamPath, CamPath>(); private first = new Map<string, CamPath>(); private troupes = new WeakMap<FilmStage, Troupe>(); private off: (() => void)[] = []; private sets: Record<string, Make> | null = null; private plain: Record<string, Make> = {};
  /** Entwurf der Vorschau; geht dem Stand des Projekts vor */ private draft: { id: string; reel: Reel; now: Now | null } | null = null; readonly fades = new Fades();
  /** Bühnen, die der Editor nur ausliest: Dort spielt allein der Schauplatz, und nach jedem Bild wird nachgesehen. */ readonly watch = new WeakMap<FilmStage, (c: CutDoc, key: string, set: FilmSet, t: number) => void>();
  constructor(readonly motion: Motion) {}

  // ---- Stand
  set(data: Readonly<CutsceneData>) { this.data = data; this.apply(); }
  /** Zeigt einen Entwurf, ohne dass er schon im Projekt steht; null nimmt ihn zurück */
  preview(id: string | null, reel: Reel | null = null) { const had = this.draft?.id; this.draft = id && reel ? { id, reel, now: null } : null; if (had !== this.draft?.id) this.apply(); else if (id) this.refresh(id); }
  /** Original eines Films, sofern geladen */ original(id: string): Script | undefined { return this.origs.has(id) ? this.origs.get(id) : TABLE[id]; }
  /** Original als Stand zum Bearbeiten */ base(id: string): Reel | null { const s = this.original(id); return s ? reelOf(s, (c) => { const p = camOf(c); return p && (this.first.get(c.id) ?? p); }) : null; }
  /** Welcher eigene Film statt `id` läuft */ private stand(id: string): string { if (this.draft?.id === id) return id; for (const [k, d] of Object.entries(this.data.films)) if (d.use?.on === 'replace' && d.use.film === id) return k; return id; }
  /** Geltender Stand eines Films; null = das Original gilt oder es fehlt noch */
  now(id: string): Now | null {
    if (this.draft?.id === id) return (this.draft.now ??= this.make(id, this.draft.reel)); const from = this.stand(id), doc = this.data.films[from]; if (!doc) return null; const of = isOwn(from) ? undefined : this.original(from), had = this.made.get(id); if (had && had.of === of && had.doc === doc) return had.now;
    const reel = merge(of ? this.base(from) : null, doc), now = reel?.cuts.length ? this.make(id, reel) : null; this.made.set(id, { of, doc, now }); return now;
  }
  private make(id: string, reel: Reel): Now { const script = compile(id, reel) as Compiled as unknown as Script; this.cams(reel); this.stages(id, reel); return { reel, script, cuts: new Map(reel.cuts.map((c) => [c.id, c])) }; }
  private refresh(id: string) { if (this.draft?.id === id) { this.draft.now = null; this.now(id); if (theDeck.now?.id === id) { const s = TABLE[id]; if (s) theDeck.now.script = s; } } }

  private apply() {
    this.restoreCams(); this.made.clear(); if (this.draft) this.draft.now = null; const ids = new Set(Object.keys(this.data.films)); for (const d of Object.values(this.data.films)) if (d.use?.on === 'replace') ids.add(d.use.film); if (this.draft) ids.add(this.draft.id); const table = TABLE;
    for (const [id, orig] of [...this.origs]) if (!ids.has(id)) { delete table[id]; if (orig) table[id] = orig; this.origs.delete(id); }
    for (const id of ids) if (!this.origs.has(id)) { this.origs.set(id, isOwn(id) ? undefined : table[id]); Object.defineProperty(table, id, { configurable: true, enumerable: true, get: () => this.now(id)?.script ?? this.origs.get(id), /* der nachgeladene Film meldet sich an */ set: (s: Script | undefined) => { this.origs.set(id, s); } }); }
    if (ids.size) this.install(); else this.remove(); for (const id of ids) this.now(id); films.drop();
  }
  /** Kamerafahrten: vorhandene Einstellungen behalten ihr Objekt, darum gilt der Tausch überall sofort. */
  private cams(r: Reel) {
    const fresh: Record<string, CamPath> = {}; for (const c of r.cuts) {
      const want = r.cams[c.id]; if (!want) continue; const next: CamPath = { wide: sortKeys(want.wide), tall: sortKeys(want.tall), ...(want.hand === undefined ? {} : { hand: want.hand }) }, have = camOf({ id: c.id } as Cut); if (!have) { fresh[c.id] = next; continue; }
      if (!this.paths.has(have)) { const orig = { ...have }; this.paths.set(have, orig); this.first.set(c.id, orig); } for (const f of FORMATS) have[f] = next[f]; if (next.hand === undefined) delete have.hand; else have.hand = next.hand;
    } if (Object.keys(fresh).length) { addFilms({}, fresh); for (const [id, p] of Object.entries(fresh)) { this.paths.set(p, { ...p }); this.first.set(id, { ...p }); } }
  }
  private restoreCams() { for (const [p, orig] of this.paths) { p.wide = orig.wide; p.tall = orig.tall; if (orig.hand === undefined) delete p.hand; else p.hand = orig.hand; } this.paths.clear(); this.first.clear(); }

  // ---- Einhängen
  private install() {
    if (this.off.length) return; const self = this, F = FilmScene.prototype as unknown as { build(this: Inner): Generator<void | 'wait', void>; step(ms: number): boolean; finish(): void; show(k: unknown, dt: number, aspect: number): void; drawn(p: HTMLCanvasElement): void }, was = { build: F.build, step: F.step, finish: F.finish, show: F.show, drawn: F.drawn };
    F.build = function* (this: Inner) { yield* was.build.call(this); const n = self.now(this.id); if (n && !this.gone && !self.watch.has(this.st)) yield* self.troupe(this.st, this.cast).build(n.reel.roles); };
    F.step = function (ms) { self.wrap(); return was.step.call(this, ms); }; F.finish = function () { self.wrap(); was.finish.call(this); }; F.show = function (k, dt, aspect) { was.show.call(this, k, dt, aspect); self.fades.show(self); }; F.drawn = function (p) { was.drawn.call(this, p); self.fades.keep(self, p); };
    this.off.push(() => Object.assign(F, was), () => { if (this.sets) { for (const k of Object.keys(this.sets)) if (this.plain[k]) this.sets[k] = this.plain[k]!; else delete this.sets[k]; } this.sets = null; this.plain = {}; }); filmSets.fetch(); this.wrap();
  }
  private remove() { for (const f of this.off.splice(0).reverse()) f(); this.fades.clear(); }
  /** Hüllt die Schauplätze ein, sobald sie geladen sind */
  private wrap() { const S = filmSets.now?.SETS as Record<string, Make> | undefined; if (!S || this.sets) return; this.sets = S; this.plain = { ...S }; for (const [k, make] of Object.entries(this.plain)) S[k] = this.hull(k, make, null); for (const id of new Set([...this.origs.keys()])) { const n = this.now(id); if (n) this.stages(id, n.reel); } }
  /** Meldet Schauplätze an, die ein Film aus einem anderen leiht */
  private stages(id: string, r: Reel) { const S = this.sets; if (!S) return; for (const c of r.cuts) { const key = setOf(c, id); if (S[key]) continue; if (c.film === STAGE) { const { cut } = c; /* erst beim Bauen nachsehen: Das Gebiet kann sich bis dahin geändert haben */ S[key] = this.hull(key, (st) => { const own = landOf(cut); return own ? landSet(st, own.land, own.room, own.map) : groundSet(st, Object.hasOwn(GROUNDS, cut) ? cut : 'meadow'); }, null); } else { const make = this.plain[c.set]; if (make) S[key] = this.hull(key, make, c.film); } } }
  private hull(key: string, make: Make, film: string | null): Make { const self = this; return function* (st, cast, id) { const set = yield* make(st, cast, (film ?? id) as FilmId); return new Hull(self, key, set, st, cast, id); }; }
  troupe(st: FilmStage, cast: FilmCast): Troupe { let t = this.troupes.get(st); if (!t) this.troupes.set(st, (t = new Troupe(st, cast, this.motion))); return t; }
  /** Truppe einer Bühne, falls sie schon eine hat */ troupeOf(st: FilmStage): Troupe | null { return this.troupes.get(st) ?? null; }
}
interface Inner { id: string; st: FilmStage; cast: FilmCast; gone: boolean }

/** Hülle um einen Schauplatz: übersetzt die Einstellung und ihre Zeit, danach rechnet die Truppe. */
export class Hull implements FilmSet {
  constructor(private reels: Reels, readonly key: string, readonly inner: FilmSet, private st: FilmStage, private cast: FilmCast, private film: string) {}
  get group() { return this.inner.group; }
  private cut(id: string): CutDoc | undefined { return this.reels.now(this.film)?.cuts.get(id); }
  enter(cut: string) { const t = this.reels.troupeOf(this.st); t?.before(); this.inner.enter(this.cut(cut)?.cut ?? cut); }
  update(s: Shot) {
    const n = this.reels.now(this.film), c = n?.cuts.get(s.cut), k = c?.speed ?? 1, look = this.reels.watch.get(this.st), crew = look ? null : n ? this.reels.troupe(this.st, this.cast) : this.reels.troupeOf(this.st), at = n && c ? starts(n.reel.cuts)[n.reel.cuts.indexOf(c)]! + s.t : 0;
    crew?.before(); if (n && c && crew) { crew.guide(n.reel, this.key, this.inner, at); crew.ready(n.reel, this.key, this.inner, at); } this.inner.update(c ? { cut: c.cut, t: (c.skip ?? 0) + s.t * k, dt: s.dt * k, live: s.live, lift: (c.skip ?? 0) + s.lift * k } : s); if (n && c) { look?.(c, this.key, this.inner, s.t); crew?.after(n.reel, this.key, this.inner, at, s.dt, s.live, c.bare); }
  }
  dispose() { this.inner.dispose(); }
}

/** Überblendungen: Das letzte Bild der alten Einstellung bleibt über der neuen liegen und vergeht. */
class Fades {
  private c: HTMLCanvasElement | null = null; private to = ''; private hidden = true;
  private next(r: Reels): { id: string; at: number; cross: number; cur: boolean } | null { const k = theDeck.now, n = k && r.now(k.id); if (!k || !n) return null; const { t } = k.clock, cur = cutAt(n.script, t), c = n.cuts.get(cur.id), i = n.script.cuts.indexOf(cur), after = n.script.cuts[i + 1], d = after && n.cuts.get(after.id); if (c?.cross && i > 0 && t < cur.at + c.cross) return { id: cur.id, at: cur.at, cross: c.cross, cur: true }; return d?.cross && after ? { id: d.id, at: after.at, cross: d.cross, cur: false } : null; }
  /** direkt nach dem Zeichnen: kurz vor dem Schnitt das Bild aufheben */
  keep(r: Reels, picture: HTMLCanvasElement) {
    const x = this.next(r), t = theDeck.now?.clock.t ?? 0; if (!x || x.cur || x.at - t > 0.12) return; const box = document.querySelector('.film'); if (!box) return; let { c } = this; if (!c || c.parentElement !== box) { c?.remove(); c = this.c = document.createElement('canvas'); c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0'; box.prepend(c); }
    const k = Math.min(1, 1600 / picture.width), w = Math.round(picture.width * k), h = Math.round(picture.height * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } try { c.getContext('2d', { alpha: false })!.drawImage(picture, 0, 0, w, h); this.to = x.id; } catch { this.to = ''; }
  }
  show(r: Reels) { const { c } = this; if (!c) return; const x = this.next(r), t = theDeck.now!.clock.t, on = !!x?.cur && this.to === x.id; if (!on) { if (!this.hidden) { c.style.opacity = '0'; this.hidden = true; } return; } const k = 1 - Math.min(1, Math.max(0, (t - x!.at) / x!.cross)); c.style.opacity = (k * k * (3 - 2 * k)).toFixed(3); this.hidden = false; }
  /** Steht das Bild für die Überblendung an dieser Stelle bereit? Sonst liefert es die Filmzeit, an der es entsteht. */
  need(r: Reels): number | null { const x = this.next(r); return x?.cur && this.to !== x.id ? Math.max(0, x.at - 0.02) : null; }
  clear() { this.c?.remove(); this.c = null; this.to = ''; this.hidden = true; }
}
