import { FORMS, type FormId, type V3 } from '../../../pack/shape/objects';

/** Was die Benennung über ein Stück wissen muss */
export interface Look { surf: number; move: number; glow: boolean; min: V3; max: V3 }
/** Oberflächenarten nach SURF und Bewegungen nach MOVE, in Alltagswörtern */
const STUFF: Record<number, [string, string, string, string]> = { 1: ['Steinplatte', 'Steinsäule', 'Steinblock', 'Stein'], 2: ['Brett', 'Holzstange', 'Holzblock', 'Holz'], 3: ['Belag', 'Halm', 'Polster', 'Belag'], 4: ['Metallplatte', 'Metallstange', 'Metallteil', 'Metall'], 5: ['Stoffbahn', 'Stoffband', 'Stoffballen', 'Stoff'], 6: ['Rauch', 'Rauch', 'Rauch', 'Rauch'], 0: ['Platte', 'Stange', 'Körper', 'Glattes'] };
/** Material eines Stücks, für Gruppen */ export const stuffName = (l: Pick<Look, 'surf' | 'move' | 'glow'>): string => (l.move === 1 ? 'Flamme' : l.move === 8 ? 'Rauch' : l.move === 9 || l.move === 10 ? 'Funken' : l.glow ? 'Leuchtendes' : l.surf > 3.1 && l.surf < 3.9 ? 'Laub' : STUFF[Math.round(l.surf)]?.[3] ?? 'Teile');
/** Name eines Stücks aus Stoff, Gestalt und Lage im Ganzen */
export function pieceName(l: Look, whole: { min: V3; max: V3 }): string {
  const s = l.max.map((x, k) => x - l.min[k]!) as V3, [a, b, c] = [...s].sort((x, y) => x - y) as V3, form = c > b * 2.6 ? 1 : a < b * 0.32 ? 0 : 2, base = l.move === 1 ? 'Flamme' : l.move === 8 ? 'Rauch' : l.move === 9 || l.move === 10 ? 'Funken' : l.glow ? 'Leuchtendes Teil' : l.surf > 3.1 && l.surf < 3.9 ? 'Laub' : (STUFF[Math.round(l.surf)] ?? STUFF[0]!)[form];
  const W = whole.max.map((x, k) => Math.max(1e-4, x - whole.min[k]!)) as V3, at = [0, 1, 2].map((k) => ((l.min[k]! + l.max[k]!) / 2 - whole.min[k]!) / W[k]!) as V3, words = [s[1] > W[1] * 0.6 ? '' : at[1] > 0.7 ? 'oben' : at[1] < 0.3 ? 'unten' : '', s[0] > W[0] * 0.6 ? '' : at[0] > 0.68 ? 'rechts' : at[0] < 0.32 ? 'links' : '', s[2] > W[2] * 0.6 ? '' : at[2] > 0.72 ? 'vorn' : at[2] < 0.28 ? 'hinten' : ''].filter(Boolean); return [base, ...words.slice(0, 2)].join(' ');
}
/** Hängt Nummern an, wo Namen doppelt sind */
export function numbered(names: readonly string[], taken: readonly string[] = []): string[] {
  const many = new Map<string, number>(); for (const n of names) many.set(n, (many.get(n) ?? 0) + 1); const used = new Set(taken), at = new Map<string, number>(); return names.map((n) => { if (many.get(n) === 1 && !used.has(n)) { used.add(n); return n; } let i = at.get(n) ?? 1; while (used.has(`${n} ${i}`)) i++; at.set(n, i + 1); used.add(`${n} ${i}`); return `${n} ${i}`; });
}
export const formName = (id: string): string => FORMS[id as FormId] ?? id;
