/** Absicherung des Zusammenspiels: Fälle, in denen einer den anderen schaden oder der Dienst aus dem Tritt kommen konnte. */
import { describe, expect, it, vi } from 'vitest';
import type { Handover } from '../src/contracts/social';
import { World } from '../src/sim/World';
import { giveHandover } from '../src/sim/world/handover';
import { MissionList } from '../server/rooms/Expeditions';
import { heroOf } from '../server/rooms/hero';
import type { Helper } from '../server/worker/jobs';
import { profile } from './server.kit';
import { serve } from './expeditions.rig';
import { settle, world, type P } from './social.rig';

const joining = (p: P) => p.party?.members.filter((m) => m.joining).map((m) => m.name) ?? null;

describe('Gruppe', () => {
  it('wer nach einem Link in eine andere Gruppe ging, wird aus ihr nicht mehr herausgerissen', async () => {
    const w = world(), [a, b, c] = [await w.player('A'), await w.visitor('B'), await w.visitor('C')]; await a.say({ t: 'invite.link' }); const code = new URL(a.last('invite.link')!.url).searchParams.get('mit')!; await a.drop();
    await b.say({ t: 'invite.use', code }); expect(b.sorry).toBe('offline'); await b.bring(c); expect(b.party!.members.map((m) => m.name)).toEqual(['B', 'C']); await a.connect(); expect(b.party!.members.map((m) => m.name)).toEqual(['B', 'C']); expect(a.party).toBeNull();
  });
  it('geht der Besuchte nach einer gescheiterten Übergabe, wartet niemand mehr auf ihn', async () => {
    const w = world(), [a, b, c] = [await w.visitor('A'), await w.visitor('B'), await w.visitor('C')]; await a.bring(b); await a.bring(c); await a.solo(); await b.say({ t: 'join', v: true }); expect(joining(c)).toEqual(['B']); w.parties.failed(a.last('handover')!.ticket); await a.say({ t: 'party.leave' }); await settle(); expect(joining(c)).toEqual([]);
  });
  it('wer während des Aufbruchs die Gruppe wechselt, steht nie in zwei Missionen', async () => {
    let list!: MissionList, go = () => {}, hold: Promise<void> | null = null; const inner = world().helper, helper = new Proxy(inner, { get: (t, k) => (k === 'then' ? undefined : k === 'map' ? async (...x: Parameters<Helper['map']>) => { await hold; return inner.map(...x); } : Reflect.get(t, k)) });
    const w = world({ perAddress: 4 }, { helper, missions: (env) => (list = new MissionList(env)) }), l: P[] = []; for (const n of ['A', 'B', 'C', 'D']) l.push(await w.visitor(n)); const [a, b, c, d] = l as [P, P, P, P]; const embark = { t: 'embark', region: 'woods', difficulty: 'wanderer' };
    const enter = () => { for (const p of l) { const s = p.last('start'); if (s) p.send({ t: 'entered', session: s.session }); } }; await c.bring(d); await c.say(embark); await d.say({ t: 'embark.answer', yes: true }); await settle(); expect(list.count).toBe(1); for (const x of list.worlds()) x.mem.spawned = Object.fromEntries(x.map.rooms.map((r) => [r.id, true])); for (let i = 0; i < 30; i++) list.step(); enter(); await settle();
    hold = new Promise((ok) => { go = ok; }); await a.bring(b); await a.say(embark); await b.say({ t: 'embark.answer', yes: true }); await c.say({ t: 'invite.link' }); await b.say({ t: 'invite.use', code: new URL(c.last('invite.link')!.url).searchParams.get('mit') }); expect(b.party!.members.map((m) => m.name)).toContain('C'); for (let k = 0; k < 6; k++) { list.step(); enter(); await w.run(0.5); } go(); hold = null; for (let k = 0; k < 6; k++) { list.step(); enter(); await w.run(0.5); }
    const at = [...list.list].filter((m) => m.seatOf(String(b.num))); expect(at.map((m) => m.members.length)).toEqual([3]); expect(b.person!.mission).toBe(at[0]); expect([...list.list][0]).toBe(at[0]); expect(w.errors).toEqual([]);
  });
});

