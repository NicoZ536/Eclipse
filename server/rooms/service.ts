import type { MapSpec } from '../../src/contracts/sim';
import type { RunReceipt, RunResult } from '../../src/contracts/net';
import { morningBrief } from '../../src/net/morning';
import { Fault } from '../fault';
import type { RunShare } from '../ports';
import type { Helper } from '../worker/jobs';
import type { RoomBackend, RunStart } from './backend';

const share = (r: RunResult): RunShare => ({ run: { time: r.run.time, cleared: r.run.cleared, secrets: r.run.secrets, bossDown: r.run.bossDown, ...(r.run.fires ? { fires: r.run.fires } : {}), ...(r.run.doors ? { doors: r.run.doors, doorsClean: r.run.doorsClean, tricked: r.run.tricked } : {}), ...(r.run.frozen ? { frozen: true } : {}), ...(r.run.bells ? { bells: r.run.bells } : {}), ...(r.run.heard ? { heard: true } : {}), ...(r.run.through ? { through: true } : {}), ...(r.run.quest ? { quest: r.run.quest } : {}), ...(r.run.tracks ? { tracks: r.run.tracks } : {}), ...(r.run.hunted ? { hunted: true } : {}), ...(r.run.cranks ? { cranks: r.run.cranks } : {}), ...(r.run.scorched ? { scorched: true } : {}), ...(r.run.climb ? { climb: r.run.climb } : {}), ...(r.run.sea ? { sea: r.run.sea } : {}), ...morningBrief(r.run) }, loot: r.loot, story: r.story, party: r.party, outcome: r.phase === 'lost' ? 'disconnected' : r.phase });
const start = (r: RunStart) => ({ id: r.runId, region: r.region, difficulty: r.difficulty, seed: r.seed, players: r.players.map((p) => ({ accountId: Number(p.accountId), characterId: p.characterId })) });
const missing = (e: unknown) => e instanceof Fault && e.code === 'not_found';

/** Konten und Spielstände der Räume, über den Helfer mit der Datenbank. Kennung eines Kontos ist hier seine innere Nummer als Text. */
export class ServiceBackend implements RoomBackend {
  constructor(private helper: Helper, /** Fassung, deren Regeln zählen; ohne Angabe die, mit der das Konto gerade spielt */ private sum?: string) {}
  async hero(accountId: string, characterId: string, rev = 0) {
    try { return await this.helper.hero(Number(accountId), characterId, rev, this.sum); } catch (e) { if (missing(e)) return 'no_save' as const; throw e; }
  }
  map(spec: MapSpec) { return this.helper.map(spec, this.sum); }
  async openRun(r: RunStart) { await this.helper.runOpen(start(r), this.sum); }
  adoptRun(r: RunStart, from: Parameters<RoomBackend['adoptRun']>[1]) { return this.helper.runAdopt(start(r), { accountId: Number(from.accountId), openRun: from.openRun, share: share(from.result) }, this.sum); }
  knownRun(runId: string, accountId: string) { return this.helper.runKnown(runId, Number(accountId)); }
  async cancelRun(runId: string, accountId: string) { await this.helper.runCancel(runId, Number(accountId)); }
  async checkpoint(runId: string, l: { accountId: string; result: RunResult }[]) { if (l.length) await this.helper.runCheckpoint(runId, l.map((x) => ({ accountId: Number(x.accountId), share: share(x.result) }))); }
  wear(runId: string, accountId: string, w: Parameters<RoomBackend['wear']>[2], r: RunResult) { return this.helper.runWear(runId, Number(accountId), w, share(r)); }
  /** null: Das Konto oder der Charakter ist inzwischen gelöscht. */
  async bookRun(runId: string, accountId: string, r: RunResult): Promise<RunReceipt | null> { try { return await this.helper.runBook(runId, Number(accountId), share(r)); } catch (e) { if (missing(e)) return null; throw e; } }
}
