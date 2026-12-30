/** Hülle eines gespeicherten Spielstands: Version, Zählerstand und Prüfsumme um den eigentlichen Inhalt. */
import { unshelve } from './shelf';
import type { ProfileSave } from '../../contracts/meta';
import { SAVE_VERSION } from '../../contracts/meta';
import { migrate } from './migrate';
import { type Repaired, assertSave, repairProfile } from './repair';
import { settle } from './rest';

const FORMAT = 'rogue-duo-eclipse';
export interface Envelope {
  format: typeof FORMAT; version: number; /** steigt mit jedem Speichern */ rev: number; savedAt: number; /** Kennung des schreibenden Fensters */ writer: string; checksum: string;
  /** JSON des ProfileSave */ data: string;
}
/** 53-Bit-Prüfsumme (cyrb53): erkennt Übertragungs- und Schreibfehler, kein Schutz vor Absicht. */
export function checksum(s: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
/** Hülle um einen schon geschriebenen Inhalt */
export function wrap(data: string, version: number, rev: number, writer: string, now: number): { env: Envelope; text: string } {
  const env: Envelope = { format: FORMAT, version, rev, savedAt: now, writer, checksum: checksum(data), data }; return { env, text: JSON.stringify(env) };
}
export const seal = (p: ProfileSave, rev: number, writer: string, now: number): string => wrap(JSON.stringify(p), p.version, rev, writer, now).text;

/** Der Spielstand stammt aus einer neueren Spielversion und darf nicht überschrieben werden. */
export class NewerSaveError extends Error { constructor() { super('Dieser Spielstand stammt aus einer neueren Version des Spiels. Bitte lade die Seite neu.'); this.name = 'NewerSaveError'; } }

/** `ok` = Prüfsumme stimmt, `damaged` = lesbar, aber verändert, `broken` = unlesbar */
export type Head = { state: 'ok' | 'damaged'; env: Envelope; raw: unknown } | { state: 'broken' };
/** Liest Kopf und Inhalt, ohne zu reparieren. */
export function open(text: string | null | undefined): Head {
  try {
    const env = JSON.parse(text ?? '') as Envelope; if (env?.format !== FORMAT || typeof env.data !== 'string') return { state: 'broken' };
    const raw: unknown = JSON.parse(env.data); const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
    return { state: checksum(env.data) === env.checksum ? 'ok' : 'damaged', env: { ...env, version: num(env.version), rev: num(env.rev), savedAt: num(env.savedAt), writer: String(env.writer ?? '') }, raw };
  } catch { return { state: 'broken' }; }
}
/** Bringt Rohdaten auf die aktuelle Version und prüft jedes Feld. */
export function restoreRaw(raw: unknown, version: number): Repaired { if (version > SAVE_VERSION) throw new NewerSaveError(); assertSave(raw); return repairProfile(settle(unshelve(migrate(raw, version)))); }

// ---------------------------------------------------------------- Text zum Mitnehmen
const PREFIX = 'ECLIPSE1:';
const toBase64 = (s: string) => { const b = new TextEncoder().encode(s); let out = ''; for (let i = 0; i < b.length; i += 0x8000) out += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(out); };
const fromBase64 = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
export const exportText = (p: ProfileSave): string => PREFIX + toBase64(seal(p, 0, 'export', Date.now()));
/** Liest einen exportierten Text (auch umgebrochen eingefügt) oder rohes JSON. Wirft mit verständlicher Meldung. */
export function importText(text: string): Repaired {
  const t = text.trim(); if (!t) throw new Error('Kein Spielstand eingefügt.'); let json = t;
  if (!t.startsWith('{')) {
    const body = t.replace(/\s+/g, ''); if (!body.startsWith(PREFIX)) throw new Error('Das ist kein Spielstand von Rogue Duo: Eclipse.');
    try { json = fromBase64(body.slice(PREFIX.length)); } catch { throw new Error('Der Spielstand ist unvollständig oder beschädigt.'); }
  }
  let raw: unknown; try { raw = JSON.parse(json); } catch { throw new Error('Der Spielstand ist unvollständig oder beschädigt.'); }
  if ((raw as Envelope | null)?.format === FORMAT) {
    const h = open(json); if (h.state !== 'ok') { if (h.state === 'damaged' && h.env.version > SAVE_VERSION) throw new NewerSaveError(); throw new Error('Der Spielstand ist unvollständig oder beschädigt.'); }
    return restoreRaw(h.raw, h.env.version);
  }
  const v = (raw as { version?: unknown } | null)?.version; return restoreRaw(raw, typeof v === 'number' ? v : 0);
}
