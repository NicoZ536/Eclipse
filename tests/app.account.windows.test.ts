/** Abläufe, in denen beim Abgleich früher Fortschritt verloren ging oder im falschen Konto landete. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PASSWORD, type Served, cleanup, envelope, profile, serve } from './server.kit';
import { type Mode, type Win, device, kept, sleep, srv, stub } from './app.account.kit';
import { seal } from '../src/meta/saving/envelope';
import { worldFor } from '../src/meta/common';
import { ownerMark } from '../src/meta/saving/compare';
beforeEach(stub); afterEach(async () => { await cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const until = async (ok: () => unknown) => { for (let i = 0; i < 400; i++) { if (await ok()) return; await sleep(10); } throw new Error('Trat nicht ein'); };
const start = async (o = {}) => { const s = await serve(), d = device(s, o), a = await d.open(); expect((await a.account.register('Mira', PASSWORD)).ok).toBe(true); a.hero('Held'); expect(await a.settle()).toBe('saved'); await sleep(100); return { s, d, a }; };
const quiet = () => { vi.spyOn(console, 'error').mockImplementation(() => {}); vi.spyOn(console, 'warn').mockImplementation(() => {}); };
const gold = (s: Awaited<ReturnType<typeof serve>>, n: number, id = 1) => until(async () => (await srv(s, id))?.gold === n);

describe('Zwei Fenster, zwei Konten', () => {
  it('überschreibt und übernimmt keinen fremden Stand', async () => {
    const { s, d, a } = await start(); a.gold_(11); await gold(s, 11); const w = await d.open(); await w.account.logout(); await w.account.register('Jon', PASSWORD); w.hero('VonJon'); await w.settle(); await sleep(100); w.gold_(22); await gold(s, 22, 2); while ((await srv(s, 2))!.rev < a.account.rev) { w.gold_(w.gold + 1); await sleep(120); } const jon = await srv(s, 2);
    a.gold_(99); await until(() => a.st.status === 'expired'); expect(await srv(s, 2)).toEqual(jon); expect((await srv(s, 1))!.gold).toBe(11); expect([a.names, a.gold]).toEqual(['Held', 99]); // liegt auf dem Gerät und geht mit der nächsten Anmeldung zu Mira
    expect((await a.account.login('Mira', PASSWORD)).ok).toBe(true); await gold(s, 99, 1); expect(await srv(s, 2)).toEqual(jon);
  });
  it('bemerkt es auch, wenn hier nur eine Einstellung geändert wurde', async () => {
    const { s, d, a } = await start(), w = await d.open(); await w.account.logout(); await w.account.register('Jon', PASSWORD); w.hero('VonJon'); for (const g of [22, 23, 24]) { w.gold_(g); await gold(s, g, 2); }
    a.app.updateSettings((x: any) => { x.shake = 0.2; }); a.app.save(); await until(() => a.st.status === 'expired'); expect(a.names).toBe('Held'); expect((await srv(s, 2))!.gold).toBe(24);
  });
  it('führt Kontoaktionen eines alten Fensters nicht am fremden Konto aus', async () => {
    const { s, d, a } = await start(), w = await d.open(); await w.account.logout(); await w.account.register('Jon', PASSWORD); const phone = await device(s).open(); await phone.account.login('Jon', PASSWORD);
    expect(await a.account.logoutAll()).toMatchObject({ ok: false, code: 'unauthorized' }); expect((await a.account.versions()).ok).toBe(false); expect((await a.account.deleteAccount(PASSWORD)).ok).toBe(false); expect(a.st.status).toBe('expired'); expect(a.names).toBe('Held'); expect((await phone.account.devices()).ok).toBe(true); expect((await w.account.logoutAll())).toMatchObject({ ok: true, ended: 1 });
  });
  it('weist auf dem Server Hüllen für ein anderes Konto ab', async () => {
    const { s, d, a } = await start(), mark = (id: string) => JSON.stringify({ ...JSON.parse(envelope(profile())), writer: ownerMark(id) }), id = (await d.net.json('GET', 'api/account')).body.id as string, rev = a.account.rev;
    expect((await d.net.put(rev, mark('fremd'))).body.error).toBe('unauthorized'); expect((await d.net.json('POST', 'api/save/keep', mark('fremd'), { 'content-type': 'text/plain' })).status).toBe(401); expect((await d.net.json('POST', 'api/saves/restore', { rev, base: rev, account: 'fremd' })).status).toBe(401); expect((await d.net.put(rev, mark(id))).status).toBe(200);
  });
});

describe('Übernehmen und Umziehen', () => {
  /** wie `readMove` ihn liefert */ const old = () => seal(profile('AltWanderer', 'shade', 321), 0, 'umzug', Date.now());
  it('bewahrt offenen Kontofortschritt als Fassung', async () => {
    const s = await serve(), d = device(s), g = await d.open(); g.hero('Gast'); await g.account.register('Mira', PASSWORD); await g.account.choose('later'); g.hero('Held'); await g.settle(); await sleep(100); d.rule = (m) => (m === 'PUT' ? 'offline' : 'ok'); g.gold_(4000); await sleep(100); expect(g.account.offerLocal()).toBe(true); d.rule = () => 'ok';
    expect((await g.account.choose('local')).ok).toBe(true); expect(g.names).toBe('Gast'); expect((await kept(s)).some((v) => v.gold === 4000 && v.names === 'Held')).toBe(true);
  });
  it('lässt auch dann übernehmen, wenn der Server den jetzigen Stand nicht annimmt', async () => {
    quiet(); const s = await serve(), d = device(s), g = await d.open(); g.hero('Gast'); await g.account.register('Mira', PASSWORD); await g.account.choose('later'); g.hero('Held'); await g.settle(); await sleep(100); g.p.riesig = 'x'.repeat(1_100_000); g.gold_(5); expect(await g.settle('blocked')).toBe('blocked');
    expect(g.account.offerLocal()).toBe(true); expect((await g.account.choose('local')).ok).toBe(true); expect(g.names).toBe('Gast'); expect((await srv(s))!.names).toBe('Gast');
  });
  it('behält den mitgebrachten Stand, wenn ein anderes Gerät dazwischenkommt', async () => {
    const { s, d, a } = await start(), text = old(); a.die(); const b = await device(s).open(); await b.account.login('Mira', PASSWORD); const c = await d.open(text); expect(c.st.choice).toBe('transfer'); b.gold_(50); await gold(s, 50);
    expect(await c.account.choose('local')).toMatchObject({ ok: false, code: 'save_conflict' }); expect(c.st.choice).toBe('transfer'); expect(c.account.state.choice!.server!.rev).toBe((await srv(s))!.rev); expect(d.ls.m.has('rogue-duo-eclipse-umzug')).toBe(true); expect((await c.account.choose('local')).ok).toBe(true); expect(c.names).toBe('AltWanderer'); expect((await kept(s)).some((v) => v.gold === 50)).toBe(true);
  });
  it('behält auch den Gaststand', async () => {
    const { s, a } = await start(), c = await (device(s)).open(); c.hero('Gast'); await c.account.login('Mira', PASSWORD); expect(c.st.choice).toBe('adopt'); a.gold_(50); await gold(s, 50); expect((await c.account.choose('local')).ok).toBe(false); expect(c.st.choice).toBe('adopt'); expect((await c.account.choose('local')).ok).toBe(true); expect(c.names).toBe('Gast');
  });
  it('legt einen abgelehnten Umzugsstand im eigenen Konto ab', async () => { const { s, d, a } = await start(), text = old(); a.die(); const c = await d.open(text); expect((await c.account.choose('server')).ok).toBe(true); expect((await kept(s)).some((v) => v.names === 'AltWanderer' && v.gold === 321)).toBe(true); });
});

