/** Die Kette hinauf: riesige Glieder über dem Abgrund. Jeder Platz ist ein Glied, dazwischen spannt sich ein Steg aus Kettenplatten. */
import { exact } from '../../../../core/exact';
import { allEvents, eventDef } from '../../events/registry';
import { dist } from '../../../../core/math';
import { BACK, SOLID, sdCircle } from '../canvas';
import { Stage, type RoomCtx } from '../stage';
import { apse, both, crag, lay, pair, polar, splits, tone } from './citadel_scenes';
import { place } from './shared';
import { G, along, bunks, chain, fireplace, fittings, graves, hangLinks, hole, link, plates, press, rim, slag, spares, tools, watch, winch } from './skychain_kit';
import { FREE } from './skychain_free';
import { STORY } from './skychain_story';
import type { RegionGen, RoomModule } from './types';

const platform = (name: string, shape: (x: RoomCtx) => void, dress: (x: RoomCtx) => void, o: Partial<RoomModule> = {}): RoomModule => ({ name, shape: (x) => { shape(x); fittings(x); }, dress, ...o });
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
  link: plates,
  start: { name: 'Am Fuß der Kette', shape: hearthplace, dress: (x) => { const s = x.mid(BACK); s.put('campfire', 0, 0, 0, { onLane: true }); s.thing('campfire', 0, 0, { prompt: 'Am Feuer rasten', hold: 1, radius: 1.2, data: { prop: true } }); leftover(x); place(x, 2.6, bunks, spares); rim(x, 10, ['lantern', null, null]); } },
  camp: { name: 'Rast am großen Nagel', shape: hearthplace, dress: (x) => { leftover(x); place(x, 2.6, bunks, tools); rim(x, 10, ['lantern', null, 'crate', null]); } },
  boss: { name: 'Unbenutzt', dress: () => {} }, secret: { name: 'Unbenutzt', dress: () => {} },
  wayside(s, l, i, side) { if (i % 2) return; const c = s.c, q = s.w(side * 3.6, 0); if (c.inside(q.x, q.z) && !c.open(q.x, q.z)) s.put('bridge_rail', side * 3, 0, Math.PI / 2, { inSolid: true }); if (i % 6 === 2 && side > 0) c.light(s.x, s.z, '#ffc45a', 9, 9, 1, 0.06); void l; },
  finish(c, p) {
    hangLinks(c, p);
    for (const r of p.rooms) if (r.slot === 'key') { const s = new Stage(c, c.rng, r.x, r.z, BACK, r.id); pair(s, 'chain_pillar', 4.4, r.r * 0.86, 0, { scale: 1.2 }); }
  },
};
// Je Auftrag ein eigenes Stück der Kette (gen/sections/skychain)
skychain.sections = Object.fromEntries(Object.entries({ ...STORY, ...FREE }).map(([id, l]) => [`q_${id}`, chain(l, skychain)]));
