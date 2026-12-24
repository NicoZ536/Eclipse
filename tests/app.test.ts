import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import type { App as AppType } from '../src/app/App';
import { usePace } from '../src/data/pace';
import { newProfile } from '../src/meta/profile';
import { createSaveStore } from '../src/meta/save';
import { DialogHandlers } from '../src/sim/registry';
import { emptyInput } from '../src/sim/World';
import { seal } from '../src/meta/saving/envelope';
import { BAG_FULL } from '../src/meta/actions';
import { item } from './meta.helpers';
import { serve, settle, Wire, type Server } from './rooms.rig';

// Solo läuft die App allein; in Räumen spielen vollständige Apps gegen den echten Raumcode des Servers, nur Leitung und Konto sind nachgebildet.

const events: Record<string, () => void> = {}; let hidden = false; const store = new Map<string, string>();
beforeEach(() => {
  hidden = false; store.clear(); const on = (t: string, f: () => void) => { const old = events[t]; events[t] = () => { old?.(); f(); }; }; for (const k in events) delete events[k];
  vi.stubGlobal('window', globalThis); vi.stubGlobal('location', { search: '', origin: 'https://spiel.example', pathname: '/Eclipse/' }); vi.stubGlobal('history', { replaceState: vi.fn() }); vi.stubGlobal('addEventListener', on); vi.stubGlobal('document', { addEventListener: on, querySelectorAll: () => [], get hidden() { return hidden; } });
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
});
const apps: any[] = []; afterEach(() => { for (const a of apps.splice(0)) a.coop.leave(); vi.unstubAllGlobals(); });

const { App } = await import('../src/app/App'), { noAccount } = await import('../src/app/account');
/** Das Konto, wie die App es sieht, über einer nachgebildeten Leitung */
const accountOver = (c: any, app: () => any) => Object.assign(noAccount(), { ready: async () => { const r = await c.push(app().profile); return 'error' in r ? { ok: false, code: 'offline', message: r.error } : { ok: true, rev: r.rev }; }, unseenRuns: () => c.unseen(), seenRuns: (l: string[]) => c.seen(l), check: () => c.check(),
  adoptBooked: async () => { if (c.changed(app().profile)) return { ok: false, code: 'save_conflict', message: '' }; try { const p = await c.pull(); p.settings = structuredClone(app().profile.settings); app().useProfile(p, true); return { ok: true }; } catch { return { ok: false, code: 'offline', message: '' }; } },
  catchUp: async function (this: any) { return this.adoptBooked(); } });
function make(cls: string | null = 'guardian', profile = newProfile(), cloud?: any, env?: any): any {
  const n = () => {}, st = createSaveStore([]), saves: any[] = [], lost: ((v: boolean) => void)[] = []; st.save = async (p) => void saves.push(structuredClone(p));
  const a: any = new App(profile, st, { setLevel: n, setBackdrop: n, frame: n, handle: n, resize: n, applySettings: (s: any) => s.quality, onLost: (f: any) => lost.push(f) } as any, { sample: () => emptyInput(), applySettings: n } as any, { handle: n, update: n, applySettings: n } as any, (cloud ? accountOver(cloud, () => a) : noAccount()) as any, env ?? { connect: () => new Wire(), now: () => 0, every: () => () => {}, store: null, page: '' });
  a.lose = (v: boolean) => lost.forEach((f) => f(v)); a.saves = saves; a.toasts = []; a.on('toast', (t: any) => a.toasts.push(t.text)); if (cls) a.createCharacter('N' + cls, cls); a.go('title'); apps.push(a); return a as AppType;
}
/** App mit Konto auf dem nachgebildeten Server */
function guest(s: Server, cls: string, o: { account?: any; profile?: any } = {}): any {
  const acc = o.account ?? s.backend.register(cls), ticks = new Set<() => void>(), hint = new Map<string, string>(); let base = acc.rev; const text = (p: any) => JSON.stringify([p.characters.map((c: any) => ({ ...c, playTime: 0, playedAt: 0 })), p.resources, p.hub, p.story]); let last = '';
  const cloud = { online: true, pushes: 0, push: async (p: any) => { if (!cloud.online) return { error: 'offline' }; if (last === text(p)) return { rev: acc.rev }; const rev = s.backend.put(acc.id, base, seal(p, 1, 't', 1)); if (!rev) return { error: 'Widerspruch' }; cloud.pushes++; last = text(p); return { rev: (base = rev) }; }, pull: async () => { if (!cloud.online) throw new Error('offline'); const p = s.backend.profile(acc.id)!; base = acc.rev; last = text(p); return p; }, unseen: async () => (cloud.online ? s.backend.unseen(acc.id) : []), seen: async (l: string[]) => s.backend.seen(acc.id, l), changed: (p: any) => !!last && text(p) !== last, check: async () => 'ok' as const };
  const env = { down: false, page: 'https://spiel.example/Eclipse/', store: { getItem: (k: string) => store.get(acc.id + k) ?? null, setItem: (k: string, v: string) => void store.set(acc.id + k, v), removeItem: (k: string) => void store.delete(acc.id + k) }, now: s.now, every: (_ms: number, f: () => void) => { ticks.add(f); return () => void ticks.delete(f); }, connect: () => { const [far, near] = Wire.pair(); if (env.down) { queueMicrotask(() => near.close()); near.open = false; far.open = false; queueMicrotask(() => near.onClose?.('weg')); return near; } a.wire = near; s.rooms.accept(far, { id: acc.id, name: acc.name, session: acc.id }); return near; } };
  const a = make(o.profile ? null : cls, o.profile ?? newProfile(), cloud, env); Object.assign(a, { acc, cloud: cloud, env, ticks, asleep: false }); void hint; return a;
}
const play = async (s: Server, l: any[], sec: number) => { let n = 0; await s.run(sec, () => { for (const a of l) if (!a.asleep) { a.frame(1 / 60); if (n % 15 === 0) for (const f of [...a.ticks]) f(); } n++; }); };
async function group(...cls: string[]) {
  const s = serve(), l = cls.map((c) => guest(s, c)); l[0].hostCoop(); l[0].go('lobby'); await settle(); for (const a of l.slice(1)) { a.joinCoop(l[0].lobby.code); a.go('lobby'); await settle(); await settle(); a.setReady(true); await settle(); }
  l[0].enterHub(); await settle(); await play(s, l, 0.5); expect(l.map((a) => a.screen)).toEqual(l.map(() => 'game')); return { s, l, sim: (sec: number) => play(s, l, sec) };
}
/** Expedition ohne Gegner; jeder hat 500 XP und 300 Gold im Lauf. */
async function depart(g: Awaited<ReturnType<typeof group>>) { expect(g.l[0].startExpedition('woods', 'wanderer')).toEqual({ ok: true }); await settle(); const w = g.s.world(); w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); await g.sim(0.5); for (const p of w.players) { w.lootOf(p.id).xp = 500; w.lootOf(p.id).resources.gold = 300; } return w; }
const solo = () => { const a = make(); a.startExpedition('woods', 'wanderer'); a.frame(0.016); const w = a.session.world; w.lootOf(a.session.localId).resources.gold = 300; w.lootOf(a.session.localId).xp = 10; return { a, w }; };
const booked = (a: any) => [a.character.stats.runs, a.profile.resources.gold > 0];
const buddies = (a: any) => a.session.state.actors.filter((x: any) => x.kind === 'companion').length;

