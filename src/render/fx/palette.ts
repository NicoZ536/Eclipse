import type { Element } from '../../contracts/ids';
/** Farben je Element: Kern, Hauptfarbe, Ausklang. */
export const ELEM: Record<Element, { core: string; main: string; dark: string }> = {
  physical: { core: '#fff4dc', main: '#ffd9a0', dark: '#8a6a4a' }, fire: { core: '#fff0b0', main: '#ff7a24', dark: '#7a1606' }, ice: { core: '#f0fcff', main: '#7ad4ff', dark: '#1c4a86' }, lightning: { core: '#ffffff', main: '#8fc4ff', dark: '#3a3fc0' },
  shadow: { core: '#e8b8ff', main: '#8a35e8', dark: '#1a0630' }, arcane: { core: '#f0e4ff', main: '#5a7dff', dark: '#2a1a80' }, poison: { core: '#e8ffb0', main: '#7ed63a', dark: '#1c4a10' }, spirit: { core: '#e8fff6', main: '#3fe8b4', dark: '#0c4a48' },
};
