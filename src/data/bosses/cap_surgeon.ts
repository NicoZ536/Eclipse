/** Doktor Veit, der Feldscher: bleibt auf Abstand, schneidet schnell und lässt sich von seinen Flaschen heilen. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { arenaOf, arenaPoint } from '../../sim/ai/bosses/core';
import { placeThing, thingDef } from '../../sim/ai/bosses/captain';
import { area, fan } from '../../sim/ai/kit';
import { visibleHeroes } from '../../sim/ai/senses';
import { inTurn, isGroup } from '../../sim/party';
import { CAPTAINS } from '../hunts/captains';
import { bossDef, heavy } from './kit';

/** So lange reicht der Inhalt der Flaschen */ export const FULL = 16;
reg(Abilities,
  heavy('vt_scalpel', 'Saubere Schnitte', 3, 0.8, 2, { anim: 'attack3', turn: 2.8, active: 0.5, recover: 0.5, lunge: 1.4, telegraph: { k: 'cone', r: 4.2, arc: 1.5 }, hits: [0.1, 0.4].map((at) => ({ at, shape: { k: 'cone' as const, r: 3.1, arc: 1.5 }, damage: 0.6, heavy: true, status: [{ id: 'bleed' as const, dur: 3 }] })) }),
  heavy('vt_saw', 'Knochensäge', 5.6, 1.1, 6, { anim: 'heavy', turn: 1.7, active: 0.3, lunge: 2.6, recover: 1.1, unblockable: true, telegraph: { k: 'rect', l: 6.6, w: 1.9 }, hits: [{ at: 0.24, shape: { k: 'rect', l: 4, w: 1.9 }, damage: 1.4, heavy: true, knockback: 1.2 }] }),
  heavy('vt_syringe', 'Spritzen werfen', 14, 0.8, 4, { element: 'poison', anim: 'throw', turn: 2.6, recover: 0.6, telegraph: null, onActive: ({ w, a, aim }) => { const n = (a.boss?.phase ?? 1) > 1 ? 5 : 3; fan(w, a, n, n * 0.2, { look: 'syringe', element: 'poison', dir: aim, speed: 12, dmg: 0.42, radius: 0.35, life: 1.3, status: [{ id: 'weaken', dur: 3 }] }); } }),
  // Schlafmittel: Die Wolke bleibt liegen und macht müde Beine.
  heavy('vt_ether', 'Schlafmittel', 15, 0.9, 9, { element: 'poison', anim: 'castUp', turn: 2.4, recover: 0.6, telegraph: null, onActive: ({ w, a }) => {
    const all = visibleHeroes(w, a), hs = isGroup(w) ? inTurn(a, 'ether', all, 3) : all; for (const h of hs) { const x = h.x + h.vx * 0.3, z = h.z + h.vz * 0.3; w.emit({ type: 'fx', fx: 'ether_throw', x: a.x, z: a.z, r: 0.5, element: 'poison', x2: x, z2: z }); area(w, a, { x, z, shape: { k: 'circle', r: 2.4 }, look: 'ether_cloud', element: 'poison', arm: 1.1, life: 4, every: 0.5, dmg: 0.2, status: [{ id: 'slow', dur: 0.8 }] }); }
  } }),
  heavy('vt_flasks', 'Medizin aufstellen', 99, 1.2, 25, { element: 'spirit', aim: 'self', anim: 'summon', turn: 0, recover: 0.7, telegraph: null, tags: ['summon'], onActive: ({ w, a }) => {
    const c = arenaOf(w, a), base = w.rng.range(-Math.PI, Math.PI), far = Math.min(c.r - 2.5, (a.boss?.phase ?? 1) > 1 ? 7 : 5), ids: number[] = [];
    for (let i = 0; i < 3; i++) { const p = arenaPoint({ w, arena: c }, base + (i / 3) * Math.PI * 2, far, 0.6), f = placeThing(w, a, 'tonic_flask', p.x, p.z); ids.push(f.id); w.emit({ type: 'fx', fx: 'flask_set', x: a.x, z: a.z, r: 1, element: 'spirit', x2: f.x, z2: f.z }); area(w, a, { x: f.x, z: f.z, shape: { k: 'circle', r: 1.3 }, look: 'flask_glow', element: 'spirit', arm: 0, life: FULL + 0.5, follow: f.id, tags: ['mark'] }); }
    a.mem.flasks = ids; a.mem.flaskEnd = w.state.time + FULL; a.mem.smashed = 0;
  } }),
  heavy('vt_step', 'Abstand, bitte', 3.4, 0.45, 7, { anim: 'dodge', armored: false, turn: 3, active: 0.4, lunge: -5.5, recover: 0.2, telegraph: null, tags: ['move'] }),
);
reg(Enemies,
  thingDef('tonic_flask', 'Veits Medizin', 'Heilt Doktor Veit und seine Leute. Zerschlagen verletzt sie ihn.', 85, 0.45),
  bossDef('cap_surgeon', CAPTAINS.cap_surgeon.name, 'Hält jeden wach', CAPTAINS.cap_surgeon.about, 'Zum ersten Mal seit hundert Jahren schläft er aus.', {
    hp: 4500, power: 21, armor: 18, speed: 3.4, radius: 0.85, scale: 1.7, poise: 340, xp: 230, resist: { poison: 0.5 }, abilities: ['vt_scalpel', 'vt_saw', 'vt_syringe', 'vt_ether', 'vt_flasks', 'vt_step'],
  }));
Enemies.get('cap_surgeon').boss!.phases = [0.5];
