/** Archivbestand: Aufzeichnungen einsammeln, Worte für Synergien, Bestiarium. Ohne DOM. */
import { knownRegions, regionKnown } from '../../../meta/aside';
import { DOORS, DOORS_READY } from '../../../data/doors';
import { CAPTAINS, boardOpen, captainsOf } from '../../../data/hunts/captains';
import { ISLES } from '../../../data/sea';
import { CHAIN_READY, HUNTS_READY, SEA_READY } from '../../../data/stages';
import { CAPTAIN_IDS, ELEMENTS, EXPEDITION_REGIONS, SMITH_IDS, SOLDIER_IDS, type CaptainId, type Element, type RegionId } from '../../../contracts/ids';
import type { EnemyDef, SynergyDef } from '../../../contracts/defs';
import type { ProfileSave } from '../../../contracts/meta';
import { CHAPTERS_LIVE } from '../../../data/pace';
import { midbossCodex } from '../../../data/story/midbossTales';
import { Enemies, Regions, Statuses } from '../../../sim/registry';
import { ELEMENT_NAME } from '../../icons/icon';

// ---------------------------------------------------------------- Aufzeichnungen
export interface LorePage { id: string; title: string; text: string[]; region: RegionId | null; from: string }
type Raw = Record<string, unknown>;
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : '');
/** Erkennt einen Eintrag an Kennung und Text; die Feldnamen dürfen abweichen. */
export function asPage(raw: unknown, key = ''): LorePage | null {
  if (!raw || typeof raw !== 'object') return null; const r = raw as Raw, id = str(r.id) || key, body = r.text ?? r.pages ?? r.body ?? r.lines ?? r.desc;
  const text = (Array.isArray(body) ? body.map(str) : str(body).split(/\n{2,}/)).filter(Boolean); if (!id || !text.length) return null;
  const region = str(r.region ?? r.regionId) as RegionId; return { id, title: str(r.title ?? r.name) || 'Ohne Überschrift', text, region: EXPEDITION_REGIONS.includes(region) || region === 'hub' ? region : null, from: str(r.author ?? r.from ?? r.source ?? r.speaker) };
}
/** Sammelt Aufzeichnungen aus beliebigen Modulen: Listen, Verzeichnisse und Register, deren Name oder Datei „lore“ enthält. */
export function collectLore(mods: Record<string, unknown>): LorePage[] {
  const out = new Map<string, LorePage>(), add = (p: LorePage | null) => { if (p && !out.has(p.id)) out.set(p.id, p); };
  for (const [file, mod] of Object.entries(mods)) for (const [name, v] of Object.entries((mod ?? {}) as Raw)) {
    if (!v || typeof v !== 'object' || !/lore/i.test(file.split('/').slice(-2).join('/') + name)) continue; const list = Array.isArray(v) ? v : typeof (v as { all?: unknown }).all === 'function' ? (v as { all(): unknown[] }).all() : null;
    if (list) list.forEach((e) => add(asPage(e))); else for (const [k, e] of Object.entries(v)) if (Array.isArray(e)) e.forEach((x) => add(asPage(x))); else add(asPage(e, k));
  }
  return [...out.values()];
}
/** Texte des Weltpakets; fehlen sie noch, bleibt das Regal leer. */
const texts: Record<string, unknown> = import.meta.glob(['../../../data/lore*.ts', '../../../data/lore/**/*.ts', '../../../data/story/**/*.ts'], { eager: true });
let shelf: LorePage[] | null = null;
export const loreShelf = (): LorePage[] => (shelf ??= collectLore(texts));
/** Visionen am Feuer und das Ende, sofern der Spieler sie schon gesehen hat: Text entlang der jeweils ersten Antwort. */
export function visions(p: ProfileSave, mods: Record<string, unknown> = texts): LorePage[] {
  const out: LorePage[] = [];
  const told = Object.values(mods).flatMap((mod) => { const m = (mod ?? {}) as { VISIONS?: Raw[]; ENDING?: Raw }; return [...(m.VISIONS ?? []), ...(m.ENDING ? [m.ENDING] : [])]; });
  for (const d of told.sort((a, b) => Number(str(a.id).startsWith('story_ending')) - Number(str(b.id).startsWith('story_ending')))) {
    const id = str(d.id), steps = (d.steps ?? {}) as Record<string, { text?: unknown; options?: unknown[][] } | undefined>, text: string[] = []; if (!id || !p.story.flags[id]) continue;
    for (let at = str(d.start), n = 0; at && steps[at] && n < 12; n++) { const s = steps[at]!; if (str(s.text)) text.push(str(s.text)); at = str(s.options?.[0]?.[1]); } if (text.length) out.push({ id, title: str(d.title) || 'Eine Vision', text, region: 'hub', from: '' });
  }
  return out;
}
export const hasFound = (p: ProfileSave, id: string) => p.story.lore.includes(id) || !!p.story.flags[id] || !!p.story.flags['lore_' + id] || !!p.story.flags['lore:' + id];
export interface LoreGroup { region: RegionId | null; name: string; found: LorePage[]; total: number }
/** Nach Regionen geordnet. Funde aus alten Spielständen, deren Text es nicht mehr gibt, fallen still weg. */
export function loreGroups(p: ProfileSave, pages: LorePage[] = loreShelf()): LoreGroup[] {
  const groups: LoreGroup[] = ['hub' as const, ...EXPEDITION_REGIONS.filter((r) => regionKnown(p, r) || pages.some((x) => x.region === r && hasFound(p, x.id))), null].map((r) => { const of = pages.filter((x) => x.region === r); return { region: r, name: r ? Regions.find(r)?.name ?? r : 'Verstreute Blätter', found: of.filter((x) => hasFound(p, x.id)), total: of.length }; });
  return groups.filter((g) => g.total);
}

