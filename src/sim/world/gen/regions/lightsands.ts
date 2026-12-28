/** Die Wüste am Leuchtturm: Zelte, Brunnen, Gräber und Spiegel, alles zum Turm gewandt. Sein Licht macht die Räume heiß, Windsteine machen sie erträglich. */
import { exact } from '../../../../core/exact';
import { dist } from '../../../../core/math';
import { BACK, GROUND, SOLID, sdCircle, sdEllipse, type MapCanvas } from '../canvas';
import { Stage, type RoomCtx } from '../stage';
import { calm } from './ashlands_scenes';
import * as L from './lightsands_scenes';
import * as P from './lightsands_scenes2';
import { FREE } from './lightsands_free';
import { sands } from './lightsands_kit';
import { STORY } from './lightsands_story';
import { focus, lining, lowFront, place, scatter, type Focus } from './shared';
import type { RegionGen, RoomModule } from './types';
import { FORMEN } from './lightsands_formen';
import { geformt } from './orte_kit';

const G = GROUND;
export const { stones, crank, towerOf: tower } = L;
/** Regel jedes Kampf- und Siegelraums: Steine zuerst, dann die Kurbel, am liebsten in ihrem Schatten */
const rule = (x: RoomCtx, n = x.rng.int(3, 4), share?: number) => { stones(x, n, share); crank(x); };
const rim = (x: RoomCtx, n: number, ...kinds: Parameters<typeof L.row>[1][number][]) => lining(x, n, 0.5, (s, i) => L.row(s, kinds, i));
/** Vorderste freie Richtung: Dort bleibt nur Flaches. */
const front = (x: RoomCtx) => (x.spots.length > 1 ? x.spots.pop()! : null);

