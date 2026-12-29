/** Die Mission auf dem Server: Aufbruch, Beitritt bei Ruhe, Trennung, Abrechnung. Die Leitung davor prüfen die social-Tests, beides zusammen server.mission.test.ts. */
import { bars } from '../src/sim/world/shared';
import { describe, expect, it } from 'vitest';
import { serve, settle, type Player } from './expeditions.rig';
import { LIMITS } from '../src/contracts/net';
import type { Actor } from '../src/contracts/sim';
import type { World } from '../src/sim/World';
import { dist } from '../src/core/math';
import { FORSAKEN } from '../src/sim/combat/downed';
import { CHAPTERS } from '../src/data/chapters';
import { pace } from '../src/data/pace';
import { newCharacter } from '../src/meta/profile';
import { seal } from '../src/meta/saving/envelope';
import { offerBoons } from '../src/sim/world/api';
import { item } from './meta.helpers';

const count = (w: World, kind: Actor['kind']) => w.state.actors.filter((a) => a.kind === kind).length, runs = (p: Player) => p.profile.characters[0]!.stats.runs;
const give = (p: Player, gold = 300, xp = 500) => { p.loot.xp = xp; p.loot.resources.gold = gold; };
/** Gegner in Sicht, der weder stirbt noch tötet */
const foe = (w: World, a: Actor) => { const e = w.spawnEnemy('lost', a.x + 9, a.z)!; e.stats.maxHp = e.hp = 1e9; a.stats.maxHp = a.hp = 1e9; return e; };

describe('Aufbruch', () => {
  it('nimmt vier gleiche Klassen mit; jeder sieht alle in ihrem Farbsatz', async () => {
    const s = serve(), { l, m, w } = await s.party('guardian', 'guardian', 'guardian', 'guardian'); expect(l.map((p) => p.actor.tint ?? 0)).toEqual([0, 1, 2, 3]); expect(m.members).toEqual(l.map((p) => p.account.id)); expect(m.door).toBe('full'); expect([count(w, 'player'), count(w, 'companion')]).toEqual([4, 0]); expect(new Set(l.map((p) => p.last('start')!.playerId)).size).toBe(4);
    const full = l[3]!.all('tick').find((x) => x.all?.full)!; expect(full.all!.set!.actors!.filter((a: Actor) => a.kind === 'player').map((a: Actor) => a.tint ?? 0)).toEqual([0, 1, 2, 3]); expect(s.errors).toEqual([]);
  });
  it('sagt verständlich, warum es nicht geht, und hinterlässt dabei nichts', async () => {
    const s = serve({ max: 1 }), a = await s.player('guardian'), b = await s.player('shade'), go = (x: Player, ...y: Player[]) => s.list.open(x.who(), y.map((p) => p.who()), 'woods', 'wanderer'); expect(await s.list.open(a.who(), [], 'citadel', 'wanderer')).toMatch(/versiegelt/); expect(await s.list.open(a.who(), [], 'woods', 'eclipse')).toMatch(/versiegelt/);
    s.state.draining = true; expect(await go(a)).toMatch(/startet gleich neu/); s.state.draining = false; const { map } = s.backend; s.backend.map = async () => { throw new Error('kaputt'); }; expect(await go(a, b)).toMatch(/nicht starten/); s.backend.map = map; expect([s.list.count, s.backend.runs.size, s.errors.length]).toEqual([0, 0, 1]);
    const three = await Promise.all([go(a), go(a), go(b)]); expect(three.map((x) => typeof x)).toEqual(['object', 'string', 'string']); expect(s.list.count).toBe(1); expect(a.all('start').length).toBe(1);
    s.env.max = 3; expect(await go(b, a)).toMatch(/noch auf einer Mission/); b.hero.gear.all = Array.from({ length: 500 }, (_, i) => `g${i}:x`); expect(await go(b)).toMatch(/Platz im Gepäck/);
  });
  it('unterbleibt, wenn währenddessen die Erneuerung beginnt', async () => { const s = serve(), a = await s.player('guardian'), map = s.backend.map.bind(s.backend); s.backend.map = async (x) => { s.state.draining = true; return map(x); }; expect(await s.list.open(a.who(), [], 'woods', 'wanderer')).toMatch(/startet gleich neu/); expect([s.backend.runs.size, s.list.count]).toEqual([0, 0]); });
  it('gibt einem Einzelnen seinen Begleiter zurück', async () => { const s = serve(), { l, w } = await s.party('guardian', 'shade'); expect(count(w, 'companion')).toBe(0); l[1]!.send({ t: 'leave' }); expect(count(w, 'companion')).toBe(1); });
});

