import { describe, expect, it } from 'vitest';
import { depart, party, serve, settle, type Player, type Server } from './rooms.rig';
import { LIMITS, ROOM_PROTOCOL } from '../src/contracts/net';
import { newCharacter } from '../src/meta/profile';
import { seal } from '../src/meta/saving/envelope';
import { Clock } from '../server/rooms/clock';
import type { Actor } from '../src/contracts/sim';
import { knockDown, reviveActor } from '../src/sim/combat/downed';

const heroes = (s: Server) => s.world().state.actors.filter((a) => a.kind === 'player'), mates = (s: Server) => s.world().state.actors.filter((a) => a.kind === 'companion');
const join = async (p: Player, code: string) => { p.send({ t: 'join', code, characterId: p.characterId, companion: 'c_guardian' }); await settle(); };
const loot = (s: Server, slot: number, gold = 300, xp = 500) => { const l = s.world().lootOf(s.room().seats[slot]!.link!.player.id); l.xp = xp; l.resources.gold = gold; };
const runs = (p: Player) => p.profile.characters[0]!.stats.runs;

describe('Raum: Plätze und Klassen', () => {
  it('nimmt vier verschiedene Klassen auf, weist doppelte und den Fünften ab', async () => {
    const s = serve(), a = s.player('guardian').connect(); a.send({ t: 'open', characterId: a.characterId, companion: 'c_healer' }); await settle(); const code = a.room!.code; expect(code).toMatch(/^[A-HJKMNP-Z2-9]{6}$/);
    const twin = s.player('guardian', 'zwilling').connect(); await join(twin, code); expect(twin.last('refuse')).toMatchObject({ code: 'class_taken', taken: ['guardian'] }); expect(twin.room).toBeUndefined();
    for (const c of ['shade', 'arcanist', 'soulcaller'] as const) { const p = s.player(c).connect(); await join(p, code.toLowerCase()); expect(p.room!.seats.length).toBe(p.room!.you + 1); }
    const fifth = s.player('shade', 'fünfter').connect(); await join(fifth, code); expect(['class_taken', 'room_full']).toContain(fifth.refused); expect(a.room!.seats.map((x) => [x.slot, x.classId])).toEqual([[0, 'guardian'], [1, 'shade'], [2, 'arcanist'], [3, 'soulcaller']]);
    await join(twin, 'ZZZZZZ'); expect(twin.refused).toBe('no_room'); expect(s.errors).toEqual([]);
  });
  it('vergibt eine Klasse auch bei gleichzeitigem Beitritt nur einmal', async () => {
    const s = serve(), [a] = await party(s, 'guardian'), x = s.player('shade', 'x').connect(), y = s.player('shade', 'y').connect(); void join(x, a!.room!.code); void join(y, a!.room!.code); await settle();
    expect(a!.room!.seats.filter((q) => q.classId === 'shade').length).toBe(1); expect([x.refused, y.refused].filter(Boolean)).toEqual(['class_taken']);
  });
  it('erlaubt den Klassenwechsel vor dem Aufbruch, aber weder auf Belegtes noch im Lauf', async () => {
    const s = serve(), [a, b] = await party(s, 'guardian', 'shade'), p = b!.profile, mage = newCharacter('Mag', 'arcanist'), tank = newCharacter('Tank', 'guardian'); p.characters.push(mage, tank); const rev = s.backend.put(b!.account.id, b!.account.rev, seal(p, 9, 't', 1))!;
    b!.send({ t: 'hero', characterId: tank.id, companion: 'c_healer', rev }); await settle(); expect(b!.refused).toBe('class_taken'); b!.send({ t: 'hero', characterId: mage.id, companion: 'c_healer', rev }); await settle(); expect(a!.room!.seats[1]).toMatchObject({ classId: 'arcanist', name: 'Mag' }); expect(heroes(s)[1]!.defId).toBe('arcanist');
    await depart(s, a!); b!.send({ t: 'hero', characterId: p.characters[0]!.id, companion: 'c_healer', rev }); await settle(); expect(b!.refused).toBe('in_run'); expect(heroes(s)[1]!.defId).toBe('arcanist');
  });
  it('rechnet Werte aus dem gespeicherten Stand und nennt fehlende Stände', async () => {
    const s = serve(), a = s.player('guardian').connect(), n = s.backend.register('leer'); a.send({ t: 'open', characterId: 'fremd', companion: 'c_healer' }); await settle(); expect(a.refused).toBe('no_character');
    expect(await s.backend.hero(n.id, 'x')).toBe('no_save'); a.send({ t: 'open', characterId: a.characterId, companion: 'quatsch', setup: { level: 30 } }); await settle(); expect(a.room!.seats[0]!.level).toBe(1);
  });
});

