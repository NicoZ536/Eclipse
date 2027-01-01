import type { Shape } from '../section';
import { PROPS, type Prop, type Track, isCat } from './clips';
import { checkKeys } from './keys';
import { type ActMore, type AirDoc, type RoleMore, checkAct, checkAir, checkMore, forbiddenMore } from './poses';

/**
 * Filme als Daten. Ein vorhandener Film steht hier nur mit dem, was von ihm abweicht; ein eigener ganz. `merge` setzt beides zusammen, `compile` macht daraus ein Drehbuch für das Filmsystem des Spiels.
 * Zeiten in Sekunden ab Filmanfang, nur Kameraschlüssel und Stöße zählen ab dem Beginn ihrer Einstellung. Schnitte liegen lückenlos hintereinander.
 */
export type P3 = [number, number, number];
/** Ort, Blickpunkt, senkrechter Bildwinkel (Grad), Neigung zur Seite (Bogenmaß): wie im Filmsystem */
export interface CamKey { t: number; p: P3; l: P3; fov?: number; roll?: number }
export interface CamPath { wide: CamKey[]; tall: CamKey[]; /** Handkamera, Ausschlag in m */ hand?: number }
export type Format = 'wide' | 'tall';
export interface Jolt { t: number; k: number; dur: number }
/** Eine Einstellung. Ihr Spiel kommt aus der Einstellung `cut` des Films `film`; `skip` und `speed` wählen, welcher Teil davon in welchem Tempo läuft. */
/** Einfache Beschreibung einer Kamera, wie die Ansicht „Einfach“ sie anbietet. Die Fahrt selbst steht immer in `cams`; das Spiel braucht nur sie. */
export const FRAMINGS = ['wide', 'full', 'half', 'near', 'face'] as const, SIDES = ['front', 'frontLeft', 'frontRight', 'left', 'right', 'back'] as const, DRIVES = ['still', 'in', 'out', 'left', 'right', 'rise', 'sink', 'orbit', 'follow'] as const;
export interface PlanDoc { /** Rolle oder Teil des Schauplatzes; leer = alle */ who: string; framing: (typeof FRAMINGS)[number]; side: (typeof SIDES)[number]; drive: (typeof DRIVES)[number]; /** 0..1 */ amount: number; /** Kennzeichen der daraus gerechneten Fahrt. Passt es nicht mehr, wurde die Kamera von Hand geändert. */ mark: string }
export interface CutDoc { id: string; dur: number; set: string; film: string; cut: string; shot: number; jolts?: Jolt[]; skip?: number; speed?: number; /** Überblendung aus der vorigen Einstellung (s); fehlt = harter Schnitt */ cross?: number; plan?: PlanDoc; /** Leere Kulisse: Die Darsteller des Schauplatzes sind nicht da, dazu fehlen die Teile mit diesen Nummern. Kuschel und Gizmo bleiben immer. */ bare?: number[] }
/** Klang, Musik und Stimme nennen eine Kennung des Spiels oder `asset:<Kennung>` einer eingeführten Datei; `lufs` ist deren gemessene Lautheit. */
export interface VoiceDoc { name: string; at: number; dur: number; gain?: number; lufs?: number; /** gehört zum Satz mit dieser Kennung */ line?: string }
export interface CaptionDoc { from: number; to: number; text: string; /** Wer spricht; steht vor dem Text */ who?: string; /** Kennung eines Satzes, den die Karte „Text“ führt */ id?: string; /** Darsteller, dessen Mund sich dazu bewegt: Kennung einer Rolle oder Verweis auf einen Darsteller des Schauplatzes */ role?: string }
export interface CueDoc { at: number; snd: string; gain?: number; rate?: number; dur?: number; lufs?: number }
export interface ScoreDoc { at: number; to: number; track: string; gain: number; fade: number; out?: number; sharp?: true; lufs?: number }
export interface BedDoc { at: number; to: number; snd: string; gain: number; fade?: number; lufs?: number }
export const VEILS = ['black', 'white', 'gold'] as const;
export type VeilColor = (typeof VEILS)[number];
/** Raum eines eigenen Gebiets als Bühne (`film: 'stage'`): Gebiet und Raum, `x_moor.2`; ein gewürfeltes Gebiet nennt dahinter seine Karte, `x_moor.2~31`. Ohne Angabe ist es Karte 7. */
const LAND_CUT = /^(x_[a-z0-9_]{1,36})\.(\d{1,3})(?:~(\d{1,6}))?$/;
/** Karte, die ein gewürfeltes Gebiet im Film ohne Angabe zeigt */ export const LAND_MAP = 7;
export const landCut = (region: string, room: number, map = LAND_MAP): string => `${region}.${room}${map === LAND_MAP ? '' : `~${map}`}`;
export const readLandCut = (cut: string): { region: string; room: number; map: number } | null => { const m = LAND_CUT.exec(cut); return m ? { region: m[1]!, room: Number(m[2]), map: m[3] === undefined ? LAND_MAP : Number(m[3]) } : null; };
/** Lichtstimmung über einen Zeitraum, weich hinein und hinaus */
export interface MoodDoc { at: number; to: number; mood: string; fade: number }
/** Treiben im Bild (Schnee, Funken …) */
export interface DriftDoc { at: number; to: number; kind: string; /** Menge */ k: number; /** Tempo */ speed: number; /** fehlt = die Farbe der Art */ color?: string; /** Ort und Richtung (Grad) eines eigenen Effekts, `kind` ist dann dessen Kennung */ pos?: [x: number, y: number, z: number]; turn?: number }
/** Faktoren auf das Licht des Schauplatzes, 1 = unverändert */
export const LIGHTS = { sun: 'Hauptlicht', amb: 'Himmelslicht', lamps: 'Lampen', exposure: 'Belichtung' } as const;
export type LightId = keyof typeof LIGHTS;
/** Bewegung eines Darstellers: eine berechnete der Figur (`move`) oder ein eigener Clip darüber (`clip`) */
export interface ActDoc extends ActMore { at: number; dur: number; move?: string; take?: number; clip?: string }
/**
 * Etwas im Bild, das eigene Spuren trägt.
 * figure: zusätzliche Figur (`ref` = ihre Kennung, `hero` und `mate` für die Gruppe) · prop: Kulissenteil (`ref` = Art) · lamp: Lichtpunkt
 * part: etwas, das der Schauplatz schon zeigt (`ref` = `<Schauplatz>|p<Nr>` für eine Figur, `|c<Nr>` für ein Teil); seine Spuren gelten als Versatz dazu
 */
