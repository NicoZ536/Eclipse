/** Logik von Talentbaum, Belegung und Zielliste ohne DOM. */
import type { AbilityDef, SpecDef, TalentDef } from '../../../contracts/defs';
import type { ClassId } from '../../../contracts/ids';
import type { CharacterSave } from '../../../contracts/meta';
import type { EffectRef } from '../../../contracts/sim';
import { talentGate, talentStatus, type GoalEntry } from '../../../meta/actions';
import { Effects, Specs, Talents } from '../../../sim/registry';

export interface SpecTree { spec: SpecDef; talents: TalentDef[]; rows: number; /** nötige Punkte je Reihe, 0 = offen */ gates: number[] }
/** Bäume einer Klasse. Talente ohne registrierte Spezialisierung erhalten einen eigenen Baum, damit nichts verschwindet. */
export function specTrees(classId: ClassId): SpecTree[] {
  const mine = Talents.all().filter((t) => t.classId === classId), specs = Specs.all().filter((s) => s.classId === classId);
  for (const t of mine) if (!specs.some((s) => s.id === t.spec)) specs.push({ id: t.spec, classId, name: 'Pfad', desc: '', icon: 'star' });
  return specs.map((spec) => {
    const talents = mine.filter((t) => t.spec === spec.id).sort((a, b) => a.row - b.row || a.col - b.col), rows = Math.max(1, ...talents.map((t) => t.row + 1));
    return { spec, talents, rows, gates: Array.from({ length: rows }, (_, r) => { const t = talents.find((x) => x.row === r); return t ? talentGate(t) : 0; }) };
  }).filter((s) => s.talents.length);
}
export const spentIn = (c: CharacterSave, t: SpecTree, belowRow = Infinity): number => t.talents.reduce((s, x) => s + (x.row < belowRow ? c.talents[x.id] ?? 0 : 0), 0);

/** Punkte bis zur nächsten verschlossenen Reihe; null, wenn alle offen sind */
export function toNextRow(c: CharacterSave, t: SpecTree): number | null { for (let r = 1; r < t.rows; r++) { const need = (t.gates[r] ?? 0) - spentIn(c, t, r); if (need > 0) return need; } return null; }
/** Alle Sterne, auf denen ein Talent aufbaut, samt ihm selbst: der Weg dorthin */
export function pathTo(t: SpecTree, id: string): Set<string> { const out = new Set<string>(), walk = (x: string) => { if (out.has(x)) return; out.add(x); t.talents.find((d) => d.id === x)?.requires.forEach(walk); }; walk(id); return out; }

export type LinkState = 'dark' | 'open' | 'lit';
export interface Link { from: TalentDef; to: TalentDef; state: LinkState }
export const treeLinks = (c: CharacterSave, t: SpecTree): Link[] => t.talents.flatMap((to) => to.requires.map((id) => t.talents.find((x) => x.id === id)).filter((x): x is TalentDef => !!x).map((from) => ({ from, to, state: !c.talents[from.id] ? 'dark' : c.talents[to.id] ? 'lit' : 'open' })));
/** Seitlicher Ausschlag einer Verbindung in Dreihundertsteln der Breite: 0, solange kein drittes Talent im Weg liegt. */
export function detour(l: Pick<Link, 'from' | 'to'>, talents: readonly Pick<TalentDef, 'row' | 'col'>[]): number {
  for (const n of talents) {
    if (n.row <= l.from.row || n.row >= l.to.row) continue; const at = l.from.col + ((l.to.col - l.from.col) * (n.row - l.from.row)) / (l.to.row - l.from.row), off = at - n.col;
    if (Math.abs(off) < 0.45) return (off ? Math.sign(off) : n.col === 2 ? -1 : 1) * (off ? 24 : 58);
  }
  return 0;
}
/** Mittelpunkt eines Talents in einem Feld von 0..1; `flat` legt den Baum von links nach rechts. */
export function placeOf(t: Pick<TalentDef, 'row' | 'col'>, rows: number, flat: boolean): { x: number; y: number } {
  const along = (t.row + 0.5) / rows, across = (t.col + 0.5) / 3; return flat ? { x: along, y: across } : { x: across, y: along };
}
/** Sofort erlernbar: Zustand offen und Punkt vorhanden. */
export const canLearn = (c: CharacterSave, id: string): boolean => { const s = talentStatus(c, id).state; return c.talentPoints > 0 && (s === 'available' || s === 'learned'); };

