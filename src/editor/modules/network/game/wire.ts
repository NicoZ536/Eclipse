import type { Transport } from '../../../../net/transport';
import { type LineSettings, type Msg, classify, textBytes } from '../line';

/** Wartezeit, bis TCP ein verlorenes Paket wiederholt: Mindestwert von Linux und Windows, dazu die Laufzeit */ const REPEAT = 200;
/** So lange hält eine vertauschte Nachricht höchstens auf ihre Nachfolgerin */ const SWAP_WAIT = 250;
interface Item { at: number; seq: number; m: Msg; data: string | Uint8Array }

/** Ein Ende der Leitung; Spiel und Spielserver sehen nur die Schnittstelle `Transport`. */
export class End implements Transport {
  open = false; peer!: End; onOpen: Transport['onOpen'] = null; onReliable: Transport['onReliable'] = null; onFast: Transport['onFast'] = null; onClose: Transport['onClose'] = null;
  constructor(private wire: Wire, readonly dir: 'up' | 'down') {}
  get backlog() { return this.wire.backlog(this.dir); }
  sendReliable(t: string) { if (this.open) this.wire.send(this.dir, t); } sendFast(d: Uint8Array) { if (this.open) this.wire.send(this.dir, d.slice()); }
  close() { this.wire.end('geschlossen'); } cut() { this.wire.end('getrennt'); }
}
export interface WireHooks { now(): number; random(): number; settings(): LineSettings; /** Sperre bis zu dieser Zeit (Funkloch), 0 = keine */ hole(): number; log(m: Msg): void; player: number; nr(): number; /** Ein Empfänger ist an einer Nachricht gescheitert */ failed(m: Msg, dir: 'up' | 'down', e: Error): void; /** Der Empfänger konnte sie nicht lesen, ohne zu scheitern */ readable(d: string | Uint8Array): boolean }

/** Nachgebildete Leitung zwischen einem Mitspieler (`client`) und dem Spielserver (`server`) mit Verzögerung, Schwankung, Verlust, Bandbreite, Funklöchern, vertauschten und verfälschten Nachrichten. Zeit läuft nur in `advance`. */
export class Wire {
  readonly client = new End(this, 'up'); readonly server = new End(this, 'down'); closed = false; private q: Item[] = []; private seq = 0; private free = { up: 0, down: 0 }; private last = { up: 0, down: 0 }; private held: { up: (Item & { until: number }) | null; down: (Item & { until: number }) | null } = { up: null, down: null }; /** nächste Nachricht dieser Richtung verfälschen */ spoil = { up: 0, down: 0 }; private readyAt: number;
  constructor(private h: WireHooks, /** Aufbau abgelehnt: Der Dienst ist nicht erreichbar */ private blocked = false) { this.client.peer = this.server; this.server.peer = this.client; const s = h.settings(); this.readyAt = Math.max(h.now(), h.hole()) + (blocked ? 400 : 3 * s.latency + h.random() * s.jitter); /* TCP- und TLS-Handschlag */ }
  backlog(dir: 'up' | 'down') { const s = this.h.settings(), rate = dir === 'up' ? s.up : s.down, until = Math.max(this.free[dir], this.h.hole()), wait = until - this.h.now(); if (wait <= 0) return 0; return rate ? (Math.max(0, this.free[dir] - this.h.now()) * rate) / 8 : this.q.reduce((a, i) => (i.m.dir === dir && i.at >= until ? a + i.m.bytes : a), 0); }

  send(dir: 'up' | 'down', data: string | Uint8Array) {
    const { h } = this, s = h.settings(), now = h.now(), text = typeof data === 'string', bytes = typeof data === 'string' ? textBytes(data) : data.length, m: Msg = { nr: h.nr(), t: now, player: h.player, dir, ...classify(data), bytes, state: 'moving', took: NaN, swapped: false, data }; h.log(m);
    const hole = h.hole(), rate = dir === 'up' ? s.up : s.down, start = Math.max(now, this.free[dir], hole); if (!s.ordered && !text && hole > now) { m.state = 'lost'; return; }
    const sent = start + (rate ? (bytes * 8) / rate : 0); this.free[dir] = sent; let at = sent + s.latency + h.random() * s.jitter;
    if (h.random() * 100 < s.loss) { if (!s.ordered && !text) { m.state = 'lost'; return; } let wait = REPEAT + 2 * s.latency; at += wait; m.state = 'again'; for (let k = 0; k < 6 && h.random() * 100 < s.loss; k++) { wait *= 2; at += wait; } }
    if (this.spoil[dir] > 0 || h.random() * 100 < s.corrupt) { if (this.spoil[dir] > 0) this.spoil[dir]--; data = this.damage(data); m.data = data; m.state = 'damaged'; }
    if (s.ordered || text) this.last[dir] = at = Math.max(at, this.last[dir]); const item: Item = { at, seq: this.seq++, m, data }, held = this.held[dir];
    if (held) { this.held[dir] = null; this.q.push(item); held.at = Math.max(held.at, at); held.seq = this.seq++; this.q.push(held); this.last[dir] = Math.max(this.last[dir], held.at); return; }
    if (h.random() * 100 < s.swap) { m.swapped = true; this.held[dir] = { ...item, until: now + SWAP_WAIT }; return; } this.q.push(item);
  }
  /** Kippt einzelne Bytes oder schneidet das Ende ab */
  private damage(d: string | Uint8Array): string | Uint8Array { const { h } = this, r = (n: number) => Math.floor(h.random() * n), cut = h.random() < 0.35; if (typeof d === 'string') { if (cut) return d.slice(0, r(d.length)); const i = r(d.length); return `${d.slice(0, i)}${String.fromCharCode(33 + r(90))}${d.slice(i + 1)}`; } if (cut) return d.slice(0, r(d.length)); const c = d.slice(); for (let k = 0; k < 1 + r(3); k++) { const i = r(c.length); c[i] = c[i]! ^ (1 << r(8)); } return c; }

  advance() {
    const now = this.h.now(); if (this.closed) return; if (!this.client.open) { if (now < this.readyAt) return; if (this.blocked) return this.end('nicht erreichbar'); this.client.open = this.server.open = true; this.server.onOpen?.(); this.client.onOpen?.(); }
    for (const dir of ['up', 'down'] as const) { const held = this.held[dir]; if (held && now >= held.until) { this.held[dir] = null; this.q.push(held); } }
    if (!this.q.some((i) => i.at <= now)) return; const due = this.q.filter((i) => i.at <= now).sort((a, b) => a.at - b.at || a.seq - b.seq); this.q = this.q.filter((i) => i.at > now);
    for (const i of due) {
      if (this.closed) { i.m.state = 'cut'; continue; } const to = i.m.dir === 'up' ? this.server : this.client; i.m.took = now - i.m.t; const damaged = i.m.state === 'damaged'; if (i.m.state === 'moving') i.m.state = 'ok'; if (damaged && !this.h.readable(i.data)) i.m.state = 'bad';
      try { if (typeof i.data === 'string') to.onReliable?.(i.data); else to.onFast?.(i.data); } catch (e) { i.m.state = 'bad'; i.m.error = e instanceof Error ? e.message : String(e); this.h.failed(i.m, i.m.dir, e as Error); }
    }
  }
  end(why: string) { if (this.closed) return; this.closed = true; for (const i of this.q) i.m.state = 'cut'; for (const h of [this.held.up, this.held.down]) if (h) h.m.state = 'cut'; this.q = []; const was = this.client.open; this.client.open = this.server.open = false; this.client.onClose?.(why); if (was || this.server.onClose) this.server.onClose?.(why); }
}
