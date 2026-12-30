import { genuine } from './forge/shelf';
import { under } from './scene/worth';
import type { Actor } from '../../contracts/sim';
import { AFFIXES } from '../../data/affixes';
import { DOOR, GRIT, HUNT, QUEST_GRIT } from '../../data/stages';
import { pace } from '../../data/pace';
import { RARITY_DEF } from '../../data/items/generate';
import { SPECIALS } from '../../data/specials';
import { TRAITS } from '../../data/traits';
import { DIFFICULTY_LUCK, TABLES } from '../../sim/loot';
import { PARTY } from '../../sim/party';
import { DIFFICULTY } from '../../sim/world/director';
import type * as registry from '../../sim/registry';
import type { World } from '../../sim/World';
import type { Applier, Finding, SimHost } from '../section';
import { type BalanceData, shape, splitKey } from '../shape/balance';

type Plain = Record<string, unknown>;
export interface BalanceRow { id: string; name: string; /** Kurzangabe: Klasse, Rolle, Gebiet */ note?: string; root: object }
export interface BalanceTable { id: string; title: string; hint: string; rows(): BalanceRow[] }

/** Stärke von Talenten und Segen: Ihre Werte stecken in einer Funktion je Rang. Der Faktor vervielfacht, was sie liefert. */ export const POWER = 'effektstaerke';

const CLASS: Record<string, string> = { guardian: 'Wächter', shade: 'Schattenläufer', arcanist: 'Arkanist', soulcaller: 'Seelenrufer' }, GRADE: Record<string, string> = { wanderer: 'Wanderer', veteran: 'Veteran', nightmare: 'Albtraum', eclipse: 'Eclipse' };
const ROLE: Record<string, string> = { swarm: 'Schar', skirmisher: 'Plänkler', tank: 'Schildträger', ranged: 'Fernkampf', support: 'Helfer', drainer: 'Zehrer', bruiser: 'Brocken', boss: 'Boss', dummy: 'Übung' }, RARE: Record<string, string> = { common: 'Gewöhnlich', uncommon: 'Ungewöhnlich', rare: 'Selten', epic: 'Episch', legendary: 'Legendär', mythic: 'Mythisch' };
const SLOT: Record<string, string> = { light: 'Leichter Angriff', heavy: 'Schwerer Angriff', active: 'Fähigkeit', ultimate: 'Ultimative', enemy: 'Gegner', companion: 'Begleiter', special: 'Gegenstand' };
const CHESTS: Record<string, string> = { normal: 'Gewöhnlicher Gegner', elite: 'Elite', boss: 'Boss', chest1: 'Einfache Truhe', chest2: 'Gute Truhe', chest3: 'Seltene Truhe', chest4: 'Bosstruhe' };

