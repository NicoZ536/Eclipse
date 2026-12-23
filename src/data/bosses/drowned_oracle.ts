/** Das Ertrunkene Orakel: Tränen, Geysire und Flutwellen, dann Spiegelbilder, zuletzt der Blick. Mechaniken: sim/ai/bosses/drowned_oracle. */
import { Abilities, Enemies, Summons, reg } from '../../sim/registry';
import { dist } from '../../core/math';
import { area, blink, fan, shot } from '../../sim/ai/kit';
import { aliveHeroes } from '../../sim/ai/util';
import { arenaOf, arenaPoint } from '../../sim/ai/bosses/core';
import { crossTide, drown, DROWN, GAZE, gaze, mirrors, surge, visibleHeroes } from '../../sim/ai/bosses/drowned_oracle';
import { inTurn, isGroup } from '../../sim/party';
import { bossDef, heavy } from './kit';

const ice = { element: 'ice' as const, anim: 'cast' as const }, channel = { element: 'ice' as const, anim: 'channel' as const, aim: 'self' as const, turn: 0, telegraph: null, unblockable: true, tags: ['heavy', 'mechanic'] };
const wet = (dur: number) => ({ id: 'wet' as const, dur });
reg(Abilities,
  // Tränen: langsam und zielsuchend, abwechselnd auf alle Helden verteilt
  heavy('do_tears', 'Tränen', 16, 0.8, 4, { ...ice, telegraph: null, recover: 0.6, onActive: ({ w, a, aim }) => {
    const hs = visibleHeroes(w, a), n = a.boss!.phase + 2, group = isGroup(w); // in der Gruppe reihum über die Würfe hinweg: Drei Tränen reichen nicht für vier
    for (let i = 0; i < n; i++) shot(w, a, { look: 'oracle_tear', element: 'ice', dir: aim + (i - (n - 1) / 2) * 0.55, speed: 4.3 + i * 0.25, radius: 0.42, life: 5.5, homing: 1.15, targetId: hs.length ? (group ? inTurn(a, 'tear', hs, 1)[0]! : hs[i % hs.length]!).id : 0, dmg: 0.62, status: [wet(6)] });
  } }),
  heavy('do_lash', 'Gezeitenpeitsche', 5, 0.85, 3, { ...ice, anim: 'sweep', turn: 2.4, hits: [{ at: 0.04, shape: { k: 'cone', r: 5.2, arc: 2 }, damage: 1.2, heavy: true, knockback: 2.8, status: [wet(6)], fx: 'water_lash' }] }),
  // Geysire: unter jedem Helden, dann dort, wo er gleich sein wird
  heavy('do_geysers', 'Geysire', 18, 0.8, 8, { ...ice, anim: 'castGround', telegraph: null, recover: 0.5, onActive: ({ w, a }) => {
    const c = arenaOf(w, a), put = (x: number, z: number, arm: number) => area(w, a, { x, z, shape: { k: 'circle', r: 1.9 }, look: 'geyser', element: 'ice', arm, life: 0.3, dmg: 0.95, heavy: true, knockback: 1, status: [wet(6)] }), all = visibleHeroes(w, a), hs = all.length > 3 ? inTurn(a, 'geyser', all, 3) : all, late = a.boss!.phase > 1;
    for (const h of hs) { put(h.x, h.z, 0.95); put(h.x + h.vx * 0.8, h.z + h.vz * 0.8, 1.5); if (late) put(h.x + h.vx * 1.6, h.z + h.vz * 1.6, 2.1); } for (let i = 0; i < (late ? 7 : 5); i++) { const an = w.rng.range(0, 6.283), r = c.r * Math.sqrt(w.rng.range(0.05, 0.85)); put(c.x + Math.sin(an) * r, c.z + Math.cos(an) * r, 1.1 + i * 0.16); }
  } }),
  heavy('do_tide', 'Flutwelle', 30, 0.9, 11, { ...ice, anim: 'castGround', telegraph: null, recover: 0.5, onStart: ({ w, a, aim }) => { const d = aim + w.rng.range(-0.6, 0.6); surge(w, a, d); w.emit({ type: 'fx', fx: 'tide_call', x: a.x, z: a.z, r: 2, element: 'ice', dir: d }); } }),
  heavy('do_crosstide', 'Gegenflut', 30, 1.1, 13, { ...ice, anim: 'castGround', telegraph: null, recover: 0.6, onStart: ({ w, a, aim }) => { crossTide(w, a, aim + w.rng.range(-0.6, 0.6)); w.emit({ type: 'fx', fx: 'tide_call', x: a.x, z: a.z, r: 2, element: 'ice', dir: aim }); } }),
  // Unterströmung: zieht heran, dann bricht das Wasser um sie herum auf
  heavy('do_undertow', 'Unterströmung', 9, 1.5, 12, { ...ice, aim: 'self', anim: 'channel', turn: 0, recover: 0.9, unblockable: true, hits: [{ at: 0, shape: { k: 'circle', r: 4.6 }, damage: 1.35, heavy: true, knockback: 2.5, status: [wet(6)], fx: 'water_burst' }],
    onStart: ({ w, a }) => { w.spawnZone({ look: 'undertow', element: 'ice', team: a.team, ownerId: a.id, x: a.x, z: a.z, shape: { k: 'circle', r: 10 }, arm: 0, life: 1.4, followId: a.id, tags: ['global', 'pull'], mem: { pull: 1.5 } }); } }),
  // Nebelschritt: entkommt der Bedrängnis und lässt eine kalte Quelle zurück
  heavy('do_fade', 'Nebelschritt', 5, 0.45, 14, { ...ice, aim: 'self', anim: 'dash', turn: 0, telegraph: null, tags: [], active: 0.1, recover: 0.35, onActive: ({ w, a }) => {
    const c = arenaOf(w, a), hs = aliveHeroes(w), x = a.x, z = a.z, away = (p: { x: number; z: number }) => Math.min(20, ...hs.map((h) => dist(h.x, h.z, p.x, p.z))), base = w.rng.range(0, 6.283);
    const spots = [0, 1, 2, 3, 4, 5].map((i) => arenaPoint({ w, arena: c }, base + i * 1.047, c.r * 0.68, a.radius)).sort((p, q) => away(q) - away(p)); for (const p of spots) if (blink(w, a, p.x, p.z, c, 'tide_step', 'ice')) break;
    area(w, a, { x, z, shape: { k: 'circle', r: 2.6 }, look: 'cold_spring', element: 'ice', arm: 0.9, life: 2.4, every: 0.6, dmg: 0.4, status: [wet(4), { id: 'chill', dur: 2.5 }] });
  } }),
  // Vorzeichen
  heavy('do_mirrors', 'Spiegelbilder', 99, 1, 0, { ...channel, recover: 0.5, onActive: ({ w, a }) => mirrors(w, a) }),
  heavy('do_drown', 'Ertränkte Stille', 99, DROWN, 0, { ...channel, recover: 1.2, onStart: ({ w, a }) => drown(w, a) }),
  heavy('do_gaze', 'Der Blick', 99, GAZE.warn, 0, { ...channel, element: 'arcane', active: GAZE.life, recover: 1.4, onStart: ({ w, a }) => gaze(w, a) }),
  // Angriff der Abbilder: matter, nicht zielsuchender Fächer
  heavy('do_echo', 'Matter Tropfen', 20, 0.9, 1, { ...ice, armored: false, telegraph: null, recover: 0.5, tags: [], onActive: ({ w, a, aim }) => fan(w, a, 3, 0.6, { look: 'echo_tear', element: 'ice', dir: aim, speed: 5.5, radius: 0.32, life: 3, dmg: 0.3 }) }),
);
reg(Summons, { id: 'mirror_image', name: 'Spiegelbild', brain: 'mirror_image', hp: 105, power: 1, speed: 2.6, radius: 0.9, scale: 2.2, life: 20, abilities: ['do_echo'] });
reg(Enemies, bossDef('drowned_oracle', 'Das Ertrunkene Orakel', 'Sie hat alle vor Karhaz gewarnt', 'Sie wusste, dass Karhaz die Sonne stehlen will, aber niemand hat ihr geglaubt. Er hat ihr Heiligtum überflutet, und sie ist ertrunken.', 'Endlich hat ihr jemand zugehört. Sie hat euch verraten, dass Karhaz noch lebt.', {
  hp: 10700, power: 24, armor: 22, speed: 3, radius: 1.1, scale: 2.4, keep: 6, xp: 720, abilities: ['do_tears', 'do_lash', 'do_geysers', 'do_tide', 'do_crosstide', 'do_undertow', 'do_fade', 'do_mirrors', 'do_drown', 'do_gaze'], resist: { ice: 0.35, lightning: -0.2, fire: 0.1 },
}));
