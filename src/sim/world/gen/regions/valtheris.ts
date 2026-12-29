/** Valtheris: Ruinenstadt mit Königsstraßen, Gassen, Gericht, Knochenfeld und einem Riss, der bis zum Thron reicht. */
import { exact } from '../../../../core/exact';
import { TAU, dist } from '../../../../core/math';
import { COLLIDE, GROUND, SOLID, sdBox, sdCircle, type MapCanvas, type Pt } from '../canvas';
import { sample, type GenLink, type GenRoom, type Plan } from '../plan';
import { vaultAngle } from '../populate';
import * as S from '../scenes';
import { RoomCtx } from '../stage';
import { focus, gateway, lowFront, scatter } from './shared';
import type { RegionGen, RoomModule } from './types';
import * as V from './valtheris_scenes';
import { Court, QUARTER, REAR, VIOLET } from './valtheris_scenes';
import * as W from './valtheris_scenes2';
import { bends, built, grown, octDist, street, ways } from './valtheris_scenes2';
import { LOOK_OF, carveRoom, drawAt, carveWay, layLook, moduleOf } from './valtheris_draw';
import { LANDMARKS } from '../room';
import { cast, isFree, lamps } from './free_kit';
import { cityPool, crownCity, footOf } from './valtheris_free';
import { lookOf } from './valtheris_looks';

const G = GROUND;
/** Achteck mit gleich langen Seiten */ const OCT = 0.586;
/** An Straßen liegt nur das Haupt der gestürzten Statue am Sockel: lange Trümmer lägen im Weg */ const HEAD_ONLY = { variant: 0 };
/** Fackeln, Banner oder Ranken an den Wänden */
const hang = (h: Court, step: number, margin: number, kinds: ('torch' | 'banner' | 'banner_torn' | 'brazier' | 'pillar' | 'pillar_broken' | 'vines' | 'wall_ruin')[], walls: number[] = REAR) => h.run(step, 0.7, margin, (s, i, k) => { if (!s.rng.chance(0.15)) s.put(kinds[(i + k) % kinds.length]!, s.rng.range(-0.3, 0.3), 0); }, walls);

