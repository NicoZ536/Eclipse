import type { Tone } from '../../contracts/sim';
import type { Shape } from '../section';
import { type Cond, type Effect, bad, cond, conds, dict, effects, int, list, maybeName, maybeText, name, num, obj, one, own, ownFlag, place, text, tidy } from './kit/story';
import { type Price, price } from './regions';

/** Abschnitt `dialogue`: Gespräche, Bewohner, Läden und Schriftstücke; eigene und geänderte des Spiels. */
export const TONES: readonly Tone[] = ['neutral', 'happy', 'laugh', 'sad', 'surprised', 'angry', 'think', 'hurt', 'threat', 'triumph'];
export interface SayOption { label: string; /** Schritt danach; '' = Gespräch gelesen und zu Ende, 'close' = folgenlos gehen */ to: string; /** Merker */ mark?: string; /** nur dann wählbar */ if?: Cond[]; do?: Effect[] }
export interface SayStep {
  /** abweichender Sprecher; '' = der des Gesprächs, '-' = Erzählstimme */ who?: string; /** wessen Stimme */ sound?: string; text: string; tone?: Tone; /** Ersatztexte, sobald ein Merker gesetzt ist */ alt?: { flag: string; text: string; tone?: Tone }[]; /** Fassung für drei und vier Spieler */ group?: { text: string; labels?: string[]; tone?: Tone };
  options: SayOption[]; /** geschieht, sobald der Satz erscheint */ do?: Effect[]; /** Kamera schwenkt dorthin, solange der Satz steht */ look?: string; /** Lage im Schaubild */ x?: number; y?: number;
}
export interface Talk { title?: string; start: string; steps: Record<string, SayStep>; needs?: string[]; until?: string[]; later?: string; /** weitere Bedingungen */ if?: Cond[] }
export interface Line { text: string; tone?: Tone; needs?: string[]; until?: string[]; later?: string }
/** Station im Tagesablauf: Platz, Aufenthalt in s, was er dort sagt */ export interface DayStop { place: string; stay: number; say?: string }
export interface Spot { region: string; place: string; /** Blickrichtung in Grad; fehlt = zur Mitte des Platzes */ turn?: number; day: DayStop[] }
export interface Person { name: string; role: string; bye: string; /** Gestalt: Bewohner des Spiels, von dem er sie hat */ figure: string; /** Stimme; leer = die der Gestalt */ voice: string; spots: Spot[]; talks: string[]; idle: Line[]; shop: string; /** erst da, wenn das gilt */ needs: Cond[] }
export interface PersonPatch { name?: string; role?: string; bye?: string; idle?: Line[]; /** eigene Gespräche zusätzlich, vor den vorhandenen */ talks?: string[]; shop?: string }
export const WARES = ['item', 'potion', 'resource', 'heal', 'boon'] as const;
export interface Ware { kind: (typeof WARES)[number]; name: string; /** Grundform, leer = zufällig passend */ base?: string; rarity?: string; /** Rohstoff */ what?: string; n: number; price: Price; /** so oft zu haben, 0 = beliebig */ stock: number; if?: Cond[] }
export interface Shop { name: string; /** Begrüßung */ hello: string; wares: Ware[] }
export interface Paper { title: string; text: string; region: string }
export interface DialogueData { talks: Record<string, Talk>; /** geänderte Gespräche des Spiels, vollständig */ changed: Record<string, Talk>; people: Record<string, Person>; folk: Record<string, PersonPatch>; shops: Record<string, Shop>; papers: Record<string, Paper> }

