import { cardDef } from '../../../pack/shape/game/cards';
import type { Desk } from './model';

/** Wo kommt ein Ding noch vor? Karten und eigene Blaupausen, in Worten */
export function checkOwnNames(d: Desk, id: string): string[] {
  const out: string[] = [], hit = (v: unknown) => v === id || v === `kind:${id}`, g = d.game.data; for (const c of g.cards) if (Object.values(c.values).some(hit)) out.push(`Regel „${cardDef(c.card)?.title ?? c.card}“`); for (const t of g.things) if (t.id !== id) for (const c of t.cards) if (Object.values(c.values).some(hit)) out.push(`„${t.name}“`);
  for (const s of d.scripts) if (s.nodes.some((n) => Object.values(n.values ?? {}).some(hit)) || (s.owner?.kind === 'object' && s.owner.id === id)) out.push(`Blaupause „${s.name}“`); return [...new Set(out)];
}
