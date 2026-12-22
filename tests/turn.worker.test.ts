import { afterEach, describe, expect, it, vi } from 'vitest';
// @ts-expect-error reines JavaScript ohne Typen
import worker from '../server/turn-worker.mjs';

const SITE = 'https://nicoz536.github.io', env = { TURN_KEY_ID: 'kennung', TURN_KEY_TOKEN: 'geheim', ALLOWED_ORIGINS: `${SITE}, http://localhost:5173` };
const ask = (origin: string | null = SITE, e: object = env, method = 'GET'): Promise<Response> => worker.fetch(new Request('https://ice.example/', { method, headers: origin ? { origin } : {} }), e);
const reply = (body: unknown, status = 200) => { const f = vi.fn(async (_u: string, _i: RequestInit) => new Response(JSON.stringify(body), { status })); vi.stubGlobal('fetch', f); return f; };
afterEach(() => vi.unstubAllGlobals());

describe('TURN-Zugangsdienst', () => {
  it('gibt der eigenen Seite kurzlebige Zugänge ohne Port 53, bei Liste wie bei Einzeleintrag', async () => {
    const one = { urls: ['turn:t.example:3478?transport=udp', 'turn:t.example:53?transport=udp', 'turns:t.example:5349?transport=tcp'], username: 'u', credential: 'c' }, want = [{ ...one, urls: [one.urls[0], one.urls[2]] }];
    for (const iceServers of [one, [one, { urls: 'stun:s.example:53' }]]) {
      const f = reply({ iceServers }), r = await ask(); expect(r.status).toBe(200); expect(r.headers.get('access-control-allow-origin')).toBe(SITE); expect(await r.json()).toEqual({ iceServers: want });
      expect(f.mock.calls[0]![0]).toContain('/kennung/credentials/generate-ice-servers'); expect((f.mock.calls[0]![1].headers as Record<string, string>).authorization).toBe('Bearer geheim');
    }
  });
  it('weist fremde Seiten ab, ohne einen Zugang anzufordern', async () => { const f = reply({}); for (const o of [null, 'https://fremd.example', `${SITE}.fremd.example`]) { const r = await ask(o); expect(r.status).toBe(403); expect(r.headers.get('access-control-allow-origin')).toBeNull(); } expect(f).not.toHaveBeenCalled(); });
  it('verrät bei Störungen nichts und liefert eine leere Liste', async () => {
    reply({ error: 'geheim' }, 401); let r = await ask(); expect(r.status).toBe(502); expect(await r.text()).toBe('{"iceServers":[]}');
    r = await ask(SITE, { ALLOWED_ORIGINS: SITE }); expect(r.status).toBe(503); r = await ask(SITE, env, 'POST'); expect(r.status).toBe(405);
    vi.stubGlobal('fetch', async () => { throw new Error('geheim'); }); r = await ask(); expect(r.status).toBe(502); expect(await r.text()).not.toContain('geheim');
  });
});
