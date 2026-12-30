import type { Shape } from '../section';
import { type Motion, MOTION_LIMITS, type Occasion, checkMotion, checkMoves } from './motions';
import { type ScriptValue, type VarType } from './scripts';

/**
 * Abschnitt `game`: der Rahmen eines Spiels. Für Eclipse nennt er nur, was die Spielregeln ergänzt (Karten, eigene Werte). Ein eigenes Spiel (`kind: 'own'`) steht hier vollständig:
 * Name und Farben, Figur, Dinge, Spielfelder und Ablauf. Es läuft auf dem allgemeinen Kern (src/pack/game) und kennt nichts von Eclipse.
 * Karten und Blaupausen beschreiben denselben Inhalt: Aus jeder Karte entsteht eine Blaupause (./game/cards), und nur Blaupausen laufen.
 */
export type GameKind = 'base' | 'own';
/** Eine Karte mit ihren Angaben; was sie bewirkt, steht in ./game/cards */
export interface Card { id: string; card: string; on: boolean; values: Record<string, ScriptValue>; /** Kennung der eigenen Blaupause, die an ihrer Stelle läuft; die Karte ruht dann */ own?: string }
/** Eigener Wert des Spiels. `save` überdauert das Ende der Runde und des Programms. */
export interface GameValue { name: string; label: string; type: Exclude<VarType, 'object'>; value: ScriptValue; save: boolean }
/** Werte, die jedes Spiel hat */
export const BUILT_IN = { punkte: 'Punkte', leben: 'Leben', zeit: 'Zeit', runde: 'Runde' } as const;

export interface GameInfo {
  name: string; author: string; version: string; about: string; /** Bild als `data:`-Adresse, leer = Zeichen aus dem Anfangsbuchstaben */ icon: string;
  colors: { back: string; panel: string; text: string; accent: string }; /** Klangfarbe der Hintergrundmusik */ music: string;
}
/** Begleitung eines Spielfelds: seine eigene, sonst die des ganzen Spiels */ export const musicOf = (g: Readonly<GameData>, level: string): string => g.levels.find((l) => l.id === level)?.music ?? g.info.music;
export const MUSIC = { '': 'keine', ruhig: 'Ruhig', flott: 'Flott', spannung: 'Spannung' } as const;