describe('Dazukommen', () => {
  it('wartet auf Ruhe und stellt den Neuen dann neben den Einladenden', async () => {
    const s = serve(), { l: [a], m, w } = await s.party('guardian'), b = await s.player('guardian', 1), e = foe(w, a!.actor); expect(m.door).toBe('quiet'); expect(m.join(b.who(), a!.account.id)).toBe(true); await s.run(2); expect(b.last('start')).toBeUndefined(); expect(m.members.length).toBe(1); expect(count(w, 'companion')).toBe(1);
    e.dead = true; await s.run(1); expect(b.last('start')!.playerId).toBe(b.actor.id); expect(count(w, 'companion')).toBe(0); expect(dist(a!.actor.x, a!.actor.z, b.actor.x, b.actor.z)).toBeLessThan(4); expect(b.actor.mem.absent).toBe(false); expect(a!.all('notice').some((n) => /ist jetzt dabei/.test(n.text))).toBe(true); expect(m.members.length).toBe(2);
    await s.run(0.5); expect(a!.all('tick').some((t) => t.all?.set?.actors?.some((x: Actor) => x.id === b.actor.id && x.tint === 1))).toBe(true); expect(s.errors).toEqual([]);
  });
  it('schützt ihn, bis seine Karte steht', async () => {
    const s = serve(), { l: [a], m, w } = await s.party('guardian'), b = await s.player('shade'); b.enters = false; m.join(b.who(), a!.account.id); await s.run(1); const e = w.spawnEnemy('lost', b.actor.x + 1, b.actor.z)!; e.mem.alert = true; await s.run(4); expect(b.actor.hp).toBe(b.actor.stats.maxHp); expect(b.actor.away).toBe(true);
    b.send({ t: 'entered', session: b.last('start')!.session }); await s.run(0.3); expect(b.actor.away).toBe(false);
  });
  it('lässt alle Wartenden im selben Augenblick herein, auch wenn jeder zuerst einen Segen wählt', async () => {
    const s = serve(), { l: [a], m, w } = await s.party('guardian'); w.state.run.boons[a!.actor.id] = [{ id: 'x1', rank: 1 }, { id: 'x2', rank: 1 }] as never; const l = [await s.player('shade', 0), await s.player('shade', 1), await s.player('shade', 2)], late = await s.player('arcanist'); for (const p of l) m.join(p.who(), a!.account.id); expect(m.door).toBe('full'); expect(m.join(late.who(), a!.account.id)).toBe(false);
    await s.run(1); expect(m.members.length).toBe(4); expect(count(w, 'player')).toBe(4); expect(s.open).toBe(4); expect(m.door).toBe('full');
  });
  it('nimmt den Wunsch zurück, auch wenn der Eintrag gerade entsteht oder schon steht', async () => {
    const s = serve(), { l: [a], m, w } = await s.party('guardian'), b = await s.player('shade'); m.join(b.who(), a!.account.id); s.list.care(3); m.unjoin(b.account.id); await settle(); expect(s.open).toBe(1); await s.run(1); expect(m.members.length).toBe(1);
    const begin = s.backend.openRun.bind(s.backend); s.backend.openRun = async (r) => { await begin(r); foe(w, a!.actor); }; m.join(b.who(), a!.account.id); await s.run(0.5); expect(s.open).toBe(2); m.unjoin(b.account.id); await settle(); expect(s.open).toBe(1); expect(m.door).toBe('quiet');
  });
  it('kommt mit dem Charakter und Stand, den er beim Einlass hat', async () => {
    const s = serve(), { l: [a], m, w } = await s.party('guardian'), b = await s.player('shade'), q = b.profile, c = newCharacter('Neu', 'arcanist'); q.characters.push(c); s.backend.put(b.account.id, b.account.rev, seal(q, 9, 't', 1)); const begin = s.backend.openRun.bind(s.backend); let e: Actor | null = null; s.backend.openRun = async (r) => { await begin(r); e ??= foe(w, a!.actor); };
    m.join(b.who(), a!.account.id); await s.run(0.5); expect(s.open).toBe(2); b.characterId = c.id; await b.load(); m.hero(b.account.id, b.hero, 'c_healer', 2); e!.dead = true; await s.run(1); expect(b.actor.name).toBe('Neu'); expect(b.actor.tint).toBe(2); expect(s.open).toBe(2); expect([...s.backend.runs.values()].flatMap((r) => [...r.entries].filter(([id]) => id === b.account.id).map(([, x]) => x.characterId))).toEqual([c.id]);
  });
  it('geht nach dem Boss nicht mehr; die Wartenden erfahren es', async () => {
    const s = serve(), { l: [a], m, w } = await s.party('guardian'), b = await s.player('shade'); foe(w, a!.actor); m.join(b.who(), a!.account.id); w.state.run.bossDown = true; await s.run(0.5); expect(b.last('notice')!.text).toMatch(/gleich zu Ende/); expect(m.door).toBe('closed'); expect(m.join(b.who(), a!.account.id)).toBe(false); expect(s.open).toBe(1);
  });
  it('wartet, wenn seine Leitung fehlt, und kommt mit der neuen', async () => { const s = serve(), { l: [a], m } = await s.party('guardian'), b = await s.player('shade'); m.join(b.who(), a!.account.id); b.wire.close(); m.lost(b.account.id); await s.run(1); expect(m.members.length).toBe(1); expect(s.open).toBe(1); b.back(); await s.run(1); expect(m.members.length).toBe(2); expect(b.all('start').length).toBe(1); });
  it('zählt nur, was seitdem geschah: Gehen und Wiederkommen bringt nichts doppelt', async () => {
    const s = serve(), { l: [a], m, w } = await s.party('guardian'), b = await s.player('shade'); w.state.run.cleared.push(1, 2); w.state.run.secrets = 3; for (let i = 0; i < 3; i++) { m.join(b.who(), a!.account.id); await s.run(1); expect(m.members.length).toBe(2); b.send({ t: 'leave' }); await settle(); } expect(runs(b)).toBe(0); expect(b.unseen.map((r) => r.summary.secrets)).toEqual([0, 0, 0]);
    m.join(b.who(), a!.account.id); await s.run(1); w.state.run.cleared.push(3); w.state.run.secrets++; b.send({ t: 'leave' }); await settle(); expect(runs(b)).toBe(1); expect(b.unseen.at(-1)!.summary.secrets).toBe(1);
  });
  it('versucht es weiter, wenn die Datenbank gerade nicht will', async () => { const s = serve(), { l: [a], m } = await s.party('guardian'), b = await s.player('shade'), { openRun } = s.backend; s.backend.openRun = async () => { throw new Error('voll'); }; m.join(b.who(), a!.account.id); await s.run(3); expect(s.errors.length).toBe(1); s.backend.openRun = openRun; await s.run(3); expect(m.members.length).toBe(2); });
});