/** Alle Tabellen. Eine neue Quelle von Zahlen wird hier in einer Zeile angemeldet. */
export function balanceTables(r: typeof registry): BalanceTable[] {
  const place = (id: string) => r.Regions.find(id)?.name ?? ({ doors: 'Vereiste Türen' } as Record<string, string>)[id] ?? id;
  const of = <T extends { id: string; name: string }>(l: readonly T[], note: (d: T) => string | undefined): BalanceRow[] => l.map((d) => ({ id: d.id, name: d.name, note: note(d), root: d })), record = (o: object, name: (id: string) => string): BalanceRow[] => Object.entries(o).filter(([, v]) => typeof v === 'object' && v !== null).map(([id, root]) => ({ id, name: name(id), root: root as object }));
  /** Leichte Angriffe heißen nach ihrer Waffe und der Stelle in der Schlagfolge */ const blows = new Map<string, string>(); for (const c of r.Classes.all()) for (const w of c.weapons) { let id: string | undefined = w.light; for (let n = 1; id && n < 9 && !blows.has(id); n++) { blows.set(id, `${w.name}, Schlag ${n}`); id = r.Abilities.find(id)?.next; } }
  const boss = (d: { boss?: unknown; midboss?: unknown }) => !!(d.boss || d.midboss);
  return [
    { id: 'Classes', title: 'Klassen', hint: 'Grundwerte, Zuwachs je Level und Attribute der vier Klassen', rows: () => of(r.Classes.all(), (d) => d.role).map((x) => ({ ...x, name: x.name.replace(/^(Der|Die|Das) /, '') })) },
    { id: 'Abilities', title: 'Fähigkeiten', hint: 'Schaden, Abklingzeit, Kosten, Tempo und Reichweite jeder Fähigkeit, auch die der Gegner. Schaden ist ein Faktor auf die Kraft.', rows: () => of(r.Abilities.all(), (d) => `${d.classId ? `${CLASS[d.classId]} · ` : ''}${d.slot === 'light' ? blows.get(d.id) ?? 'Leichter Angriff' : SLOT[d.slot]}`) },
    { id: 'Enemies', title: 'Gegner', hint: 'Grundwerte auf Level 1. Level, Schwierigkeit und Gruppengröße kommen dazu.', rows: () => of(r.Enemies.all().filter((d) => !boss(d)), (d) => ROLE[d.role]) },
    { id: 'Bosses', title: 'Bosse', hint: 'Bosse und Zwischengegner, Grundwerte auf Level 1', rows: () => of(r.Enemies.all().filter(boss), (d) => d.boss?.title ?? d.midboss?.title) },
    { id: 'Companions', title: 'Begleiter', hint: 'Werte auf Level 1. Je Level kommen 13 % Leben, Kraft und Rüstung dazu.', rows: () => of(r.Companions.all(), (d) => d.role) },
    { id: 'Summons', title: 'Beschworene', hint: 'Kraft ist ein Anteil an der Kraft des Beschwörers.', rows: () => of(r.Summons.all(), () => undefined) },
    { id: 'Boons', title: 'Segen', hint: 'Effektstärke vervielfacht die Wirkung auf jedem Rang. Der Beschreibungstext im Spiel nennt weiter die ursprüngliche Zahl.', rows: () => of(r.Boons.all(), (d) => RARE[d.rarity]) },
    { id: 'Talents', title: 'Talente', hint: 'Effektstärke vervielfacht die Wirkung auf jedem Rang. Der Beschreibungstext im Spiel nennt weiter die ursprüngliche Zahl.', rows: () => of(r.Talents.all(), (d) => CLASS[d.classId]) },
    { id: 'Synergies', title: 'Synergien', hint: 'Sperrzeit je Ziel', rows: () => of(r.Synergies.all(), () => undefined) },
    { id: 'Statuses', title: 'Zustände', hint: 'Stapel und Takt', rows: () => of(r.Statuses.all(), (d) => (d.good ? 'gut' : 'schlecht')) },
    { id: 'Regions', title: 'Gebiete', hint: 'Level des Gebiets und wie oft welcher Gegner vorkommt', rows: () => of(r.Regions.all(), (d) => d.subtitle) },
    { id: 'Difficulty', title: 'Schwierigkeit', hint: 'Faktoren je Grad auf Leben, Schaden und Lohn; Level kommen oben drauf', rows: () => record(DIFFICULTY, (id) => GRADE[id] ?? id) },
    { id: 'Grit', title: 'Härte späterer Gebiete', hint: 'Zuschlag der Gebiete nach der Zitadelle', rows: () => record(GRIT, place) },
    { id: 'QuestGrit', title: 'Härte der Aufträge', hint: 'Erfahrung und Leben in den Kapiteln nach dem Ende', rows: () => record(QUEST_GRIT, place) },
    { id: 'Party', title: 'Gruppengröße', hint: 'Skalierung nach der Zahl der Spieler', rows: () => record(PARTY, (id) => (id === '1' ? 'Allein' : `${id} Spieler`)) },
    { id: 'Loot', title: 'Beute', hint: 'Was fällt: Spannen von–bis und Wahrscheinlichkeiten (0 bis 1)', rows: () => record(TABLES, (id) => CHESTS[id] ?? id) },
    { id: 'Luck', title: 'Fundglück', hint: 'Zuschlag auf das Glück je Schwierigkeitsgrad', rows: () => [{ id: 'luck', name: 'Fundglück je Grad', root: DIFFICULTY_LUCK }] },
    { id: 'Rarity', title: 'Seltenheit', hint: 'Stärke und Zahl der Eigenschaften je Seltenheit', rows: () => record(RARITY_DEF, (id) => RARE[id] ?? id) },
    { id: 'Affixes', title: 'Eigenschaften', hint: 'Werte auf Gegenständen: Grundwert und Zuwachs je Gegenstandsstufe', rows: () => AFFIXES.map((a) => ({ id: a.stat, name: a.label, note: a.format === 'percent' ? 'Anteil' : 'Zahl', root: a })) },
    { id: 'Traits', title: 'Prägungen', hint: 'Mittlerer Wert je Stufe der Seltenheit', rows: () => TRAITS.map((t) => ({ id: t.id, name: (t as { name?: string }).name ?? t.id, root: t })) },
    { id: 'Specials', title: 'Besondere Gegenstände', hint: 'Freischaltstufe und Kosten', rows: () => of(SPECIALS, () => undefined) },
    { id: 'Pace', title: 'Tempo des Fortschritts', hint: 'Stellschrauben aus src/data/pace.ts: wie lange der Weg bis zum Vollausbau dauert', rows: () => [{ id: 'pace', name: 'Tempo', root: pace() }] },
    { id: 'Hunts', title: 'Jagden und Türen', hint: 'Härte und Lohn von Hauptleuten und Wärtern', rows: () => [{ id: 'hunt', name: 'Jagdbrett', root: HUNT }, { id: 'door', name: 'Vereiste Türen', root: DOOR }] },
  ];
}

