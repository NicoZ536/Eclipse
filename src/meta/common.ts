import type { EquipSlot, ResourceId } from '../contracts/ids';
import { RESOURCE_IDS, RESOURCE_NAME } from '../contracts/ids';
import type { ActionResult, CharacterSave, ItemInstance, ProfileSave, WorldSave } from '../contracts/meta';
import { Rng } from '../core/rng';
import { num } from '../data/affixes';

export type Cost = Partial<Record<ResourceId, number>>;
export const fail = (message: string): ActionResult => ({ ok: false, message });
export const done = (message?: string): ActionResult => (message ? { ok: true, message } : { ok: true });

export const canAfford = (p: ProfileSave, c: Cost): boolean => Object.entries(c).every(([k, v]) => p.resources[k as ResourceId] >= (v ?? 0));
const PLURAL: Partial<Record<ResourceId, string>> = { tidepearl: 'Gezeitenperlen', voidcore: 'Leerenkerne' };
export const resourceText = (r: ResourceId, n: number): string => `${num(n)} ${(n !== 1 && PLURAL[r]) || RESOURCE_NAME[r]}`;
export const costText = (c: Cost): string => RESOURCE_IDS.filter((r) => c[r]).map((r) => resourceText(r, c[r]!)).join(', ');
/** Was zum Bezahlen noch fehlt. */
export function missing(p: ProfileSave, c: Cost): Cost { const m: Cost = {}; for (const r of RESOURCE_IDS) { const d = (c[r] ?? 0) - p.resources[r]; if (d > 0) m[r] = d; } return m; }
/** Zieht Kosten ab. Liefert eine Ablehnung, wenn etwas fehlt, sonst null. */
export function pay(p: ProfileSave, c: Cost): ActionResult | null {
  if (!canAfford(p, c)) return fail(`Es fehlt: ${costText(missing(p, c))}`);
  for (const r of RESOURCE_IDS) p.resources[r] -= c[r] ?? 0; return null;
}
export const RESOURCE_CAP = 9_999_999;
export function grant(p: ProfileSave, c: Cost, factor = 1) { for (const r of RESOURCE_IDS) if (c[r]) p.resources[r] = Math.min(RESOURCE_CAP, p.resources[r] + Math.round(c[r]! * factor)); }
export function addCost(a: Cost, b: Cost): Cost { const o: Cost = { ...a }; for (const r of RESOURCE_IDS) if (b[r]) o[r] = (o[r] ?? 0) + b[r]!; return o; }

/** Zufall außerhalb der Simulation; für Tests und Balanceläufe festlegbar. */
let rng = new Rng((Math.random() * 2 ** 32) >>> 0);
export const metaRng = (): Rng => rng;
export function seedMeta(seed: number) { rng = new Rng(seed); }
let ids: Rng | null = null;
/** Nur für Balanceläufe: Auch Kennungen folgen dem Startwert, denn Angebote und Würfe hängen an ihnen. Nie im Spiel oder auf dem Server, dort müssen sie einmalig sein. */
export function seedIds(seed: number | null) { ids = seed === null ? null : new Rng(seed ^ 0x5f3759df); }

/** Eindeutige Kennung. `randomUUID` fehlt ohne HTTPS (z. B. iPhone im lokalen Netz). */
export function newId(): string {
  if (ids) return Array.from({ length: 4 }, () => Math.floor(ids!.next() * 2 ** 32).toString(16).padStart(8, '0')).join('-');
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const b = new Uint8Array(16); if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(b); else for (let i = 0; i < 16; i++) b[i] = Math.random() * 256;
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
}

export interface ItemPlace { item: ItemInstance; /** Ausrüstungsslot oder null = Gepäck */ slot: EquipSlot | null; index: number }
export function findItem(c: CharacterSave, uid: string): ItemPlace | null {
  const index = c.inventory.findIndex((i) => i.uid === uid); if (index >= 0) return { item: c.inventory[index]!, slot: null, index };
  for (const slot in c.equipment) { const item = c.equipment[slot as EquipSlot]; if (item?.uid === uid) return { item, slot: slot as EquipSlot, index: -1 }; }
  return null;
}
/** Zählwerke für Ziele liegen mit Präfix in den Geschichts-Flags. */
export const COUNTER = 'n_';
export const counter = (p: ProfileSave, id: string): number => p.story.flags[COUNTER + id] ?? 0;
export function count(p: ProfileSave, id: string, n = 1) { p.story.flags[COUNTER + id] = counter(p, id) + n; }

// ---- Welten (Regeln und Wechsel: worlds.ts)
const FIRST_WORLD = 'first';
/** Welt eines Charakters oder die offene des Profils; ohne Vermerk die erste */ export const worldOf = (o: { world?: string }): string => o.world ?? FIRST_WORLD;
/** Welt, in der dieser Charakter lebt; bei einem noch nicht angelegten (Vorschau) die offene */ export const worldFor = (p: ProfileSave, c: { world?: string }): WorldSave => (worldOf(c) !== worldOf(p) && p.worlds?.[worldOf(c)]) || p;
/** Charaktere derselben Welt */ export const housemates = (p: Pick<ProfileSave, 'characters' | 'worlds'>, of: { world?: string }): CharacterSave[] => (p.worlds ? p.characters.filter((c) => worldOf(c) === worldOf(of)) : p.characters);
export const activeCharacter = (p: ProfileSave): CharacterSave | null => p.characters.find((c) => c.id === p.activeCharacter) ?? p.characters[0] ?? null;
