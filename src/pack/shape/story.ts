import type { Shape } from '../section';

/**
 * Gespräche und Aufträge als reine Daten. Das Spiel übersetzt sie in visuelle Skripte (`src/pack/scripting/story.ts`); hier ist nur die Form.
 * Objekte und Bereiche stehen als Text darin wie in Skripten (`scene:made:<Kennung>`, `thing:<Art>@x,z`, `arena`).
 */
export type Value = number | string | boolean;
export type DeedKind = 'quest' | 'flag' | 'give' | 'xp' | 'item' | 'heal' | 'boon' | 'foes' | 'gate' | 'scene' | 'hint' | 'film' | 'sound' | 'signal';
/** Folge: etwas, das geschieht */ export interface Deed { kind: DeedKind; p: Record<string, Value> }
/** Bedingung: Stand eines Auftrags oder ein Merker. `is`: `none`, `active`, `done`, `failed`, die Kennung eines Schritts; bei Merkern `on` oder `off` */
export interface Cond { of: 'quest' | 'flag'; id: string; is: string }
/** Antwort; `to` = Kennung einer Zeile, leer = das Gespräch endet */ export interface Answer { text: string; to: string; when?: Cond; deeds: Deed[] }
export interface Line { id: string; /** leer = Name des Gesprächs */ speaker?: string; /** Wessen Bild und Stimme, aus dem Spiel */ face?: string; text: string; answers: Answer[] }
export type TalkStart = 'use' | 'reach' | 'signal' | 'start';
export interface Talk { name: string; on: boolean; /** leer = überall */ region: string; start: TalkStart; /** Objekt, Bereich oder Name des Signals */ at: string; /** nur ein einziges Mal */ once: boolean; /** Beginnt je nach Lage mit einer anderen Zeile; sonst mit der ersten */ first: { when: Cond; to: string }[]; lines: Line[] }
export type GoalKind = 'kill' | 'reach' | 'use' | 'talk' | 'clear' | 'signal';
/** Ein Weg, einen Schritt zu erfüllen. `to`: Kennung eines Schritts, `done` oder `failed` */
export interface Way { kind: GoalKind; /** Gegnerart, Objekt, Bereich, Gespräch oder Signal */ what: string; n: number; to: string; deeds: Deed[] }
export interface Step { id: string; text: string; ways: Way[] }
export interface Quest { name: string; on: boolean; region: string; /** beginnt von selbst, sobald die Karte steht; sonst durch ein Gespräch, einen anderen Auftrag oder ein Skript */ auto: boolean; steps: Step[]; reward: Deed[] }
export interface StoryData { talks: Record<string, Talk>; quests: Record<string, Quest>; /** Merker mit ihren Namen */ flags: Record<string, string> }

