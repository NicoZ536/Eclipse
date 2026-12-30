/** Rechnung hinter „Teile bewegen“: Aus drei Worten und einem Griff im Bild werden Schlüssel. Ohne Bild und ohne Spiel; Bewegung, Film und Werkstatt benutzen dieselbe. */
import { type Hand, type Hold, type PartKey, type PartTrack, GLIDE, GRAB, HOME, type Rel, REL, grabs, holdAt, homeHand, isPlain, keyAt, restKey, sameHold } from '../../../pack/shape/parts';
import type { Placed, Ref } from '../../ui/timemath';
import type { TimeRow } from '../../ui/timeline';

/** Der Schalter: geht mit der Hand (oder woran es sonst hängt) · bleibt, wo es ist · die Hand folgt ihm */
export type Mode = 'with' | 'stay' | 'lead';
export const round = (x: number) => Math.round(x * 1e4) / 1e4;
/** So nah beieinander sind zwei Zeiten dieselbe */ export const NEAR = 0.006;
export const same = (a: number, b: number, near = NEAR) => Math.abs(a - b) <= near;
export const trackOf = (l: readonly PartTrack[] | undefined, part: string): PartTrack | undefined => l?.find((t) => t.part === part);
/** Schlüssel, der zur Zeit `t` gilt; ohne eigenen gilt der Platz im Spiel */ export const nowKey = (l: readonly PartTrack[] | undefined, part: string, t: number): PartKey => { const k = trackOf(l, part)?.keys ?? []; return holdAt(k, keyAt(k, t + NEAR / 2)); };
export const isKeyed = (l: readonly PartTrack[] | undefined, part: string, t: number, near = NEAR) => !!trackOf(l, part)?.keys.some((k) => same(k.t, t, near));
export const isFree = (h: Hold) => h.k === 'world' || h.k === 'ground';
export const modeOf = (k: PartKey): Mode => (k.hands?.length ? 'lead' : isFree(k.to) ? 'stay' : 'with');
/** Hand, an der ein Halt hängt */ export const handOf = (part: string, h: Hold): Hand | null => (h.who ? null : h.k === 'home' ? homeHand(part) : h.k === 'bone' ? (/^(?:hand|wpn)([RL])$/.exec(h.id ?? '')?.[1] as Hand | undefined) ?? null : null);

/** Spur eines Teils, angelegt, falls es noch keine gibt */
export function open(l: PartTrack[], part: string): PartTrack { let t = trackOf(l, part); if (!t) l.push((t = { part, keys: [] })); delete t.mute; return t; }
/** Setzt einen Schlüssel. Liegt dort schon einer, tritt er an dessen Stelle. */
export function put(t: PartTrack, k: PartKey, near = NEAR): void { const at = round(k.t), i = t.keys.findIndex((x) => same(x.t, at, near)); const next = { ...k, t: i >= 0 ? t.keys[i]!.t : at }; if (i >= 0) t.keys[i] = next; else { t.keys.push(next); t.keys.sort((a, b) => a.t - b.t); } }
/** Räumt auf: Was nichts tut, verschwindet, damit die Figur wieder ganz die des Spiels ist */
export function tidy(l: PartTrack[]): void { for (const t of l) { /* gleiche Lagen hintereinander am gewöhnlichen Platz sagen nichts */ t.keys = t.keys.filter((k, i) => !(isPlain(k) && !k.stay && (i === 0 ? true : isPlain(t.keys[i - 1]!)) && (!t.keys[i + 1] || isPlain(t.keys[i + 1]!)))); } for (let i = l.length - 1; i >= 0; i--) if (!l[i]!.keys.length) l.splice(i, 1); }

