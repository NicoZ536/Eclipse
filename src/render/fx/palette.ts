import type { Element } from '../../contracts/ids';
/** Farben je Element: Kern, Hauptfarbe, Ausklang. */
export const ELEM: Record<Element, { core: string; main: string; dark: string }> = {
  physical: { core: '#fff4dc', main: '#ffd08a', dark: '#8a6a4a' }, fire: { core: '#ffd36a', main: '#ff6a14', dark: '#5a2a10' }, ice: { core: '#f0fcff', main: '#6fcbff', dark: '#1c4a86' }, lightning: { core: '#ffffff', main: '#8fb8ff', dark: '#3a3fc0' },
  shadow: { core: '#e8b8ff', main: '#8a35e8', dark: '#1a0630' }, arcane: { core: '#f0e4ff', main: '#5a7dff', dark: '#2a1a80' }, poison: { core: '#e8ffb0', main: '#7ed63a', dark: '#1c4a10' }, spirit: { core: '#e8fff6', main: '#3fe8b4', dark: '#0c4a48' },
};
/** Gemeinsame Druckfarben der Effekte: Staub, Rauch, Tusche, Stein, Gold, Finsternis. `warn` und `foe` gehören allein gegnerischen Angriffen. */
export const TINT = { dust: '#b8aa8e', dustLo: '#6c6250', smoke: '#4a4650', smokeLo: '#1c1a24', ink: '#0d0b18', stone: '#9a94a0', gold: '#ffc64a', goldLo: '#a0561a', blood: '#8e1626', warn: '#ff2f14', eclipse: '#a24bff', moon: '#9cc4ff', foe: '#ff8a5c', bone: '#e4d8ba', heal: '#8be05a', soul: '#44e6cf', water: '#9fd8e8' } as const;
