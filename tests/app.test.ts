import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import type { App as AppType } from '../src/app/App';
import { newProfile } from '../src/meta/profile';
import { createSaveStore } from '../src/meta/save';
import { DialogHandlers } from '../src/sim/registry';
import { emptyInput } from '../src/sim/World';

// Zwei vollständige Apps über Loopback; nur WebRTC und Vermittlung sind ersetzt.
vi.mock('../src/net/WebRTCTransport', async () => { const { LoopbackTransport } = await import('../src/net/transport'); return { WebRTCTransport: class extends LoopbackTransport { onCandidate = null; constructor() { super({ latency: 0.04, jitter: 0, loss: 0, random: () => 0.5 }); } } }; });
const events: Record<string, () => void> = {}; let hidden = false; const store = new Map<string, string>();
beforeEach(() => {
  hidden = false; store.clear(); const on = (t: string, f: () => void) => { const old = events[t]; events[t] = () => { old?.(); f(); }; }; for (const k in events) delete events[k];
  vi.stubGlobal('window', globalThis); vi.stubGlobal('location', { search: '', origin: 'x', pathname: '/' }); vi.stubGlobal('history', { replaceState: vi.fn() }); vi.stubGlobal('addEventListener', on); vi.stubGlobal('document', { addEventListener: on, get hidden() { return hidden; } });
  vi.stubGlobal('sessionStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
});
const apps: any[] = []; afterEach(() => { for (const a of apps.splice(0)) a.coop.leave(); vi.unstubAllGlobals(); });

const { App } = await import('../src/app/App');
function make(cls: string | null = 'guardian', profile = newProfile()): any {
  const n = () => {}, st = createSaveStore([]), saves: any[] = []; st.save = async (p) => void saves.push(structuredClone(p));
  const a: any = new App(profile, st, { setLevel: n, setBackdrop: n, frame: n, handle: n, resize: n, applySettings: (s: any) => s.quality } as any, { sample: () => emptyInput(), applySettings: n } as any, { handle: n, update: n, applySettings: n } as any);
  a.saves = saves; a.toasts = []; a.on('toast', (t: any) => a.toasts.push(t.text)); if (cls) a.createCharacter('N' + cls, cls); a.go('title'); apps.push(a); return a as AppType;
}
function link(h: any, c: any, first = true) {
  if (first) { if (!h.coop.active) h.coop.lobby = { ...h.coop.lobby, role: 'host', status: 'waiting' }; if (!c.coop.active) c.coop.lobby = { ...c.coop.lobby, role: 'client', status: 'connecting' }; }
  const ht = h.coop.make([], null, true), ct = c.coop.make([], null, false); ht.peer = ct; ct.peer = ht; ct.onOpen(); return { ht, ct };
}
const sim = (d: any, sec: number, o: { host?: boolean; guest?: boolean } = {}) => { for (let i = 0; i < Math.round(sec * 60); i++) { if (o.host !== false) d.h.frame(1 / 60); if (o.guest !== false) d.c.frame(1 / 60); d.l.ht.advance(1 / 60); d.l.ct.advance(1 / 60); } };
function duo() { const d: any = { h: make(), c: make('arcanist') }; d.h.go('lobby'); d.c.go('lobby'); d.l = link(d.h, d.c); sim(d, 0.2); d.h.setReady(true); d.c.setReady(true); sim(d, 0.4); expect([d.h.screen, d.c.screen]).toEqual(['game', 'game']); return d; }
/** Expedition ohne Gegner; der Gast hat 500 XP und 300 Gold im Lauf. */
function run(d: any) { d.h.startExpedition('woods', 'wanderer'); sim(d, 0.5); const w = d.h.session.world; w.mem.spawned = Object.fromEntries(w.map.rooms.map((r: any) => [r.id, true])); const id = d.h.coop.link.player.id; w.lootOf(id).xp = 500; w.lootOf(id).resources.gold = 300; return { w, id }; }
const solo = () => { const a = make(); a.startExpedition('woods', 'wanderer'); a.frame(0.016); const w = a.session.world; w.lootOf(a.session.localId).resources.gold = 300; w.lootOf(a.session.localId).xp = 10; return { a, w }; };
const booked = (a: any) => [a.character.stats.runs, a.profile.resources.gold > 0];
const buddies = (a: any) => a.session.state.actors.filter((x: any) => x.kind === 'companion').length;

describe('Laufabrechnung', () => {
  it('rechnet den Gast ab, wenn der Host sofort weiterklickt', () => {
    const d = duo(), { w } = run(d); w.endRun(true); while (d.h.screen === 'game') sim(d, 1 / 60); d.h.returnToHub(); sim(d, 0.5);
    expect(d.c.screen).toBe('result'); expect(d.c.summary.victory).toBe(true); expect(booked(d.c)).toEqual([1, true]); d.c.returnToHub(); expect(d.c.session.state.run.phase).toBe('hub'); sim(d, 0.2); expect(d.c.character.stats.runs).toBe(1);
  });
  it('rechnet den Gast ab, dessen Tab beim Laufende keine Bilder zeichnet', () => { const d = duo(), { w } = run(d); w.endRun(true); sim(d, 3.2, { guest: false }); d.h.returnToHub(); sim(d, 0.2, { guest: false }); expect(d.c.screen).toBe('result'); expect(d.c.summary.victory).toBe(true); expect(booked(d.c)).toEqual([1, true]); });
  it('rechnet einen Sieg ab, wenn der Gast vor dem Eintreffen des Endes geht', () => { const d = duo(), { w } = run(d); w.endRun(true); d.h.frame(1 / 60); sim(d, 0.06, { guest: false }); d.c.quitToTitle(); expect(d.c.summary.victory).toBe(true); expect(d.c.character.stats.runs).toBe(1); });
  it('rechnet einen Lauf ab, der während der Trennung endete und dessen Welt der Host schon verlassen hat', () => {
    const d = duo(), { w } = run(d); d.l.ht.close(); sim(d, 0.1); w.endRun(true); sim(d, 3.2); d.h.returnToHub(); sim(d, 0.1); d.l = link(d.h, d.c, false); sim(d, 0.5); expect(d.c.screen).toBe('result'); expect(d.c.summary.victory).toBe(true); expect(booked(d.c)).toEqual([1, true]);
  });
  it('rechnet nach einem Neuladen genau einmal ab', () => {
    const d = duo(), { w } = run(d); clearInterval(d.c.coop.timer); d.c.coop.t.onClose = null; const profile = structuredClone(d.c.profile); d.l.ht.close(); w.endRun(true); for (let i = 0; i < 190; i++) d.h.frame(1 / 60); d.h.returnToHub();
    const rejoin = (p: any) => { d.c = make(null, p); d.c.coop.lobby = { ...d.c.coop.lobby, role: 'client', status: 'connecting', code: '' }; d.c.coop.seat = JSON.parse(store.get('rogue-duo-eclipse-seat') ?? 'null') ?? seat; d.l = link(d.h, d.c, false); sim(d, 0.4); };
    const seat = d.c.coop.seat; rejoin(profile); expect(d.c.screen).toBe('result'); expect(booked(d.c)).toEqual([1, true]); const after = structuredClone(d.c.profile); d.l.ht.close(); sim(d, 0.1); rejoin(after); expect(d.c.character.stats.runs).toBe(1); expect(d.c.screen).toBe('game');
  });
  it('rechnet auch einen Lauf ab, der ganz ablief, während der Gast noch auf dem Ergebnisbildschirm stand', () => {
    const d = duo(); for (let i = 0; i < 2; i++) { const { w } = run(d); w.endRun(true); sim(d, 3.6); d.h.returnToHub(); sim(d, 0.3); } expect(d.c.screen).toBe('result'); expect(d.c.character.stats.runs).toBe(2); d.c.returnToHub(); expect(d.c.session.state.run.phase).toBe('hub');
    run(d).w.endRun(true); sim(d, 3.6); run(d).w.endRun(true); sim(d, 3.6); d.c.quitToTitle(); expect(d.c.character.stats.runs).toBe(4); expect(d.c.nextWorld).toBeNull();
  });
  it('gibt die Belohnung auch beim Verlassen in den Sekunden nach dem Sieg', () => { const { a, w } = solo(); w.endRun(true); a.frame(0.016); a.quitToTitle(); expect(booked(a)).toEqual([1, true]); expect(a.profile.story.bosses).not.toEqual({}); expect(a.saves.at(-1).characters[0].stats.runs).toBe(1); });
  it('wertet das Verlassen mitten im Lauf als Abbruch', () => { const { a } = solo(); a.quitToTitle(); expect(a.summary.victory).toBe(false); expect(a.character.stats.runs).toBe(1); expect(a.profile.resources.gold).toBeGreaterThan(0); expect(a.profile.resources.gold).toBeLessThan(300); });
  it.each(['pagehide', 'visibilitychange'])('sichert einen beendeten Lauf bei %s, ohne ihn danach doppelt zu zählen', (type) => {
    const { a, w } = solo(); w.endRun(true); a.frame(0.016); hidden = true; events[type]!(); expect(a.saves.at(-1).characters[0].stats.runs).toBe(1); expect(a.saves.at(-1).resources.gold).toBeGreaterThan(0); expect(a.character.stats.runs).toBe(0);
    hidden = false; a.setPaused(false); w.lootOf(a.session.localId).resources.gold = 340; for (let i = 0; i < 200; i++) a.frame(1 / 60); expect(a.screen).toBe('result'); expect(a.character.stats.runs).toBe(1); expect(a.summary.kept.gold).toBeGreaterThanOrEqual(340); expect(a.saves.at(-1).characters[0].stats.runs).toBe(1);
  });
});

describe('Charakterdaten im Duo', () => {
  it('meldet dem Host Aufstiege aus der Abrechnung', () => { const d = duo(), { w } = run(d); w.endRun(true); sim(d, 3.6); expect(d.c.character.level).toBeGreaterThan(1); d.c.returnToHub(); d.h.returnToHub(); sim(d, 0.3); expect(d.h.coop.link.player.level).toBe(d.c.character.level); expect(d.c.session.me.level).toBe(d.c.character.level); });
  it('meldet dem Host einen Charakterwechsel in der Lobby', () => { const d: any = { h: make(), c: make('arcanist') }; d.l = link(d.h, d.c); sim(d, 0.2); d.c.createCharacter('Neu', 'guardian'); sim(d, 0.2); expect(d.h.lobby.players[1].classId).toBe('guardian'); d.h.setReady(true); d.c.setReady(true); sim(d, 0.3); expect(d.h.coop.link.player.defId).toBe('guardian'); });
  it('schickt je Änderung genau ein Setup', () => { const d = duo(), sent = vi.spyOn(d.c.coop.t, 'sendReliable'); d.c.act((_p: any, c: any) => { c.level = 2; return { ok: true }; }); expect(sent.mock.calls.filter(([t]: any) => t.includes('"t":"setup"')).length).toBe(1); sim(d, 0.2); expect(d.h.coop.link.player.level).toBe(2); });
  it('sperrt den Charakterwechsel im Lauf', () => { const a = make(), b = a.createCharacter('Zwei', 'shade'); a.startExpedition('woods', 'wanderer'); const other = a.profile.characters[0].id; a.selectCharacter(other); expect(a.character.id).toBe(b.id); a.deleteCharacter(b.id); expect(a.character.id).toBe(b.id); a.createCharacter('Drei', 'guardian'); expect(a.character.id).toBe(b.id); a.quitToTitle(); a.selectCharacter(other); expect(a.character.id).toBe(other); });
});

describe('Kommen und Gehen', () => {
  it('führt den Gast vom Ergebnis in die Lobby, wenn für ihn keine Welt mehr läuft', () => {
    const d = duo(); run(d); d.l.ht.close(); d.h.coop.dropPartner('weg'); d.c.setReady(false); d.l = link(d.h, d.c, false); sim(d, 0.3); expect([d.c.screen, d.c.session]).toEqual(['result', null]); d.c.returnToHub(); expect(d.c.screen).toBe('lobby'); d.h.returnToHub(); sim(d, 0.3); expect(d.c.screen).toBe('game');
  });
  it('stapelt keine Begleiter, wenn Gäste die Lobby nur besuchen', () => { const d: any = { h: make() }; d.h.enterHub(); expect(buddies(d.h)).toBe(1); for (let i = 0; i < 3; i++) { d.c = make('arcanist'); d.l = link(d.h, d.c); sim(d, 0.1); d.c.leaveCoop(); sim(d, 0.2); } expect(d.h.coop.hasPartner).toBe(false); expect(buddies(d.h)).toBe(1); });
  it('ersetzt den Partner durch genau einen Begleiter und lässt danach wieder pausieren', () => {
    const d = duo(), { w } = run(d); d.h.setPaused(true); let t = w.state.time; d.h.frame(0.1); expect(w.state.time).toBeGreaterThan(t); d.h.setPaused(false);
    d.c.quitToTitle(); sim(d, 0.2); expect(buddies(d.h)).toBe(1); d.h.setPaused(true); t = w.state.time; d.h.frame(0.1); expect(w.state.time).toBe(t); d.h.setPaused(false); hidden = true; events.visibilitychange!(); expect(d.h.paused).toBe(true);
  });
  it('löst das Duo im Lauf für beide sauber auf', () => {
    const d = duo(), { w, id } = run(d); sim(d, 0.3); d.h.leaveCoop(); expect(w.actor(id)).toBeUndefined(); expect(buddies(d.h)).toBe(1); sim(d, 0.2); expect(d.c.session).toBeNull(); expect(d.c.character.stats.runs).toBe(1);
    const e = duo(); run(e); sim(e, 0.3); e.c.leaveCoop(); expect(e.c.session).toBeNull(); expect(e.c.character.stats.runs).toBe(1); expect(e.c.screen).toBe('result'); e.c.returnToHub(); expect(e.c.session.role).toBe('solo');
  });
  it('holt einen neuen Partner sofort in die Zuflucht, sobald er bereit ist', () => { const d: any = { h: make(), c: make('arcanist') }; d.h.enterHub(); d.c.go('lobby'); d.l = link(d.h, d.c); sim(d, 0.2); expect(d.c.screen).toBe('lobby'); d.c.setReady(true); sim(d, 0.3); expect(d.c.screen).toBe('game'); expect(d.h.session.state.actors.filter((a: any) => a.kind === 'player').length).toBe(2); });
  it('sagt beiden Bescheid, wenn der Host noch im Lauf ist, und nimmt den Gast danach mit', () => { const d: any = { h: make(), c: make('arcanist') }; d.h.startExpedition('woods', 'wanderer'); d.c.go('lobby'); d.l = link(d.h, d.c); sim(d, 0.2); const w = d.h.session.world; d.c.setReady(true); sim(d, 0.2); expect(d.h.session.world).toBe(w); expect(d.h.toasts.join()).toContain('bereit'); expect(d.c.toasts.join()).toContain('Expedition'); w.endRun(false); d.h.returnToHub(); sim(d, 0.3); expect(d.c.screen).toBe('game'); });
  it('führt den Gast nach zu langer Trennung in Abrechnung und Lobby', () => { const d = duo(); run(d); sim(d, 0.3); d.l.ht.close(); d.h.coop.dropPartner('weg'); d.c.setReady(false); d.l = link(d.h, d.c, false); sim(d, 0.3); expect(d.c.session).toBeNull(); expect(d.c.character.stats.runs).toBe(1); expect(d.c.screen).toBe('result'); expect(d.c.lobby.status).toBe('connected'); });
});

describe('Lobby und Import', () => {
  it('öffnet nach dem Neuladen den eigenen Raum wieder, lässt aber einer fremden Einladung den Vortritt', () => {
    const room = JSON.stringify({ code: 'ABCDEF', sig: 's', partner: null, session: 2, at: Date.now() }), fresh = (cls: string | null, invite: string | null) => { store.set('rogue-duo-eclipse-room', room); const a = make(cls); vi.spyOn(a.coop, 'resume').mockResolvedValue(undefined); a.invite = invite; return a; };
    const a = fresh('guardian', null); expect(a.resumeCoop()).toBe(true); expect(a.screen).toBe('lobby'); expect(a.coop.resume).toHaveBeenCalledOnce(); const own = fresh('guardian', 'ABCDEF'); expect(own.resumeCoop()).toBe(true); expect(own.invite).toBeNull();
    for (const b of [fresh('guardian', 'GHJKMN'), fresh(null, null)]) { expect(b.resumeCoop()).toBe(false); expect(b.screen).toBe('title'); expect(b.coop.resume).not.toHaveBeenCalled(); }
    store.delete('rogue-duo-eclipse-room'); expect(make().resumeCoop()).toBe(false);
  });
  it('meldet sich beim Zurückkehren auf die Seite sofort wieder an', () => { const a = make(), wake = vi.spyOn(a.coop, 'wake'); hidden = true; events.visibilitychange!(); expect(wake).not.toHaveBeenCalled(); hidden = false; events.visibilitychange!(); expect(wake).toHaveBeenCalledOnce(); });
  it('blockiert nach gescheitertem Beitritt den Solo-Start nicht', () => { const a = make(); a.joinCoop('ABC'); expect(a.lobby.status).toBe('failed'); a.go('title'); expect(a.startExpedition('woods', 'wanderer')).toEqual({ ok: true }); expect(a.screen).toBe('game'); expect(a.session.role).toBe('solo'); expect(a.lobby.role).toBeNull(); });
  it('leitet ohne Charakter zur Erstellung und behält die Einladung', () => { const a = make(null); a.invite = 'ABCDEF'; for (const f of [() => a.joinCoop('ABCDEF'), () => a.hostCoop(), () => a.hostManual(), () => a.joinManual('x')]) { a.go('lobby'); f(); expect(a.screen).toBe('create'); expect(a.lobby.status).toBe('offline'); } expect(a.invite).toBe('ABCDEF'); expect(history.replaceState).not.toHaveBeenCalled(); });
  it('lässt den Spielstand bei unbrauchbarem Import unberührt', () => {
    const a = make(), old = a.profile; for (const t of ['{}', 'null', 'kein json']) expect(a.importSave(t).ok).toBe(false); expect(a.profile).toBe(old);
    for (const p of [{}, null, { ...newProfile(), settings: undefined }]) { a.store.importText = () => p; expect(a.importSave('x').ok).toBe(false); expect(a.profile).toBe(old); } a.saveT = 20; a.frame(0.016); expect(a.saves.at(-1).characters.length).toBe(1);
  });
  it('beendet beim Import Welt und Duo, sodass eine neue Lobby startet', () => { const a = make(); a.enterHub(); expect(a.importSave(a.exportSave()).ok).toBe(true); expect(a.session).toBeNull(); expect(a.screen).toBe('title'); const d: any = { h: a, c: make('arcanist') }; a.go('lobby'); d.c.go('lobby'); d.l = link(a, d.c); sim(d, 0.2); a.setReady(true); d.c.setReady(true); sim(d, 0.3); expect([a.screen, d.c.screen]).toEqual(['game', 'game']); });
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
    const d = duo(); d.h.enterHub(); expect(d.h.inMenu).toBe(false);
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

describe('Abbruch und Bosswertung im Duo', () => {
  it('lässt dem Gast seine Beute, wenn der Host wegbricht, nicht aber beim eigenen Verlassen', () => {
    const d = duo(); run(d); sim(d, 0.3); d.c.partnerGone(true); expect(d.c.summary.kept.gold).toBe(300); const e = duo(); run(e); sim(e, 0.3); e.c.leaveCoop(); expect(e.c.summary.kept.gold).toBeLessThan(300);
  });
  it('überträgt den gefallenen Boss auch, wenn der Lauf danach scheitert', () => { const d = duo(), { w } = run(d); w.state.run.bossDown = true; w.endRun(false); expect(d.h.coop.link.summary().run.bossDown).toBe(true); sim(d, 3.6); expect(d.c.summary.victory).toBe(false); expect(d.c.profile.story.bosses).not.toEqual({}); });
  it('nimmt offene Dialoge bei Laufende zurück, ohne die Wahl auszuführen', () => {
    const { a, w } = solo(), id = a.session.localId; let picked = 0; DialogHandlers.add('test_end', () => { picked++; });
    const open = (n: string) => w.openDialog(id, { id: n, title: '', text: '', kind: 'choice', options: [{ id: 'a', label: 'A' }] }, 'test_end'); open('eins'); w.command(id, { cmd: 'dialog', dialogId: 'eins', option: 'a' }); expect(picked).toBe(1);
    w.drain(); open('zwei'); w.endRun(false); const ev = w.drain(); expect(ev.filter((e: any) => e.type === 'dialogClose').map((e: any) => e.id)).toEqual(['zwei']); expect(ev.at(-1).type).toBe('runEnd');
    w.command(id, { cmd: 'dialog', dialogId: 'zwei', option: 'a' }); open('drei'); w.command(id, { cmd: 'dialog', dialogId: 'drei', option: 'a' }); expect(picked).toBe(1);
  });
});
