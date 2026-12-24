/**
 * Umzug von der bisherigen Seite: Ein anderer Ursprung sieht deren Speicher nicht. Der Stand reist gepackt hinter `#umzug=` mit;
 * was hinter `#` steht, sendet der Browser an keinen Server.
 */
import type { ProfileSave } from '../contracts/meta';
import { LIMITS } from '../contracts/net';
import { importText, seal } from '../meta/saving/envelope';
import { stampFormat } from '../meta/saving/format';
import { gunzip, gzip } from '../net/api';

const KEY = '#umzug=', /** längere Adressen lehnen manche Browser und Messenger ab; dann bleibt der Export als Datei oder Text */ MAX = 60_000;
/** Adresse der neuen Seite, beim Bauen der letzten Fassung der alten gesetzt; leer = kein Umzug */
export const MOVED_TO: string = (import.meta.env?.VITE_MOVED_TO as string | undefined)?.trim() ?? '';

/** Adresse, die den Stand mitnimmt; null = zu groß oder der Browser kann nicht packen */
export async function moveLink(p: ProfileSave, target: string): Promise<string | null> {
  const b = await gzip(seal(stampFormat(p), 0, 'umzug', Date.now())); if (!b) return null; let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  const code = btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return code.length > MAX ? null : target.replace(/#.*$/, '') + KEY + code;
}
/** Mitgebrachter Stand als Text, geprüft wie jeder Import. null = nichts dabei; wirft mit verständlicher Meldung, wenn er unbrauchbar ist. */
export async function readMove(hash: string): Promise<string | null> {
  if (!hash.startsWith(KEY)) return null; let text: string;
  try { const code = hash.slice(KEY.length); if (code.length > MAX) throw 0; text = await gunzip(Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), LIMITS.saveBytes); } catch { throw new Error('Der mitgebrachte Spielstand ist unvollständig. Nimm ihn noch einmal von der alten Seite mit.'); }
  importText(text); return text;
}