describe('Laufabrechnung solo', () => {
  it('gibt die Belohnung auch beim Verlassen in den Sekunden nach dem Sieg', () => { const { a, w } = solo(); w.endRun(true); a.frame(0.016); a.quitToTitle(); expect(booked(a)).toEqual([1, true]); expect(a.profile.story.bosses).not.toEqual({}); expect(a.saves.at(-1).characters[0].stats.runs).toBe(1); });
  it('durch den Gang geht es ohne Auswertung gleich weiter, der erste Lauf ist verbucht', () => {
    const { a, w } = solo(); a.profile.story.unlockedRegions = ['woods', 'valtheris']; const p = w.players[0]!; p.potions = 6; w.state.run.onward = 'valtheris'; w.endRun(true); for (let i = 0; i < 400 && a.session?.state.spec.regionId !== 'valtheris'; i++) a.frame(1 / 60);
    expect(a.screen).toBe('game'); expect(a.session.state.spec).toMatchObject({ regionId: 'valtheris', tunnel: { from: 'woods' } }); expect(a.session.state.run.phase).toBe('active'); expect(a.session.world.players[0].potions).toBe(6); expect(a.character.stats.runs).toBe(1); expect(a.character.stats.victories).toBe(1);
    a.session.world.endRun(true); for (let i = 0; i < 400 && a.screen !== 'result'; i++) a.frame(1 / 60); expect(a.screen).toBe('result'); expect(a.character.stats.runs).toBe(2);
  });
  it('neues Tempo: Ein Auftrag zählt fürs Kapitel, nicht als Bosssieg', () => { usePace(true); try { const { a, w } = solo(); w.state.run.quest!.complete = true; w.endRun(true); a.frame(0.016); a.quitToTitle(); expect(booked(a)).toEqual([1, true]); expect(a.profile.story.chapters.woods.free).toBe(1); expect(a.profile.story.bosses).toEqual({}); expect(a.saves.at(-1).characters[0].stats.runs).toBe(1); } finally { usePace(); } });
  it('wertet das Verlassen mitten im Lauf als Abbruch', () => { const { a } = solo(); a.quitToTitle(); expect(a.summary.victory).toBe(false); expect(a.character.stats.runs).toBe(1); expect(a.profile.resources.gold).toBeGreaterThan(0); expect(a.profile.resources.gold).toBeLessThan(300); });
  it.each(['pagehide', 'visibilitychange'])('sichert einen beendeten Lauf bei %s, ohne ihn danach doppelt zu zählen', (type) => {
    const { a, w } = solo(); w.endRun(true); a.frame(0.016); hidden = true; events[type]!(); expect(a.saves.at(-1).characters[0].stats.runs).toBe(1); expect(a.saves.at(-1).resources.gold).toBeGreaterThan(0); expect(a.character.stats.runs).toBe(0);
    hidden = false; a.setPaused(false); w.lootOf(a.session.localId).resources.gold = 340; for (let i = 0; i < 200; i++) a.frame(1 / 60); expect(a.screen).toBe('result'); expect(a.character.stats.runs).toBe(1); expect(a.summary.kept.gold).toBeGreaterThanOrEqual(340); expect(a.saves.at(-1).characters[0].stats.runs).toBe(1);
  });
});

describe('Ankunft und Klänge des ersten Kampfs', () => {
  const tune = (a: any, settling: () => boolean, aims: string[] = []) => { a.audio.settling = settling; a.audio.prepare = (r: string) => aims.push(r); return aims; };
  it('allein hält die Welt still, bis der Kern da ist, und nie länger als 3 s; das Ziel wird sofort gemeldet', () => {
    let now = 1000, open = true; const clock = vi.spyOn(performance, 'now').mockImplementation(() => now); try {
      const a = make(), aims = tune(a, () => open), time = () => a.session.state.time; expect(a.startExpedition('woods', 'wanderer')).toEqual({ ok: true }); expect(a.screen).toBe('game'); expect(aims).toEqual(['woods']); const t = time(); a.frame(0.05); now += 1000; a.frame(0.05); expect(time()).toBe(t); open = false; a.frame(0.05); expect(time()).toBeGreaterThan(t); open = true; const u = time(); a.frame(0.05); expect(time()).toBeGreaterThan(u);
      a.startExpedition('woods', 'wanderer'); a.frame(0.05); expect(time()).toBe(0); now += 3001; a.frame(0.05); expect(time()).toBeGreaterThan(0);
      a.enterHub(); a.frame(0.05); expect(time()).toBeGreaterThan(0); a.enterHub(); const b = make(); b.startExpedition('woods', 'wanderer'); b.frame(0.05); expect(b.session.state.time).toBeGreaterThan(0); // ohne Ton, ohne Antwort: kein Warten
    } finally { clock.mockRestore(); }
  });
  it('im Raum erfahren alle das Ziel schon, wenn die Leitung es am Portal wählt; Gäste melden keins', async () => {
    const g = await group('guardian', 'shade'), [a, b] = g.l, own = tune(a, () => false), theirs = tune(b, () => false); b.aim('woods'); await g.sim(0.1); expect(own).toEqual([]); theirs.length = 0; a.aim('woods'); await g.sim(0.1); expect(own).toEqual(['woods']); expect(theirs).toEqual(['woods']);
    a.aim('citadel'); await g.sim(0.1); expect(theirs).toEqual(['woods']); /* dort war er noch nie */ expect(a.session.state.spec.regionId).toBe('hub'); await depart(g); expect(g.s.errors).toEqual([]);
  });
  it('ein abgelehnter Aufbruch lädt nichts vor; im Raum wartet niemand', async () => {
    const a = make(), aims = tune(a, () => true); expect(a.startExpedition('citadel', 'wanderer').ok).toBe(false); expect(aims).toEqual([]);
    const g = await group('guardian', 'shade'); for (const x of g.l) tune(x, () => true); await depart(g); const t = g.l.map((x) => x.session.state.time); await g.sim(0.5); for (const [i, x] of g.l.entries()) expect(x.session.state.time).toBeGreaterThan(t[i]!);
  });
});

describe('Charakterwechsel', () => {
  it('sperrt den Charakterwechsel im Lauf', () => { const a = make(), b = a.createCharacter('Zwei', 'shade'); a.startExpedition('woods', 'wanderer'); const other = a.profile.characters[0].id; a.selectCharacter(other); expect(a.character.id).toBe(b.id); a.deleteCharacter(b.id); expect(a.character.id).toBe(b.id); a.createCharacter('Drei', 'guardian'); expect(a.character.id).toBe(b.id); a.quitToTitle(); a.selectCharacter(other); expect(a.character.id).toBe(other); });
});