describe('Raum: Leitung, Zuflucht, Aufbruch', () => {
  it('bricht erst auf, wenn alle bereit sind, und nur durch die Leitung', async () => {
    const s = serve(), a = s.player('guardian').connect(), b = s.player('shade').connect(); a.send({ t: 'open', characterId: a.characterId, companion: 'c_healer' }); await settle(); await join(b, a.room!.code);
    a.send({ t: 'hub' }); await settle(); expect(a.refused).toBe('not_ready'); b.send({ t: 'ready', v: true }); b.send({ t: 'hub' }); await settle(); expect(b.refused).toBe('not_leader'); a.send({ t: 'hub' }); await settle(); await s.run(0.1); expect(a.room!.phase).toBe('hub'); expect(heroes(s).length).toBe(2); expect(mates(s)).toEqual([]);
    b.send({ t: 'start', region: 'woods', difficulty: 'wanderer' }); await settle(); expect(b.refused).toBe('not_leader'); a.send({ t: 'start', region: 'citadel', difficulty: 'eclipse' }); await settle(); expect(a.refused).toBe('locked_region');
    await depart(s, a); expect([a.last('start')!.spec, a.room!.phase]).toEqual([b.last('start')!.spec, 'run']); expect(a.last('start')!.playerId).not.toBe(b.last('start')!.playerId); expect(s.backend.runs.size).toBe(1);
  });
  it('sagt den Gästen das gewählte Ziel vor dem Aufbruch, auch wer später dazukommt; nur die Leitung wählt', async () => {
    const s = serve(), [a, b] = await party(s, 'guardian', 'shade'); b!.send({ t: 'aim', region: 'woods' }); a!.send({ t: 'aim', region: 'mond' }); a!.send({ t: 'aim' }); await settle(); expect([a!.all('aim'), b!.all('aim')]).toEqual([[], []]);
    a!.send({ t: 'aim', region: 'woods' }); a!.send({ t: 'aim', region: 'woods' }); await settle(); expect(b!.all('aim')).toEqual([{ t: 'aim', region: 'woods' }]); expect(a!.all('aim')).toEqual([]); expect(a!.room!.phase).toBe('hub');
    const c = s.player('arcanist').connect(); await join(c, a!.room!.code); c.send({ t: 'ready', v: true }); await settle(); expect(c.last('aim')).toEqual({ t: 'aim', region: 'woods' }); await depart(s, a!); expect(b!.all('aim').length).toBe(1); expect(s.errors).toEqual([]);
  });
  it('gibt einem Einzelnen seinen Begleiter und schickt ihn weg, sobald jemand dazukommt', async () => {
    const s = serve(), [a] = await party(s, 'guardian'); expect(mates(s).map((m) => m.defId)).toEqual(['c_healer']); const b = s.player('shade').connect(); await join(b, a!.room!.code); expect(b.all('start')).toEqual([]);
    b.send({ t: 'ready', v: true }); await settle(); await s.run(0.1); expect(b.all('start').length).toBe(1); expect(heroes(s).length).toBe(2); expect(mates(s)).toEqual([]);
  });
  it('lässt Nachzügler warten, bis die Expedition vorbei ist', async () => {
    const s = serve(), [a] = await party(s, 'guardian'); await depart(s, a!); const b = s.player('shade').connect(); await join(b, a!.room!.code); b.send({ t: 'ready', v: true }); await settle(); await s.run(0.2); expect(b.all('start')).toEqual([]); expect(heroes(s).length).toBe(1);
    a!.send({ t: 'abandon' }); await settle(); await s.run(3.6); expect(b.all('start').length).toBe(1); expect(b.all('booked')).toEqual([]); expect(runs(b)).toBe(0); expect(heroes(s).length).toBe(2);
  });
  it('nennt in jeder Abrechnung die Taten aller, die mit aufgebrochen sind, auch wenn jemand vorher geht', async () => {
    const s = serve(), [a, b, c] = await party(s, 'guardian', 'shade', 'arcanist'), w = await depart(s, a!), [pa, pb, pc] = w.players as [Actor, Actor, Actor]; w.lootOf(pa.id).damage = 120.4; w.lootOf(pb.id).damage = 80;
    knockDown(w, pc); await s.run(0.1); reviveActor(w, pc, pb.id); await s.run(0.1); c!.send({ t: 'leave' }); await settle(); const deeds = (p: typeof a) => p!.last('booked')!.receipt.summary.party!;
    expect(deeds(c)).toEqual([{ slot: 0, name: 'Nguardian', classId: 'guardian', damage: 120, revives: 0, own: false }, { slot: 1, name: 'Nshade', classId: 'shade', damage: 80, revives: 1, own: false }, { slot: 2, name: 'Narcanist', classId: 'arcanist', damage: 0, revives: 0, own: true }]);
    w.lootOf(pa.id).damage = 300; w.endRun(true); await s.run(3.6); expect(deeds(a).map((d) => [d.damage, d.own])).toEqual([[300, true], [80, false], [0, false]]); expect(deeds(b).map((d) => d.own)).toEqual([false, true, false]); expect(s.errors).toEqual([]);
    const t = serve(), [solo] = await party(t, 'guardian'), x = await depart(t, solo!); x.endRun(true); await t.run(3.6); expect(solo!.last('booked')!.receipt.summary.party).toBeUndefined();
  });
  it('gibt die Leitung an den weiter, der am längsten da ist', async () => {
    const s = serve(), [a, b, c] = await party(s, 'guardian', 'shade', 'arcanist'); a!.send({ t: 'leave' }); await settle(); expect(b!.room!.leader).toBe(1); expect(c!.room!.seats.length).toBe(2); for (const p of [b!, c!]) expect(p.all('notice').filter((n) => n.text.includes('leitet jetzt')), 'den Wechsel meldet das Gerät, sonst stünde er zweimal da').toEqual([]);
    b!.send({ t: 'start', region: 'woods', difficulty: 'wanderer' }); await settle(); await s.run(0.1); expect(c!.room!.phase).toBe('run'); expect(a!.last('left')!.reason).toBe('left');
  });
  it('weist auf Wunsch der Leitung jemanden hinaus, nicht aber im Lauf', async () => {
    const s = serve(), [a, b] = await party(s, 'guardian', 'shade'); b!.send({ t: 'kick', slot: 0 }); await settle(); expect(b!.refused).toBe('not_leader'); await depart(s, a!); a!.send({ t: 'kick', slot: 1 }); await settle(); expect(a!.refused).toBe('in_run');
    a!.send({ t: 'abandon' }); await settle(); await s.run(3.6); a!.send({ t: 'kick', slot: 1 }); await settle(); expect(b!.last('left')!.reason).toBe('removed'); expect(heroes(s).length).toBe(1); expect(mates(s).length).toBe(1);
  });
  it('baut die Zuflucht der Leitung nach deren Ausbau neu, ohne jemanden zu versetzen', async () => {
    const s = serve(), [a, b] = await party(s, 'guardian', 'shade'), h = heroes(s)[1]!, p = a!.profile; const at = s.world().freeSpot(h.x + 3, h.z + 1, 0.5); h.x = at.x; h.z = at.z; p.hub.buildings.smithy = 2; const rev = s.backend.put(a!.account.id, a!.account.rev, seal(p, 9, 't', 1))!;
    a!.send({ t: 'hero', characterId: a!.characterId, companion: 'c_healer', rev }); await settle(); await s.run(0.1); expect(b!.last('start')!.spec.buildings.smithy).toBe(2); expect(Math.hypot(heroes(s)[1]!.x - at.x, heroes(s)[1]!.z - at.z)).toBeLessThan(1);
  });
});

