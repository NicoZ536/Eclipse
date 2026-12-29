/** Verbindung zu genau einem Gegenüber. Raum- und Weltcode kennen nur diese Schnittstelle. */
export interface Transport {
  readonly open: boolean;
  /** geordnet, garantiert */ sendReliable(text: string): void;
  /** darf bei Rückstau entfallen; das Neueste zählt */ sendFast(data: Uint8Array): void;
  /** noch nicht abgenommene Bytes */ readonly backlog?: number;
  onOpen: (() => void) | null; onReliable: ((text: string) => void) | null; onFast: ((data: Uint8Array) => void) | null; onClose: ((reason: string) => void) | null;
  close(): void;
  /** Trennt sofort, ohne auf die Gegenseite zu warten */ cut?(): void;
  /** Steuerrahmen der Gegenseite; true = Antwort auf unser Lebenszeichen. Der Browser gibt sie auch, wenn er seine Zeitgeber drosselt. */ onControl?: ((pong: boolean) => void) | null;
}

/** Wartende Bytes, ab denen der Browser keine Eingaben mehr nachschiebt */ export const CLOGGED = 16_384;
/** Direkt verbundenes Paar für Tests, mit einstellbarer Latenz, Schwankung und Verlust. Zeit wird von außen vorangetrieben. */
export class LoopbackTransport implements Transport {
  open = true; backlog = 0; peer!: LoopbackTransport;
  onOpen: Transport['onOpen'] = null; onReliable: Transport['onReliable'] = null; onFast: Transport['onFast'] = null; onClose: Transport['onClose'] = null;
  bytes = 0; private q: { at: number; seq: number; run: () => void }[] = []; private n = 0; private lastReliable = 0; private now = 0;
  constructor(private o: { latency: number; jitter: number; loss: number; random: () => number; /** auch Bilder und Eingaben in Reihenfolge, wie beim WebSocket über TCP */ ordered?: boolean; /** Anteil der Nachrichten, die alles dahinter aufhalten, bis sie wiederholt sind (s) */ stall?: { share: number; sec: number } }) {}
  static pair(o: ConstructorParameters<typeof LoopbackTransport>[0] = { latency: 0.05, jitter: 0.01, loss: 0.02, random: Math.random }) { const a = new LoopbackTransport(o), b = new LoopbackTransport(o); a.peer = b; b.peer = a; return [a, b] as const; }
  sendReliable(t: string) { if (!this.open) return; this.bytes += t.length; const at = Math.max(this.lastReliable, this.now + this.o.latency + this.o.random() * this.o.jitter); this.lastReliable = at; this.q.push({ at, seq: this.n++, run: () => this.peer.onReliable?.(t) }); }
  sendFast(d: Uint8Array) { if (!this.open) return; this.bytes += d.length; if (this.o.random() < this.o.loss) return; const c = d.slice(); let at = this.now + this.o.latency + this.o.random() * this.o.jitter; if (this.o.stall && this.o.random() < this.o.stall.share) at += this.o.stall.sec; if (this.o.ordered) this.lastReliable = at = Math.max(at, this.lastReliable); this.q.push({ at, seq: this.n++, run: () => this.peer.onFast?.(c) }); }
  advance(dt: number) { this.now += dt; const due = this.q.filter((m) => m.at <= this.now).sort((a, b) => a.at - b.at || a.seq - b.seq); this.q = this.q.filter((m) => m.at > this.now); for (const m of due) if (this.peer.open) m.run(); }
  close() { if (!this.open) return; this.open = false; this.q = []; this.onClose?.('geschlossen'); if (this.peer.open) this.peer.close(); }
}

/** Browserseite der Raumverbindung. */
export class SocketTransport implements Transport {
  onOpen: Transport['onOpen'] = null; onReliable: Transport['onReliable'] = null; onFast: Transport['onFast'] = null; onClose: Transport['onClose'] = null;
  private ws: WebSocket; private done = false;
  constructor(url: string) {
    this.ws = new WebSocket(url); this.ws.binaryType = 'arraybuffer';
    this.ws.onopen = () => { if (!this.done) this.onOpen?.(); }; this.ws.onclose = () => this.end('Verbindung geschlossen');
    this.ws.onmessage = (e) => { if (this.done) return; if (typeof e.data === 'string') this.onReliable?.(e.data); else this.onFast?.(new Uint8Array(e.data as ArrayBuffer)); };
  }
  get open() { return !this.done && this.ws.readyState === 1; }
  get backlog() { return this.ws.bufferedAmount; }
  sendReliable(t: string) { if (this.open) this.ws.send(t); }
  /** Eingaben wiederholen sich; staut sich der Versand, fällt ein Paket aus. */
  sendFast(d: Uint8Array) { if (this.open && this.ws.bufferedAmount < CLOGGED) this.ws.send(d as Uint8Array<ArrayBuffer>); }
  /** Meldet das Ende sofort: Ein eingeschlafener Socket braucht dafür sonst Minuten. */
  close() { this.ws.close(); this.end('geschlossen'); }
  private end(why: string) { if (this.done) return; this.done = true; this.onClose?.(why); }
}
