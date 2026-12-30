/**
 * Teile einer Figur, die unabhängig von ihr stehen, liegen oder wandern: Schwert, Schild, Hut, Umhang, Tasche … Reine Zahlen, ohne Bild und ohne Spiel.
 * Dieselbe Form steckt in Bewegungen (`ClipDoc.parts`), in Filmrollen (`RoleDoc.parts`) und im Abschnitt `parts`, der eine Figur dauerhaft verändert. Ohne Einträge bleibt alles Bild für Bild wie im Spiel.
 */
import type { Shape } from '../section';
import { EASES, type Ease, type Key, valuesAt } from './keys';

export type V3 = [x: number, y: number, z: number];
export type Hand = 'R' | 'L';
/**
 * Woran ein Teil hängt. `home`: wie im Spiel · `bone`: an einem Körperteil (`id`) · `part`: an einem anderen Teil (`id`) · `body`: an der Figur als Ganzem · `world`: frei im Raum · `ground`: auf dem Boden.
 * `who`: Kennung einer anderen Rolle des Films; ohne sie zählt die eigene Figur.
 */
export interface Hold { k: 'home' | 'bone' | 'part' | 'body' | 'world' | 'ground'; id?: string; who?: string }
/** Lage gegen den Halt: Ort in Metern, Drehung in Grad (YXZ), Größe als Faktor */
export interface Rel { p: V3; r: V3; s: number }
export interface PartKey extends Rel {
  t: number; to: Hold;
  /** Beim Wechsel des Halts bleibt das Teil genau, wo es gerade ist; `p`, `r`, `s` sind dann nur die Lage, in der es angelegt wurde */ stay?: true;
  /** Mit `stay`: So viele Sekunden nach dem Wechsel ist es von dort in die Lage `p`, `r`, `s` gewandert. Die Hand holt es ab. */ back?: number;
  /** Ohne `stay`: So viele Sekunden vor `t` beginnt der Weg zum neuen Halt */ glide?: number;
  /** Diese Hände greifen das Teil und folgen ihm */ hands?: Hand[]; /** Lage der Hand am Teil; fehlt sie, gilt der gewöhnliche Griff */ grip?: Partial<Record<Hand, { p: V3; r: V3 }>>;
  /** Übergang bis zum nächsten Schlüssel am selben Halt */ e?: Ease; hide?: true;
}
export interface PartTrack { /** Kennung des Teils (pack/motion/parts/find.ts) */ part: string; keys: PartKey[]; mute?: true }

/** Dauerhafte Änderung eines Teils */
export interface PartLook extends Rel { name?: string; hide?: true; /** Halt, sonst wie im Spiel */ to?: Hold; /** stattdessen dieses Modell: `item:…`, `prop:…/0`, `own:…`, `figure:<Figur>/<Teil>` */ swap?: string; /** Lage des Ersatzes gegen das Teil */ fit?: Rel }
/** Zusätzliches Teil an einer Figur */
export interface PartExtra extends Rel { name: string; from: string; to: Hold; hide?: true }
export interface FigureParts { looks: Record<string, PartLook>; extras: Record<string, PartExtra> }
export interface PartsData { figures: Record<string, FigureParts> }

export const REL: Rel = { p: [0, 0, 0], r: [0, 0, 0], s: 1 }, HOME: Hold = { k: 'home' };
export const restKey = (t = 0): PartKey => ({ t, to: { k: 'home' }, p: [0, 0, 0], r: [0, 0, 0], s: 1 });
/** So lange (s) dauern Weg und Griff ohne eigene Angabe */ export const GLIDE = 0.25, GRAB = 0.35;
export const sameHold = (a: Hold, b: Hold) => a.k === b.k && (a.id ?? '') === (b.id ?? '') && (a.who ?? '') === (b.who ?? '');
export const isRest = (x: Rel) => x.s === 1 && x.p.every((v) => v === 0) && x.r.every((v) => v === 0);
/** Tut dieser Schlüssel überhaupt etwas? */ export const isPlain = (k: PartKey) => k.to.k === 'home' && !k.to.who && isRest(k) && !k.hands?.length && !k.hide;
/** Verändert eine Spur die Figur? */ export const isMoving = (t: PartTrack) => !t.mute && t.keys.some((k) => !isPlain(k));
/** Hand, in der ein Teil von Haus aus liegt */ export const homeHand = (part: string): Hand | null => (part === 'wpnR' ? 'R' : part === 'wpnL' ? 'L' : null);
/** Kommt eine Hand, um das Teil zu holen? */ export const grabs = (part: string, k: PartKey): Hand | null => (!k.stay || k.back === undefined ? null : k.to.k === 'home' && !k.to.who ? homeHand(part) : k.to.k === 'bone' && !k.to.who ? (/^(?:hand|wpn)([RL])$/.exec(k.to.id ?? '')?.[1] as Hand | undefined) ?? null : null);

