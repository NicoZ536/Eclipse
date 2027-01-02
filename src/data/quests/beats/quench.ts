/**
 * Abschrecken (Aschelande): Das Ziel glüht und ist nicht anzufassen. Im Raum stehen drei Wasserfässer; jedes umgestoßene kühlt es um ein Drittel, und der Dampf
 * verbrüht Gegner daneben. Wer sich zu viel Zeit lässt, dem glüht es wieder auf. Mit jedem Guss kommt eine neue Welle.
 */
import { dist } from '../../../core/math';
import { fightIn } from '../../../sim/world/api';
import { addBeat, endBeat, targetOf, thingsOf, type Beat } from '../../../sim/world/quests/beats';
import { beatThing, spots } from '../../../sim/world/quests/beatmap';
import { fx } from '../../events/kit';
import { battle, troops } from './kit';

/** Güsse, bis es kalt ist */ const COLD = 3; /** nach so vielen Sekunden ohne Guss glüht es wieder auf */ const WARM = 45; /** So lange füllt sich ein Fass wieder, s */ const REFILL = 14; /** Dampf: Umkreis um das Ziel und Anteil am Leben */ const STEAM = 5.5, SCALD = 0.3;
const PROMPT = 'Wasser ausgießen';
const memo = (b: Beat): { t: number; fill: Record<number, number> } => (b.mem.q ??= { t: 0, fill: {} });

addBeat('quench', {
  place(p) { const t = p.s.c.interactables.find((i) => i.kind === 'quest' && i.data.n === p.n); if (t && !p.hunt) t.data.hot = COLD; /* man sieht, dass es glüht */ for (const [k, at] of spots(p, p.opts.count ?? 3, { from: 0.45, to: 0.72, gap: 6, mark: 5 }).entries()) beatThing(p, 'water', at, { look: p.opts.look ?? 'well', k, prompt: p.opts.prompt ?? PROMPT, hold: 0.7, body: true, scale: p.opts.look ? 1 : 0.75 }); },
  call: 'Es glüht noch. Gießt Wasser darauf!',
  start(w, b) { battle(w, b, troops(w, b, 0.6, 0.5, 0.45)); },
  can: (_w, b, i) => i.state === 0 && i.data.role === 'water' && b.step < COLD,
  use(w, b, i) {
    const m = memo(b), t = targetOf(w, b) ?? b.room; i.state = 1; i.prompt = ''; m.fill[i.id] = REFILL; m.t = 0; b.step++; fx(w, i, 'bucket_throw', 'ice', 2.2); fx(w, t, 'bw_bucket', 'ice', STEAM); w.emit({ type: 'shake', x: t.x, z: t.z, power: 0.4 });
    for (const e of w.state.actors) if (e.team === 'foes' && !e.dead && dist(e.x, e.z, t.x, t.z) < STEAM) w.damage(null, e, { amount: e.stats.maxHp * SCALD, flat: true, element: 'fire', secondary: true });
    if (b.step >= COLD) for (const p of w.players) w.toast(p.id, 'Jetzt ist es kalt!', 'good');
  },
  update(w, b, dt) {
    const m = memo(b), goal = targetOf(w, b); if (goal && !b.quarry && goal.data.hot !== COLD - b.step) goal.data.hot = COLD - b.step; if (b.step > 0 && b.step < COLD && (m.t += dt) > WARM) { m.t = 0; b.step--; const t = targetOf(w, b) ?? b.room; fx(w, t, 'ignition', 'fire', 3); for (const p of w.players) w.toast(p.id, 'Es glüht wieder auf!', 'bad'); }
    for (const i of thingsOf(w, b, 'water')) if (m.fill[i.id] !== undefined && (m.fill[i.id]! -= dt) <= 0) { delete m.fill[i.id]; if (b.step < COLD) { i.state = 0; i.prompt = b.opts.prompt ?? PROMPT; } }
    const dry = !thingsOf(w, b, 'water').length; if (!b.quarry && (b.step >= COLD || dry) && !fightIn(w, b.room.id)) endBeat(w, b);
  },
  aim(w, b) { if (b.quarry) return null; if (b.step >= COLD) return { text: 'Besiegt die Wachen', at: b.room }; const l = thingsOf(w, b, 'water').filter((i) => i.state === 0), p = w.players[0]; const next = p ? l.sort((x, y) => dist(x.x, x.z, p.x, p.z) - dist(y.x, y.z, p.x, p.z))[0] : l[0]; return { text: `${b.opts.line ?? 'Gießt Wasser auf die Glut'} (${b.step}/${COLD})`, at: next ?? null }; },
  end(w, b) { const t = targetOf(w, b); if (t) delete t.data.hot; },
  help(w, b) { const t = targetOf(w, b); return t && b.step < COLD ? { x: t.x, z: t.z } : null; },
});