describe('Fehler', () => {
  it('beim Trennen und in den Fristen treffen nur eine Leitung, nie den Dienst', async () => {
    const w = world(), a = await w.visitor('A'), b = await w.visitor('B'), c = await w.visitor('C'); await a.bring(b); await a.say({ t: 'embark', region: 'woods', difficulty: 'wanderer' }); await b.say({ t: 'embark.answer', yes: true }); const e = w.missions.list[0]!; e.lost = () => { throw new Error('kaputt'); };
    await b.drop(); expect(w.errors.length).toBe(1); a.silent = true; await w.run(12); expect(w.errors.length).toBeGreaterThan(1); expect(c.closed).toBe(false); await c.say({ t: 'chat', ch: 'near', text: 'noch da' }); expect(c.lines.map((l) => l.text)).toEqual(['noch da']);
  });
});

describe('Mission', () => {
  it('ein Wartender, dessen Eintrag nicht gelingt, hält die anderen nicht auf', async () => {
    const s = serve(), { l: [a], m } = await s.party('guardian'), b = await s.player('shade'), c = await s.player('arcanist'), open = s.backend.openRun.bind(s.backend); s.backend.openRun = async (r) => { if (r.players[0]!.accountId === b.account.id) throw new Error('Diesen Wanderer gibt es nicht mehr'); return open(r); };
    m.join(b.who(), a!.account.id); m.join(c.who(), a!.account.id); await s.run(3); expect(c.last('start')).toBeDefined(); expect(b.last('start')).toBeUndefined(); s.backend.openRun = open; await s.run(6); expect(b.last('start')).toBeDefined();
  });
  it('wer immer wieder geht und kommt, wird langsamer; die anderen nicht', async () => {
    const s = serve(), { l: [a], m } = await s.party('guardian'), b = await s.player('shade'), c = await s.player('arcanist'); let n = 0; for (let k = 0; k < 40; k++) { if (!m.seatOf(b.account.id)) m.join(b.who(), a!.account.id); await s.run(0.5); if (m.seatOf(b.account.id)) { n++; m.leave(b.account.id); } } expect(n).toBeGreaterThanOrEqual(5); expect(n).toBeLessThanOrEqual(7);
    m.join(b.who(), a!.account.id); m.join(c.who(), a!.account.id); await s.run(1); expect(m.seatOf(c.account.id)).toBeTruthy(); expect(b.last('notice')!.text).toBe('Du warst schon oft in dieser Mission. In 15 Sekunden kannst du wieder dazu.'); await s.run(15); expect(m.seatOf(b.account.id)).toBeTruthy();
  });
  it('Namen von Wanderern sind auch in der Mission gesäubert', () => {
    const p = profile('Held', 'guardian'), c = p.characters[0]!, name = (n: string) => { c.name = n; const h = heroOf(p, c.id, 1); return typeof h === 'string' ? h : h.setup.name; }; expect(name('a\u202eb\nc\u0000d')).toBe('ab c d'); expect(name('Hurensohn')).toBe('*********'); expect(name('\u200b')).toBe('Wanderer'); expect(name('Mira')).toBe('Mira');
  });
});

describe('Mission, die beim Aufstellen scheitert', () => {
  it('gehört trotzdem dem Server: abgerechnet, bekannt, niemand steht mehr darin', async () => {
    const s = serve(), a = await s.player('guardian'), b = await s.player('shade'), w = new World({ regionId: 'woods', seed: 5, difficulty: 'wanderer', buildings: a.hero.base.buildings }), me = w.addPlayer(a.hero.setup), h = { v: 1, ticket: 't', characterId: a.characterId, rev: 0, openRun: 'r1', ...JSON.parse(JSON.stringify(giveHandover(w, me.id))) } as Handover;
    const spy = vi.spyOn(World.prototype, 'join').mockImplementation(() => { throw new Error('kaputt'); }), r = await s.list.adopt(a.who(), [b.who()], h); spy.mockRestore(); expect(typeof r).toBe('object'); await s.run(0.5); expect(await s.list.knows(a.account.id, 'r1')).toBeTruthy(); expect(a.unseen.length).toBe(1); expect([s.open, s.list.count, s.list.of(a.account.id)]).toEqual([0, 0, null]);
  });
});

describe('Melden', () => {
  it('eine Meldung behält ihre Belege, auch wenn der Gemeldete gleich danach verschwindet', async () => {
    const w = world(), a = await w.visitor('A'), b = await w.visitor('B'); await b.say({ t: 'chat', ch: 'near', text: 'du Wicht' }); await b.drop(); await w.run(20); expect(w.rooms.society.people.public(b.id)).toBeNull();
    await a.say({ t: 'report', id: b.id, reason: 'insult' }); expect((await w.helper.reports())[0]!.lines.map((l) => l.text)).toEqual(['du Wicht']);
  });
});
