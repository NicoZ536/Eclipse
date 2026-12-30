import { Ladder } from './ladder';
import '../../src/sim/content';
import { randomBytes } from 'node:crypto';
import type { DifficultyId, EquipSlot, RegionId } from '../../src/contracts/ids';
import type { ItemInstance, RunDeed, RunSummary } from '../../src/contracts/meta';
import type { RunReceipt } from '../../src/contracts/net';
import type { RunPlayerLoot, RunState } from '../../src/contracts/sim';
import { equipFind } from '../../src/meta/actions';
import { bookRun } from '../../src/meta/booking';
import { releaseRun } from '../../src/meta/run';
import { seedMeta } from '../../src/meta/common';
import { inWorldOf } from '../../src/meta/worlds';
import { seal } from '../../src/meta/saving/envelope';
import { stampFormat } from '../../src/meta/saving/format';
import type { MorningBrief } from '../../src/net/morning';
import { FAULT } from '../fault';
import type { Worn } from '../rooms/backend';
import { heroOf } from '../rooms/hero';
import type { Db } from './db';
import { type Saves, checkEnvelope } from './saves';

export interface RunStart { /** zufällig, eindeutig */ id: string; region: RegionId; difficulty: DifficultyId; seed: number; players: { accountId: number; characterId: string }[] }
/** Was ein Spieler aus einem Lauf mitnimmt. `left`: selbst gegangen, zählt wie ein Abbruch · `disconnected`: Trennung oder Ende des Dienstes, alles Gefundene bleibt */
export interface RunShare { run: Pick<RunState, 'time' | 'cleared' | 'secrets' | 'bossDown' | 'fires' | 'frozen' | 'doors' | 'doorsClean' | 'tricked' | 'quest' | 'tracks' | 'hunted' | 'cranks' | 'scorched' | 'climb' | 'sea' | keyof MorningBrief | 'bells' | 'heard' | 'through'>; loot: RunPlayerLoot; /** Geschichts-Ereignisse in ihrer Reihenfolge */ story: string[]; /** Taten aller Beteiligten; fehlt in Einträgen aus älteren Fassungen */ party?: RunDeed[]; outcome: 'victory' | 'failed' | 'left' | 'disconnected' }
/** Abgelegte Beute eines offenen Laufs; `final` = Endstand, sonst Zwischenstand */ type KeptShare = RunShare & { final?: true };
interface ResultRow { run_id: string; account_id: number; character_id: string; state: 'open' | 'booked'; payload: string | null; summary: string | null; rev: number | null; region: RegionId; difficulty: DifficultyId; seed: number; ended_at: number | null }

/** Welche Funde angelegt sind, weiß nur der Laufeintrag: Ein Zwischenstand, der vorher entstand, nimmt den Vermerk nicht zurück, und einer aus dem Raum bringt keinen gelösten wieder (`Saves.release`). */
const withClaims = <T extends RunShare>(s: T, before: string | null | undefined): T => { const claimed = before ? (JSON.parse(before) as Partial<RunShare>).loot?.claimed : undefined, { claimed: _c, ...loot } = s.loot; return { ...s, loot: claimed?.length ? { ...loot, claimed } : loot }; };

