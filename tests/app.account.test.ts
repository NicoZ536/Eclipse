import { afterEach, describe, expect, it } from 'vitest';
import { Account, type AccountHost } from '../src/app/account';
import { moveLink, readMove } from '../src/app/move';
import type { ProfileSave } from '../src/contracts/meta';
import { newCharacter, newProfile } from '../src/meta/profile';
import { createSaveStore } from '../src/meta/save';
import { type Entries, memoryBackend } from '../src/meta/saving/backends';
import { createApi } from '../src/net/api';
import { loot } from './meta.helpers';
import { PASSWORD, type Served, browser, cleanup, envelope, serve } from './server.kit';
afterEach(cleanup);

/** Ein Gerät: eigener Speicher und Cookie, übersteht das Neuladen der Seite. */
function device(s: Served) {
  /** Orte, die nichts mehr annehmen: Kennung oder „gast“ */ const full = new Set<string>(); const put = (o: string | null) => { const b = memoryBackend(place(o)); return { ...b, commit: async (f: Parameters<typeof b.commit>[0]) => { if (full.has(o ?? 'gast')) throw new Error('voll'); return b.commit(f); } }; };
  const net = browser(s.url), places = new Map<string, Entries>(), local = new Map<string, string>(); const ls = { getItem: (k: string) => local.get(k) ?? null, setItem: (k: string, v: string) => void local.set(k, v), removeItem: (k: string) => void local.delete(k) };
  const place = (o: string | null) => { let e = places.get(o ?? 'gast'); if (!e) places.set(o ?? 'gast', (e = {})); return e; };
  async function open(moved: string | null = null, connect = true, /** wie im Spiel: anhalten, wenn ein anderes Fenster weiterspielt */ guard = false) {
    const account = new Account({ api: createApi(() => s.url, net.fetch), stores: (o) => createSaveStore([put(o)], guard ? { onConflict: () => { page.halted++; } } : {}), forget: async (o) => { places.delete(o); }, local: ls, every: 60, retry: 80, roomEvery: 5 });
    const page = {
      account, profile: await account.start(moved), idle: true, worlds: 0, toasts: [] as string[], quiet: 0, halted: 0, leave: () => {},
      save: () => { page.profile.updatedAt = Date.now(); return account.store.save(page.profile); }, change: async (f: (p: ProfileSave) => void) => { f(page.profile); await page.save(); },
      gold: (n: number) => page.change((p) => { p.resources.gold = n; }), hero: (name: string) => page.change((p) => { const c = newCharacter(name, 'guardian'); p.characters.push(c); p.activeCharacter = c.id; }), names: () => page.profile.characters.map((c) => c.name).join(),
      settle: async (want: string = 'saved') => { for (let i = 0; i < 200 && account.state.sync !== want; i++) await new Promise((r) => setTimeout(r, 10)); expect(account.state.sync).toBe(want); },
    };
    const host: AccountHost = { get profile() { return page.profile; }, get idle() { return page.idle; }, useProfile: (p, quiet) => { page.profile = p; if (quiet) page.quiet++; else page.worlds++; void page.save().catch(() => {}); }, flush: () => page.save().then(() => true, () => false), leave: () => page.leave(), changed: () => {}, toast: (t) => { page.toasts.push(t); } }; account.attach(host); if (connect) await account.connect(); return page;
  }
  const send = net.fetch, ear = { /** Die Antwort auf passende Anfragen geht verloren, der Server führt sie aus */ deaf: null as RegExp | null, /** Passende Anfragen kommen nie an */ mute: null as RegExp | null }; net.fetch = (async (u: string, i: RequestInit = {}) => { if (ear.mute?.test(`${i.method ?? 'GET'} ${u}`)) throw new TypeError('nicht angekommen'); const r = await send(u, i); if (ear.deaf?.test(`${i.method ?? 'GET'} ${u}`)) throw new TypeError('abgerissen'); return r; }) as typeof fetch;
  return { net, places, local, full, ear, open };
}
const server = async (s: Served, id = 1) => { const p = await s.helper.profile(id); return { rev: p.rev, gold: p.profile.resources.gold, names: p.profile.characters.map((c) => c.name).join() }; };

