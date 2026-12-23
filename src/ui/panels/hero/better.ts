/** Lohnt sich der Wechsel? Reine Logik ohne DOM. */
import type { CharacterSave, ItemInstance, ProfileSave } from '../../../contracts/meta';
import { canEquip, compareItem, type ItemCompare } from '../../../meta/actions';

/** Unterhalb dieser Veränderung in Prozent zeigt der Vergleich ±0. */
export const NIL = 0.05;
/** Spürbarer Gewinn, der einen Verlust auf der anderen Seite mindestens vierfach aufwiegt. */
export const isGain = (v: Pick<ItemCompare, 'damage' | 'toughness'>): boolean => { const hi = Math.max(v.damage, v.toughness), lo = Math.min(v.damage, v.toughness); return hi >= NIL && (lo > -NIL || -lo * 4 <= hi); };
const wearKey = (i: ItemInstance) => `${i.uid}+${i.upgrade}~${i.rerolls ?? 0}`;
/** up = stärker als das Getragene · effect = Zahlen allein sagen es nicht: Eine besondere Wirkung käme dazu oder ginge verloren */
export type Verdict = 'up' | 'effect' | null;
/** Urteil samt der beiden Zahlen, aus denen es folgt: So trägt jede Zelle dieselben Werte wie die Gegenüberstellung */
export interface Gauge { verdict: Verdict; /** Veränderung in Prozent gegenüber dem Getragenen */ damage: number; toughness: number; /** bringt andere Angriffe mit */ style: boolean }
const gauges = new WeakMap<ItemInstance, { key: string; gauge: Gauge | null }>();
/** Dieselbe Rechnung wie in der Gegenüberstellung, damit Pfeil und Zahlen nie auseinanderlaufen; je Ausrüstungsstand gemerkt. null = nicht tragbar oder schon angelegt */
export function gauge(p: ProfileSave, c: CharacterSave, it: ItemInstance): Gauge | null {
  if (!canEquip(c, it)) return null;
  const key = [wearKey(it), c.id, c.level, ...Object.values(c.equipment).map((i) => (i ? wearKey(i) : '')), JSON.stringify([c.attributes, c.talents, c.loadout, p.hub.sanctuary])].join('|'), known = gauges.get(it); if (known?.key === key) return known.gauge;
  const cmp = compareItem(p, c, it), out = cmp && cmp.current?.uid !== it.uid ? { verdict: verdictOf(it, cmp), damage: cmp.damage, toughness: cmp.toughness, style: !!cmp.styleChange && !!cmp.current } : null; gauges.set(it, { key, gauge: out }); return out;
}
/** Lohnt sich ein Blick? */
export const judge = (p: ProfileSave, c: CharacterSave, it: ItemInstance): Verdict => gauge(p, c, it)?.verdict ?? null;
/** Ab so vielen Stufen Unterschied sind Prägungen ein Grund, nachzusehen: etwa episch statt ungewöhnlich */
const TELLING = 4;
/** Gewinnen die Zahlen nur knapp gegen deutlich stärkere Prägungen, oder verlieren sie knapp, obwohl das Stück deutlich stärker geprägt ist? */
const traitsWeigh = (v: ItemCompare, gain: boolean): boolean => (gain ? v.traitShift <= -TELLING && Math.max(v.damage, v.toughness) < 5 : v.traitShift >= TELLING && Math.min(v.damage, v.toughness) > -6);
/** Wer eine legendäre Wirkung oder einen Set-Bonus hergäbe, bekommt keinen Pfeil: Das muss er selbst abwägen. */
export function verdictOf(it: ItemInstance, cmp: ItemCompare | null): Verdict {
  if (!cmp || cmp.current?.uid === it.uid) return null; if (!cmp.current) return 'up';
  const gain = isGain(cmp), loses = !!cmp.current.legendary || !!cmp.current.setId; return (cmp.effectChange && (loses ? gain || !!it.legendary : !gain)) || traitsWeigh(cmp, gain) ? 'effect' : gain ? 'up' : null;
}
export const isBetter = (p: ProfileSave, c: CharacterSave, it: ItemInstance): boolean => judge(p, c, it) === 'up';
/** Was die beiden Zahlen nicht sagen: andere Kampfweise, besondere Wirkung kommt oder geht. */
export function verdictNotes(it: ItemInstance, cmp: ItemCompare): string[] {
  const out: string[] = [], cur = cmp.current; if (cmp.styleChange) out.push(cur ? 'Andere Waffenart: Deine Angriffe ändern sich.' : 'Bringt eigene Angriffe mit.');
  if (cur?.legendary && cur.legendary.id !== it.legendary?.id) out.push(`Du verlierst die Wirkung von ${cur.name}.`); else if (it.legendary && cur?.legendary?.id !== it.legendary.id) out.push('Bringt eine besondere Wirkung mit.'); else if (cmp.effectChange) out.push('Ein Set-Bonus ändert sich.');
  if (cur && Math.abs(cmp.traitShift) >= TELLING) out.push(`${cmp.traitShift > 0 ? 'Stärker' : 'Schwächer'} geprägt als ${cur.name}. Das zählt in den Prozenten nicht mit.`); return out;
}

/** Welches Stück als nächstes anlegen, wenn der Held einfach das Stärkste will? Nur klare Gewinne; eine andere Waffenart ändert die Angriffe und bleibt eigene Wahl. */
export function nextBest(p: ProfileSave, c: CharacterSave, tried: ReadonlySet<string> = new Set()): ItemInstance | null {
  let best: ItemInstance | null = null, top = 0; for (const it of c.inventory) { const g = tried.has(it.uid) ? null : gauge(p, c, it); if (g?.verdict !== 'up' || g.style) continue; const v = g.damage + g.toughness; if (!best || v > top) { best = it; top = v; } } return best;
}
