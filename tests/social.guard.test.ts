/** Absicherung des Zusammenspiels: Fälle, in denen einer den anderen schaden oder der Dienst aus dem Tritt kommen konnte. */
import { describe, expect, it, vi } from 'vitest';
import { SOCIAL, type Handover } from '../src/contracts/social';
import { World } from '../src/sim/World';
import { giveHandover } from '../src/sim/world/handover';
import { MissionList } from '../server/rooms/Expeditions';
import { heroOf } from '../server/rooms/hero';
import { createJobs, type Helper } from '../server/worker/jobs';
import { EVIDENCE_MS } from '../server/worker/social';
import { envelope, profile } from './server.kit';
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
    const s = serve(), { l: [a], m } = await s.party('guardian'), b = await s.player('shade'), c = await s.player('arcanist'); let n = 0; for (let k = 0; k < 40; k++) { if (!m.seatOf(b.account.id)) m.join(b.who(), a!.account.id); await s.run(0.5); if (m.seatOf(b.account.id)) { n++; m.leave(b.account.id); } } expect(n).toBeGreaterThanOrEqual(5); expect(n).toBeLessThanOrEqual(7); const told = b.all('notice').filter((m) => m.text.includes('15 Sekunden')).length; expect(told).toBeGreaterThan(0); expect(told).toBeLessThanOrEqual(3);
    m.join(b.who(), a!.account.id); m.join(c.who(), a!.account.id); await s.run(1); expect(m.seatOf(c.account.id)).toBeTruthy(); await s.run(15); expect(m.seatOf(b.account.id)).toBeTruthy();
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

describe('Blockiert', () => {
  it('kommt auch in gemeinsamer Gruppe und Mission nichts an, in keine Richtung, und niemand merkt es', async () => {
    const w = world(), a = await w.visitor('A'), b = await w.visitor('B'), c = await w.visitor('C'); await a.say({ t: 'friend', do: 'block', id: b.id }); await c.bring(a); await c.bring(b); expect(c.party!.members.length).toBe(3);
    /** alles, womit x den anderen erreichen könnte; Antworten an x */ const pester = async (x: P, o: P, n: string) => { x.clear(); o.clear(); for (const ch of ['party', 'near']) { await x.say({ t: 'chat', ch, text: `${n} ${ch}` }); await x.say({ t: 'quick', ch, id: 'hello' }); } await x.say({ t: 'invite', id: o.id }); await x.say({ t: 'friend', do: 'ask', id: o.id }); await x.say({ t: 'friend', do: 'ask', name: o.name }); await w.run(12); return x.all('sorry').map((m) => (m as { code: string }).code); };
    const quiet = (o: P) => { expect(o.lines).toEqual([]); expect(o.all('invited')).toEqual([]); expect(o.all('notice')).toEqual([]); expect(o.all('social').every((m) => !m.state.incoming.length)).toBe(true); };
    const told = await pester(b, a, 'Gruppe'); quiet(a); expect(c.lines.length).toBe(4); expect(told).not.toContain('blocked'); await pester(a, b, 'zurück'); quiet(b);
    await c.say({ t: 'embark', region: 'woods', difficulty: 'wanderer' }); for (const p of [a, b]) await p.say({ t: 'embark.answer', yes: true }); expect(w.missions.list[0]!.members.length).toBe(3); c.clear();
    await pester(b, a, 'Mission'); quiet(a); expect(c.lines.length).toBe(4); await pester(a, b, 'Mission zurück'); quiet(b); expect(w.errors).toEqual([]);
  });
  it('und wieder da nach einer Erneuerung: Die Gruppe steht, sie erreichen einander weiter nicht', async () => {
    const w = world(), a = await w.visitor('A'), b = await w.visitor('B'), c = await w.visitor('C'); await a.say({ t: 'friend', do: 'block', id: b.id }); await c.bring(a); await c.bring(b); const kept = w.rooms.dump(); await w.rooms.halt(); w.rooms.close();
    const n = world({}, { helper: w.helper, clock: w.clock }); await n.rooms.restore(kept.map((k) => k.data)); const x = n.again(a), y = n.again(b), z = n.again(c); await y.connect(); await z.connect(); await y.say({ t: 'chat', ch: 'party', text: 'noch da?' }); expect(z.lines.length).toBe(1); await x.connect(); await x.hub(); await y.hub(); x.clear(); await y.say({ t: 'chat', ch: 'party', text: 'und jetzt?' }); await y.say({ t: 'invite', id: x.id }); expect(z.lines.length).toBe(2); expect(x.party ?? x.person!.party).toBeTruthy(); expect([x.lines, x.all('invited')]).toEqual([[], []]);
  });
});