export const LIMITS = { talks: 60, quests: 40, flags: 60, lines: 60, answers: 3, first: 6, steps: 30, ways: 4, deeds: 8, text: 600, name: 60 } as const;
export const ENDS = ['done', 'failed'] as const, STARTS: readonly (readonly [TalkStart, string])[] = [['use', 'wenn jemand etwas anspricht oder benutzt'], ['reach', 'wenn jemand einen Bereich betritt'], ['start', 'sobald die Karte beginnt'], ['signal', 'durch ein Signal oder Skript']];
export const GOALS: Record<GoalKind, { title: string; hint: string; many: boolean }> = {
  kill: { title: 'Gegner besiegen', hint: 'Eine bestimmte Art oder jeden', many: true }, reach: { title: 'Ort erreichen', hint: 'Ein Bereich oder Objekt aus der Szene', many: false }, use: { title: 'Etwas benutzen', hint: 'Truhe, Schalter, Schrein, Person …', many: true },
  talk: { title: 'Mit jemandem sprechen', hint: 'Sobald dieses Gespräch beginnt', many: false }, clear: { title: 'Räume freikämpfen', hint: 'Alle Gegner eines Raums sind besiegt', many: true }, signal: { title: 'Signal abwarten', hint: 'Von einem Gespräch oder Skript', many: true },
};
export interface Param { key: string; label: string; type: 'text' | 'num' | 'pick' | 'ref'; of: Value; min?: number; max?: number; hint?: string; options?: readonly (readonly [string, string])[]; /** Auswahl aus Spiel oder Projekt */ list?: 'quests' | 'flags' | 'enemies' | 'resources' | 'rarities' | 'gates' | 'scenes' | 'films' | 'sounds' | 'spots' }
export const DEEDS: Record<DeedKind, { title: string; icon: string; hint: string; params: readonly Param[] }> = {
  quest: { title: 'Auftrag ändern', icon: 'tag', hint: 'Beginnen, erfüllen, scheitern lassen', params: [{ key: 'id', label: 'Auftrag', type: 'ref', of: '', list: 'quests' }, { key: 'to', label: 'Was', type: 'text', of: 'start' }] },
  flag: { title: 'Merker setzen', icon: 'check', hint: 'Merkt sich eine Entscheidung', params: [{ key: 'id', label: 'Merker', type: 'ref', of: '', list: 'flags' }, { key: 'v', label: 'Wird', type: 'pick', of: 'on', options: [['on', 'gesetzt'], ['off', 'gelöscht']] }] },
  give: { title: 'Gold oder Rohstoffe', icon: 'plus', hint: 'Fällt jedem Spieler vor die Füße', params: [{ key: 'what', label: 'Was', type: 'ref', of: 'gold', list: 'resources' }, { key: 'n', label: 'Menge', type: 'num', of: 50, min: 1, max: 100000 }] },
  xp: { title: 'Erfahrung', icon: 'plus', hint: 'Für alle Spieler', params: [{ key: 'n', label: 'Menge', type: 'num', of: 100, min: 1, max: 1000000 }] },
  item: { title: 'Gegenstand', icon: 'plus', hint: 'Würfelt jedem etwas Passendes', params: [{ key: 'rarity', label: 'Mindestens', type: 'ref', of: 'rare', list: 'rarities' }] },
  heal: { title: 'Heilen', icon: 'plus', hint: 'Gibt allen Spielern Leben zurück', params: [{ key: 'n', label: 'Leben in %', type: 'num', of: 50, min: 1, max: 100 }] },
  boon: { title: 'Segen anbieten', icon: 'plus', hint: 'Jeder darf einen wählen', params: [] },
  foes: { title: 'Gegner erscheinen', icon: 'person', hint: 'Hinterhalt, Verrat, Verstärkung', params: [{ key: 'foe', label: 'Welche', type: 'ref', of: 'lost', list: 'enemies' }, { key: 'n', label: 'Anzahl', type: 'num', of: 3, min: 1, max: 20 }, { key: 'at', label: 'Wo', type: 'ref', of: '', list: 'spots', hint: 'Leer = beim Spieler' }] },
  gate: { title: 'Tor öffnen oder schließen', icon: 'lock', hint: 'Ein Tor, eine Truhe oder ein Schalter', params: [{ key: 'gate', label: 'Welches', type: 'ref', of: '', list: 'gates' }, { key: 'how', label: 'Was', type: 'pick', of: 'open', options: [['open', 'öffnen'], ['close', 'schließen']] }] },
  scene: { title: 'Auslöser oder Spawnpunkt starten', icon: 'script', hint: 'Etwas aus der Szene', params: [{ key: 'what', label: 'Welcher', type: 'ref', of: '', list: 'scenes' }] },
  hint: { title: 'Hinweis zeigen', icon: 'info', hint: 'Kurze Meldung am Bildrand', params: [{ key: 'text', label: 'Text', type: 'text', of: 'Etwas ist geschehen.' }] },
  film: { title: 'Film abspielen', icon: 'play', hint: 'Ein eigener oder einer des Spiels', params: [{ key: 'film', label: 'Film', type: 'ref', of: '', list: 'films' }] },
  sound: { title: 'Klang abspielen', icon: 'effect', hint: 'Ein Klang des Spiels', params: [{ key: 'name', label: 'Klang', type: 'ref', of: 'lever', list: 'sounds' }] },
  signal: { title: 'Signal senden', icon: 'script', hint: 'Für Aufträge, Gespräche und visuelle Skripte', params: [{ key: 'name', label: 'Name', type: 'text', of: 'signal' }] },
};
export const deed = (kind: DeedKind, p: Record<string, Value> = {}): Deed => ({ kind, p: { ...Object.fromEntries(DEEDS[kind].params.map((q) => [q.key, q.of])), ...p } });
export const way = (kind: GoalKind, what = '', n = 1, to = 'done', deeds: Deed[] = []): Way => ({ kind, what, n, to, deeds });

