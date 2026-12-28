/**
 * Jagden in der Zitadelle: Selmas Wachtürme über dem Abgrund und Hannos Spiegelflügel.
 * Zeichnen in Bildachsen (rechts, unten): regions/heights_kit. Löcher liegen am Rand: In der Mitte wird gejagt.
 */
import { bare, box, deck, disc, hang, join, minus, ngon, wedge, type Bit, type Deck } from '../heights_kit';
import { G, SOLID, lake, type HuntLook } from './kit';

const DARK = { light: false } as const, TALL = { tall: true } as const;
const lookout: Bit[] = [['weapon_rack', 0, 0], ['crate', -2, 0.3, 0.3], ['barrel', 2, 0.2]];
/** Schanzkörbe: Deckung, hinter der Selma steht */
const gabions: Bit[] = [['urn', -1.4, 0, 0, 1.3], ['urn', 0, -0.3, 0, 1.3], ['urn', 1.4, 0, 0, 1.3]];
const wardrobe: Bit[] = [['cloth_line', 0, 0, 0, 0.9, undefined, TALL], ['crate', -2.8, 0.4, 0.4], ['easel', 2.8, 0.3, -0.2]];
const dust: HuntLook['crumbs'] = [[['rubble', 'rubble', 'bones'], 0.24, [0.35, 0.7], [G.ash, G.stone]]];
/** Turmplatte: Ring aus hellen Platten, Mauerkrone hinten, vorn offen */
const tower = (d: Deck, r: number) => { d.on(G.tile, minus(disc(r * 0.8), disc(r * 0.62))); };
const crown = (d: Deck, r: number, n = 3) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * r * 0.62; d.put('wall_ruin', x, -r * 0.8, 0, { ...TALL, scale: 0.8, variant: i % 2 }); } };
/** Spiegelbild: links echt, rechts dasselbe noch einmal, nur nicht ganz so echt */
const twin = (d: Deck, real: Bit, fake: Bit = real) => { const put = ([k, x, z, t = 0, s = 1, v, o]: Bit, side: number) => d.put(k, side * x, z, side * t, { scale: s, ...(v === undefined ? {} : { variant: v }), ...o }); put(real, -1); put(fake, 1); };
const halves = (d: Deck, w: number, h: number) => { d.on(G.corrupted, box(w / 2, h, w / 2, 0)); d.on(G.moss, box(1.5, h)); };