describe('Abrechnung', () => {
  it('verbucht jeden genau einmal, mit den Taten aller, auch derer, die vorher gingen', async () => {
    const s = serve(), { l: [a, b, c], w } = await s.party('guardian', 'guardian', 'arcanist'); give(a!, 100); give(b!, 300); a!.loot.damage = 50; b!.loot.damage = 70; c!.loot.damage = 9; c!.send({ t: 'leave' }); await settle(); w.state.run.bossDown = true; w.endRun(true); await s.run(3.6);
    expect([a, b].map((p) => p!.last('booked')!.receipt.summary.kept.gold)).toEqual([115, 345]); expect([runs(a!), runs(b!)]).toEqual([1, 1]); expect(b!.last('booked')!.receipt.summary.party!.map((x) => [x.damage, x.own])).toEqual([[50, false], [70, true], [9, false]]); expect(s.list.count).toBe(0); expect(s.ended.length).toBe(1); expect(a!.unseen.length).toBe(1); expect(b!.last('booked')!.receipt.rev).toBe(b!.account.rev); expect(s.open).toBe(0); expect(s.errors).toEqual([]);
  });
  it('wertet selbst Gegangene als Abbruch, die anderen spielen weiter', async () => { const s = serve(), { l: [a, b], m, w } = await s.party('guardian', 'shade'); give(b!); b!.send({ t: 'leave' }); await settle(); const r = b!.last('booked')!.receipt.summary; expect(r.victory).toBe(false); expect(r.kept.gold).toBeLessThan(300); expect(r.disconnected).toBeUndefined(); expect(b!.last('left')!.reason).toBe('left'); await s.run(0.5); expect([count(w, 'player'), m.members.length]).toEqual([1, 1]); expect(a!.last('left')).toBeUndefined(); });
  it('lässt niemanden den anderen die Mission abbrechen; allein endet sie', async () => { const s = serve(), { l: [a, b], w } = await s.party('guardian', 'shade'); a!.send({ t: 'abandon' }); await s.run(0.3); expect(a!.last('left')!.reason).toBe('left'); expect(w.state.run.phase).toBe('active'); b!.send({ t: 'abandon' }); await s.run(4); expect(b!.last('end')!.phase).toBe('failed'); expect(b!.last('booked')).toBeTruthy(); expect(s.list.count).toBe(0); });
  it('meldet das Ende erst, wenn alles geschrieben ist', async () => { const s = serve(), { l: [a], m } = await s.party('guardian'); let go = () => {}; const book = s.backend.bookRun.bind(s.backend); s.backend.bookRun = async (...x) => { await new Promise<void>((ok) => { go = ok; }); return book(...x); }; a!.send({ t: 'leave' }); await settle(); expect(m.closed).toBe(true); expect(s.ended).toEqual([]); go(); await settle(); expect(s.ended).toEqual([m]); });
  it('verbucht auch, wenn gerade niemand verbunden ist', async () => { const s = serve(), { l: [a, b], w } = await s.party('guardian', 'shade'); give(b!); w.endRun(true); await s.run(0.2); a!.drop(); b!.drop(); await s.skip(10); expect(b!.unseen[0]!.summary.kept.gold).toBe(345); expect([runs(a!), runs(b!), s.list.count]).toEqual([1, 1, 0]); });
  it('sichert alle 30 s und bald nach einem Fund', async () => { const s = serve(), { l: [a] } = await s.party('guardian'), e = () => [...s.backend.runs.values()][0]!.entries.get(a!.account.id)!; give(a!); await s.run(31); expect(e().checkpoint).toMatchObject({ phase: 'lost', loot: { resources: { gold: 300 } } }); a!.loot.items.push(item({ rarity: 'rare' })); await s.run(6); expect(e().checkpoint!.loot.items.length).toBe(1); });
  it('rettet alles Gefundene, wenn die Welt abstürzt; andere Missionen laufen weiter', async () => { const s = serve(), x = await s.party('guardian'), y = await s.party('shade'), a = x.l[0]!; give(a); x.w.step = () => { throw new Error('kaputt'); }; const t = y.w.state.tick; await s.run(0.5); expect(a.last('booked')!.receipt.summary).toMatchObject({ kept: { gold: 300 }, disconnected: true }); expect(a.last('left')!.reason).toBe('stopped'); expect(y.w.state.tick).toBe(t + 30); expect([s.list.count, s.errors.length]).toEqual([1, 1]); });
  it('nimmt bei beschädigten Laufdaten den letzten Zwischenstand', async () => { const s = serve(), { l: [a], w } = await s.party('guardian'); give(a!); await s.run(31); w.lootOf = () => { throw new Error('kaputt'); }; w.endRun(true); await s.run(5); expect(a!.unseen[0]!.summary).toMatchObject({ disconnected: true, kept: { gold: 300 } }); expect(s.list.count).toBe(0); });
  it('beendet nur die eine Mission, deren Fristen scheitern', async () => { const s = serve(), x = await s.party('guardian'), y = await s.party('shade'), a = x.l[0]!; give(a); x.m.care = () => { throw new Error('kaputt'); }; await s.run(1); expect(a.last('booked')!.receipt.summary.kept.gold).toBe(300); expect([...s.list.list]).toEqual([y.m]); });
  it('verbucht beim Anhalten alles als getrennt, bevor es zurückkehrt', async () => { const s = serve(), { l: [a, b] } = await s.party('guardian', 'shade'); give(b!); await s.list.halt(); expect(b!.last('left')).toMatchObject({ reason: 'stopped' }); expect(b!.last('booked')!.receipt.summary).toMatchObject({ kept: { gold: 300 }, disconnected: true }); expect(a!.unseen.length).toBe(1); expect(s.list.count).toBe(0); });
});