const fights: RoomModule[] = [
  {
    // Sie wollten nur warten, bis es hell wird.
    name: 'Lager der letzten Karawane', shape: (x) => { x.mid().paint(5, G.path, 2.4); L.tongues(x, 1); rule(x); },
    dress: (x) => { place(x, 4, P.caravan, P.wagon, P.tent, P.wagon); rim(x, 16, 'rock', 'bones', null, 'dead_palm', 'urn'); },
  },
  {
    name: 'Karawanserei an der alten Straße', shape: (x) => { L.hall(x, G.slab, { cut: 0.16, long: 1.06 }); rule(x, 3); },
    dress: (x) => { P.arcade(x, x.exits[0]!, x.room.r * 0.74); place(x, 3.8, P.stable, P.stall, P.jars, P.wagon); rim(x, 16, 'urn', null, 'crate', 'brass_lamp', 'barrel'); },
  },
  {
    // Der Sand hat das Glas blind geschliffen. Früher trugen sie das Licht bis in die Zelte.
    name: 'Straße der blinden Spiegel', shape: (x) => { const a = L.axis(x); L.form(x, L.windblown(x, 0.88, a, 0.05), G.sand, SOLID.forest, 1.2, 5); x.c.paintPath([L.around(x.room, a, x.room.r), x.room, L.around(x.room, a + Math.PI, x.room.r)], 3.6, G.slab, 0.9); rule(x, 3); },
    dress: (x) => { P.mirrorStreet(x); place(x, 3.4, P.fallenMirror, P.mirrors, P.guardians); rim(x, 18, 'blind_mirror', null, 'blind_mirror', 'urn', 'pillar_broken'); },
  },
  {
    name: 'Zeltlager der Lampenmacher', shape: (x) => { x.mid().paint(5.4, G.path, 2); for (const a of x.spots.slice(0, 2)) L.alcove(x, a, 4.2); rule(x); },
    dress: (x) => { place(x, 3.8, P.tents, P.lampBench, P.tent, P.kiln); rim(x, 15, 'brass_lamp', 'urn', null, 'crate', 'rock'); },
  },
  {
    // Die Düne wandert. Vor hundert Jahren stand er noch bis zu den Knien frei.
    name: 'Der versunkene Koloss', core: 2.8, shape: (x) => { L.form(x, L.windblown(x, 1.02, 0, 0.08), G.sand, SOLID.forest, 1.4, 5); x.mid().paint(6, G.slab, 2.2); rule(x, 3); },
    dress: (x) => { x.mid(L.FRONT).put('buried_colossus', 0, 0, 0, { tall: true, scale: 1.25 }); L.drift(x.mid(), 0, 4.4, 1.2); place(x, 3.6, P.columns, P.guardians, P.fallenMirror); rim(x, 15, 'rock', 'rubble', null, 'pillar_broken', 'bones'); },
  },
  {
    name: 'Dünenkamm im Gegenwind', shape: (x) => { L.form(x, L.windblown(x, 1.16, L.WIND, 0.12), G.sand, SOLID.forest, 1.6, 5); L.tongues(x, 3, SOLID.forest, 0.56); rule(x); },
    dress: (x) => { place(x, 3.6, P.ribs, P.grove, P.wagon); rim(x, 13, 'rock', 'bones', null, 'dead_palm', null); x.mid().litter(['bones'], 4, 8); },
  },
  {
    name: 'Hohlweg der Händler', shape: (x) => { const a = L.defile(x, 0.7, 1.2); x.c.paintPath([L.around(x.room, a, x.room.r * 1.1), x.room, L.around(x.room, a + Math.PI, x.room.r * 1.1)], 2.2, G.slab, 1); rule(x, 3, 0.4); },
    dress: (x) => { place(x, 3, P.wagon, P.guardians, P.ribs); rim(x, 18, 'rock_large', 'rock', null, 'rubble', 'rock'); },
  },
  {
    // Als der See verschwand, blieben die Bäume noch drei Jahre stehen.
    name: 'Der vertrocknete Hain', shape: (x) => { const a = front(x); L.form(x, L.windblown(x, 1.05, undefined, 0.13), G.sand, SOLID.forest, 1.6, 5); if (a !== null) x.at(a, x.room.r * 0.55).paint(4, G.dirt, 1.6); rule(x); },
    dress: (x) => { place(x, 3.6, P.grove, P.boat, P.grove, P.tent); rim(x, 16, 'dead_palm', 'stump', null, 'rock', 'log'); },
  },
  {
    // Sie wollten so begraben werden, dass das Licht einmal am Tag über sie hinweggeht.
    name: 'Gräberfeld der Lichtgläubigen', shape: (x) => { L.form(x, L.windblown(x, 1.04, undefined, 0.07), G.sand, SOLID.ruin, 1.3); x.mid().paint(4.6, G.slab, 2); rule(x, 3); },
    dress: (x) => { place(x, 3.4, P.lampShrine, P.tombs); P.cemetery(x); rim(x, 15, 'urn', 'brass_lamp', null, 'pillar_broken'); },
  },
  {
    name: 'Der versandete Torhof', shape: (x) => { L.hall(x, G.slab, { cut: 0.34 }); rule(x, 3); },
    dress: (x) => { place(x, 3.8, P.guardians, P.columns, P.depot, P.house); L.drift(x.at(L.WIND, x.room.r * 0.6), 0, 0, 1.9); rim(x, 18, 'pillar', 'urn', null, 'pillar_broken', 'rubble'); },
  },
  {
    name: 'Hof der Glasbläser', shape: (x) => { L.hall(x, G.stone, { cut: 0.42, long: 0.95 }); x.mid().paint(4.4, G.dirt, 1.4); rule(x, 3); },
    dress: (x) => { place(x, 3.8, P.kiln, P.lampBench, P.kiln, P.jars); rim(x, 16, 'crate', 'brass_lamp', null, 'urn', 'barrel'); },
  },
  {
    name: 'Markt unter den Leinendächern', shape: (x) => { L.form(x, L.windblown(x, 1.1, L.axis(x), 0.05), G.sand, SOLID.ruin, 1); L.paved(x, 0.72, G.slab, 1.8); rule(x); },
    dress: (x) => { place(x, 3.8, P.stall, P.stall, P.jars, P.stall); rim(x, 16, 'crate', 'urn', 'brass_lamp', null, 'barrel', 'urn'); },
  },
  {
    name: 'Rippental', shape: (x) => { L.defile(x, 0.82, 1.14); L.tongues(x, 1, SOLID.cliff, 0.66); rule(x, 3); },
    dress: (x) => { place(x, 3.6, P.ribs, P.ribs, P.wagon); rim(x, 15, 'rock', 'bones', 'rock_large', null, 'skull_pile'); },
  },
  {
    name: 'Tempel ohne Dach', shape: (x) => { L.hall(x, G.tile, { rot: L.axis(x), cut: 0.2, long: 1.1 }); x.mid().paint(4.6, G.slab, 1); rule(x, 3); },
    dress: (x) => { P.arcade(x, L.axis(x), x.room.r * 0.62, 3.6); place(x, 3.6, P.lampShrine, P.columns, P.guardians); rim(x, 14, 'urn', null, 'rubble', 'brass_lamp'); },
  },
  {
    // Die Fischer haben ihre Boote festgemacht. Am nächsten Morgen war kein Wasser mehr da.
    name: 'Hafen ohne Wasser', shape: (x) => { L.form(x, L.windblown(x, 1.12, undefined, 0.11), G.sand, SOLID.forest, 1.5, 5); x.mid().paint(5.4, G.dirt, 2.6); rule(x); },
    dress: (x) => { place(x, 3.8, P.boat, P.house, P.boat); rim(x, 15, 'mooring', 'rock', null, 'barrel', 'bones'); },
  },
];

