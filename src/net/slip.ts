import { PROTOCOL } from './protocol';

/** Verbindungstext zum Kopieren. `id` gehört zur Einladung und kommt mit der Antwort zurück (leer bei älteren Fassungen). */
export interface Slip { type: 'offer' | 'answer'; sdp: string; id: string }
export const writeSlip = (d: RTCSessionDescriptionInit, id: string) => btoa(JSON.stringify({ v: PROTOCOL, type: d.type, sdp: d.sdp, id }));
const parse = (b: string): Slip | null => {
  try { const o = JSON.parse(atob(b)); if (o?.v !== PROTOCOL || (o.type !== 'offer' && o.type !== 'answer') || typeof o.sdp !== 'string' || !o.sdp) return null; return { type: o.type, sdp: o.sdp, id: typeof o.id === 'string' && /^[\w-]{1,40}$/.test(o.id) ? o.id : '' }; } catch { return null; }
};
/**
 * Holt den Verbindungstext aus Eingefügtem: Messenger geben Kopfzeilen, Zitatzeichen und unsichtbare Zeichen mit, oft auch mehrere Nachrichten.
 * Bevorzugt die passende Sorte, darunter die zur Einladung `id` gehörende, sonst die jüngste. Fremdes kommt zurück, damit die Meldung sagen kann, was es ist.
 */
export function readSlip(text: string, want: Slip['type'], id = ''): Slip | null {
  const t = text.replace(/[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, '').replace(/^[\s>]+/gm, '');
  const all = [t.replace(/\s+/g, ''), ...(t.match(/[A-Za-z0-9+/]{40,}={0,2}/g) ?? [])].map(parse).filter((s) => !!s).reverse(), fit = all.filter((s) => s.type === want);
  return fit.find((s) => !!id && s.id === id) ?? fit[0] ?? all[0] ?? null;
}
/** Enthält die Beschreibung eine Adresse, die aus einem anderen Netz erreichbar sein kann? */
export const hasPublicAddress = (sdp: string) => [...sdp.matchAll(/^a=candidate:\S+ \d+ \S+ \d+ (\S+) \d+ typ (\S+)/gm)].some(([, ip, typ]) => typ !== 'host' || /^[23][0-9a-f]{3}:/i.test(ip!) || (/^\d+(\.\d+){3}$/.test(ip!) && !/^(0|10|127|169\.254|192\.168|172\.(1[6-9]|2\d|3[01])|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\./.test(ip!)));