describe('Trennung und Wiederkehr', () => {
  it('hält Platz und Figur frei und setzt dort fort', async () => { const s = serve(), { l: [a, b], m, w } = await s.party('guardian', 'shade'), id = b!.actor.id; b!.drop(); await s.run(1); expect(w.actor(id)!.mem.absent).toBe(true); expect([m.seatOf(a!.account.id)!.line === null, m.seatOf(b!.account.id)!.line === null, m.members.length]).toEqual([false, true, 2]); expect(a!.all('notice'), 'das sagt die Gruppenanzeige (ui.social.test.ts)').toEqual([]); b!.back(); await s.run(0.3); expect(b!.last('start')!.playerId).toBe(id); expect(w.actor(id)!.mem.absent).toBe(false); expect(m.members.length).toBe(2); });
  it('übergibt den Platz ohne Lücke an ein neues Fenster und zeigt dieselbe Leitung nicht zweimal', async () => { const s = serve(), { l: [a], m, w } = await s.party('guardian'); m.resume(a!.account.id, a!.line!); expect(a!.all('start').length).toBe(1); a!.back(); await s.run(0.5); expect(a!.last('start')!.playerId).toBe(a!.actor.id); expect(a!.actor.mem.absent).toBe(false); expect(count(w, 'player')).toBe(1); });
  it('gibt den Platz nach der Frist frei, mit allen Funden', async () => { const s = serve(), { l: [, b], m, w } = await s.party('guardian', 'shade'); give(b!); b!.drop(); await s.skip(LIMITS.rejoinRun - 10); expect(m.members.length).toBe(2); await s.skip(20); expect(m.members.length).toBe(1); expect(count(w, 'companion')).toBe(1); expect(b!.unseen[0]!.summary).toMatchObject({ kept: { gold: 300 }, disconnected: true }); });
  it('hält die Welt an, solange niemand da ist; diese Zeit zählt nicht gegen die übrigen', async () => {
    const s = serve(), { l: [a, b], m, w } = await s.party('guardian', 'shade'); a!.drop(); b!.drop(); const t = w.state.tick; await s.run(2); expect(w.state.tick).toBe(t); await s.skip(170); b!.back(); await s.run(1); expect(w.state.tick).toBeGreaterThan(t); await s.skip(170); expect(m.members.length).toBe(2); await s.skip(20); expect(m.members.length).toBe(1); b!.drop(); await s.skip(LIMITS.rejoinRun + 10); expect(s.list.count).toBe(0); expect([a!.unseen.length, b!.unseen.length]).toEqual([1, 1]);
  });
  it('wartet nicht ewig auf jemanden, der die Mission nie betritt', async () => { const s = serve(), a = await s.player('guardian'), b = await s.player('shade'); b.enters = false; const { m } = await s.depart(a, b); for (let i = 0; i < 6; i++) { a.input({ mx: 1 }); await s.run(0.2); await s.skip(50); } expect(m.members).toEqual([a.account.id]); expect(b.last('left')!.reason).toBe('timeout'); });
  it('gibt einem neuen Fenster mitten im Lauf Zeit zum Betreten', async () => { const s = serve(), { l: [a, b], m } = await s.party('guardian', 'shade'); for (let i = 0; i < 7; i++) { a!.input({ mx: 1 }); b!.input({ mx: 1 }); await s.run(0.2); await s.skip(60); } b!.enters = false; b!.back(); await s.skip(30); await s.run(0.1); expect(m.members.length).toBe(2); expect(b!.actor.mem.absent).toBe(true); });
  it('beginnt die Frist eines Fehlenden nicht neu, wenn der Letzte kurz weg ist', async () => { const s = serve(), { l: [a, b], m } = await s.party('guardian', 'shade'); b!.drop(); for (let i = 0; i < 4; i++) { await s.skip(45); a!.drop(); await s.skip(5); a!.back(); await settle(); } expect(m.members).toEqual([a!.account.id]); });
  it('endet, wenn niemand mehr spielt, auch bei offener Leitung', async () => { const s = serve(), { l: [a] } = await s.party('guardian'); a!.input({ mx: 1 }); await s.run(0.5); await s.skip(LIMITS.idleRun - 60); expect(s.list.count).toBe(1); await s.skip(120); expect(s.list.count).toBe(0); expect(a!.unseen.length).toBe(1); });
  it('lässt niemanden am Boden oder vor dem Tor auf einen Getrennten warten', async () => { const s = serve(), { l: [a, b], w, m } = await s.party('guardian', 'shade'); offerBoons(w, b!.actor.id); await s.run(0.3); expect(m.door).toBe('quiet'); b!.drop(); await s.run(0.3); expect(m.door).toBe('open'); a!.actor.dead = true; a!.actor.hp = 0; await s.run(FORSAKEN - 2); expect(w.state.run.phase).toBe('active'); await s.run(4); expect(w.state.run.phase).toBe('failed'); });
  it('holt niemanden in eine Welt, in der gerade keiner steht', async () => { const s = serve(), { l: [a], m } = await s.party('guardian'), b = await s.player('shade'); a!.drop(); m.join(b.who(), a!.account.id); await s.run(2); expect(b.last('start')).toBeUndefined(); expect(m.door).toBe('quiet'); a!.back(); await s.run(1); expect(b.last('start')).toBeTruthy(); });
});

