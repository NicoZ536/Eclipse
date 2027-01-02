/**
 * Beschuss: Steine, Wasser oder Glut stürzen im festen Takt herab, jeder Einschlag ist über eine Sekunde vorher zu sehen. Das Ziel ist sofort nutzbar: gleich hindurch
 * oder abwarten, das entscheidet ihr. Was herabfällt, trifft auch die Gegner.
 */
import { exact } from '../../../core/exact';
import { TAU } from '../../../core/math';
import { addBeat, endBeat, targetOf } from '../../../sim/world/quests/beats';
import { battle, here, running, say, strike, troops } from './kit';

/** Takt und Vorwarnung, s; so lange dauert es, s */ const EVERY = 2.6, ARM = 1.25, LAST = 45, R = 2.1;
addBeat('falling', {
  call: 'Achtung, von oben! Bleibt in Bewegung und lockt Gegner in die Einschläge.',
  start(w, b) { b.mem.next = 1.2; battle(w, b, troops(w, b, 0.7, 0.6, 0.5)); },
  update(w, b) {
    if (!b.quarry && b.t > LAST && !running(w, b)) { say(w, 'Es ist vorbei.', 'good'); endBeat(w, b); return; } if (b.t < b.mem.next || b.t > LAST + 20) return; b.mem.next = b.t + EVERY; const heroes = here(w, b, 3); if (!heroes.length) return;
    const n = b.mem.n = (b.mem.n ?? 0) + 1, o = { look: b.opts.mode ?? b.looks.fall.look, element: b.opts.mode === 'rockfall' ? 'physical' as const /* Steine bleiben Steine, auch wo sonst Wasser oder Glut kommt */ : b.looks.fall.element, r: R, arm: ARM, hurt: 0.13, foes: 0.3 };
    for (const h of heroes) strike(w, h, o); // einer genau dort, wo man steht: Stillstehen lohnt nie
    const turn = n * 0.83, dirs = 3; for (let k = 0; k < dirs; k++) { const a = turn + (k / dirs) * TAU, d = b.room.r * (n % 2 ? 0.35 : 0.68); const at = { x: b.room.x + exact.sin(a) * d, z: b.room.z + exact.cos(a) * d }; if (heroes.every((h) => exact.hypot(h.x - at.x, h.z - at.z) > R * 2.1)) strike(w, at, o); }
  },
  open: () => true, touch: 'Schnell zugreifen',
  aim: (w, b) => (b.quarry ? null : { text: `${b.opts.line ?? 'Weicht aus und bleibt in Bewegung'}`, at: targetOf(w, b) ?? b.room }),
});