// ---------------------------------------------------------------- Synergien
const TAG: Record<string, string> = { aoe: 'Flächenangriff', heavy: 'Schwerer Treffer', pull: 'Sog', protect: 'Schutzfeld', frost: 'Frost', mark: 'Markierung', lightning: 'Blitz', fire: 'Feuer', shadow: 'Schatten', poison: 'Gift', bind: 'Seelenbindung', summon: 'Beschwörung', melee: 'Nahkampf', ranged: 'Fernkampf', heal: 'Heilung', blink: 'Raumsprung', mist: 'Nebel', trap: 'Falle', control: 'Kontrolle', light: 'Leichter Treffer', rain: 'Regen', assassin: 'Meucheltreffer', arcane: 'Arkanes', spirit: 'Geist', ice: 'Eis', taunt: 'Herausforderung' };
export const tagWord = (t: string) => TAG[t] ?? t.charAt(0).toUpperCase() + t.slice(1).replace(/_/g, ' ');
export interface Cue { icon: string; element?: Element; word: string }
/** Vorbereitung und Auslöser als Bild und Wort */
export function synergyCues(s: SynergyDef): { setup: Cue[]; trigger: Cue[] } {
  const setup: Cue[] = (s.setup.status ?? []).map((id) => { const d = Statuses.find(id); return { icon: d?.icon ?? id, element: d?.element, word: d?.name ?? tagWord(id) }; }); if (s.setup.zoneTag) setup.push({ icon: s.setup.zoneTag, word: tagWord(s.setup.zoneTag) });
  const el = s.trigger.element ?? [], trigger: Cue[] = el.length > 4 ? [{ icon: 'arcane', element: 'arcane', word: 'Jede Magie' }] : el.map((e) => ({ icon: e, element: e, word: ELEMENT_NAME[e] }));
  if (s.trigger.heavy) trigger.push({ icon: 'heavy', word: tagWord('heavy') }); for (const t of s.trigger.tags ?? []) if (!(t === 'heavy' && s.trigger.heavy)) trigger.push({ icon: t, word: tagWord(t) }); return { setup, trigger };
}

// ---------------------------------------------------------------- Bestiarium
export const FAMILY: Record<EnemyDef['family'], { word: string; icon: string }> = { lost: { word: 'Verlorene', icon: 'spirit' }, beast: { word: 'Bestie', icon: 'root' }, knight: { word: 'Ritter', icon: 'helm' }, caster: { word: 'Zauberer', icon: 'arcane' }, demon: { word: 'Dämon', icon: 'skull' }, giant: { word: 'Riese', icon: 'earthsplitter' }, boss: { word: 'Boss', icon: 'crown' }, dummy: { word: 'Übungsziel', icon: 'target' } };
export const ROLE: Record<EnemyDef['role'], string> = { swarm: 'kommt in Scharen', skirmisher: 'schnell und angriffslustig', tank: 'hält viel aus', ranged: 'greift aus der Ferne an', support: 'stärkt andere', drainer: 'raubt Leben und Energie', bruiser: 'schlägt langsam, aber hart zu', boss: 'beherrscht sein Gebiet', dummy: 'steht still' };
/** Art und Rolle in Worten. Neue Werte aus den Daten bekommen einen allgemeinen Namen, statt das Verzeichnis zu stören. */
export const familyOf = (d: EnemyDef): { word: string; icon: string } => (FAMILY as Record<string, { word: string; icon: string } | undefined>)[d.family] ?? { word: 'Wesen', icon: 'skull' };
export const roleOf = (d: EnemyDef): string => (ROLE as Record<string, string | undefined>)[d.role] ?? '';
export type Rank = 'common' | 'mid' | 'boss';
export const RANK_NAME: Record<Rank, string> = { boss: 'Bosse', mid: 'Zwischengegner', common: 'Die Verlorenen und ihresgleichen' };
/** Bosse und Zwischengegner nennen es in ihren Daten; was sonst keine der üblichen Rollen spielt, steht ebenfalls zwischen ihnen und den gewöhnlichen Gegnern. */
export const rankOf = (d: EnemyDef): Rank => (d.boss ? 'boss' : d.midboss ? 'mid' : d.role in ROLE && d.role !== 'boss' && d.family !== 'boss' ? 'common' : 'mid');
export interface Beast { def: EnemyDef; regions: RegionId[]; known: boolean; rank: Rank; /** Vorgeschichte, Hinweise und Bild eines Zwischengegners */ tale?: ReturnType<typeof midbossCodex>[number] }
/** Steht diese Kennung irgendwo in den Angaben des Gebiets? Neue Listen dort (etwa für Zwischengegner) zählen damit von selbst. */
const livesIn = (r: RegionId, id: string): boolean => { const d = Regions.find(r); return !!d && Object.values(d).some((v) => v === id || (Array.isArray(v) && v.some((x) => x === id || (x as { id?: unknown } | null)?.id === id))); };
/**
 * Gegner gelten als bekannt, sobald eine ihrer Regionen offen ist; Bosse erst nach ihrem Fall, Zwischengegner nach der ersten Begegnung.
 * Zwischengegner treten nur in Kapiteln auf: Solange die ruhen (`live`), stehen sie weder in der Liste noch in der Zählung.
 */