const fights: RoomModule[] = [
  {
    // Hier schworen die Ritter; ihre Statuen knien noch immer vor dem Schwurstein.
    name: 'Platz der Schwüre', core: 1.7,
    shape: (x) => { new Court(x).octagon(); grown(G.dirt, G.moss, 4)(x); W.plaza(x, 5.8, G.stone); x.mid().paint(2.2, G.moss, 0.8); },
    dress: (x) => {
      const h = new Court(x), r = Math.min(h.hw, h.hd); x.mid(x.rng.range(-0.3, 0.3)).put('obelisk', 0, 0, 0, { scale: 1.2, variant: 2 }); x.mid().ring('candles', 3, 1.8, { from: 0.4, collide: 0 });
      // Der Halbkreis der Ritter ist nur hinten vollzählig
      for (let i = 0; i < 10; i++) { const a = (i + 0.5) * (TAU / 10), back = exact.cos(a - Math.PI * 1.25); if (x.exits.some((e) => exact.cos(e - a) > 0.93) || (back < 0.2 && i % 2)) continue; const s = x.at(a, r - 2.1); s.put(i % 4 === 1 ? 'statue_broken' : 'statue', 0, 0, 0, { scale: back > 0.8 ? 1.35 : 1.1 }); if (back > 0) s.put(i % 2 ? 'brazier' : 'urn', 1.6, 0.2); else s.put('rubble', -1.5, -0.2, 0, { scale: 0.7 }); }
    },
  },
  {
    name: 'Garnison der Nachtwache', shape: grown(G.dirt, G.moss, 2.5),
    dress: (x) => { const h = new Court(x); h.corners(V.watchPost, V.armoury, V.bivouac, V.drill); hang(h, 4.6, 8.5, ['banner', 'torch', 'banner_torn']); },
  },
  {
    name: 'Die Verstummte Bibliothek', shape: (x) => { built(G.wood, G.moss, 2.4)(x); ways(x); },
    dress: (x) => { const h = new Court(x); h.corners(V.stacks, V.readingRoom, V.fallenShelves, W.debris); h.run(2.1, 0.85, 1, (s, i) => { if (i % 6 === 5) s.put('candles', 0, 0.2); else if (!s.rng.chance(0.12)) s.put('bookshelf', 0, 0, s.rng.chance(0.15) ? 0.25 : 0); }, REAR); },
  },
  {
    // Zwischen den Häusern der Weber hängt noch Tuch, das niemand abgenommen hat.
    name: 'Marktgasse der Tuchweber', core: 1.7, shape: (x) => { grown(G.dirt, G.moss, 2)(x); W.plaza(x, 4.8, G.stone); },
    dress: (x) => { const h = new Court(x); x.mid(QUARTER * x.rng.int(0, 3)).put('well', 0, 0, 0, { scale: 1.1 }); for (const k of REAR) W.facadeRow(h, k, -h.half(k), h.half(k)); h.corners(V.clothStall, V.potterStall, V.wineStall, V.strandedCart);
      // Zunftbanner vor den seitlichen Ständen; hinten bleibt der Blick auf die Häuser frei
      for (const [u, v] of [[6.2, -7.4], [7.8, -6], [-7.4, 6.2], [-6, 7.8]] as const) h.at(u, v, QUARTER / 2).put(u > 7 || v > 7 ? 'banner_torn' : 'banner', 0, 0, x.rng.range(-0.1, 0.1), { scale: 0.85 });
      h.run(3.4, 0.9, 8, (s, i) => s.put(i % 3 === 0 ? 'banner_torn' : i % 3 === 1 ? 'crate' : 'barrel', 0, 0), REAR); },
  },
  {
    // Vier Häuserblöcke (vorn nur Grundmauern) lassen nur eine enge Gasse frei; alle Türen sind von außen vermauert, davor brennen noch Kerzen.
    name: 'Gasse der Vermauerten Türen',
    shape: (x) => { const f = x.rng.chance(0.5); W.block(x, -1, -1, f ? 10 : 7, f ? 7 : 10); W.block(x, f ? 1 : -1, f ? -1 : 1, f ? 8 : 7, f ? 7 : 8); W.block(x, f ? -1 : 1, f ? 1 : -1, 7, 7); W.block(x, 1, 1, 7, 7); grown(G.stone, G.dirt, 2.4)(x); W.plaza(x, 5.4, G.stone); },
    dress: (x) => {
      const h = new Court(x), { x: cx, z: cz } = x.room, tight = (sx: number, sz: number) => { const p = h.at(sx * (h.hw - 3), sz * (h.hd - 3)); return !x.c.open(p.x, p.z); };
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1]] as const) if (tight(sx, sz)) { // Fassade dorthin, wo der Block an den Hof grenzt
        for (const alongX of [true, false]) { let d = 2; while (d < 12 && !x.c.open(cx + sx * (h.hw - (alongX ? 3 : d)), cz + sz * (h.hd - (alongX ? d : 3)))) d++; if (d >= 12) continue; const s = h.at(sx * (h.hw - (alongX ? 3.4 : d - 2.6)), sz * (h.hd - (alongX ? d - 2.6 : 3.4)), alongX ? (sz < 0 ? 0 : Math.PI) : -sx * QUARTER); if (sx + sz < 0 || (alongX ? sz < 0 : sx < 0)) { s.put('house_ruin', 0, 0, 0, { inSolid: true, scale: alongX ? 1.05 : 0.95 }); W.sealedDoor(s, alongX ? 0 : 1); } }
      }
      for (const k of REAR) W.facadeRow(h, k, -2, h.half(k), W.sealedDoor);
      const nook = h.at(h.hw - 7.3, h.hd - 7.3, Math.PI * 1.25); nook.put('crate', -0.8, -0.3, 0.2); nook.put('barrel', 0.4, -0.5); nook.put('lantern', 1.5, -0.6); h.corners(W.debris, V.strandedCart, W.debris, W.debris); hang(h, 4, 3, ['banner_torn', 'vines', 'torch']);
    },
  },
  {
    // Der Koloss brach hier zusammen. Seitdem bringt die Stadt ihre Toten zu ihm.
    name: 'Acker der Gebeine', shape: (x) => { grown(G.dirt, G.ash, 5)(x); x.at(Math.PI * 1.25, 6).paint(5, G.ash, 2); },
    dress: (x) => { const h = new Court(x); h.corners(W.colossus, W.boneHeap, V.openedGrave, W.boneDrift); h.run(2.6, 1, 1.5, (s, i) => { if (s.rng.chance(0.75)) s.put(i % 4 === 0 ? 'skull_pile' : i % 4 === 2 ? 'gravestone' : 'bones', s.rng.range(-0.6, 0.6), s.rng.range(0, 0.8), s.rng.range(-0.5, 0.5), { scale: s.rng.range(0.8, 1.3) }); });
      // zur Mitte hin nur noch flaches Gebein und einzelne Grabsteine
      x.rim(11, x.room.r * 0.66, (s, i, a) => { if (exact.cos(a - Math.PI * 1.25) > 0.75) return; /* dort liegt der Schädel */ if (i % 4 === 1) s.put('gravestone', 0, 0.8, s.rng.range(-0.4, 0.4)); else s.litter(['bones', 'bones', 'skull_pile'], 2, 1.4, 0, 0, { collide: 0 }); });
    },
  },
  {
    name: 'Die Gräberterrasse', shape: (x) => { W.apse(x, 3, 4, G.stone); grown(G.grass, G.moss, 3)(x); },
    dress: (x) => { const h = new Court(x), s = h.niche ? h.head(1.8) : null; if (s) W.oathTomb(s); h.corners(...(s ? [] : [V.mausoleum]), V.tombRows, V.tombRows, V.openedGrave); h.run(3.3, 0.5, 8.2, (t) => { if (t.rng.chance(0.8)) t.put('fence', 0, 0); }); },
  },
  {
    // Die Glocke schlug am Tag der Finsternis dreizehnmal, dann brach der Turm.
    name: 'Der Geborstene Glockenturm', shape: (x) => { grown(G.dirt, G.moss, 3.5)(x); W.plaza(x, 5, G.stone); },
    dress: (x) => { const h = new Court(x); h.corners(W.bellTower, V.cloister, V.collapsedHouse, W.debris); hang(h, 5, 8.5, ['vines', 'torch', 'wall_ruin']); x.at(Math.PI * 1.25, x.room.r * 0.62).litter(['rubble'], 3, 2.4, 0, 0, { scale: 0.7 }); },
  },
  {
    name: 'Der Zisternenhof', core: 3.6,
    shape: (x) => { const { x: cx, z: cz } = x.room; grown(G.moss, G.grass, 3)(x); W.plaza(x, 6.6, G.stone); x.c.block(sdBox(cx, cz, 3.6, 3.6, 0, 3.6 * OCT), x.room, 6, SOLID.water, 0.5); },
    dress: (x) => {
      const h = new Court(x); x.mid(-2.3).put('statue_broken', 0, 0, 0, { inSolid: true, scale: 1.3 }); for (let i = 0; i < 5; i++) x.at(i * 1.26 + 0.3, 2.6).put('reeds', 0, 0, 0, { inSolid: true, collide: 0 });
      // vom Säulenring steht nur noch der hintere Bogen
      for (let i = 0; i < 12; i++) { const a = (i + 0.5) * (TAU / 12), back = exact.cos(a - Math.PI * 1.25); if (back > -0.1) x.at(a, 8.2).put(i % 5 === 2 ? 'pillar_broken' : 'pillar', 0, 0, 0, { scale: 1.1 }); else if (i % 3 === 0) x.at(a, 8.2).put('pillar_broken', 0, 0); }
      h.corners(V.fountain, V.orchard, V.orchard, W.debris); hang(h, 5, 8.5, ['torch', 'vines']);
    },
  },
  {
    // Zwei Häuserzeilen sind samt Bewohnern in der Tiefe verschwunden.
    name: 'Das Eingesunkene Viertel',
    shape: (x) => {
      const h = new Court(x), f = x.rng.pick([1, -1]), { x: cx, z: cz } = x.room; grown(G.dirt, G.moss, 3)(x);
      for (const [sx, sz, size] of [[1, 1, 8.4], [f, -f, 5.6]] as const) { const p = { x: cx + sx * h.hw, z: cz + sz * h.hd }; x.c.each(sdCircle(p.x, p.z, size + 1.4), p, size + 5, 1.6, (i) => { if (!x.c.solid[i] && x.c.owner[i] === x.room.id + 1) x.c.ground[i] = G.corrupted; }); h.mask(sdCircle(p.x, p.z, size), SOLID.void, 1.5); }
    },
    dress: (x) => { const h = new Court(x); for (const k of REAR) W.facadeRow(h, k, -h.half(k) + 5, h.half(k)); h.corners(V.collapsedHouse, V.townhouse, V.breach, V.breach); h.run(4, 0.9, 3, (s, i) => s.put(i % 2 ? 'wall_ruin' : 'rubble', 0, 0)); 
      // Hausrat, der an der Bruchkante liegen blieb
      x.rim(12, 8.6, (s, i) => s.put((['rubble', 'table', 'crate', 'rubble', 'skull_pile', 'urn'] as const)[i % 6]!, 0, s.rng.range(-0.6, 0.4), s.rng.range(-0.5, 0.5), { scale: i % 3 ? 1 : 0.8 }));
    },
  },
  {
    name: 'Allee der Hundert Könige',
    shape: (x) => { grown(G.grass, G.moss, 3)(x); const h = new Court(x), { c } = x; h.pave((u, v) => { const q = Math.abs(h.alongX ? v : u), i = c.idx(x.room.x + u, x.room.z + v); return q < 3 ? (W.grain(c, i, 3.4, 62) < 0.8 ? G.tile : null) : q < 4.6 && W.grain(c, i, 3, 61) < 0.62 ? G.stone : null; }); },
    dress: (x) => {
      const h = new Court(x), len = h.alongX ? h.hw : h.hd, spot = (q: number, v: number, m: number) => (h.alongX ? h.at(v, q, m > 0 ? Math.PI : 0) : h.at(q, v, -m * QUARTER));
      for (const m of [-1, 1]) for (let i = 0; i < 6; i++) { const v = (i - 2.5) * (len - 1.6) / 2.5; if (Math.abs(v) < 3) continue; const s = spot(m * 6.4, v, m); s.put((i * 5 + m) % 4 === 1 ? 'statue_broken' : 'statue', 0, 0, x.rng.range(-0.08, 0.08), { scale: m < 0 ? 1.4 : 1.1 }); if (i % 2) s.put(m < 0 ? 'brazier' : 'urn', 2, 0.1); else s.put('bush', 1.8, -0.8); }
      h.corners(V.heroStatue, V.orchard); hang(h, 4.4, 2.5, ['banner', 'pillar', 'banner_torn']);
    },
  },
];