const ID = /^[a-z0-9][\w-]{0,47}$/i, FORBID = ['__proto__', 'constructor', 'prototype'], bad = (t: string): never => { throw new Error(t); };
const obj = (v: unknown, what: string): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : bad(`${what} ist unlesbar.`));
const text = (v: unknown, what: string, max: number = LIMITS.text): string => (v === undefined ? '' : typeof v === 'string' && v.length <= max ? v : bad(`${what} fehlt oder ist zu lang.`));
const id = (v: unknown, what: string): string => (typeof v === 'string' && ID.test(v) && !FORBID.includes(v) ? v : bad(`${what} hat keine brauchbare Kennung.`));
const maybe = (v: unknown, what: string): string => (v === undefined || v === '' ? '' : id(v, what));
const one = <T extends string>(v: unknown, l: readonly T[], what: string): T => l.find((x) => x === v) ?? bad(`${what} gibt es nicht.`);
const list = <T>(v: unknown, what: string, max: number, f: (x: Record<string, unknown>) => T): T[] => { if (v === undefined) return []; if (!Array.isArray(v)) return bad(`${what} sind unlesbar.`); if (v.length > max) bad(`${what}: höchstens ${max}.`); return v.map((x) => f(obj(x, what))); };
const record = <T>(v: unknown, what: string, max: number, f: (x: unknown) => T): Record<string, T> => { const l = Object.entries(obj(v ?? {}, what)); if (l.length > max) bad(`${what}: höchstens ${max}.`); return Object.fromEntries(l.map(([k, x]) => [id(k, what), f(x)])); };
const unique = <T extends { id: string }>(l: T[], what: string): T[] => (new Set(l.map((x) => x.id)).size === l.length ? l : bad(`${what}: Eine Kennung kommt doppelt vor.`));
const count = (v: unknown, of: number, min: number, max: number, what: string): number => (v === undefined ? of : typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : bad(`${what} ist keine brauchbare Zahl.`));