describe('Im Raum', () => {
  it('Gang: Alle ziehen gemeinsam weiter, niemand sieht dazwischen eine Auswertung', async () => {
    const g = await group('guardian', 'shade'), w = await depart(g), seen = new Set<string>(); w.state.run.onward = 'woods'; for (const p of w.players) p.potions = 6; w.endRun(true); for (let i = 0; i < 24; i++) { await g.sim(0.5); for (const x of g.l) seen.add(x.screen); }
    expect(seen).toEqual(new Set(['game'])); for (const x of g.l) { expect(x.session.state.spec.tunnel).toEqual({ from: w.state.spec.regionId }); expect(x.session.state.run.phase).toBe('active'); expect(x.character.stats.runs).toBe(1); }
  });
  it('führt vier Apps durch Lobby, Zuflucht, Expedition und Abrechnung', async () => {
    const g = await group('guardian', 'shade', 'arcanist', 'soulcaller'), [a, b] = g.l; expect(a.lobby).toMatchObject({ role: 'host', phase: 'hub', link: `https://spiel.example/Eclipse/?koop=${a.lobby.code}` }); expect(b.lobby.role).toBe('client'); expect(b.startExpedition('woods', 'wanderer').ok).toBe(false);
    const w = await depart(g); expect(g.l.map((x) => x.session.state.spec.seed)).toEqual(Array(4).fill(w.state.spec.seed)); expect(b.session.state.actors.filter((x: any) => x.kind === 'player').length).toBe(4); w.endRun(true); await g.sim(4.5);
    for (const x of g.l) { expect(x.screen).toBe('result'); expect(x.summary).toMatchObject({ victory: true, kept: { gold: 345 } }); expect(x.character.stats.runs).toBe(1); expect(x.profile.resources.gold).toBe(s0(g, x).resources.gold); expect(x.saves.at(-1).characters[0].stats.runs).toBe(1); }
    b.returnToHub(); await g.sim(0.2); expect(b.screen).toBe('game'); expect(b.session.state.run.phase).toBe('hub'); expect(b.session.me.level).toBe(b.character.level); expect(g.s.errors).toEqual([]);
  });
  const s0 = (g: any, a: any) => g.s.backend.profile(a.acc.id);
  it('sperrt den Spielstand, bis die Abrechnung da ist, und hält Einstellungen des Geräts', async () => {
    const g = await group('guardian', 'shade'), [a, b] = g.l, w = await depart(g); b.updateSettings((x: any) => { x.shake = 0.3; }); w.endRun(true); await g.sim(1); expect(a.act(() => ({ ok: true })).ok).toBe(false); expect(a.importSave(a.exportSave()).ok).toBe(false); await g.sim(3.5); expect(a.act(() => ({ ok: true })).ok).toBe(true); expect(b.settings.shake).toBe(0.3);
  });
  it('lädt Änderungen hoch und meldet sie dem Raum', async () => {
    const g = await group('guardian', 'shade'), [, b] = g.l, n = b.cloud.pushes; for (let i = 0; i < 5; i++) b.act((_p: any, c: any) => { c.level = 2 + i; return { ok: true }; }); await g.sim(1.6); expect(b.cloud.pushes).toBe(n + 1); expect(g.s.world().players[1]!.level).toBe(6); expect(g.l[0].lobby.players[1].level).toBe(6);
  });
  it('wechselt den Wanderer nur auf freie Klassen', async () => {
    const g = await group('guardian', 'shade'), [, b] = g.l, own = b.character.id; b.createCharacter('Tank', 'guardian'); expect(b.character.id).toBe(own); const tank = b.profile.characters.at(-1).id; expect(b.coopHero(tank).ok).toBe(false); b.selectCharacter(tank); expect(b.character.id).toBe(own); b.createCharacter('Mag', 'arcanist'); await g.sim(1.6); expect(g.l[0].lobby.players[1].classId).toBe('arcanist');
    await depart(g); expect(b.coopHero(own).ok).toBe(false); expect(g.l[0].kickPlayer(1).ok).toBe(false);
  });
  it('nennt Gewiesenen den Grund, statt sie es immer wieder versuchen zu lassen; andere Fehler sehen anders aus', async () => {
    const g = await group('guardian', 'shade'), [a, b] = g.l, { code } = a.lobby; expect(a.kickPlayer(1).ok).toBe(true); await settle(); expect(b.lobby.status).toBe('offline'); b.joinCoop(code); await settle(); await settle();
    expect(b.lobby).toMatchObject({ status: 'failed', refusal: 'barred', error: expect.stringContaining('Raumleitung') }); b.joinCoop('ZZZZZZ'); await settle(); await settle(); expect(b.lobby).toMatchObject({ status: 'failed', refusal: 'no_room' });
    b.hostCoop(); await settle(); await settle(); expect(b.lobby).toMatchObject({ role: 'host', error: null }); expect(b.lobby.refusal ?? null).toBeNull();
  });
  it('fragt bei belegter Klasse nach einem anderen Wanderer und kommt damit hinein', async () => {
    const g = await group('guardian'), c = guest(g.s, 'guardian'); c.joinCoop(g.l[0].lobby.code); await settle(); await settle(); expect(c.lobby.needClass).toEqual({ taken: ['guardian'] }); expect(c.lobby.status).not.toBe('failed'); c.createCharacter('Nyx', 'shade'); c.enterHub(); await settle(); await settle(); expect(c.lobby).toMatchObject({ needClass: null, status: 'connected' }); expect(c.screen).toBe('lobby'); expect(g.l[0].lobby.players.length).toBe(2);
  });
  it('kehrt nach Abbruch der Leitung von selbst in dieselbe Welt zurück', async () => {
    const g = await group('guardian', 'shade'), [, b] = g.l; await depart(g); const w = b.session; b.env.down = true; b.wire.close(); await g.sim(2); expect(b.lobby.status).toBe('reconnecting'); expect(b.session).toBe(w); b.env.down = false; await g.sim(3); expect(b.lobby.status).toBe('connected'); expect(b.session).toBe(w); expect(g.s.room().seats[1]!.link!.entered).toBe(true);
  });
  it('übernimmt den verbuchten Stand auch auf dem Ergebnisbild, wenn das Konto erst später wieder antwortet', async () => {
    const g = await group('guardian', 'shade'), [a] = g.l, w = await depart(g), pull = a.cloud.pull, seen = a.cloud.seen; a.cloud.pull = async () => { throw new Error('fort'); }; a.cloud.seen = async () => {}; w.endRun(true); await g.sim(4.5); expect(a.screen).toBe('result'); expect(a.character.stats.runs).toBe(0); a.cloud.pull = pull; a.cloud.seen = seen; await g.sim(6); expect(a.screen).toBe('result'); expect(a.character.stats.runs).toBe(1); expect(await a.cloud.unseen()).toEqual([]);
  });
  it('nimmt ohne Verbindung keinen Aufbruch an, der verloren ginge', async () => { const g = await group('guardian', 'shade'), [a] = g.l; a.env.down = true; a.wire.close(); await g.sim(0.5); expect(a.lobby.status).toBe('reconnecting'); expect(a.startExpedition('woods', 'wanderer').ok).toBe(false); });
  it('findet nach dem Neuladen der Seite Platz und Lauf wieder', async () => {
    const g = await group('guardian', 'shade'), [a, b] = g.l, w = await depart(g), id = b.session.localId; b.asleep = true; b.wire.onClose = null; b.wire.close(); await g.sim(0.5); const n = guest(g.s, 'shade', { account: b.acc, profile: structuredClone(b.profile) }); expect(n.resumeCoop()).toBe(true); g.l[1] = n; await g.sim(0.5); expect([n.screen, n.session.localId, n.lobby.phase]).toEqual(['game', id, 'run']);
    w.endRun(true); await g.sim(4.5); expect([a.screen, n.screen]).toEqual(['result', 'result']); expect(n.character.stats.runs).toBe(1);
  });
  it('holt eine Abrechnung nach, die während langer Abwesenheit entstand', async () => {
    const g = await group('guardian', 'shade'), [, b] = g.l, w = await depart(g); b.asleep = true; b.wire.onClose = null; b.wire.close(); w.endRun(true); await g.sim(4); for (let i = 0; i < 27; i++) { for (const f of [...g.l[0].ticks]) f(); await g.s.skip(5); } expect(g.s.room().seats.length).toBe(1);
    const n = guest(g.s, 'shade', { account: b.acc, profile: structuredClone(b.profile) }); expect(n.resumeCoop()).toBe(true); g.l[1] = n; await g.sim(1); expect(n.screen).toBe('result'); expect(n.summary.victory).toBe(true); expect(n.character.stats.runs).toBe(1); expect(n.lobby.status).toBe('connected'); n.returnToHub(); expect(n.screen).toBe('lobby');
  });
  it('erkennt nach dem Aufwachen eine tote Leitung und verbindet neu', async () => { const g = await group('guardian', 'shade'), [, b] = g.l, dead = b.wire; b.asleep = true; dead.peer.onReliable = dead.peer.onFast = null; await g.sim(12); expect(g.l[0].lobby.players[1].connected).toBe(false); b.asleep = false; hidden = false; b.coop.wake(); await g.sim(3); expect(b.wire, 'binnen drei Sekunden').not.toBe(dead); await g.sim(1); expect(g.l[0].lobby.players[1].connected).toBe(true); });
  it('sucht den Platz am Feuer so lange, wie der Raum wartet', async () => {
    const g = await group('guardian', 'shade'), [a, b] = g.l, code = a.lobby.code; for (const x of g.l) { x.env.down = true; x.wire.close(); } await g.sim(300); expect(g.l.map((x) => x.lobby.status)).toEqual(['reconnecting', 'reconnecting']); for (const x of g.l) x.env.down = false; await g.sim(6); expect(g.l.map((x) => [x.lobby.status, x.lobby.code])).toEqual([['connected', code], ['connected', code]]); expect(b.toasts.join()).not.toContain('zu lange');
  }, 60_000);
  it('gibt eine Expedition nach ihrer Frist auf und behält den Code; angehaltene Zeit zählt nicht', async () => {
    const g = await group('guardian', 'shade'), [a, b] = g.l, code = a.lobby.code; await depart(g); b.env.down = true; b.wire.close(); await g.sim(100); b.asleep = true; for (let i = 0; i < 24; i++) { for (const f of [...a.ticks]) f(); await g.s.skip(5); } b.asleep = false; await g.sim(1); expect(b.lobby.status).toBe('reconnecting'); await g.sim(125); expect(b.lobby.role).toBeNull(); expect(b.toasts.at(-1)).toContain('nicht erreichbar'); expect(b.coop.hint).toBe(code);
  }, 60_000);
  it('sagt nach einem Absturz des Servers, was geschah, statt dem Spieler die Schuld zu geben', async () => {
    const g = await group('guardian', 'shade'), l = g.l; g.s.rooms.rooms.clear(); for (const x of l) x.wire.close(); await g.sim(3); for (const x of l) { expect(x.toasts.join()).toContain('Dein Platz im Raum ist weg'); expect(x.toasts.join()).not.toContain('zu lange'); expect(x.lobby).toMatchObject({ status: 'failed', error: expect.stringContaining('neu starten') }); }
  });
  it('rechnet beim Verlassen als Abbruch ab; die anderen spielen weiter', async () => {
    const g = await group('guardian', 'shade'), [a, b] = g.l; await depart(g); b.leaveCoop(); expect(b.session).toBeNull(); await g.sim(0.5); expect(b.screen).toBe('result'); expect(b.summary.victory).toBe(false); expect(b.character.stats.runs).toBe(1); expect(b.lobby.role).toBeNull(); expect(a.screen).toBe('game'); expect(buddies(a)).toBe(1); b.returnToHub(); expect(b.session.role).toBe('solo');
    a.quitToTitle(); await g.sim(0.5); expect(a.screen).toBe('title'); expect(a.character.stats.runs).toBe(1); expect(g.s.rooms.rooms.size).toBe(0); expect(a.inMenu).toBe(true);
  });
  it('übernimmt die Leitung, wenn die bisherige geht', async () => { const g = await group('guardian', 'shade'), [a, b] = g.l; a.leaveCoop(); await g.sim(0.3); expect(b.lobby.role).toBe('host'); expect(b.startExpedition('woods', 'wanderer').ok).toBe(true); await g.sim(0.6); expect(b.session.state.run.phase).toBe('active'); b.abandonRun(); await g.sim(4.2); expect(b.screen).toBe('result'); });
  it('wartet nicht ewig auf eine Abrechnung und holt sie später', async () => {
    const g = await group('guardian', 'shade'), [, b] = g.l, w = await depart(g); const book = g.s.backend.bookRun.bind(g.s.backend); g.s.backend.bookRun = async () => null; w.endRun(true); await g.sim(14.5); expect(b.toasts.join()).toContain('in deinem Konto'); expect(b.screen).toBe('game'); expect(b.session.state.run.phase).toBe('hub'); expect(b.character.stats.runs).toBe(0);
    await book([...g.s.backend.runs.keys()][0]!, b.acc.id, { phase: 'victory', run: { regionId: 'woods', difficulty: 'wanderer', seed: 1, time: 9, cleared: [1], secrets: 0 }, loot: { xp: 5, resources: { gold: 10 }, items: [], kills: 0, damage: 0, healing: 0, downs: 0 }, story: [] }); b.quitToTitle(); await g.sim(5.5); expect(b.character.stats.runs).toBe(1);
  });
  it('merkt sich keinen Zwischenstand: Den Lauf verbucht der Server', async () => { const g = await group('guardian', 'shade'); await depart(g); await g.sim(16); for (const a of g.l) { a.touch(); a.flush(); await settle(); expect(a.saves.at(-1).openRun).toBeUndefined(); } });
  it('hält die gemeinsame Welt ohne Bild nicht an', async () => { const g = await group('guardian', 'shade'), w = await depart(g); g.l[0].lose(true); expect(g.l[0].system.lost).toBe(true); expect(g.l[0].paused).toBe(false); const t = w.state.time; await g.sim(0.5); expect(w.state.time).toBeGreaterThan(t); });
  it('ersetzt keinen Stand, mit dem hier weitergespielt wurde', async () => { const g = await group('guardian', 'shade'), [, b] = g.l; await depart(g); b.wire.onClose = null; b.wire.close(); b.asleep = true; await g.s.skip(200); const p = structuredClone(b.profile); p.resources.gold = 5000; const n = guest(g.s, 'shade', { account: b.acc, profile: p }); n.cloud.changed = () => true; n.resumeCoop(); g.l[1] = n; await g.sim(0.5); expect(n.profile.resources.gold).toBe(5000); });
  it('lädt bei veralteter Fassung neu und behält den Raum', async () => { const g = await group('guardian'), reload = vi.fn(); vi.stubGlobal('location', { ...location, reload }); vi.stubGlobal('sessionStorage', localStorage); (g.s.rooms as any).o.build = 'neu'; const c = guest(g.s, 'shade'); c.coop.h.build = 'alt'; const code = g.l[0].lobby.code; c.joinCoop(code); await settle(); await settle(); expect(reload).toHaveBeenCalledOnce(); expect(c.coop.hint).toBe(code); c.joinCoop(code); await settle(); await settle(); expect(reload).toHaveBeenCalledOnce(); expect(c.lobby.status).toBe('failed'); });
  it('bleibt nicht im Ergebnis hängen, wenn die Zuflucht vor der Abrechnung brennt', async () => {
    const g = await group('guardian', 'shade'), [, b] = g.l, w = await depart(g), pull = b.cloud.pull; let go = () => {}; b.cloud.pull = async () => { await new Promise<void>((ok) => { go = ok; }); return pull(); }; // Der Reiter schlief: Laufende, Abrechnung und neue Welt kommen auf einmal an
    b.asleep = true; const near = b.wire, hear = near.onReliable!, kept: string[] = []; near.onReliable = (x: string) => kept.push(x); w.endRun(true); await g.sim(4.2); near.onReliable = hear; for (const x of kept) hear(x); await settle(); go(); await settle(); b.asleep = false; await g.sim(0.3);
    expect(b.screen).toBe('result'); expect(b.character.stats.runs).toBe(1); b.returnToHub(); await g.sim(0.3); expect(b.screen).toBe('game'); expect(b.session.state.run.phase).toBe('hub'); await g.sim(0.3); expect(g.s.room().seats[1]!.link!.entered).toBe(true);
  });
  it('kehrt aus dem Ergebnis auch in eine Welt zurück, die schon betreten ist', async () => { const g = await group('guardian', 'shade'), [, b] = g.l; b.summary = {}; b.go('result'); b.returnToHub(); expect(b.screen).toBe('game'); expect(b.summary).toBeNull(); });
  it.each(['öffnet', 'folgt'])('%s einen anderen Raum, obwohl das Konto noch irgendwo sitzt', async (how) => {
    const g = await group('guardian', 'shade'), [a, b] = g.l, old = a.lobby.code, other = guest(g.s, 'arcanist'); other.hostCoop(); await settle(); await settle(); b.asleep = true; const n = guest(g.s, 'shade', { account: b.acc, profile: structuredClone(b.profile) }); if (how === 'öffnet') n.hostCoop(); else n.joinCoop(other.lobby.code); await settle(); await settle(); await g.sim(0.3);
    expect(n.lobby.error).toBeNull(); expect(n.lobby.role).toBe(how === 'öffnet' ? 'host' : 'client'); if (how === 'folgt') expect(n.lobby.code).toBe(other.lobby.code); else expect([old, other.lobby.code, '']).not.toContain(n.lobby.code); expect(a.lobby.players.length).toBe(1);
  });
  it('bricht erst auf, wenn ein laufendes Hochladen beim Server ist', async () => {
    const g = await group('guardian', 'shade'), [a] = g.l, push = a.cloud.push, start = vi.spyOn(a.coop, 'start'); let go = () => {}; a.cloud.push = async (p: any) => { await new Promise<void>((ok) => { go = ok; }); return push(p); }; a.act((_p: any, c: any) => { c.level = 5; return { ok: true }; }); await g.sim(1.6); expect(a.pushIn).toBeLessThanOrEqual(0);
    a.startExpedition('woods', 'wanderer'); await settle(); expect(start).not.toHaveBeenCalled(); go(); await settle(); await settle(); expect(start).toHaveBeenCalledOnce(); await g.sim(0.5); expect(g.s.world().players[0]!.level).toBe(5);
  });
  it('nimmt einen abgelehnten Charakterwechsel zurück, wenn der Aufbruch schneller war', async () => { const g = await group('guardian', 'shade'), [, b] = g.l, own = b.character.id; await depart(g); b.createCharacter('Mag', 'arcanist'); b.profile.activeCharacter = b.profile.characters.at(-1).id === own ? own : b.profile.characters.at(-1).id; b.coop.refused('in_run', 'Während einer Expedition geht das nicht.'); expect(b.character.id).toBe(own); });
  it('nennt den Grund, wenn der Dienst fehlt oder die Anmeldung', async () => {
    const s = serve(), a = guest(s, 'guardian'); a.env.down = true; a.hostCoop(); await play(s, [a], 2); expect(a.lobby.status).toBe('opening'); await play(s, [a], 24); expect(a.lobby).toMatchObject({ status: 'failed', error: expect.stringContaining('nicht erreichbar') });
    const b = guest(s, 'shade'); b.env.down = true; b.cloud.check = async () => 'unauthorized'; b.hostCoop(); await play(s, [b], 1); expect(b.lobby.error).toContain('Melde dich an'); b.cloud.online = false; b.hostCoop(); await settle(); expect(b.lobby.status).toBe('failed');
  });
});

