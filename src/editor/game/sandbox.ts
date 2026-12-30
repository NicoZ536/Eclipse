/**
 * Muss als Erstes geladen werden: Sperrt das Spiel im Editor von allem ab, was zum regulären Spiel gehört (docs/debugging/SICHERHEIT.md).
 * Der Browserspeicher bekommt eigene Schlüssel, der Spielserver ist nicht erreichbar. Damit kann hier weder ein Spielstand noch ein anderer Spieler berührt werden.
 */
export const PREFIX = 'eclipse-editor-spiel:';

/**
 * So viele Zeichen belegt der Sandkasten höchstens. Der Browser gibt der ganzen Adresse nur einen Topf von rund fünf Millionen: Ohne Grenze verdrängte ein großer Prüfstand
 * die Sicherungen des echten Spielstands. Was nicht passt, legt das Spiel im Sandkasten von selbst nur in seiner Datenbank ab.
 */
export const ROOM = 1_000_000;
/** `localStorage` mit eigenem Namensraum: Das Spiel darin sieht und ändert nur Schlüssel, die es selbst angelegt hat. */
export function scoped(real: Storage, prefix: string, most = ROOM): Storage {
  const own = () => { const keys: string[] = []; for (let i = 0; i < real.length; i++) { const k = real.key(i); if (k?.startsWith(prefix)) keys.push(k.slice(prefix.length)); } return keys; };
  return {
    get length() { return own().length; },
    key: (i: number) => own()[i] ?? null,
    getItem: (k: string) => real.getItem(prefix + k),
    setItem: (k: string, v: string) => {
      const used = own().reduce((n, o) => (o === String(k) ? n : n + o.length + (real.getItem(prefix + o)?.length ?? 0)), 0); if (used + String(k).length + String(v).length > most) throw new DOMException('Der Speicher des Sandkastens ist voll.', 'QuotaExceededError'); real.setItem(prefix + k, v);
    },
    removeItem: (k: string) => real.removeItem(prefix + k),
    clear: () => { for (const k of own()) real.removeItem(prefix + k); },
  } as Storage;
}

/** Gehört die Adresse zum Spielserver? */
export const isApi = (url: string, base: string): boolean => { try { return /(^|\/)api(\/|$)/i.test(decodeURIComponent(new URL(url, base).pathname)); } catch { return true; } };
/** Weitere Wege ins Netz oder zu anderen Fenstern des Spiels. Das Spiel benutzt keinen davon; hier bleiben sie zu, auch wenn sich das einmal ändert. */ const SHUT = ['XMLHttpRequest', 'EventSource', 'WebTransport', 'BroadcastChannel', 'SharedWorker', 'RTCPeerConnection'] as const;

export function lockDown(w: Window & typeof globalThis): void {
  for (const name of ['localStorage', 'sessionStorage'] as const) {
    let store: Storage | null = null; try { store = scoped(w[name], PREFIX); } catch { /* gesperrt */ }
    Object.defineProperty(w, name, { configurable: true, get: () => { if (!store) throw new DOMException('Kein Speicher', 'SecurityError'); return store; } });
  }
  const real = w.fetch.bind(w);
  w.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    return isApi(url, w.document.baseURI) ? Promise.reject(new TypeError('Im Editor ist der Spielserver nicht erreichbar.')) : real(input, init);
  }) as typeof fetch;
  w.navigator.sendBeacon = () => false;
  const shut = class { constructor() { throw new DOMException('Im Editor ist der Spielserver nicht erreichbar.', 'SecurityError'); } };
  w.WebSocket = shut as unknown as typeof WebSocket; for (const name of SHUT) if (name in w) Object.defineProperty(w, name, { configurable: true, value: shut });
}
if (typeof window !== 'undefined' && typeof document !== 'undefined') lockDown(window);