const deeds = (v: unknown, at: string): Deed[] => list(v, `${at}: Folgen`, LIMITS.deeds, (d) => {
  const kind = one(d.kind, Object.keys(DEEDS) as DeedKind[], `${at}: Die Folge „${String(d.kind).slice(0, 30)}“`), p = obj(d.p ?? {}, `${at}: Eine Folge`);
  return { kind, p: Object.fromEntries(DEEDS[kind].params.map((q): [string, Value] => { const x = p[q.key]; if (q.type === 'num') return [q.key, count(x, Number(q.of), q.min!, q.max!, `${at}: ${q.label}`)]; const s = x === undefined ? String(q.of) : text(x, `${at}: ${q.label}`, 200); return [q.key, q.options ? one(s, q.options.map(([k]) => k), `${at}: ${q.label} „${s.slice(0, 30)}“`) : s]; })) };
});
const cond = (v: unknown, at: string): Cond => { const c = obj(v, `${at}: Eine Bedingung`); return { of: one(c.of, ['quest', 'flag'] as const, `${at}: Diese Bedingung`), id: maybe(c.id, `${at}: Eine Bedingung`), is: id(c.is, `${at}: Eine Bedingung`) }; };
const talk = (raw: unknown): Talk => {
  const t = obj(raw, 'Ein Gespräch'), name = text(t.name, 'Der Name eines Gesprächs', LIMITS.name) || 'Gespräch', at = `Gespräch „${name}“`;
  return {
    name, on: t.on !== false, region: maybe(t.region, `${at}: Das Gebiet`), start: one(t.start ?? 'use', STARTS.map(([k]) => k), `${at}: Dieser Beginn`), at: text(t.at, `${at}: Der Beginn`, 200), once: t.once === true,
    first: list(t.first, `${at}: Anfänge`, LIMITS.first, (f) => ({ when: cond(f.when, at), to: id(f.to, `${at}: Eine Zeile`) })),
    lines: unique(list(t.lines, `${at}: Zeilen`, LIMITS.lines, (l): Line => ({ id: id(l.id, `${at}: Eine Zeile`), ...(l.speaker ? { speaker: text(l.speaker, `${at}: Ein Sprecher`, LIMITS.name) } : {}), ...(l.face ? { face: id(l.face, `${at}: Ein Sprecher`) } : {}), text: text(l.text, `${at}: Eine Zeile`), answers: list(l.answers, `${at}: Antworten`, LIMITS.answers, (a): Answer => ({ text: text(a.text, `${at}: Eine Antwort`, 160), to: maybe(a.to, `${at}: Eine Antwort`), ...(a.when ? { when: cond(a.when, at) } : {}), deeds: deeds(a.deeds, at) })) })), at),
  };
};
const quest = (raw: unknown): Quest => {
  const q = obj(raw, 'Ein Auftrag'), name = text(q.name, 'Der Name eines Auftrags', LIMITS.name) || 'Auftrag', at = `Auftrag „${name}“`;
  return {
    name, on: q.on !== false, region: maybe(q.region, `${at}: Das Gebiet`), auto: q.auto === true, reward: deeds(q.reward, at),
    steps: unique(list(q.steps, `${at}: Schritte`, LIMITS.steps, (s): Step => ({ id: id(s.id, `${at}: Ein Schritt`), text: text(s.text, `${at}: Ein Schritt`, 160), ways: list(s.ways, `${at}: Wege`, LIMITS.ways, (w): Way => ({ kind: one(w.kind, Object.keys(GOALS) as GoalKind[], `${at}: Dieses Ziel`), what: text(w.what, `${at}: Ein Ziel`, 200), n: count(w.n, 1, 1, 999, `${at}: Eine Anzahl`), to: id(w.to ?? 'done', `${at}: Ein Ziel`), deeds: deeds(w.deeds, at) })) })), at),
  };
};
export const shape: Shape<StoryData> = {
  id: 'story', title: 'Gespräche und Aufträge', empty: () => ({ talks: {}, quests: {}, flags: {} }),
  check: (raw) => { const s = obj(raw, 'Der Abschnitt'); return { talks: record(s.talks, 'Gespräche', LIMITS.talks, talk), quests: record(s.quests, 'Aufträge', LIMITS.quests, quest), flags: record(s.flags, 'Merker', LIMITS.flags, (v) => text(v, 'Ein Merker', LIMITS.name)) }; },
  count: (d) => Object.keys(d.talks).length + Object.keys(d.quests).length,
};