describe('Wünsche der Spieler', () => {
  it('übersteht Felder, die weder Zahlen noch Texte sind', async () => {
    const s = serve(), { l: [a], m, w } = await s.party('guardian'), odd = { valueOf: 1, toString: 1 }; for (const v of [odd, null, [], -1, 'x']) for (const t of [{ t: 'entered', session: v }, { t: 'cmd', c: v }, { t: 'cmd', c: { cmd: 'dialog', dialogId: v, optionId: v } }, { t: 'cmd', c: { cmd: 'ping', x: v, z: v, kind: v } }, { t: 'cmd', c: { cmd: 'setup', setup: v } }, { t: 'ping', at: v, seen: v }]) a!.send(t);
    a!.wire.sendFast(new Uint8Array(0)); a!.wire.sendFast(new Uint8Array(400).fill(255)); a!.send({ t: 'wear', uid: 7, slot: 'nichts', rev: null }); await s.run(0.5); expect(a!.last('worn')).toMatchObject({ ok: false }); expect(m.members.length).toBe(1); expect(w.state.run.phase).toBe('active');
  });
  it('legt einen eigenen Fund genau einmal an, fremde und erfundene nicht', async () => {
    const s = serve(), { l: [a, b], w } = await s.party('guardian', 'guardian'), it = item({ slot: 'helm', rarity: 'rare' }); a!.loot.items.push(it); const ask = async (p: Player, uid: string, rev: number) => { p.send({ t: 'wear', uid, rev }); await settle(); return p.last('worn')!; }; expect((await ask(b!, it.uid, b!.account.rev)).ok).toBe(false); expect((await ask(a!, 'erfunden', a!.account.rev)).ok).toBe(false); expect(await ask(a!, it.uid, 99)).toMatchObject({ ok: false, stale: true });
    expect(await ask(a!, it.uid, a!.account.rev)).toMatchObject({ ok: true, rev: a!.account.rev }); expect((await ask(a!, it.uid, 0)).ok).toBe(true); w.endRun(true); await s.run(3.6); const c = a!.profile.characters[0]!; expect([...c.inventory, ...Object.values(c.equipment)].filter((x) => x?.uid === it.uid).length).toBe(1);
  });
  it('lässt weder den Charakter wechseln noch Fremdes anziehen', async () => {
    const s = serve(), { l: [a], m } = await s.party('guardian'), other = await s.player('shade'); a!.loot.items.push(item({ rarity: 'rare' })); m.hero(a!.account.id, other.hero, 'c_healer'); expect(a!.last('refuse')!.code).toBe('in_run'); const h = structuredClone(a!.hero); h.rev++; h.gear.worn.push('fremd:1'); h.setup.level = 30; m.hero(a!.account.id, h, 'c_healer'); expect(a!.all('refuse').length).toBe(2); expect(a!.actor.level).toBe(1);
  });
});