export const CITADEL: Record<string, HuntLook> = {
  // ------------------------------------------------------------ Selma: runde Turmplatten, dazwischen Wehrgänge ohne Geländer, ringsum nichts als Leere
  watcher: {
    base: SOLID.void, floor: G.stone, way: { half: 3.2, ground: G.stone, rough: 0.1, trail: G.tile }, mottle: [[G.stone, G.ash, 6, 0.72]],
    land(c, p, at) { lake(c, at(106, 130), 14, SOLID.cliff, 3); lake(c, at(20, 66), 12, SOLID.cliff, 3); void p; }, shape: { _: bare },
    rooms: {
      S: deck('Der untere Turm', { form: disc(10), ground: G.stone, floor(d) { tower(d, 10); d.gap(disc(2, -5.6, 3.6), SOLID.void, 0.3); }, dress(d) { d.put('stairs', 0, -6.8, 0, { ...TALL, scale: 1.3, collide: 1.4 }); d.set(-5.4, -4.6, 0.5, ...lookout); d.put('brazier', 5.4, -4.6); } }),
      // Schanzkörbe versperren den geraden Weg: Hier lernt man, im Zickzack zu laufen
      A: deck('Platz des Spähers', { form: box(12.4, 10, 0, 0, 0, 4), ground: G.stone, floor(d) { d.on(G.tile, box(4, 9)); d.gap(disc(2, -7.4, 5), SOLID.void, 0.3); }, dress(d) { d.put('statue', 0, -8, 0, { ...TALL, scale: 1.6 }); d.set(-5.4, -1.4, 0.3, ...gabions); d.set(6, -3.4, -0.3, ...gabions); d.put('chain_pillar', 8.6, -6, -0.6, TALL); d.put('banner', -3.4, -8.4); d.put('banner', 3.4, -8.4); } }),
      B: deck('Der Bolzenturm', { form: disc(10.4), ground: G.stone, floor(d) { tower(d, 10.4); d.gap(disc(2, 6, 4), SOLID.void, 0.3); }, dress(d) { crown(d, 10.4); d.put('drop_hammer', 6.4, -4.8, -0.6, { ...TALL }); d.set(-5.6, -4.4, 0.6, ...lookout); d.put('obelisk', 0, -5.8, 0, TALL); } }),
      C: deck('Selmas Quartier', { form: ngon(8, 13.6, 0.39), ground: G.stone, floor(d) { d.on(G.wood, box(8, 4, 0, -5)); d.on(G.moss, disc(4.6, 0, 1)); d.gap(disc(2.1, 1, 9), SOLID.void, 0.3); }, dress(d) { d.put('tower_ruin', 0, -10, 0, { ...TALL, scale: 0.85 }); d.put('bunk', -5.6, -7, 0.2, TALL); d.put('table', -2.6, -5.8, 0.1); d.put('candles', -1.2, -6); d.put('archive_shelf', 4.4, -7.4, -0.1, TALL); d.put('weapon_rack', 7.4, -5.4, -0.6); d.put('banner', 2.4, -8.2); d.set(8.6, 3.4, -1.9, ...gabions); d.put('brazier', -9.6, -1.4); } }),
      D: deck('Der Wehrgang im Wind', { form: join(box(11, 6.4, 0, 0, 0, 1), disc(8.4)), ground: G.stone, floor(d) { d.on(G.tile, box(11, 1.4)); d.gap(disc(2, 4.4, 5.4), SOLID.void, 0.3); }, dress(d) { d.put('banner_torn', -3.6, -6, 0, { ...TALL, scale: 1.2 }); d.put('chain_pillar', 0, -7, 0, { ...TALL, scale: 1.4 }); d.put('banner_torn', 3.6, -6, 0, { ...TALL, scale: 1.2 }); d.set(-5.8, 2.6, 2.6, ...gabions); d.put('rubble', 8, -3); } }),
      E: deck('Der letzte Turm', { form: disc(15), ground: G.stone, floor(d) { tower(d, 15); d.on(G.tile, disc(3.4)); for (const a of [-1.2, 0, 1.2]) d.gap(wedge(10.4, 13, a, 0.17), SOLID.void, 0.3); }, dress(d) { d.put('tower_ruin', -3, -11, 0.1, { ...TALL, scale: 1.1 }); crown(d, 14, 3); for (const [x, z, t] of [[-7, -4, 0.7], [6.6, -5, -0.6], [0, 7, 3.1]] as const) d.set(x, z, t, ...gabions); d.put('brazier', -11, -1.4); d.put('brazier', 11.4, -1.4, 0, DARK); d.put('pillar_broken', 9.4, -8, 0.4); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('bridge_rail', side * (half + 0.2), 0, 1.57, { inSolid: true }); else if (side > 0) s.put('lantern', half - 0.2, 0, 0, { light: false }); },
    rims: [[SOLID.wall, ['banner_torn', 'rubble'], 0.12], [SOLID.cliff, ['rock'], 0.3]], crumbs: dust,
  },
  // ------------------------------------------------------------ Hanno: zwei gleiche Flügel; was links steht, steht auch rechts, nur nicht ganz so echt
  twins: {
    base: SOLID.wall, floor: G.tile, way: { half: 3.4, ground: G.tile, rough: 0, trail: G.stone }, mottle: [[G.tile, G.corrupted, 6, 0.8]],
    land(c, p, at) { hang(c, p, SOLID.wall); lake(c, at(83, 92), 24, SOLID.void, 1); }, shape: { _: bare },
    rooms: {
      S: deck('Hannos Kostümkammer', { form: box(10, 8, 0, 0, 0, 1), ground: G.wood, floor(d) { d.on(G.moss, box(5.4, 3.4)); d.gap(box(1.9, 1.8, 5.8, 3.6), SOLID.void, 0.2); }, dress(d) { d.set(-3.4, -5.8, 0, ...wardrobe); d.put('statue', 6, -5, -0.3, { ...TALL, scale: 1.3 }); d.put('blind_mirror', -7.8, -1.4, 1.1, TALL); d.put('candles', 7.6, -2.4); } }),
      A: deck('Saal der Boten', { form: box(13, 10, 0, 0, 0, 2), ground: G.tile, floor(d) { halves(d, 13, 10); d.gap(box(2, 1.8, 7.4, 5.6), SOLID.void, 0.3); d.on(G.stone, box(2, 1.8, -7.4, 5.6)); }, dress(d) { twin(d, ['statue_giant', 6, -7.6, 0.2, 0.8, 0, TALL], ['statue_giant', 6, -7.6, 0.2, 0.8, 1, TALL]); twin(d, ['pillar', 10, -5.4, 0, 1.2, undefined, TALL], ['pillar_broken', 10, -5.4, 0, 1.2, undefined, TALL]); d.put('blind_mirror', 0, -8, 0, { ...TALL, scale: 1.4 }); twin(d, ['candles', 2.4, -7.6], ['candles', 2.4, -7.6, 0, 1, undefined, DARK]); } }),
      B: deck('Der linke Gang', { form: box(10.6, 8, 0, 0, 0, 1), ground: G.tile, floor(d) { d.on(G.moss, box(10, 1.6, 0, 0.4)); d.on(G.shallow, box(1.9, 1.6, -5, 4.6)); }, dress(d) { for (const [x, v] of [[-5.4, 0], [0, 0], [5.4, 0]] as const) d.put('blind_mirror', x, -6.2, 0, { ...TALL, scale: 1.2, variant: v }); d.put('pillar', -2.7, -6.4, 0, TALL); d.put('pillar', 2.7, -6.4, 0, TALL); d.put('candles', 8.4, -4); } }),
      C: deck('Hannos Ankleidezimmer', { form: ngon(8, 13.6, 0.39), ground: G.wood, floor(d) { d.on(G.moss, disc(5.4)); d.gap(box(2, 1.8, 0, 8.4), SOLID.void, 0.3); }, dress(d) { for (const [x, z, t] of [[-3.4, -9, 0.15], [0, -9.6, 0], [3.4, -9, -0.15]] as const) d.put('blind_mirror', x, z, t, { ...TALL, scale: 1.5 }); d.set(8, -5, -0.7, ...wardrobe); d.put('table', 0, -7, 0); d.put('candles', 1.7, -7); d.put('statue', -10, -1.6, 1, { ...TALL, scale: 1.2 }); d.put('statue', 10.4, 1, -1.3, { scale: 1.2, variant: 1 }); d.put('garden_bench', -7, 6, 2.4); } }),
      // Derselbe Gang noch einmal: Die Spiegel sind blind, und wo links das Wasserbecken glänzt, fehlt der Boden
      D: deck('Der rechte Gang', { form: box(10.6, 8, 0, 0, 0, 1), ground: G.corrupted, floor(d) { d.on(G.moss, box(10, 1.6, 0, 0.4)); d.gap(box(1.9, 1.8, 5, 4.6), SOLID.void, 0.3); }, dress(d) { for (const x of [-5.4, 0, 5.4]) d.put('blind_mirror', x, -6.2, 0, { ...TALL, scale: 1.2, variant: 1 }); d.put('pillar_broken', -2.7, -6.4, 0, TALL); d.put('pillar', 2.7, -6.4, 0, TALL); d.put('crystal_violet', 8.4, -4, 0.4, { scale: 0.9 }); } }),
      E: deck('Der Spiegelsaal', { form: ngon(12, 15.4), ground: G.tile, floor(d) { halves(d, 15, 15); d.on(G.stone, minus(disc(8.6), disc(7.2))); d.on(G.tile, disc(3)); d.gap(wedge(10, 13, 1, 0.17), SOLID.void, 0.3); d.gap(wedge(10, 13, -1, 0.17), SOLID.void, 0.3); }, dress(d) { d.arc(['blind_mirror', 'pillar'], 11, 13, 1.75, 4.53, { ...TALL, scale: 1.25 }); d.arc('blind_mirror', 4, 8.6, 2.3, 3.98, { ...TALL, scale: 1.1 }); twin(d, ['candles', 5, -9.4], ['crystal_violet', 5, -9.4, 0, 0.9]); } }),
    },
    wayside(s, _l, i, side, half) { s.put(i % 2 ? 'pillar' : 'candles', side * (half - 0.4), 0, 0, i % 2 ? { scale: 0.9 } : { light: false }); },
    rims: [[SOLID.wall, ['banner'], 0.08], [SOLID.void, ['rubble'], 0.12]], crumbs: dust,
  },
};