describe('Anfragen', () => {
  const ids = async (w: ReturnType<typeof world>, n: number, at: string) => { const l: { num: number; id: string }[] = []; for (let i = 0; i < n; i++) { const num = await w.helper.create(`${at}${i}`, 'h', 'c'); l.push({ num, id: (await w.helper.login(num, 'h', `${at}t${num}`, 'T')).id }); } return l; };
  it('Fremde belegen die Plätze nicht auf Dauer: Die älteste weicht, Unbeantwortetes verfällt, je Absender bleibt es bei einer', async () => {
    const w = world(), a = await w.player('A'), h = w.helper, l = await ids(w, SOCIAL.requests + 2, 'Fremd'), names = async () => (await h.socialLoad(a.num)).incoming.map((o) => o.name);
    for (const x of l.slice(0, SOCIAL.requests)) { w.clock.t += 1000; expect((await h.friendAsk(x.num, { id: a.id })).ok).toBe(true); expect(await h.friendAsk(x.num, { id: a.id })).toEqual({ ok: false, code: 'already' }); } expect((await names()).length).toBe(SOCIAL.requests);
    const b = await w.player('B'); w.clock.t += 1000; await b.say({ t: 'friend', do: 'ask', id: a.id }); expect((await names()).length).toBe(SOCIAL.requests); expect(await names()).toContain('B'); expect(await names()).not.toContain('Fremd0'); await w.run(1.5); expect(a.state.incoming.some((o) => o.name === 'B')).toBe(true);
    // Wen A blockiert hat, der verdrängt niemanden, den A sieht
    const mean = l.at(-1)!; await h.friendBlock(a.num, mean.id, true); const before = await names(); expect((await h.friendAsk(mean.num, { id: a.id })).ok).toBe(true); expect(await names()).toEqual(before);
    w.clock.t += SOCIAL.requestDays * 864e5; expect(await names()).toEqual([]); expect((await h.socialLoad(b.num)).outgoing).toEqual([]); expect((await h.friendAsk(b.num, { id: a.id })).ok).toBe(true); await h.sweep(); expect(await names()).toEqual(['B']); expect((await h.socialLoad(mean.num)).outgoing).toEqual([]);
    await h.friendAnswer(a.num, b.id, true); w.clock.t += 400 * 864e5; await h.sweep(); expect((await h.socialLoad(a.num)).friends.map((f) => f.name)).toEqual(['B']);
  });
});

