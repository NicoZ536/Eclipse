/** Die Kette hinauf: riesige Glieder über dem Abgrund. Jeder Platz ist ein Glied, dazwischen spannt sich ein Steg aus Kettenplatten. */
import { exact as Math } from '../../../../core/exact';
import { allEvents, eventDef } from '../../events/registry';
import { TAU, dist, wrapAngle } from '../../../../core/math';
import { BACK, GROUND, SOLID, sdBox, sdCircle, type Sdf } from '../canvas';
import { Stage, type RoomCtx } from '../stage';
import { apse, both, crag, lay, pair, polar, splits, tone } from './citadel_scenes';
import { lining, place, wall } from './shared';
import type { RegionGen, RoomModule } from './types';

const G = GROUND;
/** Richtung des Wegs durch diesen Platz: Die langen Seiten des Glieds liegen in Zugrichtung. */
const along = (x: RoomCtx) => { const [a = 0, b = a + Math.PI] = x.exits; return Math.atan2(Math.sin(a) - Math.sin(b), Math.cos(a) - Math.cos(b)); };
/** Länglicher Umriss mit runden Enden */
const oval = (x: RoomCtx, half: number, wide: number): Sdf => { const r = x.room, a = along(x), p = polar(r, a, half), q = polar(r, a + Math.PI, half); return both(sdBox(r.x, r.z, wide, half, a), sdCircle(p.x, p.z, wide), sdCircle(q.x, q.z, wide)); };
/** Geschmiedetes Glied: heller Rand aus Eisen, dunklere Fläche, eine Naht quer darüber */
function link(x: RoomCtx, half = 0.3, wide = 0.92) {
  const r = x.room.r, sd = oval(x, r * half, r * wide); lay(x, sd, G.stone, 0.12); tone(x, (px, pz) => sd(px, pz) + 1.7, G.tile); const a = along(x) + Math.PI / 2, p = polar(x.room, a, r * wide), q = polar(x.room, a + Math.PI, r * wide);
  tone(x, sdBox((p.x + q.x) / 2, (p.z + q.z) / 2, 0.5, r * wide, a), G.path);
}
/** Halteringe und Bolzen: Ringe auf zwei Dritteln des Radius, Bolzen weiter außen dazwischen; Ausgänge bleiben frei. */
function fittings(x: RoomCtx, rings = 4, bolts = true) {
  const { room: r } = x, off = x.rng.range(0, 1.2), taken: number[] = [], free = (a: number, gap: number, apart: number) => x.exits.every((e) => Math.abs(wrapAngle(e - a)) > gap) && taken.every((t) => Math.abs(wrapAngle(t - a)) > apart);
  const spot = (want: number, far: number, gap: number) => { for (const [d, apart] of [[far, 0.5], [far, 0.36], [far * 0.8, 0.3]] as const) for (let k = 0; k < 48; k++) { const a = want + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.13; if (!free(a, gap, apart)) continue; const s = x.at(a, Math.min(d, wall(x, a) - 1.4)); if (!x.c.clear(s.x, s.z, 0.9, { lane: true })) continue; taken.push(a); return s; } return null; };
  for (let i = 0; i < rings; i++) spot(off + (i / rings) * TAU, r.r * 0.62, 0.34)?.thing('hold_ring', 0, 0, { radius: 0.5 });
  if (bolts) for (let i = 0; i < 3; i++) spot(off + 0.6 + (i / 3) * TAU, r.r * 0.8, 0.4)?.thing('chain_bolt', 0, 0, { radius: 1.3, hold: 1.6, data: { n: i } });
}
const platform = (name: string, shape: (x: RoomCtx) => void, dress: (x: RoomCtx) => void, o: Partial<RoomModule> = {}): RoomModule => ({ name, shape: (x) => { shape(x); fittings(x); }, dress, ...o });
const FLAT = { collide: 0 } as const;
/** Mitte eines Rings aussparen: Durch das Glied sieht man in die Tiefe. */
const hole = (x: RoomCtx, k = 1) => { const p = x.room; x.c.block(sdCircle(p.x, p.z, 3 * k), p, 5, SOLID.void, 0.15); };
const rim = (x: RoomCtx, n: number, kinds: (Parameters<Stage['put']>[0] | null)[], scale = 1) => lining(x, n, 0.9, (s, i) => { const k = kinds[i % kinds.length]; if (k) s.put(k, 0, 0, s.rng.range(-0.2, 0.2), { scale }); });

