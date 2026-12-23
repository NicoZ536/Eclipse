import '../../src/sim/content'; // zuerst: ohne geladene Inhalte lässt sich kein Stand prüfen
import { gunzipSync, gzipSync } from 'node:zlib';
import { LIMITS, type SaveBrief, type SaveSource, type SaveVersion } from '../../src/contracts/net';
import type { ProfileSave } from '../../src/contracts/meta';
import { SAVE_VERSION } from '../../src/contracts/meta';
import { NewerSaveError, open, restoreRaw } from '../../src/meta/saving/envelope';
import { briefOf, meantFor, ownerMark, setbacks } from '../../src/meta/saving/compare';
import { FAULT } from '../fault';
import type { Db } from './db';

const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR, /** Staffelung der älteren Fassungen */ TIERS = [10 * MIN, HOUR, DAY, 7 * DAY];
/** Nach einer Wahl abgelöste Stände: 30 Tage, höchstens fünf. Vor jeder Laufabrechnung: 7 Tage, höchstens zwanzig. */
const KEEP = { choice: { ms: 30 * DAY, most: 5 }, run: { ms: 7 * DAY, most: 20 } } as const;
type KeepFor = keyof typeof KEEP;
/** Gepackt je Konto. Übliche Stände packen sich auf 20 bis 60 KB, alle Fassungen zusammen auf höchstens 2 MB; die Grenze trifft nur Unpackbares */ const ROOM = 4_000_000, /** dasselbe, wenn der Platz knapp ist */ TIGHT = 1_000_000;
/** weit über allem, was jemand spielt */ const MOST_HEROES = 100;
interface Row { rev: number; envelope: Uint8Array; source: SaveSource; device: string | null; brief: string; issues: string; saved_at: number; keep_until: number; keep_for: string }
export interface Checked { text: string; writer: string; format: number; profile: ProfileSave; issues: string[] }

/**
 * Zählt Werte und auffällige Schlüssel in JSON, ohne es aufzubauen. Ein Objekt mit einer Zahl als Schlüssel belegt in V8 bis zu mehrere Kilobyte:
 * Ohne diese Grenze sprengt eine gepackte Anfrage von 2 KB den Speicher des Helfers und beendet den Dienst. Ein voller Stand mit sechs Charakteren
 * hat rund 33 000 Werte und keinen solchen Schlüssel. Maskierte Schlüssel (`\\u0031`) zählen mit, weil sie Zahlen verbergen können.
 */
export function tooComplex(json: string, most: { values: number; keys: number }): boolean {
  let values = 0, keys = 0;
  for (let i = 0, n = json.length; i < n; i++) {
    const c = json.charCodeAt(i); if (c === 0x2c || c === 0x7b || c === 0x5b) { if (++values > most.values) return true; continue; } if (c !== 0x22) continue;
    let odd = i + 1 < n && json.charCodeAt(i + 1) !== 0x22; for (i++; i < n; i++) { const d = json.charCodeAt(i); if (d === 0x22) break; if (d === 0x5c) { i++; continue; } if (d < 0x30 || d > 0x39) odd = false; }
    if (!odd) continue; let j = i + 1; while (j < n && json.charCodeAt(j) <= 0x20) j++; if (json.charCodeAt(j) === 0x3a && ++keys > most.keys) return true;
  }
  return false;
}
const ENVELOPE = { values: 100, keys: 20 }, CONTENT = { values: 150_000, keys: 500 };

