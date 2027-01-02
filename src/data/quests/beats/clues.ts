/**
 * Hinweise: Mehrere gleiche Dinge, nur eines ist echt. Zum echten führt eine Spur am Boden, das sieht man sofort. Ein falsches zerfällt, und Gegner kommen.
 */
import { exact } from '../../../core/exact';
import type { Interactable } from '../../../contracts/sim';
import { TAU } from '../../../core/math';
import { beatThing, spots, trail } from '../../../sim/world/quests/beatmap';
import { addBeat, targetOf, thingsOf } from '../../../sim/world/quests/beats';
import { spawnNamed } from '../../../sim/world/quests/named';
import { fx } from '../../events/kit';
import { falseAfter } from '../afterKinds';
import { battle, fighting, say, troops } from './kit';

/** Leben eines Trugbilds, Anteil am echten */ const PHANTOM = 0.06;
addBeat('clues', {
  calm: true, call: 'Nur eines ist echt! Folgt der Spur am Boden.',
  place(p) {
    if (p.hunt) return; const t = p.s.c.interactables.find((i) => i.kind === 'quest' && i.data.n === p.n), look = p.opts.look ?? t?.data.look ?? p.looks.decoy, /* große Wurzeln brauchen mehr Abstand */ apart = Math.max(4, (t?.data.scale ?? 1) * 2.5);
    spots(p, Math.min(4, p.opts.count ?? 3), { from: 0.45, to: 0.76, gap: apart, mark: apart }).forEach((at, k) => beatThing(p, 'decoy', at, { look, k, prompt: p.opts.prompt ?? 'Untersuchen', hold: 1, body: true, scale: t?.data.scale, data: { ...(t?.data.form !== undefined ? { form: t.data.form } : null), ...(look === 'rift' ? { after: falseAfter(look) } : null) } }));
    // Die Spur kommt vom Eingang her und endet genau am echten Ziel
    const s = p.s, gate = p.entry, side = s.rng.chance(0.5) ? 1 : -1, mid = { x: (gate.x + s.x) / 2 + (s.z - gate.z) * 0.18 * side, z: (gate.z + s.z) / 2 - (s.x - gate.x) * 0.18 * side }; trail(p, [gate, mid, s.w(0, 1.5)], 'steps', p.opts.trace);
  },
  start(w, b) {
    if (b.quarry) { const a = w.actor(b.quarry); if (!a) return; b.mem.ids = [1, 2].map((k) => { const an = a.facing + (k * TAU) / 3, p = w.freeSpot(a.x + exact.sin(an) * 4, a.z + exact.cos(an) * 4, a.radius), o = spawnNamed(w, a.mem.named, p.x, p.z, b.room.id); o.stats.maxHp = o.hp = Math.max(1, Math.round(o.stats.maxHp * PHANTOM)); /* auch das Höchstleben: Sonst holt ein einziger Heilzauber ein Trugbild auf ein Viertel zurück */ o.mem.phantom = true; o.stats.power *= 0.4; o.mem.alert = true; return o.id; }); say(w, 'Trugbilder! Nur einer ist echt, die anderen vergehen schnell.', 'bad'); return; }
    battle(w, b, troops(w, b, 0.8, 0.75), { kind: 'guard' });
    for (const i of thingsOf(w, b, 'decoy')) if (b.step & (1 << i.data.k)) Object.assign(i, { state: 2 }).data.after = falseAfter(i.data.look); // nach dem Umzug: Zerfallenes bleibt zerfallen
  },
  open: (w, b) => !b.quarry && !fighting(w, b), touch: 'Untersuchen',
  can: (w, b, i) => i.data.role === 'decoy' && i.state === 0 && !fighting(w, b),
  use(w, b, i: Interactable) { i.state = 2; i.prompt = ''; i.data.after = falseAfter(i.data.look); b.step |= 1 << i.data.k; fx(w, i, 'soul_release', 'shadow', 2.5); w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.4 }); say(w, 'Das war nicht das Richtige! Achtet auf die Spur.', 'bad'); battle(w, b, troops(w, b, 0.6)); },
  aim: (w, b) => (b.quarry ? null : { text: fighting(w, b) ? 'Besiegt die Wächter' : b.opts.line ?? 'Folgt der Spur zum echten Ziel', at: fighting(w, b) ? b.room : targetOf(w, b) ?? b.room }),
  end(w, b) { for (const id of (b.mem.ids ?? []) as number[]) { const a = w.actor(id); if (a && !a.dead) { fx(w, a, 'mist_step', 'shadow', 1.5); w.removeActor(id); } } },
});
