/**
 * Rechnung der Ansicht „Einfach“: Einstellungen umstellen, verlängern, verdoppeln, Übergänge dazwischen. Alles auf einer Kopie des Films, ohne Oberfläche.
 * Anders als in „Genau“ gehören Blenden hier nicht zu einer Zeit, sondern zu ihrem Platz: am Anfang, am Ende oder zwischen zwei Einstellungen.
 */
import { type CamKey, type CaptionDoc, type CutDoc, type Reel, VEILS, type VeilColor, levelAt, spoken, starts } from '../../../../pack/shape/cutscenes';
import { putKey, valuesAt } from '../../../../pack/shape/keys';
import * as M from '../model';

/** Kürzeste Einstellung, die sich ziehen lässt (s) */ export const SHORTEST = 0.5, LONGEST = 60;
/** Dauer einer neuen Einstellung (s) */ export const FRESH = 3;
const FADE = 0.4, CROSS = 0.6, EPS = 1e-3, { round } = M;
/** Zeit für Laien: 0:03 */ export const clock = (t: number): string => { const s = Math.max(0, Math.floor(t + 1e-3)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
/** Dauer auf der Karte: „3 s“, „2,5 s“ */ export const length = (d: number): string => `${String(Math.round(d * 10) / 10).replace('.', ',')} s`;

// ---- Übergänge
/** Wie eine Einstellung auf die vorige folgt; Weiß und Gold kommen nur in Filmen des Spiels vor */
export type Passage = 'cut' | 'cross' | VeilColor;
export const PASSAGES: Record<Passage, string> = { cut: 'Schnitt', cross: 'Überblenden', black: 'Schwarz', white: 'Weiß', gold: 'Gold' };
export function passage(r: Reel, i: number): Passage { const c = r.cuts[i]; if (!c || !i) return 'cut'; const b = starts(r.cuts)[i]!; return VEILS.find((v) => levelAt(r.veils[v], b, 0) > 0.6) ?? (c.cross ? 'cross' : 'cut'); }
type Pair = [number, number];
const sorted = (l: readonly Pair[]): Pair[] => l.map((k): Pair => [k[0], k[1]]).sort((a, b) => a[0] - b[0]);
/** Die Blende rund um `b`: vom letzten freien Bild davor bis zum ersten danach. `null` = dort ist keine. */
function hump(list: readonly Pair[], b: number): { keys: Pair[]; rest: Pair[] } | null {
  const l = sorted(list); if (levelAt(l, b, 0) <= 0.6) return null; const dark = (n: number) => l[n]![1] > 0.01; let from = 0; l.forEach((k, n) => { if (k[0] <= b + EPS) from = n; }); let to = from; while (from > 0 && dark(from)) from--; while (to < l.length - 1 && (dark(to) || l[to]![0] < b - EPS)) to++;
  /* Ein freies Bild, das auch die nächste Blende begrenzt, bleibt für sie liegen */ const share = (n: number, beside: number) => (!dark(n) && l[beside] && dark(beside) ? [l[n]!] : []); return { keys: l.slice(from, to + 1), rest: [...l.slice(0, from), ...share(from, from - 1), ...share(to, to + 1), ...l.slice(to + 1)] };
}
/** Setzt den Übergang in die `i`-te Einstellung und nimmt den vorigen weg. */
export function setPassage(r: Reel, i: number, to: Passage): void {
  const c = r.cuts[i], was = r.cuts[i - 1]; if (!c || !was) return; const b = starts(r.cuts)[i]!; delete c.cross; for (const v of VEILS) { const h = hump(r.veils[v], b); if (h) r.veils[v] = h.rest; }
  if (to === 'cut') return; if (to === 'cross') { c.cross = round(Math.min(CROSS, c.dur / 2)); return; } const a = Math.min(FADE, was.dur / 3), z = Math.min(FADE, c.dur / 3); r.veils[to] = sorted([...r.veils[to].filter((k) => k[0] < b - a - EPS || k[0] > b + z + EPS), [round(b - a), 0], [b, 1], [round(b + z), 0]]);
}
/** Eine Blende, von ihrem Platz aus gemessen */
interface Tie { color: VeilColor; keys: Pair[] }
/**
 * Führt eine Änderung an den Einstellungen aus und hält dabei die Blenden an ihrem Platz: Ein- und Ausblende des Films bleiben an dessen Enden, eine Blende zwischen zwei Einstellungen geht mit der späteren.
 * Halt und Ende des Films behalten ihren Abstand zum Schluss, wenn sie in der letzten Einstellung liegen.
 */
export function keep(r: Reel, change: () => void): void {
  const at = starts(r.cuts), dur = r.dur, last = at.at(-1) ?? 0, tail = { hold: dur - r.hold, handover: dur - r.handover }, late = { hold: r.hold >= last, handover: r.handover >= last }, shift = (l: Pair[], by: number): Pair[] => l.map((k) => [round(k[0] - by), k[1]]);
  const head: Tie[] = [], end: Tie[] = [], between = new Map<string, Tie[]>(); for (const color of VEILS) { const cut = (b: number, put: (t: Tie) => void) => { const h = hump(r.veils[color], b); if (h) { r.veils[color] = h.rest; put({ color, keys: shift(h.keys, b) }); } }; cut(0, (t) => head.push(t)); cut(dur, (t) => end.push(t)); r.cuts.forEach((c, i) => { if (i) cut(at[i]!, (t) => between.set(c.id, [...(between.get(c.id) ?? []), t])); }); }
  change(); if (r.cuts[0]?.cross) delete r.cuts[0].cross; const now = starts(r.cuts), back = (t: Tie, b: number) => { const l = t.keys.map((k): Pair => [round(Math.min(r.dur, Math.max(0, k[0] + b))), k[1]]), a = l[0]![0], z = l.at(-1)![0]; r.veils[t.color] = sorted([...r.veils[t.color].filter((k) => k[0] < a - EPS || k[0] > z + EPS), ...l]); };
  for (const t of head) back(t, 0); r.cuts.forEach((c, i) => { if (i) for (const t of between.get(c.id) ?? []) back(t, now[i]!); }); for (const t of end) back(t, r.dur); for (const k of ['hold', 'handover'] as const) if (late[k]) r[k] = M.clampT(r.dur - tail[k]); r.handover = Math.min(r.handover, r.dur); r.hold = Math.min(r.hold, r.handover);
}

// ---- Einstellungen
/** Legt die Einstellung an die `to`-te Stelle (gezählt ohne sie selbst); was in ihr beginnt, geht mit. */
export function moveCut(r: Reel, id: string, to: number): boolean {
  const i = r.cuts.findIndex((c) => c.id === id), rest = r.cuts.filter((c) => c.id !== id), n = Math.max(0, Math.min(rest.length, to)); if (i < 0 || n === i) return false; const at = starts(r.cuts), before = rest[n - 1], where = before ? at[r.cuts.indexOf(before)]! + before.dur / 2 + EPS : -1; keep(r, () => M.reorder(r, id, where)); return true;
}
/** Neue Dauer. Alles dahinter rückt nach; Sätze und Geräusche, die sonst in die nächste Einstellung rutschten, bleiben in ihrer. */
export function setLength(r: Reel, id: string, dur: number): void {
  const i = r.cuts.findIndex((c) => c.id === id), c = r.cuts[i]; if (!c) return; const a = starts(r.cuts)[i]!, end = round(a + c.dur), to = Math.max(Math.min(SHORTEST, c.dur), Math.min(LONGEST, round(dur))), stop = round(a + to);
  keep(r, () => {
    if (stop < end) {
      const pull = (at: number, len: number) => (at >= a - EPS && at < end - EPS && at + Math.min(len, 0.3) > stop ? round(Math.max(a, stop - Math.max(0.3, Math.min(len, to)))) : at);
      for (const x of r.captions) { const len = x.to - x.from; x.from = pull(x.from, len); x.to = round(x.from + len); } for (const x of r.voice) x.at = pull(x.at, x.dur); for (const x of r.cues) x.at = pull(x.at, x.dur ?? 0.3);
      for (const x of r.roles) for (const k of x.tracks) { if (!k.keys.some((q) => q.t > stop + EPS && q.t < end - EPS)) continue; const v = valuesAt(k.keys, stop); k.keys = putKey(k.keys.filter((q) => q.t <= stop + EPS || q.t >= end - EPS), { t: stop, v: [...v] }, 0.012); }
      for (const l of Object.values(r.light)) { const v = levelAt(l, stop, 1), n = l.filter((k) => k[0] <= stop + EPS || k[0] >= end - EPS); if (n.length !== l.length) l.splice(0, l.length, ...sorted([...n, [stop, v]])); }
    }
    M.trimCut(r, id, a, to);
  });
}
export const removeCut = (r: Reel, id: string): boolean => { let done = false; keep(r, () => { done = M.removeCut(r, id); }); return done; };
/** Wer bis zum Ende einer Einstellung da ist, bleibt auch in der neuen dahinter. In der Mitte des Films besorgt das `ripple`. */
function stay(r: Reel, end: number, by: number) { for (const x of [...r.roles, ...r.beds, ...r.score, ...r.moods, ...r.drifts]) if (x.at < end - EPS && x.to >= end - 0.05) x.to = round(x.to + by); }
function putAfter(r: Reel, i: number, c: CutDoc, cam: Reel['cams'][string]) { const at = starts(r.cuts)[i]!, end = round(at + r.cuts[i]!.dur), last = i === r.cuts.length - 1; keep(r, () => { M.insertCut(r, i, c, cam); if (last) stay(r, end, c.dur); }); return end; }
/** Neue Einstellung hinter `id`: derselbe Ort, die Handlung geht weiter, die Kamera steht ein Stück näher. */
export function goOn(r: Reel, id: string, fresh: string): boolean {
  const i = r.cuts.findIndex((c) => c.id === id), c = r.cuts[i], cam = c && r.cams[id]; if (!c || !cam) return false; const { cross, jolts, skip, ...same } = c; void cross; void jolts;
  const from = round((skip ?? 0) + c.dur * (c.speed ?? 1)), near = (l: readonly CamKey[]): CamKey[] => { const k = M.camAt(l, c.dur); return [{ ...k, t: 0, p: k.p.map((x, n) => round(x + (k.l[n]! - x) * 0.3)) as CamKey['p'] }]; }; putAfter(r, i, { ...same, id: fresh, dur: FRESH, shot: 1 + Math.max(0, ...r.cuts.map((x) => x.shot)), ...(from > 0 ? { skip: from } : {}) }, { wide: near(cam.wide), tall: near(cam.tall), ...(cam.hand === undefined ? {} : { hand: cam.hand }) }); return true;
}
/** Verdoppelt eine Einstellung samt allem, was in ihr geschieht. */
export function double(r: Reel, id: string, newId: () => string): string | null {
  const i = r.cuts.findIndex((c) => c.id === id), c = r.cuts[i], cam = c && r.cams[id]; if (!c || !cam) return null; const a = starts(r.cuts)[i]!, b = round(a + c.dur), by = c.dur, inside = (t: number) => t >= a - EPS && t < b - EPS, fresh = newId();
  const later = <T extends { at: number; to?: number }>(l: readonly T[]) => l.filter((x) => inside(x.at) && (x.to === undefined || x.to < b - 0.05)).map((x) => ({ ...structuredClone(x), at: round(x.at + by), ...(x.to === undefined ? {} : { to: round(x.to + by) }) }));
  const add = { voice: later(r.voice), cues: later(r.cues), beds: later(r.beds), moods: later(r.moods), drifts: later(r.drifts), captions: r.captions.filter((x) => inside(x.from)).map((x): CaptionDoc => ({ ...x, from: round(x.from + by), to: round(x.to + by) })) };
  /* Wer nur hier auftritt, kommt noch einmal; wer auch davor oder danach da ist, tut dasselbe noch einmal. */
  const own = new Set(r.roles.filter((x) => inside(x.at) && x.to <= b + 0.05 && r.cuts.length > 1).map((x) => x.id)), again = r.roles.filter((x) => own.has(x.id)).map((x) => ({ ...structuredClone(x), id: newId(), at: round(x.at + by), to: round(x.to + by), tracks: structuredClone(x.tracks).map((k) => ({ ...k, keys: k.keys.map((q) => ({ ...q, t: round(q.t + by) })) })), acts: x.acts.map((q) => ({ ...q, at: round(q.at + by) })) }));
  const more = r.roles.filter((x) => !own.has(x.id) && x.at < b && x.to > a).map((x) => ({ id: x.id, acts: x.acts.filter((q) => inside(q.at)).map((q) => ({ ...q, at: round(q.at + by) })), tracks: x.tracks.map((k) => (k.keys.length > 1 && k.keys.some((q) => q.t > a + EPS && q.t < b + EPS) ? [{ t: round(b - 0.02), v: [...valuesAt(k.keys, b - 0.02)] }, { t: b, v: [...valuesAt(k.keys, a)] }, ...k.keys.filter((q) => q.t > a + 0.012 && q.t < b - EPS).map((q) => ({ ...structuredClone(q), t: round(q.t + by) }))] : [])) }));
  const doc: CutDoc = { ...structuredClone(c), id: fresh }; delete doc.cross; putAfter(r, i, doc, structuredClone(cam)); if (own.size) for (const x of r.roles) if (own.has(x.id) && x.to > b) x.to = b;
  r.voice.push(...add.voice); r.cues.push(...add.cues); r.beds.push(...add.beds); r.moods.push(...add.moods); r.drifts.push(...add.drifts); r.captions.push(...add.captions); r.roles.push(...again); for (const x of more) { const y = r.roles.find((q) => q.id === x.id); if (!y) continue; y.acts.push(...x.acts); x.tracks.forEach((l, n) => { const k = y.tracks[n]; if (k) for (const q of l) k.keys = putKey(k.keys, q, 0.012); }); } return fresh;
}
/** Teilt an der Stelle des Abspielkopfs; steht er am Rand oder in einer anderen Einstellung, in der Mitte. */
export function splitAt(r: Reel, id: string, t: number, fresh: string): boolean { const i = r.cuts.findIndex((c) => c.id === id), c = r.cuts[i]; if (!c) return false; const a = starts(r.cuts)[i]!, inside = t >= a + 0.3 && t <= a + c.dur - 0.3; return !!M.split(r, inside ? t : round(a + c.dur / 2), fresh); }

// ---- Anzeige
/** Erster Satz, der in der Einstellung beginnt */ export function sentence(r: Reel, i: number): string { const a = starts(r.cuts)[i] ?? 0, b = a + (r.cuts[i]?.dur ?? 0), c = [...r.captions].sort((x, y) => x.from - y.from).find((x) => x.from >= a - EPS && x.from < b - EPS); return c ? spoken(c) : ''; }
/** Erste Stelle einer Einstellung, an der weder Blende noch Überblendung das Bild verdeckt: Dorthin springt ein Klick. */ export function sight(r: Reel, i: number): number { const a = starts(r.cuts)[i] ?? 0, c = r.cuts[i]; if (!c) return 0; for (let t = a + Math.max(0.01, i ? c.cross ?? 0 : 0); t < a + c.dur - 0.05; t += 0.05) if (VEILS.every((v) => levelAt(r.veils[v], t, 0) < 0.05)) return round(t); return round(a + 0.01); }
/** Stelle fürs Vorschaubild: die Mitte */ export const middle = (r: Reel, i: number): number => round((starts(r.cuts)[i] ?? 0) + (r.cuts[i]?.dur ?? 0) / 2);
/**
 * Alles, was das Vorschaubild bestimmt, mit Zeiten ab dem Beginn der Einstellung: Gleicher Text heißt gleiches Bild, auch wenn die Einstellung woanders hinrückt.
 * Untertitel, Klang und Übergänge gehören nicht dazu.
 */
export function look(r: Reel, i: number, format: 'wide' | 'tall', cast = ''): string {
  const c = r.cuts[i]; if (!c) return ''; const a = starts(r.cuts)[i]!, m = c.dur / 2, t = a + m, here = <T extends { at: number; to: number }>(l: readonly T[]) => l.filter((x) => t >= x.at && t < x.to).map((x) => ({ ...x, at: round(x.at - a), to: round(x.to - a) }));
  return JSON.stringify([format, cast, c.set, c.film, c.cut, c.dur, c.skip ?? 0, c.speed ?? 1, r.cams[c.id]?.[format], here(r.moods), here(r.drifts), Object.values(r.light).map((l) => round(levelAt(l, t, 1))),
    here(r.roles).filter((x) => !x.mute).map((x) => [x.kind, x.ref, x.name, x.variant, x.theme, x.reach, x.tracks.map((k) => [k.prop, valuesAt(k.keys, t).map(round)]), x.acts.filter((q) => t >= q.at && t < q.at + q.dur).map((q) => ({ ...q, at: round(q.at - a) }))])]);
}
