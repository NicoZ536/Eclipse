/** Update von Fassung 42: Neue Rohstoffe mit Bestand 0 machen einen Stand nicht „geändert“. Sonst fragte das Spiel an zwei Geräten, welcher Stand gelten soll, obwohl nur an einem gespielt wurde. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { device, sleep, stub } from './app.account.kit';
import { contentSum } from '../src/meta/saving/compare';
import { newProfile } from '../src/meta/profile';
import { KNOWN_42 } from '../src/meta/saving/shelf';
import { PASSWORD, cleanup, serve } from './server.kit';

beforeEach(stub); afterEach(async () => { await cleanup(); vi.unstubAllGlobals(); });
/** wie Fassung 42 speicherte: ohne Kenntnis der neuen Rohstoffe */
const as42 = (p: { resources: Record<string, number> }) => { for (const r in p.resources) if (!(KNOWN_42.resources as readonly string[]).includes(r)) delete p.resources[r]; };

it('das zweite Gerät übernimmt nach dem Update still, was am ersten gespielt wurde', async () => {
  const s = await serve(), here = device(s), there = device(s), a = await here.open(); await a.account.register('Mira', PASSWORD); a.hero('Held'); as42(a.p); a.gold_(5); expect(await a.settle()).toBe('saved'); await sleep(50); expect(a.p.resources.wintersilver).toBeUndefined(); a.die();
  const b = await there.open(); await b.account.login('Mira', PASSWORD); expect(b.gold).toBe(5); b.gold_(70); expect(await b.settle()).toBe('saved'); b.die();
  const c = await here.open(); await sleep(200); expect(c.st).toMatchObject({ choice: null, sync: 'saved' }); expect(c.gold).toBe(70); expect(c.p.resources.wintersilver).toBe(0); c.die();
});
it('zählt neue Rohstoffe, sobald man welche hat, in jeder Welt', () => {
  const p = newProfile(), q = structuredClone(p); as42(q); expect(contentSum(q)).toBe(contentSum(p)); p.resources.wintersilver = 1; expect(contentSum(q)).not.toBe(contentSum(p)); const g = structuredClone(q) as any; delete g.resources.gold; expect(contentSum(g)).not.toBe(contentSum(q));
  const two = (n: number) => { const x = structuredClone(q); x.world = 'a'; x.worlds = { b: { resources: { ...x.resources, wintersilver: n }, hub: x.hub, story: x.story } }; return contentSum(x); }; const bare = structuredClone(q); bare.world = 'a'; bare.worlds = { b: { resources: q.resources, hub: q.hub, story: q.story } }; expect(two(0)).toBe(contentSum(bare)); expect(two(2)).not.toBe(two(0));
});