export interface RoleDoc extends RoleMore { id: string; kind: 'figure' | 'prop' | 'lamp' | 'part'; ref: string; name: string; at: number; to: number; tracks: Track[]; acts: ActDoc[]; /** Fassung und Landschaft eines Kulissenteils */ variant?: number; theme?: string; /** Reichweite einer Lampe (m) */ reach?: number; mute?: boolean; lock?: boolean; /** Darsteller des Schauplatzes: geht seinen Weg mit eigenen Schritten, statt verschoben zu werden */ walk?: boolean }
export interface Reel {
  dur: number; hold: number; handover: number; bars: number; soft: number;
  cuts: CutDoc[]; cams: Record<string, CamPath>; voice: VoiceDoc[]; captions: CaptionDoc[]; cues: CueDoc[]; score: ScoreDoc[]; beds: BedDoc[]; veils: Record<VeilColor, [number, number][]>;
  moods: MoodDoc[]; drifts: DriftDoc[]; light: Record<LightId, [number, number][]>; roles: RoleDoc[]; /** eigenes Licht einzelner Einstellungen, als Unterschied zu dem des Schauplatzes */ air?: AirDoc[];
}
/** Wann ein Film im Spiel läuft. `replace`: statt eines vorhandenen · `after`: gleich nach einem anderen · `enter`: beim Betreten eines Gebiets · `near`: sobald jemand die Stelle erreicht · `win`: nach dem Sieg über das Gebiet */
export type UseDoc = { on: 'call' } | { on: 'replace' | 'after'; film: string } | { on: 'enter' | 'win'; region: string; once: boolean } | { on: 'near'; region: string; x: number; z: number; r: number; once: boolean };
export interface FilmDoc { /** eigener Film: `reel` ist vollständig */ own?: true; name?: string; use?: UseDoc; reel: Partial<Reel> }
export interface CutsceneData { films: Record<string, FilmDoc> }
/** Kennungen eigener Filme beginnen so; dadurch kollidieren sie nie mit denen des Spiels. */ export const OWN = 'x_';
export const isOwn = (id: string) => id.startsWith(OWN);
/** Leere Bühnen für eigene Szenen */ export const STAGE = 'stage';
export const GROUNDS: Record<string, string> = { meadow: 'Wiese', snow: 'Schnee', sand: 'Sand', stone: 'Steinboden', ash: 'Asche', night: 'Nachtwiese', void: 'Dunkel, ohne Boden' };