export class Booking {
  constructor(private db: Db, private saves: Saves, private now: () => number = Date.now, private ladder = new Ladder(db, now)) { seedMeta(randomBytes(4).readUInt32LE()); } // Erstsieg-Beute würfelt nur der Server, nicht vorhersehbar
  /** Beim Aufbruch: hält den Charakter jedes Spielers fest. */
  open(r: RunStart) { this.db.tx(() => this.begin(r)); }
  /** Nur innerhalb einer Transaktion rufen. */
  private begin(r: RunStart) {
      this.db.run('INSERT INTO runs (id,region,difficulty,seed,party,started_at) VALUES (?,?,?,?,?,?)', r.id, r.region, r.difficulty, r.seed, r.players.length, this.now());
      for (const p of r.players) { if (!this.saves.profile(p.accountId).profile.characters.some((c) => c.id === p.characterId)) throw FAULT.missing(); this.db.run('INSERT INTO run_results (run_id,account_id,character_id) VALUES (?,?,?)', r.id, p.accountId, p.characterId); }
  }
  /**
   * Übernimmt eine allein begonnene Mission: Eintrag anlegen und die bisherige Beute als Zwischenstand ablegen, alles oder nichts. Dieselbe Mission gilt kein
   * zweites Mal, denn `r.id` folgt aus ihrer Kennung. Browser laden den offenen Lauf nie hoch; steht er doch im Stand, verschwindet er hier.
   */
  adopt(r: RunStart, from: { accountId: number; openRun: string; share: RunShare }): { rev: number } {
    return this.db.tx(() => {
      const { rev: have, profile, envelopeRev } = this.saves.profile(from.accountId), o = profile.openRun, mine = o?.id === from.openRun; let rev = have;
      if (profile.lastRun === from.openRun || this.db.get('SELECT 1 x FROM runs WHERE id=?', r.id)) throw FAULT.conflict(this.saves.brief(from.accountId, have)); this.begin(r);
      if (mine) { releaseRun(profile); const t = this.now(); profile.updatedAt = t; rev = this.saves.store(from.accountId, checkEnvelope(Buffer.from(seal(stampFormat(profile), Math.max(envelopeRev + 1, t), this.saves.mark(from.accountId), t))), 'run', null, null); }
      this.db.run('UPDATE run_results SET payload=? WHERE run_id=? AND account_id=?', JSON.stringify(from.share), r.id, from.accountId); return { rev };
    });
  }
  known(runId: string, accountId: number): boolean { return !!this.db.get('SELECT 1 x FROM run_results WHERE run_id=? AND account_id=?', runId, accountId); }
  /** Zwischenstand gegen Absturz und Stromausfall (etwa alle 30 s und nach jedem geräumten Raum) */
  checkpoint(runId: string, shares: { accountId: number; share: RunShare }[]) {
    this.db.tx(() => { for (const s of shares) { const r = this.row(runId, s.accountId); if (r?.state === 'open' && !(r.payload && (JSON.parse(r.payload) as KeptShare).final)) this.db.run("UPDATE run_results SET payload=? WHERE run_id=? AND account_id=? AND state='open'", JSON.stringify(withClaims(s.share, r.payload)), runId, s.accountId); } });
  }
  /**
   * Legt einen Fund des offenen Laufs an. Stand, Vermerk und Zwischenstand gehören in eine Transaktion: Nach einem Absturz hat der Charakter den Fund genau einmal,
   * angelegt oder in der Beute. Ob es den Fund gibt, weiß nur der Raum; er reicht ihn herein.
   */
  wear(runId: string, accountId: number, w: { item: ItemInstance; slot?: EquipSlot; rev: number }, share: RunShare): Worn {
    return this.db.tx((): Worn => {
      const r = this.row(runId, accountId), over = { error: 'Diese Expedition ist schon abgerechnet.' }; if (!r || r.state !== 'open' || (r.payload && (JSON.parse(r.payload) as KeptShare).final)) return over;
      const { rev: have, profile, envelopeRev } = this.saves.profile(accountId), c = profile.characters.find((x) => x.id === r.character_id), now = withClaims(share, r.payload), claimed = now.loot.claimed ?? []; if (!c) return over;
      if (claimed.includes(w.item.uid)) return { hero: heroOf(profile, c.id, have) as Exclude<ReturnType<typeof heroOf>, string> }; // schon geschehen, nur die Antwort ging verloren
      if (have !== w.rev) return { stale: true }; const done = inWorldOf(profile, c, () => equipFind(w.item, w.slot)(profile, c)); if (!done.ok) return { error: done.message ?? 'Das geht gerade nicht.' };
      const t = this.now(); profile.updatedAt = t; const rev = this.saves.store(accountId, checkEnvelope(Buffer.from(seal(stampFormat(profile), Math.max(envelopeRev + 1, t), this.saves.mark(accountId), t))), 'run', null, null);
      this.db.run('UPDATE run_results SET payload=? WHERE run_id=? AND account_id=?', JSON.stringify({ ...now, loot: { ...now.loot, claimed: [...claimed, w.item.uid] } }), runId, accountId); return { hero: heroOf(profile, c.id, rev) as Exclude<ReturnType<typeof heroOf>, string> };
    });
  }
  private row(runId: string, accountId: number) { return this.db.get<ResultRow>('SELECT r.*, u.region, u.difficulty, u.seed, u.ended_at FROM run_results r JOIN runs u ON u.id=r.run_id WHERE r.run_id=? AND r.account_id=?', runId, accountId); }
  private receipt(r: ResultRow): RunReceipt { return { runId: r.run_id, endedAt: r.ended_at ?? 0, characterId: r.character_id, rev: r.rev ?? 0, summary: JSON.parse(r.summary!) as RunSummary }; }
  /** Verbucht einen Lauf genau einmal: Stand, Laufkennung und Abrechnung in einer Transaktion. Ein zweiter Aufruf liefert dieselbe Abrechnung. */
  book(runId: string, accountId: number, end: RunShare): RunReceipt {
    // Zuerst für sich allein festhalten: Scheitert die Buchung, wird später genau dieser Endstand nachgeholt und kein älterer Zwischenstand
    const kept = JSON.stringify({ ...withClaims(end, this.row(runId, accountId)?.payload), final: true } satisfies KeptShare), share = JSON.parse(kept) as RunShare; this.db.run("UPDATE run_results SET payload=? WHERE run_id=? AND account_id=? AND state='open'", kept, runId, accountId);
    return this.db.tx(() => {
      const r = this.row(runId, accountId); if (!r) throw FAULT.missing(); if (r.state === 'booked') return this.receipt(r);
      const { profile, envelopeRev } = this.saves.profile(accountId), c = profile.characters.find((x) => x.id === r.character_id); if (!c) throw FAULT.missing();
      const t = this.now(), phase = share.outcome === 'victory' ? 'victory' : share.outcome === 'disconnected' ? 'lost' : 'failed';
      const summary = bookRun(profile, c, { phase, run: { ...share.run, regionId: r.region, difficulty: r.difficulty, seed: r.seed }, loot: share.loot, story: share.story, party: share.party }); profile.updatedAt = t;
      const rev = this.saves.store(accountId, checkEnvelope(Buffer.from(seal(stampFormat(profile), Math.max(envelopeRev + 1, t), this.saves.mark(accountId), t))), 'run', null, 'run');
      this.db.run("UPDATE run_results SET state='booked', payload=NULL, summary=?, rev=? WHERE run_id=? AND account_id=?", JSON.stringify(summary), rev, runId, accountId);
      this.db.run('UPDATE runs SET ended_at=coalesce(ended_at,?), outcome=coalesce(outcome,?) WHERE id=?', t, share.outcome, runId);
      if (share.run.climb?.day) { const u = this.db.get<{ started_at: number }>('SELECT started_at FROM runs WHERE id=?', runId)!; this.ladder.enter({ id: runId, region: r.region, difficulty: r.difficulty, seed: r.seed, startedAt: u.started_at }, accountId, share.run); }
      return this.receipt(this.row(runId, accountId)!);
    });
  }
  /**
   * Beim Start des Dienstes: Läufe, die ein Absturz offen ließ, mit dem letzten Zwischenstand verbuchen. Ohne Zwischenstand gibt es nichts zu holen.
   * Scheitert einer (etwa Stand aus neuerer Fassung nach dem Zurückrollen), bleibt er offen und kommt beim nächsten Start wieder dran.
   */
  recover(with_: (runId: string, work: () => void) => void = (_r, work) => work(), /** nur diese Läufe */ only: (runId: string) => boolean = () => true): { booked: number; failed: number } {
    let booked = 0, failed = 0;
    for (const r of this.db.all<ResultRow>("SELECT * FROM run_results WHERE state='open'")) {
      if (!only(r.run_id)) continue; try { with_(r.run_id, () => { if (r.payload) { const { final, ...s } = JSON.parse(r.payload) as KeptShare; this.book(r.run_id, r.account_id, { ...s, outcome: final || s.outcome === 'victory' || s.outcome === 'failed' ? s.outcome : 'disconnected' }); booked++; } else this.cancel(r.run_id, r.account_id); }); } catch { failed++; }
    }
    return { booked, failed };
  }
  /** Holt gescheiterte Buchungen eines Kontos nach. Nur festgehaltene Endstände: Ein Lauf mit bloßem Zwischenstand wird vielleicht gerade gespielt. */
  retry(accountId: number, with_: (runId: string, work: () => void) => void = (_r, work) => work()) {
    for (const r of this.db.all<ResultRow>("SELECT * FROM run_results WHERE account_id=? AND state='open' AND json_extract(payload,'$.final')=1", accountId)) { try { const { final: _f, ...s } = JSON.parse(r.payload!) as KeptShare; with_(r.run_id, () => { this.book(r.run_id, accountId, s); }); } catch { /* bleibt offen bis zum nächsten Mal */ } }
  }
  /** Der Lauf kam nicht zustande: gibt den Charakter frei, ohne etwas zu verbuchen. */
  cancel(runId: string, accountId?: number) { this.db.tx(() => { if (accountId === undefined) this.db.run("DELETE FROM run_results WHERE run_id=? AND state='open'", runId); else this.db.run("DELETE FROM run_results WHERE run_id=? AND account_id=? AND state='open'", runId, accountId); this.db.run('DELETE FROM runs WHERE id=? AND id NOT IN (SELECT run_id FROM run_results)', runId); }); }
  unseen(accountId: number): RunReceipt[] { return this.db.all<ResultRow>("SELECT r.*, u.region, u.difficulty, u.seed, u.ended_at FROM run_results r JOIN runs u ON u.id=r.run_id WHERE r.account_id=? AND r.state='booked' AND r.seen=0 ORDER BY u.ended_at LIMIT 20", accountId).map((r) => this.receipt(r)); }
  seen(accountId: number, runIds: string[]) { this.db.tx(() => { for (const id of runIds.slice(0, 100)) this.db.run("UPDATE run_results SET seen=1 WHERE account_id=? AND run_id=? AND state='booked'", accountId, id); }); }

  // ---- Räume über eine Erneuerung hinweg
  /** `rooms` sind alle: Was nicht dabei ist, gibt es nicht mehr. */
  saveRooms(rooms: { code: string; data: unknown }[], until: number) { this.db.tx(() => { this.db.run('DELETE FROM rooms'); for (const r of rooms) this.db.run('INSERT INTO rooms (code,data,until) VALUES (?,?,?)', r.code, JSON.stringify(r.data), until); }); }
  /** Liefert die noch gültigen Räume und vergisst alle. */
  takeRooms(): { code: string; data: unknown }[] { return this.db.tx(() => { const l = this.db.all<{ code: string; data: string }>('SELECT code, data FROM rooms WHERE until>?', this.now()); this.db.run('DELETE FROM rooms'); return l.map((r) => ({ code: r.code, data: JSON.parse(r.data) as unknown })); }); }
}