/** Liest und prüft eine Hülle. Die Hülle selbst bleibt unverändert, bereinigt wird nur im Speicher. */
export function checkEnvelope(bytes: Uint8Array): Checked {
  if (bytes.byteLength > LIMITS.saveBytes) throw FAULT.large(); let text: string; try { text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes); } catch { throw FAULT.invalid(); }
  if (tooComplex(text, ENVELOPE)) throw FAULT.invalid(); let data: unknown; try { data = (JSON.parse(text) as { data?: unknown } | null)?.data; } catch { throw FAULT.invalid(); } if (typeof data !== 'string' || tooComplex(data, CONTENT)) throw FAULT.invalid();
  const h = open(text); if (h.state === 'broken' || !Number.isInteger(h.env.version) || h.env.version < 0) throw FAULT.invalid(); if (h.env.version > SAVE_VERSION) throw FAULT.newer(); if (h.state !== 'ok') throw FAULT.invalid();
  // Vor dem Prüfen: Jeder Eintrag wird dabei zu einem vollen Charakter, ein kleiner Stand könnte sonst Rechenzeit und Speicher aller anderen belegen
  const heroes = (h.raw as { characters?: unknown } | null)?.characters; if (Array.isArray(heroes) && heroes.length > MOST_HEROES) throw FAULT.invalid();
  const worlds = (h.raw as { worlds?: unknown } | null)?.worlds; if (worlds && typeof worlds === 'object' && Object.keys(worlds).length > MOST_HEROES) throw FAULT.invalid();
  try { const { profile, issues } = restoreRaw(h.raw, h.env.version); return { text, writer: h.env.writer, format: h.env.version, profile, issues }; } catch (e) { throw e instanceof NewerSaveError ? FAULT.newer() : FAULT.invalid(); }
}

export class Saves {
  /** Stände, in denen etwas rückwärts lief: nur Anzeige für den Betreiber */ setbacks = 0; /** Platz ist knapp: je Konto weniger ältere Fassungen */ tight = false;
  constructor(private db: Db, private now: () => number = Date.now) {}
  rev(accountId: number): number { const a = this.db.get<{ save_rev: number }>('SELECT save_rev FROM accounts WHERE id=?', accountId); if (!a) throw FAULT.login(); return a.save_rev; }
  /** Vermerk für Hüllen, die der Server selbst schreibt */ mark(accountId: number) { return ownerMark(this.publicId(accountId)); }
  private publicId(accountId: number) { const a = this.db.get<{ public_id: string }>('SELECT public_id FROM accounts WHERE id=?', accountId); if (!a) throw FAULT.login(); return a.public_id; }
  /** Das Gerät meint ein anderes Konto als das angemeldete */ private own(accountId: number, c: Checked) { if (!meantFor(c.writer, this.publicId(accountId))) throw FAULT.login(); }
  brief(accountId: number, rev: number): SaveBrief | null { const s = rev ? this.db.get<Row>('SELECT brief FROM saves WHERE account_id=? AND rev=?', accountId, rev) : undefined; return s ? (JSON.parse(s.brief) as SaveBrief) : null; }
  /** Hülle bytegenau; ohne `rev` die aktuelle Fassung */
  read(accountId: number, rev?: number): { rev: number; bytes: Uint8Array } {
    const r = rev ?? this.rev(accountId), s = this.db.get<Row>('SELECT envelope FROM saves WHERE account_id=? AND rev=?', accountId, r); if (!s) throw FAULT.missing(); return { rev: r, bytes: gunzipSync(s.envelope) };
  }
  profile(accountId: number, rev?: number): { rev: number; profile: ProfileSave; envelopeRev: number } { const s = this.read(accountId, rev), h = open(new TextDecoder().decode(s.bytes)), c = checkEnvelope(s.bytes); return { rev: s.rev, profile: c.profile, envelopeRev: h.state === 'broken' ? 0 : h.env.rev }; }