const round = (x: number) => Math.round(x * 1000) / 1000;
export const noVeils = (): Reel['veils'] => ({ black: [], white: [], gold: [] }), noLight = (): Reel['light'] => ({ sun: [], amb: [], lamps: [], exposure: [] });
export const emptyReel = (): Reel => ({ dur: 0, hold: 0, handover: 0, bars: 0.4, soft: 1, cuts: [], cams: {}, voice: [], captions: [], cues: [], score: [], beds: [], veils: noVeils(), moods: [], drifts: [], light: noLight(), roles: [] });

/** Setzt Original und Abweichung zusammen. Ohne Original (noch nicht geladen) kommt null, außer der Film ist ein eigener. */
export function merge(base: Reel | null, d: FilmDoc | undefined): Reel | null {
  if (!d) return base; const from = base ?? (d.own ? emptyReel() : null); if (!from) return null;
  return { ...from, ...d.reel, cams: { ...from.cams, ...d.reel.cams }, veils: { ...from.veils, ...d.reel.veils }, light: { ...from.light, ...d.reel.light } };
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
/** Nur was abweicht. Bei Kamerafahrten zählt jede Einstellung für sich, bei Blenden und Licht jede Spur. */
export function diff(base: Reel | null, reel: Reel): Partial<Reel> {
  const used = new Set(reel.cuts.map((c) => c.id)); if (!base) return { ...structuredClone(reel), cams: Object.fromEntries(Object.entries(reel.cams).filter(([id]) => used.has(id))) }; const out: Partial<Record<keyof Reel, unknown>> = {};
  for (const k of Object.keys(reel) as (keyof Reel)[]) {
    if (k === 'cams' || k === 'veils' || k === 'light') { const a = base[k] as Record<string, unknown>, b = reel[k] as Record<string, unknown>, part = Object.fromEntries(Object.entries(b).filter(([id, x]) => (k !== 'cams' || used.has(id)) && !same(a[id], x))); if (Object.keys(part).length) out[k] = structuredClone(part); } else if (!same(base[k], reel[k])) out[k] = structuredClone(reel[k]);
  }
  return out as Partial<Reel>;
}

/** Beginn jeder Einstellung */
export function starts(cuts: readonly CutDoc[]): number[] { let at = 0; return cuts.map((c) => { const t = round(at); at += c.dur; return t; }); }
/** Schauplatz im Filmsystem: Was aus einem anderen Film stammt, baut sich so auf wie dort und steht darum für sich. */
export const setOf = (c: Pick<CutDoc, 'set' | 'film' | 'cut'>, film: string) => (c.film === STAGE ? `${STAGE}@${c.cut}` : c.film === film ? c.set : `${c.set}@${c.film}`);

/** Drehbuch in der Form von `src/film/script.ts` */
export interface Compiled {
  id: string; dur: number; hold: number; handover: number; bars: number; soft?: number; cuts: { id: string; shot: number; set: string; at: number; dur: number; jolts?: Jolt[] }[];
  voice: VoiceDoc[]; captions: { from: number; to: number; text: string }[]; cues: CueDoc[]; score: ScoreDoc[]; beds: BedDoc[]; veils: { color: VeilColor; keys: [number, number][] }[];
}
const order = <T,>(l: readonly T[], at: (x: T) => number): T[] => l.map((x, i) => [x, i] as const).sort((a, b) => at(a[0]) - at(b[0]) || a[1] - b[1]).map(([x]) => x);
/** Eigene Dateien eines Films samt Lautheit */
export function ownSounds(r: Partial<Reel>): Map<string, number | undefined> { const out = new Map<string, number | undefined>(), add = (ref: string, lufs?: number) => { if (ref.startsWith('asset:')) out.set(ref, lufs ?? out.get(ref)); }; for (const v of r.voice ?? []) add(v.name, v.lufs); for (const x of [...(r.cues ?? []), ...(r.beds ?? [])]) add(x.snd, x.lufs); for (const s of r.score ?? []) add(s.track, s.lufs); return out; }
/** Aufnahmen des Spiels liegen bei −18,5 LUFS, Musik am Ausgang bei −24: So laut klingen auch eigene. */ const level = (gain: number, target: number, lufs?: number) => (lufs === undefined ? gain : gain * 10 ** (Math.min(24, target - lufs) / 20));
export const spoken = (c: Pick<CaptionDoc, 'text' | 'who'>) => (c.who?.trim() ? `${c.who.trim()}: ${c.text}` : c.text);
export function compile(id: string, r: Reel): Compiled {
  const at = starts(r.cuts), veils = VEILS.filter((c) => r.veils[c].length).map((color) => ({ color, keys: order(r.veils[color], (k) => k[0]) }));
  /* Die erste Blende deckt im Filmsystem das Warten vor dem Anfang: Sie muss die schwarze sein */ if (veils.length && veils[0]!.color !== 'black') veils.unshift({ color: 'black', keys: [[0, 0]] });
  return {
    id, dur: r.dur, hold: r.hold, handover: r.handover, bars: r.bars, soft: r.soft, cuts: r.cuts.map((c, i) => ({ id: c.id, shot: c.shot, set: setOf(c, id), at: at[i]!, dur: c.dur, ...(c.jolts?.length ? { jolts: order(c.jolts, (j) => j.t) } : {}) })),
    voice: order(r.voice, (v) => v.at).map(({ name, at, dur, gain, lufs }) => { const g = level(gain ?? 1, -18.5, lufs); return { name, at, dur, ...(g === 1 ? {} : { gain: g }) }; }), captions: order(r.captions, (c) => c.from).map((c) => ({ from: c.from, to: c.to, text: spoken(c) })), cues: order(r.cues, (c) => c.at), score: order(r.score, (s) => s.at).map(({ lufs, ...s }) => ({ ...s, gain: level(s.gain, -24, lufs) })), beds: order(r.beds, (b) => b.at), veils,
  };
}
/** So lange liest man an einem Satz (s): rund 15 Zeichen je Sekunde, dazu ein Augenblick zum Hinsehen */ export const readTime = (text: string) => round(Math.max(1.4, 0.7 + text.trim().length / 15));
/** Wie weit der Mund eines Darstellers zur Zeit `t` offen steht, 0..1. Mit Aufnahme spricht er, solange sie läuft, sonst so lange, wie sich der Satz spricht. */
export function saying(r: Pick<Reel, 'captions' | 'voice'>, role: string, t: number): number {
  for (const c of r.captions) {
    if (c.role !== role || t < c.from - 0.1 || t > c.to + 30) continue; const v = c.id ? r.voice.find((x) => x.line === c.id && !isUtter(x.name)) : undefined, a = v ? v.at : c.from + 0.05, b = v ? v.at + v.dur : Math.min(c.to, c.from + Math.max(0.7, c.text.length / 15)); if (t < a || t > b) continue;
    return Math.min(1, (t - a) / 0.12, (b - t) / 0.12) * (0.14 + 0.5 * Math.abs(Math.sin(t * 9.2) * Math.sin(t * 5.7 + 0.6)));
  } return 0;
}
/** Kurzer wortloser Laut einer Person statt gesprochener Sprache */ export const isUtter = (name: string) => name.startsWith('../voice/');
export const sortKeys = (k: readonly CamKey[]): CamKey[] => order(k, (x) => x.t);
/** Wert einer geraden Spur aus Paaren; leer = `rest` */
export function levelAt(k: readonly (readonly [number, number])[], t: number, rest: number): number { if (!k.length) return rest; let a: readonly [number, number] | null = null, b: readonly [number, number] | null = null; for (const x of k) { if (x[0] <= t && (!a || x[0] >= a[0])) a = x; if (x[0] > t && (!b || x[0] < b[0])) b = x; } if (!a) return b![1]; if (!b) return a[1]; return a[1] + (b[1] - a[1]) * ((t - a[0]) / Math.max(1e-6, b[0] - a[0])); }
/** Deckung eines Zeitraums mit weichen Rändern, 0..1 */
export function weightAt(x: { at: number; to: number; fade?: number }, t: number): number { if (t < x.at || t >= x.to) return 0; const f = Math.min(x.fade ?? 0, (x.to - x.at) / 2), k = f <= 0 ? 1 : Math.min(1, (t - x.at) / f, (x.to - t) / f); return k * k * (3 - 2 * k); }

/** Kuschel und Gizmo: In keinem Film stößt ihnen etwas zu. */
const HARM = /death|downed|stagger|stun|hit|spawn|freeze|attack|heavy|thrust|slam|roar/i;
/** Verständlicher Grund, warum das nicht geht, sonst null */
export function forbiddenRole(r: Pick<RoleDoc, 'ref' | 'name' | 'acts' | 'tracks'> & RoleMore, cat = isCat(r.ref) || isCat(r.name)): string | null {
  if (!cat) return null; if (r.acts.some((a) => HARM.test(a.move ?? ''))) return 'Den Katern stößt nichts zu: Diese Bewegung gibt es für sie nicht.';
  for (const k of r.tracks) { if (k.prop === 'color') return 'Den Katern stößt nichts zu: Ihr Fell behält seine Farbe.'; if (k.prop === 'opacity' || k.prop === 'visible') return 'Den Katern stößt nichts zu: Sie lösen sich nicht auf. Lass sie lieber aus dem Bild laufen.'; if (k.prop === 'scale' && k.keys.some((x) => x.v[0]! < 0.7 || x.v[0]! > 1.6)) return 'Den Katern stößt nichts zu: Sie behalten etwa ihre Größe.'; if (k.prop === 'pos' && k.keys.some((x, i) => { const n = k.keys[i + 1]; return x.v[1]! > 1.8 || x.v[1]! < -0.4 || (!!n && Math.hypot(...n.v.map((v, c) => v - x.v[c]!)) / Math.max(0.05, n.t - x.t) > 9); })) return 'Den Katern stößt nichts zu: Sie laufen und springen, aber sie werden nicht geworfen und fallen nicht tief.'; if (k.prop === 'rot' && k.keys.some((x) => Math.abs(x.v[0]!) > 40 || Math.abs(x.v[2]!) > 40)) return 'Den Katern stößt nichts zu: Sie bleiben auf den Pfoten.'; }
  return forbiddenMore(r);
}

// ---- Prüfung fremder Daten
const obj = (x: unknown, where: string): Record<string, unknown> => { if (!x || typeof x !== 'object' || Array.isArray(x)) throw new Error(`${where}: Hier fehlen Angaben.`); return x as Record<string, unknown>; }, list = (x: unknown, where: string): unknown[] => { if (!Array.isArray(x)) throw new Error(`${where}: Hier wird eine Liste erwartet.`); if (x.length > 2000) throw new Error(`${where}: Das sind zu viele Einträge.`); return x; };
const text = (x: unknown, where: string, max = 120): string => { if (typeof x !== 'string' || x.length > max) throw new Error(`${where}: Hier wird Text erwartet.`); return x; }, id = (x: unknown, where: string): string => { const s = text(x, where, 80); if (!/^[\w.:|@~/-]+$/.test(s) || s === '__proto__') throw new Error(`${where}: „${s}“ ist keine Kennung.`); return s; };
const num = (x: unknown, where: string, lo = -1e4, hi = 1e4): number => { if (typeof x !== 'number' || !Number.isFinite(x)) throw new Error(`${where}: Hier wird eine Zahl erwartet.`); return Math.min(hi, Math.max(lo, x)); }, T = (x: unknown, where: string) => num(x, where, 0, 3600);
const vec = (x: unknown, where: string): P3 => { const l = list(x, where); if (l.length !== 3) throw new Error(`${where}: Ein Ort hat drei Werte.`); return l.map((v) => num(v, where)) as P3; }, maybe = <K extends string, V>(k: K, x: unknown, f: (x: unknown) => V): Partial<Record<K, V>> => (x === undefined ? {} : { [k]: f(x) } as Record<K, V>);
const loud = (q: Record<string, unknown>, w: string) => maybe('lufs', q.lufs, (v) => num(v, w, -80, 6));
const pairs = (x: unknown, where: string, hi: number): [number, number][] => list(x, where).map((k) => { const p = list(k, where); return [T(p[0], where), num(p[1], where, 0, hi)]; });
const span = (o: Record<string, unknown>, w: string) => { const at = T(o.at, w), to = T(o.to, w); return { at, to: Math.max(at, to) }; };
function checkPlan(raw: unknown, w: string): PlanDoc { const o = obj(raw, w), one = <T extends string>(l: readonly T[], x: unknown): T => { if (!l.includes(x as T)) throw new Error(`${w}: Die Kamera „${String(x)}“ gibt es nicht.`); return x as T; }; return { who: text(o.who, w), framing: one(FRAMINGS, o.framing), side: one(SIDES, o.side), drive: one(DRIVES, o.drive), amount: num(o.amount, w, 0, 1), mark: text(o.mark, w, 40) }; }
function checkPath(raw: unknown, w: string): CamPath { const o = obj(raw, w), keys = (x: unknown): CamKey[] => { const l = list(x, w).map((k): CamKey => { const q = obj(k, w); return { t: T(q.t, w), p: vec(q.p, w), l: vec(q.l, w), ...maybe('fov', q.fov, (v) => num(v, w, 4, 120)), ...maybe('roll', q.roll, (v) => num(v, w, -3.2, 3.2)) }; }); if (!l.length) throw new Error(`${w}: Eine Einstellung braucht mindestens einen Kamerapunkt.`); return l; }; return { wide: keys(o.wide), tall: keys(o.tall), ...maybe('hand', o.hand, (v) => num(v, w, 0, 0.5)) }; }
function checkRole(raw: unknown, w: string): RoleDoc {
  const o = obj(raw, w), kind = text(o.kind, w) as RoleDoc['kind']; if (!['figure', 'prop', 'lamp', 'part'].includes(kind)) throw new Error(`${w}: „${kind}“ gibt es nicht.`); const name = text(o.name, w), at = `${w}, ${name}`;
  const out: RoleDoc = { id: id(o.id, at), kind, ref: text(o.ref, at), name, ...span(o, at), tracks: list(o.tracks ?? [], at).map((k): Track => { const q = obj(k, at), prop = q.prop as Prop; if (!Object.hasOwn(PROPS, prop)) throw new Error(`${at}: „${String(prop)}“ gibt es nicht.`); return { bone: '', prop, keys: checkKeys(q.keys, PROPS[prop].n, at), ...(q.mute ? { mute: true } : {}), ...(q.lock ? { lock: true } : {}) }; }), acts: list(o.acts ?? [], at).map((a): ActDoc => { const q = obj(a, at); return { at: T(q.at, at), dur: num(q.dur, at, 0.02, 3600), ...maybe('move', q.move, (v) => text(v, at)), ...maybe('take', q.take, (v) => Math.round(num(v, at, 0, 99))), ...maybe('clip', q.clip, (v) => text(v, at)), ...checkAct(q, at) }; }), ...maybe('variant', o.variant, (v) => Math.round(num(v, at, 0, 99))), ...maybe('theme', o.theme, (v) => id(v, at)), ...maybe('reach', o.reach, (v) => num(v, at, 0.5, 60)), ...(o.mute ? { mute: true } : {}), ...(o.lock ? { lock: true } : {}), ...(o.walk ? { walk: true } : {}), ...checkMore(o, at) };
  const why = forbiddenRole(out); if (why) throw new Error(`${at}: ${why}`); return out;
}
function checkReel(raw: unknown, w: string, whole: boolean): Partial<Reel> {
  const o = obj(raw, w), out: Partial<Reel> = {}, has = (k: keyof Reel) => { if (o[k] !== undefined) return true; if (whole) throw new Error(`${w}: Der Film ist nicht vollständig (${k}).`); return false; };
  for (const k of ['dur', 'hold', 'handover'] as const) if (has(k)) out[k] = T(o[k], w); if (has('bars')) out.bars = num(o.bars, w, 0, 5); if (has('soft')) out.soft = num(o.soft, w, 0, 10);
  if (has('cuts')) { out.cuts = list(o.cuts, w).map((c): CutDoc => { const q = obj(c, w); return { id: id(q.id, w), dur: num(q.dur, w, 0.05, 3600), set: id(q.set, w), film: id(q.film, w), cut: id(q.cut, w), shot: Math.round(num(q.shot, w, 0, 999)), ...maybe('jolts', q.jolts, (l) => list(l, w).map((j) => { const x = obj(j, w); return { t: T(x.t, w), k: num(x.k, w, 0, 2), dur: num(x.dur, w, 0.02, 20) }; })), ...maybe('skip', q.skip, (v) => T(v, w)), ...maybe('speed', q.speed, (v) => num(v, w, 0, 8)), ...maybe('cross', q.cross, (v) => num(v, w, 0, 10)), ...maybe('plan', q.plan, (v) => checkPlan(v, w)), ...maybe('bare', q.bare, (l) => list(l, w).map((v) => Math.round(num(v, w, 0, 999)))) }; }); if (!out.cuts.length) throw new Error(`${w}: Ein Film braucht mindestens eine Einstellung.`); if (new Set(out.cuts.map((c) => c.id)).size !== out.cuts.length) throw new Error(`${w}: Zwei Einstellungen haben dieselbe Kennung.`); }
  if (has('cams')) { out.cams = Object.fromEntries(Object.entries(obj(o.cams, w)).map(([k, v]) => [id(k, w), checkPath(v, `${w}, Kamera ${k}`)])); if (whole) for (const c of out.cuts!) if (!out.cams[c.id]) throw new Error(`${w}: Für eine Einstellung fehlt die Kamera.`); }
  if (has('voice')) out.voice = list(o.voice, w).map((x) => { const q = obj(x, w); return { name: text(q.name, w), at: T(q.at, w), dur: num(q.dur, w, 0.01, 600), ...maybe('gain', q.gain, (v) => num(v, w, 0, 4)), ...loud(q, w), ...maybe('line', q.line, (v) => id(v, w)) }; }); if (has('captions')) out.captions = list(o.captions, w).map((x) => { const q = obj(x, w), from = T(q.from, w); return { from, to: Math.max(from, T(q.to, w)), text: text(q.text, w, 400), ...maybe('who', q.who, (v) => text(v, w, 60)), ...maybe('id', q.id, (v) => id(v, w)), ...maybe('role', q.role, (v) => id(v, w)) }; });
  if (has('cues')) out.cues = list(o.cues, w).map((x) => { const q = obj(x, w); return { at: T(q.at, w), snd: text(q.snd, w), ...maybe('gain', q.gain, (v) => num(v, w, 0, 4)), ...maybe('rate', q.rate, (v) => num(v, w, 0.1, 4)), ...maybe('dur', q.dur, (v) => num(v, w, 0.02, 600)), ...loud(q, w) }; });
  if (has('score')) out.score = list(o.score, w).map((x) => { const q = obj(x, w); return { ...span(q, w), track: text(q.track, w), gain: num(q.gain, w, 0, 4), fade: num(q.fade, w, 0, 30), ...maybe('out', q.out, (v) => num(v, w, 0, 30)), ...(q.sharp ? { sharp: true as const } : {}), ...loud(q, w) }; }); if (has('beds')) out.beds = list(o.beds, w).map((x) => { const q = obj(x, w); return { ...span(q, w), snd: text(q.snd, w), gain: num(q.gain, w, 0, 4), ...maybe('fade', q.fade, (v) => num(v, w, 0, 30)), ...loud(q, w) }; });
  if (has('veils')) { const v = obj(o.veils, w), l: Partial<Reel['veils']> = {}; for (const c of VEILS) if (v[c] !== undefined || whole) l[c] = pairs(v[c] ?? [], w, 1); out.veils = l as Reel['veils']; } if (has('light')) { const v = obj(o.light, w), l: Partial<Reel['light']> = {}; for (const c of Object.keys(LIGHTS) as LightId[]) if (v[c] !== undefined || whole) l[c] = pairs(v[c] ?? [], w, 8); out.light = l as Reel['light']; }
  if (has('moods')) out.moods = list(o.moods, w).map((x) => { const q = obj(x, w); return { ...span(q, w), mood: id(q.mood, w), fade: num(q.fade, w, 0, 30) }; }); if (has('drifts')) out.drifts = list(o.drifts, w).map((x) => { const q = obj(x, w); return { ...span(q, w), kind: id(q.kind, w), k: num(q.k, w, 0, 2), speed: num(q.speed, w, 0, 8), ...maybe('pos', q.pos, (v) => { if (!Array.isArray(v) || v.length !== 3) throw new Error(`${w}: Der Ort des Effekts ist unlesbar.`); return v.map((n) => num(n, w, -200, 200)) as [number, number, number]; }), ...maybe('turn', q.turn, (v) => num(v, w, -360, 360)), ...maybe('color', q.color, (v) => { const c = text(v, w, 9); if (!/^#[0-9a-f]{6}$/i.test(c)) throw new Error(`${w}: Das ist keine Farbe.`); return c; }) }; });
  if (has('roles')) { out.roles = list(o.roles, w).map((x) => checkRole(x, w)); if (new Set(out.roles.map((r) => r.id)).size !== out.roles.length) throw new Error(`${w}: Zwei Darsteller haben dieselbe Kennung.`); } if (o.air !== undefined) out.air = checkAir(o.air, w); return out;
}
function checkUse(raw: unknown, w: string): UseDoc { const o = obj(raw, w); switch (o.on) { case 'call': return { on: 'call' }; case 'replace': case 'after': return { on: o.on, film: id(o.film, w) }; case 'enter': case 'win': return { on: o.on, region: id(o.region, w), once: o.once !== false }; case 'near': return { on: 'near', region: id(o.region, w), x: num(o.x, w), z: num(o.z, w), r: num(o.r, w, 0.5, 100), once: o.once !== false }; default: throw new Error(`${w}: Diesen Auslöser gibt es nicht.`); } }
export function checkFilm(raw: unknown, key: string): FilmDoc { const d = obj(raw, `Film „${key}“`), own = isOwn(key), name = d.name === undefined ? undefined : text(d.name, `Film „${key}“`), w = `Film „${name ?? key}“`; id(key, w); if (!!d.own !== own) throw new Error(`${w}: Die Kennung passt nicht zu seiner Art.`); return { ...(own ? { own: true as const } : {}), ...(name === undefined ? {} : { name }), ...(own && d.use !== undefined ? { use: checkUse(d.use, w) } : {}), reel: checkReel(d.reel ?? {}, w, own) }; }
export const shape: Shape<CutsceneData> = {
  id: 'cutscenes', title: 'Filme', empty: () => ({ films: {} }),
  check: (raw) => ({ films: Object.fromEntries(Object.entries(obj(obj(raw, 'Filme').films ?? {}, 'Filme')).map(([k, d]) => [k, checkFilm(d, k)])) }), count: (d) => Object.keys(d.films).length,
};