describe('Raum: Abrechnung', () => {
  it('verbucht jeden für sich und führt alle zurück in die Zuflucht', async () => {
    const s = serve(), [a, b] = await party(s, 'guardian', 'shade'), w = await depart(s, a!); loot(s, 0, 100); loot(s, 1, 300); w.state.run.bossDown = true; w.endRun(true); await s.run(3.6);
    expect([a, b].map((p) => p!.last('booked')!.receipt.summary.kept.gold)).toEqual([115, 345]); expect([runs(a!), runs(b!)]).toEqual([1, 1]); expect(b!.profile.story.bosses).not.toEqual({}); expect(a!.room!.phase).toBe('hub'); expect(heroes(s)[1]!.level).toBe(b!.profile.characters[0]!.level); expect(b!.profile.characters[0]!.level).toBeGreaterThan(1);
    expect(b!.last('booked')!.receipt.rev).toBe(b!.account.rev); expect(s.backend.unseen(b!.account.id).length).toBe(1); expect(s.errors).toEqual([]);
  });
  it('wertet selbst Gegangene als Abbruch, die anderen spielen weiter', async () => {
    const s = serve(), [a, b, c] = await party(s, 'guardian', 'shade', 'arcanist'); await depart(s, a!); loot(s, 1); b!.send({ t: 'leave' }); await settle(); const r = b!.last('booked')!.receipt.summary; expect(r.victory).toBe(false); expect(r.kept.gold).toBeLessThan(300); expect(r.disconnected).toBeUndefined();
    await s.run(0.5); expect(heroes(s).length).toBe(2); expect(mates(s)).toEqual([]); c!.send({ t: 'leave' }); await settle(); await s.run(0.2); expect(mates(s).length).toBe(1); expect(a!.room!.phase).toBe('run');
  });
  it('verbucht auch für Getrennte und reicht die Quittung bei der Rückkehr nach', async () => {
    const s = serve(), [a, b] = await party(s, 'guardian', 'shade'), w = await depart(s, a!); loot(s, 1); b!.wire!.close(); await s.run(0.5); w.endRun(true); await s.run(3.6); expect(runs(b!)).toBe(1);
    b!.connect(); await settle(); expect(b!.all('booked').length).toBe(1); expect(b!.last('start')!.spec.regionId).toBe('hub'); await s.run(0.2); b!.wire!.close(); b!.connect(); await settle(); expect(b!.all('booked')).toEqual([]); expect(runs(b!)).toBe(1);
  });
  it('rettet alles Gefundene, wenn die Welt abbricht', async () => {
    const s = serve(), [a] = await party(s, 'guardian'), w = await depart(s, a!); loot(s, 0); w.step = () => { throw new Error('kaputt'); }; await s.run(0.5); expect(a!.last('booked')!.receipt.summary).toMatchObject({ kept: { gold: 300 }, disconnected: true }); expect(a!.room!.phase).toBe('hub'); expect(s.errors.length).toBe(1);
  });
  it('sichert alle 30 s einen Zwischenstand', async () => { const s = serve(), [a] = await party(s, 'guardian'); await depart(s, a!); loot(s, 0); await s.run(31); const e = [...s.backend.runs.values()][0]!.entries.get(a!.account.id)!; expect(e.checkpoint).toMatchObject({ phase: 'lost', loot: { resources: { gold: 300 } } }); });
});

