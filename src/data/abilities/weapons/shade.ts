/** Waffen des Schattenläufers. */
import type { AbilityCtx } from '../../../contracts/defs';
import { Abilities, reg } from '../../../sim/registry';
import { isFree, lineClear } from '../../../sim/movement';
import { circle, cone, hit, rect, shoot, st } from '../build';
import { weapon } from './weapon';

/** Durchbruch: Am Ziel angekommen, geht es mitten hindurch auf die andere Seite – sofern dort Platz ist. Einmal je Angriff. */
function passThrough({ w, a, aim }: AbilityCtx) {
  if (a.mem.passed === a.action) return;
  const fx = Math.sin(aim),
    fz = Math.cos(aim),
    t = w.nearest(a.x + fx * 0.6, a.z + fz * 0.6, a.radius, (b) => b.team !== a.team);
  if (!t) return;
  const over = (t.x - a.x) * fx + (t.z - a.z) * fz + t.radius + a.radius + 0.2,
    x = a.x + fx * over,
    z = a.z + fz * over;
  if (over < a.radius || !isFree(w, x, z, a.radius) || !lineClear(w, a.x, a.z, x, z)) return;
  a.mem.passed = a.action;
  a.mem.lunge = undefined;
  a.x = x;
  a.z = z; // px/pz bleiben: Die Darstellung zieht die Bewegung durch
  w.emit({ type: 'fx', fx: 'pass_through', x: t.x, z: t.z, r: t.radius + 0.6, element: 'physical', dir: aim });
}
reg(
  Abilities,
  ...weapon({
    type: 'daggers',
    cls: 'shade',
    range: 2,
    chain: [
      {
        t: [0.07, 0.07, 0.16],
        anim: 'attack1',
        lunge: 0.8,
        move: 0.4,
        hits: [hit({ shape: cone(2.4, 2.2), damage: 0.44, knockback: 0.05, poise: 7 })],
      },
      {
        t: [0.07, 0.07, 0.16],
        anim: 'attack2',
        lunge: 0.7,
        move: 0.4,
        hits: [hit({ shape: cone(2.4, 2.2), damage: 0.44, knockback: 0.05, poise: 7 })],
      },
      {
        t: [0.08, 0.12, 0.18],
        anim: 'attack3',
        lunge: 0.8,
        move: 0.4,
        hits: [hit({ shape: cone(2.4, 2.2), damage: 0.32, poise: 6 }), hit({ at: 0.08, shape: cone(2.4, 2.2), damage: 0.36, poise: 6 })],
      },
      {
        t: [0.12, 0.09, 0.24],
        anim: 'thrust',
        lunge: 1.4,
        hits: [hit({ shape: cone(2.6, 1.8), damage: 0.9, knockback: 0.4, poise: 16, status: [st('bleed', 4)] })],
      },
    ],
    heavy: {
      name: 'Zwillingsfang',
      desc: 'Du springst vor und stichst mit beiden Dolchen zu. Sie verursachen 90 % und 100 % Schaden, dazu 2 Stapel Blutung für 5 s.',
      t: [0.2, 0.16, 0.26],
      anim: 'leap',
      lunge: 2.4,
      stamina: 18,
      tags: ['assassin'],
      hits: [
        hit({ at: 0.08, shape: cone(2.5, 1.6), damage: 0.9, heavy: true, poise: 16 }),
        hit({ at: 0.15, shape: cone(2.5, 1.6), damage: 1, heavy: true, knockback: 0.5, poise: 18, status: [st('bleed', 5, 2)] }),
      ],
    },
  }),
  ...weapon({
    type: 'shortsword',
    cls: 'shade',
    range: 2.6,
    chain: [
      { t: [0.1, 0.08, 0.2], anim: 'thrust', lunge: 1, move: 0.35, hits: [hit({ shape: rect(3, 1.1), damage: 0.65, knockback: 0.15, poise: 10 })] },
      {
        t: [0.1, 0.08, 0.2],
        anim: 'attack2',
        lunge: 0.8,
        move: 0.35,
        hits: [hit({ shape: cone(2.7, 2), damage: 0.65, knockback: 0.15, poise: 10 })],
      },
      { t: [0.13, 0.1, 0.24], anim: 'attack3', lunge: 1.5, hits: [hit({ shape: rect(3.4, 1.2), damage: 1.05, knockback: 0.6, poise: 20 })] },
    ],
    heavy: {
      name: 'Durchbruch',
      desc: 'Du stürmst blitzschnell durch das Ziel hindurch und verursachst 200 % Schaden.',
      t: [0.2, 0.18, 0.26],
      anim: 'dash',
      lunge: 3.6,
      stamina: 20,
      tags: ['assassin'],
      hits: [hit({ at: 0.1, shape: rect(3.2, 1.6, -1.6), damage: 2, heavy: true, knockback: 0.3, poise: 34 })],
      tick: passThrough,
    },
  }),
  ...weapon({
    type: 'shadowblades',
    cls: 'shade',
    range: 3,
    element: 'shadow',
    chain: [
      { t: [0.09, 0.08, 0.18], anim: 'attack1', lunge: 0.6, move: 0.4, hits: [hit({ shape: cone(3.1, 1.7), damage: 0.55, poise: 8 })] },
      { t: [0.09, 0.08, 0.18], anim: 'attack2', lunge: 0.6, move: 0.4, hits: [hit({ shape: cone(3.1, 1.7), damage: 0.55, poise: 8 })] },
      { t: [0.1, 0.08, 0.18], anim: 'sweep', lunge: 0.6, move: 0.4, hits: [hit({ shape: cone(3.1, 2), damage: 0.6, poise: 9 })] },
      { t: [0.14, 0.12, 0.26], anim: 'spin', move: 0.5, tags: ['aoe'], hits: [hit({ shape: circle(3), damage: 0.8, knockback: 0.4, poise: 16 })] },
    ],
    heavy: {
      name: 'Schattensichel',
      desc: 'Zwei Schattensicheln fliegen in einer Linie durch alle Gegner. Jede verursacht 95 % Schaden und schwächt 4 s lang.',
      t: [0.24, 0.12, 0.28],
      anim: 'throw',
      range: 9,
      stamina: 20,
      fire: (c) => {
        for (const s of [-0.45, 0.45])
          shoot(c, {
            look: 'shadow_scythe',
            amount: 0.95,
            heavy: true,
            side: s,
            speed: 16,
            range: 9,
            radius: 0.55,
            pierce: 9,
            homing: 0,
            poise: 20,
            status: [st('weaken', 4)],
          });
      },
    },
  }),
);
