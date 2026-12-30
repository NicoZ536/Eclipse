import type { Shape } from '../section';
import { bad, dict, int, list, maybeName, maybeText, name, num, obj, own, text, tidy } from './kit/story';

/** Abschnitt `campaign`: eigene Kapitel, Änderungen an denen des Spiels, Filme dazwischen, Tempo der Erfahrung. */
export interface OwnStage { name: string; level: number; /** Schritt der Geschichte: eigener Auftrag */ story: string; /** freie Aufträge davor */ free: number; /** Belohnung mit Text, nur Anzeige */ perk?: { icon: string; name: string; text: string } }
export interface OwnChapter { /** eigenes Gebiet, dem es gehört; zugleich seine Kennung */ stages: OwnStage[]; /** Vorrat freier Aufträge */ pool: string[]; /** Abschluss: eigener Auftrag, leer = Weg zum Boss des Gebiets */ boss: string; bossLevel: number }
export interface ChapterPatch { /** freie Aufträge vor jeder Etappe */ need?: number[]; /** Level je Etappe */ levels?: number[]; bossLevel?: number; /** Namen der Etappen */ names?: string[]; /** eigene Aufträge zusätzlich im Vorrat */ add?: string[]; /** Aufträge des Spiels, die nicht mehr angeboten werden */ drop?: string[] }
export interface ChapterFilms { /** beim ersten Aufbruch in das Gebiet */ first?: string; /** vor dem letzten Auftrag */ before?: string; /** nach dessen Abschluss */ after?: string }
export interface CampaignData { chapters: Record<string, OwnChapter>; changed: Record<string, ChapterPatch>; films: Record<string, ChapterFilms>; pace: { /** Faktor auf jede Erfahrung */ xp?: number } }
export const STAGES_MOST = 8;
const ids = (v: unknown, at: string, max = 40) => list(v, at, max, (x) => name(x, `${at}: Ein Auftrag`));
export const shape: Shape<CampaignData> = {
  id: 'campaign', title: 'Kapitel', empty: () => ({ chapters: {}, changed: {}, films: {}, pace: {} }),
  check(raw) {
    const r = obj(raw, 'Der Abschnitt'), pace = obj(r.pace ?? {}, 'Das Tempo');
    return {
      chapters: dict(r.chapters, 'Eigene Kapitel', 24, own, (o, id): OwnChapter => { const at = `Kapitel „${id}“`, stages = list(o.stages, `${at}, Etappen`, STAGES_MOST, (s, i): OwnStage => { const q = obj(s, at), k = q.perk === undefined ? undefined : obj(q.perk, at); return tidy({ name: text(q.name, `${at}, Etappe ${i + 1}: Der Name`, 60), level: int(q.level, `${at}: Das Level`, 1, 60), story: maybeName(q.story, `${at}: Der Auftrag`), free: int(q.free, `${at}: Freie Aufträge`, 0, 9, 0), perk: k ? { icon: name(k.icon, at), name: text(k.name, at, 40), text: text(k.text, at, 160) } : undefined }) as OwnStage; }).map((s) => ({ ...s, story: s.story ?? '' })); if (!stages.length) bad(`${at}: Ein Kapitel braucht mindestens eine Etappe.`); return { stages, pool: ids(o.pool, at), boss: maybeName(o.boss, `${at}: Der Abschluss`), bossLevel: int(o.bossLevel, `${at}: Das Level`, 1, 60) }; }),
      changed: dict(r.changed, 'Geänderte Kapitel', 24, name, (o, id): ChapterPatch => { const at = `Kapitel „${id}“`, n = (k: string, lo: number, hi: number) => (o[k] === undefined ? undefined : list(o[k], at, STAGES_MOST + 1, (x) => int(x, at, lo, hi))); return tidy({ need: n('need', 0, 9), levels: n('levels', 1, 60), bossLevel: o.bossLevel === undefined ? undefined : int(o.bossLevel, at, 1, 60), names: o.names === undefined ? undefined : list(o.names, at, STAGES_MOST, (x) => maybeText(x, at, 60)), add: ids(o.add, at), drop: ids(o.drop, at, 60) }); }),
      films: dict(r.films, 'Filme', 40, name, (o, id): ChapterFilms => { const f = (k: string) => maybeName(o[k], `Kapitel „${id}“: Ein Film`) || undefined; return tidy({ first: f('first'), before: f('before'), after: f('after') }); }),
      pace: tidy({ xp: pace.xp === undefined ? undefined : num(pace.xp, 'Die Erfahrung', 0.1, 10) }),
    };
  },
  count: (d) => Object.keys(d.chapters).length + Object.values(d.changed).reduce((n, p) => n + Object.keys(p).length, 0) + Object.values(d.films).reduce((n, f) => n + Object.keys(f).length, 0) + Object.keys(d.pace).length,
};
