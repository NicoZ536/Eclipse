import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { duo, install, joinFromElsewhere, kill, makeCoop, net, uninstall, wait } from './coop.fakes';
import { setupFor, spec } from './helpers';
import { LocalSession } from '../src/app/LocalSession';
import { emptyInput } from '../src/sim/World';

beforeEach(install); afterEach(uninstall);
const hub = () => new LocalSession(spec('hub'), setupFor('guardian'), null, 'host');
const noRedial = (c: any) => vi.spyOn(c, 'dial').mockImplementation(async () => {});

describe('Verbindungsaufbau', () => {
  it('reicht Kandidaten nach, die während des ICE-Abrufs eintreffen', async () => {
    net.iceDelay = 80; const { host, guest } = await duo(); expect([host.lobby.status, guest.lobby.status]).toEqual(['connected', 'connected']);
    for (const pc of net.pcs) expect(pc.cands.length).toBe(1);
  });
  it('legt nach dem Verlassen während des ICE-Abrufs keinen verwaisten Transport an', async () => {
    net.iceDelay = 1000; const host = makeCoop('Host'); void host.host(); await wait(100); const guest = makeCoop('Gast'); void guest.join(host.lobby.code); await wait(1200);
    host.leave(); const n = net.pcs.length; await wait(2500); expect(net.pcs.length).toBe(n); expect(host.pendingT.size).toBe(0);
  });
  it('begrenzt gepufferte Kandidaten', async () => {
    net.iceDelay = 1000; const host = makeCoop('Host'); void host.host(); await wait(100); void host.hostSignal('x', { kind: 'offer', data: { type: 'offer', sdp: 'pc0' } }); for (let i = 0; i < 500; i++) void host.hostSignal('x', { kind: 'candidate', data: {} });
    expect(host.early.get('x').length).toBeLessThanOrEqual(32);
  });
  it('wiederholt die Anmeldung bei Serverausfall mit wachsendem Abstand statt lawinenartig', async () => {
    const host = makeCoop('Host'); void host.host(); await wait(100); net.sockets = 0; net.up = false; for (const w of [...net.online.values()]) w.close();
    await wait(120_000); expect(net.sockets).toBeGreaterThan(4); expect(net.sockets).toBeLessThan(11);
    net.up = true; await wait(21_000); expect([...net.online.keys()].filter((k) => k.endsWith(host.lobby.code)).length).toBe(1); const n = net.sockets; await wait(60_000); expect(net.sockets).toBe(n);
    net.up = false; for (const w of [...net.online.values()]) w.close(); host.leave(); await wait(60_000); expect(net.sockets).toBe(n);
  });
});

