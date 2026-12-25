/** Waffen des Seelenrufers. */
import { Abilities, reg } from '../../../sim/registry';
import { alliesNear, spiritsOf } from '../../../sim/combat/kit';
import { circle, cone, hit, shoot, st } from '../build';
import { weapon } from './weapon';

/** Ruf des Totems: Verlängerung je Schlag und wie oft sie je Geist wirkt. */
const TOTEM = { life: 3, times: 3 };

reg(
  Abilities,
  ...weapon({
    type: 'soulstaff',
    cls: 'soulcaller',
    range: 10,
    element: 'spirit',
    ranged: true,
    chain: [
      {
        t: [0.13, 0.05, 0.18],
        anim: 'attack1',
        move: 0.5,
        fire: (c) => shoot(c, { look: 'soul_ray', amount: 0.7, speed: 26, range: 11, radius: 0.35, pierce: 2, poise: 8 }),
      },
      {
        t: [0.13, 0.05, 0.18],
        anim: 'attack2',
        move: 0.5,
        fire: (c) => shoot(c, { look: 'soul_ray', amount: 0.7, speed: 26, range: 11, radius: 0.35, pierce: 2, poise: 8 }),
      },
      {
        t: [0.18, 0.08, 0.24],
        anim: 'castUp',
        fire: (c) => {
          for (const s of [-0.5, 0.5]) shoot(c, { look: 'soul_ray', amount: 0.6, side: s, speed: 26, range: 11, radius: 0.4, poise: 12, pierce: 2 });
        },
      },
    ],
    heavy: {
      name: 'Seelenwoge',
      desc: 'Eine Woge aus Geisterlicht rollt 6,5 m weit. Gegner erleiden 175 % Schaden, Verbündete vor dir heilt sie um 80 % deiner Kraft.',
      t: [0.34, 0.12, 0.3],
      anim: 'cast',
      range: 6,
      stamina: 20,
      tags: ['aoe'],
      hits: [hit({ shape: cone(6.5, 1.3), damage: 1.75, heavy: true, knockback: 1.2, poise: 34, fx: 'soul_wave' })],
      fire: ({ w, a, aim }) => {
        for (const h of alliesNear(w, a, a.x + Math.sin(aim) * 3.2, a.z + Math.cos(aim) * 3.2, 3.4, false)) w.heal(a, h, a.stats.power * 0.8);
      },
    },
  }),
  ...weapon({
    type: 'totem',
    cls: 'soulcaller',
    range: 2.7,
    element: 'spirit',
    chain: [
      { t: [0.15, 0.1, 0.22], anim: 'attack1', lunge: 0.7, hits: [hit({ shape: cone(2.9, 2), damage: 0.75, knockback: 0.3, poise: 14 })] },
      { t: [0.15, 0.1, 0.22], anim: 'attack2', lunge: 0.7, hits: [hit({ shape: cone(2.9, 2), damage: 0.8, knockback: 0.3, poise: 14 })] },
      {
        t: [0.22, 0.12, 0.32],
        anim: 'slam',
        lunge: 0.8,
        tags: ['aoe'],
        hits: [hit({ shape: circle(2.3, 1.6), damage: 1.2, knockback: 0.7, poise: 26 })],
      },
    ],
    heavy: {
      name: 'Ruf des Totems',
      desc: 'Du rammst den Fokus in den Boden und verursachst 200 % Schaden im Umkreis von 3,4 m. Deine Geister bleiben 3 s länger, jeder höchstens dreimal, und sind 4 s lang in Raserei und Eile.',
      t: [0.34, 0.12, 0.34],
      anim: 'castGround',
      range: 3,
      stamina: 22,
      tags: ['aoe'],
      hits: [hit({ shape: circle(3.4), damage: 2, heavy: true, knockback: 1, poise: 42, fx: 'totem_slam' })],
      fire: ({ w, a }) => {
        for (const s of spiritsOf(w, a)) {
          if ((s.mem.totem = (s.mem.totem ?? 0) + 1) <= TOTEM.times) s.mem.life += TOTEM.life;
          w.status(s, 'enrage', 4, { src: a });
          w.status(s, 'haste', 4, { src: a });
        }
      },
    },
  }),
  ...weapon({
    type: 'cursedbook',
    cls: 'soulcaller',
    range: 9,
    element: 'shadow',
    ranged: true,
    chain: [
      {
        t: [0.12, 0.05, 0.18],
        anim: 'attack1',
        move: 0.55,
        fire: (c) => shoot(c, { look: 'cursed_page', amount: 0.6, speed: 14, range: 10, homing: 4, poise: 7 }),
      },
      {
        t: [0.12, 0.05, 0.18],
        anim: 'attack2',
        move: 0.55,
        fire: (c) => shoot(c, { look: 'cursed_page', amount: 0.6, speed: 14, range: 10, homing: 4, poise: 7 }),
      },
      {
        t: [0.18, 0.06, 0.24],
        anim: 'cast',
        move: 0.45,
        fan: 0.25,
        fire: (c) => {
          for (const s of [-1, 1])
            shoot(c, {
              look: 'cursed_page',
              amount: 0.5,
              dir: c.aim + s * 0.25,
              speed: 14,
              range: 10,
              homing: 5,
              poise: 9,
              status: [st('weaken', 4)],
            });
        },
      },
    ],
    heavy: {
      name: 'Bannkapitel',
      desc: 'Am Zielpunkt schlägt ein verbotenes Kapitel auf. Gegner im Umkreis von 2,8 m erleiden 165 % Schaden, sind 6 s lang verflucht und 3 s lang verwundbar.',
      t: [0.34, 0.1, 0.3],
      anim: 'castGround',
      range: 9,
      stamina: 22,
      aim: 'point',
      tags: ['aoe'],
      hits: [
        hit({
          shape: circle(2.8),
          origin: 'aim',
          damage: 1.65,
          heavy: true,
          poise: 34,
          status: [st('curse', 6), st('vulnerable', 3)],
          fx: 'cursed_chapter',
        }),
      ],
    },
  }),
);
