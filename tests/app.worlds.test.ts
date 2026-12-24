/** Eigene Spielstände je neuem Spiel: Konto, Server, Räume und alte Fenster. Reine Regeln: meta.worlds.test.ts */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PASSWORD, browser, cleanup, envelope, profile, serve } from './server.kit';
import { device, sleep, stub } from './app.account.kit';
import { item, loot } from './meta.helpers';
import { worldFor } from '../src/meta/common';
import { activate, startWorld } from '../src/meta/worlds';
import { newCharacter } from '../src/meta/profile';
beforeEach(stub); afterEach(async () => { await cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
/** Gerät mit Konto und einem Spielstand mit 700 Gold */
const start = async () => { const s = await serve(), d = device(s), a = await d.open(); expect((await a.account.register('Mira', PASSWORD)).ok).toBe(true); a.hero('Alt'); a.gold_(700); expect(await a.settle()).toBe('saved'); await sleep(100); await a.settle(); return { s, d, a, old: a.p.characters[0].id as string }; };
const golds = (p: any) => Object.fromEntries(p.characters.map((c: any) => [c.name, worldFor(p, c).resources.gold]));

describe('Mehrere Spielstände in einem Konto', () => {
  it('kommen auf dem zweiten Gerät an, und bloßes Wechseln ist nirgends ein Widerspruch', async () => {
    const { s, d, a, old } = await start(), rev = a.account.rev; a.hero('Neu'); expect(a.gold).toBe(0); a.gold_(5); await sleep(100); expect(await a.settle()).toBe('saved'); expect(a.account.rev).toBeGreaterThan(rev);
    const b = await device(s).open(); await b.account.login('Mira', PASSWORD); expect(golds(b.p)).toEqual({ Alt: 700, Neu: 5 }); const at = b.account.rev; b.app.selectCharacter(old); expect(b.gold).toBe(700); await b.app.flush(); await sleep(150); await b.settle(); expect(b.st).toMatchObject({ sync: 'saved', choice: null });
    b.gold_(701); await sleep(150); expect(await b.settle()).toBe('saved'); expect(b.account.rev).toBeGreaterThan(at); await a.app.flush(); expect((await a.account.syncNow()).ok).toBe(true); await (a.account as any).catchUp(); expect(a.st.choice).toBeNull(); expect(golds(a.p)).toEqual({ Alt: 701, Neu: 5 }); expect([a.app.character.name, a.gold]).toEqual(['Neu', 5]);
    a.die(); const again = await d.open(); expect(again.st).toMatchObject({ sync: 'saved', choice: null }); expect(golds(again.p)).toEqual({ Alt: 701, Neu: 5 });
  });
  it('eine Raumabrechnung gehört zu dem, der den Lauf spielte, nicht zu dem, der gerade gewählt ist', async () => {
    const { s, a, old } = await start(); a.hero('Neu'); await sleep(100); expect(await a.settle()).toBe('saved'); const lone = structuredClone(a.p.resources);
    await s.helper.runOpen({ id: 'l', region: 'woods', difficulty: 'wanderer', seed: 1, players: [{ accountId: 1, characterId: old }] }); const r = await s.helper.runBook('l', 1, { run: { time: 700, cleared: [1, 2, 3], secrets: 0 }, loot: loot({ xp: 500, resources: { gold: 300 }, items: [item()] }), story: ['veyra_1'], outcome: 'victory' });
    expect((await a.account.adoptBooked(r)).ok).toBe(true); expect(a.app.character.name).toBe('Neu'); expect(a.p.resources).toEqual(lone); expect(a.p.story.flags.veyra_1).toBeUndefined(); expect(golds(a.p).Alt).toBeGreaterThan(1000); a.app.selectCharacter(old); expect(a.p.story.flags.veyra_1).toBe(1); expect(a.app.character.stats.runs).toBe(1);
  });
  it('gelöscht wird nur dieser Spielstand, auch im Konto', async () => { const { s, a, old } = await start(); a.hero('Neu'); a.app.deleteCharacter(a.app.character.id); expect([a.app.character.id, a.gold]).toEqual([old, 700]); await sleep(100); await a.settle(); const { profile: p } = await s.helper.profile(1); expect([golds(p), p.worlds]).toEqual([{ Alt: 700 }, undefined]); });
});

describe('Fenster aus der Zeit davor', () => {
  it('ersetzen nie einen Stand mit mehreren Welten, auch nicht mit passender Fassung', async () => {
    const s = await serve(), b = browser(s.url), p = profile('Alt', 'guardian', 7); await b.json('POST', 'api/register', { name: 'Mira', password: PASSWORD }); const old = envelope(p), now = { 'x-save-reads': '2' }; expect((await b.put(0, old)).body).toEqual({ rev: 1 }); expect((await b.put(1, old)).body).toEqual({ rev: 2 });
    startWorld(p, newCharacter('Neu', 'shade')); expect((await b.put(2, envelope(p), now)).body).toEqual({ rev: 3 });
    for (const why of ['client', 'adopt', 'resolve']) expect(await b.put(3, old, { 'x-save-reason': why })).toMatchObject({ status: 422, body: { error: 'save_newer' } }); expect((await b.put(2, old)).status).toBe(409); expect((await b.json('GET', 'api/account')).body).toMatchObject({ saveRev: 3, save: { characters: [{ name: 'Alt' }, { name: 'Neu' }] } });
    expect((await b.put(3, old, now)).body).toEqual({ rev: 4 }); expect((await b.put(4, old, { 'x-save-reads': 'x' })).status).toBe(400); // wer den Aufbau kennt, darf auch zurück zu einer Welt
  });
  it('der Server nimmt keine Unmengen an Welten an', async () => { const s = await serve(), b = browser(s.url), p = profile(); await b.json('POST', 'api/register', { name: 'Mira', password: PASSWORD }); p.version = 2; p.worlds = Object.fromEntries(Array.from({ length: 101 }, (_, i) => [`w${i}`, {} as never])); expect((await b.put(0, envelope(p))).body.error).toBe('save_invalid'); });
});

describe('Unterbrochene Expedition', () => {
  it('wird in der Welt dessen abgerechnet, der sie begann', async () => {
    const { a, d } = await start(), p = structuredClone(a.p), alt = p.characters[0]; a.die(); const c = newCharacter('Neu', 'shade'); startWorld(p, c); activate(p, c.id);
    p.openRun = { id: 'lauf', characterId: alt.id, savedAt: 1, phase: 'active', regionId: 'woods', difficulty: 'wanderer', seed: 1, time: 60, cleared: [1], secrets: 0, loot: loot({ xp: 50, resources: { gold: 100 } }) };
    const w = await d.open(null, false); w.app.useProfile(p); expect(w.app.character.name).toBe('Neu'); expect(w.gold).toBe(0); expect(golds(w.p).Alt).toBeGreaterThan(700); expect(w.p.openRun).toBeUndefined(); expect(w.p.characters[0].stats.runs).toBe(1); expect(w.app.system.recovered?.hero).toBe('Alt');
  });
  it('mitten in einer Expedition erschaffen: der neue Spielstand wartet, der Lauf zählt für den alten', async () => {
    const { a } = await start(); a.app.startExpedition('woods', 'wanderer'); a.app.frame(0.016); const s = a.app.session; s.world.lootOf(s.localId).resources.gold = 300; s.world.lootOf(s.localId).xp = 10; const c = a.app.createCharacter('Neu', 'shade'); expect(a.app.character.name).toBe('Alt'); a.app.selectCharacter(c.id); expect(a.app.character.name).toBe('Alt'); a.app.quitToTitle(); expect(golds(a.p).Alt).toBeGreaterThan(700); expect(golds(a.p).Neu).toBe(0); a.app.selectCharacter(c.id); expect(a.gold).toBe(0);
  });
});
