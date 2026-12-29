import type { GameSession } from '../contracts/app';
import { EXPEDITION_REGIONS } from '../contracts/ids';
import type { Actor, SimEvent } from '../contracts/sim';
import { Abilities } from '../sim/registry';
import { BossClock } from './bossClock';
import { Danger } from './danger';
import type { Desk, Part, Scene } from './desk';
import { Foes } from './foes';
import { gift, giftSounds } from './gifts';
import { Hits } from './hits';
import { Kits, signsOf } from './kits';
import { CORE, CORE_LOOPS, DEEP, RARE, bossAhead, bossSounds, fewSounds, foeSounds, headsOf, kitSounds, midbossSounds, midsOf, strangerSounds } from './preload';
import { Midbosses } from './midbosses';
import { Self } from './self';
import { Shots } from './shots';
import { ZoneWatch } from './zones';

/**
 * Klangregie des Kampfes. Ereignisse sammeln die Teile, geordnet wird einmal je Bild:
 * danger (was droht) · hits (Treffer) · kits (Fähigkeiten) · self (eigene Lage) · foes · shots · zones · bossClock.
 */
export class Combat implements Part {
  private danger = new Danger(); private hits = new Hits(); private kits = new Kits(); private self = new Self(); private foes = new Foes(); private shots = new Shots(); private zones = new ZoneWatch(); private boss = new BossClock(); private mids = new Midbosses();
  private parts = [this.danger, this.hits, this.kits, this.self, this.foes, this.shots, this.zones, this.boss, this.mids];
  /** Fähigkeiten, die ein Partner schon gezeigt hat: Dem Koop-Gast fehlt dessen Belegung. */ private seen = new Set<string>();
  reset() { this.seen.clear(); for (const p of this.parts) p.reset(); }
  /** Angehaltene Welt: Warnungen enden; geht es weiter, melden sie sich mit der Restzeit neu. */ rest(desk: Desk) { this.danger.rest(desk); desk.stop('heart', 0.1); }
  handle(e: SimEvent, g: GameSession, desk: Desk) {
    const find = (id: number): Actor | undefined => g.state.actors.find((a) => a.id === id), me = find(g.localId); this.self.handle(e, me, find, desk);
    if (e.type === 'hit') { if (!e.dot) { if (e.dstId === g.localId) { if (!e.blocked) desk.duck.trigger(e.heavy ? 'heavyHurt' : 'hurt'); } else if (e.srcId === g.localId && e.heavy) desk.duck.trigger('heavyHit'); } const to = find(e.dstId); this.hits.handle(e, me, find(e.srcId), to, desk); if (to?.midboss && (e.heavy || e.crit) && !e.dot && to.hp > 0) this.mids.struck(to, desk); if (to?.boss && e.heavy && !e.dot && !e.shielded && to.hp > 0) this.boss.struck(to, desk); return; }
    if (this.boss.handle(e, find, desk) || this.mids.handle(e, find, desk)) return;
    if (e.type === 'cast') { const a = find(e.actorId), d = Abilities.find(e.ability); if (a && d && a.team === 'heroes') { if (a.kind === 'player' && a !== me && d.slot !== 'light') this.seen.add(d.id); this.kits.cast(e, a, d, me, desk); return; } }
    else if (e.type === 'synergy') { this.kits.synergy(e, me, desk); return; } else if (e.type === 'fx' && (this.kits.fx(e, me, desk) || gift(e, me, desk))) return;
    this.foes.handle(e, me, find, desk);
  }
  update(s: Scene, desk: Desk) {
    const { landed } = this.hits; this.hits.boost = this.boss.exposed ? OPEN : 0; this.danger.update(s, desk); this.kits.update(s, landed, desk); this.hits.flush(s, desk); this.self.update(s, desk); this.foes.update(s, desk); this.shots.update(s, desk); this.zones.update(s, desk); this.boss.update(s, landed, desk); this.mids.update(s, desk);
  }
  wants(s: Scene) {
    const { regionId } = s.g.state.spec, boss = bossAhead(s), hub = regionId === 'hub', mates = s.g.state.actors.filter((a) => a.team === 'heroes' && a.kind === 'player' && a.id !== s.me?.id);
    // Schon in der Heimatbasis: Der erste Kampf beginnt oft Sekunden nach dem Betreten. Darum liegen auch die Warnzeichen aller Gebiete bereit; der Rest kommt mit der Wahl des Ziels.
    return [...(s.me ? kitSounds(s.me) : []), ...giftSounds(s.me, s.g.state.actors), ...CORE, ...(s.speaker ? [] : DEEP), ...CORE_LOOPS, ...(boss ? bossSounds(boss, s.boss ? headsOf(s) : 1) : []), ...(hub ? warnings() : s.boss?.boss ? [] : boss ? fewSounds(regionId) : foeSounds(regionId)), ...(hub ? [] : strangerSounds(s.g)), ...(mates.length || s.g.state.actors.some((a) => a.kind === 'companion') ? ['sy_coop'] : []), ...mates.flatMap((a) => kitSounds(a, true)), ...[...this.seen].flatMap(signsOf), ...midsOf(s.g.state.actors).flatMap(midbossSounds), 'step_water', ...RARE]; // nass werden klingt auch ohne Schritt
  }
}
/** Warnzeichen der Gegner aller Gebiete */ const warnings = () => [...new Set(EXPEDITION_REGIONS.flatMap(foeSounds).filter((n) => n.startsWith('dg_')))];
/** Im Schadensfenster klingen eigene Treffer voller, dB */ const OPEN = 2;
