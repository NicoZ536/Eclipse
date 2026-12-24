import type { IncomingMessage } from 'node:http';
import type { Socket } from 'node:net';
import type { Duplex } from 'node:stream';
import { type WebSocket, WebSocketServer } from 'ws';
import { LIMITS } from '../src/contracts/net';
import type { Transport } from '../src/net/transport';

/** So lange darf eine Gegenstelle zum Schließen brauchen */ const BYE = 2000;
/** Lehnt ab und trennt ganz. `end` allein schließt nur die eigene Hälfte: Wer seine offen lässt, belegte den Anschluss für immer. */
export function reject(s: Duplex, status: string) { s.once('finish', () => s.destroy()); setTimeout(() => s.destroy(), BYE).unref(); s.end(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`); }

/** Serverseite einer Raumverbindung */
class WsTransport implements Transport {
  onOpen: Transport['onOpen'] = null; onReliable: Transport['onReliable'] = null; onFast: Transport['onFast'] = null; onClose: Transport['onClose'] = null; onControl: Transport['onControl'] = null;
  constructor(private ws: WebSocket) {
    ws.binaryType = 'nodebuffer'; ws.on('message', (d: Buffer, binary) => { if (binary) this.onFast?.(d); else this.onReliable?.(d.toString('utf8')); });
    ws.on('close', () => this.onClose?.('Verbindung geschlossen')); ws.on('error', () => ws.terminate()); ws.on('ping', () => this.onControl?.(false)); ws.on('pong', () => this.onControl?.(true)); // zu lange oder fehlerhafte Rahmen
  }
  get open() { return this.ws.readyState === 1; }
  get backlog() { return this.ws.bufferedAmount; }
  sendReliable(t: string) { if (this.open) this.ws.send(t); }
  sendFast(d: Uint8Array) { if (this.open) this.ws.send(d, { binary: true }); }
  /** Was schon unterwegs ist, etwa der Grund der Trennung, kommt noch an; antwortet der Browser nicht, endet es nach kurzer Frist. */
  close() { if (this.ws.bufferedAmount > 65_536) this.cut(); else { this.ws.close(1000); setTimeout(() => this.cut(), BYE).unref(); } }
  cut() { this.ws.terminate(); }
}

/**
 * Übernimmt die Leitungen der Spieler. Pfad, Ursprung und Anmeldung hat `http.ts` geprüft. `max`: gleichzeitige Verbindungen insgesamt, `perLine`: von einem Anschluss (ein Haushalt, ein Wohnheim).
 * Jeder Angemeldete hält eine, vom Titelbild an, auch wer allein spielt: darum mehr, als je zugleich zusammen spielen. 500 ruhende belegen unter 10 MB (gemessen).
 */
export function roomSockets(max = 500, perLine = 40) {
  const lines = new WeakMap<WebSocket, string>();
  // maxPayload begrenzt jeden Rahmen, bevor er im Speicher liegt. Ohne permessage-deflate: spart Speicher und Rechenzeit je Verbindung.
  const wss = new WebSocketServer({ noServer: true, maxPayload: LIMITS.textBytes, perMessageDeflate: false, clientTracking: true });
  // Lebenszeichen halten die Verbindung durch vorgeschaltete Webserver offen, auch wenn gerade nichts geschieht.
  const beat = setInterval(() => { for (const ws of wss.clients) if (ws.readyState === 1) ws.ping(); }, LIMITS.heartbeat * 1000); beat.unref();
  return {
    get size() { return wss.clients.size; },
    accept(req: IncomingMessage, socket: Duplex, head: Buffer, then: (t: Transport) => void, line = '') {
      let near = 0; if (line) for (const ws of wss.clients) if (lines.get(ws) === line) near++; if (wss.clients.size >= max || near >= perLine) return reject(socket, '503 Service Unavailable');
      (socket as Socket).setNoDelay?.(true); wss.handleUpgrade(req, socket, head, (ws) => { lines.set(ws, line); then(new WsTransport(ws)); });
    },
    /** Erst höflich, damit der letzte Satz noch ankommt; was dann noch steht, wird getrennt. */
    async close() { clearInterval(beat); for (const ws of wss.clients) ws.close(1001); for (let i = 0; i < 20 && wss.clients.size; i++) await new Promise((r) => setTimeout(r, 50)); for (const ws of wss.clients) ws.terminate(); wss.close(); },
  };
}
