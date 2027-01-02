/**
 * Auftauen (Frostkrone): Das Ziel steckt im Eis. Im Raum stehen drei Feuerschalen; je mehr davon brennen, desto schneller taut es. Alle paar Sekunden bläst der Wind die
 * Schale aus, bei der gerade niemand steht. Die Schalen sind echte: Sie wärmen die Helden, schmelzen Eispanzer, und Frostweberinnen löschen sie.
 */
import { exact } from '../../../core/exact';
import type { Interactable } from '../../../contracts/sim';
import { clamp, dist } from '../../../core/math';
import { setBowl } from '../../../sim/world/cold';
import { spots, beatThing } from '../../../sim/world/quests/beatmap';
import { addBeat, endBeat, targetOf, thingsOf, type Beat } from '../../../sim/world/quests/beats';
import type { World } from '../../../sim/World';
import { fx } from '../../events/kit';
import { battle, running, say, troops } from './kit';

/** So lange dauert es mit drei brennenden Schalen, s */ const TIME = 26; /** so viel schneller, wenn niemand mehr angreift: Sonst stünde man nur daneben */ const QUIET = 3; /** Der Wind bläst alle … s eine Schale aus, bei der im Umkreis von … m niemand steht */ const GUST = 13, NEAR = 5; /** So lange braucht der Begleiter zum Anzünden, s */ const HELP = 1.6;
const FULL = 90;
const bowlsOf = (w: World, b: Beat): Interactable[] => w.state.interactables.filter((i) => i.kind === 'firebowl' && i.data.thaw === b.n);
const nearest = (l: Interactable[], at?: { x: number; z: number }) => (at ? [...l].sort((p, q) => dist(p.x, p.z, at.x, at.z) - dist(q.x, q.z, at.x, at.z)) : l)[0];

addBeat('thaw', {
  call: 'Es ist festgefroren. Zündet die Feuerschalen an, dann taut es auf!',
  place(p) {
    for (const at of spots(p, clamp(p.opts.count ?? 3, 2, 3), { from: 0.46, to: 0.74, gap: 7, mark: 4.6, clear: 1.7 })) p.s.c.thing('firebowl', at.x, at.z, { prompt: 'Feuer entzünden', hold: 1, radius: 0.9, state: 0, roomId: p.room.id, data: { thaw: p.n } });
    // Drei Eiszacken um das Ziel, je Drittel verschwindet einer
    const goal = p.s.c.interactables.find((i) => i.kind === 'quest' && i.data.n === p.n), far = Math.max(2.4, (goal?.radius ?? 0) + 1); // um ein großes Ziel steht das Eis weiter draußen
    for (const k of [0, 1, 2]) { const a = Math.PI * (0.62 + k * 0.38), at = p.s.w(exact.sin(a) * far, exact.cos(a) * far); beatThing(p, 'ice', at, { look: 'ice_spire', k, radius: 0.4, scale: 0.75 }); }
  },
  start(w, b) { battle(w, b, troops(w, b, 0.75, 0.75)); b.mem.p = b.step / FULL; b.mem.gust = GUST; },
  update(w, b, dt) {
    const l = bowlsOf(w, b), lit = l.filter((i) => i.state === 1), t = targetOf(w, b) ?? b.room; if (!l.length) { if (!running(w, b)) endBeat(w, b); return; }
    if (b.mem.p < 1) {
      b.mem.p = Math.min(1, b.mem.p + (dt / TIME) * (lit.length / l.length) * (running(w, b) ? 1 : QUIET)); b.step = Math.floor(b.mem.p * FULL);
      if (b.t > b.mem.gust) { b.mem.gust = b.t + GUST; const out = running(w, b) ? lit.filter((i) => !w.heroes.some((h) => w.isAlive(h) && dist(h.x, h.z, i.x, i.z) < NEAR)) : []; if (out.length) { const i = w.rng.pick(out); setBowl(w, i, false); if (!b.mem.told) { b.mem.told = true; say(w, 'Der Wind hat ein Feuer ausgeblasen. Zündet es wieder an!', 'bad'); } } }
      for (const i of thingsOf(w, b, 'ice')) if (i.state === 0 && b.mem.p >= (i.data.k + 1) / 3) { fx(w, i, 'ice_break', 'ice', 2); w.state.interactables = w.state.interactables.filter((o) => o !== i); }
      if (b.mem.p >= 1) { w.emit({ type: 'shake', x: t.x, z: t.z, power: 0.4 }); say(w, 'Das Eis ist geschmolzen!', 'good'); }
      const c = w.heroes.find((h) => h.kind === 'companion' && w.isAlive(h)), i = c && l.find((o) => o.state === 0 && dist(o.x, o.z, c.x, c.z) < 2.2); b.mem.hand = i ? (b.mem.hand ?? 0) + dt : 0; if (i && b.mem.hand > HELP) { b.mem.hand = 0; setBowl(w, i, true); }
    } else if (!running(w, b)) endBeat(w, b);
  },
  help(w, b, a) { const i = b.mem.p < 1 ? nearest(bowlsOf(w, b).filter((o) => o.state === 0), a) : undefined; return i && a.hp > a.stats.maxHp * 0.4 ? { x: i.x + (b.room.x > i.x ? 1.4 : -1.4), z: i.z + (b.room.z > i.z ? 1 : -1) } : null; },
  aim(w, b) {
    if (b.quarry) return null; if (b.mem.p >= 1) return { text: 'Besiegt die Übrigen', at: b.room }; const l = bowlsOf(w, b), out = l.filter((i) => i.state === 0), lit = l.length - out.length;
    return { text: `${b.opts.line ?? 'Zündet die Feuerschalen an'} (${lit}/${l.length}) · ${Math.round((b.mem.p ?? 0) * 100)} %`, at: nearest(out, w.players.find((p) => w.isAlive(p))) ?? targetOf(w, b) ?? b.room };
  },
  end(w, b) { const ice = new Set(thingsOf(w, b, 'ice')); if (ice.size) w.state.interactables = w.state.interactables.filter((i) => !ice.has(i)); },
});