// ---- Lücken und tote Enden: zeigt der Editor an der Stelle, das Einspielen verweigert Fehler
export interface Gap { level: 'error' | 'warn'; /** Gespräch oder Auftrag */ of: string; /** Zeile oder Schritt */ at?: string; text: string }
export function gaps(d: Readonly<StoryData>): Gap[] {
  const out: Gap[] = [], started = new Set<string>();
  const ofDeeds = (l: readonly Deed[], put: (level: Gap['level'], t: string) => void) => { for (const x of l) for (const p of DEEDS[x.kind].params) { const v = String(x.p[p.key] ?? ''); if (p.list === 'quests') { const q = d.quests[v], to = String(x.p.to); if (!q) put('error', 'Eine Folge nennt keinen Auftrag.'); else if (!['start', ...ENDS].includes(to) && !q.steps.some((s) => s.id === to)) put('error', `Den Schritt gibt es in „${q.name}“ nicht mehr.`); else started.add(v); } else if (p.list === 'flags' && !(v in d.flags)) put('error', 'Eine Folge nennt keinen Merker.'); else if (p.type === 'ref' && !v && p.key !== 'at') put('error', `${DEEDS[x.kind].title}: „${p.label}“ ist noch leer.`); } };
  const ofCond = (c: Cond, put: (level: Gap['level'], t: string) => void) => { if (c.of === 'flag' ? !(c.id in d.flags) : !(c.id in d.quests)) put('error', 'Eine Bedingung zeigt auf nichts.'); else if (c.of === 'quest' && !['none', 'active', ...ENDS].includes(c.is) && !d.quests[c.id]!.steps.some((s) => s.id === c.is)) put('error', 'Eine Bedingung nennt einen Schritt, den es nicht mehr gibt.'); };
  for (const [of, t] of Object.entries(d.talks)) {
    const put = (at?: string) => (level: Gap['level'], text: string) => { out.push({ level, of, at, text }); }, lines = new Map(t.lines.map((l) => [l.id, l])), seen = new Set<string>();
    if (!t.lines.length) put()('error', 'Es hat noch keine Zeile.'); if (t.start !== 'start' && !t.at) put()('error', t.start === 'use' ? 'Es fehlt, wen oder was man dafür anspricht.' : t.start === 'reach' ? 'Es fehlt der Bereich, in dem es beginnt.' : 'Es fehlt der Name des Signals.');
    const walk = (k: string) => { const l = lines.get(k); if (!l || seen.has(k)) return; seen.add(k); for (const a of l.answers) if (a.to) walk(a.to); }; if (t.lines[0]) walk(t.lines[0].id);
    for (const f of t.first) { ofCond(f.when, put()); if (!lines.has(f.to)) put()('error', 'Ein Anfang führt zu einer Zeile, die es nicht mehr gibt.'); else walk(f.to); }
    for (const l of t.lines) { const p = put(l.id); if (!l.text.trim()) p('warn', 'Die Zeile ist leer.'); if (!seen.has(l.id)) p('warn', 'Zu dieser Zeile führt kein Weg.'); if (l.answers.length && l.answers.every((a) => a.when)) p('error', 'Jede Antwort hat eine Bedingung. Trifft keine zu, käme niemand weiter: Lass eine ohne.'); for (const a of l.answers) { if (!a.text.trim()) p('error', 'Eine Antwort hat keinen Text.'); if (a.to && !lines.has(a.to)) p('error', 'Eine Antwort führt zu einer Zeile, die es nicht mehr gibt.'); if (a.when) ofCond(a.when, p); ofDeeds(a.deeds, p); } }
  }
  for (const [of, q] of Object.entries(d.quests)) {
    const put = (at?: string) => (level: Gap['level'], text: string) => { out.push({ level, of, at, text }); }, steps = new Map(q.steps.map((s) => [s.id, s])), seen = new Set<string>(); if (!q.steps.length) put()('error', 'Er hat noch keinen Schritt.'); ofDeeds(q.reward, put()); if (q.auto) started.add(of);
    const walk = (k: string) => { const s = steps.get(k); if (!s || seen.has(k)) return; seen.add(k); for (const w of s.ways) walk(w.to); }; if (q.steps[0]) walk(q.steps[0].id);
    for (const s of q.steps) { const p = put(s.id); if (!s.text.trim()) p('warn', 'Der Schritt sagt nicht, was zu tun ist.'); if (!s.ways.length) p('error', 'Diesen Schritt kann niemand erfüllen: Es fehlt ein Ziel.'); for (const w of s.ways) { if (w.kind === 'talk' && !d.talks[w.what]) p('error', 'Es fehlt, welches Gespräch gemeint ist.'); else if ((w.kind === 'reach' || w.kind === 'use' || w.kind === 'signal') && !w.what) p('error', `${GOALS[w.kind].title}: Es fehlt noch, was.`); if (!(ENDS as readonly string[]).includes(w.to) && !steps.has(w.to)) p('error', 'Ein Weg führt zu einem Schritt, den es nicht mehr gibt.'); ofDeeds(w.deeds, p); } }
    for (const s of q.steps) if (!seen.has(s.id)) out.push({ level: 'warn', of, at: s.id, text: 'Zu diesem Schritt führt nur ein Gespräch oder gar nichts.' });
  }
  for (const [of, q] of Object.entries(d.quests)) if (q.on && !started.has(of)) out.push({ level: 'warn', of, text: 'Nichts beginnt diesen Auftrag: Lass ihn von selbst beginnen oder gib ihn in einem Gespräch.' });
  return out;
}

