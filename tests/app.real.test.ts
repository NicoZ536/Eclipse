import { describe, expect, it } from 'vitest';
import './app.kit';
import { real } from './app.real';

describe('Am echten Dienst', () => {
  it('zwei treffen sich in der Zuflucht, sehen sich laufen, befreunden sich, schreiben und spielen in einer Gruppe', async () => {
    const { w, run, l: [a, b] } = await real('Mira', 'Tarn'); expect([a.social.status, b.social.status]).toEqual(['online', 'online']); a.enterHub(); b.enterHub(); await run(1.5); expect([a.social.instance, a.social.visitors.length, b.social.visitors.length]).toEqual([1, 1, 1]);
    const me = a.session.world.actor(a.session.localId), you = b.session.world.actor(b.session.localId); let at = 0; const from = { x: you.x, z: you.z }, spot = b.session.world.freeSpot(me.x + 1.5, me.z, 0.6), way = Math.hypot(spot.x - from.x, spot.z - from.z); await run(way / 5 + 1.2, () => { at = Math.min(way, at + 5 / 60); you.x = from.x + ((spot.x - from.x) * at) / (way || 1); you.z = from.z + ((spot.z - from.z) * at) / (way || 1); });
    const seen = a.session.visitors[0]; expect(Math.hypot(seen.x - spot.x, seen.z - spot.z)).toBeLessThan(0.8); expect(a.social.nearby?.name).toBe('Tarn');
    a.social.addFriend({ id: b.acc.id }); await run(1.5); expect(b.social.state.incoming.map((p: any) => p.name)).toEqual(['Mira']); b.social.answerFriend(a.acc.id, true); await run(1.5); expect(a.social.state.friends.map((f: any) => [f.name, f.where, f.near])).toEqual([['Tarn', 'hub', true]]);
    a.social.say('near', 'Hallo Tarn'); b.social.quick('hello'); b.social.say('friend', 'nur für dich', a.acc.id); await run(0.6); expect(b.social.lines('near').map((x: any) => x.text || x.quick).sort()).toEqual(['Hallo Tarn', 'hello']); expect(a.social.lines('friend', b.acc.id).map((x: any) => x.text)).toEqual(['nur für dich']); expect(a.social.unread).toEqual({ near: 1, party: 0, friends: 1 }); a.social.markRead('friend', b.acc.id); await run(1.5); expect(a.social.unread.friends).toBe(0);
    a.social.invite(b.acc.id); await run(0.5); expect(b.social.invites.map((i: any) => i.from.name)).toEqual(['Mira']); const left = b.social.invites[0].until - b.social.now(); expect(left).toBeGreaterThan(50_000); expect(left).toBeLessThan(61_000); b.social.answerInvite(b.social.invites[0].id, true); await run(0.5); expect(a.social.party.members.map((m: any) => [m.name, m.tint])).toEqual([['Mira', 0], ['Tarn', 1]]); expect(a.session.visitors[0].tint).toBe(1); expect([a.sorries, b.sorries, w.errors]).toEqual([[], [], []]);
  });
  it('holt die Vorgeschichte seitenweise, vom Ältesten aus weiter', async () => {
    const { w, run, l: [a, b] } = await real('Mira', 'Tarn'); a.social.addFriend({ name: 'tarn' }); await run(0.5); b.social.answerFriend(a.acc.id, true); await run(1.5); for (let i = 0; i < 70; i++) { a.social.say('friend', `Zeile ${i}`, b.acc.id); await run(2.1); } expect(a.sorries).toEqual([]);
    b.social.forget(); b.line.stop(); b.line.start(); await run(1); b.social.history(a.acc.id); await run(1); const n = b.social.lines('friend', a.acc.id).length; expect(n).toBeGreaterThan(20); expect(n).toBeLessThan(70); b.social.history(a.acc.id); await run(1); if (b.social.lines('friend', a.acc.id).length < 70) { b.social.history(a.acc.id); await run(1); } expect(b.social.lines('friend', a.acc.id).map((x: any) => x.text)).toEqual(Array.from({ length: 70 }, (_, i) => `Zeile ${i}`)); expect(w.errors).toEqual([]);
  }, 60_000);
  it('ein Einladungslink führt zusammen; ein erfundener wird freundlich abgelehnt', async () => {
    const { run, l: [a, b] } = await real('Mira', 'Tarn'); const url = a.social.inviteLink(); await run(0.5); const code = new URL((await url)!).searchParams.get('mit')!; expect(code).toMatch(/^[A-Z2-9]{6}$/); b.social.useLink('ZZZZZZ'); await run(0.5); expect(b.sorries).toEqual(['expired']); b.social.useLink(code); await run(0.5); expect(b.social.party.members.map((m: any) => m.name)).toEqual(['Mira', 'Tarn']);
  });
  it('nennt nach dem Anmelden und nach jedem Wiederverbinden den Ort: auf dem Titelbild, in der Zuflucht und in einer Mission', async () => {
    const { w, run, l: [a, b] } = await real('Mira', 'Tarn'), place = (x: any) => x.sent.filter((m: any) => m.t === 'presence').at(-1), again = async () => { a.sent = []; a.wire.close(); await run(1.5); return place(a)?.where; }; expect(place(a).where).toBe('menu'); expect(await again()).toBe('menu'); a.enterHub(); await run(1); expect(await again()).toBe('hub'); expect(a.social.instance).toBe(1);
    a.startExpedition('woods', 'wanderer'); await run(1); expect(await again()).toBe('run'); a.quitToTitle(); await run(0.5); expect(place(a).where).toBe('menu');
    // Wer nach einem Abriss wieder da ist, wird beim Aufbruch gefragt
    a.enterHub(); b.enterHub(); await run(1); a.social.invite(b.acc.id); await run(0.5); b.social.answerInvite(b.social.invites[0].id, true); await run(0.5); b.wire.close(); await run(1.5); expect(a.startExpedition('woods', 'wanderer').ok).toBe(true); await run(0.5); expect(b.social.embark).toMatchObject({ name: 'Mira', region: 'woods' }); expect(a.departing?.region).toBe('woods'); b.social.answerEmbark(true); await run(1); expect(w.missions.opened.map((o) => [o.lead.account.name, o.others.map((x) => x.account.name)])).toEqual([['Mira', ['Tarn']]]); expect(w.errors).toEqual([]);
  });
  it('kommt niemand mit, geht es allein im Browser los', async () => {
    const { w, run, l: [a, b] } = await real('Mira', 'Tarn'); a.enterHub(); b.enterHub(); await run(1); a.social.invite(b.acc.id); await run(0.5); b.social.answerInvite(b.social.invites[0].id, true); await run(0.5); a.startExpedition('woods', 'wanderer'); await run(0.5); b.social.answerEmbark(false); await run(1); expect([a.session.role, a.session.state.run.phase, b.session.state.run.phase, w.missions.opened.length]).toEqual(['solo', 'active', 'hub', 0]); expect(a.social.party.members).toHaveLength(2);
    // … und wer es sich anders überlegt, wartet auf Ruhe; dann geht die Mission mit einem Ticket hinüber, und scheitert das, spielt man weiter
    a.session.world.mem.spawned = Object.fromEntries(a.session.world.map.rooms.map((r: any) => [r.id, true])); await run(0.5); b.social.joinRun(true); await run(3); expect(a.gave?.ticket).toBeTruthy(); expect(a.gave.openRun).toBe(a.session.runId); await run(2); expect([a.session.role, a.session.state.run.phase, a.paused]).toEqual(['solo', 'active', false]); expect(w.errors).toEqual([]);
  });
  it('siebzehn Spieler: der letzte bekommt eine eigene Instanz, und die verschwindet wieder', async () => {
    const { w, run, join, l } = await real('Mira'); l[0].enterHub(); for (let i = 1; i < 17; i++) { const x = await join(`Gast${i}`); x.enterHub(); await run(0.5); } await run(1); expect(l[0].social.visitors).toHaveLength(15); expect(w.hubs.list.length).toBe(2); expect(w.errors).toEqual([]);
  }, 60_000);
});
