import { describe, expect, it, vi } from 'vitest';
import { Relay } from '../src/net/relay';

const turn = (n: number) => ({ urls: `turn:r${n}.example:80`, username: 'u', credential: 'c' }), URL_ = 'https://relay.example/credentials?apiKey=x';
const make = (body: unknown, o: { status?: number; url?: string } = {}) => { const s = { t: 0 }, get = vi.fn(async () => new Response(JSON.stringify(body), { status: o.status ?? 200 })); return { s, get, r: new Relay(o.url ?? URL_, get as unknown as typeof fetch, () => s.t) }; };
describe('Relay-Zugänge', () => {
  it('liest Liste und Objektform, behält nur brauchbare Relay-Einträge', async () => {
    const want = [{ urls: ['turn:r1.example:80'], username: 'u', credential: 'c' }], noise = [{ urls: 'stun:s.example:80' }, { urls: 'turn:ohne.example' }, null, { urls: 7, username: 'u', credential: 'c' }, { ...turn(2), urls: 'turn:r2.example:53' }];
    expect(await make([turn(1), ...noise]).r.servers()).toEqual(want); expect(await make({ iceServers: [...noise, turn(1)] }).r.servers()).toEqual(want); expect(await make({ iceServers: turn(1) }).r.servers()).toEqual(want);
    expect(await make([1, 2, 3, 4, 5, 6].map(turn)).r.servers()).toHaveLength(4);
  });
  it('fragt ohne sichere Adresse nie an', async () => { for (const url of ['', 'http://relay.example', 'quatsch']) { const a = make([turn(1)], { url }); expect(await a.r.servers()).toEqual([]); expect(a.get).not.toHaveBeenCalled(); } });
  it('merkt sich gültige Zugänge kurz, Störungen nicht', async () => {
    const a = make([turn(1)]); await Promise.all([a.r.servers(), a.r.servers()]); await a.r.servers(); expect(a.get).toHaveBeenCalledTimes(1); a.s.t = 11 * 60e3; await a.r.servers(); expect(a.get).toHaveBeenCalledTimes(2);
    for (const b of [make({ error: 'x' }, { status: 401 }), make('unsinn'), make(null)]) { expect(await b.r.servers()).toEqual([]); await b.r.servers(); expect(b.get).toHaveBeenCalledTimes(2); }
    const c = new Relay(URL_, (async () => { throw new TypeError('offline'); }) as unknown as typeof fetch); expect(await c.servers()).toEqual([]);
  });
});
