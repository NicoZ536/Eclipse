import { CLASS_IDS, DIFFICULTY_IDS, RARITIES, RESOURCE_IDS } from '../../../contracts/ids';

/**
 * Bedingungen und Wirkungen der Geschichte: dieselben für Gespräche, Aufträge, Bewohner und Läden. Reine Daten samt Prüfung; ausgeführt werden sie in ../../sim/story/act.
 * Kennungen eigener Dinge beginnen mit `x_`; so verwechselt sie niemand mit denen des Spiels.
 */
export type Cond =
  /** Merker der Geschichte: Gespräch gelesen, Entscheidung gemerkt */ | { k: 'flag'; flag: string; not?: true }
  | { k: 'quest'; quest: string; not?: true } | { k: 'boss'; boss: string; not?: true } | /** eigenes Gebiet geschafft */ { k: 'region'; region: string; not?: true }
  | { k: 'level'; min: number } | { k: 'class'; cls: string; not?: true } | { k: 'party'; min: number } | { k: 'grade'; min: number } | /** Vorrat, den der Spieler gerade dabeihat */ { k: 'has'; what: string; n: number } | /** laufender Auftrag, dieser Schritt erledigt */ { k: 'step'; step: string; not?: true };
export type Effect =
  | { k: 'flag'; flag: string } | { k: 'toast'; text: string; tone: ToastTone } | { k: 'give'; what: string; n: number } | { k: 'take'; what: string; n: number } | { k: 'item'; rarity: string; base?: string } | { k: 'heal'; n: number } | { k: 'boon' }
  | { k: 'foes'; enemy: string; n: number; elite?: string } | { k: 'film'; film: string } | { k: 'sound'; name: string } | { k: 'music'; name: string } | /** Kamera schwenkt dorthin */ { k: 'look'; place: string; s: number }
  | { k: 'shop'; shop: string } | { k: 'talk'; talk: string } | /** eigenes Ereignis für Blaupausen */ { k: 'signal'; name: string } | /** nächster Schritt des Auftrags; leer = der jetzige gilt als erledigt */ { k: 'step'; step: string } | { k: 'end'; won: boolean } | /** Fenster der Zuflucht öffnen */ { k: 'panel'; panel: string } | /** Tor oder Truhe aus dem Szenen-Editor */ { k: 'gate'; ref: string; how: 'open' | 'close' };
export const TOAST_TONES = ['info', 'good', 'bad', 'epic'] as const; export type ToastTone = (typeof TOAST_TONES)[number];
export const PANELS = ['smithy', 'archive', 'sanctuary', 'market', 'training', 'portal', 'board', 'harbor', 'altar', 'inventory', 'character', 'map'] as const;

// ---------------------------------------------------------------- Prüfung
export const bad = (t: string): never => { throw new Error(t); };
const TAKEN = new Set(['__proto__', 'constructor', 'prototype']), OWN = /^x_[a-z0-9_]{1,36}$/, NAME = /^[A-Za-z0-9][\w.:#@,/-]{0,79}$/;
export type Raw = Record<string, unknown>;
export const obj = (v: unknown, what: string): Raw => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Raw) : bad(`${what} ist unlesbar.`));
/** Kennung eines eigenen Inhalts */ export const own = (v: unknown, what: string): string => (typeof v === 'string' && OWN.test(v) && !TAKEN.has(v) ? v : bad(`${what} hat keine brauchbare Kennung.`));
/** Kennung eines Inhalts des Spiels oder des Projekts */ export const name = (v: unknown, what: string): string => (typeof v === 'string' && NAME.test(v) && !TAKEN.has(v) ? v : bad(`${what} hat keine brauchbare Kennung.`));
export const maybeName = (v: unknown, what: string): string => (v === undefined || v === '' || v === null ? '' : name(v, what));
/** Text: zu langer ist ein Fehler, denn abgeschnittene Sätze fielen erst im Spiel auf */
export const text = (v: unknown, what: string, max = 600): string => (typeof v === 'string' && v.length <= max ? v : bad(`${what} fehlt oder ist länger als ${max} Zeichen.`));
export const maybeText = (v: unknown, what: string, max = 600): string => (v === undefined || v === null ? '' : text(v, what, max));
/** Zahl; Werte außerhalb rücken an die Grenze */
export const num = (v: unknown, what: string, min: number, max: number, or?: number): number => (v === undefined && or !== undefined ? or : typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : bad(`${what} ist keine brauchbare Zahl.`));
export const int = (v: unknown, what: string, min: number, max: number, or?: number): number => Math.round(num(v, what, min, max, or));
export const one = <T extends string>(v: unknown, l: readonly T[], what: string, or?: T): T => (l.includes(v as T) ? (v as T) : or !== undefined && (v === undefined || v === '') ? or : bad(`${what}: „${String(v).slice(0, 40)}“ gibt es nicht.`));
export function list<T>(v: unknown, what: string, max: number, f: (x: unknown, i: number) => T): T[] { if (v === undefined || v === null) return []; if (!Array.isArray(v)) return bad(`${what}: Hier wird eine Liste erwartet.`); if (v.length > max) bad(`${what}: höchstens ${max}, hier sind es ${v.length}.`); return v.map(f); }
export function dict<T>(v: unknown, what: string, max: number, key: (k: unknown, what: string) => string, f: (x: Raw, id: string) => T): Record<string, T> { if (v === undefined || v === null) return {}; const o = obj(v, what), l = Object.entries(o); if (l.length > max) bad(`${what}: höchstens ${max}, hier sind es ${l.length}.`); return Object.fromEntries(l.map(([k, x]) => { const id = key(k, what); return [id, f(obj(x, `${what}, „${id}“`), id)]; })); }
/** Fehlende Angaben und leere Listen fallen weg; leere Texte bleiben, denn sie sind eine Angabe */ export const tidy = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && !(Array.isArray(v) && !v.length))) as T;

