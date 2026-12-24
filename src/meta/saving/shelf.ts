/**
 * Ablage für ältere Fassungen. Fassung 42 streicht beim Laden, was sie nicht kennt: neue Rohstoffe, Bosse, Wege, Werkzeuge und die Wirkung neuer Einzelstücke und Sets (das Stück selbst
 * behält sie). Würde der Dienst auf sie zurückgesetzt, wäre all das nach dem ersten Speichern weg. Darum liegt davon bei jedem Speichern eine Abschrift unter `later`, in Bereichen, die Fassung 42 unverändert weiterträgt.
 * Eine Fassung, die es wieder kennt, legt beim Laden zurück, was fehlt. Was sie selbst nicht kennt, reicht sie genauso weiter.
 * Doppeln kann sich nichts: Jede neue Fassung schreibt die Ablage ganz neu, also fehlt nur, was eine alte gestrichen hat.
 */
import { BOSS_IDS, EXPEDITION_REGIONS, RESOURCE_IDS } from '../../contracts/ids';
import type { CharacterSave, ItemInstance, ProfileSave, WorldSave } from '../../contracts/meta';
import { SETS } from '../../data/legendaries';
import { LEGENDARIES } from '../../data/legendaryIds';
import { findSpecial } from '../../data/specials';

/** Stand der Fassung 42. Nie erweitern: Alles Spätere gehört in die Ablage. */
export const KNOWN_42 = {
  resources: ['gold', 'essence', 'shards', 'moonwood', 'valtherite', 'tidepearl', 'emberglass', 'voidcore'], regions: ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'],
  bosses: ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart'], specials: ['sp_firebomb', 'sp_smoke', 'sp_ward', 'sp_frostflask', 'sp_soulbell'],
  /** Fundorte der Einzelstücke und Sets */ sources: ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart', 'chest', 'market', 'market2', 'smithy', 'smithy2'],
} as const satisfies Record<string, readonly string[]>;
const old = (k: keyof typeof KNOWN_42, id: string) => (KNOWN_42[k] as readonly string[]).includes(id);

type Raw = Record<string, any>;
interface WorldShelf { resources?: Record<string, number>; bosses?: Record<string, string>; regions?: string[] }
type Relic = Pick<ItemInstance, 'legendary' | 'setId'>;
interface HeroShelf { /** Wirkung je Gegenstand (`uid`) */ relics?: Record<string, Relic>; specials?: string[]; /** belegtes Werkzeug */ special?: string }
const isObj = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v), obj = (v: unknown): Raw => (isObj(v) ? v : {}), list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const full = (o: object): boolean => Object.values(o).some((v) => v !== undefined);
/** Ohne leere Einträge; `undefined`, wenn nichts übrig ist */
function tidy<T extends object>(o: T): T | undefined { const out = Object.fromEntries(Object.entries(o).filter(([, v]) => (Array.isArray(v) ? v.length : isObj(v) ? full(v) : v !== undefined))) as T; return full(out) ? out : undefined; }
const put = (o: object, later: object | undefined) => { if (later) (o as Raw).later = later; else delete (o as Raw).later; };