describe('Lobby und Import', () => {
  it('kehrt nach dem Neuladen in den Raum zurück, lässt aber einer fremden Einladung den Vortritt', () => {
    const fresh = (cls: string | null, invite: string | null, hint = 'ABCDEF') => { const a = make(cls, newProfile(), undefined, { connect: () => new Wire(), now: () => 0, every: () => () => {}, page: '', store: { getItem: () => hint || null, setItem() {}, removeItem() {} } }); vi.spyOn(a.coop, 'resume').mockReturnValue(undefined); a.invite = invite; return a; };
    const a = fresh('guardian', null); expect(a.resumeCoop()).toBe(true); expect(a.screen).toBe('lobby'); expect(a.coop.resume).toHaveBeenCalledOnce(); const own = fresh('guardian', 'ABCDEF'); expect(own.resumeCoop()).toBe(true); expect(own.invite).toBeNull();
    for (const b of [fresh('guardian', 'GHJKMN'), fresh(null, null), fresh('guardian', null, '')]) { expect(b.resumeCoop()).toBe(false); expect(b.screen).toBe('title'); expect(b.coop.resume).not.toHaveBeenCalled(); }
  });
  it('meldet sich beim Zurückkehren auf die Seite sofort wieder an', () => { const a = make(), wake = vi.spyOn(a.coop, 'wake'); hidden = true; events.visibilitychange!(); expect(wake).not.toHaveBeenCalled(); hidden = false; events.visibilitychange!(); expect(wake).toHaveBeenCalledOnce(); });
  it('blockiert nach gescheitertem Beitritt den Solo-Start nicht', () => { const a = make(); a.joinCoop('ABC'); expect(a.lobby.status).toBe('failed'); a.go('title'); expect(a.startExpedition('woods', 'wanderer')).toEqual({ ok: true }); expect(a.screen).toBe('game'); expect(a.session.role).toBe('solo'); expect(a.lobby.role).toBeNull(); });
  it('leitet ohne Charakter zur Erstellung und behält die Einladung', () => { const a = make(null); a.invite = 'ABCDEF'; for (const f of [() => a.joinCoop('ABCDEF'), () => a.hostCoop()]) { a.go('lobby'); f(); expect(a.screen).toBe('create'); expect(a.lobby.status).toBe('offline'); } expect(a.invite).toBe('ABCDEF'); expect(history.replaceState).not.toHaveBeenCalled(); });
  it('lässt den Spielstand bei unbrauchbarem Import unberührt', () => {
    const a = make(), old = a.profile; for (const t of ['{}', 'null', 'kein json']) expect(a.importSave(t).ok).toBe(false); expect(a.profile).toBe(old);
    for (const p of [{}, null, { ...newProfile(), settings: undefined }]) { a.store.importText = () => p; expect(a.importSave('x').ok).toBe(false); expect(a.profile).toBe(old); } a.saveT = 20; a.frame(0.016); expect(a.saves.at(-1).characters.length).toBe(1);
  });
  it('beendet beim Import Welt und Raum', async () => { const g = await group('guardian'), a = g.l[0]; expect(a.importSave(a.exportSave()).ok).toBe(true); expect(a.session).toBeNull(); expect(a.screen).toBe('title'); expect(a.lobby.role).toBeNull(); await g.sim(0.2); expect(g.s.rooms.rooms.size).toBe(0); });
});

