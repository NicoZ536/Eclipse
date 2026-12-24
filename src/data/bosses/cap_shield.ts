/** Baldur, der Schildherr: ein Torflügel mit einem Mann dahinter. Von vorn hält der Schild alles ab, umdrehen kann er sich nur langsam. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { groundWave, fan } from '../../sim/ai/kit';
import { CAPTAINS } from '../hunts/captains';
import { rush } from '../../sim/ai/bosses/captain';
import { bossDef, heavy } from './kit';

const ram = rush({ dmg: 1.35, width: 1.7, knockback: 3.4 });
reg(Abilities,
  heavy('bd_bash', 'Schildstoß', 3.4, 0.85, 2.2, { anim: 'thrust', turn: 1.1, lunge: 1.4, hits: [{ at: 0.08, shape: { k: 'cone', r: 3.4, arc: 1.7 }, damage: 1, heavy: true, knockback: 3 }], telegraph: { k: 'cone', r: 4.4, arc: 1.5 } }),
  // Er hebt den Schild über den Kopf: Danach steckt er im Boden, und vorn ist Baldur für einen Moment offen.
  heavy('bd_gate', 'Tor zuschlagen', 4.6, 1.15, 5.5, { anim: 'slam', turn: 1.1, recover: 1.7, unblockable: true, hits: [{ at: 0, shape: { k: 'rect', l: 5, w: 3.4 }, damage: 1.6, heavy: true, knockback: 1.6, fx: 'gate_slam' }],
    onActive: ({ w, a, aim }) => { w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.8 }); if ((a.boss?.phase ?? 1) > 1) for (const o of [-0.4, 0.4]) groundWave(w, a, aim + o, { look: 'cobble_burst', element: 'physical', len: 7, width: 1.6, speed: 10, from: 5, arm: 0.4, dmg: 0.8 }); } }),
  heavy('bd_ram', 'Das Tor einrennen', 15, 1.1, 9, { anim: 'dash', turn: 1.3, active: 1.35, lunge: 17, recover: 1, unblockable: true, telegraph: { k: 'rect', l: 18.6, w: 3.4 }, tags: ['charge', 'heavy'], ...ram }),
  // Versteck: kurze Läufe, zwei hintereinander. An die Wand kommt er nur noch, wenn man ihn dorthin lockt.
  heavy('bd_shove', 'Kurzer Anlauf', 9, 0.9, 7, { anim: 'dash', turn: 1.5, active: 0.7, lunge: 9, recover: 0.6, unblockable: true, telegraph: { k: 'rect', l: 10.6, w: 3.4 }, tags: ['charge', 'heavy'], ...ram }),
  heavy('bd_swing', 'Schild herumreißen', 3.4, 1.15, 7, { anim: 'spin', aim: 'self', turn: 0, active: 0.4, recover: 0.9, telegraph: { k: 'circle', r: 3.7 }, hits: [{ at: 0.1, shape: { k: 'circle', r: 3.7 }, damage: 1.05, heavy: true, knockback: 3.4, fx: 'gate_swing' }] }),
  heavy('bd_planks', 'Bretter werfen', 15, 0.9, 6, { anim: 'throw', turn: 1.8, recover: 0.7, telegraph: { k: 'cone', r: 9, arc: 0.9 }, onActive: ({ w, a, aim }) => { const two = (a.boss?.phase ?? 1) > 1; fan(w, a, two ? 5 : 3, two ? 1 : 0.7, { look: 'gate_plank', element: 'physical', dir: aim, speed: 12, dmg: 0.75, radius: 0.45, life: 1.2, heavy: true, knockback: 1 }); } }),
);
reg(Enemies, bossDef('cap_shield', CAPTAINS.cap_shield.name, 'Trägt das Stadttor vor sich her', CAPTAINS.cap_shield.about, 'Das Stadttor von Valtheris hängt wieder in seinen Angeln.', {
  hp: 4500, power: 25, armor: 26, speed: 2.7, radius: 1.15, scale: 1.8, poise: 460, xp: 230, abilities: ['bd_bash', 'bd_gate', 'bd_ram', 'bd_shove', 'bd_swing', 'bd_planks'],
}));
Enemies.get('cap_shield').boss!.phases = [0.5];