export const FORMS = {
  box: 'Quader', ball: 'Kugel', cylinder: 'Zylinder', cone: 'Kegel', figure: 'Figur', coin: 'Münze', gem: 'Edelstein', key: 'Schlüssel', heart: 'Herz', tree: 'Baum', rock: 'Fels', flag: 'Fahne', gate: 'Tor', lever: 'Hebel', plate: 'Druckplatte', sign: 'Tafel', tower: 'Turm', portal: 'Portal', spikes: 'Stacheln', model: 'Eigenes Modell',
} as const;
export type Form = keyof typeof FORMS;
export interface Look { form: Form; color: string; color2: string; /** Breite, Höhe, Tiefe in m */ size: [number, number, number]; /** eingeführtes Modell, `asset:<Kennung>` */ model?: string; glow?: boolean; /** dreht sich */ spin?: boolean; /** schwebt auf und ab */ bob?: boolean; /** eigene Bewegungen je Anlass (./motions); was fehlt, bewegt sich wie eingebaut */ moves?: Partial<Record<Occasion, string>> }
export const BODIES = { solid: ['Fest', 'Steht im Weg und trägt'], push: ['Schiebbar', 'Lässt sich von Figuren schieben und fällt'], open: ['Durchlässig', 'Meldet Berührungen, hält aber nichts auf'], none: ['Nur Zierde', 'Ist nur zu sehen'] } as const;
export type BodyKind = keyof typeof BODIES;
export const MOVES = {
  none: ['Bleibt stehen', ''], patrol: ['Pendelt', 'Hin und zurück um die angegebene Strecke'], chase: ['Verfolgt', 'Läuft zur nächsten Figur, sobald sie nah genug ist'], path: ['Folgt einem Weg', 'Läuft die Punkte eines Weges ab und meldet die Ankunft'], wander: ['Streift umher', 'Läuft zufällig in der Nähe seines Platzes'], flee: ['Läuft weg', 'Hält Abstand zur nächsten Figur'],
} as const;
export type MoveKind = keyof typeof MOVES;
export interface Move { kind: MoveKind; /** m/s */ speed: number; /** pendeln: Strecke */ by: [number, number, number]; /** verfolgen, umherstreifen: Umkreis in m */ range: number; /** Weg des Spielfelds */ path: string }
/** Schießt von selbst auf das nächste Ziel */
export interface Shoot { at: 'foes' | 'heroes'; range: number; /** s zwischen zwei Schüssen */ every: number; damage: number; speed: number; color: string }
export const TEAMS = { none: 'niemandem', foes: 'den Gegnern', heroes: 'den Figuren' } as const;
/** Ein Ding: die Vorlage, von der beliebig viele Exemplare im Spielfeld stehen */
export interface Thing { id: string; name: string; look: Look; body: BodyKind; team: keyof typeof TEAMS; /** Leben; 0 = unzerstörbar */ hp: number; move: Move; shoot: Shoot | null; /** Was es tut */ cards: Card[] }
/** Die gesteuerte Figur */
export interface Hero { name: string; look: Look; /** m/s */ speed: number; /** Sprunghöhe in m, 0 = springt nicht */ jump: number; /** Sprünge in der Luft */ air: number; hp: number; /** s Schutz nach einem Treffer */ safe: number; /** Weite, in der sie etwas benutzt */ reach: number; /** Farben der Mitspieler */ tints: string[]; /** Namen der Mitspieler, wenn mehrere spielen; leer = „Spieler 1“ … */ names?: string[] }
export const personName = (h: Pick<Hero, 'names'>, p: number): string => h.names?.[p] || `Spieler ${p + 1}`;
/** Exemplar eines Dings */
export interface Item { id: string; thing: string; /** Mitte unten, m */ x: number; y: number; z: number; /** Grad um die Hochachse */ rot: number; /** Vielfaches der Größe */ scale?: [number, number, number]; /** Name für Verweise, etwa „Tor am Ende“ */ name?: string; /** gehört zu: Kennung eines anderen Exemplars (Hebel → Tor, Portal → Ziel) */ link?: string; /** Aufschrift */ text?: string }
export interface Path { id: string; name: string; points: [number, number, number][] }
export interface Level { id: string; name: string; /** Breite (x) und Tiefe (z) des Bodens in m; 0 = kein Boden */ w: number; d: number; ground: string; sky: string; /** 0..1 */ light: number; /** m/s² */ gravity: number; /** Wer tiefer fällt, ist verloren */ depth: number; /** hält alle auf einer Linie (Ansicht von der Seite) */ flat: boolean; /** Der Rand des Bodens hält Figuren auf; sonst fällt man hinunter */ fence: boolean; start: { x: number; y: number; z: number; rot: number }; items: Item[]; paths: Path[]; /** eigene Begleitung; '' = Stille, fehlt = wie im ganzen Spiel */ music?: string }
export interface GameData { kind: GameKind; /** Vorlage, aus der es entstand */ from: string; info: GameInfo; /** größte Zahl der Mitspieler an einem Gerät */ players: number; /** Punkte und Leben zählen je Person statt gemeinsam */ each?: boolean; hero: Hero; things: Thing[]; levels: Level[]; cards: Card[]; values: GameValue[]; /** eigene Bewegungen von Figuren und Dingen */ moves: Motion[] }

