import type { GameSession } from '../contracts/app';
import type { SimEvent } from '../contracts/sim';
import { Regions } from '../sim/registry';
import { combatCues, combatDucks } from './combatCues';
import type { Desk, Part, Scene } from './desk';
import { CORE, RARE, bossSounds, foeSounds, kitSounds } from './preload';
import { ZoneWatch } from './zones';

/** Klangregie des Kampfes. Block B arbeitet hier und in combatCues.ts, zones.ts. */
export class Combat implements Part {
  private zones = new ZoneWatch();
  reset() { this.zones.reset(); }
  handle(e: SimEvent, g: GameSession, desk: Desk) { combatCues(e, g, desk.play); combatDucks(e, g, desk.duck); }
  update(s: Scene, desk: Desk) { this.zones.update(s.g.state, desk.play); desk.duck.hold('downed', !!s.me?.downed); }
  wants(s: Scene) {
    const { regionId } = s.g.state.spec, boss = s.boss?.boss?.id ?? (sealBroken(s.g) ? bossOf(regionId) : null);
    return [...(s.me ? kitSounds(s.me) : []), ...CORE, ...(boss ? bossSounds(boss) : []), ...foeSounds(regionId), ...RARE];
  }
}

/** Bossklänge kommen mit dem ersten gebrochenen Siegel, damit am Tor schon alles liegt. */
const bossOf = (region: string) => Regions.find(region)?.boss ?? null;
const sealBroken = (g: GameSession) => !!g.map?.rooms.some((r) => r.tags.includes('key') && g.state.run.cleared.includes(r.id));