const keys: RoomModule[] = [
  {
    // Das Urteil stand immer fest. Nur der Richter schweigt inzwischen.
    name: 'Gerichtshof der Stummen Richter',
    shape: (x) => { W.apse(x, 5, 5, G.stone); built(G.stone, G.moss, 3)(x); ways(x); const { s } = W.focus(x, 7); x.c.paint(sdBox(s.x, s.z, 1.6, 5.5, s.rot), s, 8, G.tile, 0.6); },
    dress: (x) => {
      const h = new Court(x), { s, corner } = W.focus(x, 2.8); W.bench(s, corner);
      h.corners(V.dungeonCages, V.benches, V.benches, W.debris); hang(h, 4.2, 3, ['pillar', 'banner', 'pillar']);
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1]] as const) if (!corner || a + b === 0) h.at(a * 6, b * 6).put(a + b === 0 && x.rng.chance(0.5) ? 'pillar_broken' : 'pillar', 0, 0, 0, { scale: 1.15 });
    },
  },
  {
    // Der Hofastronom sah die Eclipse kommen. Man ließ ihn die Uhren zerschlagen.
    name: 'Sternwarte des Hofastronomen',
    shape: (x) => { const h = new Court(x); h.octagon(); grown(G.dirt, G.moss, 4, 7.4)(x); W.plaza(x, 8, G.stone); W.blackSun(x, 2.4, 7.8, 8, 0.2); },
    dress: (x) => {
      const h = new Court(x), r = Math.min(h.hw, h.hd), back = x.at(Math.PI * 1.25, r - 2.3); W.starPillar(back);
      for (let i = 0; i < 9; i++) { const a = i * (TAU / 9) + 0.3; if (exact.cos(a - Math.PI * 1.25) < 0.75 && i % 4 !== 3) x.at(a, 9.4).put(i % 3 ? 'rune_stone' : 'pillar_broken', 0, 0, 0, { scale: 0.9 + (i % 3) * 0.15 }); }
      for (const m of [-1, 1]) { const s = x.at(Math.PI * 1.25 + m * QUARTER, r - 1.7); s.put('table', 0, 0.9, m * 0.1); s.put('bookshelf', -1.9, 0); if (m > 0) s.put('bookshelf', 1.9, 0, 0.2); else s.put('statue_broken', 2, 0.1); s.put('candles', 0.3, -0.4); }
    },
  },
  {
    name: 'Gruft der Schwurträger', core: 1.7,
    shape: (x) => { W.apse(x, 3, 4, G.stone); grown(G.moss, G.dirt, 3)(x); W.plaza(x, 4.4, G.stone); },
    dress: (x) => {
      const h = new Court(x), { s } = W.focus(x, 1.8); x.mid(QUARTER * x.rng.int(0, 3)).put('altar', 0, 0, 0, { scale: 1.1 }); x.mid(0.6).ring('candles', 3, 1.7, { collide: 0, light: VIOLET }); W.oathTomb(s);
      h.corners(V.crypts, V.crypts, V.openedGrave); h.run(4, 0.9, 9, (t, i) => t.put(i % 2 ? 'brazier' : 'pillar', 0, 0), REAR);
    },
  },
];

