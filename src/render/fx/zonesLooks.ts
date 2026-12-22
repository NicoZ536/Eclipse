/** Zuordnung von Zonen zu ihrer Darstellung: erst bekannte Namen, dann Schlagworte, zuletzt das Element. */
import type { Element } from '../../contracts/ids';
import type { Zone } from '../../contracts/sim';
import type { GroundStyle } from './zonesGround';
import type { Pal } from './zonesGl';

export interface ZoneLook {
  ground: GroundStyle; pal: Pal;
  /** aufrechte Zeichnungen je Quadratmeter Fläche (Höchstzahl begrenzt zones.ts) */ up?: 'flame' | 'wisp' | 'curl' | 'rays'; upN?: number; upSize?: [w: number, h: number]; /** nur am Rand */ upRim?: boolean;
  solid?: 'ice' | 'rock' | 'arrow' | 'jaw' | 'shade'; solidN?: number; dome?: boolean; bolt?: boolean;
  /** Lichtstärke, 0 = keins */ light?: number;
}
const FIRE: ZoneLook = { ground: 'fire', pal: 'fire', up: 'flame', upN: 1.1, upSize: [1, 1.5], light: 15 }, FROST: ZoneLook = { ground: 'frost', pal: 'ice', solid: 'ice', solidN: 0.75, light: 6 }, POISON: ZoneLook = { ground: 'poison', pal: 'poison', light: 4 },
  SHADOW: ZoneLook = { ground: 'shadow', pal: 'shadow', up: 'flame', upN: 0.5, upSize: [0.7, 1.15], light: 6 }, VORTEX: ZoneLook = { ground: 'vortex', pal: 'shadow', light: 10 }, RUNE: ZoneLook = { ground: 'rune', pal: 'arcane', light: 8 }, STORM: ZoneLook = { ground: 'storm', pal: 'lightning', light: 14 },
  SOUL: ZoneLook = { ground: 'soul', pal: 'spirit', up: 'wisp', upN: 0.4, upSize: [0.5, 1.05], light: 7 }, WARD: ZoneLook = { ground: 'ward', pal: 'ward', dome: true, light: 7 }, HEAL: ZoneLook = { ground: 'heal', pal: 'heal', up: 'rays', upN: 0.45, upSize: [1.1, 1.5], light: 8 },
  SMOKE: ZoneLook = { ground: 'smoke', pal: 'smoke', up: 'curl', upN: 0.85, upSize: [2.1, 1.6] }, QUAKE: ZoneLook = { ground: 'quake', pal: 'physical', solid: 'rock', solidN: 0.9 }, WATER: ZoneLook = { ground: 'water', pal: 'water', light: 3 }, PLAIN: ZoneLook = { ground: 'plain', pal: 'physical' };
const ECLIPSE: ZoneLook = { ground: 'rune', pal: 'eclipse', light: 12 }, VOID: ZoneLook = { ground: 'void', pal: 'eclipse' };

const NAMED: Record<string, ZoneLook> = {
  fire_pool: FIRE, fire_burst: { ...FIRE, light: 26 }, volatile: { ...FIRE, light: 34 }, frost_field: FROST, ice_burst: { ...FROST, solidN: 1.4 }, poison_pool: POISON, shadow_pool: SHADOW, void_rift: VORTEX,
  rift: { ...SHADOW, up: undefined, solid: 'shade', solidN: 1.2, light: 14 }, hex: { ...RUNE, pal: 'shadow', light: 14 }, quake: QUAKE, boulder: { ...QUAKE, solidN: 1.1 }, ground_wave: { ...QUAKE, solidN: 0.8 },
  eclipse_wave: { ground: 'wave', pal: 'eclipse', light: 12 }, eclipse_ring: ECLIPSE, eclipse_burst: { ...ECLIPSE, light: 22 }, eclipse_void: VOID, lightning_strike: { ...STORM, bolt: true, light: 40 }, arrow_rain: { ground: 'rain', pal: 'physical', solid: 'arrow', solidN: 1.5 },
  snare: { ground: 'snare', pal: 'gold', solid: 'jaw' }, shadow_snare: { ground: 'snare', pal: 'shadow', solid: 'jaw' }, protect_field: WARD, seal: { ground: 'seal', pal: 'eclipse', light: 5 },
};
const RULES: [RegExp, ZoneLook][] = [
  [/seal/, NAMED.seal!], [/heal|sanct|regen|bless|bloom|grove/, HEAL], [/protect|ward|shield|barrier|dome|aegis|bulwark/, WARD], [/smoke|fog|mist|veil|cloud|haze/, SMOKE], [/vortex|pull|gravity|void_?rift|singularity|black_?hole|maelstrom|suck/, VORTEX],
  [/eclipse/, ECLIPSE], [/meteor|fire|flame|burn|lava|ember|magma|ash|inferno/, FIRE], [/frost|ice|blizzard|snow|freez|glaci/, FROST], [/poison|venom|toxic|acid|plague|spore/, POISON], [/lightning|storm|thunder|shock|static/, STORM],
  [/soul|spirit|ghost|totem|wisp|ancest/, SOUL], [/water|tide|wave|flood|drown|whirl|geyser|bubble/, WATER], [/quake|slam|rock|stone|boulder|crush|crack/, QUAKE], [/arrow|volley|rain/, NAMED.arrow_rain!], [/trap|snare/, NAMED.snare!], [/shadow|dark|curse|hex|night|umbra/, SHADOW], [/arcane|rune|glyph|sigil|circle/, RUNE],
];
const ELEMENT: Record<Element, ZoneLook> = { physical: PLAIN, fire: FIRE, ice: FROST, lightning: STORM, shadow: SHADOW, arcane: RUNE, poison: POISON, spirit: SOUL };
const cache = new Map<string, ZoneLook>();
export function zoneLook(z: Zone): ZoneLook {
  const key = `${z.look}|${z.element}|${z.tags.join()}`; let l = cache.get(key); if (l) return l;
  l = NAMED[z.look] ?? RULES.find(([r]) => r.test(z.look))?.[1];
  if (!l) { const t = z.tags; l = z.progress !== undefined ? NAMED.seal! : t.includes('protect') ? WARD : t.includes('heal') ? HEAL : t.includes('pull') ? VORTEX : t.includes('smoke') ? SMOKE : ELEMENT[z.element] ?? PLAIN; }
  // Ein Sog bleibt an der Spirale erkennbar, Schutz an der Kuppel – in der Farbe des Elements
  if (z.tags.includes('pull') && l.ground !== 'vortex') l = { ...VORTEX, pal: z.element === 'physical' ? 'shadow' : z.element }; else if (z.tags.includes('protect') && !l.dome) l = { ...l, dome: true };
  if (z.element === 'poison' && l.ground === 'rain') l = { ...l, pal: 'poison' }; if (/tide|water|whirl/.test(z.look) && l.ground === 'vortex') l = { ...l, pal: 'water' };
  cache.set(key, l); return l;
}
