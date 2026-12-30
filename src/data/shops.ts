/** Läden aus dem Inhaltspaket (src/pack/sim/story/book). In der Zuflucht kauft man mit den eigenen Vorräten (src/meta/shops), unterwegs mit den Funden des Laufs (src/pack/sim/story/trade). */
import type { ClassId, Rarity, ResourceId } from '../contracts/ids';
import type { ItemInstance } from '../contracts/meta';
import type { Wants } from './chapters/own';

export interface WareDef { kind: 'item' | 'potion' | 'resource' | 'heal' | 'boon'; name: string; base?: string; rarity?: Rarity; what?: ResourceId; n: number; price: Partial<Record<ResourceId, number>>; /** 0 = beliebig oft */ stock: number; wants: Wants }
export interface ShopDef { id: string; name: string; hello: string; /** wer verkauft: Bewohner oder leer */ keeper: string; wares: WareDef[] }
/** Fertigt eine bestimmte Grundform; gesetzt vom Inhaltspaket */ export const smithy: { make: ((o: { baseId: string; rarity?: Rarity; level?: number; classId?: ClassId }) => ItemInstance) | null } = { make: null };
export const SHOPS = new Map<string, ShopDef>();
/** Zähler gekaufter Ware im Spielstand */ export const soldFlag = (shop: string, n: number) => `x_sold_${shop.slice(2)}_${n}`;