/** letzter Schlüssel, der zur Zeit `t` gilt; −1 = noch keiner */
export function keyAt(keys: readonly PartKey[], t: number): number { let i = -1; for (let n = 0; n < keys.length && keys[n]!.t <= t + 1e-6; n++) i = n; return i; }
const HOLD_KEY = restKey(-1);
export const holdAt = (keys: readonly PartKey[], i: number): PartKey => keys[i] ?? HOLD_KEY;
/** Weg vor dem Schlüssel `n` von seinem Vorgänger herüber; 0 = keiner */
export function glideOf(keys: readonly PartKey[], n: number): number { const k = keys[n], was = holdAt(keys, n - 1); if (!k || k.stay || sameHold(k.to, was.to)) return 0; return Math.min(k.glide ?? GLIDE, n ? k.t - was.t : k.t); }
const smooth = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
/** Anteil 0..1, mit dem das Teil zur Zeit `t` schon am nächsten Halt ist */
export function glideAt(keys: readonly PartKey[], i: number, t: number): number { const g = glideOf(keys, i + 1); return g > 0 ? smooth((t - keys[i + 1]!.t + g) / g) : 0; }
/**
 * Lage am Halt des Schlüssels `i` zur Zeit `t`: Ort und Größe fertig gerechnet, die Drehung liegt `k` weit zwischen `a` und `b`.
 * Schlüssel am selben Halt bilden einen Weg; ohne eigenen Übergang läuft er weich durch und hält nur an seinen Enden. `first`: Lage beim Wechsel, wenn das Teil geblieben ist, wo es war
 */
export function pathAt(keys: readonly PartKey[], i: number, t: number, first: Rel | null): { p: V3; s: number; a: V3; b: V3; k: number } {
  const x = holdAt(keys, i); let from = i; while (from > 0 && sameHold(keys[from - 1]!.to, x.to)) from--; const l: { t: number; r: Rel; e?: Ease }[] = [];
  for (let n = Math.max(0, from); n < keys.length && sameHold(keys[n]!.to, x.to); n++) { const k = keys[n]!, stays = n === from && !!first; if (!stays) { l.push({ t: k.t, r: k, ...(k.e ? { e: k.e } : {}) }); continue; } l.push({ t: k.t, r: first!, ...(k.e && k.back === undefined ? { e: k.e } : {}) }); if (k.back !== undefined) { const end = k.t + Math.max(1e-3, k.back), next = keys[n + 1]; if (!next || !sameHold(next.to, x.to) || next.t > end + 1e-3) l.push({ t: end, r: k, ...(k.e ? { e: k.e } : {}) }); } }
  if (l.length < 2 || t <= l[0]!.t) { const r = l[0]?.r ?? x; return { p: r.p, s: r.s, a: r.r, b: r.r, k: 0 }; } const track = l.map((q, n): Key => ({ t: q.t, v: [...q.r.p, q.r.s, n], ...(q.e ? { e: q.e } : {}) })), v = valuesAt(track, t), n = Math.min(l.length - 2, Math.max(0, Math.floor(v[4]! + 1e-9)));
  return { p: [v[0]!, v[1]!, v[2]!], s: v[3]!, a: l[n]!.r.r, b: l[n + 1]!.r.r, k: Math.min(1, Math.max(0, v[4]! - n)) };
}
/** Wie fest eine Hand das Teil gerade führt (0..1) und nach welchem Schlüssel */
export function handAt(part: string, keys: readonly PartKey[], i: number, t: number, hand: Hand): { w: number; key: PartKey } | null {
  const has = (n: number) => { const k = keys[n]; return !!k && (!!k.hands?.includes(hand) || grabs(part, k) === hand); }, x = keys[i], n = keys[i + 1];
  /* Beim Zurückholen führt die Hand nur, bis das Teil wieder in ihr liegt; danach ist beides dasselbe */ if (x && has(i)) { if (x.hands?.includes(hand) || t < x.t + x.back!) return { w: 1, key: x }; }
  if (n && has(i + 1)) { const g = Math.min(n.glide ?? (n.stay ? GRAB : GLIDE), x ? n.t - x.t : n.t), w = g > 0 ? smooth((t - n.t + g) / g) : 0; if (w > 0) return { w, key: n }; }
  if (x && !has(i) && keys[i - 1]?.hands?.includes(hand)) { const w = 1 - smooth((t - x.t) / GLIDE); if (w > 0) return { w, key: keys[i - 1]! }; }
  return null;
}
/** Zeiten einer Spur umrechnen; zwei Schlüssel zur selben Zeit werden einer */
export function retimeParts(l: readonly PartTrack[] | undefined, f: (t: number) => number): void { for (const x of l ?? []) { for (const k of x.keys) k.t = Math.round(Math.max(0, f(k.t)) * 1e4) / 1e4; x.keys.sort((a, b) => a.t - b.t); x.keys = x.keys.filter((k, i) => !i || k.t - x.keys[i - 1]!.t > 1e-4); } }

