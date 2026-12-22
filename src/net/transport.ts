/** Verbindung zu genau einem Gegenüber. Spielcode kennt nur diese Schnittstelle; WebRTC ist austauschbar. */
export interface Transport {
  readonly open: boolean;
  /** geordnet, garantiert */ sendReliable(text: string): void;
  /** ungeordnet, verlustbehaftet, geringste Latenz */ sendFast(data: Uint8Array): void;
  onOpen: (() => void) | null; onReliable: ((text: string) => void) | null; onFast: ((data: Uint8Array) => void) | null; onClose: ((reason: string) => void) | null;
  close(): void;
}

/** Direkt verbundenes Paar für Tests, mit einstellbarer Latenz, Schwankung und Verlust. Zeit wird von außen vorangetrieben. */
export class LoopbackTransport implements Transport {
  open = true; peer!: LoopbackTransport;
  onOpen: Transport['onOpen'] = null; onReliable: Transport['onReliable'] = null; onFast: Transport['onFast'] = null; onClose: Transport['onClose'] = null;
  bytes = 0; private q: { at: number; seq: number; run: () => void }[] = []; private n = 0; private lastReliable = 0; private now = 0;
  constructor(private o: { latency: number; jitter: number; loss: number; random: () => number }) {}
  static pair(o = { latency: 0.05, jitter: 0.01, loss: 0.02, random: Math.random }) { const a = new LoopbackTransport(o), b = new LoopbackTransport(o); a.peer = b; b.peer = a; return [a, b] as const; }
  sendReliable(t: string) { if (!this.open) return; this.bytes += t.length; const at = Math.max(this.lastReliable, this.now + this.o.latency + this.o.random() * this.o.jitter); this.lastReliable = at; this.q.push({ at, seq: this.n++, run: () => this.peer.onReliable?.(t) }); }
  sendFast(d: Uint8Array) { if (!this.open) return; this.bytes += d.length; if (this.o.random() < this.o.loss) return; const c = d.slice(); this.q.push({ at: this.now + this.o.latency + this.o.random() * this.o.jitter, seq: this.n++, run: () => this.peer.onFast?.(c) }); }
  advance(dt: number) { this.now += dt; const due = this.q.filter((m) => m.at <= this.now).sort((a, b) => a.at - b.at || a.seq - b.seq); this.q = this.q.filter((m) => m.at > this.now); for (const m of due) if (this.peer.open) m.run(); }
  close() { if (!this.open) return; this.open = false; this.q = []; this.onClose?.('geschlossen'); if (this.peer.open) this.peer.close(); }
}
