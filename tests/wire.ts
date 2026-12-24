import type { Transport } from '../src/net/transport';

/** Leitung ohne Verzögerung; `backlog` täuscht Rückstau vor */
export class Wire implements Transport {
  open = true; backlog = 0; bytes = 0; peer!: Wire; onOpen: Transport['onOpen'] = null; onReliable: Transport['onReliable'] = null; onFast: Transport['onFast'] = null; onClose: Transport['onClose'] = null;
  static pair() { const a = new Wire(), b = new Wire(); a.peer = b; b.peer = a; return [a, b] as const; }
  sendReliable(t: string) { if (!this.open) return; this.bytes += t.length; this.peer.onReliable?.(t); } sendFast(d: Uint8Array) { if (!this.open) return; this.bytes += d.length; this.peer.onFast?.(d.slice()); }
  close() { if (!this.open) return; this.open = false; const p = this.peer; if (p.open) { p.open = false; p.onClose?.('geschlossen'); } this.onClose?.('geschlossen'); }
}
export const settle = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); await new Promise((ok) => setImmediate(ok)); };
