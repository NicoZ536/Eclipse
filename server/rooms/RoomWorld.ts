import type { LevelMap, MapSpec, PlayerSetup, SimEvent } from '../../src/contracts/sim';
import type { CompanionId } from '../../src/contracts/ids';
import { World, type Seen } from '../../src/sim/World';
import '../../src/data/npcs'; // Gespräche der Bewohner, siehe sim/content
import '../../src/pack/content/rules'; // eingespielter Inhalt des Editors
import '../../src/data/quests/moments'; // Höhepunkte der Aufträge, siehe sim/content
import { HostLink, SIGHT, personal, type Sightings } from '../../src/net/HostLink';
import { SNAP_EVERY, Writer } from '../../src/net/protocol';
import { WorldDiff, encodeSnapshot, eventJson, fullPatch } from '../../src/net/replicate';

const writer = new Writer();

/** Eine Welt auf dem Spielserver mit bis zu vier Spielern. Die Karte kommt vom Helfer; den Kartenbau, ein Drittel des ganzen Programms, laden darum weder Hauptfaden noch Hallen. Was für alle gleich ist, wird je Sendung einmal kodiert. */
export class RoomWorld {
  readonly world: World; links: HostLink[] = []; private diff = new WorldDiff(); private ev: string[] = []; private sentAt = 0; private farAt = 0; private endAt = 0;
  /** Akteur-ID → wen er alles aufgerichtet hat, gezählt für die Abrechnung */ readonly revives = new Map<number, number>();
  /** Orte der Gegner je gesendetem Schnappschuss, gerundet wie auf der Leitung */ private views: Sightings = new Map();
  /** Schritte zwischen zwei Sendungen; bei Überlast mehr */ every = SNAP_EVERY;
  constructor(readonly session: number, spec: MapSpec, map?: LevelMap, /** versetzt das Senden der Räume gegeneinander */ private offset = 0) { if (spec.scene) throw new Error('Szenen gibt es nur allein im Browser'); this.world = new World(spec, map); }
  get state() { return this.world.state; }
  get over() { const p = this.state.run.phase; return p === 'victory' || p === 'failed'; }
  add(setup: PlayerSetup, o?: ConstructorParameters<typeof HostLink>[3]): HostLink { const l = new HostLink(this.world, this.session, setup, o); l.views = this.views; this.links.push(l); return l; }
  remove(l: HostLink) { l.dispose(); this.links = this.links.filter((x) => x !== l); }
  /** Einer allein bekommt seinen Begleiter, ab zweien ruht er. */
  companion(owner: HostLink | null, id: CompanionId) {
    const w = this.world, have = w.state.actors.filter((a) => a.kind === 'companion'); if (this.over) return;
    if (owner && have.some((a) => a.ownerId === owner.player.id && !a.dead)) return; for (const a of have) w.removeActor(a.id);
    if (owner) w.addCompanion(owner.player.id, id, owner.player.level);
  }
  /** Der Dienst hat Schritte ausgelassen. Die Geräte haben sie schon gezeigt: Jeder darf die seinen nachholen, sonst verfielen seine Eingaben und die Figur spränge zurück. */
  late(steps: number) { for (const l of this.links) l.credit(steps); }
  step() {
    const w = this.world, was = this.over; for (const l of this.links) l.beforeTick(); w.step(); const e: SimEvent[] = w.drain(); for (const l of this.links) l.collect(e);
    for (const x of e) if (x.type === 'revived' && x.byId && x.byId !== x.actorId) this.revives.set(x.byId, (this.revives.get(x.byId) ?? 0) + 1);
    if (this.links.some((l) => l.connected)) for (const x of e) if (x.type !== 'step' && !personal(x)) this.ev.push(eventJson(x));
    const s = w.state; if ((this.over && !was) || (s.tick + this.offset) % this.every === 0) this.send();
  }
  private send() {
    const s = this.state, live = this.links.filter((l) => l.connected); if (!live.length) { this.ev.length = 0; return; }
    const p = this.diff.patch(s), all = p ? JSON.stringify(p) : 'null', ev = this.ev.join(','), end = s.tick - this.endAt >= 30; this.ev.length = 0; this.sentAt = s.tick; if (end) this.endAt = s.tick;
    const seen = new Map<number, Seen>(); for (const a of s.actors) if (a.team === 'foes' && !a.dead) seen.set(a.id, { x: Math.round(a.x * 100) / 100, z: Math.round(a.z * 100) / 100, facing: Math.round(((((a.facing / (Math.PI * 2)) % 1) + 1) % 1) * 65535) / 65535 * Math.PI * 2 });
    this.views.set(s.tick, seen); for (const t of this.views.keys()) if (t < s.tick - SIGHT) this.views.delete(t); else break;
    let full: string | null = null, snap: Uint8Array | null = null; const far = live.some((l) => l.fresh) || s.tick - this.farAt >= 30; if (far) this.farAt = s.tick;
    const snapshot = () => (snap ??= encodeSnapshot(writer, s, this.session, live.map((l) => l.player), far));
    for (const l of live) l.fresh ? l.send((full ??= JSON.stringify(fullPatch(s))), '', snapshot, true) : l.send(all, ev, snapshot, end);
  }
}
