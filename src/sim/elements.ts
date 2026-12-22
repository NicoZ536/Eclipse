/** Welche Elemente ein Held wirklich einsetzt. */
import type { Element } from '../contracts/ids';
import type { PlayerSetup } from '../contracts/sim';
import { Abilities, Classes } from './registry';

type Kit = Pick<PlayerSetup, 'classId' | 'abilities' | 'ultimate'> & { weapon?: PlayerSetup['weapon'] };
/** Anteil der Elemente am eigenen Schaden: 60 % Waffe, 40 % belegte Fähigkeiten, die Schaden verursachen. */
export function elementShare(kit: Kit): Map<Element, number> {
  const m = new Map<Element, number>(), add = (e: Element, w: number) => m.set(e, (m.get(e) ?? 0) + w), list = Classes.get(kit.classId).weapons, weapon = list.find((w) => w.type === kit.weapon) ?? list[0];
  add((weapon && Abilities.find(weapon.light)?.element) ?? 'physical', 0.6);
  const skills = [...kit.abilities, kit.ultimate].map((id) => Abilities.find(id)).filter((a) => a && !a.tags.includes('protect') && !a.tags.includes('heal')); for (const a of skills) add(a!.element, 0.4 / skills.length); return m;
}
export const usedElements = (kit: Kit): Element[] => [...elementShare(kit).keys()];