const THRONE = Math.PI * 1.25; // immer hinten im Bild: Straßen kommen nur aus den vier Hauptrichtungen
const boss: RoomModule = {
  name: 'Der Königshof',
  shape: (x) => {
    const { c, room: r } = x, n = x.at(THRONE, r.r + 1.5), id = r.id + 1; let ok = true;
    c.each(sdBox(n.x, n.z, 6.4, 5.6, THRONE), n, 11, 0, (i) => { if (!c.solid[i] && c.owner[i] !== id) ok = false; }); if (ok) c.carve(sdBox(n.x, n.z, 5, 4, THRONE, 1.5), n, 8, G.stone, 0, id);
    // Verwitterter Hof, gebauter Platz in der Mitte, Prozessionsweg vom Siegel zum Thron
    built(G.dirt, G.moss, 4)(x); W.plaza(x, 13, G.stone); ways(x, 12.6); const p = x.at(THRONE, 15.6); c.paint(sdBox(p.x, p.z, 2, 3.4, THRONE), p, 6, G.tile, 0.5); W.blackSun(x, 3.7, 12.4, 10, 0.16);
  },
  dress: (x) => {
    const r = x.room.r, t = x.at(THRONE, r + 1.7); t.put('statue_giant', 0, 0, 0, { scale: 1.15 }) ?? x.at(THRONE, r - 0.8).put('statue_giant', 0, 0, 0, { inSolid: true });
    for (const m of [-1, 1]) { t.put('banner', m * 3.5, -0.3, 0, { scale: 1.5 }); t.put('brazier', m * 3.6, 2.7, 0, { scale: 1.3 }); } t.put('stairs', 0, 4.5, 0, { scale: 0.9 });
    const gap = (a: number, c: number) => x.exits.every((e) => exact.cos(e - a) < c), dark = x.rng.pick([0, 1]);
    // Kettenpfeiler halten, was unter dem Hof liegt; zwei sind schon gerissen
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) * (TAU / 8); if (exact.cos(a - THRONE) > 0.95 || !gap(a, 0.94)) continue; const s = x.at(a, r - 1.1); s.put(i % 4 === dark ? 'rubble' : 'chain_pillar', 0, 0, x.rng.range(-0.15, 0.15), { scale: 1.2 }); s.put('banner_torn', i % 2 ? 1.9 : -1.9, -0.2, 0, { scale: 1.2 }); }
    // Hofstaat: neben dem Thron noch aufrecht, nach vorn hin gefallen
    for (const m of [-1, 1]) for (const [da, k] of [[0.42, 0], [0.66, 1], [1.12, 2], [1.35, 3], [2.0, 4], [2.75, 5]] as const) {
      const a = THRONE + m * da; if (!gap(a, 0.94) || (m > 0 && k === 4)) continue; const s = x.at(a, r - 1.9 + (k % 2) * 0.3);
      if (k === 1) { s.put('brazier', 0, 0, 0, { light: '#ffa04e' }); s.put('urn', m, -0.4); } else if (k === 3) s.put(m > 0 ? 'eclipse_shard' : 'crystal_violet', 0, 0); else s.put(k === 0 ? 'statue' : 'statue_broken', 0, 0, x.rng.range(-0.1, 0.1), { scale: k ? 1.15 : 1.4 });
    }
    x.rim(16, r - 3, (s, i) => s.put(i % 4 === 0 ? 'skull_pile' : i % 4 === 2 ? 'rubble' : 'bones', s.rng.range(-1, 1), s.rng.range(-1, 0.6), 0, { collide: 0, scale: s.rng.range(0.7, 1.1) }), 0.35);
  },
};
/** Seite des Stadttors: hinten im Bild und massiv, sonst gegenüber dem Ausgang. */
function gateSide(x: RoomCtx) {
  const { c, room: r } = x, sees = (k: number) => Math.max(...x.exits.map((e) => exact.cos(e - k * QUARTER))), firm = (k: number) => { const p = x.at(k * QUARTER, r.r + 3); let ok = true; c.each(sdBox(p.x, p.z, 6, 3, k * QUARTER), p, 8, 0, (i) => { if (!c.solid[i]) ok = false; }); return ok; };
  return REAR.filter((k) => sees(k) < 0.5 && firm(k)).sort((a, b) => sees(a) - sees(b))[0] ?? [0, 1, 2, 3].sort((a, b) => sees(a) - sees(b))[0]!;
}
const start: RoomModule = {
  // Das Tor fiel hinter den letzten Flüchtlingen zu und ist seither nie wieder aufgegangen.
  name: 'Das Königstor',
  shape: (x) => { const { c, room: r } = x, a = gateSide(x) * QUARTER, p = x.at(a, r.r + 1), q = x.at(a, r.r / 2 + 1); c.carve(sdBox(p.x, p.z, 4, 3, a), p, 7, G.tile, 0, r.id + 1); r.tags.push(`gate:${Math.round(a / QUARTER)}`); grown(G.dirt, G.moss, 3)(x); W.plaza(x, 4.6, G.stone); c.each(sdBox(q.x, q.z, 2, r.r / 2 + 2, a), q, r.r, 0, (i) => { if (!c.solid[i] && W.grain(c, i, 3.4, 62) < 0.8) c.ground[i] = G.tile; }); },
  dress: (x) => {
    const e = x.exits[0]!, k = +x.room.tags.find((t) => t.startsWith('gate:'))!.slice(5), r = x.room.r, g = x.at(k * QUARTER, r + 1.6); x.room.tags = x.room.tags.filter((t) => !t.startsWith('gate:'));
    g.put('gatehouse', 0, -1.7, 0, { inSolid: true }); for (const m of [-1, 1]) { g.put('torch', m * 3.2, 0.4); g.put('rubble', m * 3, 2.2, 0, { scale: 0.8 }); } gateway(x.at(e, r - 0.6), 1.4);
    const h = new Court(x); for (const m of [-1, 1]) { const s = x.at(k * QUARTER + m * 0.74, r + 0.4); s.put(m > 0 ? 'cart' : 'wall_ruin', 0, 0, 0.4); s.put('crate', 1.6, -0.4); s.put('banner_torn', -1.6, 0); }
    h.run(4, 0.9, 2, (s, i) => s.put(i % 3 === 1 ? 'statue' : i % 3 ? 'brazier' : 'urn', 0, 0, 0, i % 3 === 1 ? { scale: 1.3 } : {}), REAR); h.run(4.4, 0.9, 2.5, (s, i) => s.put(i % 2 ? 'rubble' : 'urn', 0, 0, 0, { scale: 0.85 }), [0, 1]);
  },
};

// ------------------------------------------------------------ Gelände
/** Freie Schneise quer durch die Stadt: [Achse, Lage]; je weniger Räume sie streift, desto besser. */
function lanes(c: MapCanvas, p: Plan): { alongZ: boolean; at: number; cost: number }[] {
  const out: { alongZ: boolean; at: number; cost: number }[] = [];
  for (const alongZ of [true, false]) for (let at = 18; at < (alongZ ? p.w : p.h) - 18; at++) {
    let cost = Math.abs(at / (alongZ ? p.w : p.h) - 0.5) * 2 + c.rng.range(0, 0.6);
    for (const r of p.rooms) cost += Math.max(0, r.r + 8 - Math.abs((alongZ ? r.x : r.z) - at)) * 2;
    out.push({ alongZ, at, cost });
  }
  return out.sort((a, b) => a.cost - b.cost);
}
function land(c: MapCanvas, p: Plan) {
  const look = lookOf(p.layout); if (look) { LOOK_OF.set(c, look); layLook(c, p, look); return; }
  layRoads(p);
  const { w, h, boss: b } = p, list = lanes(c, p), canal = list[0]!, rift = list.find((l) => l.alongZ !== canal.alongZ ? l.cost < 4 : Math.abs(l.at - canal.at) > 26) ?? list[1]!;
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
    const i = z * w + x, u = canal.alongZ ? x + 0.5 : z + 0.5, border = Math.min(x, z, w - 1 - x, h - 1 - z);
    // Verwilderte Gärten zwischen den Vierteln, Stadtmauer außen, dann Kanal und Riss; Rauschen nur, wo es etwas entscheidet
    if (border < 5) c.fill[i] = SOLID.wall; else if (c.noise(x, z, 34, 41) > 0.7) c.fill[i] = SOLID.forest;
    if (Math.abs(u - canal.at) < 5.5 && Math.abs(u - canal.at) < 4 + (c.noise(x, z, 8, 45) - 0.5) * 2.6) c.fill[i] = SOLID.water;
    const v = (rift.alongZ ? x : z) - rift.at, taper = Math.max(0, Math.abs(rift.alongZ ? z - b.z : x - b.x) - 70) * 0.25;
    if (Math.abs(v) < 14 && Math.abs(v + (c.noise(x, z, 26, 43) - 0.5) * 7) < 5.5 + (c.noise(x, z, 17, 42) - 0.5) * 9 - taper) c.fill[i] = SOLID.void;
    const court = octDist(x + 0.5 - b.x, z + 0.5 - b.z) - b.r; if (court < 4 || (court < 10 && court < 7 + (c.noise(x, z, 9, 44) - 0.5) * 6)) c.fill[i] = SOLID.void;
  }
}

