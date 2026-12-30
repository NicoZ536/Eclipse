import type { Actor } from '../../../../contracts/sim';
import type { Doing, Ear, Verdict } from '../../../../sim/ai/insight';

export interface Weighed { id: string; v: Verdict; have?: number; need?: number; /** Anteil bei einer Zufallswahl, 0..1 */ share?: number }
export interface Rated { id: number; name: string; score: number }
export interface Entry { /** Spielzeit in s */ t: number; kind: 'cast' | 'do' | 'target'; /** Fähigkeit, Tun oder Name des Ziels */ what: string; about?: string; weighed?: Weighed[]; rated?: Rated[]; /** bis dahin tat sie es */ until: number; forced?: boolean }
export interface Mind { doing: Doing | null; about: number; aboutName: string; /** letzte Überlegung über Fähigkeiten und ihr Zeitpunkt */ weighed: Weighed[]; weighedAt: number; slot: { ok: boolean; used: number; cap: number; t: number } | null; rated: Rated[]; ratedAt: number; log: Entry[] }
const LOG = 80;

/** Sammelt, was die Meldestelle der KI nennt: je Figur der letzte Stand und ein Verlauf der Entscheidungen. Verändert nichts am Spiel. */
export class Minds {
  private all = new Map<number, Mind & { fresh: Weighed[]; tick: number; now: Doing | null; ratings: Rated[] }>(); constructor(private time: () => { t: number; tick: number }, private nameOf: (id: number) => string) {}
  get(id: number): Mind | null { return this.all.get(id) ?? null; } clear() { this.all.clear(); } forget(alive: (id: number) => boolean) { for (const id of this.all.keys()) if (!alive(id)) this.all.delete(id); }
  private of(a: Actor) { let m = this.all.get(a.id); if (!m) this.all.set(a.id, (m = { doing: null, about: 0, aboutName: '', weighed: [], weighedAt: -1, slot: null, rated: [], ratedAt: -1, log: [], fresh: [], tick: -1, now: null, ratings: [] })); const { tick } = this.time(); if (m.tick !== tick) { m.tick = tick; m.fresh = []; m.now = null; m.ratings = []; } return m; }
  private add(m: Mind, e: Entry) { m.log.push(e); if (m.log.length > LOG) m.log.shift(); }
  readonly ear: Ear = {
    weigh: (a, id, v, have, need, share) => { const m = this.of(a), e: Weighed = { id, v, have, need, share }, i = m.fresh.findIndex((x) => x.id === id); /* Prüft ein Hirn dieselbe Fähigkeit zweimal, zählt das letzte Urteil */ if (i >= 0) m.fresh[i] = e; else m.fresh.push(e); },
    slot: (a, _t, ok, used, cap) => { this.of(a).slot = { ok, used, cap, t: this.time().t }; },
    rate: (a, t, score) => { this.of(a).ratings.push({ id: t.id, name: t.name, score }); },
    target: (a, t, forced) => { const m = this.of(a), last = [...m.log].reverse().find((e) => e.kind === 'target'), what = t?.name ?? 'niemand', { t: now } = this.time(); if (m.ratings.length) { m.rated = [...m.ratings].sort((x, y) => y.score - x.score); m.ratedAt = now; } if (last ? last.what === what : !t) { if (last) last.until = now; return; } this.add(m, { t: now, until: now, kind: 'target', what, rated: m.rated.length ? m.rated.slice(0, 6) : undefined, forced }); },
    does: (a, what, about) => { const m = this.of(a), id = typeof about === 'number' ? about : about?.id ?? 0; m.now = m.doing = what; m.about = id; m.aboutName = id ? (typeof about === 'object' ? about.name : this.nameOf(id)) : ''; },
    done: (a) => {
      const m = this.of(a), { t } = this.time(), cast = a.intent.cast; if (m.fresh.length) { const sum = m.fresh.reduce((s, x) => s + (x.share ?? 0), 0); if (sum > 0) for (const x of m.fresh) if (x.share !== undefined) x.share /= sum; m.weighed = m.fresh; m.weighedAt = t; }
      if (cast) { this.add(m, { t, until: t, kind: 'cast', what: cast, about: a.intent.targetId ? this.nameOf(a.intent.targetId) : undefined, weighed: m.fresh.length ? m.fresh : undefined }); return; }
      if (!m.now) return; const last = m.log[m.log.length - 1]; if (last?.kind === 'do' && last.what === m.now && last.about === (m.aboutName || undefined)) last.until = t; else this.add(m, { t, until: t, kind: 'do', what: m.now, about: m.aboutName || undefined, weighed: m.fresh.length ? m.fresh : undefined });
    },
  };
}