describe('Anmelden und Übernehmen', () => {
  it('fragt nach dem vorhandenen Gaststand und überschreibt nichts', async () => {
    const s = await serve(), d = device(s), a = await d.open(); expect(a.account.state.status).toBe('guest'); await a.hero('Gast'); await a.gold(7); const r = await a.account.register('Mira', PASSWORD); expect(r.ok && r.recoveryCode).toHaveLength(23);
    expect(a.account.state).toMatchObject({ status: 'active', name: 'Mira', choice: { kind: 'adopt', server: null, local: { rev: null, characters: [{ name: 'Gast' }] } } }); expect(a.names()).toBe(''); await expect(s.helper.profile(1)).rejects.toThrow(); expect(await a.account.choose('local')).toEqual({ ok: true }); expect(a.names()).toBe('Gast'); expect(await server(s)).toEqual({ rev: 1, gold: 7, names: 'Gast' });
    await a.gold(8); await a.settle(); expect((await server(s)).gold).toBe(8); expect(Object.keys(d.places.get('gast')!)).toContain('main'); await a.account.logout(); expect(a.account.state.status).toBe('guest'); expect([a.names(), a.profile.resources.gold]).toEqual(['Gast', 7]);
    const b = await d.open(); expect(b.account.state.status).toBe('guest'); await b.account.login('mira', PASSWORD); expect(b.account.state.choice).toBeNull(); expect(b.profile.resources.gold).toBe(8);
  });
  it('lässt den Gaststand bei „später“ liegen und bietet ihn wieder an', async () => {
    const s = await serve(), d = device(s), a = await d.open(); await a.hero('Gast'); await a.account.register('Mira', PASSWORD); await a.account.choose('later'); await a.hero('Neu'); await a.settle(); expect((await server(s)).names).toBe('Neu'); const b = await d.open(); expect(b.names()).toBe('Neu'); expect(b.account.state.choice).toBeNull();
    expect(b.account.offerLocal()).toBe(true); expect(b.account.state.choice!.server!.characters[0]!.name).toBe('Neu'); await b.account.choose('local'); expect(b.names()).toBe('Gast'); expect((await b.account.versions() as any).versions.map((v: any) => v.characters[0].name)).toEqual(['Gast', 'Neu']); expect((await b.account.store.backups()).map((x) => x.summary).join()).toContain('Neu');
  });
  it('trennt zwei Konten am selben Gerät', async () => {
    const s = await serve(), d = device(s), a = await d.open(); await a.account.register('Mira', PASSWORD); await a.hero('VonMira'); await a.account.logout(); expect(a.names()).toBe(''); await a.account.register('Jon', PASSWORD); expect(a.names()).toBe(''); await a.hero('VonJon'); await a.settle(); expect([(await server(s, 1)).names, (await server(s, 2)).names]).toEqual(['VonMira', 'VonJon']); await a.account.logout(); await a.account.login('Mira', PASSWORD); expect(a.names()).toBe('VonMira');
  });
  it('meldet nur ab, wenn alles gesichert ist, und holt das Abmelden nach', async () => {
    const s = await serve(), d = device(s), a = await d.open(); await a.account.register('Mira', PASSWORD); await a.hero('X'); await a.settle(); d.net.offline = true; await a.gold(5); expect(await a.account.logout()).toMatchObject({ ok: false, code: 'offline' }); expect(a.account.state.status).toBe('active'); expect((await a.account.logout(true)).ok).toBe(true); expect(a.account.state.status).toBe('guest'); d.net.offline = false; const b = await d.open(); expect(b.account.state.status).toBe('guest'); expect(d.net.cookie).toBe('');
    await b.account.login('Mira', PASSWORD); await b.settle(); expect((await server(s)).gold).toBe(5); // der örtliche Stand des Kontos blieb liegen
  });
  it('lässt nach dem Löschen des Kontos den Stand als Gaststand zurück', async () => {
    const s = await serve(), d = device(s), a = await d.open(); await a.hero('AlterGast'); await a.account.register('Mira', PASSWORD); await a.account.choose('later'); await a.hero('Held'); expect((await a.account.deleteAccount('falsch-falsch')).ok).toBe(false); expect((await a.account.deleteAccount(PASSWORD)).ok).toBe(true); expect([a.account.state.status, a.names()]).toEqual(['guest', 'Held']); expect((await a.account.store.backups()).map((x) => x.summary).join()).toContain('AlterGast'); expect([...d.places.keys()]).toEqual(['gast']); const b = await d.open(); expect(b.names()).toBe('Held');
  });
  it('lässt den Stand des Kontos liegen, wenn der Gaststand nach dem Löschen nicht sicher geschrieben ist', async () => {
    const s = await serve(), d = device(s), a = await d.open(); await a.account.register('Mira', PASSWORD); await a.hero('Held'); await a.settle(); await a.account.logout(); await a.hero('Gast'); await a.account.login('Mira', PASSWORD); await a.account.choose('later'); d.full.add('gast');
    expect((await a.account.deleteAccount(PASSWORD)).ok).toBe(true); expect([a.names(), a.account.state.status, d.places.size]).toEqual(['Held', 'guest', 2]); await a.gold(5); const b = await d.open(); expect([b.names(), b.profile.resources.gold]).toEqual(['Held', 5]); await b.gold(6);
    d.full.clear(); const c = await d.open(); expect([c.names(), c.profile.resources.gold, d.places.size]).toEqual(['Held', 6, 1]); expect((await c.account.store.backups()).map((x) => x.summary).join()).toContain('Gast'); expect((await d.open()).names()).toBe('Held');
  });
  it('erkennt am nächsten Versuch, dass das Löschen ohne Antwort gelang', async () => {
    const s = await serve(), d = device(s), a = await d.open(); await a.account.register('Mira', PASSWORD); await a.hero('Held'); await a.gold(9); await a.settle(); expect(await a.account.deleteAccount('falsch-falsch')).toMatchObject({ code: 'wrong_credentials' }); d.ear.deaf = /delete-account/; expect(await a.account.deleteAccount(PASSWORD)).toMatchObject({ ok: false, code: 'offline' }); d.ear.deaf = null; expect(a.account.state.status).toBe('active');
    expect(await a.account.deleteAccount(PASSWORD)).toEqual({ ok: true }); expect([a.account.state.status, a.names(), a.profile.resources.gold, [...d.places.keys()].join()]).toEqual(['guest', 'Held', 9, 'gast']); const b = await d.open(); expect([b.account.state.status, b.names()]).toEqual(['guest', 'Held']);
  });
  it('… auch wenn stattdessen neu geladen oder nur gespeichert wird', async () => {
    const s = await serve(), d = device(s), a = await d.open(); await a.account.register('Mira', PASSWORD); await a.hero('Held'); await a.settle(); d.ear.deaf = /delete-account/; await a.account.deleteAccount(PASSWORD); d.ear.deaf = null; const b = await d.open(); expect([b.account.state.status, b.names(), b.toasts.length, d.places.size]).toEqual(['guest', 'Held', 1, 1]);
    await b.account.register('Mira', PASSWORD); await b.account.choose('local'); d.ear.deaf = /delete-account/; await b.account.deleteAccount(PASSWORD); d.ear.deaf = null; b.idle = false; await b.gold(7); for (let i = 0; i < 200 && b.account.state.status !== 'expired'; i++) await new Promise((r) => setTimeout(r, 10)); expect(b.account.state.status).toBe('expired'); b.idle = true; await b.account.wake(); expect([b.account.state.status, b.profile.resources.gold]).toEqual(['guest', 7]);
  });
  it('hält ein Konto nicht für gelöscht, wenn schon die Anfrage scheiterte', async () => {
    const s = await serve(), d = device(s), a = await d.open(); await a.account.register('Mira', PASSWORD); await a.hero('Held'); await a.settle(); d.ear.mute = /delete-account/; expect(await a.account.deleteAccount(PASSWORD)).toMatchObject({ code: 'offline' }); d.ear.mute = null; expect([...d.local.values()].join()).toContain('"erased":true'); const b = await d.open(); expect(b.account.state.status).toBe('active'); const e = await device(s).open(); await e.account.login('Mira', PASSWORD); await e.account.logoutAll(); expect(await b.account.deleteAccount(PASSWORD)).toMatchObject({ code: 'unauthorized' }); expect([b.account.state.status, b.toasts, d.places.size]).toEqual(['expired', [], 2]);
  });
  it('… auch nicht, wenn der Server das Löschen ablehnte', async () => {
    const s = await serve(), d = device(s), a = await d.open(); await a.account.register('Mira', PASSWORD); await a.hero('Held'); await a.settle(); expect(await a.account.deleteAccount('falsch-falsch')).toMatchObject({ code: 'wrong_credentials' }); const e = await device(s).open(); await e.account.login('Mira', PASSWORD); await e.account.logoutAll(); expect(await a.account.deleteAccount(PASSWORD)).toMatchObject({ code: 'unauthorized' }); expect([a.account.state.status, a.toasts, d.places.size]).toEqual(['expired', [], 2]);
  });
  it('nimmt mit dem Konto nicht den letzten Stand vom Gerät, wenn es gelöscht ist und sich der Gaststand nicht schreiben lässt', async () => {
    const s = await serve(), d = device(s), a = await d.open(); await a.account.register('Mira', PASSWORD); await a.hero('Held'); await a.settle(); d.ear.deaf = /delete-account/; await a.account.deleteAccount(PASSWORD); d.ear.deaf = null; d.full.add('gast'); expect(await a.account.forgetDevice()).toEqual({ ok: true }); expect([a.account.state.status, a.names()]).toEqual(['guest', 'Held']); expect((await d.open()).names()).toBe('Held'); d.full.clear(); expect([(await d.open()).names(), [...d.places.keys()].join()]).toEqual(['Held', 'gast']);
  });
  it('spielt bei erloschener Anmeldung ohne Konto weiter und bietet den Stand später an', async () => {
    const s = await serve(), d = device(s), a = await d.open(); await a.hero('Gast'); await a.account.register('Mira', PASSWORD); await a.account.choose('later'); await a.hero('Held'); await a.settle(); expect(await a.account.playAsGuest()).toMatchObject({ ok: false, code: 'invalid_request' }); const b = await device(s).open(); await b.account.login('Mira', PASSWORD); await b.account.logoutAll(); await a.gold(5); await a.account.syncNow(); expect(a.account.state.status).toBe('expired');
    d.full.add('gast'); expect((await a.account.playAsGuest()).ok).toBe(false); expect([a.account.state.status, a.names(), (await d.open()).names()]).toEqual(['expired', 'Held', 'Held']); d.full.clear();
    a.idle = false; a.leave = () => { a.profile.resources.gold += 40; a.idle = true; a.leave = () => {}; }; expect(await a.account.playAsGuest()).toEqual({ ok: true }); expect([a.account.state.status, a.account.state.name, a.names(), a.profile.resources.gold]).toEqual(['guest', null, 'Held', 45]); expect((await a.account.store.backups()).map((x) => x.summary).join()).toContain('Gast');
    const c = await d.open(); expect([c.account.state.status, c.profile.resources.gold]).toEqual(['guest', 45]); await c.gold(50); await b.gold(8); await b.settle(); await c.account.login('Mira', PASSWORD); expect(c.account.state.choice?.kind).toBe('conflict'); await c.account.choose('server'); expect(c.profile.resources.gold).toBe(8); expect(c.account.offerLocal()).toBe(true); await c.account.choose('local'); expect((await server(s)).gold).toBe(50);
  });
  it('fragt nach dem Weiterspielen ohne Konto auch dann, wenn der Gaststand früher schon abgelehnt wurde', async () => {
    const s = await serve(), d = device(s), a = await d.open(); await a.hero('Gast'); await a.account.register('Mira', PASSWORD); await a.account.choose('later'); await a.hero('Held'); await a.settle(); const b = await device(s).open(); await b.account.login('Mira', PASSWORD); await b.account.logoutAll(); await a.gold(5); await a.account.syncNow(); await a.account.playAsGuest(); await a.gold(60);
    await a.account.login('Mira', PASSWORD); expect(a.account.state.choice).toMatchObject({ kind: 'adopt', local: { characters: [{ name: 'Held' }] } }); expect([a.profile.resources.gold, (await server(s)).gold]).toEqual([5, 5]); await a.account.choose('local'); expect((await server(s)).gold).toBe(60);
  });
  it('gelöschtes Konto, anderer Name: Ohne Konto weiterspielen nimmt den Stand mit', async () => {
    const s = await serve(), d = device(s), a = await d.open(); await a.account.register('Mira', PASSWORD); await a.hero('Held'); await a.settle(); const b = await device(s).open(); await b.account.login('Mira', PASSWORD); await b.account.deleteAccount(PASSWORD); await a.gold(9); await a.account.syncNow(); expect((await a.account.playAsGuest()).ok).toBe(true); await a.account.register('Jon', PASSWORD); expect(a.account.state.choice?.kind).toBe('adopt'); await a.account.choose('local'); expect(await server(s, 2)).toMatchObject({ gold: 9, names: 'Held' });
  });
  it('verliert das Angebot des verwaisten Stands nicht, wenn sich der Gaststand nicht schreiben lässt', async () => {
    const s = await serve(), d = device(s), a = await d.open(); await a.account.register('Mira', PASSWORD); await a.hero('Held'); await a.settle(); const b = await device(s).open(); await b.account.login('Mira', PASSWORD); await b.account.deleteAccount(PASSWORD); await a.gold(9); await a.account.syncNow(); d.full.add('gast');
    await a.account.register('Mira', PASSWORD); expect(a.account.state.choice?.kind).toBe('adopt'); await a.account.choose('later'); const c = await d.open(); expect([c.names(), c.account.offerLocal()]).toEqual(['', true]); await c.account.choose('later'); d.full.clear(); const e = await d.open(); expect(e.account.offerLocal()).toBe(true); await e.account.choose('local'); expect((await server(s, 2)).gold).toBe(9); expect(d.places.size).toBe(2);
  });
  it('bietet den Stand eines anderswo gelöschten Kontos an, sobald der Name neu vergeben ist', async () => {
    const s = await serve(), d = device(s), a = await d.open(); await a.hero('Gast'); await a.account.register('Größe', PASSWORD); await a.account.choose('later'); await a.hero('Held'); await a.settle(); const b = await device(s).open(); await b.account.login('größe', PASSWORD); await b.account.deleteAccount(PASSWORD);
    await a.gold(9); await a.account.syncNow(); expect(a.account.state.status).toBe('expired'); const c = await d.open(); expect([c.names(), c.profile.resources.gold]).toEqual(['Held', 9]); await c.account.register('GRÖSSE', PASSWORD); expect(c.account.state.choice).toMatchObject({ kind: 'adopt', local: { characters: [{ name: 'Held' }] } }); await c.account.choose('later'); expect(d.places.size).toBe(2);
    const e = await d.open(); expect(e.names()).toBe(''); expect(e.account.offerLocal()).toBe(true); await e.account.choose('local'); expect([e.names(), (await server(s, 2)).gold]).toEqual(['Held', 9]); await e.account.logout(); expect((await e.account.store.backups()).map((x) => x.summary).join()).toContain('Gast');
  });
});