/** Zahlen, an denen Spielstände, Karten oder Bilder hängen: Sie sind keine Frage des Gleichgewichts. */ const SKIP = new Set(['palette', 'look', 'curve', 'row', 'col', 'digits']);
/** Zahlenwerte eines Eintrags als Pfade. Berechnete Felder (get) zählen nur auf oberster Ebene, dort lassen sie sich ersetzen. */
export function leaves(root: object, path = '', out: [string, number][] = [], depth = 0): [string, number][] {
  if (depth > 6) return out;
  for (const k of Object.keys(root)) {
    if (SKIP.has(k) || /[^\w-]/.test(k)) continue; const d = Object.getOwnPropertyDescriptor(root, k)!; if (d.get ? depth > 0 || !d.configurable : !d.writable) continue; const v: unknown = d.get ? (root as Plain)[k] : d.value, at = path ? `${path}.${k}` : k;
    if (typeof v === 'number') { if (Number.isFinite(v)) out.push([at, v]); } else if (typeof v === 'object' && v !== null) leaves(v, at, out, depth + 1);
  }
  if (!path && typeof (root as { effects?: unknown }).effects === 'function') out.push([POWER, 1]); return out;
}

export interface Bounds { min: number; max: number; int: boolean }
const WHOLE = /(^|\.)(level|maxRank|maxStacks|maxWave|maxFoes|keyElites|minLevel|smithy|stale|strength|dexterity|intelligence|vitality)$|^gold\.|^essence\.|^shards\.|^regional\./, SHARE = /(Chance|chance|^prize)$|(^|\.)(critChance|resist|cdr|lifesteal|health|potion)$/, POSITIVE = /(^|\.)(hp|maxHp|radius|scale|poise|attackSpeed|moveSpeed|speed|maxEnergy|maxStamina|level|maxRank|maxStacks|attack)$/;
/** Grenzen eines Werts, abgeleitet aus Namen und Ursprung. Sie verhindern Welten, die nicht mehr laufen (Leben 0, Anteile über 1, Radius ohne Ende). */
export function boundsOf(path: string, original: number): Bounds {
  if (path === POWER) return { min: 0, max: 20, int: false }; const big = Math.max(100, Math.abs(original) * 100), int = WHOLE.test(path) && Number.isInteger(original);
  if (/(^|\.)(radius|scale)$/.test(path)) return { min: 0.05, max: Math.max(6, original * 3), int }; if (/(^|\.)level$/.test(path)) return { min: 1, max: 100, int: true };
  if (SHARE.test(path) && Math.abs(original) <= 1) return { min: original < 0 || /resist/.test(path) ? -1 : 0, max: 1, int: false };
  if (/^resist\./.test(path)) return { min: -3, max: 1, int: false }; if (POSITIVE.test(path)) return { min: int ? 1 : 0.01, max: big, int };
  return { min: original < 0 || /knockback|elem\./.test(path) ? -big : 0, max: big, int };
}

/** Kopie, die Funktionen und Getter behält; `structuredClone` scheitert an beiden. */
const copy = <T>(v: T): T => (Array.isArray(v) ? v.map(copy) : typeof v === 'object' && v !== null ? Object.defineProperties({}, Object.fromEntries(Object.entries(Object.getOwnPropertyDescriptors(v)).map(([k, d]) => [k, 'value' in d ? { ...d, value: copy(d.value) } : d]))) : v) as T;
/** Setzt einen Wert, wenn es ihn dort schon als Zahl gibt. */
function put(root: Plain, path: string, value: number): boolean {
  const keys = path.split('.'); let at: unknown = root; for (const k of keys.slice(0, -1)) { if (typeof at !== 'object' || at === null || !Object.hasOwn(at, k)) return false; at = (at as Plain)[k]; }
  const last = keys[keys.length - 1]!; if (typeof at !== 'object' || at === null || typeof Object.getOwnPropertyDescriptor(at, last)?.value !== 'number') return false; (at as Plain)[last] = value; return true;
}