// ---------------------------------------------------------------- Kuschel, Gizmo, Holzschild
/** Den Katern und dem Holzschild wird nichts abgenommen, angehängt oder ausgetauscht. */
export const untouchable = (id: string): boolean => /(^|_|:)cat_|kuschel|gizmo|keepsake|andenken/i.test(id);
export const NO_CATS = 'Kuschel und Gizmo bleiben ganz: An ihnen lässt sich nichts lösen, abschneiden oder austauschen.';
export function forbiddenParts(figure: string, l: readonly PartTrack[] | undefined): string | null { return l?.length && (untouchable(figure) || l.some((x) => untouchable(x.part) || x.keys.some((k) => untouchable(k.to.id ?? '')))) ? NO_CATS : null; }

// ---------------------------------------------------------------- Prüfung fremder Daten
const ID = /^[A-Za-z][\w-]{0,59}$/, WHO = /^[\w:|.-]{1,80}$/, FIGURE = /^[a-z][a-z0-9_]{1,59}$/, FROM = /^(item:[a-z0-9_]{1,60}(#(side|shoulder|back))?|prop:[a-z0-9_]{1,60}\/\d{1,4}|own:[a-z0-9_]{3,40}|figure:[a-z][a-z0-9_]{1,59}\/[A-Za-z][\w-]{0,59})$/;
export const PART_LIMITS = { tracks: 60, keys: 600, looks: 80, extras: 24, figures: 300 } as const;
const bad = (at: string, why: string): never => { throw new Error(`${at}: ${why}`); };
const obj = (x: unknown, at: string): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : bad(at, 'Hier fehlen Angaben zu einem Teil.'));
const num = (x: unknown, lo: number, hi: number, at: string): number => (typeof x === 'number' && Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : bad(at, 'Hier wird eine Zahl erwartet.'));
const vec = (x: unknown, most: number, at: string): V3 => (Array.isArray(x) && x.length === 3 ? (x.map((v) => num(v, -most, most, at)) as V3) : bad(at, 'Ein Ort braucht drei Werte.'));
const name = (x: unknown, re: RegExp, at: string): string => (typeof x === 'string' && re.test(x) && x !== '__proto__' ? x : bad(at, `„${String(x).slice(0, 40)}“ ist kein Teil und kein Körperteil.`));
const relOf = (o: Record<string, unknown>, at: string): Rel => ({ p: vec(o.p ?? [0, 0, 0], 500, at), r: vec(o.r ?? [0, 0, 0], 36_000, at), s: num(o.s ?? 1, 0.01, 50, at) });
function holdOf(raw: unknown, at: string): Hold {
  const o = obj(raw, at); if (!['home', 'bone', 'part', 'body', 'world', 'ground'].includes(o.k as string)) bad(at, 'Diesen Halt gibt es nicht.'); const k = o.k as Hold['k'], need = k === 'bone' || k === 'part';
  return { k, ...(need ? { id: name(o.id, ID, at) } : {}), ...(o.who === undefined || k === 'world' || k === 'ground' || k === 'home' ? {} : { who: name(o.who, WHO, at) }) };
}
export function checkTracks(raw: unknown, at: string): PartTrack[] {
  if (!Array.isArray(raw) || raw.length > PART_LIMITS.tracks) return bad(at, 'Die Teile sind unlesbar.'); const seen = new Set<string>();
  return raw.map((x): PartTrack => {
    const o = obj(x, at), part = name(o.part, ID, at); if (seen.has(part)) bad(at, 'Ein Teil kommt doppelt vor.'); seen.add(part); if (!Array.isArray(o.keys) || !o.keys.length || o.keys.length > PART_LIMITS.keys) bad(at, 'Einem Teil fehlen die Schlüssel.');
    const keys = (o.keys as unknown[]).map((y): PartKey => {
      const q = obj(y, at), hands = q.hands === undefined ? [] : Array.isArray(q.hands) ? [...new Set(q.hands)].map((h) => (h === 'R' || h === 'L' ? h : bad(at, 'Diese Hand gibt es nicht.'))) : bad(at, 'Diese Hand gibt es nicht.'), g = q.grip === undefined ? null : obj(q.grip, at), grip: PartKey['grip'] = {}; for (const h of ['R', 'L'] as const) if (g?.[h]) { const z = obj(g[h], at); grip[h] = { p: vec(z.p, 5, at), r: vec(z.r, 36_000, at) }; } if (q.e !== undefined && !EASES.includes(q.e as Ease)) bad(at, 'Diesen Übergang gibt es nicht.');
      return { t: num(q.t, 0, 3600, at), to: holdOf(q.to, at), ...relOf(q, at), ...(q.stay ? { stay: true as const } : {}), ...(q.back === undefined ? {} : { back: num(q.back, 0, 30, at) }), ...(q.glide === undefined ? {} : { glide: num(q.glide, 0, 30, at) }), ...(hands.length ? { hands } : {}), ...(Object.keys(grip).length ? { grip } : {}), ...(q.e === undefined ? {} : { e: q.e as Ease }), ...(q.hide ? { hide: true as const } : {}) };
    }).sort((a, b) => a.t - b.t); return { part, keys: keys.filter((k, i) => !i || k.t - keys[i - 1]!.t > 1e-4), ...(o.mute ? { mute: true as const } : {}) };
  });
}
/** Vorlage eines Austauschs oder Zusatzes */
export function checkFrom(x: unknown, at: string): string { if (typeof x !== 'string' || !FROM.test(x)) return bad(at, 'Dieses Modell gibt es nicht.'); if (untouchable(x)) bad(at, NO_CATS); return x; }
const entries = (x: unknown, most: number, at: string) => { const l = Object.entries(obj(x ?? {}, at)); if (l.length > most) bad(at, 'Das sind zu viele Teile.'); return l; }, label = (x: unknown, at: string) => (typeof x === 'string' && x.length <= 60 ? x : bad(at, 'Der Name ist unlesbar.'));
/** `ring`: Zwei Teile, die sich gegenseitig halten */
function ringed(l: Record<string, { to?: Hold }>): boolean { return Object.keys(l).some((id) => { let at: string | undefined = id; for (let n = 0; n < 90 && at; n++) { const to: Hold | undefined = l[at]?.to; at = to?.k === 'part' ? to.id : undefined; if (at === id) return true; } return false; }); }
export const shape: Shape<PartsData> = {
  id: 'parts', title: 'Teile der Figuren', empty: () => ({ figures: {} }),
  check(raw) {
    const d = obj(raw, 'Teile'); return { figures: Object.fromEntries(entries(d.figures, PART_LIMITS.figures, 'Teile').map(([id, x]) => {
      const at = `Teile von „${id}“`; if (!FIGURE.test(id)) bad(at, 'Diese Figur gibt es nicht.'); if (untouchable(id)) bad(at, NO_CATS); const o = obj(x, at);
      const looks = Object.fromEntries(entries(o.looks, PART_LIMITS.looks, at).map(([k, y]) => { const q = obj(y, at), out: PartLook = { ...relOf(q, at) }; if (q.name !== undefined) out.name = label(q.name, at); if (q.hide) out.hide = true; if (q.to !== undefined) out.to = holdOf(q.to, at); if (q.swap !== undefined) out.swap = checkFrom(q.swap, at); if (q.fit !== undefined) out.fit = relOf(obj(q.fit, at), at); return [name(k, ID, at), out]; }));
      const extras = Object.fromEntries(entries(o.extras, PART_LIMITS.extras, at).map(([k, y]) => { const q = obj(y, at); return [name(k, ID, at), { ...relOf(q, at), name: label(q.name, at), from: checkFrom(q.from, at), to: holdOf(q.to, at), ...(q.hide ? { hide: true as const } : {}) } satisfies PartExtra]; })); if (ringed({ ...looks, ...extras })) bad(at, 'Zwei Teile halten sich gegenseitig.');
      return [id, { looks, extras }];
    })) };
  },
  count: (d) => Object.values(d.figures).reduce((n, f) => n + Object.keys(f.looks).length + Object.keys(f.extras).length, 0),
};
/** Dauerhafte Änderung als Spur mit einem einzigen Schlüssel */
export const trackOfLook = (part: string, l: PartLook): PartTrack => ({ part, keys: [{ t: 0, to: l.to ?? { k: 'home' }, p: l.p, r: l.r, s: l.s, ...(l.hide ? { hide: true as const } : {}) }] });
