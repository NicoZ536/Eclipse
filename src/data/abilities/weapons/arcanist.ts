/** Waffen des Arkanisten. */
import { Abilities, reg } from '../../../sim/registry';
import { field } from '../../../sim/combat/kit';
import { ability, circle, hit, rect, shoot, st } from '../build';
import { type Swing, weapon } from './weapon';

reg(
  Abilities,
  ...weapon({
    type: 'staff',
    cls: 'arcanist',
    range: 11,
    element: 'arcane',
    ranged: true,
    chain: [
      {
        t: [0.14, 0.06, 0.18],
        anim: 'attack1',
        fire: (c) => shoot(c, { look: 'arcane_bolt', amount: 0.7, speed: 19, range: 12, radius: 0.45, pierce: 1, poise: 9 }),
      },
      {
        t: [0.14, 0.06, 0.18],
        anim: 'attack2',
        fire: (c) => shoot(c, { look: 'arcane_bolt', amount: 0.7, speed: 19, range: 12, radius: 0.45, pierce: 1, poise: 9 }),
      },
      {
        t: [0.22, 0.08, 0.26],
        anim: 'castUp',
        fire: (c) => shoot(c, { look: 'arcane_lance', amount: 1.3, speed: 22, range: 13, radius: 0.5, pierce: 3, knockback: 0.7, poise: 20 }),
      },
    ],
    heavy: {
      name: 'Arkaner Strahl',
      desc: 'Ein Strahl durchdringt alles auf 11 m und verursacht 230 % Schaden.',
      t: [0.4, 0.14, 0.32],
      anim: 'cast',
      range: 10,
      stamina: 20,
      move: 0.1,
      hits: [hit({ shape: rect(11, 1.5), damage: 2.3, heavy: true, knockback: 0.8, poise: 38, fx: 'arcane_beam' })],
    },
  }),
  ...weapon({
    type: 'runefocus',
    cls: 'arcanist',
    range: 9,
    element: 'lightning',
    ranged: true,
    chain: [1, 2, 3]
      .map(
        (i): Swing => ({
          t: [0.09, 0.05, 0.13],
          anim: i % 2 ? 'attack1' : 'attack2',
          move: 0.6,
          fire: (c) => shoot(c, { look: 'rune_spark', amount: 0.44, speed: 15, range: 10, homing: 6, poise: 6, side: i % 2 ? 0.3 : -0.3 }),
        }),
      )
      .concat({
        t: [0.14, 0.06, 0.22],
        anim: 'castUp',
        move: 0.5,
        fan: 0.35,
        fire: (c) => {
          for (const s of [-1, 0, 1])
            shoot(c, {
              look: 'rune_spark',
              amount: 0.34,
              dir: c.aim + s * 0.35,
              speed: 15,
              range: 10,
              homing: 6,
              poise: 6,
              status: [st('shock', 5)],
            });
        },
      }),
    heavy: {
      name: 'Runenring',
      desc: 'Du entlädst alle Runen im Umkreis von 3,8 m. Sie verursachen 175 % Schaden und 2 Stapel Elektrisiert für 6 s.',
      t: [0.26, 0.1, 0.28],
      anim: 'castGround',
      range: 3.4,
      stamina: 20,
      tags: ['aoe'],
      hits: [hit({ shape: circle(3.8), damage: 1.75, heavy: true, knockback: 1.8, poise: 34, status: [st('shock', 6, 2)], fx: 'rune_ring' })],
    },
  }),
  ...weapon({
    type: 'crystal',
    cls: 'arcanist',
    range: 10,
    element: 'arcane',
    ranged: true,
    chain: [
      {
        t: [0.24, 0.07, 0.24],
        anim: 'throw',
        move: 0.35,
        tags: ['aoe'],
        fire: (c) =>
          shoot(c, { look: 'crystal_charge', amount: 0.85, speed: 11, range: 10, radius: 0.4, explode: { r: 1.8, amount: 0.6 }, poise: 14 }),
      },
      {
        t: [0.24, 0.07, 0.24],
        anim: 'attack2',
        move: 0.35,
        tags: ['aoe'],
        fire: (c) =>
          shoot(c, { look: 'crystal_charge', amount: 0.85, speed: 11, range: 10, radius: 0.4, explode: { r: 1.8, amount: 0.6 }, poise: 14 }),
      },
      {
        t: [0.32, 0.08, 0.32],
        anim: 'castUp',
        move: 0.25,
        tags: ['aoe'],
        fire: (c) =>
          shoot(c, {
            look: 'crystal_prism',
            amount: 1.45,
            speed: 10,
            range: 10,
            radius: 0.55,
            explode: { r: 2.6, amount: 1.05 },
            knockback: 0.8,
            poise: 26,
          }),
      },
    ],
    heavy: {
      name: 'Splitterwurf',
      desc: 'Am Zielpunkt wächst ein Kristall, der nach 0,45 s zerspringt und 250 % Schaden im Umkreis von 3 m verursacht.',
      t: [0.3, 0.1, 0.32],
      anim: 'throw',
      range: 10,
      stamina: 22,
      aim: 'point',
      tags: ['aoe'],
      fire: ({ w, a, aimX, aimZ, def }) => {
        field(w, a, {
          look: 'crystal_mine',
          element: 'arcane',
          x: aimX,
          z: aimZ,
          r: 3,
          arm: 0.45,
          life: 0.1,
          spec: { amount: 2.5, element: 'arcane', heavy: true, knockback: 1.2, poise: 44, tags: def.tags, ability: def.id },
        });
      },
    },
  }),
);
