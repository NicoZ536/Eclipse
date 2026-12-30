/**
 * Ruheplatz im Spielstand. Veröffentlichte Fassungen bringen eigenen Inhalt mit (Kennungen `x_…`), und spätere können ihn wieder entfernen. Das Prüfen eines Stands (./repair) wirft Unbekanntes weg;
 * darum wandert es vorher hierher und kehrt zurück, sobald es wieder bekannt ist. Der Platz (`resting`) steht im Stand selbst, reist also mit jedem Speichern, Hochladen und Exportieren mit.
 *
 * Regeln: Nichts doppelt, nichts verloren. Was inzwischen verkauft, zerlegt oder anders vergeben wurde, kommt nicht wieder. Ohne eigenen Inhalt entsteht der Platz nie, und kein Stand ändert sich.
 */
import { BOSS_IDS, BUILDING_IDS, CLASS_IDS, DIFFICULTY_IDS, EQUIP_SLOTS, EXPEDITION_REGIONS, RESOURCE_IDS, type ClassId, type EquipSlot } from '../../contracts/ids';
import type { CharacterSave } from '../../contracts/meta';
import { findBase } from '../../data/items';
import { SANCTUARY } from '../../data/sanctuary';
import { contentRules } from '../../pack/state';
import { Classes, Talents } from '../../sim/registry';
import { learnables, talentPointsAt } from '../progress';
import { repairItem } from './repair';

type Raw = Record<string, any>;
const isObj = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v), obj = (v: unknown): Raw => (isObj(v) ? v : {}), list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
/** Kennung eigenen Inhalts (docs/debugging/pakete/H-ENGINE.md, „Kennungen“) */ const own = (id: unknown): id is string => typeof id === 'string' && /^x_[\w-]{1,80}$/.test(id);
const holds = (v: unknown) => /"x_/.test(JSON.stringify(v) ?? ''), same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
/** Grenzen gegen aufgeblähte Stände */ const MOST = { heroes: 40, items: 400, entries: 400 };

/** Ein Stück und wo es lag: `at` = Platz am Körper, sonst im Gepäck. `body`: Es liegt noch dort, ihm fehlt nur etwas; der Fingerabdruck dessen, was übrig ist. */
interface RestItem { item: Raw; at?: string; body?: string }
interface RestHero { items?: RestItem[]; talents?: Record<string, number>; abilities?: string[]; /** Belegung: Platz → was dort lag und was jetzt dafür dort liegt */ slots?: Record<string, { id: string; by: unknown }>; paths?: Record<string, Raw> }
interface RestWorld { [table: string]: Raw | string[] }
interface Resting { heroes?: Raw[]; of?: Record<string, RestHero>; worlds?: Record<string, RestWorld>; run?: Raw; /** zuletzt gespielter Wanderer, falls er ruht */ active?: string; /** Dieser Stand wurde schon mit eigenem Inhalt gespielt: Ab dann merkt er sich auch Werte, die eine Fassung nur begrenzt. */ seen?: true }

const classKnown = (id: unknown) => CLASS_IDS.includes(id as ClassId) && !!Classes.find(id as string);
// ---------------------------------------------------------------- Gegenstände
const WORTH = ['baseId', 'slot', 'rarity', 'weapon', 'classId', 'base', 'affixes', 'legendary', 'setId', 'traits'] as const;
/** Steht an dieser Stelle etwas? Leeres füllt die Prüfung selbst auf, etwa Prägungen älterer Stücke. */ const says = (v: unknown) => v !== undefined && v !== null && !(Array.isArray(v) && !v.length);
/** Kommt dieses Stück unverändert durch die Prüfung? */
const whole = (item: Raw): boolean => { const i = repairItem(structuredClone(item)) as Raw | null; return !!i && WORTH.every((k) => k === 'classId' || !says(item[k]) || (k === 'traits' ? list(item.traits).every((t) => list(i.traits).some((x) => same(x, t))) : same(i[k], item[k]))); };
/** Eine Grundform, die es gerade nicht gibt: Solch ein Stück hat weder Aussehen noch Regeln und ruht ganz. */ const bodiless = (item: Raw) => (own(item.baseId) && !findBase(item.baseId)) || !repairItem(structuredClone(item));
/** Sonst nur Werte über der Grenze: Die gelten wieder, sobald die Grenze es zulässt, solange niemand das Stück umgeschmiedet hat. */ const kindOf = (i: Raw) => JSON.stringify([i.baseId, i.slot, i.rarity, i.rerolls ?? 0, list(i.affixes).map((a) => a?.stat)]);

