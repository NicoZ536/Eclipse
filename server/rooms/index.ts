import type { CreateRooms } from '../ports';

/** Platzhalter, bis der Raumteil eingesetzt ist: Konten und Solo laufen, Räume gibt es nicht. */
export const createRooms: CreateRooms = () => ({
  upgrade: (_req, socket) => { socket.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\nContent-Length: 0\r\n\r\n'); },
  sessionsEnded: () => {}, status: () => ({ open: 0, max: 0, players: 0, runs: 0 }), drain: () => {}, stop: async () => {},
});