describe('Speichern und Basis', () => {
  it('speichert Änderungen gebündelt nach kurzer Zeit, neue Charaktere sofort', () => {
    const a = make(), n = a.saves.length; expect(n).toBeGreaterThan(0); for (let i = 0; i < 5; i++) a.act((p: any) => { p.resources.gold = i + 1; return { ok: true }; }); expect(a.saves.length).toBe(n);
    for (let i = 0; i < 60; i++) a.frame(1 / 60); expect(a.saves.length).toBe(n + 1); expect(a.saves.at(-1).resources.gold).toBe(5);
  });
  it('speichert Einstellungen ebenso zeitnah', () => { const a = make(), n = a.saves.length; for (let i = 0; i < 5; i++) a.updateSettings((x: any) => { x.shake = i / 10; }); expect(a.saves.length).toBe(n); for (let i = 0; i < 60; i++) a.frame(1 / 60); expect(a.saves.length).toBe(n + 1); expect(a.saves.at(-1).settings.shake).toBe(0.4); });
  it('erlaubt das Laden einer neuen Fassung nur im Hauptmenü und nur mit gesichertem Stand', async () => {
    const a = make(); expect(a.inMenu).toBe(true); a.uiBusy = () => true; expect(a.inMenu).toBe(false); a.uiBusy = () => false; a.enterHub(); expect(a.inMenu).toBe(false); a.startExpedition('woods', 'wanderer'); expect(a.inMenu).toBe(false); a.quitToTitle(); expect(a.inMenu).toBe(a.screen === 'title');
    const n = a.saves.length; a.touch(); expect(await a.flush()).toBe(true); expect(a.saves.length).toBe(n + 1); const log = vi.spyOn(console, 'error').mockImplementation(() => {}); a.store.save = async () => { throw new Error('voll'); }; a.touch(); expect(await a.flush()).toBe(false); log.mockRestore();
    const g = await group('guardian'); expect(g.l[0].inMenu).toBe(false);
  });
  it('meldet einen Speicherfehler einmal je Störung', async () => {
    const a = make(), log = vi.spyOn(console, 'error').mockImplementation(() => {}); let broken = true; a.store.save = async () => { if (broken) throw new Error('voll'); };
    const save = async () => { a.touch(); a.save(); await Promise.resolve(); await Promise.resolve(); }, count = () => a.toasts.filter((t: string) => t.startsWith('Speichern fehlgeschlagen')).length;
    await save(); await save(); expect(count()).toBe(1); broken = false; await save(); broken = true; await save(); expect(count()).toBe(2); log.mockRestore();
  });
  it('zeigt einen Ausbau sofort und lässt den Spieler an seinem Platz', () => {
    const a = make(); a.enterHub(); a.frame(0.016); const old = a.session, me = old.world.actor(old.localId), at = old.world.freeSpot(me.x + 3, me.z + 2, me.radius); me.x = at.x; me.z = at.z;
    a.act((p: any) => { p.hub.buildings.forge = 1; return { ok: true }; }); const w = a.session.world, now = w.actor(a.session.localId); expect(a.session).not.toBe(old); expect(w.state.spec.buildings.forge).toBe(1); expect(Math.hypot(now.x - at.x, now.z - at.z)).toBeLessThan(1.5);
    const same = a.session; a.act((p: any) => { p.resources.gold = 9; return { ok: true }; }); expect(a.session).toBe(same);
  });
  it('stellt eine Sicherung wieder her und bleibt bei Fehlern beim alten Stand', async () => {
    const a = make(), other = newProfile(); other.resources.gold = 77; a.store.restore = async (id: string) => { if (id !== 'x') throw new Error('fehlt'); return other; }; const log = vi.spyOn(console, 'error').mockImplementation(() => {}), old = a.profile;
    expect((await a.restoreBackup('y')).ok).toBe(false); expect(a.profile).toBe(old); a.enterHub(); expect(await a.restoreBackup('x')).toEqual({ ok: true }); expect(a.profile.resources.gold).toBe(77); expect([a.session, a.screen]).toEqual([null, 'title']); log.mockRestore();
  });
});