const keys: RoomModule[] = [
  {
    name: 'Gruft der hundert Lampen', shape: (x) => { L.cross(x, G.tile); rule(x, 3); },
    dress: (x) => { P.lampRing(x, 12, x.room.r * 0.62, 3); place(x, 3, P.tombs, P.lampShrine, P.tombs); rim(x, 22, 'urn', 'brass_lamp', null, 'pillar'); },
  },
  {
    // Karhaz saß hier drei Winter lang und hat alles abgezeichnet.
    name: 'Das versunkene Archiv', shape: (x) => { L.hall(x, G.tile, { cut: 0.22 }); rule(x, 3); },
    dress: (x) => { place(x, 4, P.shelves, P.drafts, P.shelves, P.clerk); L.drift(x.at(L.WIND + 2, x.room.r * 0.7), 0, 0, 1.8); rim(x, 20, 'pillar', 'book_pile', null, 'brass_lamp', 'crate'); },
  },
  {
    name: 'Brunnenplatz der sieben Dörfer', core: 1.8, shape: (x) => { L.form(x, sdCircle(x.room.x, x.room.z, x.room.r * 0.98), G.sand, SOLID.wall, 0.4); L.paved(x, 0.86, G.slab, 1.2); x.mid().paint(4.6, G.tile, 0.4); rule(x); },
    dress: (x) => { x.mid(L.FRONT).put('well', 0, 0, 0, { tall: true, scale: 1.4 }); place(x, 3.8, P.stall, P.tents, P.house); P.lampRing(x, 9, x.room.r * 0.86, 2); rim(x, 17, 'urn', 'barrel', null, 'crate', 'urn'); },
  },
  {
    name: 'Halle der großen Linsen', shape: (x) => { L.hall(x, G.slab, { cut: 0.55 }); x.mid().paint(5.2, G.tile, 0.4); rule(x, 3); },
    dress: (x) => { place(x, 3.8, P.mirrors, P.drafts, P.mirrors, P.fallenMirror); rim(x, 18, 'pillar', 'blind_mirror', null, 'brass_lamp', 'pillar_broken'); },
  },
];