describe('Abrechnungen', () => {
  const T = 1_800_000_000_000, DAY = 864e5, share = { run: { time: 60, cleared: [1], secrets: 0, bossDown: false }, loot: { xp: 50, resources: { gold: 7 }, items: [], kills: 1, damage: 1, healing: 0, downs: 0 }, story: [], outcome: 'left' as const };
  it('verschwinden ungesehen nach 90 Tagen, die Beute bleibt; Offenes und Übernommenes bleibt bekannt', async () => {
    let t = T; const j = createJobs({ db: ':memory:', backups: '/nicht/da', backupDays: 1, now: () => t }), p = profile('Mira'), c = p.activeCharacter!, id = j.create('Mira', 'h', 'r'); j.savePut(id, 0, 'client', new TextEncoder().encode(envelope(p)), 'T'); const gold = () => j.profile(id).profile.resources.gold, had = gold(), open = (run: string) => j.runOpen({ id: run, region: 'woods', difficulty: 'wanderer', seed: 1, players: [{ accountId: id, characterId: c }] });
    for (const run of ['m1', 's-alt', 'offen']) open(run); for (const run of ['m1', 's-alt']) j.runBook(run, id, share); const now = gold(); expect(now).toBeGreaterThan(had); const ids = () => j.runUnseen(id).map((r) => r.runId).sort();
    t = T + 89 * DAY; open('m2'); j.runBook('m2', id, share); const all = gold(); j.sweep(); expect(ids()).toEqual(['m1', 'm2', 's-alt']);
    t = T + 90 * DAY; j.sweep(); expect(ids()).toEqual(['m2']); expect(j.info(id).unseenRuns).toBe(1); expect(['m1', 'm2', 's-alt', 'offen'].map((r) => j.runKnown(r, id))).toEqual([false, true, true, true]); expect(gold()).toBe(all);
    t = T + 400 * DAY; j.sweep(); expect(ids()).toEqual([]); expect(['m2', 's-alt', 'offen'].map((r) => j.runKnown(r, id))).toEqual([false, true, true]); expect(() => j.runAdopt({ id: 's-alt', region: 'woods', difficulty: 'wanderer', seed: 1, players: [{ accountId: id, characterId: c }] }, { accountId: id, openRun: 'x', share })).toThrow(); expect(gold()).toBe(all); await j.close();
  });
});

describe('Melden', () => {
  it('Blockieren oder Trennen, gleich von wem, nimmt der Meldung nicht die Belege; zu sehen ist der Verlauf nicht mehr', async () => {
    const w = world(), h = w.helper, lines = async () => (await h.reports())[0]!.lines.map((l) => l.text);
    for (const [i, end] of ([(a: P, b: P) => a.say({ t: 'friend', do: 'block', id: b.id }), (a: P, b: P) => b.say({ t: 'friend', do: 'block', id: a.id }), (a: P, b: P) => b.say({ t: 'friend', do: 'remove', id: a.id })] as const).entries()) {
      const a = await w.player(`A${i}`), b = await w.player(`B${i}`); await a.befriend(b); await a.say({ t: 'chat', ch: 'friend', to: b.id, text: 'lass das' }); await b.say({ t: 'chat', ch: 'friend', to: a.id, text: `du Wicht ${i}` }); await end(a, b); await a.say({ t: 'chat.history', peer: b.id }); expect(a.sorry).toBe('not_found');
      await a.say({ t: 'report', id: b.id, reason: 'insult' }); expect(await lines()).toEqual([`du Wicht ${i}`]); if (i !== 0) continue;
      await a.say({ t: 'friend', do: 'unblock', id: b.id }); w.clock.t += 700_000; await a.befriend(b); expect((await h.dmHistory(a.num, b.id))!.lines).toEqual([]); await w.run(1);
      w.clock.t += EVIDENCE_MS; await a.connect(); await a.say({ t: 'report', id: b.id, reason: 'insult' }); expect((await h.reports()).length).toBe(2); expect(await lines()).toEqual([]);
    }
  });
  it('eine Meldung behält ihre Belege, auch wenn der Gemeldete gleich danach verschwindet', async () => {
    const w = world(), a = await w.visitor('A'), b = await w.visitor('B'); await b.say({ t: 'chat', ch: 'near', text: 'du Wicht' }); await b.drop(); await w.run(20); expect(w.rooms.society.people.public(b.id)).toBeNull();
    await a.say({ t: 'report', id: b.id, reason: 'insult' }); expect((await w.helper.reports())[0]!.lines.map((l) => l.text)).toEqual(['du Wicht']);
  });
});
