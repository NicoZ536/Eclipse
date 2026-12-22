/**
 * Relay (TURN) für Netze ohne Direktverbindung. Die Adresse liefert Zugänge als JSON, entweder als Liste oder als `{ iceServers }`.
 * Sie kommt beim Bauen aus VITE_RELAY_URL und darf nur einen Schlüssel enthalten, der für den Browser gedacht ist: Er steht lesbar in der Seite.
 */
const WAIT = 3500, KEEP = 10 * 60e3, /** mehr Einträge bremsen den Verbindungsaufbau */ MOST = 4;
const isTurn = (u: unknown): u is string => typeof u === 'string' && /^turns?:/.test(u) && !/:53(\?|$)/.test(u); // Port 53 sperren Browser

export class Relay {
  private kept: { at: number; list: RTCIceServer[] } | null = null; private running: Promise<RTCIceServer[]> | null = null;
  constructor(private url: string, private get: typeof fetch = (...a) => fetch(...a), private now: () => number = Date.now) {}
  /** Gültige Relay-Zugänge; leer ohne Adresse oder bei Störung, dann bleibt es bei der Direktverbindung. */
  servers(): Promise<RTCIceServer[]> {
    if (!/^https:\/\//.test(this.url)) return Promise.resolve([]); if (this.kept && this.now() - this.kept.at < KEEP) return Promise.resolve(this.kept.list);
    return (this.running ??= this.load().finally(() => { this.running = null; }));
  }
  private async load(): Promise<RTCIceServer[]> {
    try {
      const r = await this.get(this.url, { signal: AbortSignal.timeout(WAIT) }); if (!r.ok) return []; const j: unknown = await r.json(), raw = Array.isArray(j) ? j : (j as { iceServers?: unknown } | null)?.iceServers, list: RTCIceServer[] = [];
      for (const s of (Array.isArray(raw) ? raw : raw ? [raw] : []) as Partial<RTCIceServer>[]) { const urls = [s?.urls].flat().filter(isTurn); if (urls.length && typeof s.username === 'string' && typeof s.credential === 'string') list.push({ urls, username: s.username, credential: s.credential }); }
      list.splice(MOST); if (list.length) this.kept = { at: this.now(), list }; return list;
    } catch { return []; }
  }
}
export const relay = new Relay(((import.meta.env?.VITE_RELAY_URL as string | undefined) ?? '').trim());