describe('Raum: Trennung und Wiederkehr', () => {
  it('hält Platz, Figur und Klasse frei und setzt dort fort', async () => {
    const s = serve(), [a, b] = await party(s, 'guardian', 'shade'); await depart(s, a!); const id = b!.last('start')!.playerId; b!.wire!.close(); await s.run(1); expect(a!.room!.seats[1]).toMatchObject({ online: false }); expect(s.world().actor(id)!.mem.absent).toBe(true);
    const x = s.player('shade', 'x').connect(); await join(x, a!.room!.code); expect(x.refused).toBe('class_taken'); b!.connect(); await settle(); await s.run(0.2); expect(b!.last('welcome')!.seated).toBe(true); expect(b!.last('start')!.playerId).toBe(id); expect(s.world().actor(id)!.mem.absent).toBe(false);
  });
  it('gibt den Platz nach der Frist frei: im Lauf „getrennt“ mit allen Funden', async () => {
    const s = serve(), [a, b] = await party(s, 'guardian', 'shade'); await depart(s, a!); loot(s, 1); b!.wire!.close(); await s.skip(LIMITS.rejoinRun - 10); expect(a!.room!.seats.length).toBe(2); await s.skip(20); expect(a!.room!.seats.length).toBe(1); expect(mates(s).length).toBe(1);
    expect(s.backend.unseen(b!.account.id)[0]!.summary).toMatchObject({ kept: { gold: 300 }, disconnected: true }); b!.connect(); expect(b!.last('welcome')!.seated).toBe(false); expect(a!.room!.leader).toBe(0);
  });
  it('erkennt Verstummte und lässt sie auf derselben Verbindung zurück', async () => {
    const s = serve(), [a, b] = await party(s, 'guardian', 'shade'); b!.silent = true; await s.run(LIMITS.silence + 1); expect(a!.room!.seats[1]!.online).toBe(false); expect(b!.closed).toBe(false); b!.silent = false; await s.run(1.5); expect(a!.room!.seats[1]).toMatchObject({ online: true, inWorld: true }); expect(b!.all('start').length).toBe(2);
    b!.silent = true; await s.skip(LIMITS.dead + 5); expect(b!.closed).toBe(true); expect(a!.room!.seats.length).toBe(2);
  });
  it('hält die Welt an, solange niemand da ist, und behält den Raum', async () => {
    const s = serve(), [a, b] = await party(s, 'guardian', 'shade'), w = await depart(s, a!); a!.wire!.close(); b!.wire!.close(); const t = w.state.tick; await s.run(2); expect(w.state.tick).toBe(t); await s.skip(170); b!.connect(); await settle(); await s.run(1); expect(w.state.tick).toBeGreaterThan(t); expect(b!.room!.leader).toBe(0);
    await s.skip(170); expect(b!.room!.seats.length).toBe(2); // die Frist der Leitung läuft erst, seit wieder jemand wartet
    await s.skip(20); expect(b!.room).toMatchObject({ leader: 1 }); b!.wire!.close(); await s.skip(LIMITS.rejoinRun + 10); expect(s.rooms.rooms.size).toBe(0); expect(runs(b!)).toBe(0); expect(s.backend.unseen(b!.account.id).length).toBe(1);
  });
  it('lässt den Raum offen, während die Einladung im Messenger verschickt wird', async () => { const s = serve(), a = s.player('guardian').connect(); a.send({ t: 'open', characterId: a.characterId, companion: 'c_healer' }); await settle(); const code = a.room!.code; a.wire!.close(); await s.skip(600); const b = s.player('shade').connect(); await join(b, code); expect(b.room!.seats.length).toBe(2); expect(b.room!.leader).toBe(0); await s.skip(LIMITS.rejoinHub + 10); expect(b.room!.leader).toBe(1); });
  it('übergibt den Platz an das neue Fenster', async () => { const s = serve(), [a] = await party(s, 'guardian'), old = a!.wire!; a!.connect(); await settle(); expect(a!.last('left')).toMatchObject({ reason: 'replaced' }); expect(old.open).toBe(false); expect(a!.last('start')).toBeTruthy(); expect(s.room().seats.length).toBe(1); });
  it('beendet einen Lauf, in dem niemand mehr spielt', async () => { const s = serve(), [a] = await party(s, 'guardian'); await depart(s, a!); a!.input({ mx: 1 }); await s.run(0.5); await s.skip(LIMITS.idleRun - 60); expect(s.rooms.rooms.size).toBe(1); await s.skip(90); expect(a!.last('left')!.reason).toBe('timeout'); expect(s.backend.unseen(a!.account.id).length).toBe(1); });
  it('trennt nach dem Abmelden genau diese Anmeldung; der Platz bleibt', async () => { const s = serve(), [a, b] = await party(s, 'guardian', 'shade'); s.rooms.dismiss(new Set(['andere'])); expect(b!.closed).toBe(false); s.rooms.dismiss(new Set([b!.account.id])); expect(b!.closed).toBe(true); expect(b!.refused).toBe('unauthorized'); expect(a!.closed).toBe(false); await settle(); expect(a!.room!.seats.length).toBe(2); });
});