// ------------------------------------------------------------ Kleine Szenen
const tools = (s: Stage) => { s.paint(2.6, G.dirt, 0.6); s.put('table', 0, -0.8, 0.1); s.put('weapon_rack', -2.2, -0.9, 0.4); s.put('crate', 1.9, -1, 0.3); s.put('barrel', 2.3, 0.1); s.put('candles', 0.9, 0.5); };
const spares = (s: Stage) => { s.put('chain_link', 0, -0.9, 0.3); s.put('chain_link', 2.3, -0.5, 1.2, { scale: 0.75 }); s.put('crate', -2, -0.6, 0.6); s.litter(['rubble'], 3, 1.6, 0, 0.6, { ...FLAT, scale: 0.5 }); };
const bunks = (s: Stage) => { s.put('tent', 0, -1.2); s.put('fur_rug', -2.4, 0, 0.5); s.put('fur_rug', 2.3, 0.1, -0.4); s.put('lantern', 1.4, 0.8); s.put('urn', -1.5, 0.9); };
const fireplace = (s: Stage) => { s.paint(2.8, G.ash, 0.8); s.put('cold_forge', 0, -1.1); s.put('bellows', 2.4, -0.6, -0.5); s.put('barrel', -2.2, -0.4); s.put('brazier', -1.5, 0.9); };
const winch = (s: Stage) => { s.put('gearwork', 0, -1); s.put('chain_pillar', -2.4, -0.7); s.put('crate', 2.1, -0.4, 0.4, { scale: 0.9 }); };
const slag = (s: Stage) => { s.paint(3, G.ash, 1.2); s.put('obsidian', 0, -1.1, 0.2); s.put('obsidian', 1.7, -0.7, 1, { scale: 0.7 }); s.put('rubble', -1.7, -0.5); s.litter(['rubble', 'rock'], 4, 1.9, 0, 0.5, { ...FLAT, scale: 0.6 }); };
const watch = (s: Stage) => { s.put('banner', -1.6, -0.9, 0.1); s.put('banner', 1.6, -1, -0.1); s.put('brazier', 0, -1); s.put('weapon_rack', 2.9, -0.3, -0.5); };
const graves = (s: Stage) => { for (const k of [-1, 0, 1]) s.put('gravestone', k * 1.5, -0.9 - Math.abs(k) * 0.2, k * 0.1); s.put('candles', 0.7, 0.4); s.put('urn', -0.9, 0.5); };
const press = (s: Stage) => { s.put('drop_hammer', 0, -1.1); s.put('barrel', 2.4, -0.4); s.put('chain_link', -2.6, -0.4, 0.8, { scale: 0.7 }); };

