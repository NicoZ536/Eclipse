/** Rurik, der Bootsmann (Wrackstrand): Er zerlegt jedes Boot. Schlägt er seine Axt in einen Rumpf, bleibt sie stecken. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { angleDiff, angleTo, dist } from '../../core/math';
import { area, callMinions } from '../../sim/ai/kit';
import { arenaOf } from '../../sim/ai/bosses/core';
import { falter, rush, thingDef } from '../../sim/ai/bosses/captain';
import { visibleHeroes } from '../../sim/ai/senses';
import { aliveHeroes } from '../../sim/ai/util';
import { inTurn } from '../../sim/party';
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { bossDef, heavy } from './kit';
import { between, lane } from './sea_kit';

/** So lange steckt die Axt im Rumpf fest */ export const WEDGED = 5;
/** Reichweite und Winkel des Splitterhagels */ const HAIL = { r: 15, arc: 1.7 };
export const hulls = (w: World, a: Actor) => w.state.actors.filter((b) => !b.dead && b.ownerId === a.id && b.defId === 'boat_hull');
const cover = (w: World, a: Actor) => hulls(w, a).map((h) => ({ x: h.x, z: h.z, r: 1.5 }));
export function wreck(w: World, h: Actor) { w.emit({ type: 'fx', fx: 'hull_break', x: h.x, z: h.z, r: 2, element: 'physical' }); w.removeActor(h.id); }

reg(Abilities,
  heavy('wb_chop', 'Quer durchhauen', 4.5, 0.95, 2.5, { anim: 'sweep', turn: 2, hits: [{ at: 0.05, shape: { k: 'cone', r: 5.3, arc: 2.5 }, damage: 1.15, heavy: true, knockback: 2.4 }] }),
  // Der Hieb von oben. Liegt ein Bootsrumpf im Weg, zerbricht er, und die Axt sitzt fest.
  heavy('wb_split', 'Von oben spalten', 6.6, 1.15, 5, { turn: 1.7, lunge: 1.6, recover: 1, unblockable: true, hits: [{ at: 0.05, shape: { k: 'rect', l: 6, w: 2.2 }, damage: 1.55, heavy: true, knockback: 1.4, fx: 'slam' }], onActive: ({ w, a, aim }) => {
    w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.7 }); const hit = hulls(w, a).find((h) => { const d = dist(a.x, a.z, h.x, h.z), o = angleDiff(aim, angleTo(a.x, a.z, h.x, h.z)); return d < 8.4 && Math.abs(Math.sin(o) * d) < 2.2 && Math.cos(o) > 0; }); if (!hit) return; wreck(w, hit); falter(w, a, WEDGED, 0.04);
  } }),
  heavy('wb_ram', 'Schulterstoß', 12, 1, 8, { anim: 'dash', turn: 1.8, active: 0.95, lunge: 12, recover: 0.9, unblockable: true, telegraph: { k: 'rect', l: 13.4, w: 2.8 }, tags: ['charge', 'heavy'], ...rush({ dmg: 1.25, width: 1.4, knockback: 3, stunOnWall: 2 }) }),
  // Splitter fliegen im weiten Bogen. Wer hinter einem Rumpf steht, bekommt nichts ab.
  heavy('wb_hail', 'Splitterhagel', 14, 1.7, 12, { anim: 'throw', turn: 1.2, recover: 1, unblockable: true, telegraph: { k: 'cone', r: HAIL.r, arc: HAIL.arc }, tags: ['heavy', 'hail'], onActive: ({ w, a, aim }) => {
    w.emit({ type: 'fx', fx: 'splinter_hail', x: a.x, z: a.z, r: HAIL.r, element: 'physical', dir: aim }); const c = cover(w, a); for (const h of aliveHeroes(w)) if (dist(a.x, a.z, h.x, h.z) < HAIL.r && Math.abs(angleDiff(aim, angleTo(a.x, a.z, h.x, h.z))) < HAIL.arc / 2 && !between(a, h, c)) w.damage(a, h, { amount: 1.35, element: 'physical', heavy: true, unblockable: true, status: [{ id: 'bleed', dur: 4 }] });
  } }),
  // Er kappt die Taue: Masten stürzen quer über den Platz.
  heavy('wb_masts', 'Masten fällen', 99, 1.1, 15, { aim: 'self', anim: 'roar', turn: 0, recover: 0.8, telegraph: null, onActive: ({ w, a }) => {
    const c = arenaOf(w, a); inTurn(a, 'mast', visibleHeroes(w, a), 3).forEach((h, i) => { const d = w.rng.range(0, Math.PI * 2), p = lane(c, h.x, h.z, d); area(w, a, { x: p.x, z: p.z, rot: d, shape: { k: 'rect', l: p.l, w: 2.4 }, look: 'mast_fall', element: 'physical', arm: 1.5 + i * 0.7, dmg: 1.3, heavy: true, knockback: 1.6 }); });
  } }),
  heavy('wb_crew', 'Alle Mann an Deck', 99, 1, 26, { aim: 'self', anim: 'summon', turn: 0, recover: 0.6, telegraph: null, tags: ['summon'], onActive: ({ w, a }) => { const n = Math.max(1, Math.min(3, aliveHeroes(w).length)); callMinions(w, a, 'wreck_sailor', n, n, 4); } }),
);
reg(Enemies, thingDef('boat_hull', 'Angespülter Bootsrumpf', 'Hinter ihm treffen euch keine Splitter. Schlägt Rurik ihn entzwei, steckt seine Axt fest.', 420, 1.1),
  bossDef('wreck_bosun', 'Rurik, der Bootsmann', 'Zerlegt jedes Boot', 'Kapitänin Runa hat ihm befohlen, alle Boote zu zerlegen, damit niemand heimfährt. Den Befehl hat nie jemand aufgehoben.', 'Die Axt steckt im Holz. Neben ihm liegt ein Boot, das er nicht mehr angerührt hat.', {
    hp: 6900, power: 24, armor: 28, speed: 2.8, radius: 1.2, scale: 1.9, poise: 440, xp: 240, resist: { lightning: -0.2, ice: 0.2 }, abilities: ['wb_chop', 'wb_split', 'wb_ram', 'wb_hail', 'wb_masts', 'wb_crew'],
  }));
Enemies.get('wreck_bosun').boss!.phases = [0.5];