describe('Laufende', () => {
  it('nimmt offene Dialoge bei Laufende zurück, ohne die Wahl auszuführen', () => {
    const { a, w } = solo(), id = a.session.localId; let picked = 0; DialogHandlers.add('test_end', () => { picked++; });
    const open = (n: string) => w.openDialog(id, { id: n, title: '', text: '', kind: 'choice', options: [{ id: 'a', label: 'A' }] }, 'test_end'); open('eins'); w.command(id, { cmd: 'dialog', dialogId: 'eins', option: 'a' }); expect(picked).toBe(1);
    w.drain(); open('zwei'); w.endRun(false); const ev = w.drain(); expect(ev.filter((e: any) => e.type === 'dialogClose').map((e: any) => e.id)).toEqual(['zwei']); expect(ev.at(-1).type).toBe('runEnd');
    w.command(id, { cmd: 'dialog', dialogId: 'zwei', option: 'a' }); open('drei'); w.command(id, { cmd: 'dialog', dialogId: 'drei', option: 'a' }); expect(picked).toBe(1);
  });
});

describe('Funde der Reise anlegen', () => {
  const carried = (a: any) => [...Object.values(a.character.equipment), ...a.character.inventory].map((i: any) => i.uid), once = (a: any, uid: string) => expect(carried(a).filter((u) => u === uid)).toHaveLength(1);
  it('allein: gilt sofort in der Welt, wird mit dem Zwischenstand gesichert und bleibt nach der Niederlage', async () => {
    const { a, w } = solo(), l = w.lootOf(a.session.localId), helm = item({ slot: 'helm', rarity: 'common' }), rest = Array.from({ length: 6 }, () => item({ rarity: 'epic' })), me = w.actor(a.session.localId); l.items.push(helm, ...rest); const armor = me.stats.armor, old = a.character.equipment.helm?.uid;
    expect((await a.wearFind('fremd')).ok).toBe(false); expect(await a.wearFind(helm.uid)).toMatchObject({ ok: true }); expect(a.character.equipment.helm.uid).toBe(helm.uid); expect(me.stats.armor).toBeGreaterThan(armor); if (old) once(a, old); expect((await a.wearFind(helm.uid)).ok).toBe(false);
    for (let i = 0; i < 60; i++) a.frame(1 / 60); const saved = a.saves.at(-1); expect(saved.openRun.loot.claimed).toEqual([helm.uid]); expect(saved.characters[0].equipment.helm.uid).toBe(helm.uid); // beides in einem Speichervorgang
    const b = make(null, JSON.parse(JSON.stringify(saved))); once(b, helm.uid); expect(b.character.equipment.helm.uid).toBe(helm.uid); expect(b.system.recovered.summary).toMatchObject({ itemsLost: 0 }); for (const r of rest) once(b, r.uid); expect(b.profile.openRun).toBeUndefined();
    w.endRun(false); a.quitToTitle(); once(a, helm.uid); expect(a.summary.itemsWorn).toHaveLength(1); expect(new Set(carried(a)).size).toBe(carried(a).length); expect((await a.wearFind(rest[0]!.uid)).ok).toBe(false);
  });
  const finds = async (g: Awaited<ReturnType<typeof group>>, w: any, i: number, ...items: any[]) => { w.lootOf(w.players[i].id).items.push(...items); await g.sim(0.4); };
  /** Anlegen, während die Welt weiterläuft */ const wear = async (g: Awaited<ReturnType<typeof group>>, a: any, uid: string) => { let r: any = null; void a.wearFind(uid).then((x: any) => { r = x; }); for (let i = 0; i < 60 && !r; i++) { await g.sim(0.1); await settle(); } return r; };
  it('im Raum: der Server legt an, Browser und Konto stimmen danach überein', async () => {
    const g = await group('guardian', 'shade'), [a, b] = g.l, w = await depart(g), helm = item({ slot: 'helm', rarity: 'rare' }); await finds(g, w, 0, helm, item({ slot: 'boots' })); expect(a.session.state.run.loot[a.session.localId].items).toHaveLength(2);
    expect((await b.wearFind(helm.uid)).ok).toBe(false); expect(await wear(g, a, helm.uid)).toMatchObject({ ok: true }); expect(a.character.equipment.helm.uid).toBe(helm.uid); expect(g.s.backend.profile(a.acc.id)!.characters[0]!.equipment.helm!.uid).toBe(helm.uid); await g.sim(0.4); expect(w.players[0]!.stats.armor).toBeCloseTo(a.session.state.actors.find((x: any) => x.id === a.session.localId).stats.armor);
    expect(a.act(() => ({ ok: true })).ok).toBe(true); await g.sim(1.5); expect(a.toasts.join()).not.toContain('Widerspruch'); w.endRun(false); await g.sim(4.5); once(a, helm.uid); expect(a.summary.itemsWorn).toHaveLength(1); expect(a.summary.itemsKept).toHaveLength(1); expect(g.s.errors).toEqual([]);
  });
  it('im Raum: eine offene Änderung geht vorher hinüber, ein Verlassen gleich danach führt zu keiner Wahl zwischen Ständen', async () => {
    const g = await group('guardian', 'shade'), [a] = g.l, w = await depart(g), helm = item({ slot: 'helm', rarity: 'rare' }); await finds(g, w, 0, helm); a.act((_p: any, c: any) => { c.inventory.push(item({ slot: 'ring' })); return { ok: true }; }); expect(await wear(g, a, helm.uid)).toMatchObject({ ok: true });
    const spare = a.character.inventory.at(-1).uid; a.act((_p: any, c: any) => { c.inventory.reverse(); return { ok: true }; }); let choice = false; const adopt = a.account.adoptBooked; a.account.adoptBooked = async (r: any) => { const q = await adopt.call(a.account, r); choice ||= !q.ok; return q; };
    a.leaveCoop(); for (let i = 0; i < 20; i++) { await settle(); await g.sim(0.1); } expect(choice).toBe(false); once(a, helm.uid); once(a, spare); expect(a.character.stats.runs).toBe(1);
  });
  it('im Raum: verlässt erst, wenn auch ein schon laufendes Hochladen angekommen ist', async () => {
    const g = await group('guardian', 'shade'), [a] = g.l, w = await depart(g), ready = a.account.ready; void w; let free = () => {}; const held = new Promise<void>((ok) => { free = ok; }), push = a.cloud.push; a.cloud.push = async (p: any) => { const q = structuredClone(p); await held; return push(q); }; let lane: Promise<unknown> = Promise.resolve(); a.account.ready = () => { const r = lane.then(() => ready.call(a.account)); lane = r.catch(() => {}); return r; };
    a.act((_p: any, c: any) => { c.inventory.push(item({ slot: 'ring' })); return { ok: true }; }); await g.sim(1.2); expect(a.pushIn).toBe(0); expect(a.syncing).toBeTruthy(); const spare = a.character.inventory.at(-1).uid; a.leaveCoop(); for (let i = 0; i < 5; i++) { await settle(); await g.sim(0.1); } expect(g.s.backend.unseen(a.acc.id)).toEqual([]); // der Server wartet noch
    free(); for (let i = 0; i < 20; i++) { await settle(); await g.sim(0.1); } expect(a.screen).toBe('result'); once(a, spare); expect(a.character.stats.runs).toBe(1); expect(g.s.backend.profile(a.acc.id)!.characters[0]!.inventory.map((i) => i.uid)).toContain(spare);
  });
  it('im Raum: eine Zusage nach Ablauf der Frist gilt doch noch', async () => {
    const g = await group('guardian', 'shade'), [a] = g.l, w = await depart(g), helm = item({ slot: 'helm', rarity: 'rare' }); await finds(g, w, 0, helm); a.coop.wear = async (uid: string, slot: any, rev: number) => { delete a.coop.wear; late = () => a.coop.send({ t: 'wear', uid, slot, rev }); return null; }; let late = () => {};
    expect(await wear(g, a, helm.uid)).toEqual({ ok: false, message: 'Der Server antwortet nicht. Der Fund liegt weiter bei deiner Beute.' }); expect(carried(a)).not.toContain(helm.uid); late(); await g.sim(1); once(a, helm.uid); expect(a.character.equipment.helm.uid).toBe(helm.uid); expect(a.act(() => ({ ok: true })).ok).toBe(true); w.endRun(false); await g.sim(4.5); once(a, helm.uid);
  });
  it('bricht mit randvollem Gepäck nicht auf, allein nicht und nicht im Raum', async () => {
    const full = (a: any) => { a.character.inventory = Array.from({ length: BAG_FULL }, () => item()); a.touch(); }, s = make(); full(s); expect(s.startExpedition('woods', 'wanderer')).toMatchObject({ ok: false, message: expect.stringContaining('randvoll') }); s.character.inventory.pop(); expect(s.startExpedition('woods', 'wanderer').ok).toBe(true);
    const g = await group('guardian', 'shade'), [a, b] = g.l; full(b); await g.sim(1.6); expect(a.startExpedition('woods', 'wanderer').ok).toBe(true); await g.sim(0.5); expect(a.session.state.run.phase).toBe('hub'); expect(a.toasts.join()).toContain('Nshade muss erst Platz im Gepäck schaffen'); b.character.inventory.pop(); b.touch(); await g.sim(2.2); a.startExpedition('woods', 'wanderer'); await g.sim(0.8); expect(a.session.state.run.phase).toBe('active');
  }, 30_000);
  it('im Raum: reißt die Leitung ab, bleibt der Fund genau einmal da', async () => {
    for (const lost of ['Anfrage', 'Antwort']) {
      const g = await group('guardian', 'shade'), [a] = g.l, w = await depart(g), helm = item({ slot: 'helm', rarity: 'rare' }); await finds(g, w, 0, helm); const t = a.coop.t, send = t.sendReliable.bind(t), hear = t.onReliable;
      if (lost === 'Anfrage') t.sendReliable = (x: string) => { if (JSON.parse(x).t === 'wear') t.close(); else send(x); }; else t.onReliable = (x: string) => { if (JSON.parse(x).t === 'worn') t.close(); else hear(x); };
      const r = await wear(g, a, helm.uid); expect(r.ok).toBe(lost === 'Antwort'); await g.sim(3); expect(a.lobby.status).toBe('connected'); expect(a.act(() => ({ ok: true })).ok).toBe(true); expect(carried(a).filter((u) => u === helm.uid)).toHaveLength(lost === 'Antwort' ? 1 : 0);
      if (lost === 'Anfrage') expect(await wear(g, a, helm.uid)).toMatchObject({ ok: true }); w.endRun(false); await g.sim(4.5); once(a, helm.uid); expect(a.character.equipment.helm.uid).toBe(helm.uid); expect(g.s.errors).toEqual([]);
    }
  }, 30_000);
  it('im Raum: was der Browser erfindet, trägt die Figur in der Expedition nicht', async () => {
    const g = await group('guardian', 'shade'), [a] = g.l, w = await depart(g), helm = item({ slot: 'helm' }), fake = item({ slot: 'chest', rarity: 'mythic', itemLevel: 50 }); await finds(g, w, 0, helm); const power = w.players[0]!.stats.maxHp;
    a.act((_p: any, c: any) => { c.equipment.chest = fake; return { ok: true }; }); await g.sim(2); expect(w.players[0]!.stats.maxHp).toBe(power); expect(w.players[0]!.setup!.look.armorTier).toBeLessThan(5);
  });
});