/** Was der Schalter braucht: jetzige Lage gegen einen Halt, und welche Hände gerade zugreifen */
export interface Meter { t: number; /** jetzige Lage gegen diesen Halt */ rel(h: Hold): Rel | null; /** Hände, die folgen sollen */ hands: Hand[]; /** Lage der Hand am Teil, wenn sie anders greift als gewöhnlich */ grip?: PartKey['grip']; near?: number; /** Dauer eines Wegs und eines Griffs in der Uhr des Clips */ glide?: number; grab?: number; /** ohne Zeitleiste (dauerhafte Änderung) */ timeless?: boolean }
/** Schaltet um. Nichts springt: Das Teil bleibt an seiner Stelle, nur sein Halt wechselt. */
export function setMode(l: PartTrack[], part: string, mode: Mode, m: Meter): void {
  const was = nowKey(l, part, m.t), t = open(l, part), hold = (to: Hold): PartKey => ({ t: m.t, to, ...(m.rel(to) ?? REL), ...(sameHold(to, was.to) || m.timeless ? {} : { stay: true as const }) });
  if (mode === 'stay') { const k = hold({ k: 'world' }); put(t, k, m.near); return; }
  if (mode === 'with') {
    if (isFree(was.to)) { /* zurück dorthin, woran es zuletzt hing; eine Hand holt es ab */ const back = lastHold(t.keys, m.t, part); if (m.timeless) { put(t, { ...restKey(m.t), to: back }, m.near); return; } const k: PartKey = { ...restKey(m.t), to: back, ...(back.k === 'home' ? {} : relLast(t.keys, m.t, back)), stay: true, back: m.grab ?? GRAB }; put(t, grabs(part, k) ? { ...k, glide: m.grab ?? GRAB } : k, m.near); return; }
    const k = hold(was.to); put(t, k, m.near); return;
  }
  /* Die Hand folgt: Der Halt bleibt, nur führt jetzt das Teil. Läge es an der folgenden Hand selbst, zöge sie sich im Kreis. */ const own = was.to.k !== 'home' && handOf(part, was.to), to: Hold = own && m.hands.includes(own) ? { k: 'body' } : was.to; put(t, { ...hold(to), hands: m.hands, ...(m.grip ? { grip: m.grip } : {}), ...(m.timeless ? {} : { glide: m.glide ?? GLIDE }) }, m.near);
}
/** letzter Halt vor `t`, der nicht frei im Raum lag */ export function lastHold(keys: readonly PartKey[], t: number, _part: string): Hold { for (let i = keys.length - 1; i >= 0; i--) if (keys[i]!.t < t - NEAR && !isFree(keys[i]!.to) && keys[i]!.to.k !== 'body') return keys[i]!.to; return HOME; }
const relLast = (keys: readonly PartKey[], t: number, h: Hold): Rel => { for (let i = keys.length - 1; i >= 0; i--) if (keys[i]!.t < t - NEAR && sameHold(keys[i]!.to, h)) { const { p, r, s } = keys[i]!; return { p, r, s }; } return REL; };
/** Gibt ein Teil an einen anderen Halt. `snug`: in die Lage `at` hinein, sonst bleibt es, wo es ist */
export function giveTo(l: PartTrack[], part: string, to: Hold, m: Meter, snug: Rel | null, hands: Hand[] = []): void {
  const t = open(l, part), was = nowKey(l, part, m.t), more = hands.length ? { hands } : {}; if (!snug) { put(t, { t: m.t, to, ...(m.rel(to) ?? REL), ...(sameHold(to, was.to) || m.timeless ? {} : { stay: true as const }), ...more }, m.near); return; }
  /* Es liegt frei: Die Hand geht hin und holt es */ if (isFree(was.to) && !m.timeless && m.t > 0.02 && handOf(part, to)) { put(t, { t: m.t, to, ...snug, stay: true, back: m.grab ?? GRAB, glide: m.grab ?? GRAB, ...more }, m.near); return; }
  /* Am Anfang gibt es noch keinen Weg dorthin: Dann ist es von Beginn an da */ put(t, { t: m.t, to, ...snug, ...(m.timeless || m.t < 0.02 ? {} : { glide: Math.min(m.glide ?? GLIDE, m.t) }), ...more }, m.near);
}
/** Neue Lage aus dem Bild oder aus einem Zahlenfeld, am jetzigen Halt. `from`: So weit zurück beginnt der Weg dorthin, falls es noch keinen gibt */
export function moveTo(l: PartTrack[], part: string, rel: Rel, m: Pick<Meter, 't' | 'near' | 'timeless' | 'glide'>, from = 0): void {
  const t = open(l, part), was = nowKey(l, part, m.t), here = t.keys.find((k) => same(k.t, m.t, m.near)); if (here) { const { stay, back: _b, ...k } = here; put(t, { ...k, ...rel, /* von Hand gesetzt: Es wandert dorthin, statt stehen zu bleiben */ ...(stay ? { glide: Math.min(m.glide ?? GLIDE, m.t) } : {}) }, m.near); return; }
  const { stay: _s, back: _k, glide: _g, grip, hands, to, hide, e } = was; if (!m.timeless && keyAt(t.keys, m.t) < 0 && m.t > 0.02) put(t, restKey(Math.max(0, from))); put(t, { t: m.t, to, ...rel, ...(hands ? { hands } : {}), ...(grip ? { grip } : {}), ...(hide ? { hide } : {}), ...(e ? { e } : {}) }, m.near);
}
/** Ab hier zu sehen oder nicht */
export function setShown(l: PartTrack[], part: string, on: boolean, m: Meter): void { const t = open(l, part), was = nowKey(l, part, m.t), here = t.keys.find((k) => same(k.t, m.t, m.near)), k: PartKey = here ? { ...here } : { ...was, t: m.t, ...(m.rel(was.to) ?? REL) }; if (!here) { delete k.stay; delete k.back; delete k.glide; } if (on) delete k.hide; else k.hide = true; put(t, k, m.near); if (on) tidy(l); }
/** Teil wieder wie im Spiel */ export function forget(l: PartTrack[], part: string): void { const i = l.findIndex((t) => t.part === part); if (i >= 0) l.splice(i, 1); }