describe('Schlechte Verbindung', () => {
  it('erkennt den eigenen Stand wieder, wenn die Bestätigung verloren ging, auch mehrmals', async () => {
    const { s, d, a } = await start(); let n = 0; d.rule = (m) => (m === 'PUT' && n++ === 0 ? 'lost' : m === 'PUT' && n === 2 ? 'offline' : 'ok'); a.gold_(10); await gold(s, 10); a.gold_(12); await sleep(150); a.gold_(14); await gold(s, 14); expect(a.st).toMatchObject({ choice: null }); expect(await a.settle()).toBe('saved');
  });
  it('auch nach dem Schließen während des Sendens', async () => {
    const { s, d, a } = await start(); d.rule = (m) => (m === 'PUT' ? 'hold' : 'ok'); a.gold_(10); await until(() => d.held.length); a.gold_(12); a.app.saveNow(); d.rule = () => 'ok'; a.die(); d.held.forEach((f) => f()); await gold(s, 10); const b = await d.open(); await gold(s, 12); expect(b.st.choice).toBeNull(); expect(b.gold).toBe(12);
  });
  it('übersteht eine abgelaufene Frist, obwohl der Server längst geschrieben hat, auch über mehrere Versuche und einen Neustart', async () => {
    const o: { timeout?: number } = {}, { s, d, a: first } = await start(o); first.die(); o.timeout = 1500; const a = await d.open(); let n = 0; // die Frist gilt erst nach dem Registrieren, das unter Last länger braucht
    d.rule = (m) => (m === 'PUT' && n++ < 2 ? 'late' : 'ok'); a.gold_(10); await gold(s, 10); a.gold_(12); await until(() => n >= 2); a.gold_(14); a.app.saveNow(); a.die(); await sleep(100); // geschlossen, bevor eine Bestätigung kam
    const b = await d.open(); await gold(s, 14); expect(b.st.choice).toBeNull(); expect(await b.settle()).toBe('saved'); expect((await kept(s)).every((v) => v.source !== 'conflict')).toBe(true);
  });
  it('lässt sich von einer sehr späten Antwort nicht zurückwerfen', async () => {
    const { s, d, a } = await start(); d.rule = (m) => (m === 'PUT' ? 'late' : 'ok'); a.gold_(10); await until(() => d.held.length); a.gold_(12); a.gold_(14); d.rule = () => 'ok'; d.held.forEach((f) => f()); await gold(s, 14); expect(await a.settle()).toBe('saved'); expect([a.gold, a.st.choice]).toEqual([14, null]);
  });
  it('fragt mit verlorener Bestätigung trotzdem, sobald ein anderes Gerät weitergespielt hat', async () => {
    const { s, d, a } = await start(), b = await device(s).open(); await b.account.login('Mira', PASSWORD); let n = 0; d.rule = (m) => (m === 'PUT' ? (n++ ? 'offline' : 'lost') : 'ok'); a.gold_(10); await gold(s, 10); await b.account.wake(true); (b.account as any).lastCheck = 1; await b.account.wake(true); expect(b.gold).toBe(10); b.gold_(50); await gold(s, 50); a.gold_(12); d.rule = () => 'ok'; expect(await a.settle('conflict')).toBe('conflict'); expect((await srv(s))!.gold).toBe(50);
  });
  it('hält einen fremden Stand weiterhin für einen Konflikt', async () => {
    const { s, d, a } = await start(), b = await device(s).open(); await b.account.login('Mira', PASSWORD); d.rule = (m) => (m === 'PUT' ? 'offline' : 'ok'); a.gold_(10); await sleep(100); b.gold_(50); await gold(s, 50); d.rule = () => 'ok'; expect(await a.settle('conflict')).toBe('conflict'); expect((await srv(s))!.gold).toBe(50);
  });
  it('nennt den Stand erst nach dem Abgleich gesichert', async () => {
    const { s, d, a } = await start(), b = await device(s).open(); await b.account.login('Mira', PASSWORD); b.gold_(9); await gold(s, 9); a.die(); const c = await d.open(null, false); d.rule = (m, p) => (m === 'GET' && p === 'api/save' ? 'hold' : 'ok'); const done = c.account.connect(); await until(() => d.held.length); expect([c.st.status, c.st.sync, c.gold]).toEqual(['active', 'pending', 0]); d.held.forEach((f) => f()); await done; expect([c.st.sync, c.gold]).toEqual(['saved', 9]);
  });
  it('holt ein gescheitertes Laden nach dem Anmelden nach', async () => {
    const { s } = await start(), d = device(s); let n = 0; d.rule = (m, p) => (m === 'GET' && p === 'api/save' && n++ === 0 ? 'offline' : 'ok'); const c = await d.open(); await c.account.login('Mira', PASSWORD); expect([c.names, c.account.roomReady]).toEqual(['', false]); expect((await c.account.syncNow()).ok).toBe(true); expect([c.names, c.st.sync, c.account.roomReady]).toEqual(['Held', 'saved', true]);
  });
});