/** Leichte Kette einer Waffe: folgt `next`, bis sie sich schließt. */
export function comboOf(first: string, find: (id: string) => AbilityDef | undefined, max = 6): AbilityDef[] {
  const out: AbilityDef[] = []; for (let d = find(first); d && !out.includes(d) && out.length < max; d = d.next ? find(d.next) : undefined) out.push(d); return out;
}
/** Summe der deklarierten Treffer in Prozent der Kraft; 0, wenn die Fähigkeit anders wirkt. */
export const hitPercent = (d: AbilityDef): number => Math.round((d.hits ?? []).reduce((s, x) => s + x.damage, 0) * 100);

/** Summierte Effektwerte aus Talenten und Ausrüstung samt mitgebrachter Effekte – wie im Lauf. */
export function effectSums(effects: EffectRef[]): Map<string, number> {
  const sum = new Map<string, number>(), add = (l: EffectRef[]) => { for (const e of l) sum.set(e.id, (sum.get(e.id) ?? 0) + e.value); };
  add(effects); for (const [id, v] of [...sum]) add(Effects.find(id)?.grants?.(v) ?? []); return sum;
}
/** Abklingzeit und Energie einer Fähigkeit nach Werten und Talenten; dieselbe Rechnung wie im Kampf. */
export function castCost(d: Pick<AbilityDef, 'id' | 'cooldown' | 'energy'>, cdr: number, sum: ReadonlyMap<string, number>): { cooldown: number; energy: number } {
  const less = (v: number, max: number) => 1 - Math.max(0, Math.min(max, v)), of = (id: string) => (sum.get(id) ?? 0) / 100;
  return { cooldown: d.cooldown * Math.max(0.45, less(cdr, 0.5) * less(of(`cd_${d.id}`), 0.8)), energy: Math.round((d.energy ?? 0) * less(of(`en_${d.id}`) + of('st_thrift'), 0.8)) };
}

const TAG_WORD: Record<string, string> = {
  aoe: 'Fläche', heavy: 'Wucht', light: 'Leicht', pull: 'Sog', push: 'Rückstoß', knockback: 'Rückstoß', protect: 'Schutz', shield: 'Schild', heal: 'Heilung', summon: 'Beschwörung', mark: 'Markierung', dash: 'Vorstoß', leap: 'Sprung', teleport: 'Schattensprung', blink: 'Schattensprung',
  frost: 'Frost', ice: 'Frost', fire: 'Feuer', lightning: 'Blitz', shadow: 'Schatten', arcane: 'Arkan', poison: 'Gift', spirit: 'Geist', soul: 'Seele', magic: 'Magie', physical: 'Körperlich', bleed: 'Blutung', stun: 'Betäubung', root: 'Fessel', slow: 'Verlangsamung', taunt: 'Spott', stealth: 'Unsichtbar', invisible: 'Unsichtbar',
  finisher: 'Abschluss', assassin: 'Meuchler', defense: 'Abwehr', charge: 'Ansturm', rage: 'Raserei', mist: 'Nebel', storm: 'Gewitter', leech: 'Lebensraub', drain: 'Lebensraub',
  projectile: 'Geschoss', melee: 'Nahkampf', ranged: 'Fernkampf', buff: 'Stärkung', debuff: 'Schwächung', curse: 'Fluch', bind: 'Bindung', soulbind: 'Bindung', execute: 'Hinrichtung', crit: 'Kritisch', zone: 'Bodenfläche', channel: 'Kanalisiert', counter: 'Konter', wet: 'Nässe', mobility: 'Bewegung', control: 'Kontrolle', combo: 'Kette', support: 'Unterstützung', energy: 'Energie', chain: 'Kettenwirkung', burst: 'Ausbruch', dot: 'Schaden über Zeit', trap: 'Falle', stagger: 'Taumeln', poise: 'Haltungsbruch',
};
/** Schlagworte in lesbaren Wörtern; interne Kennungen ohne Übersetzung bleiben unsichtbar. */
export const tagWords = (tags: string[]): string[] => [...new Set(tags.map((t) => TAG_WORD[t.toLowerCase()]).filter((x): x is string => !!x))];

/** Offenes zuerst, das am weitesten Fortgeschrittene oben; Erreichtes ans Ende. */
export const sortGoals = <T extends Pick<GoalEntry, 'done' | 'progress' | 'target'>>(l: T[]): T[] => l.map((g, i) => ({ g, i })).sort((a, b) => +a.g.done - +b.g.done || (a.g.done ? 0 : b.g.progress / b.g.target - a.g.progress / a.g.target) || a.i - b.i).map((x) => x.g);