const fights: RoomModule[] = [
  platform('Das glatte Glied', (x) => link(x), (x) => { place(x, 2.6, spares, watch); rim(x, 12, ['lantern', null, null, 'rubble']); }),
  // Mitten durch das Glied sieht man bis auf die Wolken.
  platform('Das offene Glied', (x) => { link(x, 0.34, 0.95); hole(x, 1.15); }, (x) => { place(x, 2.4, spares, tools); rim(x, 12, [null, 'lantern', null]); }, { core: 3.6 }),
  platform('Zwei Glieder ineinander', (x) => { const a = along(x), p = polar(x.room, a, 3.6), q = polar(x.room, a + Math.PI, 3.6), r = x.room.r * 0.86; lay(x, both(sdCircle(p.x, p.z, r), sdCircle(q.x, q.z, r)), G.stone, 0.12); tone(x, sdCircle(p.x, p.z, r - 1.6), G.tile); tone(x, sdCircle(q.x, q.z, r - 4.2), G.path); }, (x) => { place(x, 2.6, watch, spares); rim(x, 10, ['chain_pillar', null, null]); }),
  // Der Rost hat Löcher in den Rand gefressen.
  platform('Rostfraß', (x) => { link(x); splits(x, 3, 3.4); x.mid().paint(x.room.r * 0.5, G.dirt, 2.2); }, (x) => { place(x, 2.6, slag, spares); rim(x, 14, ['rubble', null, 'rock']); }),
  platform('Werkbank der Flickgesellen', (x) => link(x, 0.26, 0.96), (x) => { place(x, 2.8, tools, winch, tools); rim(x, 14, ['crate', null, 'barrel', null]); }),
  platform('Lager der Nieten', (x) => link(x, 0.22, 0.98), (x) => { place(x, 2.8, spares, spares, tools); rim(x, 18, ['barrel', 'crate', null, 'crate', null]); }),
  platform('Laternensteg', (x) => link(x, 0.36, 0.86), (x) => { place(x, 2.6, graves); rim(x, 16, ['lantern', null]); }),
  platform('Das gerissene Glied', (x) => { lay(x, crag(x.c, x.room, x.room.r * 0.88, x.room.r * 1.12), G.stone, 0.3); tone(x, sdCircle(x.room.x, x.room.z, x.room.r * 0.66), G.tile, 0.8); splits(x, 2, 4); }, (x) => { place(x, 2.6, slag, watch); rim(x, 12, ['rubble', 'chain_pillar', null, 'rubble']); }),
  platform('Schlackehalde', (x) => { link(x, 0.24, 0.98); x.mid().paint(x.room.r * 0.55, G.ash, 2.4); }, (x) => { place(x, 2.8, slag, fireplace, slag); rim(x, 14, ['obsidian', null, 'rubble', null], 0.8); }),
  // Sie schlafen nie lange: Beim nächsten Riss klingelt das Glöckchen.
  platform('Schlafplatz der Gesellen', (x) => link(x), (x) => { place(x, 3, bunks, bunks, tools); rim(x, 12, ['lantern', null, 'crate', null]); }),
  platform('Kettenknoten', (x) => { link(x, 0.24, 1); }, (x) => { const s = x.mid(along(x)); s.put('chain_link', 0, 0, 0, { scale: 1.5, tall: true, onLane: true }); s.put('chain_pillar', -1.8, 1.4, 0.4, { onLane: true, tall: true }); s.put('chain_pillar', 1.8, -1.4, 0.4, { onLane: true, tall: true }); place(x, 2.6, spares, watch); rim(x, 12, [null, 'lantern', null]); }, { core: 2.8 }),
  platform('Die Zugwinde', (x) => link(x, 0.3, 0.96), (x) => { place(x, 3, winch, winch, fireplace); rim(x, 14, ['chain_pillar', null, null, 'barrel']); }),
  platform('Windkanzel', (x) => { const r = x.room, a = BACK, p = polar(r, a, r.r * 0.7); link(x, 0.2, 0.86); lay(x, crag(x.c, p, 6, 7.4), G.stone, 0.2); }, (x) => { place(x, 2.6, watch, graves); rim(x, 14, ['banner', null, null, 'banner_torn', null]); }),
  platform('Wald aus Eisen', (x) => link(x, 0.28, 0.98), (x) => { place(x, 2.6, spares); rim(x, 18, ['chain_pillar', null, 'chain_pillar', null, null], 0.95); }),
  platform('Amboss der Lehrlinge', (x) => link(x, 0.24, 0.98), (x) => { place(x, 3, fireplace, press, tools); rim(x, 12, ['barrel', null, null]); }),
  // Wer hier fiel, bekam wenigstens einen Stein.
  platform('Gräber der Gesellen', (x) => { link(x); x.mid().paint(4.4, G.path, 1); }, (x) => { place(x, 2.8, graves, graves, watch); rim(x, 12, ['urn', null, 'candles', null]); }),
];
const forge = (name: string, dress: (x: RoomCtx) => void): RoomModule => ({
  name, shape: (x) => { const r = x.room; lay(x, sdCircle(r.x, r.z, r.r * 1.04), G.stone, 0.12); tone(x, sdCircle(r.x, r.z, r.r * 0.9), G.tile); tone(x, (px, pz) => Math.abs(dist(px, pz, r.x, r.z) - r.r * 0.56) - 0.55, G.ember); x.mid().paint(2.2, G.ash, 0.3); apse(x, 1.1, 2.6); fittings(x, 4, false); },
  dress,
});
const keys: RoomModule[] = [
  forge('Amboss unter den Sternen', (x) => { place(x, 2.8, fireplace, spares, tools); rim(x, 16, ['brazier', null, null, 'chain_pillar']); }),
  forge('Das Hammerwerk', (x) => { place(x, 3, press, press, fireplace); rim(x, 14, ['chain_pillar', null, 'barrel', null]); }),
  forge('Esse über den Wolken', (x) => { place(x, 2.8, fireplace, winch, fireplace); rim(x, 16, [null, 'brazier', null, 'crate']); }),
  forge('Die letzte Zange', (x) => { place(x, 2.8, tools, spares, press); rim(x, 14, ['banner', null, 'brazier', null]); }),
];
/** Rastplatz: Feuer in der Mitte, rechts und links ist Platz für Truhe und Portal. */
const hearthplace = (x: RoomCtx) => { const r = x.room; lay(x, sdCircle(r.x, r.z, r.r), G.stone, 0.15); tone(x, sdCircle(r.x, r.z, r.r - 1.5), G.wood); x.mid().paint(2.6, G.ash, 0.5); };