describe('Verlust und Rückkehr', () => {
  it('verdrängt die Verbindung des Partners nicht durch fremde Beitritte', async () => {
    const { host, guest, code } = await duo(); const t = host.t;
    for (let i = 0; i < 8; i++) { const x = makeCoop('Fremd'); joinFromElsewhere(x, code); await wait(700); expect(x.lobby.error).toContain('vollständig'); }
    expect(host.t).toBe(t); expect(t.open).toBe(true); expect(guest.lobby.status).toBe('connected'); expect(host.pendingT.size).toBe(0);
  });
  it('bemerkt eine still geschlossene Verbindung und gibt den Platz nach dem Zeitfenster frei', async () => {
    const { host, guest } = await duo(); noRedial(guest); host.t.close(); await wait(500); expect(host.lobby.status).toBe('reconnecting'); await wait(62_000); expect(host.lobby.status).toBe('waiting'); expect(host.hasPartner).toBe(false);
  });
  it('übersteht ein zweites hello über dieselbe Verbindung', async () => {
    const { host, guest } = await duo(); guest.sendHost({ t: 'hello', v: 1, token: guest.seat.token, setup: setupFor('shade', { name: 'Gast' }), ready: true }); await wait(200);
    expect(host.t.open).toBe(true); expect(host.lobby.status).toBe('connected'); expect(host.partner.setup.classId).toBe('shade'); expect(host.partner.ready).toBe(true);
  });
  it('hält fremde Nachrichten nicht für ein Lebenszeichen des Partners', async () => {
    const { host, guest } = await duo(); noRedial(guest); const other = host.make([], null, true); host.pendingT.set('x', other); clearInterval(guest.timer); guest.t.onReliable = null;
    for (let i = 0; i < 18; i++) { other.onReliable('{"t":"ping","at":1}'); await wait(500); } expect(host.lobby.status).toBe('reconnecting');
  });
  it('beendet beim Gast die alte Welt, wenn sein Platz inzwischen weg war', async () => {
    const { host, guest } = await duo(); host.bind(hub()); await wait(200); expect(guest.started.length).toBe(1);
    clearInterval(guest.timer); const t = guest.t; t.onClose = t.onReliable = null; await wait(75_000); expect(host.hasPartner).toBe(false); expect(host.log).toContain('partnerGone true');
    guest.startTimer(); await wait(9000); expect(guest.lobby.status).toBe('connected'); expect(guest.client).toBeNull(); expect(guest.log).toContain('partnerGone true');
  });
  it('beendet die alte Welt auch, wenn der Platz neu vergeben ist', async () => {
    const { host, guest, code } = await duo(); host.bind(hub()); await wait(200); const d = noRedial(guest); guest.t.pc.close(); guest.lost(); await wait(100); host.dropPartner('x'); const n = makeCoop('Neu'); joinFromElsewhere(n, code); await wait(1000); d.mockRestore(); await wait(4000);
    expect(guest.lobby.status).toBe('failed'); expect(guest.lobby.error).toContain('vollständig'); expect(guest.log).toContain('partnerGone true');
  });
  it('erkennt den Gast nach dem Neuladen der Seite am gespeicherten Platz und nimmt seine Eingaben an', async () => {
    const { host, guest, code } = await duo(); const w = hub(); host.bind(w); await wait(200); const cs = guest.started[0], go = { ...emptyInput(), mx: 1 };
    const play = async (c: any, n: number) => { for (let i = 0; i < n; i++) { c.update(1 / 60, go); w.update(1 / 60, emptyInput()); await wait(17); } };
    await play(cs, 300); expect(host.link.last.mx).toBe(1); const id = host.link.player.id; kill(guest); await wait(300);
    const again = makeCoop('Gast'); void again.join(code); await wait(1500); expect(again.lobby.status).toBe('connected'); expect(again.started[0].localId).toBe(id);
    await play(again.started[0], 60); expect(host.link.last.mx).toBe(1); // braucht HostLink.attach mit frischer Eingabezählung (Paket netz)
  });
  it('kommt mit demselben Code zurück, auch wenn der Gast während der Unterbrechung abgebrochen hat', async () => {
    const { host, guest, code } = await duo(); const d = noRedial(guest); guest.t.pc.close(); guest.lost(); await wait(200); guest.leave(); d.mockRestore(); void guest.join(code); await wait(1500); expect(guest.lobby.status).toBe('connected'); expect(host.lobby.players.length).toBe(2);
  });
  it('gibt den Platz bei einem duplizierten Tab dem neuen Fenster, ohne dass beide ihn sich endlos abnehmen', async () => {
    const { host, guest, code } = await duo(); host.bind(hub()); await wait(300); const copy = makeCoop('Gast'); void copy.join(code); await wait(1500); const n = net.pcs.length; await wait(30_000);
    expect(net.pcs.length).toBe(n); expect([host.lobby.status, copy.lobby.status, guest.lobby.status]).toEqual(['connected', 'connected', 'failed']); expect(guest.lobby.error).toContain('anderen Fenster'); expect(guest.log).toContain('partnerGone true');
  });
  it('vergisst den Platz nach einem zugestellten Abschied', async () => { const { host, guest } = await duo(); guest.leave(); await wait(300); expect(host.hasPartner).toBe(false); expect(sessionStorage.getItem('rogue-duo-eclipse-seat')).toBeNull(); });
  it('übernimmt bei der Rückkehr geänderte Ausrüstung in die laufende Welt', async () => {
    const { host, guest } = await duo(); host.bind(hub()); await wait(200); const before = host.link.player.stats.power; guest.t.pc.close(); guest.lost(); await wait(50); const s = setupFor('guardian', { name: 'Gast' }); s.stats.power += 7; guest.h.setup = () => s; await wait(5000);
    expect(host.lobby.status).toBe('connected'); expect(host.link.player.stats.power).toBeCloseTo(before + 7, 0);
  });
  it('startet, wenn die Bereitmeldung erst mit der Rückkehr ankommt', async () => {
    const { host, guest } = await duo(); host.setReady(true); const d = noRedial(guest); guest.t.pc.close(); guest.lost(); guest.setReady(true); await wait(200); expect(host.log).not.toContain('allReady'); d.mockRestore(); await wait(4000); expect(host.log).toContain('allReady');
  });
  it('schickt ein Laufergebnis nach, das während der Trennung entstand, vor der neuen Welt', async () => {
    const { host, guest } = await duo(); const w = new LocalSession(spec('woods'), setupFor('guardian'), null, 'host'); host.bind(w); await wait(200); const cs = guest.started[0], id = host.link.player.id;
    const d = noRedial(guest); guest.t.pc.close(); guest.lost(); await wait(100); w.world.lootOf(id).xp = 500; w.world.endRun(true); host.bind(hub()); d.mockRestore(); await wait(4000);
    expect(guest.started.length).toBe(2); guest.complete(cs); expect(cs.state.run.phase).toBe('victory'); expect(cs.state.run.loot[id].xp).toBe(500);
  });
});

