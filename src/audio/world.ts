import type { GameSession } from '../contracts/app';
import type { SimEvent } from '../contracts/sim';
import type { Cue, Desk, Part, Point, Scene } from './desk';
import { placeSounds } from './preload';
import { Steps } from './steps';
import { ARENA, worldCues } from './worldCues';

/** Fallen mehrere Tore zugleich, klingen nur die beiden nächsten, leicht versetzt. */ const GATES = 2, STAGGER = [0.04, 0.09] as const;

/** Klangregie der Welt: Schritte, Tore, Beute, Oberfläche im Spiel. Block C arbeitet hier und in worldCues.ts, steps.ts. */
export class WorldPart implements Part {
  private steps = new Steps(); private gates: Cue[] = [];
  reset() { this.steps.reset(); this.gates = []; }
  handle(e: SimEvent, g: GameSession, desk: Desk) {
    if (e.type === 'gate') worldCues(e, g, (c) => this.gates.push(c)); else worldCues(e, g, desk.play);
    if (e.type === 'pickup' && e.playerId === g.localId && e.kind === 'item') { if (e.item?.rarity === 'mythic') desk.duck.trigger('mythic'); else if (e.item?.rarity === 'legendary') desk.duck.trigger('legendary'); }
  }
  update(s: Scene, desk: Desk) {
    if (s.me) { const step = this.steps.update(s.me, s.g.map); if (step) desk.play(step); }
    const boss = s.boss?.boss?.id; if (boss) desk.loop('arena', { name: ARENA[boss], bus: 'world', send: 0 });
    if (this.gates.length) { this.flush(s.me ?? { x: 0, z: 0 }, desk); this.gates = []; }
  }
  wants(s: Scene) { return placeSounds(s.g.state.spec.regionId); }
  private flush(ear: Point, desk: Desk) {
    const far = (c: Cue) => (c.at ? Math.hypot(c.at.x - ear.x, c.at.z - ear.z) : 0); let when = 0;
    for (const c of this.gates.sort((a, b) => far(a) - far(b)).slice(0, GATES)) { desk.play({ ...c, when, limits: [] }); when += STAGGER[0] + Math.random() * (STAGGER[1] - STAGGER[0]); }
  }
}
