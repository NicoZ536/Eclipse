/** Waffen des Wächters. */
import { Abilities, reg } from '../../../sim/registry';
import { circle, cone, hit, rect, st } from '../build';
import { weapon } from './weapon';

reg(
  Abilities,
  ...weapon({
    type: 'sword_shield',
    cls: 'guardian',
    range: 2.6,
    chain: [
      { t: [0.13, 0.1, 0.22], anim: 'attack1', lunge: 0.7, hits: [hit({ shape: cone(2.8, 2.3), damage: 0.75, knockback: 0.25, poise: 14 })] },
      { t: [0.12, 0.1, 0.22], anim: 'attack2', lunge: 0.7, hits: [hit({ shape: cone(2.8, 2.3), damage: 0.8, knockback: 0.25, poise: 14 })] },
      { t: [0.18, 0.12, 0.3], anim: 'thrust', lunge: 1.2, hits: [hit({ shape: rect(3.5, 1.7), damage: 1.3, knockback: 0.9, poise: 26 })] },
    ],
    heavy: {
      name: 'Eidschlag',
      desc: 'Du schlägst hinter dem Schild hervor zu und verursachst 220 % Schaden. Dabei bist du kaum zu unterbrechen.',
      t: [0.32, 0.14, 0.34],
      anim: 'heavy',
      lunge: 1.2,
      armored: true,
      hits: [hit({ shape: cone(3.2, 1.9), damage: 2.2, heavy: true, knockback: 1.4, poise: 46 })],
    },
  }),
  ...weapon({
    type: 'hammer',
    cls: 'guardian',
    range: 2.9,
    chain: [
      { t: [0.24, 0.12, 0.3], anim: 'sweep', lunge: 0.8, hits: [hit({ shape: cone(3, 2.2), damage: 1.2, knockback: 0.7, poise: 28 })] },
      { t: [0.22, 0.12, 0.3], anim: 'attack2', lunge: 0.8, hits: [hit({ shape: cone(3, 2.2), damage: 1.3, knockback: 0.7, poise: 28 })] },
      {
        t: [0.3, 0.12, 0.42],
        anim: 'slam',
        lunge: 0.6,
        commit: 0.2,
        tags: ['aoe'],
        hits: [hit({ shape: circle(2.4, 1.7), damage: 1.95, heavy: true, knockback: 0.8, poise: 52, fx: 'slam' })],
      },
    ],
    heavy: {
      name: 'Grabenbrecher',
      desc: 'Du zertrümmerst den Boden vor dir und verursachst 340 % Schaden. Kein anderer Schlag trifft die Haltung so hart, aber er braucht Zeit.',
      t: [0.52, 0.14, 0.46],
      anim: 'slam',
      lunge: 0.8,
      stamina: 28,
      armored: true,
      tags: ['aoe'],
      hits: [hit({ shape: circle(3.3, 1.8), damage: 3.4, heavy: true, knockback: 1.6, poise: 85, fx: 'slam' })],
    },
  }),
  ...weapon({
    type: 'greatsword',
    cls: 'guardian',
    range: 3.3,
    chain: [
      { t: [0.2, 0.13, 0.28], anim: 'sweep', lunge: 0.8, hits: [hit({ shape: cone(3.6, 2.8), damage: 1, knockback: 0.4, poise: 20 })] },
      { t: [0.18, 0.13, 0.28], anim: 'attack2', lunge: 0.8, hits: [hit({ shape: cone(3.6, 2.8), damage: 1.05, knockback: 0.4, poise: 20 })] },
      {
        t: [0.22, 0.2, 0.34],
        anim: 'spin',
        lunge: 0.5,
        move: 0.5,
        tags: ['aoe'],
        hits: [
          hit({ shape: circle(3.5), damage: 0.7, knockback: 0.1, poise: 16 }),
          hit({ at: 0.13, shape: circle(3.5), damage: 0.9, knockback: 0.9, poise: 22 }),
        ],
      },
    ],
    heavy: {
      name: 'Schneisenhieb',
      desc: 'Du machst einen weiten Ausfallschritt und schneidest durch alles vor dir. Das verursacht 260 % Schaden und 2 Stapel Blutung für 4 s.',
      t: [0.36, 0.16, 0.36],
      anim: 'thrust',
      lunge: 2.6,
      stamina: 24,
      hits: [hit({ at: 0.06, shape: rect(4.4, 1.9), damage: 2.6, heavy: true, knockback: 1, poise: 44, status: [st('bleed', 4, 2)] })],
    },
  }),
);