/** Zwischen dem Fall des Bosses und dem Rückkehrportal liegen einige Sekunden: Heimkehren kann in dieser Zeit niemand, gewonnen haben trotzdem alle. */
describe('Zwischen Sieg und Portal', () => {
  const portal = (w: World) => w.state.interactables.some((i) => i.kind === 'exit_portal'), won = { victory: true, kept: { gold: 345 } };
  /** Alle stehen im Bossraum, der Boss fällt wirklich; das Portal ist noch nicht da. */
  const slain = async (...cls: Parameters<ReturnType<typeof serve>['party']>) => {
    const s = serve(), l: Player[] = []; for (const [k, c] of cls.entries()) l.push(await s.player(c, k as 0));
    // Mit Kapiteln steht der Boss erst am Ende der Etappen, er ist dann selbst der Auftrag
    if (pace().chapters) for (const p of l) { const q = p.profile; q.story.chapters = { woods: { stage: CHAPTERS.woods!.stages.length, free: 0, have: 0, fails: 0, n: 0, log: [] } }; p.account.envelope = seal(q, 1, 'x', 1); await p.load(); }
    const g = { l, ...(await s.depart(...l)) }, { w } = g, r = w.map.rooms.find((x) => x.type === 'boss')!; w.state.gates.forEach((x) => { if (bars(x, r.id)) x.closed = false; }); delete w.mem.spawned[r.id];
    for (const [k, p] of w.players.entries()) { p.x = p.px = r.x + k - 1; p.z = p.pz = r.z + 5; p.stats.maxHp = p.hp = 1e9; } await s.run(0.5); for (const p of g.l) give(p); for (let k = 0; k < 40 && !w.state.run.bossDown; k++) { const b = w.actor(w.state.run.bossId); if (b) w.damage(null, b, { amount: 1e9, flat: true, element: 'arcane' }); await s.run(0.25); }
    for (const p of g.l) { p.loot.resources = { gold: 300 }; p.loot.items = []; } w.state.pickups = []; expect([w.state.run.bossDown, w.state.run.phase, portal(w)]).toEqual([true, 'active', false]); return { s, ...g, r };
  };
  const drop = (w: World, p: Player) => { const it = item({ rarity: 'legendary' }); w.spawnPickup({ kind: 'item', ownerId: p.actor.id, item: it, amount: 1, x: p.actor.x + 30, z: p.actor.z }); return it.uid; };
  it('wer jetzt geht, hat gewonnen und bekommt auch, was noch am Boden liegt; für die anderen erscheint das Portal', async () => {
    const { s, l: [a, b], w } = await slain('guardian', 'shade'), uid = drop(w, b!); b!.send({ t: 'leave' }); await settle(); expect(b!.last('booked')!.receipt.summary).toMatchObject(won); expect(b!.profile.characters[0]!.stats.victories).toBe(1); expect(b!.profile.story.bosses.hollow_stag ?? Object.keys(b!.profile.story.bosses)[0]).toBeTruthy(); expect(b!.last('booked')!.receipt.summary.itemsKept.map((i) => i.uid)).toContain(uid);
    expect(portal(w)).toBe(false); await s.run(4.5); expect(portal(w)).toBe(true); w.endRun(true); await s.run(4); expect(a!.last('booked')!.receipt.summary).toMatchObject(won); expect([runs(a!), runs(b!), s.open]).toEqual([1, 1, 0]); expect(s.errors).toEqual([]);
  });
  it('allein aufgegeben zählt als Heimkehr', async () => { const { s, l: [a], w } = await slain('guardian'); a!.send({ t: 'abandon' }); await s.run(4); expect(w.state.run.phase).toBe('victory'); expect(a!.last('booked')!.receipt.summary).toMatchObject(won); });
  it('wer die Verbindung verliert, kommt zurück und sieht das Portal, oder ihm wird der Sieg verbucht', async () => {
    const { s, l: [a, b, c], w } = await slain('guardian', 'shade', 'arcanist'); b!.drop(); c!.drop(); await s.run(1); b!.back(); await s.run(5); expect(b!.actor.mem.absent).toBe(false); expect(b!.all('tick').some((t) => JSON.stringify(t.all ?? t).includes('exit_portal'))).toBe(true); expect(portal(w)).toBe(true);
    await s.skip(LIMITS.rejoinRun - 5); a!.input({ mx: 1 }); await s.run(0.2); await s.skip(10); expect(c!.unseen[0]!.summary).toMatchObject(won); expect(c!.unseen[0]!.summary.disconnected).toBeUndefined();
  });
  it('ist niemand da, wartet auch das Portal', async () => { const { s, l: [a], w } = await slain('guardian'); a!.drop(); await s.run(8); expect(portal(w)).toBe(false); a!.back(); await s.run(4.6); expect(portal(w)).toBe(true); });
  it('wer dazu wollte, erfährt es und verliert nichts', async () => {
    const s = serve(), { l: [a], m, w } = await s.party('guardian'), b = await s.player('shade'), begin = s.backend.openRun.bind(s.backend), rev = b.account.rev; let e: Actor | null = null; s.backend.openRun = async (r) => { await begin(r); e ??= foe(w, a!.actor); }; m.join(b.who(), a!.account.id); await s.run(0.5); expect(s.open).toBe(2); w.state.run.bossDown = true; e!.dead = true; await s.run(1);
    expect(b.last('start')).toBeUndefined(); expect(b.last('notice')!.text).toMatch(/gleich zu Ende/); expect([s.open, runs(b), b.unseen.length, b.account.rev]).toEqual([1, 0, 0, rev]);
  });
  it('Neustart und Absturz des Dienstes nehmen niemandem den Sieg', async () => {
    const x = await slain('guardian', 'shade'); await x.s.list.halt(); for (const p of x.l) expect(p.last('booked')!.receipt.summary).toMatchObject(won); const y = await slain('guardian'); await y.s.run(6); expect([...y.s.backend.runs.values()][0]!.entries.get(y.l[0]!.account.id)!.checkpoint).toMatchObject({ phase: 'victory', run: { bossDown: true } });
  });
});