function restHero(c: Raw, r: RestHero, seen: boolean): void {
  const eq = (c.equipment = { ...obj(c.equipment) }), bag = (c.inventory = [...list(c.inventory)]), at = (uid: unknown): [Raw, (v: Raw | null) => void] | null => { for (const [s, i] of Object.entries(eq)) if (isObj(i) && i.uid === uid) return [i, (v) => { if (v) eq[s] = v; else delete eq[s]; }]; const n = bag.findIndex((i) => isObj(i) && i.uid === uid); return n < 0 ? null : [bag[n], (v) => { if (v) bag[n] = v; else bag.splice(n, 1); }]; };
  // Zuerst zurück, was wieder bekannt ist
  const stay: RestItem[] = [];
  for (const x of list(r.items) as RestItem[]) {
    if (!isObj(x?.item)) continue; const here = at(x.item.uid);
    if (x.body) { if (!here || kindOf(here[0]) !== x.body) continue; /* verkauft oder umgeschmiedet */ if (!whole(x.item)) { stay.push(x); continue; } here[1]({ ...here[0], ...Object.fromEntries(WORTH.filter((k) => says(x.item[k])).map((k) => [k, x.item[k]])) }); continue; }
    if (here) continue; if (bodiless(x.item)) { stay.push(x); continue; } if (x.at && EQUIP_SLOTS.includes(x.at as EquipSlot) && !eq[x.at]) eq[x.at] = x.item; else bag.push(x.item);
  }
  // Dann zur Ruhe, was es gerade nicht gibt. Danach steht im Stand nur noch, was die Prüfung unverändert lässt oder schon immer verworfen hat.
  const look = (i: unknown, slot?: string): boolean => { if (!isObj(i) || typeof i.uid !== 'string') return false; const mine = holds(i); if (!mine && !seen) return false; if (mine && bodiless(i)) { stay.push({ item: i, ...(slot ? { at: slot } : {}) }); return true; } if (whole(i) || stay.some((x) => x.item.uid === i.uid)) return false; const left = repairItem(structuredClone(i)); if (left) stay.push({ item: structuredClone(i), body: kindOf(left) }); return false; };
  for (const [s, i] of Object.entries(eq)) if (look(i, s)) delete eq[s]; c.inventory = bag.filter((i) => !look(i)); r.items = stay.slice(-MOST.items);

  if (!classKnown(c.classId)) return; const cls = Classes.get(c.classId), can = new Map(learnables({ classId: c.classId } as CharacterSave).map((l) => [l.id, l.kind]));
  // Talente: Ihre Punkte sind inzwischen frei. Zurück kommen sie nur, soweit sie nicht anders vergeben wurden.
  const talents = (c.talents = { ...obj(c.talents) }), known = (id: string) => Talents.find(id)?.classId === cls.id, rest: Record<string, number> = {}; let free = talentPointsAt(Math.max(1, Math.floor(Number(c.level) || 1))) - Object.entries(talents).reduce((n, [k, v]) => n + (known(k) && Number.isFinite(v) ? Math.min(v, Talents.find(k)!.maxRank) : 0), 0);
  for (const [k, v] of Object.entries(obj(r.talents))) { if (!known(k)) { rest[k] = v; continue; } const n = Math.min(v, Talents.find(k)!.maxRank); if (!talents[k] && n > 0 && n <= free) { talents[k] = n; free -= n; } }
  for (const [k, v] of Object.entries(talents)) if (own(k) && !known(k) && Number.isFinite(v)) { rest[k] = v; delete talents[k]; } r.talents = rest;
  // Fähigkeiten und ihre Plätze
  const learnt = [...new Set([...list(c.unlockedAbilities), ...list(r.abilities)])], lo = (c.loadout = { ...obj(c.loadout) }), row = (lo.abilities = [...list(lo.abilities)]), slots: NonNullable<RestHero['slots']> = {}; r.abilities = learnt.filter((a) => own(a) && !can.has(a)).slice(0, MOST.entries); c.unlockedAbilities = learnt.filter((a) => !own(a) || can.has(a));
  const place = (k: string) => (/^\d$/.test(k) ? row[Number(k)] : lo[k]), put = (k: string, v: unknown) => { if (/^\d$/.test(k)) row[Number(k)] = v; else lo[k] = v; };
  for (const [k, s] of Object.entries(obj(r.slots))) { if (!isObj(s) || !own(s.id)) continue; if (!can.has(s.id)) slots[k] = s as { id: string; by: unknown }; else if (same(place(k), s.by) && !row.includes(s.id)) put(k, s.id); }
  for (const k of ['0', '1', '2', '3', 'ultimate', 'special']) { const id = place(k); if (!own(id) || can.has(id)) continue; const by = k === 'ultimate' ? cls.ultimate : k === 'special' ? null : [...cls.startAbilities, ...c.unlockedAbilities].find((a: string) => can.get(a) === 'ability' && !row.includes(a)) ?? null; put(k, by); slots[k] = { id, by }; } r.slots = slots;
  // Gemerkte Klassen vom Altar: ganz oder gar nicht
  if (isObj(c.paths) || r.paths) { const paths = (c.paths = { ...obj(c.paths) }), away: Record<string, Raw> = {}; for (const [k, p] of Object.entries(obj(r.paths))) if (classKnown(k)) paths[k] ??= p; else away[k] = p; for (const [k, p] of Object.entries(paths)) if (own(k) && !classKnown(k) && isObj(p)) { away[k] = p; delete paths[k]; } r.paths = away; }
}

