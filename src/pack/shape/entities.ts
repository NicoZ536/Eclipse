import type { Shape } from '../section';
import { type Limits, count, numbers, plain, record, text } from './kit/check';

/** Abweichende Werte einer Art; Gegner, Begleiter und Beschworene. Was fehlt, bleibt wie im Spiel. */
export interface KindPatch {
  name?: string; desc?: string; hp?: number; power?: number; armor?: number; speed?: number; scale?: number; poise?: number; xp?: number; /** Kosten im Begegnungsbudget */ cost?: number;
  /** Widerstand je Element, −1..0,9 */ resist?: Record<string, number>; /** Modell einer anderen Figur */ figure?: string; /** Einfärbung `#rrggbb` und Stärke 0..1 */ coat?: [string, number];
}
/** Neue Gegnerart, abgeleitet aus einer vorhandenen */
export interface NewKind extends KindPatch { base: string; name: string; /** Gebiete, in denen sie auftaucht, mit Gewicht (übliche Gegner: 1 bis 4) */ regions?: Record<string, number> }
export interface EntitiesData { kinds: Record<string, NewKind>; tweaks: Record<string, KindPatch> }

export const KIND_LIMITS = { hp: [1, 1e7], power: [0, 1e5], armor: [0, 1e4], speed: [0, 30], scale: [0.1, 6], poise: [1, 1e5], xp: [0, 1e6], cost: [0.1, 50] } satisfies Limits;
export const NEW_ID = /^x_[a-z0-9_]{1,40}$/;
const COLOR = /^#[0-9a-f]{6}$/i;
/** Kennung aus einem Namen: `x_glutritter`; schon Vergebenes bekommt eine Nummer */
export function newId(name: string, taken: (id: string) => boolean): string {
  const base = `x_${name.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 32) || 'art'}`; let id = base; for (let n = 2; taken(id); n++) id = `${base}_${n}`; return id;
}
function patch(raw: unknown, at: string): KindPatch {
  const o = plain(raw, at), out: KindPatch = numbers(o, KIND_LIMITS, at), name = text(o.name, 60), desc = text(o.desc, 400); if (name) out.name = name; if (desc) out.desc = desc;
  if (typeof o.figure === 'string' && /^[a-z0-9_]{1,48}$/i.test(o.figure)) out.figure = o.figure;
  if (Array.isArray(o.coat)) { if (typeof o.coat[0] !== 'string' || !COLOR.test(o.coat[0]) || typeof o.coat[1] !== 'number') throw new Error(`${at}: Die Einfärbung braucht eine Farbe und eine Stärke.`); out.coat = [o.coat[0], Math.min(1, Math.max(0, o.coat[1]))]; }
  if (o.resist !== undefined) { const r: Record<string, number> = {}; for (const [k, v] of Object.entries(plain(o.resist, at))) if (/^[a-z]+$/.test(k) && typeof v === 'number' && Number.isFinite(v)) r[k] = Math.min(0.9, Math.max(-1, v)); out.resist = r; } return out;
}
export const shape: Shape<EntitiesData> = {
  id: 'entities', title: 'Wesen', empty: () => ({ kinds: {}, tweaks: {} }),
  check(raw) {
    const r = plain(raw, 'Wesen');
    return {
      kinds: record(r.kinds, 'Neue Arten', (v, id) => {
        if (!NEW_ID.test(id)) throw new Error(`„${id}“ ist keine gültige Kennung für eine neue Art.`); const o = plain(v, id), p = patch(o, id); if (typeof o.base !== 'string' || !p.name) throw new Error(`„${id}“ braucht einen Namen und eine Art, von der sie abstammt.`);
        const regions: Record<string, number> = {}; for (const [k, w] of Object.entries(plain(o.regions, id))) if (typeof w === 'number' && w > 0) regions[k] = Math.min(100, w); return { ...p, name: p.name, base: o.base, ...(count(regions) ? { regions } : {}) };
      }),
      tweaks: record(r.tweaks, 'Geänderte Arten', patch),
    };
  },
  count: (d) => count(d.kinds) + count(d.tweaks),
};
