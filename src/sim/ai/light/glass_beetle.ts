/** Glaskäfer: Der geschlossene Panzer hält viel ab. Trifft ihn der Strahl, bricht er ihn nach 1 s in drei Bahnen und steht danach 4 s offen. */
import type { EffectDef } from '../../../contracts/defs';
import { angleTo } from '../../../core/math';
import { Abilities, reg } from '../../registry';
import { foe } from '../../../data/enemies/abilities';
import { onLit } from '../../world/beam';
import { brain, press } from '../enemies';
import { area } from '../kit';
import { requestSlot, use } from '../tactics';
import { cone, enemy, lane, rayLen, res, trait } from './kit';

/** Bahnen, Winkel dazwischen, Vorwarnung, Dauer des offenen Panzers */ export const PRISM = { n: 3, turn: 0.6, arm: 1, open: 4, len: 11 } as const;
/** Anteil, der durch das geschlossene Glas kommt */ const GLASS = 0.62;
export const shell: EffectDef = { id: 'light_shell', incoming: ({ w, a, source }) => {
  if (a.mem.openTo > w.state.time) return 1; if (source && source !== a && !(a.mem.clinkAt > w.state.time)) { a.mem.clinkAt = w.state.time + 0.25; w.emit({ type: 'fx', fx: 'glass_clink', x: a.x, z: a.z, r: 0.8, element: 'physical', dir: angleTo(a.x, a.z, source.x, source.z) }); } return GLASS;
} };
reg(Abilities,
  foe('gb_pincer', 'Zangenbiss', 2.4, 0.75, 2.2, { turn: 2.4, recover: 0.8, hits: [cone(2.9, 1.3, 1.25, { knockback: 0.8 })] }),
  foe('gb_rush', 'Panzerstoß', 5.4, 0.85, 7, { anim: 'dash', turn: 2, lunge: 4.5, active: 0.35, recover: 0.9, telegraph: { k: 'rect', l: 5.6, w: 1.7 }, tags: ['heavy'], hits: [lane(1.7, 1.7, 1.4, { at: 0.3, heavy: true, knockback: 2 })] }),
  // Die Bahnen liegen vom ersten Augenblick an fest: So lange, wie das Glas glüht, kann man hinausgehen.
  foe('gb_prism', 'Licht brechen', 99, PRISM.arm, 8, { element: 'arcane', anim: 'cast', armored: true, telegraph: null, move: 0, turn: 0, recover: 0.8, tags: ['light'],
    onStart: ({ w, a, aim }) => { w.emit({ type: 'fx', fx: 'prism_catch', x: a.x, z: a.z, r: 1.2, element: 'arcane' }); for (let i = 0; i < PRISM.n; i++) { const d = aim + (i - 1) * PRISM.turn; area(w, a, { x: a.x, z: a.z, rot: d, shape: { k: 'rect', l: rayLen(w, a.x, a.z, d, PRISM.len), w: 1.3 }, look: 'prism_ray', element: 'arcane', arm: PRISM.arm, life: 0.35, dmg: 1, tags: ['light'] }); } },
    onActive: ({ w, a }) => { a.mem.openTo = w.state.time + PRISM.open; w.status(a, 'vulnerable', PRISM.open); w.spawnZone({ look: 'shell_open', element: 'arcane', team: a.team, ownerId: a.id, followId: a.id, x: a.x, z: a.z, shape: { k: 'circle', r: 1.1 }, life: PRISM.open, tags: ['mark'] }); } }),
);
enemy('glass_beetle', 'Glaskäfer', 'Sein Rückenpanzer aus trübem Glas hält viel aus. Trifft ihn das Turmlicht, wirft er es in drei Bahnen zurück, und danach steht der Panzer offen.', 'beast', 'tank', { hp: 540, power: 32, armor: 42, speed: 2.6, radius: 0.8, scale: 1.2, poise: 95, xp: 27, abilities: ['gb_pincer', 'gb_rush', 'gb_prism'], sense: 12, keep: 1.6, cost: 3.5, resist: res({ fire: 0.3, lightning: -0.35 }) });
onLit('glass_beetle', (_w, a, s) => { a.mem.caught = s.lit; });
brain('glass_beetle', (c) => {
  const { a } = c; if (a.mem.caught && (a.cooldowns.gb_prism ?? 0) <= 0) { a.mem.next = 0; if (use(c, 'gb_prism', [0.4, 0.8], { sight: false })) return; }
  if (requestSlot(c)) { if (c.gap > 1.8 && use(c, 'gb_rush', [1, 1.9])) return; if (use(c, 'gb_pincer', [1, 2])) return; } press(c, 3);
}, (_w, a) => trait(a, shell));