describe('Entscheidung bei zwei Geräten', () => {
  const clash = async () => { const { s, d, a } = await start(), b = await device(s).open(); await b.account.login('Mira', PASSWORD); b.gold_(50); await gold(s, 50); a.gold_(20); expect(await a.settle('conflict')).toBe('conflict'); return { s, d, a }; };
  it('überträgt auch, was während der Wahl gespielt wurde', async () => {
    const { s, d, a } = await clash(); d.rule = (m) => (m === 'PUT' ? 'hold' : 'ok'); const r = a.account.choose('local'); await until(() => d.held.length); a.gold_(5000); a.hero('Neuer'); d.rule = () => 'ok'; d.held.forEach((f) => f()); expect((await r).ok).toBe(true);
    // „Neuer“ ist ein eigener Spielstand und jetzt der offene: Das Gold liegt in der Welt von „Held“
    await until(async () => (await srv(s))?.names === 'Held,Neuer'); const { profile: p } = await s.helper.profile(1); expect([worldFor(p, p.characters[0]!).resources.gold, p.resources.gold]).toEqual([5000, 0]);
  });
  it('lässt den Stand des Servers auch dann wählen, wenn er den hiesigen nicht annimmt', async () => {
    quiet(); const { s, a } = await clash(); a.p.riesig = 'x'.repeat(1_100_000); await a.app.flush(); const before = (await kept(s)).length; expect(await a.account.choose('server')).toEqual({ ok: true }); expect(a.gold).toBe(50); expect(a.st).toMatchObject({ choice: null, sync: 'saved' }); expect(a.toasts.join()).toContain('nur auf diesem Gerät unter „Frühere Spielstände“'); expect((await kept(s)).length).toBe(before); expect((await a.app.store.backups()).length).toBeGreaterThan(0);
  });
  it('lässt die Auswahl stehen, wenn das Laden scheitert', async () => {
    const { s, d, a } = await clash(); d.rule = (m, p) => (m === 'GET' && p === 'api/save' ? 'offline' : 'ok'); const before = (await kept(s)).length; for (let i = 0; i < 3; i++) expect((await a.account.choose('server')).ok).toBe(false); expect((await kept(s)).length).toBe(before); expect(a.st.choice).toBe('conflict'); expect(a.account.roomReady).toBe(false); d.rule = () => 'ok'; expect((await a.account.choose('server')).ok).toBe(true); expect(a.gold).toBe(50);
  });
});