// ---------------------------------------------------------------- Welten
/** Tabellen und Listen einer Welt, in denen Kennungen stehen, und was davon bekannt ist. Aufzeichnungen, Ziele und Flags bleiben ohnehin immer erhalten. */
const TABLES: readonly [path: string, known: (id: string) => boolean][] = [
  ['resources', (id) => (RESOURCE_IDS as string[]).includes(id)], ['hub.buildings', (id) => (BUILDING_IDS as string[]).includes(id)], ['hub.sanctuary', (id) => SANCTUARY.some((s) => s.id === id)], ['story.bosses', (id) => (BOSS_IDS as string[]).includes(id)],
];
const LISTS: readonly [path: string, known: (id: string) => boolean][] = [['story.unlockedRegions', (id) => (EXPEDITION_REGIONS as string[]).includes(id)], ['story.unlockedDifficulties', (id) => (DIFFICULTY_IDS as string[]).includes(id)]];
/** Feld im Baum; legt die Objekte darüber als Kopie an */
function field(w: Raw, path: string): [Raw, string] { const keys = path.split('.'); let at = w; for (const k of keys.slice(0, -1)) at = at[k] = { ...obj(at[k]) }; return [at, keys.at(-1)!]; }
function restWorld(w: Raw, r: RestWorld): void {
  const has = (path: string) => path.split('.').reduce<unknown>((v, k) => (isObj(v) ? v[k] : undefined), w);
  for (const [path, known] of TABLES) { const now = obj(has(path)), kept = obj(r[path]); if (!Object.keys(kept).length && !Object.keys(now).some((k) => own(k) && !known(k))) { delete r[path]; continue; } const [at, k] = field(w, path), next = { ...now }, rest: Raw = {}; for (const [id, v] of Object.entries(kept)) if (known(id)) next[id] ??= v; else rest[id] = v; for (const id of Object.keys(next)) if (own(id) && !known(id)) { rest[id] = next[id]; delete next[id]; } at[k] = next; r[path] = rest; }
  for (const [path, known] of LISTS) { const now = list(has(path)), kept = list(r[path]); if (!kept.length && !now.some((x) => own(x) && !known(x))) { delete r[path]; continue; } const [at, k] = field(w, path), all = [...new Set([...now, ...kept])]; at[k] = all.filter((x) => !own(x) || known(x)); r[path] = all.filter((x) => own(x) && !known(x)).slice(0, MOST.entries); }
}