describe('Dienst: Schutz und Grenzen', () => {
  it('weist alte Fassungen verständlich ab', () => { const s = serve({ build: 'neu' }), a = s.player('guardian').connect(ROOM_PROTOCOL, 'alt'); expect(a.last('refuse')).toMatchObject({ code: 'outdated', message: expect.stringContaining('neue Version') }); expect(a.closed).toBe(true); expect(s.player('shade').connect(2, 'neu').refused).toBe('outdated'); expect(s.player('shade', 'z').connect(ROOM_PROTOCOL, 'neu').last('welcome')).toMatchObject({ build: 'neu' }); });
  it('trennt bei überlangen, zu vielen oder unangemeldeten Nachrichten und verwirft Unsinn', async () => {
    const s = serve(), [a, b, c] = await party(s, 'guardian', 'shade', 'arcanist'); a!.send({ t: 'cmd', c: { cmd: 'ping', x: 1, z: 1, y: 'x'.repeat(LIMITS.textBytes) } }); expect(a!.closed).toBe(true); expect(a!.refused).toBe('too_fast');
    for (let i = 0; i < 200; i++) b!.send({ t: 'ping', at: 1 }); expect(b!.closed).toBe(true); c!.wire!.sendReliable('{kaputt'); c!.wire!.sendReliable('null'); c!.send({ t: 'gibtsnicht' }); c!.send({ t: 'cmd', c: { cmd: 'abandon' } }); c!.send({ t: 'cmd', c: { cmd: 'setup', setup: { level: 30 } } }); c!.send({ t: 'cmd', c: null }); c!.send({ t: 'start', region: '__proto__', difficulty: 1 }); c!.wire!.sendFast(new Uint8Array([9, 9])); await settle(); expect(c!.closed).toBe(false); expect(heroes(s)[2]!.level).toBe(1);
    c!.wire!.sendFast(new Uint8Array(LIMITS.inputBytes + 1)); expect(c!.closed).toBe(true); expect(s.errors).toEqual([]); const mute = s.player('soulcaller').connect(1); expect(mute.closed).toBe(true);
  });
  it('begrenzt Eingaben und Beitritte je Zeit', async () => {
    const s = serve(), [a] = await party(s, 'guardian'), l = s.room().seats[0]!.link!; let n = 0; const take = l.receive.bind(l); l.receive = (b) => { n++; take(b); }; for (let i = 0; i < 400; i++) a!.input(); expect(n).toBeLessThanOrEqual(LIMITS.inputRate * 2); expect(a!.closed).toBe(false);
    const b = s.player('shade').connect(); for (let i = 0; i < 21; i++) { await join(b, 'ABCDEF'); if (i % 10 === 9) await s.run(0.5); } expect(b.refused).toBe('too_fast'); await s.skip(10); await join(b, a!.room!.code); expect(b.room!.seats.length).toBe(2);
  });
  it('öffnet bei Last oder vollem Haus keine neuen Räume, laufende spielen weiter', async () => {
    const s = serve({ maxRooms: 1 }), [a] = await party(s, 'guardian'), b = s.player('shade').connect(), open = async () => { b.msgs = []; b.send({ t: 'open', characterId: b.characterId, companion: 'c_healer' }); await settle(); return b.refused; }; expect(await open()).toBe('server_full');
    a!.wire!.close(); await s.skip(LIMITS.rejoinHub + 10); expect(await open()).toBeUndefined(); expect(b.room!.you).toBe(0); // ein verlassener Raum macht Platz
    const q = serve(), [c] = await party(q, 'guardian'), d = q.player('shade').connect(); q.load.value = 0.75; d.send({ t: 'open', characterId: d.characterId, companion: 'c_healer' }); await settle(); expect(d.refused).toBe('server_full'); await join(d, c!.room!.code); expect(d.room!.seats.length).toBe(2);
    const rate = async () => { c!.snaps = 0; await q.run(1); return c!.snaps; }; q.load.value = 0.5; await q.run(0.5); expect(await rate()).toBe(20); q.load.value = 0.9; await q.run(1); expect(await rate()).toBe(10); q.load.value = 0.5; await q.run(0.3); expect(await rate()).toBe(20);
  });
  it('trennt, wer nichts mehr abnimmt; der Platz bleibt', async () => { const s = serve(), [a, b] = await party(s, 'guardian', 'shade'); b!.far!.backlog = 100_000; await s.run(5); expect(b!.closed).toBe(false); await s.run(6); expect(b!.closed).toBe(true); expect(a!.room!.seats.length).toBe(2); a!.far!.backlog = 2_000_000; await s.run(0.5); expect(a!.closed).toBe(true); });
  it('erneuert sich nach laufenden Expeditionen und stellt Räume wieder her', async () => {
    const s = serve(), [a, b] = await party(s, 'guardian', 'shade'), w = await depart(s, a!), code = a!.room!.code; let done = false; void s.rooms.drain().then(() => { done = true; }); await settle(); expect(done).toBe(false); expect(a!.last('draining')).toEqual({ t: 'draining', v: true });
    w.endRun(false); await s.run(3.6); expect(done).toBe(true); a!.send({ t: 'start', region: 'woods', difficulty: 'wanderer' }); await settle(); expect(a!.refused).toBe('draining'); const saved = JSON.parse(JSON.stringify(s.rooms.dump())); await s.rooms.halt(); s.rooms.close(); expect(b!.closed).toBe(true); expect(JSON.stringify(saved)).not.toContain('stats');
    const n = serve({}, s.backend); await n.rooms.restore(saved); expect(n.rooms.rooms.has(code)).toBe(true); expect(n.room().seats.map((x) => x.slot)).toEqual([0, 1]);
  });
  it('verbucht beim erzwungenen Ende alle Läufe als „getrennt“', async () => { const s = serve(), [a, b] = await party(s, 'guardian', 'shade'); await depart(s, a!); loot(s, 1); await s.rooms.halt(); expect(b!.last('booked')!.receipt.summary.disconnected).toBe(true); expect(s.rooms.dump()[0]!.seats).toHaveLength(2); s.rooms.close(); expect(s.backend.unseen(b!.account.id)[0]!.summary).toMatchObject({ disconnected: true, kept: { gold: 300 } }); expect(a!.closed).toBe(true); });
  it('holt kurze Verzögerungen nach und lässt lange verfallen', async () => {
    let n = 0, sleepy = false; const c = new Clock(() => { n++; if (sleepy) { sleepy = false; const t = performance.now(); while (performance.now() - t < 400); } return true; }, () => {}); c.start(); await new Promise((ok) => setTimeout(ok, 500)); expect(n).toBeGreaterThan(15); expect(n).toBeLessThan(34); sleepy = true; const before = n; await new Promise((ok) => setTimeout(ok, 520)); c.stop(); expect(c.dropped).toBeGreaterThan(200); expect(n - before).toBeLessThan(20); expect(c.load).toBeGreaterThan(0);
  });
  it('misst die Datenrate für vier Spieler im Dauerkampf', async () => {
    const s = serve(), l = await party(s, 'guardian', 'shade', 'arcanist', 'soulcaller'), w = await depart(s, l[0]!); for (let i = 0; i < 18; i++) { const h = w.players[i % 4]!, e = w.spawnEnemy('lost', h.x + 2 + (i % 3), h.z + (i % 5) - 2); e.hp = e.stats.maxHp = 1e6; } const keep = () => { for (const h of w.players) h.hp = h.stats.maxHp; l.forEach((p, k) => p.input({ mx: Math.sin(s.now() / 700 + k), buttons: 1, aimX: w.players[k]!.x + 2, aimZ: w.players[k]!.z })); };
    await s.run(1, keep); const from = l.map((p) => p.far!.bytes), cpu = process.cpuUsage(); await s.run(5, keep); const used = process.cpuUsage(cpu), rate = l.map((p, i) => (p.far!.bytes - from[i]!) / 5 / 1024); console.info(`Vier Spieler, 18 Gegner: ${rate.map((r) => r.toFixed(1)).join(' / ')} kB/s je Spieler, ${((used.user + used.system) / 5e4).toFixed(1)} % eines Kerns samt Prüfgerüst`); for (const r of rate) expect(r).toBeLessThan(60);
  });
});
