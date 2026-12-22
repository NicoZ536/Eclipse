/** Wiederverwendbare kleine Szenen. Jede erzählt etwas: Wer war hier, was ist geschehen? Vorn (+z) liegt die Raummitte. */
import type { PropKind } from '../../../contracts/ids';
import { GROUND } from './canvas';
import type { Stage } from './stage';

export const campsite = (s: Stage) => {
  s.paint(3.6, GROUND.dirt); s.put('campfire', 0, 0.4); s.put('tent', -3, -1.8, 0.7); s.put('tent', 2.9, -2, -0.6); s.put('log', -1.9, 1.6, 1.1); s.put('log', 2.1, 1.5, -1); s.put('crate', 0.3, -3); s.put('barrel', 1.2, -3.3); s.put('weapon_rack', -0.9, -3.4);
};
/** Lager, dessen Feuer niemand mehr schürt */
export const deadCamp = (s: Stage) => {
  s.paint(3, GROUND.dirt); s.put('tent', -1.6, -1.6, 0.4); s.put('bones', 0.8, 0.6, 1); s.put('crate', 1.8, -1.9, 0.4); s.put('barrel', 2.7, -1.2); s.put('log', 1.6, 1.4, 1.4); s.put('banner_torn', -3.2, -2, 0.2); s.put('skull_pile', 0.2, -2.8);
};
export const graves = (s: Stage) => {
  s.paint(4, GROUND.dirt, 1.8);
  for (let r = 0; r < 2; r++) for (let i = -2; i <= 2; i++) if (s.rng.chance(0.86)) s.put('gravestone', i * 1.7 + s.rng.range(-0.15, 0.15), -r * 2.3 - 0.3, s.rng.range(-0.15, 0.15));
  s.put('candles', -1.7, 0.7); s.put('candles', 1.6, 0.6); s.put('coffin', 3.8, 1, 1.2);
  for (let i = -3; i <= 3; i++) s.put('fence', i * 1.5, -4.4, 0);
};
export const crypt = (s: Stage) => {
  s.paint(3.6, GROUND.stone, 0.6); s.put('altar', 0, -2.4); s.put('coffin', -2.4, -0.6, 0.1); s.put('coffin', 2.4, -0.6, -0.1); s.put('candles', -1, -1.4); s.put('candles', 1, -1.4); s.put('pillar_broken', -3.8, -2.6); s.put('pillar_broken', 3.8, -2.6); s.put('urn', -1.4, -3); s.put('urn', 1.5, -3.1);
};
export const ritual = (s: Stage) => {
  s.paint(3.2, GROUND.corrupted, 0.8); s.ring('candles', 7, 2.7); s.put('altar', 0, -0.2); s.put('skull_pile', -1.5, -1.2); s.put('skull_pile', 1.6, -1); s.put('rune_stone', -3.4, -2.2, 0.4); s.put('rune_stone', 3.4, -2.2, -0.4);
};
export const battlefield = (s: Stage) => {
  s.paint(3.4, GROUND.dirt, 1.8); s.put('banner_torn', 0, -2.2); s.put('weapon_rack', 2.3, -1.9, -0.3); s.put('bones', -1.3, 0.5); s.put('bones', 1.1, 0.9); s.put('bones', -2.4, -1.4); s.put('skull_pile', -0.8, -1.5); s.put('cart', -3.6, -2.3, 0.8);
};
export const wreck = (s: Stage) => {
  s.paint(3, GROUND.dirt); s.put('cart', 0, -1, 0.5); s.put('crate', 1.8, -0.4, 0.3); s.put('crate', 2.4, -1.4, 0.8); s.put('barrel', -1.9, 0); s.put('barrel', -2.3, -1.1); s.put('crate', 0.6, 1.3, 1.2, { collide: 0 }); s.put('bones', -0.9, 1.6);
};
export const well = (s: Stage) => { s.paint(2.6, GROUND.stone); s.put('well', 0, -0.6); s.put('barrel', 1.9, -1); s.put('lantern', -1.8, -0.8); s.put('fern', -1.4, -2.2); s.put('fern', 1.2, -2.4); };
export const hamlet = (s: Stage) => {
  s.paint(4, GROUND.dirt, 1.5); s.put('house_ruin', 0, -2.4, 0); s.put('fence', -3.8, 0.6, 1.2); s.put('fence', -4.2, -0.8, 1.3); s.put('barrel', 2.9, 0.4); s.put('crate', 3.5, -0.5, 0.4); s.put('cart', -3.4, 2, 0.4); s.put('lantern', 2.3, 1.4);
};
export const circle = (kind: PropKind, n: number, r: number) => (s: Stage) => { s.paint(r + 0.8, GROUND.moss, 1); s.ring(kind, n, r); };
export const library = (s: Stage) => {
  s.paint(3.8, GROUND.tile, 0.4); for (const i of [-2, -0.7, 0.7, 2]) s.put('bookshelf', i * 1.5, -2.8, 0); s.put('table', -0.2, -0.4, 0.2); s.put('candles', 1.4, -0.7); s.put('rubble', 2.9, -0.8); s.put('urn', -2.4, -1.2);
};
export const garrison = (s: Stage) => {
  s.paint(3.6, GROUND.dirt, 0.6); s.put('tent', -2.6, -2, 0.3); s.put('weapon_rack', 0, -2.6); s.put('weapon_rack', 1.8, -2.6); s.put('crate', 3.2, -1.8); s.put('crate', 3.3, -0.7, 0.4); s.put('brazier', 0.6, 0); s.put('banner', -0.9, -3.1); s.put('table', -2.3, 0.7, 0.4);
};
export const market = (s: Stage) => {
  s.paint(3.6, GROUND.stone, 0.6); s.put('table', -1.8, -1.6); s.put('table', 1.6, -1.6); s.put('crate', -3.2, -2); s.put('barrel', 3, -2.1); s.put('barrel', 3.5, -1.2); s.put('banner_torn', 0, -2.7); s.put('urn', -0.7, -1.9); s.put('urn', 0.4, -2.2); s.put('cart', -3.4, 0.6, 1);
};
export const cages = (s: Stage) => { s.paint(3.2, GROUND.dirt); s.put('cage', -2.3, -1.6, 0.3); s.put('cage', 0, -2.3); s.put('cage', 2.3, -1.6, -0.3); s.put('bones', -1.1, 0.1); s.put('torch', -3.6, -0.8); s.put('torch', 3.6, -0.8); s.put('skull_pile', 1.3, -0.4); };
export const colonnade = (s: Stage) => { s.paint(4.4, GROUND.tile, 0.5); for (const i of [-1.5, -0.5, 0.5, 1.5]) { s.put(s.rng.chance(0.55) ? 'pillar' : 'pillar_broken', i * 2.6, -2.4); } s.put('statue_broken', 0, -3.4); s.put('rubble', -2.6, -0.6); s.put('brazier', 1.4, -1.2); };
export const statueNook = (s: Stage) => { s.paint(2.8, GROUND.tile, 0.4); s.put('statue', 0, -1.7); s.put('brazier', -2, -0.6); s.put('brazier', 2, -0.6); s.put('urn', -1.1, -2.7); s.put('urn', 1.2, -2.6); };
export const hunterBlind = (s: Stage) => { s.put('log', 0, -0.6, 1.57); s.put('stump', -1.9, 0); s.put('weapon_rack', 1.9, -1.4, -0.4); s.put('lantern', 0.9, -1.9); s.put('bones', -1, 1); s.put('bush', -2.5, -1.8); s.put('bush', 2.8, -2.4); };
export const loggers = (s: Stage) => { s.paint(4, GROUND.dirt, 1.8); s.put('stump', -2.8, 0.4); s.put('stump', 1.5, 0.9); s.put('stump', 3, -1.2); s.put('log', -1.2, -1.5, 1.57); s.put('log', -1.1, -2.7, 1.6); s.put('cart', 1.7, -2.9, 1.1); s.put('stump', -3.6, -2.3); s.put('lantern', 0.4, -0.4); };
export const giantTree = (s: Stage) => { s.paint(4.4, GROUND.moss, 1.6); s.put('tree_giant', 0, -0.6); s.ring('roots', 6, 3); s.ring('mushroom_glow', 5, 3.7, { from: -1.6, to: 1.6 }); s.put('fern', -2.6, 2); s.put('fern', 2.8, 1.8); };
export const deadfall = (s: Stage) => { s.put('log', 0, -0.5, 1.2); s.put('roots', -1.8, -0.2); s.put('mushroom_glow', 1.3, 0.3); s.put('fern', 1.9, -1.3); s.put('fern', -0.9, 1.1); s.put('rock', -2.6, -1.4); };
export const rocks = (s: Stage) => { s.put('rock_large', 0, -1.2); s.put('rock', 1.9, -0.6); s.put('rock', -1.9, -0.9); s.put('fern', 1, 0.4); s.put('fern', -1.1, 0.5); };
export const shrineNook = (s: Stage) => { s.paint(2.6, GROUND.stone, 0.6); s.put('candles', -1.4, 0.4); s.put('candles', 1.4, 0.4); s.put('rune_stone', -2.2, -1.4, 0.4); s.put('rune_stone', 2.2, -1.4, -0.4); };
export const bellows = (s: Stage) => { s.paint(4, GROUND.ember, 1); s.put('forge_ruin', 0, -2); s.put('crate', 3, -0.6); s.put('barrel', 3.4, 0.5); s.put('weapon_rack', -3.1, -0.6, 0.6); s.put('chain_pillar', -3.6, -2.8); s.put('rubble', 1.4, 0.8); };
export const ribcage = (s: Stage) => { s.paint(4, GROUND.ash, 1.5); s.put('giant_ribs', 0, -1.6, 0, { scale: 1.2 }); s.put('skull_pile', -2.2, 0.4); s.put('bones', 1.6, 0.7); s.put('bones', 2.6, -0.8); };
export const ashGraves = (s: Stage) => { s.paint(3.6, GROUND.ash, 1.2); for (let i = -2; i <= 2; i++) { s.put('urn', i * 1.5, -0.3 - Math.abs(i) * 0.3); s.put('obsidian', i * 1.7, -2.2, s.rng.range(-0.3, 0.3), { scale: 0.8 }); } s.put('banner_torn', 0, -3.3); s.put('candles', 0.7, 0.6); };
export const voidGarden = (s: Stage) => { s.paint(3.2, GROUND.corrupted, 1); s.put('eclipse_shard', 0, -1.6); s.put('crystal_violet', -1.8, -0.7); s.put('crystal_violet', 1.9, -0.9); s.put('rubble', -2.8, -2); s.put('rune_stone', 2.9, -2.3, -0.4); };
export const chainedMonolith = (s: Stage) => { s.paint(3.6, GROUND.corrupted, 0.8); s.put('monolith', 0, -1.5); s.put('chain_pillar', -3, -0.7); s.put('chain_pillar', 3, -0.7); s.put('candles', -1.1, 0.5); s.put('candles', 1.1, 0.5); };
export const reefAltar = (s: Stage) => { s.paint(3.4, GROUND.moss, 1); s.put('altar', 0, -1.4); s.put('coral', -2.1, -1.3); s.put('coral', 2.2, -1.5); s.put('coral', -3, 0.2, 0, { scale: 0.7 }); s.put('crystal_blue', 1.3, -2.7); s.put('urn', -1.2, -2.5); s.put('candles', 0.9, -0.2); };
export const sunkenBoats = (s: Stage) => { s.put('cart', -1.6, -1, 0.6, { variant: 2 }); s.put('crate', 0.8, -1.6, 0.3); s.put('barrel', 1.8, -0.8); s.put('barrel', 2.4, -1.8); s.put('reeds', -3, -0.4); s.put('reeds', -2.8, -1.9); s.put('reeds', 3.3, -0.6); s.put('bones', 0.5, 0.7); };