export const TALK_LIMITS = { talks: 200, steps: 80, options: 6, people: 60, shops: 40, wares: 24, papers: 60, spots: 12, stops: 12, lines: 40 } as const;
/** Kater und Holzschild sind für jeden Weg gesperrt */ export const GUARDED = ['kuschel', 'gizmo', 'cat', 'keepsake'] as const;
const tone = (v: unknown, at: string): Tone | undefined => (v === undefined || v === '' ? undefined : one(v, TONES, `${at}: Stimmung`)), flags = (v: unknown, at: string): string[] | undefined => { const l = list(v, at, 12, (f) => text(f, `${at}: Ein Merker`, 60)); return l.length ? l : undefined; };
const open = (id: string) => (GUARDED.some((g) => id.toLowerCase().includes(g)) ? bad('Kuschel, Gizmo und das Holzschild sind gesperrt.') : id);
export function checkTalk(o: Record<string, unknown>, id: string, mine = true): Talk {
  const at = `Gespräch „${id}“`, steps = dict(o.steps, `${at}, Schritte`, TALK_LIMITS.steps, name, (s, k): SayStep => {
    const here = `${at}, „${k}“`; return tidy({ who: s.who === undefined ? undefined : maybeText(s.who, here, 60) || undefined, sound: maybeName(s.sound, here) || undefined, text: text(s.text, `${here}: Der Text`, 900), tone: tone(s.tone, here), alt: list(s.alt, here, 6, (a) => { const q = obj(a, here); return tidy({ flag: text(q.flag, here, 60), text: text(q.text, here, 900), tone: tone(q.tone, here) }); }), group: s.group === undefined ? undefined : (() => { const q = obj(s.group, here); return tidy({ text: text(q.text, here, 900), labels: list(q.labels, here, 6, (l) => maybeText(l, here, 120)), tone: tone(q.tone, here) }); })(),
      options: list(s.options, `${here}, Antworten`, TALK_LIMITS.options, (x): SayOption => { const q = obj(x, here), mark = maybeText(q.mark, `${here}: Der Merker`, 60); if (mine && mark && !ownFlag(mark)) bad(`${here}: Eigene Merker beginnen mit „x_“. „${mark}“ gehört dem Spiel.`); return tidy({ label: text(q.label, `${here}: Eine Antwort`, 160), to: maybeName(q.to, `${here}: Eine Antwort`), mark: mark || undefined, if: list(q.if, here, 8, (c) => cond(c, here)), do: effects(q.do, here) }) as SayOption; }), do: effects(s.do, here), look: s.look === undefined || s.look === '' ? undefined : place(s.look, here), x: s.x === undefined ? undefined : num(s.x, here, -1e5, 1e5), y: s.y === undefined ? undefined : num(s.y, here, -1e5, 1e5) }) as SayStep;
  });
  const start = name(o.start, `${at}: Der Anfang`); if (!Object.hasOwn(steps, start)) bad(`${at}: Der erste Satz fehlt.`); for (const [k, s] of Object.entries(steps)) { s.options = (s.options ?? []).map((q) => ({ ...q, to: q.to ?? '' })); if (!s.options.length) s.options = [{ label: 'Weiter', to: '' }]; for (const q of s.options) if (q.to && q.to !== 'close' && !Object.hasOwn(steps, q.to)) bad(`${at}, „${k}“: Die Antwort „${q.label}“ führt zu einem Satz, den es nicht gibt.`); }
  return tidy({ title: maybeText(o.title, at, 60) || undefined, start, steps, needs: flags(o.needs, at), until: flags(o.until, at), later: maybeText(o.later, at, 60) || undefined, if: conds(o.if, at) }) as Talk;
}
const lineOf = (v: unknown, at: string): Line => { const o = obj(v, at); return tidy({ text: text(o.text, `${at}: Ein Satz`, 300), tone: tone(o.tone, at), needs: flags(o.needs, at), until: flags(o.until, at), later: maybeText(o.later, at, 60) || undefined }) as Line; };
export function checkPerson(o: Record<string, unknown>, id: string): Person {
  const title = text(o.name, `Bewohner „${id}“: Der Name`, 40), at = `Bewohner „${title}“`;
  return { name: title, role: maybeText(o.role, `${at}: Die Aufgabe`, 60), bye: maybeText(o.bye, `${at}: Der Abschied`, 60) || 'Bis bald.', figure: open(name(o.figure, `${at}: Die Gestalt`)), voice: maybeName(o.voice, `${at}: Die Stimme`), talks: list(o.talks, at, 40, (t) => name(t, `${at}: Ein Gespräch`)), idle: list(o.idle, at, TALK_LIMITS.lines, (l) => lineOf(l, at)), shop: maybeName(o.shop, `${at}: Der Laden`), needs: conds(o.needs, at),
    spots: list(o.spots, `${at}, Plätze`, TALK_LIMITS.spots, (s) => { const q = obj(s, at); return tidy({ region: name(q.region, `${at}: Ein Gebiet`), place: place(q.place, at), turn: q.turn === undefined ? undefined : num(q.turn, at, -360, 360), day: list(q.day, `${at}, Tagesablauf`, TALK_LIMITS.stops, (d) => { const x = obj(d, at); return tidy({ place: place(x.place, at), stay: num(x.stay, `${at}: Der Aufenthalt`, 1, 3600, 20), say: maybeText(x.say, at, 200) || undefined }); }) }) as Spot; }).map((s) => ({ ...s, day: s.day ?? [] })) };
}
export const checkShop = (o: Record<string, unknown>, id: string): Shop => {
  const title = text(o.name, `Laden „${id}“: Der Name`, 40), at = `Laden „${title}“`;
  return { name: title, hello: maybeText(o.hello, at, 300), wares: list(o.wares, `${at}, Waren`, TALK_LIMITS.wares, (w) => { const q = obj(w, at), kind = one(q.kind, WARES, `${at}: Warenart`); return tidy({ kind, name: text(q.name, `${at}: Eine Ware`, 60), base: maybeName(q.base, at) || undefined, rarity: maybeName(q.rarity, at) || undefined, what: maybeName(q.what, at) || undefined, n: int(q.n, `${at}: Die Menge`, 1, 10_000, 1), price: price(q.price, `${at}: Der Preis`), stock: int(q.stock, `${at}: Der Vorrat`, 0, 999, 0), if: list(q.if, at, 6, (c) => cond(c, at)) }) as Ware; }).map((w) => ({ ...w, price: w.price ?? {} })) };
};
export const shape: Shape<DialogueData> = {
  id: 'dialogue', title: 'Gespräche und Bewohner', empty: () => ({ talks: {}, changed: {}, people: {}, folk: {}, shops: {}, papers: {} }),
  check(raw) {
    const r = obj(raw, 'Der Abschnitt');
    return { talks: dict(r.talks, 'Gespräche', TALK_LIMITS.talks, own, (o, id) => checkTalk(o, id)), changed: dict(r.changed, 'Geänderte Gespräche', 400, name, (o, id) => checkTalk(o, id, false)), people: dict(r.people, 'Bewohner', TALK_LIMITS.people, own, checkPerson),
      folk: dict(r.folk, 'Geänderte Bewohner', 80, (k, w) => open(name(k, w)), (o, id) => { const at = `Bewohner „${id}“`; return tidy({ name: maybeText(o.name, at, 40) || undefined, role: maybeText(o.role, at, 60) || undefined, bye: maybeText(o.bye, at, 60) || undefined, idle: o.idle === undefined ? undefined : list(o.idle, at, TALK_LIMITS.lines, (l) => lineOf(l, at)), talks: o.talks === undefined ? undefined : list(o.talks, at, 40, (t) => own(t, at)), shop: maybeName(o.shop, at) || undefined }); }),
      shops: dict(r.shops, 'Läden', TALK_LIMITS.shops, own, checkShop), papers: dict(r.papers, 'Schriftstücke', TALK_LIMITS.papers, own, (o, id) => ({ title: text(o.title, `Schriftstück „${id}“`, 80), text: text(o.text, `Schriftstück „${id}“`, 1500), region: name(o.region, `Schriftstück „${id}“: Das Gebiet`) })) };
  },
  count: (d) => Object.keys(d.talks).length + Object.keys(d.changed).length + Object.keys(d.people).length + Object.values(d.folk).reduce((n, p) => n + Object.keys(p).length, 0) + Object.keys(d.shops).length + Object.keys(d.papers).length,
};
/** Mängel eines Gesprächs: unerreichte Sätze und Kreise ohne Ausgang */
export function talkFaults(t: Talk): { step?: string; level: 'error' | 'warn'; text: string }[] {
  const out: ReturnType<typeof talkFaults> = [], seen = new Set<string>(), open = [t.start]; let ends = false; while (open.length) { const k = open.pop()!, s = t.steps[k]; if (!s || seen.has(k)) continue; seen.add(k); for (const o of s.options) if (!o.to || o.to === 'close') ends ||= !o.to; else open.push(o.to); if (s.options.every((o) => o.if?.length)) out.push({ step: k, level: 'warn', text: `„${short(s.text)}“: Alle Antworten haben Bedingungen. Trifft keine zu, steht dort nur „Weiter“.` }); }
  if (!ends) out.push({ level: 'error', text: 'Kein Weg beendet das Gespräch. Lass eine Antwort ins Freie führen.' }); for (const [k, s] of Object.entries(t.steps)) { if (!seen.has(k)) out.push({ step: k, level: 'warn', text: `„${short(s.text)}“ wird nie erreicht.` }); if (!s.text.trim()) out.push({ step: k, level: 'warn', text: 'Hier fehlt noch der Text.' }); } return out;
}
export const short = (t: string, n = 34) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);
