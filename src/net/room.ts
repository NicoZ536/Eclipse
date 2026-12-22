/** Was eine Koop-Verbindung über das Neuladen der Seite rettet. Liegt je Tab in sessionStorage; ist der Speicher gesperrt, gilt alles nur bis zum Neuladen. */
const read = (k: string): any => { try { return JSON.parse(sessionStorage.getItem(k) ?? 'null'); } catch { return null; } };
const write = (k: string, v: object | null) => { try { if (v) sessionStorage.setItem(k, JSON.stringify(v)); else sessionStorage.removeItem(k); } catch { /* gesperrter Speicher */ } };

/** Platz des Gasts beim Host; `settled` = zuletzt abgerechnete Welt. */
export interface Seat { code: string; token: string; settled: number }
const SEAT = 'rogue-duo-eclipse-seat';
export const readSeat = (): Seat | null => { const s = read(SEAT); return typeof s?.code === 'string' && typeof s.token === 'string' ? { code: s.code, token: s.token, settled: Number(s.settled) || 0 } : null; };
export const writeSeat = (s: Seat | null) => write(SEAT, s?.code ? s : null);

/** Geöffneter Raum des Hosts. iOS verwirft den Tab gern, während der Link verschickt wird; der Code muss danach weiter gelten. */
export interface Room { code: string; /** Zugang beim Vermittlungsserver: Mit demselben gehört der Code weiter uns */ sig: string; /** Platz des Mitspielers */ partner: string | null; /** Nummer der letzten gemeinsamen Welt */ session: number }
const ROOM = 'rogue-duo-eclipse-room', /** so lange nach dem letzten Lebenszeichen gilt die Einladung noch */ ROOM_TTL = 30 * 60_000;
export const readRoom = (): Room | null => {
  const r = read(ROOM), age = Date.now() - Number(r?.at); if (typeof r?.code !== 'string' || !/^[A-Z0-9]{6}$/.test(r.code) || typeof r.sig !== 'string' || !r.sig || !(age >= -60_000 && age < ROOM_TTL)) return null;
  return { code: r.code, sig: r.sig, partner: typeof r.partner === 'string' ? r.partner : null, session: Number(r.session) || 0 };
};
export const writeRoom = (r: Room | null) => write(ROOM, r && { ...r, at: Date.now() });

/**
 * Hält den Raum für dieses Fenster. Beim Duplizieren eines Tabs wandert sessionStorage mit; ohne Sperre würden sich beide Fenster den Code endlos abnehmen.
 * null = ein anderes Fenster hat ihn. Ohne Web Locks (kein HTTPS) gibt es keine Prüfung. Mehrere Anläufe überbrücken das Ende der alten Seite beim Neuladen;
 * bewusst ohne Zeitgrenze im Aufruf, denn die liefe schon ab, während der Seitenstart den Hauptfaden blockiert.
 */
export async function holdRoom(code: string): Promise<(() => void) | null> {
  const free = () => {}; let locks: LockManager | undefined; try { locks = navigator.locks; } catch { /* gesperrt */ } if (!locks) return free;
  for (let i = 0; i < 6; i++) {
    const got = await new Promise<(() => void) | null>((ok) => { locks.request(`rogue-duo-eclipse-room-${code}`, { ifAvailable: true }, (l) => (l ? new Promise<void>((end) => ok(end)) : ok(null))).catch(() => ok(free)); });
    if (got) return got; await new Promise((r) => setTimeout(r, 400));
  }
  return null;
}