describe('Abgleich', () => {
  const two = async () => { const s = await serve(), d1 = device(s), d2 = device(s), a = await d1.open(); await a.account.register('Mira', PASSWORD); await a.hero('Held'); await a.gold(1); await a.settle(); const b = await d2.open(); await b.account.login('Mira', PASSWORD); expect(b.profile.resources.gold).toBe(1); return { s, d1, d2, a, b }; };
  it('übernimmt still, was ein anderes Gerät weitergespielt hat', async () => { const { s, d1, a, b } = await two(); await b.gold(50); await b.settle(); expect((await server(s)).gold).toBe(50); await a.account.wake(true); await new Promise((r) => setTimeout(r, 5100)); await a.account.wake(true); expect(a.profile.resources.gold).toBe(50); const c = await d1.open(); expect(c.profile.resources.gold).toBe(50); expect(c.account.state.choice).toBeNull(); });
  it('behält die Einstellungen des Geräts', async () => { const { d1, a, b } = await two(); await a.change((p) => { p.settings.shake = 0.25; }); await b.gold(60); await b.settle(); const c = await d1.open(); expect([c.profile.resources.gold, c.profile.settings.shake]).toEqual([60, 0.25]); });
  it('fragt, wenn beide weitergespielt haben, und bewahrt den Verlierer', async () => {
    const { s, a, b } = await two(); await b.gold(50); await b.settle(); await a.gold(20); await a.settle('conflict'); expect(a.account.state.choice).toMatchObject({ kind: 'conflict', server: { rev: (await server(s)).rev } }); expect(a.account.roomReady).toBe(false); await a.gold(21); expect((await server(s)).gold).toBe(50); expect((await a.account.choose('later')).ok).toBe(false);
    expect(await a.account.choose('server')).toEqual({ ok: true }); expect(a.profile.resources.gold).toBe(50); await a.settle(); const v = ((await a.account.versions()) as any).versions; expect(v.find((x: any) => x.source === 'conflict')).toBeTruthy(); const kept = v.find((x: any) => x.source === 'conflict').rev; expect((await a.account.restoreVersion(kept)).ok).toBe(true); expect(a.profile.resources.gold).toBe(21);
    await b.gold(70); await b.settle('conflict'); await b.account.choose('local'); expect((await server(s)).gold).toBe(70); await b.settle(); await b.gold(71); await b.settle(); expect((await server(s)).gold).toBe(71);
  });
  it('erkennt gleichen Inhalt als erledigt', async () => { const { a, b } = await two(); await b.gold(33); await b.settle(); await a.gold(33); await a.settle(); expect(a.account.state.choice).toBeNull(); expect(a.account.rev).toBe(b.account.rev); });
  it('spielt ohne Netz weiter und trägt es nach, auch über einen Neustart', async () => {
    const { s, d1, a } = await two(); d1.net.offline = true; await a.gold(90); await a.settle('offline'); const b = await d1.open(); expect([b.account.state.status, b.account.state.name, b.account.state.sync, b.profile.resources.gold]).toEqual(['active', 'Mira', 'offline', 90]); await b.gold(91); d1.net.offline = false; await b.account.connect(); await b.settle(); expect((await server(s)).gold).toBe(91);
  });
  it('holt eine gescheiterte Übertragung von selbst nach', async () => { const { s, d1, a } = await two(); d1.net.offline = true; await a.gold(15); await a.settle('offline'); d1.net.offline = false; await a.settle('saved'); expect((await server(s)).gold).toBe(15); });
  describe('Antwort verloren: Der Server hat gespeichert, das Gerät weiß es nicht', () => {
    /** `deaf`: Übertragungen kommen an, ihre Antwort nicht */
    const deaf = async () => { const t = await two(), a = await t.d1.open(); return { ...t, a, ear: { set deaf(v: boolean) { t.d1.ear.deaf = v ? /^PUT/ : null; } } }; };
    it('hält den eigenen Stand nicht für den eines anderen Geräts', async () => {
      const { s, a, ear } = await deaf(); ear.deaf = true; await a.gold(5); await a.settle('offline'); expect((await server(s)).gold).toBe(5); await a.gold(6); ear.deaf = false; await a.settle(); expect((await server(s)).gold).toBe(6); expect(a.account.state.choice).toBeNull();
    });
    it('auch nicht nach weiteren vergeblichen Versuchen und dem Neuladen', async () => {
      const { s, d1, a, ear } = await deaf(); ear.deaf = true; await a.gold(5); await a.settle('offline'); d1.net.offline = true; await a.gold(6); await a.account.syncNow(); await a.gold(7); await a.account.syncNow(); expect((await server(s)).gold).toBe(5);
      ear.deaf = d1.net.offline = false; const b = await d1.open(null, false); b.profile.resources.gold = 8; /* geborgener Lauf */ await b.save(); await b.account.connect(); await b.settle(); expect(b.account.state.choice).toBeNull(); expect((await server(s)).gold).toBe(8);
    });
    it('fragt trotzdem, wenn danach wirklich ein anderes Gerät weiterspielt', async () => {
      const { s, a, b, d2, ear } = await deaf(); void b; ear.deaf = true; await a.gold(5); await a.settle('offline'); const c = await d2.open(); expect(c.profile.resources.gold).toBe(5); await c.gold(50); await c.settle(); ear.deaf = false; await a.gold(6); await a.settle('conflict'); expect((await server(s)).gold).toBe(50);
      await a.account.choose('server'); ear.deaf = true; await a.gold(51); await a.settle('offline'); ear.deaf = false; await a.gold(52); await a.settle(); expect((await server(s)).gold).toBe(52);
    });
    it('schon bei der allerersten Übertragung', async () => {
      const s = await serve(), d = device(s), a = await d.open(); await a.account.register('Mira', PASSWORD); d.ear.deaf = /^PUT/; await a.hero('Held'); await a.settle('offline'); await a.gold(3); d.ear.deaf = null; await a.settle(); expect([a.account.state.choice, (await server(s)).gold]).toEqual([null, 3]);
    });
    it('auch nicht nach einer langen Pause ohne Netz', async () => {
      const { s, d1, a, ear } = await deaf(); ear.deaf = true; await a.gold(5); await a.settle('offline'); d1.net.offline = true; for (let i = 0; i < 30; i++) { await a.gold(10 + i); await a.account.syncNow(); } expect((await server(s)).gold).toBe(5); ear.deaf = d1.net.offline = false; await a.account.syncNow(); expect(a.account.state.choice).toBeNull(); expect((await server(s)).gold).toBe(39);
    });
    it('beim Zurückholen einer Fassung: weitergespielt gilt das Gerät, sonst die Fassung', async () => {
      const { s, d1, a } = await deaf(), list = async () => ((await a.account.versions()) as any).versions as { rev: number; current: boolean }[];
      await d1.net.json('POST', 'api/save/keep', envelope({ ...a.profile, resources: { ...a.profile.resources, gold: 77 } }), { 'content-type': 'text/plain' }); const old = (await list()).find((v) => !v.current)!.rev; expect((await s.helper.profile(1, old)).profile.resources.gold).toBe(77);
      await a.gold(5); await a.settle(); d1.ear.deaf = /saves\/restore/; expect(await a.account.restoreVersion(old)).toMatchObject({ code: 'offline' }); d1.ear.deaf = null; expect([(await server(s)).gold, a.profile.resources.gold]).toEqual([77, 5]); await a.gold(6); await a.settle(); expect([a.account.state.choice, (await server(s)).gold]).toEqual([null, 6]);
      d1.ear.deaf = /saves\/restore/; await a.account.restoreVersion(old); d1.ear.deaf = null; const b = await d1.open(); expect([b.account.state.choice, b.profile.resources.gold, (await server(s)).gold]).toEqual([null, 77, 77]);
    });
  });
  it('ein Gerät ohne Wanderer nimmt den Kontostand ohne Frage', async () => { const s = await serve(), d1 = device(s), a = await d1.open(); await a.account.register('Mira', PASSWORD); await a.save(); const b = await device(s).open(); await b.account.login('Mira', PASSWORD); await b.hero('Held'); await b.settle(); const c = await d1.open(); expect([c.account.state.choice, c.names()]).toEqual([null, 'Held']); });
  it('rechnet eine laufende Reise ab, bevor es abmeldet oder eine ältere Fassung zurückholt', async () => {
    const { s, a, b } = await two(); a.idle = false; a.leave = () => { if (a.idle) return; a.profile.resources.gold += 40; a.idle = true; }; expect((await a.account.logout()).ok).toBe(true); expect((await server(s)).gold).toBe(41);
    await b.account.connect(); expect(b.profile.resources.gold).toBe(41); b.idle = false; b.leave = () => { if (b.idle) return; b.profile.resources.gold += 9; b.idle = true; }; const r = (await b.account.versions()) as any; expect((await b.account.restoreVersion(r.versions.find((v: any) => !v.current).rev)).ok).toBe(true); expect(b.profile.resources.gold).not.toBe(50); expect(((await b.account.versions()) as any).versions.length).toBeGreaterThan(r.versions.length - 1);
  });
  it('lädt nie einen leeren Stand über einen vollen, wenn der Gerätespeicher verschwindet', async () => {
    const { s, d1 } = await two(); for (const e of d1.places.values()) for (const k in e) delete e[k]; const a = await d1.open(); expect([a.names(), a.profile.resources.gold]).toEqual(['Held', 1]); expect((await server(s)).rev).toBeGreaterThan(0);
    for (const e of d1.places.values()) for (const k in e) delete e[k]; d1.net.offline = true; const b = await d1.open(); expect(b.names()).toBe(''); await b.hero('Offline'); d1.net.offline = false; await b.account.connect(); expect(b.account.state.choice).toMatchObject({ kind: 'conflict', local: { characters: [{ name: 'Offline' }] }, server: { characters: [{ name: 'Held' }] } }); expect((await server(s)).names).toBe('Held');
  });
  it('misstraut einem Merkzettel, der nicht zum Stand passt', async () => { const { s, d1, a, b } = await two(); await b.gold(50); await b.settle(); const id = [...d1.places.keys()].find((k) => k !== 'gast')!, old = structuredClone(d1.places.get(id)!); void a; const c = await d1.open(); expect(c.profile.resources.gold).toBe(50); d1.places.set(id, old); const e = await d1.open(); expect(e.account.state.choice?.kind ?? 'gleich').toBe('conflict'); expect((await server(s)).gold).toBe(50); });
  it('überträgt eine Vorabkopie der Abrechnung nicht', async () => { const { s, a } = await two(); const p = structuredClone(a.profile); p.resources.gold = 500; await a.account.store.save(p); await new Promise((r) => setTimeout(r, 150)); expect((await server(s)).gold).toBe(1); expect(a.account.state.sync).toBe('pending'); await a.gold(500); await a.settle(); expect((await server(s)).gold).toBe(500); });
  it('erkennt eine zurückgespielte Sicherung und fragt', async () => {
    const { s, d1, a } = await two(), file = (await s.backup('taeglich')).file; await a.gold(70); await a.settle(); const home = s.home; await s.stop(); const { unpack } = await import('../server/worker/backup'); await unpack(file, s.at.db); const again = await serve({ home, web: `${home}/web` }), d3 = device(again);
    d3.net.cookie = d1.net.cookie; for (const [k, v] of d1.places) d3.places.set(k, v); for (const [k, v] of d1.local) d3.local.set(k, v); const c = await d3.open(); expect(c.account.state.choice?.kind).toBe('conflict'); expect(c.profile.resources.gold).toBe(70); await c.account.choose('local'); expect((await server(again)).gold).toBe(70);
  });
  it('fragt nach einer zurückgespielten Sicherung auch dann, wenn ein anderes Gerät zuerst gespeichert hat', async () => {
    const { s, d1, d2, a } = await two(), file = (await s.backup('taeglich')).file; await a.gold(70); await a.settle(); const home = s.home; await s.stop(); const { prepareRestore, unpack } = await import('../server/worker/backup'); await unpack(file, s.at.db); prepareRestore(s.at.db); const again = await serve({ home, web: `${home}/web` });
    const move = async (d: typeof d1) => { const n = device(again); n.net.cookie = d.net.cookie; for (const [k, v] of d.places) n.places.set(k, v); for (const [k, v] of d.local) n.local.set(k, v); const p = await n.open(); expect(p.account.state.status).toBe('expired'); await p.account.login('Mira', PASSWORD); return { n, p }; };
    const { p: b } = await move(d2); expect(b.account.state.choice).toBeNull(); await b.gold(5); await b.settle(); const { n, p: c } = await move(d1); expect([c.account.state.choice?.kind, c.profile.resources.gold]).toEqual(['conflict', 70]); const e = await n.open(); expect(e.account.state.choice?.kind, 'auch nach dem Neuladen').toBe('conflict'); await e.account.choose('local'); expect((await server(again)).gold).toBe(70);
    await e.gold(71); await e.settle(); const f = await n.open(); expect([f.account.state.choice, f.profile.resources.gold]).toEqual([null, 71]); // danach ist wieder alles wie gewohnt
  });
  it('nimmt auch zwei Fenster desselben Geräts als zwei Wege', async () => { const { s, d1, a } = await two(), w = await d1.open(); await w.gold(40); await w.settle(); await a.gold(30); await a.settle('conflict'); expect((await server(s)).gold).toBe(40); });
  it('hält mit dem Speicher an, wenn ein anderes Fenster weiterspielt; danach gilt, was der Spieler wählt', async () => {
    const { s, d1 } = await two(), a = await d1.open(null, true, true), w = await d1.open(null, true, true); await w.gold(40); await w.settle(); const note = [...d1.local].find(([k]) => k.includes('sync'))![1];
    await expect(a.gold(30)).rejects.toThrow(/anderen Fenster/); await new Promise((r) => setTimeout(r, 150)); expect(a.halted).toBeGreaterThan(0); expect((await server(s)).gold).toBe(40); expect(a.account.roomReady).toBe(false); expect(a.account.state.choice).toBeNull(); expect([...d1.local].find(([k]) => k.includes('sync'))![1]).toBe(note);
    const fresh = await d1.open(); expect([fresh.profile.resources.gold, fresh.account.state.choice]).toEqual([40, null]);
    a.account.store.takeOver(); await a.save(); await a.settle(); expect((await server(s)).gold).toBe(30); expect(a.account.state.choice).toBeNull(); expect(((await a.account.versions()) as any).versions.length).toBeGreaterThan(1);
  });
  it('überträgt während einer Expedition den Stand ohne Zwischenstand; er macht keinen Unterschied', async () => {
    const { s, a } = await two(), run = { id: 'r', characterId: 'x', savedAt: 1, phase: 'active', regionId: 'woods', difficulty: 'wanderer', seed: 1, time: 9, cleared: [], secrets: 0, bossDown: false, loot: loot({ xp: 5 }) } as any; a.profile.resources.gold = 77; await a.account.store.save({ ...a.profile, openRun: run }); await a.settle(); const p = (await s.helper.profile(1)).profile; expect(p.resources.gold).toBe(77); expect(p.openRun).toBeUndefined();
    const rev = a.account.rev; await a.account.store.save({ ...a.profile, openRun: { ...run, time: 20 } }); await new Promise((r) => setTimeout(r, 150)); expect((await server(s)).rev).toBe(rev);
  });
  it('tauscht den Stand nicht mitten in einer Reise', async () => { const { s, d1, a, b } = await two(); await b.gold(50); await b.settle(); void a; const c = await d1.open(null, false); c.idle = false; await c.account.connect(); expect(c.profile.resources.gold).toBe(1); await c.gold(2); await new Promise((r) => setTimeout(r, 100)); expect((await server(s)).gold).toBe(50); c.idle = true; await c.account.wake(); expect(c.account.state.choice?.kind).toBe('conflict'); });
  it('meldet eine erloschene Anmeldung und behält den Stand', async () => { const { s, d1, a, b } = await two(); await b.account.logoutAll(); await a.gold(12); for (let i = 0; i < 100 && a.account.state.status !== 'expired'; i++) await new Promise((r) => setTimeout(r, 10)); expect(a.account.state.status).toBe('expired'); await a.gold(13); const c = await d1.open(); expect([c.account.state.status, c.profile.resources.gold]).toEqual(['expired', 13]); await c.account.login('Mira', PASSWORD); await c.settle(); expect((await server(s)).gold).toBe(13); });
  it('übernimmt eine Abrechnung aus dem Raum, ohne die Welt zu wechseln', async () => {
    const { s, d1, a } = await two(), hero = a.profile.characters[0]!.id; a.idle = false; a.account.setRoom(true); const r = await a.account.ready(); expect(r).toEqual({ ok: true, rev: (await server(s)).rev }); await s.helper.runOpen({ id: 'l', region: 'woods', difficulty: 'wanderer', seed: 1, players: [{ accountId: 1, characterId: hero }] }); a.profile.characters[0]!.playTime += 300;
    const receipt = await s.helper.runBook('l', 1, { run: { time: 9, cleared: [1], secrets: 0 }, loot: loot({ xp: 90, resources: { gold: 100 } }), story: [], outcome: 'victory' }), worlds = a.worlds; expect(await a.account.adoptBooked(receipt)).toEqual({ ok: true }); expect(a.worlds).toBe(worlds); expect(a.quiet).toBe(1); expect(a.profile.resources.gold).toBeGreaterThan(100); expect(a.profile.characters[0]!.playTime).toBeGreaterThanOrEqual(300); expect(a.account.rev).toBe(receipt.rev); expect(await a.account.unseenRuns()).toEqual([receipt]); 
    // Die Quittung geht verloren, weil der Server gerade neu startet: Sie wird von selbst wiederholt
    d1.ear.mute = /runs\/seen/; await a.account.seenRuns(['l']); expect(await a.account.unseenRuns()).toEqual([receipt]); d1.ear.mute = null; for (let i = 0; i < 100 && (await a.account.unseenRuns()).length; i++) await new Promise((r) => setTimeout(r, 10)); expect(await a.account.unseenRuns()).toEqual([]); await a.gold(5000); await a.settle(); expect((await server(s)).gold).toBe(5000);
  });
  it('sperrt nicht das Spiel, wenn der Server den Stand ablehnt', async () => { const { a } = await two(); await a.change((p) => { p.story.flags = Object.fromEntries(Array.from({ length: 90_000 }, (_, i) => [`x${i}`, 1])); }); await a.settle('blocked'); await a.gold(3); expect(a.profile.resources.gold).toBe(3); });
});

