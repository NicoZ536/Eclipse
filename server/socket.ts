import type { IncomingMessage, Server } from 'node:http';
import type { Socket } from 'node:net';
import type { Duplex } from 'node:stream';
import { STATUS_CODES } from 'node:http';
import { type WebSocket, WebSocketServer } from 'ws';
import { LIMITS, SOCKET_PATH } from '../src/contracts/net';
import type { Transport } from '../src/net/transport';
import type { RoomAccount } from './rooms/backend';
import type { Rooms } from './rooms/Rooms';
import { innerPath } from './path';

export interface SocketOptions {
  /** Unterpfad der Seite, beginnt und endet mit `/` */ base: string; /** Darf eine Seite dieses Ursprungs verbinden? */ origin(origin: string | undefined, req: IncomingMessage): boolean;
  /** Anmeldung aus dem Cookie; null = nicht angemeldet */ authenticate(req: IncomingMessage): Promise<RoomAccount | null>; rooms: Rooms; /** gleichzeitige Verbindungen insgesamt */ max?: number;
}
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
const refuse = (s: Duplex, status: number) => { s.on('error', () => {}); s.end(`HTTP/1.1 ${status} ${STATUS_CODES[status]}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`); };

/** Nimmt Raumverbindungen am vorhandenen HTTP-Server an. Ursprung und Anmeldung sind geprüft, bevor die Verbindung steht. */
export function attachSocket(server: Server, o: SocketOptions) {
  // maxPayload begrenzt jeden Rahmen, bevor er im Speicher liegt. Ohne permessage-deflate: spart Speicher und Rechenzeit je Verbindung.
  const wss = new WebSocketServer({ noServer: true, maxPayload: LIMITS.textBytes, perMessageDeflate: false, clientTracking: true }), max = o.max ?? 200; let pending = 0;
  server.on('upgrade', async (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    let path: string | null; try { path = innerPath(o.base, new URL(req.url ?? '/', 'http://x').pathname); } catch { return refuse(socket, 400); }
    if (path?.toLowerCase() !== SOCKET_PATH) return refuse(socket, 404); if (!o.origin(req.headers.origin, req)) return refuse(socket, 403); if (wss.clients.size + pending >= max) return refuse(socket, 503);
    const broken = () => socket.destroy(); socket.on('error', broken); pending++;
    try {
      const account = await o.authenticate(req); if (socket.destroyed) return; if (!account) return refuse(socket, 401); socket.off('error', broken); (socket as Socket).setNoDelay?.(true);
      wss.handleUpgrade(req, socket, head, (ws) => o.rooms.accept(new WsTransport(ws), account));
    } catch { refuse(socket, 500); } finally { pending--; }
  });
  // Lebenszeichen halten die Verbindung durch vorgeschaltete Webserver offen, auch wenn in der Lobby nichts geschieht.
  const beat = setInterval(() => { for (const ws of wss.clients) if (ws.readyState === 1) ws.ping(); }, LIMITS.heartbeat * 1000); beat.unref();
  return { wss, close() { clearInterval(beat); for (const ws of wss.clients) ws.terminate(); wss.close(); } };
}