describe('Laden hinter dem Ladebild', () => {
  /** Ladebild von Hand: `paint` meldet, dass es auf dem Schirm steht */
  const veil = (a: any, auto = false) => { const c: any = { up: false, views: [], lowered: 0, waits: [], raise: (v: any) => { c.up = true; c.views.push(v); return auto ? Promise.resolve() : new Promise<void>((ok) => c.waits.push(ok)); }, lower: () => { if (c.up) c.lowered++; c.up = false; }, paint: async () => { for (const w of c.waits.splice(0)) w(); await rest(); } }; a.curtain = c; return c; };
  const rest = async () => { for (let i = 0; i < 6; i++) await new Promise((ok) => setTimeout(ok, 0)); }, look = (a: any, n = 2) => { for (let i = 0; i < n; i++) a.frame(1 / 60); };
  const built = (a: any) => { const log: string[] = []; a.render.setLevel = (m: any) => void log.push(m?.regionId ?? '-'); return log; };

  it('zeigt es, bevor gebaut wird, und räumt es erst nach den ersten fertigen Bildern weg', async () => {
    const a = make(), c = veil(a), log = built(a), drawn = vi.fn(); a.render.frame = drawn; a.enterHub(); await rest(); look(a);
    expect([a.screen, a.session, log, c.up, drawn.mock.calls.length]).toEqual(['loading', null, [], true, 0]); expect(c.views).toEqual([{ place: 'hub', why: undefined }]);
    await c.paint(); expect([a.screen, a.session.map.regionId, log, c.up]).toEqual(['game', 'hub', ['hub'], true]); look(a, 1); expect(c.up).toBe(true); look(a, 1); expect([c.up, c.lowered, drawn.mock.calls.length]).toEqual([false, 1, 2]);
  });
  it('hält die Welt an, solange man sie nicht sieht', async () => { const a = make(), c = veil(a); built(a); a.startExpedition('woods', 'wanderer'); await c.paint(); const at = a.session.state.time; look(a, 2); expect(a.session.state.time).toBe(at); look(a, 2); expect(a.session.state.time).toBeGreaterThan(at); });
  it('startet kein zweites Mal', async () => {
    const a = make(), c = veil(a), log = built(a); a.profile.story.unlockedRegions = ['woods', 'valtheris']; expect(a.startExpedition('woods', 'wanderer').ok).toBe(true); expect(a.startExpedition('valtheris', 'wanderer').ok).toBe(false); a.enterHub(); a.returnToHub();
    await c.paint(); look(a); expect([log, c.views.length, a.session.map.regionId, a.character.stats.runs]).toEqual([['woods'], 1, 'woods', 0]);
  });
  it('gibt bei einem Fehler im Aufbau den Titel frei, und danach geht es wieder', async () => {
    const a = make(), c = veil(a), say = vi.spyOn(console, 'error').mockImplementation(() => {}); a.render.setLevel = (m: any) => { if (m) throw new Error('kein Speicher'); };
    a.enterHub(); await c.paint(); expect([a.screen, a.session, c.up]).toEqual(['title', null, false]); expect(a.toasts.at(-1)).toMatch(/ließ sich nicht aufbauen/); expect(say).toHaveBeenCalled();
    built(a); a.enterHub(); await c.paint(); look(a); expect([a.screen, c.up]).toEqual(['game', false]); say.mockRestore();
  });
  it('bleibt auch dann nicht stehen, wenn nach dem Aufbau kein Bild mehr gelingt', async () => {
    const a = make(), c = veil(a); built(a); a.enterHub(); await c.paint(); a.render.frame = () => { throw new Error('Bild'); }; const late = performance.now() + 6100, clock = vi.spyOn(performance, 'now');
    expect(() => look(a, 1)).toThrow(); expect(c.up).toBe(true); clock.mockReturnValue(late); expect(() => look(a, 1)).toThrow(); expect(c.up).toBe(false); clock.mockRestore();
  });
  it('baut in Schritten und räumt Halbfertiges ab, wenn es anders kommt', async () => {
    const a = make(), c = veil(a); let steps = 0, tidy = 0; built(a); a.render.raiseLevel = function* () { try { for (;;) { steps++; const until = performance.now() + 30; while (performance.now() < until); yield; } } finally { tidy++; } };
    a.enterHub(); await c.paint(); expect(steps).toBeGreaterThan(1); expect(a.screen).toBe('loading'); a.quitToTitle(); await rest(); const n = steps; await rest(); expect([steps - n, tidy, a.screen, a.session, c.up]).toEqual([0, 1, 'title', null, false]);
  });
  it('gilt auch für den Weg zurück zum Titel', async () => {
    const a = make(); a.enterHub(); const c = veil(a), back = vi.fn(); a.render.setBackdrop = back; a.quitToTitle(); expect([c.up, a.screen, a.session, back.mock.calls.length]).toEqual([true, 'loading', null, 0]); await c.paint(); look(a); expect([a.screen, c.up, back.mock.calls.length]).toEqual(['title', false, 1]);
  });
  it('deckt in den Menüs nur zu, was wirklich dauert', async () => {
    const a = make(), c = veil(a), slow = (ms: number) => { a.render.setBackdrop = () => { const until = performance.now() + ms; while (performance.now() < until); }; }; a.go('create'); expect(a.screen).toBe('loading'); await c.paint(); look(a); expect([a.screen, c.up]).toEqual(['create', false]);
    a.go('title'); a.go('create'); a.go('select'); expect([a.screen, c.views.length]).toEqual(['select', 1]); slow(230); a.go('title'); expect(c.views.length).toBe(1); a.go('select'); a.go('title'); expect([a.screen, c.views.at(-1)]).toEqual(['loading', { place: 'title' }]); await c.paint(); look(a); expect(a.screen).toBe('title');
  });
  it('baut die Zuflucht unter dem offenen Fenster um, der Held bleibt an seinem Platz', async () => {
    const a = make(); a.enterHub(); const p = a.session.world.players.find((x: any) => x.id === a.session.localId); p.x += 1.5; const at = [p.x, p.z], old = a.session, c = veil(a); a.rebuildHub(); expect(c.views).toEqual([{ place: 'hub', why: 'build' }]); expect(a.session).toBe(old);
    await c.paint(); const q = a.session.world.players.find((x: any) => x.id === a.session.localId); expect(a.session).not.toBe(old); expect(Math.hypot(q.x - at[0]!, q.z - at[1]!)).toBeLessThan(0.6);
  });

  it('hält im Raum niemanden auf: Wer noch lädt, kommt nach', async () => {
    const g = await group('guardian', 'arcanist'), [a, b] = g.l, c = veil(b); built(b); expect(a.startExpedition('woods', 'wanderer').ok).toBe(true); await settle(); await g.sim(0.5);
    expect([a.screen, a.session.map.regionId]).toEqual(['game', 'woods']); expect([b.screen, c.up, c.views.at(-1).place]).toEqual(['loading', true, 'woods']); const w = g.s.world(), t = w.state.time; await g.sim(1); expect(w.state.time).toBeGreaterThan(t);
    await c.paint(); await c.paint(); await settle(); await g.sim(0.5); expect([b.screen, b.session.map.regionId, c.up]).toEqual(['game', 'woods', false]); expect(b.session.state.actors.some((x: any) => x.id === b.session.localId)).toBe(true);
  });
  it('gibt im Raum wieder frei, wenn die Leitung beim Laden abreißt, und kommt danach doch an', async () => {
    const g = await group('guardian', 'arcanist'), [a, b] = g.l, c = veil(b); built(b); a.startExpedition('woods', 'wanderer'); await settle(); await g.sim(0.3); expect(c.up).toBe(true);
    b.coop.t.close(); await settle(); expect([c.up, b.screen]).toEqual([false, 'game']); await g.sim(3); await settle(); expect(c.up).toBe(true); await c.paint(); await c.paint(); await settle(); await g.sim(0.5); expect([b.screen, b.session.map.regionId, c.up]).toEqual(['game', 'woods', false]);
  });
  it('schließt es, wenn der Platz beim Laden verloren geht', async () => {
    const g = await group('guardian', 'arcanist'), [a, b] = g.l, c = veil(b); built(b); a.startExpedition('woods', 'wanderer'); await settle(); await g.sim(0.3); expect(b.screen).toBe('loading'); b.leaveCoop(); await c.paint(); await settle(); look(b); expect([c.up, b.session, b.screen === 'loading']).toEqual([false, null, false]);
  });
});
