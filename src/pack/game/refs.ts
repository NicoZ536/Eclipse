/** Verweise in der Welt eines eigenen Spiels. Im Lauf ist jeder Verweis `a:<Nummer>`; in der Blaupause stehen feste Angaben wie `self`, `kind:x_muenze` oder `item:tor`. */
import { hypot } from '../../core/math';
import type { Ref } from '../scripting/kit';
import type { Body, OwnWorld } from './world';

export interface Place { x: number; y: number; z: number; r: number }
const id = (b: Body | null | undefined): Ref[] => (b ? [`a:${b.id}`] : []), ids = (l: readonly Body[]): Ref[] => l.map((b) => `a:${b.id}`);
export const bodyOf = (w: OwnWorld, r: Ref): Body | undefined => (r.startsWith('a:') ? w.body(Number(r.slice(2))) : undefined);
const nearest = (l: readonly Body[], at: Body | undefined): Body | null => { let best: Body | null = null, bd = Infinity; for (const b of l) { const d = at ? hypot(b.x - at.x, b.z - at.z) : 0; if (b !== at && d < bd) { bd = d; best = b; } } return best; };

export function resolveOwn(w: OwnWorld, by: Ref, text: string, self: Ref = ''): Ref[] {
  if (/^a:\d+$/.test(text)) return [text]; if (!text) return []; const alive = () => w.state.actors.filter((b) => !b.dead), at = bodyOf(w, by);
  switch (text) {
    case 'self': case 'owner': return self ? [self] : []; case 'linked': return linkedOf(w, self);
    case 'trigger': return by ? [by] : []; case 'heroes': case 'players': return ids(w.heroes); case 'foes': case 'enemies': return ids(alive().filter((b) => b.team === 'foes'));
    case 'near_hero': case 'near_player': return id(nearest(w.heroes.filter((b) => !b.dead), at)); case 'near_foe': case 'near_enemy': return id(nearest(alive().filter((b) => b.team === 'foes'), at));
  }
  if (text.startsWith('kind:')) return ids(alive().filter((b) => b.thing === text.slice(5))); if (text.startsWith('item:')) return id(w.itemBody(text.slice(5))); return [];
}
/** Das Ding, mit dem ein Exemplar verbunden ist (`link`) */
export const linkedOf = (w: OwnWorld, self: Ref): Ref[] => { const b = bodyOf(w, self); return b?.link ? id(w.itemBody(b.link)) : []; };
export function spotOwn(w: OwnWorld, by: Ref, text: string, self: Ref = ''): Place | null {
  const m = /^@(-?[\d.]+),(-?[\d.]+)(?:,(-?[\d.]+))?$/.exec(text); if (m) return { x: Number(m[1]), y: Number(m[3] ?? 0), z: Number(m[2]), r: 1 };
  if (text === 'start') return { ...w.level.start, r: 1 }; if (text.startsWith('path:')) { const p = w.level.paths.find((x) => x.id === text.slice(5))?.points[0]; return p ? { x: p[0], y: p[1], z: p[2], r: 1 } : null; }
  const b = bodyOf(w, resolveOwn(w, by, text, self)[0] ?? ''); return b ? { x: b.x, y: b.y, z: b.z, r: Math.max(b.w, b.d) / 2 } : null;
}
