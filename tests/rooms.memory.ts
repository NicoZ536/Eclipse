/** Nachbildung von Konten und Spielständen im Arbeitsspeicher, nur für Tests der Räume mit gestellter Uhr. */
import { randomUUID } from 'node:crypto';
import type { RunReceipt, RunResult } from '../src/contracts/net';
import type { ProfileSave } from '../src/contracts/meta';
import type { LevelMap, MapSpec } from '../src/contracts/sim';
import { equipFind } from '../src/meta/actions';
import { bookRun } from '../src/meta/booking';
import { releaseRun } from '../src/meta/run';
import { stampFormat } from '../src/meta/saving/format';
import { inWorldOf } from '../src/meta/worlds';
import { open, restoreRaw, seal } from '../src/meta/saving/envelope';
import { prepareNav } from '../src/sim/ai/nav';
import { generateLevel } from '../src/sim/world/generator';
import type { RoomBackend, RunStart, Worn } from '../server/rooms/backend';
import { heroOf } from '../server/rooms/hero';

export interface MemoryAccount { id: string; name: string; createdAt: number; rev: number; envelope: string }
interface Entry { characterId: string; checkpoint: RunResult | null; receipt: RunReceipt | null; seen: boolean; claimed?: string[] }
export class MemoryBackend implements RoomBackend {
  readonly accounts = new Map<string, MemoryAccount>(); readonly runs = new Map<string, { start: RunStart; entries: Map<string, Entry> }>(); private maps = new Map<string, LevelMap>();
  register(name: string, profile?: ProfileSave): MemoryAccount { const a: MemoryAccount = { id: randomUUID(), name, createdAt: Date.now(), rev: 0, envelope: '' }; this.accounts.set(a.id, a); if (profile) this.store(a, profile); return a; }
  private store(a: MemoryAccount, p: ProfileSave) { a.envelope = seal(stampFormat(p), Date.now(), 'server', Date.now()); return ++a.rev; }
  profile(id: string): ProfileSave | null { const a = this.accounts.get(id), h = open(a?.envelope); return h.state === 'ok' ? restoreRaw(h.raw, h.env.version).profile : null; }
  /** Neue Fassung oder null bei Widerspruch bzw. unlesbarem Stand */
  put(id: string, base: number, envelope: string): number | null { const a = this.accounts.get(id)!; if (a.rev !== base || open(envelope).state !== 'ok') return null; a.envelope = envelope; return ++a.rev; }
  async hero(id: string, characterId: string, rev = 0) { const p = this.profile(id), a = this.accounts.get(id); return p && a && a.rev >= rev ? heroOf(p, characterId, a.rev) : 'no_save'; }
  async map(spec: MapSpec) { const k = JSON.stringify(spec); let m = this.maps.get(k); if (!m) { m = generateLevel(spec); if (spec.regionId === 'hub') this.maps.set(k, m); } return structuredClone({ map: m, nav: prepareNav(m) }); }
  async openRun(r: RunStart) { this.runs.set(r.runId, { start: r, entries: new Map(r.players.map((p) => [p.accountId, { characterId: p.characterId, checkpoint: null, receipt: null, seen: false }])) }); }
  async adoptRun(r: RunStart, from: Parameters<RoomBackend['adoptRun']>[1]) { const a = this.accounts.get(from.accountId)!, p = this.profile(a.id)!; if (p.lastRun === from.openRun || this.runs.has(r.runId)) throw new Error('schon übergeben'); await this.openRun(r); this.runs.get(r.runId)!.entries.get(a.id)!.checkpoint = structuredClone(from.result); if (p.openRun?.id !== from.openRun) return { rev: a.rev }; releaseRun(p); return { rev: this.store(a, p) }; }
  async knownRun(runId: string, id: string) { return !!this.runs.get(runId)?.entries.has(id); }
  async cancelRun(runId: string, id: string) { this.runs.get(runId)?.entries.delete(id); }
  async checkpoint(runId: string, l: { accountId: string; result: RunResult }[]) { for (const x of l) { const e = this.runs.get(runId)?.entries.get(x.accountId); if (e && !e.receipt) e.checkpoint = structuredClone(x.result); } }
  async wear(runId: string, id: string, w: Parameters<RoomBackend['wear']>[2], _r: RunResult): Promise<Worn> {
    const e = this.runs.get(runId)?.entries.get(id), a = this.accounts.get(id)!, p = this.profile(id), c = p?.characters.find((x) => x.id === e?.characterId); if (!e || e.receipt || !p || !c) return { error: 'vorbei' };
    if (e.claimed?.includes(w.item.uid)) return { hero: heroOf(p, c.id, a.rev) as Exclude<ReturnType<typeof heroOf>, string> }; if (a.rev !== w.rev) return { stale: true }; const r = inWorldOf(p, c, () => equipFind(w.item, w.slot)(p, c)); if (!r.ok) return { error: r.message! };
    (e.claimed ??= []).push(w.item.uid); return { hero: heroOf(p, c.id, this.store(a, p)) as Exclude<ReturnType<typeof heroOf>, string> };
  }
  async bookRun(runId: string, id: string, r: RunResult): Promise<RunReceipt | null> {
    const e = this.runs.get(runId)?.entries.get(id), a = this.accounts.get(id), p = this.profile(id); if (!e || !a || !p) return null; if (e.receipt) return e.receipt;
    const c = p.characters.find((x) => x.id === e.characterId); if (!c) return null; const summary = bookRun(p, c, { ...r, loot: { ...r.loot, claimed: [...new Set([...(r.loot.claimed ?? []), ...(e.claimed ?? [])])] } }); return (e.receipt = { runId, endedAt: Date.now(), characterId: c.id, rev: this.store(a, p), summary });
  }
  unseen(id: string): RunReceipt[] { return [...this.runs.values()].flatMap((r) => { const e = r.entries.get(id); return e?.receipt && !e.seen ? [e.receipt] : []; }); }
  seen(id: string, runIds: string[]) { for (const k of runIds) { const e = this.runs.get(k)?.entries.get(id); if (e?.receipt) e.seen = true; } }
}