/** Ohne leere Äste; undefined = nichts übrig */
function tidy(v: unknown): unknown { if (Array.isArray(v)) return v.length ? v : undefined; if (!isObj(v)) return v; const o = Object.fromEntries(Object.entries(v).flatMap(([k, x]) => { const t = tidy(x); return t === undefined ? [] : [[k, t]]; })); return Object.keys(o).length ? o : undefined; }

/** Vor dem Prüfen: holt zurück, was wieder bekannt ist, und legt zur Ruhe, was es gerade nicht gibt. Ändert die Rohdaten und gibt sie zurück. */
export function settle<T>(raw: T): T {
  const p = raw as Raw; if (!isObj(p) || !Classes.all().length) return raw; const had = isObj(p.resting), here = contentRules(); if (!had && !here && !holds(p)) return raw;
  const r: Resting = structuredClone(obj(p.resting)), of: Record<string, RestHero> = obj(r.of), worlds: Record<string, RestWorld> = obj(r.worlds), heroes: Raw[] = [], back: string[] = []; if (here) r.seen = true;
  const all = [...list(p.characters)]; for (const h of list(r.heroes)) { if (!isObj(h)) continue; if (all.some((c) => isObj(c) && c.id === h.id)) continue; if (classKnown(h.classId)) { all.push(h); back.push(String(h.id)); } else heroes.push(h); }
  p.characters = all.filter((c) => { if (!isObj(c) || !own(c.classId) || classKnown(c.classId)) return true; heroes.push(c); if (p.activeCharacter === c.id) r.active = String(c.id); return false; }); if (r.active && back.includes(r.active)) { p.activeCharacter = r.active; delete r.active; }
  for (const c of p.characters) if (isObj(c) && typeof c.id === 'string') { const h = (of[c.id] ??= {}); restHero(c, h, !!r.seen); }
  // Ein unterbrochener Lauf: Funde ohne Grundform gehen gleich auf den Ruheplatz des Wanderers, sonst verfielen sie bei der Abrechnung. Ein Lauf in ein Gebiet, das es nicht gibt, wartet als Ganzes.
  const away = (o: Raw) => (own(o.regionId) && !(EXPEDITION_REGIONS as string[]).includes(o.regionId)) || heroes.some((h) => h.id === o.characterId); if (isObj(r.run) && !p.openRun && !away(r.run)) { p.openRun = r.run; delete r.run; } if (isObj(p.openRun)) { if (away(p.openRun)) { r.run ??= p.openRun; delete p.openRun; } else if (isObj(p.openRun.loot)) { const o = p.openRun, h = of[o.characterId], keep: unknown[] = []; for (const i of list(o.loot.items)) if (h && isObj(i) && holds(i) && bodiless(i) && !list(o.loot.claimed).includes(i.uid)) (h.items ??= []).push({ item: i }); else keep.push(i); o.loot = { ...o.loot, items: keep }; } }
  const home = (id: string, w: Raw) => restWorld(w, (worlds[id] ??= {})); home(typeof p.world === 'string' && p.world ? p.world : '', p); if (isObj(p.worlds)) { p.worlds = { ...p.worlds }; for (const [id, w] of Object.entries(p.worlds)) if (isObj(w)) home(id, (p.worlds[id] = { ...w })); }
  const lives = new Set([...p.characters, ...heroes].map((c) => (isObj(c) ? c.id : null))); for (const id of Object.keys(of)) if (!lives.has(id)) delete of[id]; // gelöschter Wanderer
  const next = tidy({ ...r, heroes: heroes.slice(0, MOST.heroes), of, worlds }); if (next) p.resting = next; else delete p.resting; return raw;
}
