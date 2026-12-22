import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { discardTab, duo, install, joinFromElsewhere, kill, makeCoop, net, uninstall, wait } from './coop.fakes';
import { setupFor, spec } from './helpers';
import { LocalSession } from '../src/app/LocalSession';
import { emptyInput } from '../src/sim/World';
import { hasPublicAddress, readSlip, writeSlip } from '../src/net/slip';
import { renewed } from '../src/net/WebRTCTransport';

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

describe('Einladung übersteht Neuladen und Messenger', () => {
  const ROOM = 'rogue-duo-eclipse-room', open = async () => { const host = makeCoop('Host'); void host.host(); await wait(100); return { host, code: host.lobby.code as string }; };
  it('öffnet nach dem Neuladen denselben Code, und der schon wartende Gast kommt von selbst herein', async () => {
    const { host, code } = await open(), sig = host.sig.token; discardTab(host); await wait(100); const guest = makeCoop('Gast'); joinFromElsewhere(guest, code); await wait(1000);
    expect(guest.lobby.status).toBe('connecting'); expect(guest.lobby.note).toContain('niemand da'); expect(guest.lobby.error).toBeNull(); await wait(20_000); expect(guest.lobby.status).toBe('connecting');
    const again = makeCoop('Host'); expect(again.room).toBe(code); void again.resume(); await wait(100); expect(again.lobby.status).toBe('waiting'); expect(again.lobby.code).toBe(code); expect(again.lobby.link).toContain(code); expect(again.sig.token).toBe(sig);
    await wait(5000); expect([again.lobby.status, guest.lobby.status]).toEqual(['connected', 'connected']); expect(guest.lobby.note).toBeNull(); expect(guest.seek).toBe(0);
  });
  it('bekommt den Code auch, wenn der Server die alte Verbindung noch für lebendig hält', async () => {
    const { host, code } = await open(); clearInterval(host.timer); host.gen++; host.sig.onDown = null; net.locks.clear(); expect([...net.online.keys()].some((k) => k.endsWith(code))).toBe(true);
    const again = makeCoop('Host'); void again.resume(); await wait(100); expect(again.lobby.status).toBe('waiting'); expect(again.lobby.code).toBe(code);
  });
  it('behält den Platz eines verbundenen Gasts und zählt gemeinsame Welten weiter', async () => {
    const { host, guest, code } = await duo(); host.bind(hub()); await wait(200); const token = host.partner.token, n = host.sessionNo; discardTab(host); await wait(1500); expect(guest.lobby.status).toBe('reconnecting');
    const again = makeCoop('Host'); void again.resume(); await wait(5000); expect([again.lobby.status, guest.lobby.status]).toEqual(['connected', 'connected']); expect(again.lobby.code).toBe(code); expect(again.partner.token).toBe(token); expect(again.log.join()).toContain('zurück');
    // Die alte Welt gibt es nicht mehr: Beim Gast endet sie, statt eingefroren stehen zu bleiben. Die nächste gilt nicht als schon abgerechnet.
    expect(guest.client).toBeNull(); expect(guest.log).toContain('partnerGone true'); again.bind(hub()); await wait(200); expect(again.sessionNo).toBe(n + 1); expect(guest.started.length).toBe(2);
  });
  it('gibt einem Fremden nach dem Neuladen nicht den Platz des Gasts', async () => {
    const { host, guest, code } = await duo(), d = noRedial(guest), token = host.partner.token; discardTab(host); const again = makeCoop('Host'); void again.resume(); await wait(100); const x = makeCoop('Fremd'); joinFromElsewhere(x, code); await wait(1000); expect(again.partner.setup.name).toBe('Fremd'); expect(again.partner.token).not.toBe(token); d.mockRestore(); await wait(4000); expect(guest.lobby.error).toContain('vollständig');
  });
  it('vergisst die Einladung bei bewusstem Verlassen und nach Ablauf der Frist', async () => {
    const a = await open(); expect(sessionStorage.getItem(ROOM)).toContain(a.code); a.host.leave(); expect(sessionStorage.getItem(ROOM)).toBeNull(); expect(makeCoop('Host').room).toBeNull();
    const b = await open(); await wait(40 * 60_000); discardTab(b.host); expect(makeCoop('Host').room).toBe(b.code); await wait(31 * 60_000); expect(makeCoop('Host').room).toBeNull();
    for (const bad of ['{', '7', '{"code":"../../x","sig":"a","at":1}', `{"code":"ABCDEF","at":${Date.now()}}`]) { sessionStorage.setItem(ROOM, bad); expect(makeCoop('Host').room).toBeNull(); }
  });
  it('hält Zugangsdaten aus Link und Meldungen heraus', async () => { const { host } = await open(); expect(host.lobby.link).toBe(`http://x/?koop=${host.lobby.code}`); expect(JSON.stringify([host.lobby, host.log])).not.toContain(host.sig.token); });
  it('wartet nach dem Neuladen auf den Server, statt den Code aufzugeben', async () => {
    const { host, code } = await open(); discardTab(host); net.up = false; const again = makeCoop('Host'); void again.resume(); await wait(10_000); expect(again.lobby.status).toBe('opening'); expect(again.lobby.note).toContain('Vermittlungsserver');
    net.up = true; again.wake(); await wait(100); expect(again.lobby.status).toBe('waiting'); expect(again.lobby.code).toBe(code); expect(again.lobby.note).toBeNull(); const n = net.sockets; await wait(60_000); expect(net.sockets).toBe(n);
  });
  it('lässt den Raum dem alten Fenster, wenn der Tab nur dupliziert wurde', async () => {
    const { host, code } = await open(), copy = makeCoop('Host'); void copy.resume(); await wait(4000); expect(copy.lobby.status).toBe('offline'); expect(copy.log.join()).toContain('anderen Fenster'); const n = net.sockets; await wait(30_000); expect(net.sockets).toBe(n); expect([host.lobby.status, host.lobby.code]).toEqual(['waiting', code]);
  });
  it('öffnet den Raum auch, wenn die alte Seite ihn beim Neuladen noch kurz hält', async () => {
    const { host, code } = await open(), held = [...net.locks]; discardTab(host); for (const k of held) net.locks.add(k); const again = makeCoop('Host'); void again.resume(); await wait(900); expect(again.lobby.status).toBe('opening'); net.locks.clear(); await wait(500); expect([again.lobby.status, again.lobby.code]).toEqual(['waiting', code]);
  });
  it('meldet sich nach der Rückkehr sofort wieder an', async () => {
    const { host, code } = await open(); net.up = false; for (const w of [...net.online.values()]) w.close(); await wait(50_000); net.up = true; host.wake(); await wait(50); expect([...net.online.keys()].some((k) => k.endsWith(code))).toBe(true);
  });
  it('erreicht einen Host, dessen Seite angehalten war, ohne weiteres Zutun', async () => {
    const { host, code } = await open(), id = [...net.online.keys()][0]!; net.frozen.add(id); const guest = makeCoop('Gast'); void guest.join(code); await wait(7000); expect(guest.lobby.note).toContain('zurückzukehren'); await wait(60_000); expect(guest.lobby.status).toBe('connecting');
    net.frozen.clear(); await wait(20_000); expect([host.lobby.status, guest.lobby.status]).toEqual(['connected', 'connected']);
  });
  it('sucht den Host weiter, wenn er gleich nach dem Beitritt länger im Messenger bleibt', async () => {
    const { host, guest, code } = await duo(); discardTab(host); await wait(90_000); expect(guest.lobby.status).toBe('connecting'); expect(guest.lobby.code).toBe(code); expect(guest.lobby.note).toContain('zurückzukehren');
    const again = makeCoop('Host'); void again.resume(); await wait(6000); expect([again.lobby.status, guest.lobby.status]).toEqual(['connected', 'connected']); expect(again.lobby.players.length).toBe(2);
    discardTab(again); await wait(265_000); expect(guest.lobby.status).toBe('failed');
  });
  it('gibt das automatische Wählen nach begrenzter Zeit mit verständlicher Meldung auf', async () => {
    const guest = makeCoop('Gast'); void guest.join('ABCDEF'); await wait(150_000); expect(guest.lobby.status).toBe('connecting'); await wait(60_000); expect(guest.lobby.status).toBe('failed'); expect(guest.lobby.error).toContain('Bitte deinen Gastgeber'); expect(guest.lobby.note).toBeNull(); const n = net.sockets; expect(n).toBeLessThan(70); await wait(60_000); expect(net.sockets).toBe(n);
  });
  it('zählt Zeit nicht mit, in der die Seite des Gasts selbst angehalten war', async () => {
    const guest = makeCoop('Gast'); void guest.join('ABCDEF'); await wait(1000); clearInterval(guest.timer); await wait(600_000); const at = guest.beatAt; guest.startTimer(); guest.beatAt = at; await wait(5000); expect(guest.lobby.status).toBe('connecting'); expect(guest.seek).toBeGreaterThan(170_000); guest.leave();
  });
  it('wählt nach dem Verlassen und nach einer Ablehnung nicht weiter', async () => {
    const a = makeCoop('Gast'); void a.join('ABCDEF'); await wait(4000); a.leave(); const n = net.sockets; await wait(60_000); expect(net.sockets).toBe(n); expect(a.lobby.status).toBe('offline');
    const { code } = await duo(), x = makeCoop('Fremd'); joinFromElsewhere(x, code); await wait(1000); expect(x.lobby.status).toBe('failed'); expect(x.lobby.error).toContain('vollständig'); const m = net.sockets; await wait(60_000); expect(net.sockets).toBe(m);
  });
  it('nennt einen fehlenden Netzweg beim Namen und gibt nach wenigen Versuchen auf', async () => {
    const { host, code } = await open(); net.link = false; const guest = makeCoop('Gast'); void guest.join(code); await wait(2000); expect(guest.lobby.note).toContain('Direktverbindung'); await wait(60_000); expect(guest.lobby.status).toBe('failed'); expect(guest.lobby.error).toContain('Hotspot'); expect(guest.lobby.error).not.toContain('TURN'); expect(host.lobby.status).toBe('waiting');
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
    const { host, guest } = await start(), old = host.lobby.manual.offer; net.link = false; void host.acceptManual(guest.lobby.manual.answer); await wait(1000); expect(host.lobby.status).toBe('connecting'); await wait(76_000);
    expect(host.lobby.status).toBe('failed'); expect(host.lobby.error).toContain('Hotspot'); expect(host.lobby.manual.offer).not.toBe(old); expect(host.lobby.manual.offer).not.toBe('');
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
  it('hält beim Gast den Weg durch den Router offen, bis der Host die Antwort einfügt', async () => {
    net.nat = true; const { host, guest } = await start(); await wait(300_000); expect(net.pcs[1]!.connectionState).toBe('failed'); void host.acceptManual(guest.lobby.manual.answer); await wait(500); expect([host.lobby.status, guest.lobby.status]).toEqual(['connected', 'connected']);
    const n = net.pcs[1]!.cands.length; expect(n).toBeGreaterThan(10); net.pcs[1]!.state('connected'); await wait(30_000); expect(net.pcs[1]!.cands.length).toBe(n);
  });
  it('trifft einen Gast, der beim Einfügen noch im Messenger war', async () => {
    net.nat = true; const { host, guest } = await start(), pc = net.pcs[1]!; clearInterval(guest.pendingT.get('manual').nudgeT); await wait(60_000); void host.acceptManual(guest.lobby.manual.answer); await wait(40_000); expect(host.lobby.status).toBe('connecting');
    await pc.addIceCandidate({ candidate: renewed('candidate:1 1 udp 9 203.0.113.0 4000 typ srflx', 1) }); await wait(500); expect([host.lobby.status, guest.lobby.status]).toEqual(['connected', 'connected']);
  });
  it('erkennt den eigenen Einladungstext im Antwortfeld und lässt die Einladung gültig', async () => {
    const { host, guest } = await start(), own = host.lobby.manual.offer; await host.acceptManual(own); expect(host.lobby.status).toBe('waiting'); expect(host.lobby.error).toContain('dein eigener Einladungstext'); expect(net.pcs[0]!.remoteDescription).toBeNull(); expect(host.lobby.manual.offer).toBe(own);
    void host.acceptManual(guest.lobby.manual.answer); await wait(500); expect(host.lobby.status).toBe('connected');
  });
  it('lehnt die Antwort auf eine ältere Einladung ab, ohne die neue zu verbrauchen', async () => {
    const a = await start(), old = a.guest.lobby.manual.answer; void a.host.hostManual(); await wait(50); await a.host.acceptManual(old); expect(a.host.lobby.status).toBe('waiting'); expect(a.host.lobby.error).toContain('älteren Einladung');
    void a.guest.joinManual(a.host.lobby.manual.offer); await wait(50); void a.host.acceptManual(`${old}\n${a.guest.lobby.manual.answer}`); await wait(500); expect(a.host.lobby.status).toBe('connected');
  });
  it('sagt dem Gast, dass er einen Antworttext eingefügt hat', async () => { const { guest } = await start(), b = makeCoop('B'); void b.joinManual(guest.lobby.manual.answer); await wait(50); expect(b.lobby.status).toBe('failed'); expect(b.lobby.error).toContain('Antworttext'); void b.joinManual('Hallo'); await wait(50); expect(b.lobby.error).toContain('ungültig'); });
  it('liest den Text aus Zitat, Kopfzeile, Umbruch und mehreren Nachrichten heraus', () => {
    const sdp = 'v=0\r\na=candidate:1 1 udp 2122260223 192.168.0.4 5000 typ host\r\n'.repeat(6), offer = writeSlip({ type: 'offer', sdp }, 'i1'), answer = writeSlip({ type: 'answer', sdp }, 'i1'), other = writeSlip({ type: 'answer', sdp }, 'i2');
    for (const t of [answer, ` ${answer}\u00a0\n`, `> ${answer}`, `\u200b${answer}\u200e`, `[22.12.26, 10:15:03] Kim: ${answer}`, answer.replace(/(.{76})/g, '$1\n> '), `[10:14] Ich: ${offer}\n[10:15] Kim: Hier!\n[10:16] Kim: ${answer}\nGesendet von meinem iPhone`]) expect(readSlip(t, 'answer', 'i1')).toEqual({ type: 'answer', sdp, id: 'i1' });
    expect(readSlip(`${answer} ${other}`, 'answer', 'i1')!.id).toBe('i1'); expect(readSlip(`${offer}`, 'answer')!.type).toBe('offer'); for (const t of ['', 'Hallo', btoa('{"v":1,"type":"answer","sdp":"x"}'), btoa(JSON.stringify({ v: 2, type: 'rollback', sdp }))]) expect(readSlip(t, 'answer')).toBeNull();
  });
  it('fragt beim Kopiertext zwei Anbieter nach der öffentlichen Adresse', async () => { await start(); for (const p of net.pcs) expect(p.cfg!.iceServers!.flatMap((s) => s.urls).length).toBe(2); });
  it('warnt, wenn keine öffentliche Adresse im Text steht', async () => {
    const { host, guest } = await start(); expect(host.lobby.note).toContain('WLAN'); expect(guest.lobby.note).toContain('WLAN'); net.nat = true; const b = await start(); expect([b.host.lobby.note, b.guest.lobby.note]).toEqual([null, null]);
    const c = (ip: string, typ = 'host') => hasPublicAddress(`v=0\r\na=candidate:1 1 udp 1 ${ip} 5000 typ ${typ}\r\n`); expect(['192.168.1.2', '10.0.0.1', '172.20.1.1', '100.64.0.9', 'ab12.local', 'fe80::1', 'fd00::1'].some((ip) => c(ip))).toBe(false); expect(['8.8.4.4', '2a02:1::5'].every((ip) => c(ip))).toBe(true); expect(c('8.8.4.4', 'srflx')).toBe(true);
  });
  it('schließt bei einer kurzen Pause nicht, sondern knüpft wieder an', async () => {
    const { host, guest } = await start(); void host.acceptManual(guest.lobby.manual.answer); await wait(500); host.bind(hub()); await wait(200); const t = host.t; clearInterval(guest.timer); await wait(9000);
    expect(host.lobby.status).toBe('reconnecting'); expect(host.log.join()).not.toContain('Wiederverbindung läuft'); expect(host.link.connected).toBe(false); expect(t.open).toBe(true); t.pc.state('failed'); await wait(30_000); expect(t.open).toBe(true);
    guest.startTimer(); await wait(2500); expect([host.lobby.status, guest.lobby.status]).toEqual(['connected', 'connected']); expect(host.t).toBe(t); expect(host.link.connected && host.link.entered).toBe(true); expect(guest.started.length).toBe(1);
  });
  it('hält nach der eigenen Pause nicht die Gegenseite für verschwunden', async () => {
    const { host, guest } = await start(); void host.acceptManual(guest.lobby.manual.answer); await wait(500); const r = guest.t.r, m = r.onmessage; clearInterval(guest.timer); r.onmessage = null; await wait(90); host.lastHeard += 1e9; await wait(65_000); r.onmessage = m; guest.heartbeat(); expect(guest.t?.open).toBe(true); expect(guest.lobby.status).toBe('connected'); guest.leave(); host.leave();
  });
  it('endet nach einer Minute Stille auf beiden Seiten mit ehrlicher Meldung', async () => {
    const { host, guest } = await start(); void host.acceptManual(guest.lobby.manual.answer); await wait(500); host.bind(hub()); await wait(200); clearInterval(guest.timer); await wait(62_000); expect(host.hasPartner).toBe(false); expect(host.log.join()).toContain('neuen Einladungstext'); expect(host.log).toContain('partnerGone true');
    expect(guest.lobby.status).toBe('failed'); expect(guest.lobby.error).toContain('Kopiertext'); expect(guest.log).toContain('partnerGone true'); expect([...host.log, ...guest.log].join()).not.toContain('Wiederverbindung läuft');
  });
});
