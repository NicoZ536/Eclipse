import { describe, expect, it } from 'vitest';
import { LIMITS, ROOM_PROTOCOL } from '../src/contracts/net';
import type { Transport } from '../src/net/transport';
import { Wire } from './wire';
import { settle, world, type P } from './social.rig';

const control = (p: P, pong: boolean) => (p.far as Transport).onControl?.(pong), raw = (w: ReturnType<typeof world>, p: P) => { const [far, near] = Wire.pair(), got: { t: string; code?: string; reason?: string }[] = []; near.onReliable = (x) => got.push(JSON.parse(x)); w.rooms.accept(far, { id: String(p.num), publicId: p.publicId, name: p.name, session: p.session }); return { near, got }; };
const spy = (w: ReturnType<typeof world>) => { const r = w.rooms as unknown as { backend: { hero(...a: unknown[]): Promise<unknown> } }, old = r.backend.hero.bind(r.backend); const s = { n: 0 }; r.backend.hero = (...a) => { s.n++; return old(...a); }; return s; };

describe('Leitung: Anmeldung', () => {
  it('nennt bei der Begrüßung seine Uhr, damit Fristen auch auf falsch gehenden Geräten stimmen', async () => { const w = world(), a = await w.visitor('A'); expect(a.last('welcome')!.now).toBe(w.date()); });
  it('begrüßt, schickt Freunde und Gruppe, und weist alte Fassungen verständlich ab', async () => {
    const w = world({ build: 'neu' }), a = await w.account('A'); await a.connect(ROOM_PROTOCOL, 'alt'); expect(a.last('refuse')).toMatchObject({ code: 'outdated' }); expect(a.closed).toBe(true); await a.connect(ROOM_PROTOCOL - 1, 'neu'); expect(a.last('refuse')!.code).toBe('outdated'); await a.connect(ROOM_PROTOCOL, 'neu'); expect(a.msgs.map((m) => m.t)).toEqual(['welcome', 'social', 'party']); expect(a.last('welcome')).toMatchObject({ accountId: a.id, build: 'neu', seated: false }); expect(a.party).toBeNull();
  });
  it('trennt Unangemeldete, Schweigende und Überzählige', async () => {
    const w = world(), a = await w.player('A'), x = raw(w, a); x.near.sendReliable('{"t":"friend"}'); expect(x.near.open).toBe(false); const l = Array.from({ length: 12 }, () => raw(w, a).near); expect(l.filter((n) => n.open)).toEqual(l.slice(-2)); expect(a.closed).toBe(false); await w.run(6); expect(l.some((n) => n.open)).toBe(false); expect(a.closed).toBe(false);
  });
  it('trennt genau die abgemeldete Anmeldung', async () => { const w = world(), a = await w.player('A'), b = await w.player('B'); w.rooms.dismiss(new Set([a.session])); expect(a.closed).toBe(true); expect(a.last('refuse')!.code).toBe('unauthorized'); expect(b.closed).toBe(false); });
  it('lässt niemanden ohne Kenntnis der Blockierten mitreden: Scheitert die Datenbank, endet die Leitung', async () => { const w = world(), a = await w.account('A'), old = w.helper.socialLoad, s = (w.rooms.society as unknown as { d: { store: Record<string, unknown> } }).d; const store = s.store; s.store = new Proxy(store, { get: (t, k) => (k === 'socialLoad' ? async () => { throw new Error('weg'); } : (t as never)[k]) }); void old; await a.connect(); expect(a.last('refuse')!.code).toBe('internal'); expect(a.closed).toBe(true); s.store = store; await a.connect(); expect(a.state.friends).toEqual([]); expect(w.errors.length).toBe(1); });
});
describe('Leitung: Angriffe', () => {
  it('trennt bei überlangen und zu vielen Nachrichten, verwirft Unsinn und nennt den Grund', async () => {
    const w = world(), a = await w.player('A'); a.wire!.sendReliable('kein json'); a.wire!.sendReliable('{"t":'); expect(a.closed).toBe(false); a.wire!.sendReliable('x'.repeat(LIMITS.textBytes + 1)); expect(a.closed).toBe(true); await a.connect(); for (let i = 0; i < LIMITS.textRate * 3 && !a.closed; i++) a.send({ t: 'ping', at: 1 }); expect(a.closed).toBe(true); expect(a.last('refuse')!.code).toBe('too_fast'); expect(w.errors).toEqual([]);
  });
  it('antwortet auf krumme Pings mit Zahlen', async () => { const w = world(), a = await w.player('A'); await a.say({ t: 'ping', at: { valueOf: 1 } }); a.wire!.sendReliable(`{"t":"ping","at":${'['.repeat(3900)}${']'.repeat(3900)}}`); expect(a.all('pong').map((m) => m.at)).toEqual([0, 0]); });
  it('sperrt nach einer Paketflut kurz, auch vor der Anmeldung; andere merken nichts', async () => {
    const w = world(), a = await w.player('A'), b = await w.player('B'); for (let i = 0; i < 1000; i++) a.wire!.sendFast(new Uint8Array(9)); expect(a.closed).toBe(true); expect(a.last('refuse')!.code).toBe('too_fast'); await a.connect(); expect(a.closed).toBe(true); expect(b.closed).toBe(false); await w.run(31); await a.connect(); expect(a.closed).toBe(false); a.wire!.sendFast(new Uint8Array(LIMITS.inputBytes + 1)); expect(a.closed).toBe(true);
    const c = await w.account('C'), x = raw(w, c).near; for (let i = 0; i < 1000; i++) x.sendFast(new Uint8Array(9)); expect(x.open).toBe(false); for (let i = 0; i < 100; i++) control(b, false); expect(b.closed).toBe(true);
  });
  it('trennt nur den Absender, wenn die Mission an seiner Nachricht scheitert', async () => { const w = world(), a = await w.visitor('A'), b = await w.visitor('B'); await a.bring(b); await a.say({ t: 'embark', region: 'woods', difficulty: 'wanderer' }); await b.say({ t: 'embark.answer', yes: true }); w.missions.list[0]!.input = () => { throw new Error('kaputt'); }; a.wire!.sendFast(new Uint8Array(20)); expect(a.closed).toBe(true); expect(b.closed).toBe(false); expect(w.errors.length).toBe(1); });
  it('hält die Fristen am Laufen, auch wenn die Mission dabei scheitert', async () => { const w = world(), a = await w.visitor('A'), b = await w.visitor('B'); w.missions.care = () => { throw new Error('kaputt'); }; await a.say({ t: 'invite', id: b.id }); await w.run(61); expect(b.last('invite.gone')).toBeDefined(); });
  it('prüft den Stand nur für den neuesten Wunsch und nicht öfter als nötig', async () => {
    const w = world(), a = await w.player('A'), s = spy(w), wish = (rev: number, id = a.characterId) => a.send({ t: 'hero', characterId: id, companion: 'c_healer', rev }); await a.menu(); expect(s.n).toBe(1); await a.menu(); wish(1); await settle(); expect(s.n).toBe(1); for (let i = 0; i < 20; i++) wish(1, `fremd${i}`); await settle(); expect(s.n).toBe(2); expect(a.last('refuse')!.code).toBe('no_character'); for (let i = 0; i < 12; i++) { wish(1, `x${i}`); await settle(); } expect(s.n).toBe(5); await w.run(2.5); expect(s.n).toBeLessThanOrEqual(6); expect(a.closed).toBe(false);
    a.clear(); await w.run(10); wish(99); await settle(); expect(a.last('refuse')!.code).toBe('no_save'); // so weit ist das Konto noch nicht
  });
  it('bremst häufiges Betreten und Verlassen der Zuflucht', async () => { const w = world(), a = await w.visitor('A'), b = await w.player('B'); await b.menu(); a.clear(); for (let i = 0; i < 20; i++) { await b.hub(); await b.menu(); } expect(a.all('hub.in').length).toBeLessThanOrEqual(6); await w.run(3); expect(b.closed).toBe(false); });
});
describe('Leitung: Stille und Rückstau', () => {
  it('hält niemanden für fort, dessen Browser noch antwortet, und trennt erst, wenn auch das ausbleibt', async () => {
    const w = world(), a = await w.visitor('A'), b = await w.visitor('B'); await a.bring(b); b.silent = true; for (let i = 0; i < 6; i++) { control(b, true); await w.run(20); } expect(a.party!.members[1]!.online).toBe(true); expect(b.closed).toBe(false); control(b, true); await w.run(LIMITS.silenceLobby + 1); expect(a.party!.members[1]!.online).toBe(false); expect(b.closed).toBe(false); control(b, true); await settle(); expect(a.party!.members[1]!.online).toBe(true);
    await w.run(LIMITS.dead + 1); expect(b.closed).toBe(true); expect(w.errors).toEqual([]);
  }, 30_000);
  it('trennt, wer nichts mehr abnimmt; der Platz bleibt', async () => { const w = world(), a = await w.visitor('A'), b = await w.visitor('B'); await a.bring(b); b.far!.backlog = 100_000; await w.run(9); expect(b.closed).toBe(false); await w.run(3); expect(b.closed).toBe(true); expect(a.party!.members.length).toBe(2); await b.connect(); b.far!.backlog = 2_000_000; await w.run(0.5); expect(b.closed).toBe(true); });
  it('nimmt bei Last Schnappschüsse zurück und danach wieder zu', async () => { const w = world(); await w.run(1); expect(w.missions.every).toBe(3); w.load.value = 0.95; await w.run(2); expect(w.missions.every).toBe(6); w.load.value = 0.3; await w.run(1); expect(w.missions.every).toBe(3); });
});
describe('Leitung: Erneuerung', () => {
  it('kündigt an, wartet auf laufende Missionen und lässt den Rest weitergehen', async () => {
    const w = world(), a = await w.visitor('A'), b = await w.visitor('B'); await a.bring(b); await a.say({ t: 'embark', region: 'woods', difficulty: 'wanderer' }); await b.say({ t: 'embark.answer', yes: true }); let done = false; void w.rooms.drain().then(() => { done = true; }); await settle(); expect(a.last('draining')).toEqual({ t: 'draining', v: true }); expect(done).toBe(false); await a.say({ t: 'chat', ch: 'party', text: 'gleich vorbei' }); expect(b.lines.length).toBe(1); w.missions.list[0]!.end(); await settle(); expect(done).toBe(true); await w.rooms.halt(); await a.say({ t: 'chat', ch: 'party', text: 'zu spät' }); expect(b.lines.length).toBe(1); w.rooms.close(); expect(a.closed && b.closed).toBe(true); expect(w.errors).toEqual([]);
  });
  it('versucht es nach einem Fehler beim Ablegen erneut', async () => { let n = 0; const w = world({ save: async () => { if (++n < 3) throw new Error('voll'); } }), a = await w.visitor('A'), b = await w.visitor('B'); await a.bring(b); n = 0; await w.run(12); expect(n).toBe(3); });
});