  put(accountId: number, base: number, source: 'client' | 'adopt' | 'resolve', bytes: Uint8Array, device: string, /** höchste Formatfassung, die der Absender lesen kann */ reads = SAVE_VERSION): { rev: number } {
    const c = checkEnvelope(bytes); this.own(accountId, c);
    return this.db.tx(() => {
      const have = this.rev(accountId); if (base !== have) throw FAULT.conflict(this.brief(accountId, have));
      // Ein altes Fenster ersetzt nie, was es nicht lesen kann: Es wüsste nichts von den übrigen Welten
      if (have && this.db.get<{ format: number }>('SELECT format FROM saves WHERE account_id=? AND rev=?', accountId, have)!.format > reads) throw FAULT.newer(); this.guardRun(accountId, c.profile);
      let keep: KeepFor | null = source === 'client' ? null : 'choice';
      if (have) {
        let old: ProfileSave | null = null; try { old = this.profile(accountId, have).profile; } catch { keep = 'choice'; }
        if (c.issues.length || (old?.characters.length && !c.profile.characters.length)) keep = 'choice'; if (old && setbacks(old, c.profile)) { this.setbacks++; }
      }
      if (source !== 'client') this.release(accountId, have, c.profile); return { rev: this.store(accountId, c, source, device, keep) };
    });
  }
  /** Neue aktuelle Fassung. `keep` hebt die abgelöste eigens auf. Nur innerhalb einer Transaktion rufen. */
  store(accountId: number, c: Checked, source: SaveSource, device: string | null, keep: KeepFor | null): number {
    const have = this.rev(accountId), t = this.now(); if (keep && have) this.db.run('UPDATE saves SET keep_until=max(keep_until,?), keep_for=CASE WHEN keep_for=\'choice\' THEN keep_for ELSE ? END WHERE account_id=? AND rev=?', t + KEEP[keep].ms, keep, accountId, have);
    const rev = this.insert(accountId, c, source, device, t, 0, ''); this.db.run('UPDATE accounts SET save_rev=?, last_seen_at=? WHERE id=?', rev, t, accountId); this.prune(accountId, rev); return rev;
  }
  private insert(accountId: number, c: Checked, source: SaveSource, device: string | null, t: number, until: number, keepFor: string): number {
    // Nach dem Zurückspielen einer Sicherung liegt `rev_floor` über allem, was je vergeben wurde (backup.ts)
    const rev = Math.max(this.rev(accountId), this.db.get<{ m: number | null }>('SELECT max(rev) m FROM saves WHERE account_id=?', accountId)!.m ?? 0, Number(this.db.get<{ value: string }>("SELECT value FROM meta WHERE key='rev_floor'")?.value ?? 0)) + 1, raw = Buffer.from(c.text);
    this.db.run('INSERT INTO saves (account_id,rev,envelope,bytes,format,source,device,brief,issues,saved_at,keep_until,keep_for) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)', accountId, rev, gzipSync(raw), raw.byteLength, c.format, source, device, JSON.stringify(briefOf(c.profile, { rev, savedAt: t, device })), JSON.stringify(c.issues.slice(0, 50)), t, until, keepFor); return rev;
  }
  /** Der bei einem Konflikt nicht gewählte Stand: als ältere Fassung aufheben, die aktuelle bleibt. */
  keep(accountId: number, bytes: Uint8Array, device: string): { rev: number } { const c = checkEnvelope(bytes); this.own(accountId, c); return this.db.tx(() => { const t = this.now(), rev = this.insert(accountId, c, 'conflict', device, t, t + KEEP.choice.ms, 'choice'); this.prune(accountId, this.rev(accountId)); return { rev }; }); }
  list(accountId: number): SaveVersion[] { const cur = this.rev(accountId); return this.db.all<Row>('SELECT rev, brief, source FROM saves WHERE account_id=? ORDER BY saved_at DESC, rev DESC', accountId).map((s) => ({ ...(JSON.parse(s.brief) as SaveBrief), rev: s.rev, source: s.source, current: s.rev === cur })); }
  /** Dreht nie zurück, sondern legt die alte Fassung als neueste ab. */
  restore(accountId: number, rev: number, base: number, device: string, expected?: string): { rev: number } {
    if (expected !== undefined && expected !== this.publicId(accountId)) throw FAULT.login();
    return this.db.tx(() => { const have = this.rev(accountId); if (base !== have) throw FAULT.conflict(this.brief(accountId, have)); const c = checkEnvelope(this.read(accountId, rev).bytes); this.guardRun(accountId, c.profile); this.release(accountId, have, c.profile); return { rev: this.store(accountId, c, 'restore', device, 'choice') }; });
  }
  /** Der Charakter eines offenen Laufs muss bis zur Abrechnung bleiben, sonst ginge die Beute ins Leere. */
  private guardRun(accountId: number, p: ProfileSave) { for (const r of this.db.all<{ character_id: string }>("SELECT character_id FROM run_results WHERE account_id=? AND state='open'", accountId)) if (!p.characters.some((c) => c.id === r.character_id)) throw FAULT.inRun(); }
  /** Funde offener Läufe, die der Charakter schon angelegt hat: Die Abrechnung überspringt sie. */
  claims(accountId: number, characterId: string): string[] { return this.open(accountId).filter((r) => r.character_id === characterId).flatMap((r) => r.kept?.loot?.claimed ?? []); }
  private open(accountId: number) { return this.db.all<{ run_id: string; character_id: string; payload: string | null }>("SELECT run_id, character_id, payload FROM run_results WHERE account_id=? AND state='open'", accountId).map((r) => ({ ...r, kept: r.payload ? (JSON.parse(r.payload) as { loot?: { claimed?: string[] } }) : null })); }
  /**
   * Ein anderer Stand löst den bisherigen ab (Wahl, Import, zurückgeholte Fassung). Fehlt darin ein Fund, den der bisherige trug, gilt er im offenen Lauf wieder als lose,
   * sonst übersprünge ihn die Abrechnung und er wäre fort. Was schon vorher verkauft oder zerlegt war, kommt nicht wieder.
   */
  private release(accountId: number, have: number, next: ProfileSave) {
    const runs = this.open(accountId).filter((r) => r.kept?.loot?.claimed?.length); if (!runs.length || !have) return; let old: ProfileSave | null = null; try { old = this.profile(accountId, have).profile; } catch { /* unlesbar: lieber zurückgeben */ }
    const owned = (p: ProfileSave, id: string) => { const c = p.characters.find((x) => x.id === id); return new Set(c ? [...Object.values(c.equipment), ...c.inventory].map((i) => i?.uid) : []); };
    for (const r of runs) {
      const had = old && owned(old, r.character_id), has = owned(next, r.character_id), all = r.kept!.loot!.claimed!, stay = all.filter((u) => has.has(u) || (had && !had.has(u)));
      if (stay.length < all.length) this.db.run("UPDATE run_results SET payload=? WHERE run_id=? AND account_id=? AND state='open'", JSON.stringify({ ...r.kept, loot: { ...r.kept!.loot, claimed: stay } }), r.run_id, accountId);
    }
  }
  /**
   * Ältere Fassungen ausdünnen. Je Stufe bleiben die erste Fassung des laufenden und des vorigen Zeitabschnitts sowie die jüngste, die mindestens
   * so alt ist wie die Stufe. So gibt es auch bei dauerndem Speichern immer eine Fassung, die das Alter jeder Stufe erreicht hat.
   */
  prune(accountId: number, current: number) {
    const t = this.now(), rows = this.db.all<{ rev: number; saved_at: number; keep_until: number; keep_for: KeepFor | ''; size: number }>('SELECT rev, saved_at, keep_until, keep_for, length(envelope) size FROM saves WHERE account_id=? ORDER BY saved_at DESC, rev DESC', accountId), stay = new Set([current]);
    for (const k of ['choice', 'run'] as const) rows.filter((r) => r.keep_for === k && r.keep_until > t).slice(0, KEEP[k].most).forEach((r) => stay.add(r.rev));
    const plain = rows.filter((r) => r.rev !== current && r.keep_for !== 'choice');
    for (const span of TIERS) { const slot = Math.floor(t / span); for (const b of [slot, slot - 1]) { const l = plain.filter((r) => Math.floor(r.saved_at / span) === b).at(-1); if (l) stay.add(l.rev); } const old = plain.find((r) => t - r.saved_at >= span); if (old) stay.add(old.rev); }
    // Zu groß geworden: erst die ältesten gewöhnlichen Fassungen, zuletzt die nach einer Wahl abgelösten; die aktuelle bleibt immer
    const order = [...rows].reverse().filter((r) => r.rev !== current && stay.has(r.rev)).sort((a, b) => Number(a.keep_for === 'choice') - Number(b.keep_for === 'choice')); let size = rows.reduce((n, r) => n + (stay.has(r.rev) ? r.size : 0), 0); for (const r of order) { if (size <= (this.tight ? TIGHT : ROOM)) break; size -= r.size; stay.delete(r.rev); }
    for (const r of rows) if (!stay.has(r.rev)) this.db.run('DELETE FROM saves WHERE account_id=? AND rev=?', accountId, r.rev);
  }
}
