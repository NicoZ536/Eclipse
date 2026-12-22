/** Einfache Schläge ohne Klassenbindung (Begleiter, Beschwörungen). */
import type { AnimClip } from '../../../contracts/ids';
import { Abilities, reg } from '../../../sim/registry';
import { ability, cone, hit } from '../build';

const basic = (n: 1 | 2 | 3, damage: number, anim: AnimClip) =>
  ability({
    id: `basic_light${n}`,
    name: 'Angriff',
    desc: 'Leichter Angriff.',
    slot: 'light',
    cooldown: 0,
    energy: 0,
    windup: 0.14,
    active: 0.12,
    recover: 0.26,
    hasted: true,
    anim,
    move: 0.25,
    lunge: 0.7,
    range: 2.6,
    next: `basic_light${(n % 3) + 1}`,
    hits: [hit({ shape: cone(2.7, 2.2), damage, knockback: 0.25 })],
    tags: ['light', 'melee'],
  });
reg(
  Abilities,
  basic(1, 1, 'attack1'),
  basic(2, 1.05, 'attack2'),
  basic(3, 1.5, 'attack3'),
  ability({
    id: 'basic_heavy',
    name: 'Schwerer Angriff',
    desc: 'Wuchtiger Schlag.',
    slot: 'heavy',
    cooldown: 0.8,
    energy: 0,
    stamina: 22,
    windup: 0.34,
    active: 0.14,
    recover: 0.36,
    anim: 'heavy',
    lunge: 1.2,
    range: 3,
    hits: [hit({ shape: cone(3.2, 1.9), damage: 2.4, heavy: true, knockback: 1.4, poise: 45 })],
    tags: ['heavy', 'melee'],
  }),
);
