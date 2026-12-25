/**
 * Nebel (Nebelmeer): Er verschluckt den ganzen Platz. Drei Laternen lassen sich anzünden, jede brennt nur eine Weile. In ihrem Licht sind die Ertrunkenen verwundbar; draußen trifft man
 * sie kaum, und wer zu lange dort steht, nach dem greifen Hände. Man kämpft also im Licht und zieht weiter, bevor es ausgeht. Dieselbe Regel gilt in Runas letzter Kampfphase.
 */
import type { Actor, Interactable, Zone } from '../../../contracts/sim';
import { dist } from '../../../core/math';
import { beatThing, spots } from '../../../sim/world/quests/beatmap';
import { addBeat, endBeat, thingsOf, type Beat } from '../../../sim/world/quests/beats';
import type { World } from '../../../sim/World';
import { fx } from '../../events/kit';
import { battle, foesHere, here, removeZone, running, say, strike, troops } from './kit';

/** Halbmesser des Lichts, Brenndauer, s */ const R = 4.4, BURN = 17; /** So lange lässt der Nebel jemanden draußen in Ruhe, s; zu Beginn länger, damit alle eine Laterne finden */ const GRASP = 3.2, FIRST = 8;
/** Kürzer als so lange dauert es nie, s */ const LEAST = 22;
const lamps = (w: World, b: Beat): Interactable[] => thingsOf(w, b, 'lamp');
const lights = (w: World, b: Beat): Zone[] => w.state.zones.filter((z) => z.mem.fogLamp === b.n);
const lit = (w: World, b: Beat, a: { x: number; z: number }, pad = 0) => lights(w, b).some((z) => dist(z.x, z.z, a.x, a.z) < R + pad);
const nearest = <T extends { x: number; z: number }>(l: T[], a: { x: number; z: number }): T | undefined => [...l].sort((p, q) => dist(p.x, p.z, a.x, a.z) - dist(q.x, q.z, a.x, a.z))[0];
const kindle = (w: World, b: Beat, i: Interactable) => { i.state = 1; i.prompt = ''; w.spawnZone({ look: 'lamp_light', element: 'fire', team: 'heroes', ownerId: 0, x: i.x, z: i.z, shape: { k: 'circle', r: R }, life: BURN, tags: ['mark', 'light'], mem: { fogLamp: b.n, k: i.data.k } }); fx(w, i, 'bowl_lit', 'fire', 3); };

addBeat('fog', {
  call: 'Nebel zieht auf! Zündet die Laternen an und kämpft in ihrem Licht.',
  place(p) { spots(p, 3, { from: 0.4, to: 0.64, clear: 1.3, gap: 7, mark: 3.4 }).forEach((at, k) => beatThing(p, 'lamp', at, { look: 'lantern', k, prompt: 'Laterne anzünden', hold: 0.5, body: true, radius: 1.2 })); },
  start(w, b) { const { x, z, r } = b.room; b.mem.fog = w.spawnZone({ look: 'deck_fog', element: 'shadow', team: 'foes', ownerId: 0, x, z, shape: { k: 'circle', r: r + 1 }, life: 1e6, tags: ['mark'] }).id; b.mem.out = {}; battle(w, b, troops(w, b, 0.7, 0.6, 0.55)); },
  update(w, b, dt) {
    if (b.quarry) return; const burning = lights(w, b); for (const i of lamps(w, b)) if (i.state === 1 && !burning.some((z) => z.mem.k === i.data.k)) { i.state = 0; i.prompt = 'Laterne anzünden'; fx(w, i, 'rune_off', 'arcane', 1.2); }
    const out = b.mem.out as Record<number, number>; for (const h of here(w, b)) { if (lit(w, b, h, 0.4)) { out[h.id] = 0; continue; } out[h.id] = (out[h.id] ?? GRASP - FIRST) + dt; if (out[h.id]! < GRASP) continue; out[h.id] = 0.8; if (!b.mem.told) { b.mem.told = true; say(w, 'Im Nebel greifen Hände nach euch! Lauft ins Licht einer Laterne.', 'bad'); } strike(w, h, { look: 'fog_hands', element: 'shadow', r: 1.7, arm: 1, hurt: 0.1, foes: 0 }); }
    if ((b.mem.veil = (b.mem.veil ?? 0) - dt) <= 0) { b.mem.veil = 0.3; for (const a of foesHere(w, b)) w.status(a, lit(w, b, a) ? 'vulnerable' : 'fortify', 0.5); }
    if (b.t > LEAST && !running(w, b)) endBeat(w, b);
  },
  use(w, b, i) { if (i.state === 0) kindle(w, b, i); },
  can: (_w, _b, i) => i.state === 0,
  /** Der Begleiter bleibt im Licht */ help: (w, b, a) => { if (lit(w, b, a, -1.2)) return null; const z = nearest(lights(w, b), a); return z ? { x: z.x, z: z.z } : null; },
  aim(w, b) {
    if (b.quarry) return null; const p: Actor | undefined = w.players.find((o) => w.isAlive(o)), at = p ?? b.room, text = b.opts.line ?? 'Bleibt im Licht der Laternen', left = Math.ceil(LEAST - b.t), dark = nearest(lamps(w, b).filter((i) => i.state === 0), at), /* wer im Licht steht, bleibt bei seinem; wer eins sucht, geht zu dem, das am längsten brennt: So springt der Pfeil nicht */ light = lit(w, b, at) ? nearest(lights(w, b), at) : [...lights(w, b)].sort((x, y) => y.life - y.t - x.life + x.t)[0];
    if (!light || light.life - light.t < 3) return { text: 'Zündet eine Laterne an', at: dark ?? light ?? b.room }; return { text: `${text}${!running(w, b) && left > 0 ? ` · ${left} s` : ''}`, at: light };
  },
  end(w, b, quiet) { removeZone(w, b.mem.fog); w.state.zones = w.state.zones.filter((z) => z.mem.fogLamp !== b.n); if (!quiet) say(w, 'Der Nebel zieht ab.', 'good'); },
});