describe('Schutz vor manipulierten Nachrichten', () => {
  it('bricht bei endlosen Teilnachrichten ab, statt sie zu sammeln', async () => { const { host, guest } = await duo(); noRedial(guest); const t = host.t; for (let i = 0; i < 50; i++) t.r.onmessage({ data: 'c' + 'x'.repeat(12_000) }); expect(t.open).toBe(false); expect(t.parts.length).toBe(0); expect(host.lobby.status).toBe('reconnecting'); });
  it('begrenzt auch die Zahl winziger Teilstücke', async () => { const { host, guest } = await duo(); noRedial(guest); const t = host.t; for (let i = 0; i < 50; i++) t.r.onmessage({ data: 'c' }); expect(t.open).toBe(false); });
  it('lässt dem Client große Host-Nachrichten', async () => { const { guest } = await duo(); let got = 0; guest.t.onReliable = (m: string) => { got = m.length; }; for (let i = 0; i < 40; i++) guest.t.r.onmessage({ data: 'c' + 'x'.repeat(12_000) }); guest.t.r.onmessage({ data: 'ex' }); expect(got).toBe(480_001); expect(guest.t.open).toBe(true); });
  it('nimmt auf dem schnellen Kanal nur begrenzte Binärdaten', async () => { const { host } = await duo(); const got = vi.fn(); host.t.onFast = got; host.t.f.onmessage({ data: '5000' }); host.t.f.onmessage({ data: new ArrayBuffer(5000) }); expect(got).not.toHaveBeenCalled(); host.t.f.onmessage({ data: new ArrayBuffer(8) }); expect(got).toHaveBeenCalledOnce(); });
  it('verwirft JSON ohne Objekt', async () => { const { host } = await duo(); for (const x of ['null', '7', '"x"']) expect(() => host.t.r.onmessage({ data: 'e' + x })).not.toThrow(); expect(host.t.open).toBe(true); });
});

describe('Verbinden per Kopiertext', () => {
  const start = async () => { const host = makeCoop('Host'), guest = makeCoop('Gast'); void host.hostManual(); await wait(50); void guest.joinManual(host.lobby.manual.offer); await wait(50); return { host, guest }; };
  it('verbindet auch, wenn der Gast vor der Antwort schon auf failed stand', async () => {
    const { host, guest } = await start(); net.pcs[1]!.state('failed'); await wait(40_000); expect(net.pcs[1]!.closed).toBe(false); void host.acceptManual(guest.lobby.manual.answer); await wait(500); expect([host.lobby.status, guest.lobby.status]).toEqual(['connected', 'connected']);
    await wait(700_000); expect(guest.lobby.status).toBe('connected');
  });
  it('meldet dem Host den Fehlschlag und bietet einen neuen Text an, der funktioniert', async () => {
    const { host, guest } = await start(), old = host.lobby.manual.offer; net.link = false; void host.acceptManual(guest.lobby.manual.answer); await wait(1000); expect(host.lobby.status).toBe('connecting'); await wait(31_000);
    expect(host.lobby.status).toBe('failed'); expect(host.lobby.error).toBeTruthy(); expect(host.lobby.manual.offer).not.toBe(old); expect(host.lobby.manual.offer).not.toBe('');
    net.link = true; void guest.joinManual(host.lobby.manual.offer); await wait(50); void host.acceptManual(guest.lobby.manual.answer); await wait(500); expect(host.lobby.status).toBe('connected'); expect(host.lobby.error).toBeNull();
  });
  it.each(['abgelehnt', 'abgebrochen'])('bietet dem Host einen neuen Text an, wenn die offene Verbindung vor dem Beitritt %s wird', async (how) => {
    const { host, guest } = await start(), old = host.lobby.manual.offer; guest.h.setup = () => ({ ...setupFor('guardian'), classId: 'fehlt' }); if (how === 'abgebrochen') guest.sendHost = () => guest.t.close(); else guest.refresh = () => {};
    void host.acceptManual(guest.lobby.manual.answer); await wait(2000); expect(host.lobby.status).toBe('failed'); expect(host.lobby.error).toBeTruthy(); expect(host.lobby.manual.offer).not.toBe(old); expect(host.lobby.manual.offer).not.toBe('');
  });
  it('gibt beim Gast nach langer Wartezeit auf und schließt die Verbindung beim Verlassen', async () => {
    const { guest } = await start(); await wait(300_000); expect(guest.lobby.status).toBe('connecting'); await wait(301_000); expect(guest.lobby.status).toBe('failed'); expect(net.pcs[1]!.closed).toBe(true);
    const b = await start(); b.guest.leave(); expect(net.pcs.at(-1)!.closed).toBe(true);
  });
});