/** Ohne eigenes Gebiet in den Daten: Wärter wohnen hinter ihrer Tür, die drei Wachen auf ihren Inseln; Schattlinge kommen nur auf Ruf und zuerst im Wald */
const homeOf = (id: string): RegionId | undefined => (DOORS_READY ? Object.values(DOORS) : []).find((d) => d.warden === id)?.region ?? (HUNTS_READY ? CAPTAIN_IDS.find((c) => c === id) && CAPTAINS[id as CaptainId].region : undefined) ?? (CHAIN_READY && (SMITH_IDS as string[]).includes(id) ? 'skychain' : undefined) ?? (SEA_READY && Object.values(ISLES).some((i) => i.keeper === id) ? 'mistsea' : undefined) ?? (id === 'shadeling' ? 'woods' : undefined);
/** Soldaten stehen nur in den Lagern der Hauptleute */ const inCamp = (r: RegionId, id: string) => HUNTS_READY && captainsOf(r).some((c) => c.camp.includes(id as never) || c.hide.includes(id as never)), hired = (id: string) => (SOLDIER_IDS as readonly string[]).includes(id);
export function bestiary(p: ProfileSave, live: boolean = CHAPTERS_LIVE): Beast[] {
  const order: Rank[] = ['common', 'mid', 'boss'], tales = new Map(midbossCodex(p.story.flags).map((t) => [t.id as string, t]));
  return Enemies.all().filter((d) => d.family !== 'dummy' && (live || !d.midboss)).map((def): Beast => {
    const regions = def.midboss ? [def.midboss.region].filter((r) => regionKnown(p, r)) : knownRegions(p).filter((r) => homeOf(def.id) === r || inCamp(r, def.id) || livesIn(r, def.id)), tale = def.midboss && tales.get(def.midboss.id);
    return { def, regions, rank: rankOf(def), tale, known: tale ? tale.met : def.boss ? !!p.story.bosses[def.boss.id] || !!p.story.flags[`boss_${def.boss.id}`] : (!hired(def.id) || boardOpen((f) => !!p.story.flags[f])) && regions.some((r) => p.story.unlockedRegions.includes(r)) };
  }).filter((b) => b.regions.length).sort((a, b) => order.indexOf(a.rank) - order.indexOf(b.rank) || EXPEDITION_REGIONS.indexOf(a.regions[0]!) - EXPEDITION_REGIONS.indexOf(b.regions[0]!));
}
/** Was einen Gegner ausmacht, in fünf Stufen gegen die übrigen seines Rangs gemessen */
export function traitsOf(d: EnemyDef): { label: string; icon: string; n: number }[] {
  const peers = Enemies.all().filter((x) => x.family !== 'dummy' && rankOf(x) === rankOf(d)), step = (of: (x: EnemyDef) => number) => { const l = peers.map(of), lo = Math.min(...l), hi = Math.max(...l); return hi === lo ? 3 : 1 + Math.round(4 * Math.sqrt((of(d) - lo) / (hi - lo))); };
  return [{ label: 'Leben', icon: 'heart', n: step((x) => x.hp) }, { label: 'Schlagkraft', icon: 'physical', n: step((x) => x.power) }, { label: 'Tempo', icon: 'dodge', n: step((x) => x.speed) }, { label: 'Rüstung', icon: 'fortify', n: step((x) => x.armor) }];
}
export const affinities = (d: EnemyDef) => ({ weak: ELEMENTS.filter((e) => (d.resist?.[e] ?? 0) < 0), strong: ELEMENTS.filter((e) => (d.resist?.[e] ?? 0) > 0) });