const source = (id: string | undefined) => (id ? [...LEGENDARIES, ...SETS].find((x) => x.id === id) : undefined), late = (id: string | undefined) => { const from = source(id)?.from; return !!from && !old('sources', from); };
const idsOf = (r: Relic) => [r.legendary?.id, r.setId].filter((x): x is string => typeof x === 'string'), itemsOf = (c: Raw): Raw[] => [...Object.values(obj(c.equipment)), ...list(c.inventory)].filter(isObj);
function shelveWorld(w: WorldSave) {
  const kept = obj((w.story as Raw).later) as WorldShelf, resources: Record<string, number> = {}, bosses: Record<string, string> = {};
  for (const [r, n] of Object.entries(kept.resources ?? {})) if (!(RESOURCE_IDS as string[]).includes(r)) resources[r] = n; for (const r of RESOURCE_IDS) if (!old('resources', r) && w.resources[r]) resources[r] = w.resources[r];
  for (const [b, d] of Object.entries(kept.bosses ?? {})) if (!(BOSS_IDS as string[]).includes(b)) bosses[b] = d; for (const [b, d] of Object.entries(w.story.bosses)) if (!old('bosses', b) && d) bosses[b] = d;
  const regions = [...(kept.regions ?? []).filter((r) => !(EXPEDITION_REGIONS as string[]).includes(r)), ...w.story.unlockedRegions.filter((r) => !old('regions', r))]; put(w.story, tidy({ resources, bosses, regions }));
}
function shelveHero(c: CharacterSave) {
  const kept = obj((c as Raw).later) as HeroShelf, special = c.loadout.special, relics: Record<string, Relic> = {};
  for (const i of itemsOf(c) as ItemInstance[]) {
    const have: Relic = { ...(i.legendary ? { legendary: i.legendary } : {}), ...(i.setId ? { setId: i.setId } : {}) } as Relic, strange = kept.relics?.[i.uid]; if (idsOf(have).some(late)) relics[i.uid] = have; else if (strange && !idsOf(have).length && !idsOf(strange).every(source)) relics[i.uid] = strange;
  }
  const specials = [...(kept.specials ?? []).filter((s) => !findSpecial(s)), ...c.unlockedAbilities.filter((a) => findSpecial(a) && !old('specials', a))];
  put(c, tidy({ relics, specials, special: special && !old('specials', special) ? special : !special && kept.special && !findSpecial(kept.special) ? kept.special : undefined }));
}
/** Vor jedem Schreiben: die Ablage aller Welten und Wanderer neu anlegen */
export function shelve(p: Pick<ProfileSave, 'characters' | 'worlds'> & WorldSave) { for (const w of [p, ...Object.values(p.worlds ?? {})]) shelveWorld(w); p.characters.forEach(shelveHero); }

function unshelveWorld(raw: Raw) {
  if (!isObj(raw.story) || !isObj(raw.story.later)) return; const s = raw.story, l = s.later as WorldShelf, res = (raw.resources = { ...obj(raw.resources) }), bosses = (s.bosses = { ...obj(s.bosses) });
  for (const [r, n] of Object.entries(obj(l.resources))) if ((RESOURCE_IDS as string[]).includes(r)) res[r] ??= n; for (const [b, d] of Object.entries(obj(l.bosses))) if ((BOSS_IDS as string[]).includes(b)) bosses[b] ??= d;
  s.unlockedRegions = [...new Set([...list(s.unlockedRegions), ...list(l.regions)])];
}
function unshelveHero(c: Raw) {
  if (!isObj(c) || !isObj(c.later)) return; const l = c.later as HeroShelf;
  // Fehlt der Gegenstand, wurde er in der alten Fassung verkauft oder zerlegt und bleibt weg.
  for (const i of itemsOf(c)) { const r = obj(l.relics)[i.uid] as Relic | undefined; if (!isObj(r) || i.legendary || i.setId || !idsOf(r).every(source)) continue; if (r.legendary) i.legendary = r.legendary; if (r.setId) i.setId = r.setId; }
  c.unlockedAbilities = [...new Set([...list(c.unlockedAbilities), ...list(l.specials)])]; if (typeof l.special === 'string' && findSpecial(l.special) && !obj(c.loadout).special) c.loadout = { ...obj(c.loadout), special: l.special };
}
/** Beim Laden, vor dem Prüfen: Was eine ältere Fassung gestrichen hat, kommt zurück; Unbekanntes siebt das Prüfen aus. Die Ablage bleibt bis zum nächsten Schreiben liegen. Ändert die Rohdaten. */
export function unshelve<T>(raw: T): T { if (!isObj(raw)) return raw; for (const w of [raw, ...Object.values(obj(raw.worlds))]) if (isObj(w)) unshelveWorld(w); list(raw.characters).forEach(unshelveHero); return raw; }