// ------------------------------------------------------------ Straßen
const HALF = { main: 4, side: 3, secret: 2 } as const;
/** halbe Kantenlänge, die ein Hof höchstens einnimmt */ const extent = (r: GenRoom) => (r.slot === 'boss' || r.slot === 'start' || r.slot === 'secret' ? r.r : Math.min(13, r.r * 1.06));
/** Abstand eines Punkts von der Mauer eines Hofs */ const outside = (r: GenRoom, q: Pt) => Math.max(Math.abs(q.x - r.x), Math.abs(q.z - r.z)) - extent(r);
/** Mögliche rechtwinklige Verläufe: gerade Flucht, Versatz mitten zwischen den Höfen, einfacher Knick. */
function courses(a: GenRoom, b: GenRoom, half: number): Pt[][] {
  const out: Pt[][] = [];
  for (const swap of [false, true]) {
    const pt = (u: number, v: number): Pt => (swap ? { x: v, z: u } : { x: u, z: v }), [au, av, bu, bv] = swap ? [a.z, a.x, b.z, b.x] : [a.x, a.z, b.x, b.z], dir = Math.sign(bu - au);
    const from = au + dir * extent(a), to = bu - dir * extent(b), gap = (to - from) * dir;
    if (gap > 3 && Math.abs(av - bv) <= (half < 4 ? 10 : 8)) { const v = Math.round((av + bv) / 2); out.push([pt(au, av), pt(au, v), pt(bu, v), pt(bu, bv)]); }
    if (gap > half * 2 + 3 && Math.abs(av - bv) > 8) for (const o of [0, 4, -4]) { const m = Math.round((from + to) / 2) + o; if (Math.min((m - from) * dir, (to - m) * dir) >= half + 1.5) out.push([pt(au, av), pt(m, av), pt(m, bv), pt(bu, bv)]); }
    out.push([pt(au, av), pt(bu, av), pt(bu, bv)]);
  }
  return out;
}
/** Lage der Siegelkammern: gleiche Suche wie in populate.ts (dort schon vor dem Gelände festgelegt), damit keine Straße sie anschneidet. */
function vaultSpots(p: Plan): Pt[] {
  return p.rooms.filter((r) => r.tags.includes('seal')).map((r) => { const a = vaultAngle(p, r); return a === null ? r : { x: r.x + exact.sin(a) * (r.r + 5.5), z: r.z + exact.cos(a) * (r.r + 5.5) }; });
}
/** Kosten eines Verlaufs im bisherigen Netz; ab HARD stört er ein Tor, einen Hof oder eine Kammer. */
const HARD = 30;
function toll(p: Plan, l: GenLink, line: Pt[], vaults: Pt[]): number {
  const { a, b } = l, half = HALF[l.kind], straight = line.length === 4 && dist(a.x, a.z, line[1]!.x, line[1]!.z) < 5.5 && dist(b.x, b.z, line[2]!.x, line[2]!.z) < 5.5; let cost = line.length * 2;
  for (let k = 1; k < line.length; k++) for (const q of sample([line[k - 1]!, line[k]!], 2)) {
    cost += 0.4; if (Math.min(q.x, q.z, p.w - q.x, p.h - q.z) < half + 6) cost += 40;
    for (const r of p.rooms) { // Straßen laufen nicht an Mauern entlang, auch nicht an den eigenen
      const own = r === a ? k === 1 || straight : r === b && (k === line.length - 1 || straight), o = half + 2 - outside(r, q); if (!own && o > 0) cost += o * 12;
    }
    for (const v of vaults) { const d = Math.max(Math.abs(v.x - q.x), Math.abs(v.z - q.z)) - half - 5; if (d < 0) cost += 60 - d * 10; }
    const door = Math.min(outside(a, q), outside(b, q)); if (door <= 0) continue;
    for (const o of p.links) { // Parallelen kosten wenig, Einmündungen direkt vor einem Tor viel, Geheimgänge bleiben für sich
      if (o === l) continue; let near = Infinity; const wide = half + HALF[o.kind] + 2;
      for (const n of o.trail) near = Math.min(near, Math.max(Math.abs(n.x - q.x), Math.abs(n.z - q.z)));
      if (near < wide) cost += l.kind === 'secret' || o.kind === 'secret' ? 40 : near > 1.5 && door < 5.5 ? 6 : 1.2;
    }
  }
  return cost;
}
/** Legt das Straßennetz fest: gerade Fluchten, Abstand zu fremden Höfen, möglichst wenige Parallelen. */
function layRoads(p: Plan) {
  const vaults = vaultSpots(p), choices = new Map(p.links.map((l) => [l, courses(l.a, l.b, HALF[l.kind])])); let best = Infinity, lines: Pt[][] = [];
  for (const kinds of [['main', 'side', 'secret'], ['side', 'secret', 'main'], ['secret', 'main', 'side']] as const) {
    const order = kinds.flatMap((k) => p.links.filter((l) => l.kind === k)), found = new Map<GenLink, Pt[]>(); let total = 0, worst = 0;
    for (const l of p.links) l.trail = [];
    for (let pass = 0; pass < 3; pass++) {
      total = worst = 0;
      for (const l of order) {
        let low = Infinity; for (const line of choices.get(l)!) { const t = toll(p, l, line, vaults); if (t < low) { low = t; found.set(l, line); } }
        l.trail = sample(found.get(l)!, 2).filter((q) => outside(l.a, q) > 0 && outside(l.b, q) > 0); total += low; worst = Math.max(worst, low - l.trail.length);
      }
    }
    if (total < best) { best = total; lines = p.links.map((l) => found.get(l)!); }
    if (worst < HARD) break;
  }
  p.links.forEach((l, i) => { l.pts = sample(lines[i]!, 2); l.width = HALF[l.kind] * 2; l.trail = l.pts.filter((q) => outside(l.a, q) > 0 && outside(l.b, q) > 0); });
}
function link(c: MapCanvas, l: GenLink) {
  const look = LOOK_OF.get(c); if (look) { carveWay(c, l, look); return; }
  const line = bends(l.pts), half = HALF[l.kind], main = l.kind === 'main';
  street(c, line, half, (i) => { if (c.solid[i]) { c.solid[i] = 0; c.fill[i] = SOLID.none; c.ground[i] = main && W.grain(c, i, 4, 55) < 0.66 ? G.stone : G.dirt; } });
  // Belag nur außerhalb der Höfe (dort führen ihn `ways` weiter), am Rand ausgetreten
  if (l.kind !== 'secret') for (const h of [half - 1, half - 2]) street(c, line, h, (i) => { if (!c.owner[i] && (main || c.ground[i] !== G.tile) && (h === half - 2 || W.grain(c, i, 3, 56) < 0.6)) c.ground[i] = W.paving(l); });
}