describe('Abmelden und Löschen', () => {
  it('meldet eine späte Antwort nicht wieder an', async () => {
    const { d, a } = await start(); d.rule = (_m, p) => (p === 'api/account' ? 'hold' : 'ok'); const c = a.account.connect(); await until(() => d.held.length); expect((await a.account.logout()).ok).toBe(true); d.held.forEach((f) => f()); await c; await sleep(50); expect([a.st.status, a.names]).toEqual(['guest', '']);
  });
  it('bietet den Stand eines anderswo gelöschten Kontos dem neuen gleichen Namens an', async () => {
    const { s, a } = await start(), b = await device(s).open(); await b.account.login('Mira', PASSWORD); expect((await b.account.deleteAccount(PASSWORD)).ok).toBe(true); a.gold_(600); await until(() => a.st.status === 'expired'); expect((await a.account.register('mira', PASSWORD)).ok).toBe(true); expect(a.st.choice).toBe('adopt'); expect((await a.account.choose('local')).ok).toBe(true); expect([a.names, a.gold]).toEqual(['Held', 600]);
  });
  it('behält den Stand, wenn die Antwort auf das Löschen verloren geht', async () => {
    const { d, a } = await start(); a.gold_(7); d.rule = (_m, p) => (p.includes('delete-account') ? 'lost' : 'ok'); expect((await a.account.deleteAccount(PASSWORD)).ok).toBe(false); d.rule = () => 'ok'; expect((await a.account.deleteAccount(PASSWORD)).ok).toBe(true); expect([a.st.status, a.names, a.gold]).toEqual(['guest', 'Held', 7]);
  });
  describe('Abmelden, während offen ist, ob das Löschen gelang', () => {
    /** Alles übertragen, dann löschen: `lost` = gelungen, Antwort weg · `offline` = nie angekommen */
    const doubt = async (how: Mode) => { const x = await start(); x.a.gold_(7); await gold(x.s, 7); await x.a.settle(); x.d.rule = (_m, p) => (p.includes('delete-account') ? how : 'ok'); expect(await x.a.account.deleteAccount(PASSWORD)).toMatchObject({ code: 'offline' }); expect(x.a.st).toMatchObject({ status: 'active', sync: 'saved' }); x.d.rule = () => 'ok'; return x; };
    const seen = (w: Win) => [w.st.status, w.names, w.gold], GONE = 'Dein Konto ist gelöscht. Der Spielstand auf diesem Gerät bleibt.';
    for (const how of ['logout', 'forgetDevice'] as const) {
      it(`${how}: gelöscht, der Stand wird Gaststand`, async () => { const { d, a } = await doubt('lost'); expect(await a.account[how]()).toEqual({ ok: true }); expect(seen(a)).toEqual(['guest', 'Held', 7]); expect(a.toasts).toContain(GONE); a.die(); expect(seen(await d.open())).toEqual(['guest', 'Held', 7]); });
      it(`${how}: ohne Netz bleibt der Stand sicherheitshalber als Gaststand`, async () => { const { d, a } = await doubt('lost'); d.rule = () => 'offline'; expect(await a.account[how]()).toEqual({ ok: true }); expect(seen(a)).toEqual(['guest', 'Held', 7]); a.die(); d.rule = () => 'ok'; const b = await d.open(); expect([...seen(b), d.net.cookie]).toEqual(['guest', 'Held', 7, '']); });
      it(`${how}: besteht das Konto noch, liegt danach wie sonst der frühere Gaststand da`, async () => { const { s, a } = await doubt('offline'); expect(await a.account[how]()).toEqual({ ok: true }); expect(seen(a)).toEqual(['guest', '', 0]); expect(a.toasts).not.toContain(GONE); await a.account.login('Mira', PASSWORD); expect([...seen(a), (await srv(s))!.gold]).toEqual(['active', 'Held', 7, 7]); });
    }
    it('auch mit Offenem: gelöscht, ohne Rückfrage', async () => { const { a } = await doubt('lost'); a.app.profile.resources.gold = 8; expect(await a.account.logout()).toEqual({ ok: true }); expect(seen(a)).toEqual(['guest', 'Held', 8]); expect(a.toasts.filter((t) => t === GONE)).toHaveLength(1); });
    it('auch mit Offenem und ohne Netz: erst die Rückfrage, dann als Gaststand', async () => { const { d, a } = await doubt('lost'); d.rule = () => 'offline'; a.gold_(8); expect(await a.account.logout()).toMatchObject({ ok: false, code: 'offline' }); expect(a.st.status).toBe('active'); expect(await a.account.logout(true)).toEqual({ ok: true }); expect(seen(a)).toEqual(['guest', 'Held', 8]); });
    it('bestand das Konto doch, fragt das nächste Anmelden bei gleichem Stand nichts', async () => { const { s, d, a } = await doubt('offline'); d.rule = () => 'offline'; await a.account.logout(); expect(seen(a)).toEqual(['guest', 'Held', 7]); d.rule = () => 'ok'; await a.account.login('Mira', PASSWORD); expect([a.st.choice, ...seen(a), (await srv(s))!.gold]).toEqual([null, 'active', 'Held', 7, 7]); });
    it('meldet nicht ab, wenn sich der Gaststand nicht schreiben lässt', async () => { quiet(); const { d, a } = await doubt('lost'); d.rule = () => 'offline'; const set = d.ls.setItem; d.ls.setItem = (k: string, v: string) => { if (k.startsWith('rogue-duo-eclipse:') && !/^rogue-duo-eclipse:[\w-]{4,}:/.test(k)) throw new Error('QuotaExceededError'); set(k, v); }; expect(await a.account.logout(true)).toMatchObject({ ok: false, code: 'internal' }); expect(seen(a)).toEqual(['active', 'Held', 7]); });
    /** Danach meldet ein anderes Gerät alle ab: Das ist kein gelöschtes Konto. */
    const expelled = async (s: Served, a: Win) => { const b = await device(s).open(); await b.account.login('Mira', PASSWORD); expect((await b.account.logoutAll()).ok).toBe(true); a.gold_(9); await until(() => a.st.status !== 'active'); await sleep(50); expect(seen(a)).toEqual(['expired', 'Held', 9]); expect(a.toasts).not.toContain(GONE); };
    it('vergisst den Löschversuch, sobald der Server wieder einen Stand annimmt', async () => { const { s, a } = await doubt('offline'); a.gold_(8); await gold(s, 8); await a.settle(); await expelled(s, a); });
    it('… und sobald er beim Zurückkehren noch für das Konto antwortet', async () => { const { s, a } = await doubt('offline'); (a.account as any).lastCheck = 1; await a.account.wake(true); await expelled(s, a); });
    it('… aber nicht durch eine Nachfrage, während das Löschen noch unterwegs ist', async () => {
      const { d, a } = await start(); a.gold_(7); await a.settle(); d.rule = (_m, p) => (p.includes('delete-account') ? 'hold' : 'ok'); const gone = a.account.deleteAccount(PASSWORD); await until(() => d.held.length); expect(await (a.account as any).check()).toBe('ok'); expect((a.account as any).note.erased).toBe(true); d.held.forEach((f) => f()); expect((await gone).ok).toBe(true); expect(seen(a)).toEqual(['guest', 'Held', 7]);
    });
    it('aber nicht durch die Antwort auf etwas, das vor dem Löschen hinausging', async () => {
      const { d, a } = await start(); await sleep(100); d.rule = (m, p) => (m === 'PUT' ? 'late' : p.includes('delete-account') ? 'lost' : 'ok'); a.gold_(8); await until(() => d.held.length); await sleep(100); expect(await a.account.deleteAccount(PASSWORD)).toMatchObject({ code: 'offline' }); d.rule = () => 'ok'; d.held.forEach((f) => f()); expect(await a.settle()).toBe('saved'); expect(await a.account.logout()).toEqual({ ok: true }); expect(seen(a)).toEqual(['guest', 'Held', 8]);
    });
  });
  it('behält den Stand auch bei fast vollem Gerätespeicher', async () => {
    quiet(); const s = await serve(), d = device(s, { quota: 14_000 }), g: Win = await d.open(); g.hero('Gast'); await g.account.register('Mira', PASSWORD); await g.account.choose('later'); for (let i = 0; i < 5; i++) g.hero(`Held${i}`); await sleep(300); expect((await g.account.deleteAccount(PASSWORD)).ok).toBe(true); g.die(); expect((await d.open()).names).toBe('Held0,Held1,Held2,Held3,Held4');
  });
});