export const GOODS = [...RESOURCE_IDS, 'xp', 'potion'] as const;
const FLAG = /^[\w.-]{1,60}$/, flag = (v: unknown, at: string): string => (typeof v === 'string' && FLAG.test(v) && !TAKEN.has(v) ? v : bad(`${at}: Ein Merker braucht einen Namen aus Buchstaben, Ziffern und „_“.`));
/** Merker, die Spielregeln oder Geschichte des Spiels steuern, setzt kein eigener Inhalt: Er öffnete sonst Gebiete oder verbrauchte Gespräche. */ export const ownFlag = (f: string) => f.startsWith('x_');
export function cond(v: unknown, at: string): Cond {
  const c = obj(v, `${at}, Bedingung`), not = c.not === true ? { not: true as const } : {};
  switch (c.k) {
    case 'flag': return { k: 'flag', flag: flag(c.flag, at), ...not }; case 'quest': return { k: 'quest', quest: name(c.quest, `${at}: Der Auftrag`), ...not }; case 'boss': return { k: 'boss', boss: name(c.boss, `${at}: Der Boss`), ...not }; case 'region': return { k: 'region', region: name(c.region, `${at}: Das Gebiet`), ...not };
    case 'level': return { k: 'level', min: int(c.min, `${at}: Das Level`, 1, 100) }; case 'class': return { k: 'class', cls: typeof c.cls === 'string' && c.cls.startsWith('x_') ? own(c.cls, `${at}: Klasse`) : one(c.cls, CLASS_IDS, `${at}: Klasse`), ...not }; case 'party': return { k: 'party', min: int(c.min, `${at}: Die Spielerzahl`, 1, 4) }; case 'grade': return { k: 'grade', min: int(c.min, `${at}: Die Schwierigkeit`, 0, DIFFICULTY_IDS.length - 1) };
    case 'has': return { k: 'has', what: one(c.what, GOODS, `${at}: Vorrat`), n: int(c.n, `${at}: Die Menge`, 1, 1e6) }; case 'step': return { k: 'step', step: name(c.step, `${at}: Der Schritt`), ...not };
    default: return bad(`${at}: Diese Art von Bedingung gibt es nicht.`);
  }
}
export function effect(v: unknown, at: string): Effect {
  const e = obj(v, `${at}, Wirkung`), n = (min: number, max: number, or?: number) => num(e.n, `${at}: Die Menge`, min, max, or);
  switch (e.k) {
    case 'flag': { const f = flag(e.flag, at); return ownFlag(f) ? { k: 'flag', flag: f } : bad(`${at}: Eigene Merker beginnen mit „x_“. „${f}“ gehört dem Spiel.`); } case 'toast': return { k: 'toast', text: text(e.text, `${at}: Die Meldung`, 200), tone: one(e.tone, TOAST_TONES, `${at}: Ton`, 'info') };
    case 'give': return { k: 'give', what: one(e.what, GOODS, `${at}: Gabe`), n: Math.round(n(1, e.what === 'potion' ? 20 : 100_000)) }; case 'take': return { k: 'take', what: one(e.what, GOODS, `${at}: Preis`), n: Math.round(n(1, 100_000)) }; case 'item': return tidy({ k: 'item' as const, rarity: one(e.rarity, RARITIES, `${at}: Seltenheit`, 'rare'), base: maybeName(e.base, `${at}: Der Gegenstand`) || undefined });
    case 'heal': return { k: 'heal', n: n(1, 100, 100) }; case 'boon': return { k: 'boon' }; case 'foes': return tidy({ k: 'foes' as const, enemy: name(e.enemy, `${at}: Der Gegner`), n: Math.round(n(1, 12, 3)), elite: maybeName(e.elite, `${at}: Die Elite`) || undefined });
    case 'film': return { k: 'film', film: name(e.film, `${at}: Der Film`) }; case 'sound': case 'music': return { k: e.k, name: e.k === 'music' ? maybeName(e.name, `${at}: Die Musik`) : name(e.name, `${at}: Der Klang`) }; case 'look': return { k: 'look', place: place(e.place, at), s: num(e.s, `${at}: Die Dauer`, 0.5, 20, 3) };
    case 'shop': return { k: 'shop', shop: own(e.shop, `${at}: Der Laden`) }; case 'talk': return { k: 'talk', talk: name(e.talk, `${at}: Das Gespräch`) }; case 'signal': return { k: 'signal', name: text(e.name, `${at}: Das Ereignis`, 60) }; case 'step': return { k: 'step', step: maybeName(e.step, `${at}: Der Schritt`) }; case 'end': return { k: 'end', won: e.won === true };
    case 'panel': return { k: 'panel', panel: one(e.panel, PANELS, `${at}: Fenster`) }; case 'gate': return { k: 'gate', ref: name(e.ref, `${at}: Das Tor`), how: one(e.how, ['open', 'close'] as const, `${at}: Tor`, 'open') };
    default: return bad(`${at}: Diese Art von Wirkung gibt es nicht.`);
  }
}
export const conds = (v: unknown, at: string): Cond[] => list(v, `${at}, Bedingungen`, 12, (c) => cond(c, at));
export const effects = (v: unknown, at: string): Effect[] => list(v, `${at}, Wirkungen`, 16, (e) => effect(e, at));
/**
 * Ort auf einer Karte, die es beim Schreiben noch nicht geben muss: `start`, `boss`, `end` (letzter Raum), `hero` (beim Spieler), `room:3` (dritter Raum auf dem Weg), `far`, `mid`, `near`,
 * `npc:<Bewohner>`, `made:<Objekt der Szene>` oder `at:12.5,40` (feste Stelle, nur für gezeichnete Karten und die Zuflucht sinnvoll).
 */
