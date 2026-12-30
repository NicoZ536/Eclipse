/** Wer trägt wessen Gestalt? Eigene Gegner, Bosse und Bewohner leihen sich Modell, Knochen und Bewegungen einer vorhandenen Figur; Farbe und Größe sind ihre. */
import { figureOf } from '../../data/npcs/book';
import { modelOf } from '../../render/figures';
import { Enemies } from '../../sim/registry';

export interface Costume { /** Figur, deren Modell und Bewegungen sie trägt */ model: string; /** Art, unter der das Spiel ihre Farbe kennt */ kind?: string; scale: number }
export const isOwnFigure = (ref: string): boolean => /^(npc_)?x_/.test(ref);
export function costumeOf(ref: string): Costume {
  if (ref.startsWith('npc_x_')) return { model: `npc_${figureOf(ref.slice(4))}`, scale: 1 };
  const foe = ref.startsWith('x_') ? Enemies.find(ref) : undefined; return foe ? { model: modelOf(ref), kind: ref, scale: foe.scale || 1 } : { model: ref, scale: 1 };
}