describe('Umzug von der bisherigen Seite', () => {
  const old = () => { const p = newProfile(), c = newCharacter('Wanderer Ä', 'arcanist'); p.characters.push(c); p.activeCharacter = c.id; p.resources.gold = 321; return p; };
  it('trägt den Stand hinter # hinüber und prüft ihn', async () => {
    const link = (await moveLink(old(), 'https://neu.example.org/Eclipse/#alt'))!; expect(link).toMatch(/^https:\/\/neu\.example\.org\/Eclipse\/#umzug=[\w-]+$/); expect(await readMove('')).toBeNull(); expect(await readMove('#anderes')).toBeNull(); const text = (await readMove(new URL(link).hash))!; expect(text).toContain('Wanderer Ä'); for (const h of ['#umzug=', '#umzug=abc', '#umzug=%%%', `${new URL(link).hash.slice(0, -20)}`]) await expect(readMove(h)).rejects.toThrow(/unvollständig/);
    const s = await serve(), d = device(s), a = await d.open(text); expect(a.account.state.choice).toMatchObject({ kind: 'transfer', local: { characters: [{ name: 'Wanderer Ä' }] }, server: null }); expect(a.names()).toBe(''); const b = await d.open(); expect(b.account.state.choice!.kind).toBe('transfer'); await b.account.choose('local'); expect(b.profile.resources.gold).toBe(321); expect(b.account.state.choice).toBeNull(); const c = await d.open(); expect([c.account.state.choice, c.profile.resources.gold]).toEqual([null, 321]);
    await c.account.register('Mira', PASSWORD); expect(c.account.state.choice!.kind).toBe('adopt'); await c.account.choose('local'); expect((await server(s)).gold).toBe(321);
  });
  it('ersetzt einen Kontostand erst nach der Wahl; der nicht gewählte bleibt im Konto', async () => {
    const s = await serve(), d = device(s), a = await d.open(); await a.account.register('Mira', PASSWORD); await a.hero('Held'); await a.settle(); const text = (await readMove(new URL((await moveLink(old(), 'https://x.example/'))!).hash))!, b = await d.open(text); expect(b.account.state.choice).toMatchObject({ kind: 'transfer', server: { characters: [{ name: 'Held' }] } }); expect((await server(s)).names).toBe('Held'); await b.account.choose('server'); expect(b.names()).toBe('Held'); expect(((await b.account.versions()) as any).versions.map((v: any) => v.characters[0].name).sort()).toEqual(['Held', 'Wanderer Ä']); expect((await d.open()).account.state.choice).toBeNull();
  });
});
describe('Frist', () => {
  it('verwirft keine Antwort, nur weil die Seite stillstand', async () => { const s = await serve(), api = createApi(() => s.url, browser(s.url).fetch, 1000), r = api.call('GET status'); await new Promise((x) => setTimeout(x, 5)); for (const end = Date.now() + 1500; Date.now() < end;) { /* blockiert */ } expect((await r).ok).toBe(true); });
  it('sendet beim Schließen sofort: klein ungepackt, groß vorab gepackt', async () => {
    const seen: RequestInit[] = [], api = createApi(() => 'http://x/', (async (_u: URL, i: RequestInit) => { seen.push(i); return new Response('{"rev":1}', { headers: { 'content-type': 'application/json' } }); }) as unknown as typeof fetch), soon = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); return seen.splice(0); }, big = 'x'.repeat(200_000);
    void api.store(0, 'client', 'klein', true); let [r] = await soon(); expect([r!.body, r!.keepalive]).toEqual(['klein', true]); await api.prepare(big); void api.store(0, 'client', big, true); [r] = await soon(); expect(r!.keepalive).toBe(true); expect((r!.body as Uint8Array).length).toBeLessThan(2000); expect((r!.headers as Record<string, string>)['Content-Encoding']).toBe('gzip');
  });
  it('gibt bei Schweigen auf', async () => { const never = ((_u: URL, i: RequestInit) => new Promise((_ok, no) => { i.signal!.addEventListener('abort', () => no(new Error('aus'))); })) as unknown as typeof fetch; await expect(createApi(() => 'http://x/', never, 200).call('GET status')).rejects.toMatchObject({ code: 'offline' }); });
});
describe('Ohne Spielserver', () => { it('gilt als nicht verfügbar und lässt alles Örtliche laufen', async () => { const s = await serve(), d = device(s); d.net.offline = true; const a = await d.open(); expect(a.account.state.status).toBe('unavailable'); await a.hero('Allein'); expect(await a.account.login('Mira', PASSWORD)).toMatchObject({ ok: false, code: 'offline' }); expect((await d.open()).names()).toBe('Allein'); d.net.offline = false; d.net.fetch = (async () => new Response('<!doctype html>', { headers: { 'content-type': 'text/html' } })) as typeof fetch; expect((await d.open()).account.state.status).toBe('unavailable'); }); });