export const PLACES = ['start', 'near', 'mid', 'far', 'end', 'boss', 'hero'] as const;
export const place = (v: unknown, at: string): string => (typeof v === 'string' && (PLACES.includes(v as 'start') || /^room:\d{1,2}$/.test(v) || /^(npc|made):[\w-]{1,60}$/.test(v) || /^at:-?\d{1,4}(\.\d{1,2})?,-?\d{1,4}(\.\d{1,2})?$/.test(v)) ? v : bad(`${at}: Den Ort „${String(v).slice(0, 40)}“ gibt es nicht.`));
/** Merker, unter dem eine Bedingung im Stand steht; Bedingungen ohne Merker ergeben null */
export const flagOf = (c: Cond): string | null => (c.k === 'flag' ? c.flag : c.k === 'quest' ? wonFlag(c.quest) : c.k === 'boss' ? `boss_${c.boss}` : c.k === 'region' ? `boss_${c.region}` : null);
/** Merker eines geschafften Auftrags: eigene stehen im Spielstand, die des Spiels leitet es aus den Kapiteln ab */ export const wonFlag = (quest: string) => (quest.startsWith('x_') ? `won_${quest}` : `done_${quest}`);
/** Bedingungen, die sich schon am Spielstand prüfen lassen, als Liste von Merkern (für Freischaltungen) */
export const flagsOf = (l: readonly Cond[]): string[] => l.flatMap((c) => { const f = 'not' in c && c.not ? null : flagOf(c); return f ? [f] : []; });