// ---- Vorlagen
const line = (id: string, text: string, answers: Answer[] = []): Line => ({ id, text, answers }), say = (text: string, to = '', deeds: Deed[] = [], when?: Cond): Answer => ({ text, to, deeds, ...(when ? { when } : {}) });
export interface Kit { talk?: Omit<Talk, 'region' | 'at'>; quest?: Omit<Quest, 'region'>; /** Merker, die sie braucht */ flags?: string[] }
/** Platzhalter `$q`, `$t`, `$f0` ersetzt der Editor beim Anlegen durch die neuen Kennungen */
export const TEMPLATES: readonly { id: string; title: string; icon: string; hint: string; make(): Kit }[] = [
  { id: 'chat', title: 'Kurzes Gespräch', icon: 'person', hint: 'Eine Frage, zwei Antworten', make: () => ({ talk: { name: 'Wandererin', on: true, start: 'use', once: false, first: [], lines: [line('z1', 'Du bist weit weg von jedem Feuer. Was führt dich her?', [say('Wer bist du?', 'z2'), say('Nur auf der Durchreise.')]), line('z2', 'Eine, die zu lange gelaufen ist. Pass auf dich auf.', [say('Leb wohl.')])] } }) },
  { id: 'job', title: 'Auftrag mit Auftraggeber', icon: 'tag', hint: 'Annehmen, erledigen, zurückkehren, Belohnung', make: () => ({
    talk: { name: 'Jägerin', on: true, start: 'use', once: false, first: [{ when: { of: 'quest', id: '$q', is: 'done' }, to: 'z4' }, { when: { of: 'quest', id: '$q', is: 'active' }, to: 'z3' }], lines: [line('z1', 'Etwas schleicht um mein Lager. Räumst du auf?', [say('Ich kümmere mich darum.', 'z2', [deed('quest', { id: '$q', to: 'start' })]), say('Heute nicht.')]), line('z2', 'Gut. Komm wieder, wenn Ruhe ist.', [say('Bis bald.')]), line('z3', 'Ich höre sie noch immer. Bleib dran.', [say('Bin dabei.')]), line('z4', 'So still war es lange nicht. Das hier hast du dir verdient.', [say('Danke.')])] },
    quest: { name: 'Ruhe am Lager', on: true, auto: false, steps: [{ id: 's1', text: 'Besiege fünf Gegner', ways: [way('kill', '', 5, 's2')] }, { id: 's2', text: 'Kehre zurück und berichte', ways: [way('talk', '$t')] }], reward: [deed('give', { what: 'gold', n: 120 }), deed('xp', { n: 150 })] },
  }) },
  { id: 'choice', title: 'Entscheidung mit Folgen', icon: 'script', hint: 'Schonen oder kämpfen, beides verändert den Auftrag', make: () => ({
    flags: ['Hat ihn geschont'],
    talk: { name: 'Verwundeter Räuber', on: true, start: 'use', once: false, first: [{ when: { of: 'flag', id: '$f0', is: 'on' }, to: 'z3' }, { when: { of: 'quest', id: '$q', is: 'active' }, to: 'z2' }], lines: [line('z1', 'Lass mich gehen, und ich zeige dir, wo die Beute liegt.', [say('Verschwinde. Und wehe, du lügst.', 'z3', [deed('flag', { id: '$f0', v: 'on' }), deed('quest', { id: '$q', to: 's2' })]), say('Kein Handel.', 'z2', [deed('quest', { id: '$q', to: 's1' }), deed('foes', { foe: 'lost', n: 3 })])]), line('z2', 'Dann holt ihn euch!', [say('Zu den Waffen.')]), line('z3', 'Im nächsten Raum. Mehr weiß ich nicht.', [say('Geh jetzt.')])] },
    quest: { name: 'Die Beute der Räuber', on: true, auto: false, steps: [{ id: 's1', text: 'Überlebe den Hinterhalt', ways: [way('kill', '', 3)] }, { id: 's2', text: 'Kämpfe den nächsten Raum frei', ways: [way('clear')] }], reward: [deed('item', { rarity: 'rare' })] },
  }) },
  { id: 'quest', title: 'Auftrag ohne Gespräch', icon: 'check', hint: 'Beginnt von selbst, sobald die Karte steht', make: () => ({ quest: { name: 'Erste Schritte', on: true, auto: true, steps: [{ id: 's1', text: 'Besiege drei Gegner', ways: [way('kill', '', 3)] }], reward: [deed('xp', { n: 100 })] } }) },
];
