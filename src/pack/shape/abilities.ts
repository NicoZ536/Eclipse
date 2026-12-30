import type { Shape } from '../section';
import type { Shape as Form } from '../../contracts/sim';
import { NEW_ID } from './entities';
import { type Limits, count, numbers, plain, record, text } from './kit/check';
import { type Flow, checkFlow } from './kit/flow';

/** Vollständige Beschreibung einer Fähigkeit. Was sie bewirkt, steht im Ablauf; Treffer direkt hinter „Fähigkeit wirkt“ laufen genau wie die des Spiels. */
export interface AbilityCard extends Flow {
  name: string; desc: string; /** Zeichen des Spiels oder `asset:<Bild>` */ icon: string;
  slot: 'light' | 'heavy' | 'active' | 'ultimate' | 'enemy' | 'companion' | 'special'; element: string; /** eigene Schadensart (Abschnitt `classes`) */ kind?: string;
  cooldown: number; energy?: number; stamina?: number; windup: number; active: number; recover: number; hasted?: boolean;
  /** Bewegung der Figur: Clip des Spiels oder `own:<eigene Animation>` */ anim: string;
  move?: number; lunge?: number; turn?: number; /** So lange vor dem Treffer steht die Richtung fest, s */ lock?: number; range: number; fan?: number; aim: 'direction' | 'point' | 'target' | 'self';
  /** Warnfläche im Ausholen: fehlt = Form des ersten Treffers, null = keine */ warn?: Form | null;
  unblockable?: boolean; armored?: boolean; dodgeCancel?: boolean; commit?: number; next?: string; tags: string[]; classId?: string; weapon?: string;
  /** Vorbild: Von dieser Fähigkeit kommen Klang, Bildwirkung und der Baustein „Originalablauf“ */ like?: string;
  /** Klang beim Ausholen und beim Wirken, aus dem Spiel oder dem Projekt */ sounds?: { start?: string; active?: string };
}
export interface AbilitiesData { /** neue Fähigkeiten `x_…` */ made: Record<string, AbilityCard>; /** angepasste Fähigkeiten des Spiels */ changed: Record<string, AbilityCard> }

export const ABILITY_LIMITS = { cooldown: [0, 600], energy: [0, 1000], stamina: [0, 1000], windup: [0, 30], active: [0, 30], recover: [0, 15], move: [0, 2], lunge: [-30, 60], turn: [0, 60], lock: [0, 10], range: [0, 120], fan: [0, 7], commit: [0, 10] } satisfies Limits;
export const SLOTS = ['light', 'heavy', 'active', 'ultimate', 'enemy', 'companion', 'special'] as const;
const AIMS = ['direction', 'point', 'target', 'self'] as const, ID = /^[a-z][\w]{0,60}$/i, CLIP = /^(own:)?[\w-]{1,60}$/, GLYPH = /^(asset:|gear:)?[\w-]{1,60}$/, MAX = 400;
export const isId = (v: unknown): v is string => typeof v === 'string' && ID.test(v) && !['__proto__', 'constructor', 'prototype'].includes(v);
/** Prüft eine Trefferform; Maße in Metern, Winkel im Bogenmaß */
export function checkForm(raw: unknown, at: string): Form {
  const o = plain(raw, at), n = numbers(o, { r: [0, 40], arc: [0, 6.2832], l: [0, 60], w: [0, 40], inner: [0, 40], offset: [-30, 30] }, at), off = n.offset ? { offset: n.offset } : {};
  switch (o.k) { case 'circle': return { k: 'circle', r: n.r ?? 1, ...off }; case 'cone': return { k: 'cone', r: n.r ?? 2, arc: n.arc ?? 1.5 }; case 'rect': return { k: 'rect', l: n.l ?? 3, w: n.w ?? 1.5, ...off }; case 'ring': return { k: 'ring', r: n.r ?? 3, inner: n.inner ?? 1 }; default: throw new Error(`${at}: Die Form ist unbekannt.`); }
}
export function checkAbility(raw: unknown, id: string): AbilityCard {
  const o = plain(raw, id), name = text(o.name, 60); if (!name) throw new Error(`Die Fähigkeit „${id}“ braucht einen Namen.`); const at = `„${name}“`, n = numbers(o, ABILITY_LIMITS, at), slot = SLOTS.find((s) => s === o.slot), aim = AIMS.find((a) => a === o.aim);
  if (!slot || !aim) throw new Error(`${at}: Art oder Zielart fehlt.`); if (typeof o.element !== 'string' || !isId(o.element)) throw new Error(`${at}: Das Element fehlt.`); if (typeof o.anim !== 'string' || !CLIP.test(o.anim)) throw new Error(`${at}: Die Bewegung fehlt.`);
  const { cooldown = 0, windup = 0.2, active = 0.15, recover = 0.3, range = 3, ...rest } = n, out: AbilityCard = { name, desc: text(o.desc, 600) ?? '', icon: typeof o.icon === 'string' && GLYPH.test(o.icon) ? o.icon : id, slot, element: o.element, cooldown, windup, active, recover, range, anim: o.anim, aim, tags: Array.isArray(o.tags) ? [...new Set(o.tags.filter(isId))].slice(0, 20) : [], ...rest, ...checkFlow(o, name) };
  for (const k of ['hasted', 'unblockable', 'armored', 'dodgeCancel'] as const) if (o[k] === true) out[k] = true; for (const k of ['kind', 'next', 'classId', 'weapon', 'like'] as const) if (isId(o[k])) out[k] = o[k];
  if (o.warn === null) out.warn = null; else if (o.warn !== undefined) out.warn = checkForm(o.warn, at);
  if (o.sounds !== undefined) { const s = plain(o.sounds, at), to: NonNullable<AbilityCard['sounds']> = {}; for (const k of ['start', 'active'] as const) if (typeof s[k] === 'string' && /^(asset:)?[\w/-]{1,80}$/.test(s[k])) to[k] = s[k]; if (count(to)) out.sounds = to; } return out;
}
const few = <T extends object>(r: Record<string, T>, what: string): Record<string, T> => { if (count(r) > MAX) throw new Error(`${what}: höchstens ${MAX}.`); return r; };
export const shape: Shape<AbilitiesData> = {
  id: 'abilities', title: 'Fähigkeiten', empty: () => ({ made: {}, changed: {} }),
  check(raw) {
    const r = plain(raw, 'Fähigkeiten');
    return { made: few(record(r.made, 'Neue Fähigkeiten', (v, id) => { if (!NEW_ID.test(id)) throw new Error(`„${id}“ ist keine gültige Kennung für eine neue Fähigkeit.`); return checkAbility(v, id); }), 'Neue Fähigkeiten'), changed: few(record(r.changed, 'Angepasste Fähigkeiten', (v, id) => { if (!isId(id) || NEW_ID.test(id)) throw new Error(`„${id}“ ist keine Fähigkeit des Spiels.`); return checkAbility(v, id); }), 'Angepasste Fähigkeiten') };
  },
  count: (d) => count(d.made) + count(d.changed),
};