/** Werte, die ein Gegner beim Erscheinen aus seiner Beschreibung übernimmt: Pfad → Feld am Akteur */
const LIVE: Record<string, (a: Actor, k: number) => void> = {
  hp: (a, k) => { a.stats.maxHp = Math.max(1, Math.round(a.stats.maxHp * k)); a.hp = a.hp > 0 ? Math.max(1, a.hp * k) : a.hp; }, power: (a, k) => { a.stats.power *= k; }, armor: (a, k) => { a.stats.armor *= k; }, speed: (a, k) => { a.stats.moveSpeed *= k; }, radius: (a, k) => { a.radius *= k; }, scale: (a, k) => { a.scale *= k; }, poise: (a, k) => { a.maxPoise *= k; a.poise *= k; },
};

/** ursprüngliche Felder je angefasstem Eintrag, mit Getter */ const kept = new Map<object, Map<string, PropertyDescriptor>>();
/** Der Eintrag, wie das Spiel ihn ausliefert, auch wenn gerade Änderungen gelten */
const pristine = (root: object): object => { const m = kept.get(root); return m ? Object.defineProperties({}, { ...Object.getOwnPropertyDescriptors(root), ...Object.fromEntries(m) }) : root; };
const applier: Applier<BalanceData, SimHost> = {
  shape,
  mount({ registry: r }) {
    const index = new Map<string, Map<string, object>>();
    const find = (table: string, row: string): object | undefined => { let t = index.get(table); if (!t) { const def = balanceTables(r).find((x) => x.id === table); if (!def) return undefined; index.set(table, (t = new Map(def.rows().map((x) => [x.id, genuine(x.root)])))); } return t.get(row); };
    const old = (root: object, top: string) => { let m = kept.get(root); if (!m) kept.set(root, (m = new Map())); if (!m.has(top)) m.set(top, Object.getOwnPropertyDescriptor(root, top)!); return (root as Plain)[top]; };
    const foes = () => { const m = new Map<string, Record<string, number>>(); for (const d of r.Enemies.all()) m.set(d.id, Object.fromEntries(Object.keys(LIVE).map((k) => [k, (d as unknown as Record<string, number>)[k]!]))); return m; };
    return {
      set(data, world) {
        const before = world ? foes() : null;
        for (const [root, m] of kept) for (const [top, d] of m) Object.defineProperty(root, top, d); kept.clear();
        /** Je Eintrag nur einmal kopieren */ const fresh = new Map<object, Set<string>>();
        for (const [key, value] of Object.entries(data.values)) {
          const { table, row, path } = splitKey(key), root = find(table, row); if (!root) continue;
          if (path === POWER) { const t = root as { effects(rank: number): { id: string; value: number }[] }, raw = old(root, 'effects') as typeof t.effects; t.effects = (rank) => raw.call(t, rank).map((e) => ({ ...e, value: e.value * value })); continue; }
          const top = path.split('.')[0]!; if (!Object.hasOwn(root, top)) continue; let done = fresh.get(root); if (!done) fresh.set(root, (done = new Set())); if (!done.has(top)) { done.add(top); Object.defineProperty(root, top, { value: copy(old(root, top)), writable: true, enumerable: true, configurable: true }); } put(root as Plain, path, value);
        }
        if (world && before) retune(world, before, foes());
      },
    };
  },
  verify(data, { registry: r }) {
    const out: Finding[] = [], tables = new Map(balanceTables(r).map((t) => [t.id, t]));
    for (const [key, value] of Object.entries(data.values)) {
      const { table, row, path } = splitKey(key), t = tables.get(table), e = t?.rows().find((x) => x.id === row), was = e && leaves(pristine(e.root)).find(([p]) => p === path)?.[1];
      if (!t || !e || was === undefined) { out.push({ level: 'error', text: `${key} gibt es im Spiel nicht mehr.` }); continue; } const b = boundsOf(path, was);
      if (value < b.min || value > b.max || (b.int && !Number.isInteger(value))) out.push({ level: 'error', text: `${e.name}, ${path}: ${value} liegt außerhalb von ${b.min} bis ${b.max}${b.int ? ' (ganze Zahl)' : ''}.` });
    }
    return out;
  },
};
export default applier;

/** Gegner, die schon da sind, bekommen die neuen Werte anteilig: Level, Grad und Elite bleiben eingerechnet. */
function retune(w: World, before: Map<string, Record<string, number>>, after: Map<string, Record<string, number>>) {
  for (const a of w.state.actors) { if (a.kind !== 'enemy' || a.dead) continue; const x = before.get(a.defId), y = after.get(a.defId); if (!x || !y) continue; under(a, () => { for (const k in LIVE) if (x[k] !== y[k] && x[k]! > 0) LIVE[k]!(a, y[k]! / x[k]!); }); }
}