export const GAME_LIMITS = { things: 120, levels: 40, items: 1200, paths: 20, points: 60, cards: 40, values: 60, text: 600, icon: 400_000 } as const;
export const blankMove = (): Move => ({ kind: 'none', speed: 2, by: [4, 0, 0], range: 8, path: '' });
export const blankHero = (): Hero => ({ name: 'Figur', look: { form: 'figure', color: '#4a77bd', color2: '#f0c9a0', size: [0.8, 1.7, 0.8] }, speed: 5, jump: 0, air: 0, hp: 100, safe: 0.8, reach: 2, tints: ['#4a77bd', '#c0483a', '#5e9c6e', '#c09a3e'] });
export const blankLevel = (id: string, name: string): Level => ({ id, name, w: 24, d: 24, ground: '#6f8f5a', sky: '#9ec4dd', light: 1, gravity: 22, depth: 12, flat: false, fence: true, start: { x: 0, y: 0, z: 0, rot: 0 }, items: [], paths: [] });
export const blankInfo = (): GameInfo => ({ name: 'Mein Spiel', author: '', version: '1.0', about: '', icon: '', colors: { back: '#1c2230', panel: '#2a3246', text: '#f4f1e8', accent: '#e8b04a' }, music: '' });

// ---------------------------------------------------------------- Prüfung
type Raw = Record<string, unknown>;
const ID = /^[a-z0-9][\w-]{0,39}$/i, NAME = /^[\p{L}][\p{L}\p{N}_ ]{0,29}$/u, FORBIDDEN = new Set(['__proto__', 'constructor', 'prototype']);
const fail = (t: string): never => { throw new Error(t); };
const obj = (v: unknown, what: string): Raw => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : fail(`${what} ist unlesbar.`));
const opt = (v: unknown, what: string): Raw => (v === undefined || v === null ? {} : obj(v, what));
const text = (v: unknown, max: number, or = ''): string => (typeof v === 'string' ? v.slice(0, max) : or);
const num = (v: unknown, or: number, min: number, max: number): number => (v === undefined ? or : typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fail('Eine Zahl ist unlesbar.'));
const color = (v: unknown, or: string): string => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : or);
const id = (v: unknown, what: string): string => (typeof v === 'string' && ID.test(v) && !FORBIDDEN.has(v) ? v : fail(`${what} hat keine brauchbare Kennung.`));
const one = <K extends string>(v: unknown, of: Record<K, unknown>, or: K): K => (typeof v === 'string' && Object.hasOwn(of, v) ? (v as K) : or);
const trio = (v: unknown, or: [number, number, number], min: number, max: number): [number, number, number] => { const l = Array.isArray(v) ? v : or; return [num(l[0], or[0], min, max), num(l[1], or[1], min, max), num(l[2], or[2], min, max)]; };
const list = <T>(v: unknown, what: string, max: number, fn: (r: Raw) => T): T[] => { if (v === undefined) return []; if (!Array.isArray(v)) return fail(`${what} sind unlesbar.`); if (v.length > max) fail(`${what}: höchstens ${max}.`); return v.map((x) => fn(obj(x, what))); };
const unique = <T extends { id: string }>(l: T[], what: string): T[] => (new Set(l.map((x) => x.id)).size === l.length ? l : fail(`${what}: Eine Kennung kommt doppelt vor.`));