// ---------------------------------------------------------------- Zeitleiste
export const PARTS_ROW = 'g/teile', rowId = (part: string) => `p/${part}`, isRow = (row: string | null | undefined) => !!row && row.startsWith('p/'), partIn = (row: string) => row.slice(2), idOf = (k: PartKey) => String(k.t);
export const HOLD_COLOR: Record<Mode, string> = { with: '#e0c25f', stay: '#7fb7e8', lead: '#a7d98a' };
/** Kurzname eines Halts für die Zeitleiste */
export type HoldName = (h: Hold, part: string) => string;
export interface Look { name(part: string): string; hold: HoldName; to(t: number): number }
/** Zeilen der Teile: je Teil eine, mit einem Schlüssel je Halt und Lage */
export function rows(l: readonly PartTrack[] | undefined, o: Look, folded = false): TimeRow[] {
  if (!l?.length) return []; return [{ id: PARTS_ROW, label: 'Teile', icon: 'cube', open: !folded, hint: 'Teile, die ihren eigenen Weg gehen' }, ...(folded ? [] : l.map((t): TimeRow => ({ id: rowId(t.part), parent: PARTS_ROW, label: o.name(t.part), color: '#e0c25f', mute: !!t.mute, add: 'Schlüssel für dieses Teil', items: t.keys.map((k, i) => { const m = modeOf(k), was = holdAt(t.keys, i - 1), turn = i === 0 || !sameHold(k.to, was.to) || modeOf(was) !== m || !!was.hide !== !!k.hide, name = k.hide ? 'verborgen' : m === 'lead' ? 'Hand folgt' : o.hold(k.to, t.part); return { id: idOf(k), t: o.to(k.t), color: HOLD_COLOR[m], ...(turn ? { tag: name } : { small: true }), hint: `${o.name(t.part)}: ${name}${k.stay ? '. Es bleibt beim Wechsel, wo es ist.' : ''}` }; }) })))] as TimeRow[];
}
export const picked = (l: readonly PartTrack[] | undefined, refs: readonly Ref[]): { track: PartTrack; key: PartKey }[] => refs.flatMap((r) => { const track = isRow(r.row) ? trackOf(l, partIn(r.row)) : undefined, key = track?.keys.find((k) => idOf(k) === r.id); return track && key ? [{ track, key }] : []; });
/** Verschiebt Schlüssel; liefert ihre neuen Kennungen */
export function moveKeys(l: PartTrack[], items: readonly Placed[], from: (t: number) => number): Ref[] { const out: Ref[] = []; for (const t of l) { const mine = items.filter((i) => i.row === rowId(t.part)); if (!mine.length) continue; const moved = mine.flatMap((i) => { const k = t.keys.find((x) => idOf(x) === i.id); return k ? [{ k, to: round(Math.max(0, from(i.t))) }] : []; }), set = new Set(moved.map((x) => x.k)); t.keys = t.keys.filter((k) => set.has(k) || !moved.some((x) => same(x.to, k.t, 1e-4))); for (const x of moved) x.k.t = x.to; t.keys.sort((a, b) => a.t - b.t); out.push(...moved.map((x) => ({ row: rowId(t.part), id: idOf(x.k) }))); } return out; }
export function removeKeys(l: PartTrack[], refs: readonly Ref[]): void { for (const { track, key } of picked(l, refs)) track.keys = track.keys.filter((k) => k !== key); tidy(l); for (let i = l.length - 1; i >= 0; i--) if (!l[i]!.keys.length) l.splice(i, 1); }
export function doubleKeys(l: PartTrack[], refs: readonly Ref[], shift: (t: number) => number): Ref[] { return picked(l, refs).map(({ track, key }) => { const k = { ...structuredClone(key), t: round(Math.max(0, shift(key.t))) }; put(track, k, 1e-4); return { row: rowId(track.part), id: idOf(k) }; }); }

/** Steht die Waffe beim Treffer woanders, als der Schlag zählt? Verständlicher Hinweis, sonst null */
export function strikeNote(l: readonly PartTrack[] | undefined, part: string, at: number | null): string | null { if (at === null || !homeHand(part)) return null; const k = nowKey(l, part, at); return !k.hide && k.to.k === 'home' && Math.hypot(...k.p) < 0.1 && k.r.every((x) => Math.abs(x) < 15) ? null : 'Beim Treffer ist die Waffe nicht dort, wo der Schlag zählt. Im Kampf trifft weiter, was das Spiel rechnet.'; }
