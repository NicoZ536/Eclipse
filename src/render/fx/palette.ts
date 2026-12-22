import type { Element } from '../../contracts/ids';
import type { SolidShape } from './types';
/** Farben je Element: Kern, Hauptfarbe, Ausklang. */
export const ELEM: Record<Element, { core: string; main: string; dark: string }> = {
  physical: { core: '#fff4dc', main: '#ffd08a', dark: '#8a6a4a' }, fire: { core: '#ffd36a', main: '#ff6a14', dark: '#5a2a10' }, ice: { core: '#f0fcff', main: '#6fcbff', dark: '#1c4a86' }, lightning: { core: '#ffffff', main: '#8fb8ff', dark: '#3a3fc0' },
  shadow: { core: '#e8b8ff', main: '#8a35e8', dark: '#1a0630' }, arcane: { core: '#f0e4ff', main: '#5a7dff', dark: '#2a1a80' }, poison: { core: '#e8ffb0', main: '#7ed63a', dark: '#1c4a10' }, spirit: { core: '#e8fff6', main: '#3fe8b4', dark: '#0c4a48' },
};
/** Gemeinsame Druckfarben der Effekte: Staub, Rauch, Tusche, Stein, Gold, Finsternis. `warn` und `foe` gehören allein gegnerischen Angriffen. */
export const TINT = { dust: '#b8aa8e', dustLo: '#6c6250', smoke: '#4a4650', smokeLo: '#1c1a24', ink: '#0d0b18', stone: '#9a94a0', gold: '#ffc64a', goldLo: '#a0561a', blood: '#8e1626', warn: '#ff2f14', eclipse: '#a24bff', moon: '#9cc4ff', foe: '#ff8a5c', bone: '#e4d8ba', heal: '#8be05a', soul: '#44e6cf', water: '#9fd8e8' } as const;

/** Stoff je Element: Körper und Farben der fliegenden Brocken (`fly`) und dessen, was aus dem Boden stößt (`grow`) */
export const MATTER: Record<Element, { fly: SolidShape; grow: SolidShape; color: string; lo: string; hdr: number }> = {
  physical: { fly: 'rock', grow: 'slab', color: '#b0a6b4', lo: '#4a4456', hdr: 1 }, fire: { fly: 'rock', grow: 'slab', color: '#7a5648', lo: '#241418', hdr: 1 }, ice: { fly: 'crystal', grow: 'crystal', color: '#b4e4ff', lo: '#2a5a96', hdr: 1.05 }, lightning: { fly: 'splinter', grow: 'spike', color: '#dfeaff', lo: '#3a3fc0', hdr: 1.3 },
  shadow: { fly: 'splinter', grow: 'spike', color: '#4a2080', lo: '#0d0b18', hdr: 1 }, arcane: { fly: 'crystal', grow: 'crystal', color: '#8aa2ff', lo: '#2a1a80', hdr: 1.15 }, poison: { fly: 'drop', grow: 'thorn', color: '#9be04a', lo: '#1c4a10', hdr: 1 }, spirit: { fly: 'splinter', grow: 'claw', color: '#7ff2cc', lo: '#0c4a48', hdr: 1.1 },
};
