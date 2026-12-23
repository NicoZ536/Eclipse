import type { GameSession } from '../contracts/app';
import type { ClassId } from '../contracts/ids';
import type { SimEvent } from '../contracts/sim';
import { Regions } from '../sim/registry';
import type { Cue, Desk, Part, Point, Scene } from './desk';
import { PRIO } from './desk';
import { Finds } from './finds';
import { HubLife, hubSources } from './hub';
import { ELITE, bossAhead, packSounds, placeSounds } from './preload';
import { Scatter } from './scatter';
import { Sources } from './sources';
import { Footwork, GEAR, LAND, WET, treadsOf } from './steps';
import { ARENA, worldCues } from './worldCues';

/** Fallen mehrere Tore zugleich, klingen nur die beiden nächsten, leicht versetzt. */ const GATES = 2, STAGGER = [0.04, 0.09] as const;
/** Das Portal wächst gleich im Bild; sein Klang läuft mit und bleibt knapp unter dem letzten Laut des Bosses, dB */ const UNDER = -1;
/** Der Riegel fällt nach den Toren, in s */ const LOCK = 0.1;
/** Münzreihe: Wer rasch hintereinander aufsammelt, hört je Münze einen halben Ton mehr, höchstens sechs Stufen. */ const RUN = 0.8, STEPS = 6;
/** Im Lauf immer bereit: Beute und Raum, auch wenn sie mitten im Kampf kommen */ const RUN_SOUNDS = ['room_locked', 'drop_common', 'drop_rare', 'drop_epic', 'chest_burst', 'chest_creak', 'break_urn', 'break_barrel', 'drop_legendary', 'drop_mythic', 'ui_boon_offer', 'ui_dialog_next', 'ui_map_open', 'ui_map_close', 'ui_attribute'];
/** Die Finsternis steigt auch ohne Boss mit der Tiefe, in der Zitadelle bis 0,8 */ const DUSK_SOUNDS = ['eclipse_bed', 'eclipse_shift'];

/** Klangregie der Welt: Quellen (sources), Zufall und Wetter (scatter), Heimatbasis (hub), Schritte (steps), Beute und Truhen (finds), Ereignisse (worldCues). */
export class WorldPart implements Part {
  private feet = new Footwork(); private gates: Cue[] = []; private scatter = new Scatter(); private sources = new Sources(hubSources); private hub = new HubLife(); private finds = new Finds(); private locked = false; private now = 0; /** Portal nach dem Boss: null = noch nicht nachgesehen */ private gone: boolean | null = null; private coins = { at: -99, n: 0 };
  reset() { this.feet.reset(); this.gates = []; this.scatter.reset(); this.sources.reset(); this.hub.reset(); this.finds.reset(); this.locked = false; this.gone = null; this.coins = { at: -99, n: 0 }; }
  handle(e: SimEvent, g: GameSession, desk: Desk) {
    if (e.type === 'gate') worldCues(e, g, (c) => this.gates.push(c)); else if (e.type === 'pickup' && e.kind === 'resource' && e.playerId === g.localId) { const rate = this.coin(); worldCues(e, g, (c) => desk.play({ ...c, rate })); } else worldCues(e, g, desk.play);
    if (e.type === 'interact' && e.kind === 'chest') this.finds.chestOpened(this.now);
    else if (e.type === 'room' && e.what === 'locked' && g.map?.rooms?.find((r) => r.id === e.roomId)?.type !== 'boss') this.locked = true;
    else if ((e.type === 'dialog' || e.type === 'dialogClose') && e.playerId === g.localId) this.hub.talking(e.type === 'dialog', desk);
  }
  update(s: Scene, desk: Desk) {
    this.now = s.now ?? 0; this.feet.update(s, desk); if (s.mood) { this.scatter.update(s, desk); this.sources.gust = this.scatter.gust; this.sources.update(s, desk); this.hub.update(s, desk); this.finds.update(s, desk); }
    this.portal(s, desk); const boss = s.boss?.boss?.id; if (boss) desk.loop('arena', { name: ARENA[boss], bus: 'air', send: 0 });
    if (this.gates.length) { this.flush(s.me ?? { x: 0, z: 0 }, desk); this.gates = []; }
    if (this.locked) { this.locked = false; desk.play({ name: 'room_locked', bus: 'world', prio: PRIO.own, when: LOCK }); }
  }
  wants(s: Scene) {
    const { regionId } = s.g.state.spec, gear = GEAR[s.me?.defId as ClassId], base = [...placeSounds(regionId), ...(gear ? [gear] : []), LAND, WET]; if (regionId === 'hub') return [...base, ...RUN_SOUNDS, ...packSounds('basis', true)];
    const region = Regions.find(regionId), late = !!s.boss || s.g.state.run.cleared?.length > 0, feet = [...(region?.enemies ?? []).map((e) => e.id), ...(late && region?.boss ? [region.boss] : [])].flatMap((id) => treadsOf(id));
    return [...base, ...feet, ...RUN_SOUNDS, ...DUSK_SOUNDS, ...(bossAhead(s) ? ['chest_t4', 'portal_build'] : ELITE)]; // die Truhe des Bosses öffnet sich gleich nach dem Kampf
  }
  /** Das Portal zur Heimkehr baut sich auf, wo es steht. Wer später dazukommt, findet es fertig vor. */
  private portal(s: Scene, desk: Desk) {
    const down = !!s.g.state.run?.bossDown, was = this.gone; if (down === was) return; if (!down || was === null) { this.gone = down; return; }
    /* beim Gast kann es ein paar Bilder später eintreffen */ const p = s.g.state.interactables?.find((i) => i.kind === 'exit_portal'); if (!p) return; this.gone = true; desk.play({ name: 'portal_build', bus: 'world', prio: PRIO.own, at: { x: p.x, z: p.z }, far: true, db: UNDER, fallback: 'portal' });
  }
  private coin() { const c = this.coins; c.n = this.now - c.at < RUN ? Math.min(STEPS, c.n + 1) : 0; c.at = this.now; return 2 ** (c.n / 12); }
  private flush(ear: Point, desk: Desk) {
    const far = (c: Cue) => (c.at ? Math.hypot(c.at.x - ear.x, c.at.z - ear.z) : 0); let when = 0;
    for (const c of this.gates.sort((a, b) => far(a) - far(b)).slice(0, GATES)) { desk.play({ ...c, when, limits: [] }); when += STAGGER[0] + Math.random() * (STAGGER[1] - STAGGER[0]); }
  }
}