// ------------------------------------------------------------ Schlussarbeiten
/** Finsternis sickert aus dem Riss: Flecken an seiner Kante, nur in der Nähe des Königshofs. */
function seep(c: MapCanvas, p: Plan) {
  for (let z = 4; z < c.h - 4; z++) for (let x = 4; x < c.w - 4; x++) {
    const i = z * c.w + x; if (c.solid[i] || c.owner[i] === p.boss.id + 1 || dist(x, z, p.boss.x, p.boss.z) > 75) continue;
    let near = false; for (const d of [1, 2]) if (c.fill[i + d] === SOLID.void || c.fill[i - d] === SOLID.void || c.fill[i + d * c.w] === SOLID.void || c.fill[i - d * c.w] === SOLID.void) near = true;
    if (near && c.noise(x, z, 9, 51) > 0.7) c.ground[i] = G.corrupted;
  }
}
/** Ränder werden körperlich: Ranken, Schutt und Mauerreste an Fassaden, Bäume am Garten, Splitter am Riss. Alles dicht am Rand, Straßen bleiben breit. */
function facades(c: MapCanvas) {
  for (let z = 4; z < c.h - 4; z++) for (let x = 4; x < c.w - 4; x++) {
    const i = z * c.w + x; if (c.solid[i]) continue;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const j = (z + dz) * c.w + x + dx, f = c.fill[j]!; if (!c.solid[j]) continue;
      const lane = !c.owner[i], front = dx + dz > 0, px = x + 0.5 + dx * 0.35, pz = z + 0.5 + dz * 0.35, rot = exact.atan2(-dx, -dz), q = c.rng.next(), size = c.rng.range(0.6, 0.9);
      if (f === SOLID.forest) { if (q < 0.1) c.prop(front ? c.rng.pick(['bush', 'stump', 'roots']) : c.rng.pick(['tree_dead', 'tree_twisted', 'tree_pine', 'bush']), px, pz, { inSolid: true, scale: size + 0.1 }); }
      else if (f === SOLID.void) { if (q < 0.05) c.prop(c.rng.pick(['rubble', 'rock', 'rubble']), px, pz, { inSolid: true, scale: size }); }
      else if (f === SOLID.water) { if (q < 0.08) c.prop('reeds', x + 0.5 + dx, z + 0.5 + dz, { inSolid: true, scale: size + 0.2 }); }
      else if (q < 0.045) c.prop('vines', px, pz, { rot });
      else if (lane && q < 0.075) c.prop('rubble', px, pz, { inSolid: true, scale: size });
      else if (lane && q < 0.09 && f === SOLID.ruin) c.prop('wall_ruin', x + 0.5 + dx * 0.6, z + 0.5 + dz * 0.6, { rot, inSolid: true, scale: 0.9 });
    }
  }
}
/** Türme der Stadtmauer: Wahrzeichen am hinteren Horizont, außerhalb der Wege; vorn bleibt der Blick frei. */
function ramparts(c: MapCanvas) {
  const put = (x: number, z: number) => { const i = c.idx(x, z); if (c.solid[i] && c.fill[i] === SOLID.wall) c.prop('tower_ruin', x, z, { inSolid: true, rot: 0, scale: c.rng.range(0.9, 1.15) }); };
  for (let x = 5; x < c.w - 8; x += c.rng.range(26, 44)) put(x, 5); for (let z = 5 + c.rng.range(26, 44); z < c.h - 8; z += c.rng.range(26, 44)) put(5, z);
}