const PLAIN = (v: unknown): ScriptValue => (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)) ? v : text(v, GAME_LIMITS.text));
export const checkCard = (r: Raw): Card => ({ id: id(r.id, 'Eine Karte'), card: id(r.card, 'Eine Karte'), on: r.on !== false, values: Object.fromEntries(Object.entries(opt(r.values, 'Eine Karte')).slice(0, 40).map(([k, v]) => [id(k, 'Eine Angabe'), PLAIN(v)])), ...(r.own ? { own: id(r.own, 'Eine Blaupause') } : {}) });
const checkLook = (v: unknown): Look => { const r = opt(v, 'Ein Aussehen'), moves = checkMoves(r.moves), model = typeof r.model === 'string' && /^asset:[a-z0-9][a-z0-9_-]{2,47}$/.test(r.model) ? r.model : undefined; return { form: one(r.form, FORMS, 'box'), color: color(r.color, '#8a8f98'), color2: color(r.color2, '#d8d2c4'), size: trio(r.size, [1, 1, 1], 0.05, 200), ...(model ? { model } : {}), ...(r.glow ? { glow: true } : {}), ...(r.spin ? { spin: true } : {}), ...(r.bob ? { bob: true } : {}), ...(moves ? { moves } : {}) }; };
const checkThing = (r: Raw): Thing => {
  const m = opt(r.move, 'Eine Bewegung'), s = r.shoot ? obj(r.shoot, 'Eine Bewaffnung') : null, b = blankMove();
  return {
    id: id(r.id, 'Ein Ding'), name: text(r.name, 60) || 'Ding', look: checkLook(r.look), body: one(r.body, BODIES, 'solid'), team: one(r.team, TEAMS, 'none'), hp: num(r.hp, 0, 0, 1e6),
    move: { kind: one(m.kind, MOVES, 'none'), speed: num(m.speed, b.speed, 0, 60), by: trio(m.by, b.by, -200, 200), range: num(m.range, b.range, 0, 200), path: text(m.path, 40) },
    shoot: s && { at: s.at === 'heroes' ? 'heroes' : 'foes', range: num(s.range, 6, 0.5, 100), every: num(s.every, 1, 0.1, 60), damage: num(s.damage, 10, 0, 1e6), speed: num(s.speed, 12, 1, 80), color: color(s.color, '#ffd27a') },
    cards: unique(list(r.cards, 'Karten', GAME_LIMITS.cards, checkCard), 'Karten'),
  };
};
const checkMusic = (v: unknown): string => (/^asset:[a-z0-9_-]{3,48}$/.test(String(v)) ? String(v) : one(v, MUSIC, ''));
const checkLevel = (r: Raw): Level => {
  const b = blankLevel('x', 'Spielfeld'), s = opt(r.start, 'Der Startplatz');
  return {
    id: id(r.id, 'Ein Spielfeld'), name: text(r.name, 60) || 'Spielfeld', w: num(r.w, b.w, 0, 400), d: num(r.d, b.d, 0, 400), ground: color(r.ground, b.ground), sky: color(r.sky, b.sky), light: num(r.light, 1, 0.1, 2), gravity: num(r.gravity, b.gravity, 0, 80), depth: num(r.depth, b.depth, 1, 200), flat: !!r.flat, fence: r.fence !== false,
    start: { x: num(s.x, 0, -400, 400), y: num(s.y, 0, -100, 200), z: num(s.z, 0, -400, 400), rot: num(s.rot, 0, -720, 720) },
    items: unique(list(r.items, 'Exemplare', GAME_LIMITS.items, (i): Item => ({ id: id(i.id, 'Ein Exemplar'), thing: id(i.thing, 'Ein Exemplar'), x: num(i.x, 0, -400, 400), y: num(i.y, 0, -100, 200), z: num(i.z, 0, -400, 400), rot: num(i.rot, 0, -720, 720), ...(i.scale ? { scale: trio(i.scale, [1, 1, 1], 0.05, 200) } : {}), ...(i.name ? { name: text(i.name, 60) } : {}), ...(i.link ? { link: id(i.link, 'Eine Verbindung') } : {}), ...(i.text ? { text: text(i.text, 300) } : {}) })), 'Exemplare'),
    paths: unique(list(r.paths, 'Wege', GAME_LIMITS.paths, (p): Path => ({ id: id(p.id, 'Ein Weg'), name: text(p.name, 60) || 'Weg', points: (Array.isArray(p.points) ? p.points : []).slice(0, GAME_LIMITS.points).map((q) => trio(q, [0, 0, 0], -400, 400)) })), 'Wege'), ...(typeof r.music === 'string' ? { music: checkMusic(r.music) } : {}),
  };
};
/** Bild als eingebettete Adresse; alles andere könnte aus dem Netz laden */
export const safePicture = (v: unknown, max: number): string => (typeof v === 'string' && v.length <= max && /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(v) ? v : '');

