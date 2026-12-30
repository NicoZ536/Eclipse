import { LocalSession } from '../../../../app/LocalSession';
import type { Actor, MapSpec, PlayerSetup, SimEvent } from '../../../../contracts/sim';
import type { ClassId } from '../../../../contracts/ids';
import type { ProfileSave } from '../../../../contracts/meta';
import { buildSetup } from '../../../../meta/setup';
import type { World } from '../../../../sim/World';
import { resolveAt, solidAt } from '../../../../sim/movement';
import type { Kit, Start } from '../../../game/kit';
import { Guards, EVERY } from '../../recorder/guards';
import { Tape, type TapeFile } from '../../recorder/tape';
import type { LoadOptions, LoadRun } from '../shape';
import { type Bot, makeBot } from './bot';
import { profileFor, stronger } from './hero';

const CLASSES: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'];
/** Ein Lauf ohne Bild: dieselbe Welt, dieselbe Karte und derselbe Held wie im Spiel, so schnell wie der Rechner kann. */
export class SilentRun {
  readonly world: World; private heroes: Actor[]; private bot: Bot; private tape: Tape; private finds = new Map<string, number>(); private guards: Guards; private spent = 0; private end: number; error = '';
  constructor(kit: Kit, private o: LoadOptions, readonly seed: number) {
    const quest = o.quest ? kit.catalog.quests.find((q) => q.id === o.quest) : undefined; if (o.quest && !quest) throw new Error(`Den Auftrag „${o.quest}“ gibt es nicht.`);
    const profile: ProfileSave = profileFor(o.cls as ClassId, o.level), hero = profile.characters[0]!, app = kit.app as unknown as { specOf(...a: unknown[]): MapSpec }, spec: MapSpec = { ...app.specOf(o.region, o.difficulty, seed, quest?.spec ?? null), seed };
    const setup = buildSetup(profile, hero), s = new LocalSession(spec, setup, profile.settings.companion), w = (this.world = s.world), me = w.actor(s.localId)!; this.end = Math.round(o.minutes * 3600);
    const start: Start = { place: 'run', region: spec.regionId, difficulty: spec.difficulty, seed, ...(quest ? { quest: quest.id } : {}) };
    this.tape = new Tape({ start, spec: structuredClone(spec), profile, project: {}, hero: { id: me.id, name: me.name, cls: o.cls, level: o.level } }, { build: '', browser: '', screen: 'ohne Bild gerechnet', gpu: '', at: Date.now() }); this.tape.begin(w.state, this.rng());
    if (o.strength !== 1) { const strong: PlayerSetup = stronger(setup, o.strength); w.command(me.id, { cmd: 'setup', setup: strong }); this.tape.orders.push({ t: 1, c: { cmd: 'setup', setup: structuredClone(strong) } }); }
    this.heroes = [me]; for (let i = 1; i < o.party; i++) { const cls = CLASSES[(CLASSES.indexOf(o.cls as ClassId) + i) % CLASSES.length]!, p = profileFor(cls, o.level); this.heroes.push(w.addPlayer(stronger(buildSetup(p, p.characters[0]!), o.strength), i as 1)); }
    const real = w.command.bind(w); w.command = (id, c) => { if (id === me.id) this.tape.orders.push({ t: w.state.tick + 1, c: structuredClone(c) }); real(id, c); };
    this.bot = makeBot(w, this.heroes, (thing, by) => this.tape.tools.push({ t: w.state.tick + 1, id: 'thing.use', args: [thing, by] })); this.guards = new Guards((_g, text) => this.finds.set(text, (this.finds.get(text) ?? 0) + 1)); w.drain();
  }
  private rng() { return (this.world.rng as unknown as { s: number }).s; }
  /** Rechnet höchstens `ms` lang weiter; true = fertig */
  advance(ms: number): boolean {
    const w = this.world, me = this.heroes[0]!, from = performance.now(); let done = false;
    try {
      while (!(done = w.state.run.phase !== 'active' || !!this.bot.stuck || w.state.tick >= this.end)) {
        this.bot.before(); w.step(); const events: SimEvent[] = w.drain(); this.bot.after(events); this.tape.step(w.inputs.get(me.id)!, w.state, this.rng());
        if (w.state.tick % EVERY === 0) this.guards.look(w.state, { buried: (a) => (a.x < 0 || a.z < 0 || a.x > w.map.w || a.z > w.map.h ? 'outside' : solidAt(w.map, a.x, a.z) || resolveAt(w.map, [], a.x, a.z, a.radius * 0.35).hit ? 'wall' : null) });
        if ((w.state.tick & 15) === 0 && performance.now() - from > ms) break;
      }
    } catch (e) { this.error = (e as Error).stack ?? String(e); done = true; }
    this.spent += performance.now() - from; return done;
  }
  result(): LoadRun {
    const { state, map } = this.world, l = state.run.loot[this.heroes[0]!.id], p = state.run.phase, finds = [...this.finds].map(([t, n]) => (n > 1 ? `${t} (${n}×)` : t));
    return { seed: this.seed, end: this.error ? 'Fehler' : p === 'victory' ? 'Sieg' : p === 'failed' ? 'Niederlage' : this.bot.stuck ? 'hängt fest' : 'Zeit um', minutes: state.tick / 3600, kills: l?.kills ?? 0, downs: this.bot.downs, rooms: `${state.run.discovered.length}/${map.rooms.length}`, tick: this.spent / Math.max(1, state.tick), text: this.error.split('\n')[0] || this.bot.stuck, finds };
  }
  /** Der Lauf als Aufzeichnung, zum Ansehen im Spiel. Nur allein: Eine Gruppe lässt sich im Bild nicht nachspielen. */
  file(): TapeFile | null { if (this.heroes.length > 1) return null; this.tape.name = `Lauf mit Startwert ${this.seed}`; return this.tape.toFile(); }
}
