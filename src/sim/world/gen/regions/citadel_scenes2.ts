/** Szenen der Zitadelle. Leitmotiv: alles gibt es zweimal, aber eines von beiden hat nicht gehalten. Vorn (+z) liegt die Raummitte. */
import { GROUND } from '../canvas';
import type { Stage } from '../stage';
import { druse, pair } from './citadel_scenes';

const G = GROUND, DARK = { light: false } as const, FLAT = { collide: 0 } as const;
/** gebauter Grund unter einer Szene, mit ausgebrochenem Rand */
const slab = (s: Stage, r: number, lx = 0, lz = -0.6) => { s.paint(r, G.stone, 1.4, lx, lz); s.paint(r * 0.6, G.tile, 0.9, lx, lz); };
/** kurzer Riss quer durch die Szene */
const crack = (s: Stage, lx: number, lz: number, len = 2.6) => { const k = (s.rng.chance(0.5) ? 1 : -1); s.c.paintPath([s.w(lx - k * len, lz - 0.9), s.w(lx - k * len * 0.3, lz + 0.4), s.w(lx + k * len * 0.35, lz - 0.3), s.w(lx + k * len, lz + 0.8)], 0.6, G.corrupted); };

/** Zwei Throne, von Dienern gebaut, die niemand gerufen hat: Einer steht leer, einer wurde zerschlagen. */
export const thrones = (s: Stage) => {
  slab(s, 5.2, 0, -1); s.put('altar', -1.8, -1.7, 0, { scale: 1.1 }); s.put('altar', 2.1, -1.3, 0.3); s.put('obelisk', -1.9, -3.3, 0, { scale: 1.3 }); s.put('pillar_broken', 2.2, -3.1, 0.5); s.put('banner', -3.7, -2.7, 0.2); s.put('banner_torn', 3.8, -2.3, -0.4);
  s.put('stairs', -1.8, 0.2); s.put('rubble', 2.4, 0.3, 0.6, FLAT); s.put('rubble', 3.5, -0.8, 1.7, { ...FLAT, scale: 0.7 }); s.put('candles', -0.6, -2.3, 0, DARK); s.put('brazier', -4.1, -0.4); s.put('brazier', 4.3, 0.3, 0, { ...DARK, scale: 0.9 });
};
/** Zwei Särge, an ihren Häuptern die Gestalten der Schlafenden; einer liegt offen. */
export const sleepers = (s: Stage) => {
  slab(s, 3.8); s.put('coffin', -1.3, -0.6, 0.05); s.put('coffin', 1.5, -0.4, -0.22, { variant: 2 }); pair(s, 'statue', 1.35, -2.4); s.put('candles', -2.6, 0.2); s.put('candles', -0.2, -1.6, 0, DARK); s.put('urn', 0.1, 0.4); s.put('urn', 2.9, -1.6); s.put('rubble', 2.6, 0.7, 2, { ...FLAT, scale: 0.7 });
};
/** Zwei Gestalten strecken über einem Riss die Hände nacheinander aus. */
export const reaching = (s: Stage) => {
  crack(s, 0, -1.2, 3); s.put('statue', -2.5, -1.7, Math.PI / 2 - 0.15); s.put('statue', 2.2, -1.1, -Math.PI / 2 - 0.1, { scale: 0.92 }); s.put('rift', 0, -1.4, 0, { scale: 0.9 }); s.put('rubble', -1.7, -3.1, 0, FLAT); s.put('candles', -1.3, 0.4, 0, DARK); s.put('pillar_broken', 4, -2.3, 0.4); s.put('rubble', 3.1, 0.3, 1, { ...FLAT, scale: 0.6 });
};
/** Dieselbe Gestalt zweimal: einmal heil, einmal gestürzt */
export const image = (s: Stage) => {
  slab(s, 3.2); s.put('statue', -1.7, -1.9, 0.05, { scale: 1.1 }); s.put('statue_broken', 1.9, -1.5, -0.4); s.put('rubble', 3, -0.4, 0.4, FLAT); s.put('rubble', 1.4, 0, 1, { ...FLAT, scale: 0.7 }); s.put('candles', -1.6, -0.4); s.put('urn', -2.9, -1.3);
};
/** Zwei Steine, die dasselbe bezeugen; einer hat sich geneigt */
export const monoliths = (s: Stage) => {
  crack(s, 0.4, -0.6, 2.4); s.put('monolith', -1.6, -1.5, 0.2, { scale: 1.05 }); s.put('monolith', 1.8, -1.1, -0.45, { scale: 0.8 }); s.put('eclipse_shard', 0.2, -2.3, 0, { scale: 0.8 }); s.put('candles', -0.7, -0.1, 0, DARK); s.put('rune_stone', 3.4, -1.7, -0.6); s.put('rubble', 3, 0, 1, { ...FLAT, scale: 0.7 });
};
/** Schreibpulte der Chronisten, die Rücken an Rücken dasselbe Buch schrieben */
export const scribes = (s: Stage) => {
  slab(s, 3.8); s.put('bookshelf', -2.7, -2, 0.35); s.put('bookshelf', -0.9, -2.5, 0.03); s.put('bookshelf', 1, -2.4, -0.05); s.put('bookshelf', 3, -1.5, -0.7); s.put('table', -1.3, -0.3, Math.PI / 2); s.put('table', 1.2, -0.1, -Math.PI / 2 + 0.3); s.put('candles', -2.4, -0.5); s.put('urn', 0, -0.9); s.put('rubble', 2.6, 0.7, 1, { ...FLAT, scale: 0.7 });
};
/** Käfige zwischen Kettenpfeilern: was hier saß, hat sich herausgelöst */
export const prison = (s: Stage) => {
  s.paint(3.4, G.ash, 1.6); s.put('cage', -1.6, -1.5, 0.25); s.put('cage', 1.4, -1, -0.5, { scale: 0.9 }); s.put('chain_pillar', -3.6, -2); s.put('chain_pillar', 3.5, -2.3, 0.4, { scale: 0.9 }); s.put('skull_pile', -0.1, -2.7); s.put('bones', 1.2, 0.7, 0.5); s.put('bones', -0.9, 0.4, 2); s.put('crystal_violet', 3.4, -0.2, 0, { scale: 0.6 });
};
/** Ein Riss, an drei Ketten gelegt; die vierte ist gerissen */
export const boundRift = (s: Stage) => {
  crack(s, 0, -1.2, 3.2); s.put('rift', 0, -1.4); s.put('chain_pillar', -2.7, -2.8, 0.6); s.put('chain_pillar', 2.5, -2.6, -0.6); s.put('chain_pillar', -2.9, 0.1, -0.6, { scale: 0.9 }); s.put('rubble', 2.7, 0, 0.4, { scale: 0.9 }); s.put('rune_stone', 1.1, -3.1);
};
/** Ein Tor, dessen Schwelle ins Leere führt */
export const goneGate = (s: Stage) => {
  slab(s, 3.2, 0, -1); s.put('arch_broken', 0, -2.5); s.put('stairs', 0, -1.1); s.put('pillar_broken', -2.7, -1.9); s.put('pillar', 2.9, -2.2); s.put('candles', 1.9, -0.6); s.put('rubble', -1.6, 0.5, 0.7, FLAT); s.put('rubble', -3, -0.4, 2, { ...FLAT, scale: 0.6 });
};
/** Beet aus gewachsenem Licht, sichelförmig */
export const crystalBed = (s: Stage) => {
  crack(s, 0, -1.8, 2.8); druse(s.sub(-0.6, -2.4), 1.6); druse(s.sub(2.3, -1.5, 0.5), 1); s.put('crystal_violet', -2.9, -1.2, 0.8, { ...DARK, scale: 0.7 }); s.put('rune_stone', 0.6, -0.4, 0.3, { scale: 0.8 });
};
/** Beet aus Laternen: Wer das andere Licht nicht wachsen lassen konnte, hat dieses hingestellt. */
export const lanternBed = (s: Stage) => {
  slab(s, 2.8); s.put('brazier', -0.2, -2.2, 0, { scale: 1.1 }); s.put('lantern', -2.2, -1.4, 0.4); s.put('lantern', 1.9, -1.9, 0, DARK); s.put('candles', -1.2, -0.6, 0, DARK); s.put('candles', 1.1, -0.8, 0, DARK); s.put('candles', 2.7, -0.7, 0, DARK); s.put('urn', -3, -2.1); s.put('urn', 0.3, -0.2, 0, { scale: 0.8 });
};
/** Lager früherer Wanderer. Zwei Schlafplätze, zwei Tote, ein Banner. */
export const expedition = (s: Stage) => {
  s.paint(3.6, G.ash, 1.4); s.put('tent', -2.3, -1.2, 0.5, { scale: 0.95 }); s.put('tent', 2.4, -0.8, -0.8, { scale: 0.85 }); s.put('banner_torn', 0.2, -2.5); s.put('weapon_rack', 0.3, -1.4, 0.1); s.put('bones', -0.7, 0.4, 0.3); s.put('bones', 0.5, 0.6, -0.5); s.put('lantern', -0.3, 1.1);
};
/** Letzter Stand: Schildreihe, Waffen, Schädel – mit Blick auf den Riss */
export const lastStand = (s: Stage) => {
  s.paint(3.2, G.ash, 1.5); s.put('rift', 0.3, -2.8); s.put('banner_torn', -2.3, -2.2, 0.3); s.put('banner_torn', 2.7, -1.7, -0.5); s.put('weapon_rack', -2.6, -0.6, 0.7); s.put('weapon_rack', 2.2, -0.2, -1.1); s.put('skull_pile', -0.3, -0.9); s.put('bones', 1.3, -0.6, 0.8); s.put('bones', -1.2, 0.3, 2); s.put('gravestone', -3.8, -1.7, 0.4); s.put('gravestone', 3.8, -0.9, -0.6);
};
/** Dinge aus allen Welten, durch Risse gefallen und hier gestrandet */
export const flotsam = (s: Stage) => {
  s.paint(3.4, G.ash, 1.5); s.put('cart', -1.7, -1.5, 0.9); s.put('statue_broken', 1.6, -2.1, 0.5); s.put('tree_dead', 3.3, -1.1); s.put('gravestone', -3.3, -0.4, 0.4); s.put('barrel', 0.2, -2.6); s.put('crate', -0.1, -0.6, 0.6); s.put('stump', 2.5, 0.3); s.put('coral', -3, -2.2, 0, { scale: 0.8 }); s.put('lantern', 0.7, 0.6);
};
/** Reliquienwand: gleiche Urnen, eine fehlt */
export const reliquary = (s: Stage) => {
  slab(s, 3.4); [-2.5, -1.6, -0.8, 0.7, 2.4].forEach((x, i) => s.put('urn', x, -2.7 + Math.abs(x) * 0.2, i)); s.put('pillar', -3.4, -1.8); s.put('pillar_broken', 3.5, -1.5); s.put('candles', -1.1, -1.6); s.put('candles', 1.3, -1.4, 0, DARK); s.put('rune_stone', 0.1, -1.7);
};
/** Gestalten, die auf niemanden mehr warten; die letzte hat sich umgedreht. */
export const waiting = (s: Stage) => {
  slab(s, 3.6); [-2.8, -1.3, 0.2].forEach((x, i) => s.put(i === 1 ? 'statue_broken' : 'statue', x, -1.9 - i * 0.3, (i - 1) * 0.12)); s.put('statue', 2.4, -1.5, Math.PI - 0.4, { scale: 0.9 }); s.put('candles', -2.1, -0.4); s.put('urn', 1.2, -0.6);
};