export const shape: Shape<GameData> = {
  id: 'game', title: 'Spielrahmen und Regeln',
  empty: () => ({ kind: 'base', from: '', info: blankInfo(), players: 1, hero: blankHero(), things: [], levels: [], cards: [], values: [], moves: [] }),
  check(raw) {
    const r = obj(raw, 'Der Spielrahmen'), i = opt(r.info, 'Der Kopf des Spiels'), c = opt(i.colors, 'Die Farben'), b = blankInfo(), h = opt(r.hero, 'Die Figur'), bh = blankHero(), own = r.kind === 'own', seen = new Set<string>();
    const things = unique(list(r.things, 'Dinge', GAME_LIMITS.things, checkThing), 'Dinge'), levels = unique(list(r.levels, 'Spielfelder', GAME_LIMITS.levels, checkLevel), 'Spielfelder'), known = new Set(things.map((t) => t.id));
    for (const l of levels) for (const it of l.items) if (!known.has(it.thing)) fail(`„${l.name}“ benutzt ein Ding, das es nicht gibt (${it.thing}).`); if (own && !levels.length) fail('Dem eigenen Spiel fehlt ein Spielfeld.');
    return {
      kind: own ? 'own' : 'base', from: text(r.from, 40),
      info: { name: text(i.name, 60) || b.name, author: text(i.author, 60), version: text(i.version, 20) || '1.0', about: text(i.about, 400), icon: safePicture(i.icon, GAME_LIMITS.icon), colors: { back: color(c.back, b.colors.back), panel: color(c.panel, b.colors.panel), text: color(c.text, b.colors.text), accent: color(c.accent, b.colors.accent) }, music: checkMusic(i.music) },
      players: Math.round(num(r.players, 1, 1, 4)), ...(r.each ? { each: true } : {}),
      hero: { name: text(h.name, 40) || bh.name, look: h.look ? checkLook(h.look) : bh.look, speed: num(h.speed, bh.speed, 0, 40), jump: num(h.jump, bh.jump, 0, 30), air: Math.round(num(h.air, bh.air, 0, 9)), hp: num(h.hp, bh.hp, 1, 1e6), safe: num(h.safe, bh.safe, 0, 20), reach: num(h.reach, bh.reach, 0.5, 20), tints: Array.isArray(h.tints) && h.tints.length === 4 ? h.tints.map((x, k) => color(x, bh.tints[k]!)) : bh.tints, ...(Array.isArray(h.names) && h.names.some((x) => text(x, 24).trim()) ? { names: [0, 1, 2, 3].map((k) => text((h.names as unknown[])[k], 24).trim()) } : {}) },
      things, levels, cards: unique(list(r.cards, 'Karten', GAME_LIMITS.cards, checkCard), 'Karten'),
      values: list(r.values, 'Eigene Werte', GAME_LIMITS.values, (v): GameValue => { const name = text(v.name, 30), type = v.type === 'text' || v.type === 'bool' ? v.type : 'number'; if (!NAME.test(name) || Object.hasOwn(BUILT_IN, name) || FORBIDDEN.has(name)) fail(`„${name}“ geht nicht als Name eines eigenen Werts.`); if (seen.has(name)) fail(`Den Wert „${name}“ gibt es doppelt.`); seen.add(name); return { name, label: text(v.label, 60) || name, type, value: type === 'number' ? num(v.value, 0, -1e9, 1e9) : type === 'bool' ? !!v.value : text(v.value, 200), save: !!v.save }; }),
      moves: unique(list(r.moves, 'Bewegungen', MOTION_LIMITS.count, (m) => checkMotion(m, id(m.id, 'Eine Bewegung'))), 'Bewegungen'),
    };
  },
  count: (d) => (d.kind === 'own' ? 1 : 0) + d.cards.length + d.values.length + d.things.length + d.levels.length + d.moves.length,
};
export const validName = (name: string): boolean => NAME.test(name) && !Object.hasOwn(BUILT_IN, name) && !FORBIDDEN.has(name);