/** Räume der Ereignisse: Was die Regel dort braucht (Steine, Kurbel, Spiegel), stellt das Ereignis selbst auf; Mitte und Turmseite bleiben ihm frei. */
const events: RoomModule[] = [
  { name: 'Reihe der drei Spiegel', home: 'light_mirrors', shape: (x) => { L.hall(x, G.slab, { cut: 0.4 }); }, dress: (x) => { place(x, 3.2, P.guardians, P.columns); rim(x, 11, 'pillar_broken', 'urn', null, 'brass_lamp'); } },
  { name: 'Rast der verirrten Karawane', home: 'light_caravan', shape: (x) => { x.mid().paint(4.4, G.path, 1.8); }, dress: (x) => { place(x, 3.4, P.wagon, P.stable); rim(x, 13, 'rock', 'urn', null, 'crate', 'bones'); } },
  { name: 'Der tiefe Brunnen', home: 'light_well', shape: (x) => { L.paved(x, 0.7, G.slab, 1.4); }, dress: (x) => { place(x, 3.4, P.jars, P.grove); rim(x, 13, 'urn', 'rock', null, 'dead_palm', 'barrel'); } },
  { name: 'Karhaz’ Schreibstube', home: 'light_study', shape: (x) => { L.hall(x, G.tile, { cut: 0.2 }); }, dress: (x) => { place(x, 3.4, P.shelves, P.clerk, P.drafts); rim(x, 12, 'book_pile', 'brass_lamp', null, 'crate'); } },
  { name: 'Winkel der Lichtmotten', home: 'light_moths', shape: (x) => { L.tongues(x, 2, SOLID.cliff, 0.7); }, dress: (x) => { place(x, 3.3, P.grove, P.tent); rim(x, 13, 'dead_palm', 'rock', 'stump', null); } },
  { name: 'Hohlweg unter dem Strahl', home: 'light_gorge', shape: (x) => { L.defile(x, 0.74, 1.24); }, dress: (x) => { place(x, 2.8, P.ribs); rim(x, 15, 'rock_large', 'rock', null, 'rubble'); } },
  { name: 'Ruheplatz des Standbilds', home: 'light_statue', shape: (x) => { L.cross(x, G.slab, L.axis(x), 0.6); }, dress: (x) => { place(x, 3, P.columns, P.lampShrine); rim(x, 14, 'pillar', 'rubble', null, 'urn'); } },
  { name: 'Kasimirs Vorratslager', home: 'light_stores', shape: (x) => { x.mid().paint(5, G.path, 1.6); }, dress: (x) => { place(x, 3.4, P.depot, P.command, P.depot); rim(x, 13, 'crate', 'torch', null, 'barrel', 'fence'); } },
  { name: 'Platz mit dem Kettenrest', home: 'light_chain', shape: (x) => { x.mid().paint(4.6, G.stone, 1.4); }, dress: (x) => { place(x, 3.2, P.stolen, P.chainForge); rim(x, 12, 'rubble', 'rock', null, 'chain_link'); } },
  {
    name: 'Nesrins alter Steg', home: 'light_pier', shape: (x) => { const a = L.axis(x); x.mid().paint(6, G.dirt, 1.8); L.floor(x.mid(a + 1.57), 1.5, x.room.r * 0.8, G.wood); },
    dress: (x) => { const s = x.mid(L.axis(x) + 1.57); for (const k of [-1, 1]) for (const z of [-5.6, -3.4, 3.4, 5.6]) s.put('mooring', k * 1.9, z); place(x, 3.2, P.boat, P.boat); rim(x, 12, 'rock', 'barrel', null, 'bones'); },
  },
  { name: 'Rastplatz im Windschatten', dress: (x) => { place(x, 3.4, P.tent, P.wagon); rim(x, 13, 'rock', 'urn', null, 'dead_palm'); } },
  { name: 'Ausgetrocknete Zisterne', shape: (x) => { L.hall(x, G.stone, { cut: 0.5 }); x.mid().paint(4, G.dirt, 1); }, dress: (x) => { place(x, 3.4, P.columns, P.jars); rim(x, 12, 'pillar', 'urn', null, 'rubble'); } },
  { name: 'Zwei Häuser im Sand', dress: (x) => { place(x, 3.2, P.house, P.house); rim(x, 12, 'rubble', 'urn', null, 'fence'); } },
];