/** Was die Schmiede hier stehen gelassen haben (data/events/chain) */
const leftover = (x: RoomCtx) => { const id = x.room.tags.find((t) => t.startsWith('event:'))?.slice(6), a = x.spot(); if (id && a !== undefined) eventDef(id)!.place(x.at(a, x.room.r - (x.room.slot === 'start' ? 2.2 : 3.2)), x); /* am Start bleiben 5,6 m um die Helden frei */ };

export const skychain: RegionGen = {
  glow: ['#ffc45a', '#7fa8ff'], route: 'straight', base: SOLID.void, ground: G.stone, gate: 'portcullis', fights, keys, sides: {},
  land(c, p) { const pool = c.rng.shuffle(allEvents().filter((e) => e.regions?.includes('skychain'))), rests = p.rooms.filter((r) => r.slot === 'start' || r.slot === 'camp'); rests.forEach((r, k) => { const e = pool[k]; if (e) r.tags.push(`event:${e.id}`); }); for (const r of p.rooms) r.lock = r.slot === 'fight' || r.slot === 'key'; for (let i = 0; i < c.fill.length; i++) c.fill[i] = SOLID.void; },
  room(c, r) { c.carve(sdCircle(r.x, r.z, r.r * 0.7), r, r.r + 1, G.stone, 0, r.id + 1); },
  link(c, l) {
    c.carvePath(l.pts, 2.9, G.stone, 0.1); c.paintPath(l.pts, 1.9, G.tile);
    // Kettenplatten: quer liegende Fugen im gleichen Abstand
    for (let i = 2; i < l.pts.length - 2; i += 2) { const p = l.pts[i]!, q = l.pts[i + 1]!; c.paint(sdBox(p.x, p.z, 2.6, 0.45, Math.atan2(q.x - p.x, q.z - p.z)), p, 4, G.path); }
  },
  start: { name: 'Am Fuß der Kette', shape: hearthplace, dress: (x) => { const s = x.mid(BACK); s.put('campfire', 0, 0, 0, { onLane: true }); s.thing('campfire', 0, 0, { prompt: 'Am Feuer rasten', hold: 1, radius: 1.2, data: { prop: true } }); leftover(x); place(x, 2.6, bunks, spares); rim(x, 10, ['lantern', null, null]); } },
  camp: { name: 'Rast am großen Nagel', shape: hearthplace, dress: (x) => { leftover(x); place(x, 2.6, bunks, tools); rim(x, 10, ['lantern', null, 'crate', null]); } },
  boss: { name: 'Unbenutzt', dress: () => {} }, secret: { name: 'Unbenutzt', dress: () => {} },
  wayside(s, l, i, side) { if (i % 2) return; const c = s.c, q = s.w(side * 3.6, 0); if (c.inside(q.x, q.z) && !c.open(q.x, q.z)) s.put('bridge_rail', side * 3, 0, Math.PI / 2, { inSolid: true }); if (i % 6 === 2 && side > 0) c.light(s.x, s.z, '#ffc45a', 9, 9, 1, 0.06); void l; },
  finish(c, p) {
    // Neben den Stegen hängen lose Glieder, damit die Kette auch zwischen den Plätzen zu sehen ist
    for (const l of p.links) { const m = l.pts[Math.floor(l.pts.length / 2)]!, n = l.pts[Math.floor(l.pts.length / 2) + 1]!, a = Math.atan2(n.x - m.x, n.z - m.z); for (const k of [-1, 1]) { const q = polar(m, a + (k * Math.PI) / 2, 4.6); if (!c.open(q.x, q.z)) new Stage(c, c.rng, q.x, q.z, a).put('chain_link', 0, 0, 0, { inSolid: true, tall: true, scale: 1.25, collide: 0 }); } }
    for (const r of p.rooms) if (r.slot === 'key') { const s = new Stage(c, c.rng, r.x, r.z, BACK, r.id); pair(s, 'chain_pillar', 4.4, r.r * 0.86, 0, { scale: 1.2 }); }
  },
};
