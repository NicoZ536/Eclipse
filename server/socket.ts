import type { IncomingMessage } from 'node:http';
import type { Socket } from 'node:net';
import type { Duplex } from 'node:stream';
import { type WebSocket, WebSocketServer } from 'ws';
import { LIMITS } from '../src/contracts/net';
import type { Transport } from '../src/net/transport';

/** Serverseite einer Raumverbindung */
class WsTransport implements Transport {
  onOpen: Transport['onOpen'] = null; onReliable: Transport['onReliable'] = null; onFast: Transport['onFast'] = null; onClose: Transport['onClose'] = null;
  constructor(private ws: WebSocket) {
    ws.binaryType = 'nodebuffer'; ws.on('message', (d: Buffer, binary) => { if (binary) this.onFast?.(d); else this.onReliable?.(d.toString('utf8')); });
    ws.on('close', () => this.onClose?.('Verbindung geschlossen')); ws.on('error', () => ws.terminate()); // zu lange oder fehlerhafte Rahmen
  }
  get open() { return this.ws.readyState === 1; }
  get backlog() { return this.ws.bufferedAmount; }
  sendReliable(t: string) { if (this.open) this.ws.send(t); }
  sendFast(d: Uint8Array) { if (this.open) this.ws.send(d, { binary: true }); }
  /** Was schon unterwegs ist, etwa der Grund der Trennung, kommt noch an; antwortet der Browser nicht, trennt `ws` nach kurzer Frist. */
  close() { if (this.ws.bufferedAmount > 65_536) this.ws.terminate(); else this.ws.close(1000); }
}

/** Übernimmt Raumverbindungen. Pfad, Ursprung und Anmeldung hat `http.ts` geprüft. `max`: gleichzeitige Verbindungen insgesamt */
export function roomSockets(max = 200) {
  // maxPayload begrenzt jeden Rahmen, bevor er im Speicher liegt. Ohne permessage-deflate: spart Speicher und Rechenzeit je Verbindung.
  const wss = new WebSocketServer({ noServer: true, maxPayload: LIMITS.textBytes, perMessageDeflate: false, clientTracking: true });
  // Lebenszeichen halten die Verbindung durch vorgeschaltete Webserver offen, auch wenn in der Lobby nichts geschieht.
  const beat = setInterval(() => { for (const ws of wss.clients) if (ws.readyState === 1) ws.ping(); }, LIMITS.heartbeat * 1000); beat.unref();
  return {
    get size() { return wss.clients.size; },
    accept(req: IncomingMessage, socket: Duplex, head: Buffer, then: (t: Transport) => void) {
      if (wss.clients.size >= max) { socket.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\nContent-Length: 0\r\n\r\n'); return; }
      (socket as Socket).setNoDelay?.(true); wss.handleUpgrade(req, socket, head, (ws) => then(new WsTransport(ws)));
    },
    /** Erst höflich, damit der letzte Satz noch ankommt; was dann noch steht, wird getrennt. */
    async close() { clearInterval(beat); for (const ws of wss.clients) ws.close(1001); for (let i = 0; i < 20 && wss.clients.size; i++) await new Promise((r) => setTimeout(r, 50)); for (const ws of wss.clients) ws.terminate(); wss.close(); },
  };
}