/** Was hinter einem Raum aufragt, dessen Szenen keinen Blickfang haben */
const LOOM: Record<string, Focus> = { 'Dünenkamm im Gegenwind': { kind: 'statue', size: 0.8, scale: 1.6 }, 'Hohlweg der Händler': { kind: 'obelisk', size: 0.7, scale: 1.5 }, 'Hof der Glasbläser': { kind: 'charcoal_kiln', size: 1.7, scale: 0.9 }, 'Straße der blinden Spiegel': { kind: 'obelisk', size: 0.7, scale: 1.6 }, 'Das versunkene Archiv': { kind: 'archive_shelf', size: 0.8, scale: 1.1 }, 'Vergessene Lampenkammer': { kind: 'archive_shelf', size: 0.8, scale: 0.8 }, 'Der tiefe Brunnen': { kind: 'obelisk', size: 0.7, scale: 1.4 }, 'Nesrins alter Steg': { kind: 'house_ruin', size: 2.8, scale: 0.85 } };

export const lightsands: RegionGen = {
  glow: ['#ffd27a', '#3fd8c4'], route: 'organic', base: SOLID.forest, ground: G.sand, gate: 'portcullis', tower, fights, keys,
  land(c, p) {
    // Dünenzüge, dazwischen versandete Stadtreste und Felsinseln; auf den Turm laufen drei alte Lichtrinnen zu
    L.ridges(c); const far = (x: number, z: number) => c.noise(x, z, 34, 61); for (let i = 0; i < c.fill.length; i++) if (far(i % c.w, (i / c.w) | 0) > 0.66) c.fill[i] = SOLID.cliff;
    L.channels(c, p); L.headland(c, p); calm(c); L.wayBays(c, p);
  },
  room(c, r, x) {
    if (r.slot === 'boss') { c.carve(sdCircle(r.x, r.z, r.r), r, r.r + 1, G.sand, 0, r.id + 1); c.paint(sdCircle(r.x, r.z, r.r * 0.86), r, r.r, G.slab, 1.8); c.paint(sdCircle(r.x, r.z, 6), r, 8, G.tile, 0.6); return; }
    if (r.slot === 'secret') { L.hall(x, G.tile, { cut: 0.36 }); return; }
    c.carve(L.windblown(x), r, r.r * 1.35 + 3, G.sand, r.r > 9 ? 1.5 : 1, r.id + 1);
  },
  link(c, l) {
    // Der Weg wird mal eng, mal weit; zwischen den Räumen bleiben immer gut vier Meter frei
    const wide = l.width / 2 + 0.5; if (l.kind === 'secret') { c.carvePath(l.pts, wide, G.sand, 0.8); return; }
    c.carvePath(l.pts, 2.9, G.sand, 1.5);
    for (let i = 2, side = c.rng.chance(0.5) ? 1 : -1; i < l.trail.length - 2; i += c.rng.int(3, 5), side = -side) {
      const q = l.trail[i]!, a = l.trail[i - 1]!, b = l.trail[i + 1]!, h = exact.atan2(b.x - a.x, b.z - a.z), o = L.around(q, h + (side * Math.PI) / 2, c.rng.range(0.9, 2.2)); if (c.owner[c.idx(q.x, q.z)]) continue;
      c.carve(sdEllipse(o.x, o.z, wide - 0.2, wide + c.rng.range(0.6, 2.6), h), o, wide + 5, G.sand, 1.3);
    }
    c.carvePath(l.pts, 2.5, G.sand); c.keepPath(l.pts.filter((q) => dist(q.x, q.z, l.a.x, l.a.z) > l.a.r * 0.75 && dist(q.x, q.z, l.b.x, l.b.z) > l.b.r * 0.75), l.kind === 'main' ? 1.8 : 1.6);
  },
  start: { name: 'Zelt am Rand der Dünen', shape: (x) => { x.c.paintPath([x.room, L.around(x.room, x.exits[0]!, x.room.r + 2)], 2, G.slab, 0.6); x.mid().paint(4, G.path, 1.4); }, dress: P.threshold },
  camp: { name: 'Unter der Zeltplane', shape: (x) => { x.c.keep(sdCircle(x.room.x, x.room.z, 5.2), x.room, 7); x.mid().paint(4.6, G.path, 1.4); }, dress: (x) => { place(x, 1.9, P.tent, P.well, P.tent); rim(x, 13, 'urn', 'rock', 'brass_lamp', null); } },
  secret: { name: 'Vergessene Lampenkammer', dress: P.chamber },
  boss: { name: 'Am Fuß des Leuchtturms', shape: L.arenaStones, dress: P.forecourt },
  mini: {
    // Er hat Nesrins Lampen einsammeln lassen. In ihrem Licht schmiedet er die neue Kette.
    name: 'Kasimirs Feldlager', boss: 'chain_marshal', shape: (x) => { L.hall(x, G.sand, { cut: 0.34, size: 0.96 }); L.paved(x, 0.7, G.slab, 1.8); rule(x, 3, 0.62); },
    dress: (x) => { place(x, 2.8, P.chainForge, P.stolen, P.command, P.depot); rim(x, 20, 'chain_pillar', 'crate', null, 'torch', 'banner'); },
  },
  sides: {
    treasure: [
      { name: 'Verschüttete Vorratskammer', shape: (x) => { L.hall(x, G.slab, { cut: 0.3 }); }, dress: (x) => { place(x, 3.2, P.jars, P.depot, P.jars); rim(x, 12, 'urn', 'barrel', null, 'rubble'); } },
      { name: 'Grabkammer eines Händlers', shape: (x) => { L.cross(x, G.tile, L.axis(x), 0.58); }, dress: (x) => { place(x, 2.8, P.tombs, P.lampShrine); rim(x, 14, 'urn', 'brass_lamp', null, 'crate'); } },
      { name: 'Boot unter der Düne', shape: (x) => { L.tongues(x, 1, SOLID.forest, 0.7); }, dress: (x) => { place(x, 3.4, P.boat, P.grove); rim(x, 12, 'rock', 'bones', null, 'barrel'); } },
    ],
    shrine: [
      { name: 'Gebetsstein der Reisenden', shape: (x) => x.mid().paint(3.6, G.slab, 1.2), dress: (x) => { place(x, 3.3, P.graves, P.mirrors); rim(x, 13, 'rock', 'urn', null, 'dead_palm'); } },
      { name: 'Andacht der Lichtwärter', shape: (x) => { L.hall(x, G.tile, { cut: 0.45 }); }, dress: (x) => { place(x, 3.4, P.lampShrine, P.columns); rim(x, 11, 'pillar', 'brass_lamp', null, 'urn'); } },
    ],
    event: events,
    merchant: [
      { name: 'Das Zelt der Lampenmacher', home: 'light_lampers', shape: (x) => { x.mid().paint(4.6, G.path, 1.4); if (x.spots[1] !== undefined) L.alcove(x, x.spots[1], 3.4); }, dress: (x) => { place(x, 3.2, P.lampBench, P.kiln, P.tent); rim(x, 12, 'brass_lamp', 'urn', null, 'crate'); } },
      { name: 'Stand am Straßenrand', shape: (x) => L.paved(x, 0.6, G.slab, 1.4), dress: (x) => { place(x, 3.3, P.stall, P.wagon); rim(x, 11, 'urn', 'crate', 'brass_lamp', null); } },
    ],
    puzzle: [
      { name: 'Hof der sieben Lampen', shape: (x) => { L.hall(x, G.slab, { cut: 0.5 }); }, dress: (x) => { place(x, 2.9, P.lampShrine, P.mirrors); rim(x, 14, 'brass_lamp', 'urn', null, 'pillar_broken'); } },
      { name: 'Platz der Sonnenuhr', shape: (x) => L.paved(x, 0.8, G.slab, 1), dress: (x) => { place(x, 2.6, (s) => { s.put('obelisk', 0, -0.6, 0, { scale: 1.6 }); s.put('urn', 1.3, -0.3); }, P.guardians); rim(x, 12, 'gravestone', 'rock', null, 'gravestone'); } },
    ],
  },
  wayside(s: Stage, l, i, side, half) {
    const { c } = s, q = s.w(side * (half + 1.6), 0), j = c.idx(q.x, q.z), f = c.solid[j] ? c.fill[j] : 0, near = side * (half + 0.1);
    if (l.kind === 'secret') { if (side > 0 === (i % 2 === 0)) s.put(i % 3 ? 'candles' : 'urn', near, 0, 0, { collide: 0, light: i % 4 ? false : '#ffd27a' }); return; }
    // Von der Schwelle aus brennt alle paar Schritte eine Lampe
    if (l.a.slot === 'start' || l.b.slot === 'start') { if (i % 2 === 0) s.put('brass_lamp', near, 0); else s.put(side > 0 ? 'rock' : 'bones', side * (half + 0.4), 0, 0, { inSolid: true }); return; }
    if (f === SOLID.wall) { s.put((['pillar', 'urn', 'pillar_broken', 'brass_lamp'] as const)[i % 4]!, near, 0, -side * 1.57); return; }
    if (l.kind === 'main') { const k = i % 6; if (k === 0) s.put('brass_lamp', near, 0); else if (k === 2) s.put(side > 0 ? 'pillar_broken' : 'obelisk', side * (half + 0.3), 0, 0, { inSolid: true }); else if (k === 3 && side < 0) s.put('blind_mirror', side * half, 0, -side * 1.57 + 0.3, { scale: 1.1 }); else if (k === 4) s.put(side > 0 ? 'rock' : 'dead_palm', side * (half + 0.6), 0, 0, { inSolid: true }); else if (k === 5 && side > 0) s.put('urn', near, s.rng.range(-0.6, 0.6)); }
    else if (i % 4 === 1) s.put(side > 0 ? 'fence' : 'brass_lamp', side * half, 0, -side * 1.57); else if (i % 4 === 3) s.put(side > 0 ? 'rock' : 'bones', side * (half + 0.4), 0, 0, { inSolid: true });
  },
  finish(c: MapCanvas, p) {
    const t = tower(p); c.prop('lighthouse', t.x, t.z, { rot: BACK + Math.PI, scale: 1, inSolid: true, tall: true, onLane: true });
    L.arid(c); L.streets(c, p); for (const l of p.links) if (l.kind !== 'secret') L.wayStone(c, p, l); P.dressBays(c, (x, z, rot) => new Stage(c, c.rng, x, z, rot)); L.sandblown(c, p);
    focus(c, p, G.sand, (r) => LOOM[r.name] ?? { kind: 'statue', size: 0.8, scale: 1.5 }); lowFront(c); L.verge(c);
    // Steinchen und Knochen am Rand, die Mitte bleibt ruhig
    scatter(c, 3.6, 0.3, 9, 27, ['rock', 'bones', 'rock'], (g, x, z) => g === G.sand && !p.rooms.some((r) => dist(x, z, r.x, r.z) < r.r * (r === p.boss ? 1.1 : 0.6)), [0.22, 0.45]);
    L.arid(c); L.aroundStones(c); L.clearView(c);
  },
};
// Je Auftrag ein eigenes Stück der Wüste (gen/sections/lightsands)
lightsands.sections = Object.fromEntries(Object.entries({ ...STORY, ...FREE }).map(([id, l]) => [`q_${id}`, sands({ ...l, rooms: geformt(l.rooms, FORMEN[id]) }, lightsands)]));