/** Ort einer freien Expedition; vier Plätze des alten Vorrats sind fertige Bilder und bleiben darin */
const LASTING = new Set(['Platz der Schwüre', 'Gasse der Vermauerten Türen', 'Der Zisternenhof', 'Allee der Hundert Könige']);
const drawnOf = (p: Plan, r: GenRoom) => (p.free ? cast(p, cityPool({ start, keys, fights: fights.filter((m) => LASTING.has(m.name)), secret: valtheris.secret, camp: valtheris.camp }), true).get(r) : undefined);
/** Schauplätze der Kapitelschritte */
const extra: RoomModule[] = [
  {
    name: 'Lager am Stadtrand', shape: grown(G.dirt, G.moss, 2.5),
    dress: (x) => { const h = new Court(x); h.corners(V.bivouac, V.bivouac, V.strandedCart, V.drill); hang(h, 5, 8.5, ['torch', 'banner', 'torch']); },
  },
  {
    // Hier standen die Schützen, während unten die Familien flohen.
    name: 'Wehrgang der Schützen', shape: (x) => { built(G.stone, G.dirt, 2.6)(x); ways(x); },
    dress: (x) => { const h = new Court(x); h.corners(V.watchPost, V.armoury, V.watchPost, W.debris); h.run(3, 0.9, 7.4, (s, i) => s.put((['weapon_rack', 'banner', 'barrel', 'banner_torn'] as const)[i % 4]!, 0, 0), REAR); h.run(3.4, 0.9, 5, (s, i) => s.put(i % 3 === 1 ? 'crate' : 'rubble', 0, 0, 0, { scale: 0.8 }), [0, 1]); },
  },
];
export const valtheris: RegionGen = {
  extra,
  glow: ['#ffd58a', '#9a6bff'],
  route: 'ortho', base: SOLID.ruin, ground: G.stone, gate: 'portcullis', fights, keys, land, link, start, boss,
  module: (p, r) => { const look = lookOf(p.layout); if (!look) return drawnOf(p, r); return look && moduleOf(look, keyOf(p, r), (name) => [...fights, ...keys, ...extra, boss].find((m) => m.name === name)); },
  room(c, r, ctx) {
    const fresh = new RoomCtx(c, ctx.plan, r, ctx.rng); ctx.exits = fresh.exits; ctx.spots = fresh.spots; // die Straßen liegen seit land() neu
    const look = LOOK_OF.get(c); if (look) { carveRoom(c, r, look, keyOf(ctx.plan, r)); return; }
    const own = drawnOf(ctx.plan, r), foot = own && footOf(r, own); if (foot) { carveRoom(c, r, { land, rooms: { it: { foot } } } as never, 'it'); return; }
    const { x, z } = r, jitter = () => Math.min(13, Math.round(r.r * c.rng.range(0.94, 1.06))), oct = r.slot === 'boss' || r.type === 'puzzle'; // Rätselkammern bleiben innerhalb r, sonst läge das Siegeltor im Raum
    const hw = oct || r.slot === 'start' || r.slot === 'secret' ? Math.floor(r.r) : r.slot === 'key' ? 13 : jitter(), hd = oct || r.slot === 'start' || r.slot === 'secret' ? hw : r.slot === 'key' ? 13 : jitter(), cut = oct ? hw * OCT : r.slot === 'side' ? 0 : r.slot === 'start' ? 3 : c.rng.pick([0, 0, 2, 3]);
    // Hinten steht die Hofmauer, vorn hat sie Lücken oder der Hof endet als Terrasse über der Tiefe
    const terrace = !oct && r.slot !== 'start' && c.rng.chance(0.36), front = terrace ? SOLID.void : SOLID.ruin;
    c.each(sdBox(x, z, hw + 2, hd + 2, 0, cut), r, Math.max(hw, hd) + 4, 0, (i, px, pz) => { if (c.fill[i] === SOLID.ruin && c.noise(px, pz, 5, 71) < (px - x + pz - z > 0 ? 0.56 : 0.8)) c.fill[i] = SOLID.wall; });
    if (terrace) c.each(sdBox(x + 4, z + 4, hw + 5, hd + 5), r, Math.max(hw, hd) + 10, 0, (i, px, pz) => { const n = c.noise(px, pz, 9, 72), d = Math.max(px - x - hw, pz - z - hd); if (c.solid[i] && d > 0 && d < 1.5 + n * 9 && px + pz - x - z > hw * (0.2 + n * 0.9) && c.fill[i] !== SOLID.water) c.fill[i] = SOLID.void; });
    c.carve(sdBox(x, z, hw, hd, 0, cut), r, Math.max(hw, hd) + 2, G.stone, 0, r.id + 1);
    if (r.slot === 'fight' || r.slot === 'side') W.collapse(c, r, hw, hd, front);
  },
  camp: {
    name: 'Hof der Zuflucht', shape: (x) => { grown(G.dirt, G.moss, 2.5)(x); W.plaza(x, 3.4, G.dirt); },
    dress: (x) => { const h = new Court(x); h.corners(V.orchard, V.fountain, V.bivouac, V.strandedCart); hang(h, 4, 7.4, ['banner', 'vines']); },
  },
  secret: {
    name: 'Kammer der Meineide', shape: built(G.stone, G.moss, 2.5),
    dress: (x) => { const h = new Court(x); h.head(1)?.put('statue_broken', 0, 0, 0, { scale: 1.2 }); h.run(2.4, 0.8, 1, (s, i) => { if (s.rng.chance(0.75)) s.put(i % 2 ? 'urn' : 'pillar', 0, 0); }); x.mid().paint(1.4, G.corrupted, 0.6); x.mid(0.5).ring('candles', 3, 2.6, { collide: 0, light: VIOLET }); },
  },
  sides: {
    treasure: [
      { name: 'Geplündertes Schatzhaus', shape: (x) => { built(G.stone, G.dirt, 3)(x); ways(x); }, dress: (x) => { const h = new Court(x); h.corners(V.lootedStrongbox, V.collapsedHouse, V.lootedStrongbox); hang(h, 3.6, 2, ['pillar', 'pillar_broken', 'torch']); } },
      { name: 'Haus des Steuereintreibers', shape: (x) => { built(G.wood, G.dirt, 2.4)(x); ways(x); }, dress: (x) => { const h = new Court(x); h.corners(V.starCharts, V.innCorner, V.lootedStrongbox); hang(h, 4, 2.5, ['banner_torn', 'torch', 'vines']); } },
      { name: 'Verwilderter Rosengarten', shape: grown(G.grass, G.moss, 3), dress: (x) => { const h = new Court(x); h.corners(V.heroStatue, V.orchard, V.orchard); h.run(1.8, 0.8, 2, (s, i) => { if (s.rng.chance(0.8)) s.put(i % 4 ? 'bush' : 'pillar_broken', 0, 0); }); } },
    ],
    shrine: [{ name: 'Kapelle der Schwurmutter', shape: (x) => { grown(G.moss, G.grass, 2.5)(x); W.plaza(x, 4.4, G.stone); }, dress: (x) => { const h = new Court(x); h.corners(V.chapelCorner, V.cloister, V.chapelCorner); hang(h, 3.2, 2, ['pillar', 'banner_torn', 'vines']); x.mid(QUARTER / 2).ring('candles', 3, 4.4, { collide: 0, light: false }); } }],
    event: [
      { name: 'Stiller Innenhof', shape: grown(G.moss, G.grass, 3), dress: (x) => { const h = new Court(x); h.corners(V.cloister, V.fountain, V.orchard); hang(h, 4, 2.2, ['pillar', 'vines', 'pillar_broken']); } },
      { name: 'Schenke zum Letzten Eid', shape: (x) => { built(G.wood, G.dirt, 2.4)(x); ways(x); }, dress: (x) => { const h = new Court(x); h.corners(V.innCorner, V.collapsedHouse, V.innCorner); hang(h, 4, 2.2, ['torch', 'banner_torn', 'vines']); } },
      { name: 'Der Alte Richtplatz', shape: grown(G.dirt, G.ash, 4), dress: (x) => { const h = new Court(x); h.corners(V.watchPost, V.dungeonCages, W.boneHeap); hang(h, 4, 2.5, ['banner_torn', 'torch']); } },
    ],
    merchant: [{ name: 'Karawanenhof', shape: (x) => { grown(G.dirt, G.moss, 2.5)(x); W.plaza(x, 4.2, G.stone); }, dress: (x) => { const h = new Court(x); h.corners(V.clothStall, V.wineStall, V.strandedCart); hang(h, 4, 2.2, ['banner', 'torch']); } }],
    puzzle: [{ name: 'Halle der Zählsteine', shape: (x) => { built(G.stone, G.moss, 3)(x); ways(x, 4); }, dress: (x) => { x.scenes(x.room.r - 3.4, S.crypt); x.rim(8, x.room.r - 1.2, (s, i) => s.put(i % 2 ? 'pillar' : 'rune_stone', 0, 0)); x.rim(5, x.room.r - 1.4, (s) => s.put('torch', 0, 0, 0, { light: VIOLET })); } }],
  },
  wayside(s, l, i, side, half) {
    const look = LOOK_OF.get(s.c); if (look?.side && l.kind === 'main') { look.side(s, i, side, half); return; }
    const c = s.c, wing = s.w(side * (half + 1.5), 0), curb = s.w(side * (half + 0.5), 0), f = !c.open(curb.x, curb.z) && c.solid[c.idx(wing.x, wing.z)] ? c.fill[c.idx(wing.x, wing.z)]! : 0, face = -side * QUARTER, front = wing.x + wing.z > s.x + s.z;
    if (l.kind === 'secret') { if (i % 2) s.put('candles', side * (half - 0.4), 0, 0, { light: VIOLET, collide: 0 }); return; }
    if (f === SOLID.water || f === SOLID.void) { for (const z of [-1.55, 1.55]) s.put('bridge_rail', side * (half - 0.3), z, QUARTER); if (i % 2 && side > 0) s.put('lantern', half - 0.5, 1); return; }
    if (!f) return; // Einmündung: Kreuzungen bleiben offen
    // Häuserzeile: hinten stehen die Fassaden dicht an der Straße, vorn liegt nur Niedriges
    const x = side * (half - 0.9), house = !front && f !== SOLID.forest && i % 4 !== 3 && row(c, s.w(side * (half + 2.7), 0)) ? s.put('house_ruin', side * (half + 2.35), s.rng.range(-0.2, 0.2), face, { inSolid: true, scale: s.rng.range(0.9, 1.05) }) : null;
    if (l.kind === 'main') { if (front) s.put((['pillar_broken', 'urn', 'brazier', 'statue_broken', 'rubble', 'urn'] as const)[i % 6]!, x, 0, face, i % 6 === 4 ? { scale: 0.7 } : i % 6 === 3 ? HEAD_ONLY : {}); else s.put((['statue', 'brazier', 'pillar', 'statue_broken', 'pillar', 'pillar'] as const)[i % 6]!, x, house ? 3 : 0, face, i % 6 === 3 ? HEAD_ONLY : { scale: i % 6 ? 1 : 1.15 }); return; }
    const z = house ? 2.9 : 0, q = side * (half - 0.45);
    if (front) s.put((['barrel', 'urn', 'fence', 'crate'] as const)[(i * 3 + l.a.id) % 4]!, q, 0, face); else if (i % 3 === 0) s.put('torch', q, z, face); else s.put(i % 3 === 1 ? 'banner_torn' : 'barrel', q, z, face);
  },
  finish(c, p) {
    const look = LOOK_OF.get(c); if (look?.worldProps) drawAt(c, c.rng, { x: 0, z: 0, id: -1 }, look.worldProps);
    seep(c, p); const drawn = new Set(p.free ? p.rooms.filter((r) => { const m = isFree(r) && drawnOf(p, r); return m && footOf(r, m); }).map((r) => r.id + 1) : []);
    // Bewuchs zwischen den Platten; Siegel und Höfe mit `tile` bleiben klar
    for (let i = 0; i < c.ground.length; i++) { if (c.solid[i] || c.owner[i] === p.boss.id + 1 || (look && c.owner[i]) || drawn.has(c.owner[i]!)) continue; /* gezeichnete Räume haben ihr Bodenbild: In einer Bibliothek wächst kein Gras */ if (c.ground[i] === G.stone) { if (W.grain(c, i, 7, 21) > 0.76) c.ground[i] = G.moss; } else if (c.ground[i] === G.tile && !c.owner[i] && W.grain(c, i, 5, 23) > 0.8) c.ground[i] = G.stone; }
    c.speckle(G.path, G.dirt, 5, 0.76, 25); c.speckle(G.dirt, G.grass, 9, 0.74, 26);
    if (p.free) { lamps(c, p, 'lantern'); crownCity(c, p); }
    focus(c, p, G.stone, () => { const kind = LOOK_OF.get(c)?.accent ?? 'statue'; return { kind, size: COLLIDE[kind] ?? 0.8, scale: kind === 'statue' ? 1.5 : 1 }; }, (r) => !!p.free && c.props.some((q) => LANDMARKS.has(q) && dist(q.x, q.z, r.x, r.z) < r.r + 3)); facades(c); ramparts(c); lowFront(c);
    // Raummitten bleiben ruhig: dort nur vereinzelt kleiner Farn, Büsche erst am Rand
    const calm = (x: number, z: number) => p.rooms.some((r) => dist(x, z, r.x, r.z) < r.r * 0.62), green = (g: number) => g === G.grass || g === G.moss;
    scatter(c, 3, 0.55, 7, 27, ['fern', 'bush', 'fern', 'fern'], (g, x, z) => green(g) && !calm(x, z), [0.6, 1.1]); scatter(c, 4, 0.4, 7, 27, ['fern'], (g, x, z) => green(g) && calm(x, z), [0.45, 0.65]);
  },
};
const keyOf = (p: Plan, r: GenRoom) => Object.keys(p.byKey).find((k) => p.byKey[k] === r)!;
/** Ist hinter der Straße Platz für ein Haus, ohne dass dort ein anderer Weg läuft? */
function row(c: MapCanvas, q: Pt): boolean { for (const [dx, dz] of [[0, 0], [2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4]] as const) if (!c.inside(q.x + dx, q.z + dz, 4)) return false; for (const [dx, dz] of [[1.8, 1.8], [-1.8, 1.8], [1.8, -1.8], [-1.8, -1.8]] as const) if (!c.solid[c.idx(q.x + dx, q.z + dz)]) return false; return true; }
