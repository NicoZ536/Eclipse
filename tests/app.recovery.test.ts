import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import { hero as richHero, item } from './meta.helpers';
import type { ProfileSave } from '../src/contracts/meta';
import { seedMeta } from '../src/meta/common';
import { INVENTORY_CAP } from '../src/meta/inventory';
import { newProfile } from '../src/meta/profile';
import { createSaveStore } from '../src/meta/save';
import { type Backend, localStorageBackend, memoryBackend } from '../src/meta/saving/backends';
import { exportText, open, seal } from '../src/meta/saving/envelope';
import { repairProfile } from '../src/meta/saving/repair';
import { emptyInput } from '../src/sim/World';
import { recoveredText, reloadText, systemWindow } from '../src/ui/system';

// Unterbrochene Expeditionen, zwei Fenster, Speicherfehler und Bildverlust: App und Speicher laufen echt, nur Browserablage und WebRTC sind ersetzt.
vi.mock('../src/net/WebRTCTransport', async () => { const { LoopbackTransport } = await import('../src/net/transport'); return { WebRTCTransport: class extends LoopbackTransport { onCandidate = null; constructor() { super({ latency: 0.04, jitter: 0, loss: 0, random: () => 0.5 }); } } }; });
const events: Record<string, (() => void)[]> = {}, seat = new Map<string, string>(), disk = new Map<string, string>(); let hidden = false, full = false; const reload = vi.fn();
const storage = (m: Map<string, string>) => ({ get length() { return m.size; }, key: (i: number) => [...m.keys()][i] ?? null, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { if (full) throw new Error('voll'); m.set(k, v); }, removeItem: (k: string) => void m.delete(k), clear: () => m.clear() }) as Storage;
beforeEach(() => {
  hidden = full = false; seat.clear(); disk.clear(); reload.mockClear(); for (const k in events) delete events[k]; const on = (t: string, f: () => void) => void (events[t] ??= []).push(f);
  vi.stubGlobal('window', globalThis); vi.stubGlobal('location', { search: '', origin: 'x', pathname: '/', reload }); vi.stubGlobal('history', { replaceState: vi.fn() }); vi.stubGlobal('addEventListener', on); vi.stubGlobal('document', { addEventListener: on, get hidden() { return hidden; } }); vi.stubGlobal('sessionStorage', storage(seat));
});
const apps: any[] = []; afterEach(() => { for (const a of apps.splice(0)) a.coop.leave(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const { App } = await import('../src/app/App');
const quiet = () => vi.spyOn(console, 'error').mockImplementation(() => {}), settle = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };

/** Öffnet das Spiel wie main.ts mit dem Stand der gemeinsamen Browserablage. */
async function tab(o: { disk?: Map<string, string>; profile?: ProfileSave; /** weitere Ablage neben localStorage */ also?: Backend } = {}): Promise<any> {
  const n = () => {}, lost: ((v: boolean) => void)[] = []; let a: any = null; const store = createSaveStore([...(o.also ? [o.also] : []), localStorageBackend(storage(o.disk ?? disk))], { onConflict: () => a?.conflict() }), profile = o.profile ?? await store.load();
  a = new App(profile, store, { setLevel: n, setBackdrop: n, frame: n, handle: n, resize: n, applySettings: n, onLost: (f: any) => lost.push(f) } as any, { sample: () => emptyInput(), applySettings: n } as any, { handle: n, update: n, applySettings: n } as any);
  a.lose = (v: boolean) => lost.forEach((f) => f(v)); a.toasts = []; a.on('toast', (t: any) => a.toasts.push(t.text)); a.go('title'); apps.push(a); await settle(); return a;
}
/** Seite ist weg, ohne dass sie noch etwas tun konnte. */
const kill = (a: any) => { for (const k in events) delete events[k]; a.frame = () => { throw new Error('tot'); }; };
const saved = (m = disk): any => JSON.parse((open(m.get('rogue-duo-eclipse:main')) as any).env.data), frames = (a: any, sec: number) => { for (let i = 0; i < Math.round(sec * 30); i++) a.frame(1 / 30); };
const fire = (t: string) => { for (const f of events[t] ?? []) f(); };
/** Expedition ohne Gegner mit 900 Erfahrung, 1000 Gold, 40 Gegnern, drei Funden und einem geräumten Ort. */
function expedition(a: any, loot = true) {
  if (!a.character) a.createCharacter('Torvald', 'guardian'); a.startExpedition('woods', 'wanderer'); a.frame(1 / 30); const s = a.session, w = s.world; w.mem.spawned = Object.fromEntries(w.map.rooms.map((r: any) => [r.id, true])); for (const x of w.state.actors) if (x.kind === 'enemy') x.dead = true;
  if (loot) { const l = w.lootOf(s.localId); l.xp = 900; l.kills = 40; l.resources.gold = 1000; s.state.run.cleared.push(1); for (const rarity of ['legendary', 'epic', 'common'] as const) l.items.push(item({ rarity })); } return w;
}
const books = (p: any) => { const c = p.characters[0]; return { runs: c.stats.runs, deaths: c.stats.deaths, kills: c.stats.kills, level: c.level, xp: c.xp, bag: c.inventory.length, gold: p.resources.gold }; };

describe('Unterbrochene Expedition', () => {
  it.each(['pagehide', 'visibilitychange'])('sichert den laufenden Lauf bei %s noch im selben Aufruf und rechnet ihn beim nächsten Start genau einmal ab', async (type) => {
    const a = await tab(); expedition(a); a.frame(1 / 30); disk.delete('x'); hidden = true; fire(type); expect(saved().openRun).toMatchObject({ regionId: 'woods', difficulty: 'wanderer', phase: 'active', characterId: a.character.id, loot: { xp: 900, kills: 40 } }); expect(a.character.stats.runs).toBe(0); kill(a);
    const b = await tab(); expect(books(b.profile)).toMatchObject({ runs: 1, deaths: 1, kills: 40 }); expect(b.character.level).toBeGreaterThan(1); expect(b.profile.resources.gold).toBeGreaterThan(300); expect(b.profile.resources.gold).toBeLessThan(1000);
    expect(b.system.recovered).toMatchObject({ hero: 'Torvald', summary: { victory: false, regionId: 'woods' } }); expect(saved().openRun).toBeUndefined(); expect(books(saved())).toEqual(books(b.profile)); const after = books(b.profile); kill(b);
    for (let i = 0; i < 3; i++) { const c = await tab(); expect(books(c.profile)).toEqual(after); expect(c.system.recovered).toBeNull(); kill(c); }
  });
  it('rechnet nach denselben Regeln ab wie der Weg zum Titel', async () => {
    const p = newProfile(), a = await tab({ profile: p }); expedition(a); fire('pagehide'); const copy = new Map(disk); seedMeta(5); a.quitToTitle(); const quit = a.profile; kill(a);
    seedMeta(5); const b = await tab({ disk: copy }); expect(books(b.profile)).toEqual(books(quit)); expect(b.character.inventory.map((i: any) => i.name).sort()).toEqual(quit.characters[0].inventory.map((i: any) => i.name).sort()); expect(b.profile.story.flags).toEqual(quit.story.flags);
  });
  it('sichert auch ohne jedes Seitenereignis: seltene Funde und geräumte Orte sofort, alles Übrige alle 15 Sekunden', async () => {
    const a = await tab(), w = expedition(a, false), l = w.lootOf(a.session.localId); frames(a, 1.5); l.items.push(item({ rarity: 'epic' })); frames(a, 1); expect(saved().openRun.loot.items).toHaveLength(1); a.session.state.run.cleared.push(4); frames(a, 1); expect(saved().openRun.cleared).toEqual([4]);
    l.xp = 77; frames(a, 1); expect(saved().openRun.loot.xp).toBe(0); frames(a, 15.2); expect(saved().openRun.loot.xp).toBe(77); kill(a); expect(books((await tab()).profile)).toMatchObject({ runs: 1, bag: 1 });
  });
  it('hält einen Export nicht für gesichert', async () => { const a = await tab(), w = expedition(a); frames(a, 1.5); w.lootOf(a.session.localId).xp = 950; frames(a, 0.5); a.exportSave(); fire('pagehide'); expect(saved().openRun.loot.xp).toBe(950); });
  it('lässt im Pausenmenü die Ablage in Ruhe', async () => { const a = await tab(); expedition(a); frames(a, 1.5); a.setPaused(true); frames(a, 16); const n = vi.spyOn(a.store, 'save'); frames(a, 40); expect(n).not.toHaveBeenCalled(); });
  it('hat in jedem gespeicherten Stand entweder den Zwischenstand oder die Abrechnung, nie beides', async () => {
    for (const end of ['sieg', 'aufgeben', 'titel', 'neu']) {
      disk.clear(); const a = await tab(), seen: number[] = [], store = a.store.save; expedition(a); a.store.save = (p: any) => { seen.push((p.openRun ? 1 : 0) + p.characters[0].stats.runs); return store(p); }; frames(a, 1);
      if (end === 'sieg') a.session.world.endRun(true); else if (end === 'aufgeben') a.abandonRun(); else if (end === 'titel') a.quitToTitle(); else a.startExpedition('woods', 'wanderer'); if (end === 'sieg' || end === 'aufgeben') { frames(a, 1.5); fire('pagehide'); frames(a, 3); expect(a.screen).toBe('result'); }
      expect(seen.length).toBeGreaterThan(1); if (end === 'neu') { frames(a, 1); expect(seen.slice(0, -1).every((n) => n === 1)).toBe(true); expect(saved().openRun.loot.xp).toBe(0); } else { expect(seen.every((n) => n === 1)).toBe(true); expect(saved().openRun).toBeUndefined(); } expect(books(saved()).runs).toBe(1); kill(a);
    }
  });
  it('verliert einen Sieg nicht, wenn die Seite vor der Abrechnung abstürzt', async () => {
    const a = await tab(), w = expedition(a); w.endRun(true); frames(a, 1.5); expect(a.screen).toBe('game'); expect(saved().openRun.phase).toBe('victory'); kill(a); const b = await tab(); expect(b.system.recovered.summary.victory).toBe(true); expect(b.character.stats.victories).toBe(1); expect(b.profile.story.bosses).not.toEqual({}); expect(recoveredText(b.system.recovered).title).toContain('Sieg');
  });
  it('schweigt, wenn nichts zu bergen war', async () => { const a = await tab(); expedition(a, false); fire('pagehide'); kill(a); const b = await tab(); expect(b.system.recovered).toBeNull(); expect(b.character.stats.runs).toBe(0); expect(saved().openRun).toBeUndefined(); });
  it('übersteht gelöschte Charaktere und beschädigte Zwischenstände', async () => {
    const a = await tab(); expedition(a); fire('pagehide'); const good = saved(); kill(a); const before = books(good), boot = async (fn: (p: any) => void) => { const p = structuredClone(good); fn(p); const s = createSaveStore([localStorageBackend(storage(new Map()))]), t = await tab({ profile: s.importText(JSON.stringify(p)) }); expect(t.profile.openRun).toBeUndefined(); return t; };
    expect(books((await boot((p) => { p.openRun.characterId = 'weg'; })).profile)).toEqual(before); expect(books((await boot((p) => { p.lastRun = p.openRun.id; })).profile)).toEqual(before);
    for (const junk of [null, 7, 'x', [], {}, { ...good.openRun, regionId: 'mond' }, { ...good.openRun, regionId: 'hub' }, { ...good.openRun, difficulty: 3 }, { ...good.openRun, loot: null }]) { const { profile, issues } = repairProfile({ ...good, openRun: junk }); expect(profile.openRun).toBeUndefined(); expect(issues.join()).toContain('Expedition'); }
    const wild = await boot((p) => { p.openRun.loot = { xp: Infinity, kills: -4, resources: { gold: 'viel', essence: 1e99, quatsch: 4 }, items: [null, { slot: 'schuh' }, ...p.openRun.loot.items], damage: null }; p.openRun.cleared = 'alle'; p.openRun.secrets = NaN; }), c = wild.character; expect(Object.values(wild.profile.resources).every(Number.isInteger)).toBe(true); expect(Number.isFinite(c.xp)).toBe(true); expect(c.stats.kills).toBe(0); expect(c.inventory.length).toBeGreaterThan(0);
    const log = quiet(), p = structuredClone(good); p.openRun.cleared = null; const t = await tab({ profile: p }); expect(log).toHaveBeenCalled(); expect(books(t.profile)).toEqual(before); expect(t.profile.openRun).toBeUndefined();
  });
  it('lässt gesunde Zwischenstände beim Prüfen unverändert', async () => { const a = await tab(); expedition(a); a.session.state.run.bossDown = true; fire('pagehide'); const p = saved(); expect(JSON.parse(JSON.stringify(repairProfile(p).profile.openRun))).toEqual(p.openRun); expect(repairProfile(p).issues).toEqual([]); });
  it('zählt nach Export, Import und Wiederherstellen jeden Lauf im jeweiligen Stand genau einmal', async () => {
    const a = await tab(); expedition(a); const text = a.exportSave(); a.quitToTitle(); const once = books(a.profile); expect(a.importSave(text).ok).toBe(true); expect(a.system.recovered).not.toBeNull(); expect(books(a.profile)).toMatchObject({ runs: 1, kills: 40, gold: once.gold }); await settle(); expect(saved().openRun).toBeUndefined();
    // Import mitten im Lauf: Der alte Stand liegt samt Beute bei den Sicherungen und wird erst beim Zurückholen abgerechnet
    a.dismissRecovered(); expedition(a); const other = richHero({ level: 3 }).p; expect(a.importSave(exportText(other)).ok).toBe(true); expect(a.session).toBeNull(); expect(a.character.stats.runs).toBe(0); await settle(); frames(a, 1); await settle();
    const l = await a.backups(), old = l.find((b: any) => b.summary.startsWith('Torvald')); expect(await a.restoreBackup(old.id)).toEqual({ ok: true }); expect(books(a.profile)).toMatchObject({ runs: 2, kills: 80 }); expect(a.system.recovered).not.toBeNull(); await settle(); kill(a); expect(books((await tab()).profile)).toMatchObject({ runs: 2, kills: 80 });
  });
  it.each(['Import', 'Sicherung'])('behält den eigenen Stand, wenn nacheinander mehrere Stände mit offener Expedition geladen werden (%s)', async (way) => {
    const done = async (a: any) => { await settle(); frames(a, 1); await settle(); }, list = async (a: any) => (await a.backups()).map((b: any) => b.summary);
    const w = await tab({ disk: new Map() }); expedition(w); const mid = w.exportSave(), other = createSaveStore([]).importText(mid); kill(w);
    // Drei Sicherungen mitten aus Läufen, die jüngste frisch: Der eigene Stand liegt damit nur im Fach vor dem Import
    disk.clear(); for (const [i, age] of [0, 2 * 3600_000, 48 * 3600_000].entries()) disk.set(`rogue-duo-eclipse:backup${i + 1}`, seal({ ...other, openRun: { ...other.openRun!, id: `lauf${i}` } }, i + 1, 'x', Date.now() - age));
    const own = richHero({ level: 20 }).p; own.characters[0]!.name = 'Eigen'; const a = await tab({ profile: own }), ids = (await a.backups()).map((b: any) => b.id); a.touch(); await done(a); expect(ids).toHaveLength(3); expect(await list(a)).not.toContain('Eigen (Level 20)');
    for (const id of ids) { expect(way === 'Import' ? a.importSave(mid) : await a.restoreBackup(id)).toEqual({ ok: true }); expect(a.system.recovered).not.toBeNull(); expect(a.character.stats.runs).toBe(1); await done(a); expect(await list(a)).toContain('Eigen (Level 20)'); }
    const back = (await a.backups()).find((b: any) => b.summary === 'Eigen (Level 20)'); expect(await a.restoreBackup(back.id)).toEqual({ ok: true }); expect(a.character).toMatchObject({ name: 'Eigen', level: 20 }); await done(a); kill(a);
  });
  it('legt einen importierten Stand vor dem nächsten Import ab, sobald darin weitergespielt wurde', async () => {
    const w = await tab({ disk: new Map() }); expedition(w); const mid = w.exportSave(); kill(w); const a = await tab(); expect(a.importSave(mid).ok).toBe(true); await settle(); a.act((p: any) => { p.resources.shards = 4321; return { ok: true }; }); frames(a, 1); await settle();
    a.importSave(exportText(richHero({ level: 3 }).p)); await settle(); expect(JSON.parse((open(disk.get('rogue-duo-eclipse:beforeImport')) as any).env.data).resources.shards).toBe(4321);
  });
});

describe('Im Duo', () => {
  function link(h: any, c: any) { h.coop.lobby = { ...h.coop.lobby, role: 'host', status: 'waiting' }; c.coop.lobby = { ...c.coop.lobby, role: 'client', status: 'connecting', code: 'ABCDEF' }; const ht = h.coop.make([], null, true), ct = c.coop.make([], null, false); ht.peer = ct; ct.peer = ht; ct.onOpen(); return { ht, ct }; }
  const run = (h: any, c: any, l: any, sec: number) => { for (let i = 0; i < sec * 60; i++) { h.frame(1 / 60); c.frame(1 / 60); l.ht.advance(1 / 60); l.ct.advance(1 / 60); } };
  async function duo() {
    const other = new Map<string, string>(), h = await tab(), c = await tab({ disk: other }); h.createCharacter('Host', 'guardian'); c.createCharacter('Gast', 'arcanist'); const l = link(h, c); run(h, c, l, 0.2); h.setReady(true); c.setReady(true); run(h, c, l, 0.4); expedition(h); const w = h.session.world, id = h.coop.link.player.id; w.lootOf(id).xp = 500; w.lootOf(id).kills = 7; run(h, c, l, 0.5); expect(c.session.role).toBe('client'); return { h, c, l, w, id, other };
  }
  it('sichert beim Gastgeber die eigene Beute, beim Gast keinen Zwischenstand', async () => {
    const { h, c, l, other } = await duo(); run(h, c, l, 16); fire('pagehide'); expect(saved().openRun.loot).toMatchObject({ xp: 900, kills: 40 }); expect(saved(other).openRun).toBeUndefined(); expect(saved(other).characters[0].stats.runs).toBe(0); kill(h); const b = await tab(); expect(books(b.profile)).toMatchObject({ runs: 1, kills: 40 });
  });
  it('zählt den Lauf des Gasts nach Neuladen und Rückkehr nur einmal', async () => {
    const { h, c, l, w, other } = await duo(); hidden = true; fire('visibilitychange'); hidden = false; expect(seat.size).toBe(1); clearInterval(c.coop.timer); c.coop.t.onClose = null; l.ht.close(); w.endRun(true); for (let i = 0; i < 240; i++) h.frame(1 / 60);
    const back = await tab({ disk: other }); expect(back.system.recovered).toBeNull(); expect(back.character.stats.runs).toBe(0); back.coop.seat = JSON.parse(seat.get('rogue-duo-eclipse-seat')!); back.coop.lobby = { ...back.coop.lobby, role: 'client', status: 'connecting', code: 'ABCDEF' }; h.returnToHub();
    const ht = h.coop.make([], null, true), ct = back.coop.make([], null, false); ht.peer = ct; ct.peer = ht; ct.onOpen(); run(h, back, { ht, ct }, 0.6); expect(books(back.profile)).toMatchObject({ runs: 1, kills: 7 }); await settle(); const again = await tab({ disk: other }); expect(books(again.profile)).toMatchObject({ runs: 1, kills: 7 }); expect(again.system.recovered).toBeNull();
  });
  it('hält die gemeinsame Welt ohne Bild nicht an', async () => { const { h, c, l, w } = await duo(); h.lose(true); expect(h.system.lost).toBe(true); expect(h.paused).toBe(false); const t = w.state.time; run(h, c, l, 0.5); expect(w.state.time).toBeGreaterThan(t); });
});

describe('Zwei Fenster', () => {
  it('fragt, statt einen neueren Stand zu überschreiben, und zählt die offene Expedition in keinem Stand doppelt', async () => {
    const a = await tab(), w = expedition(a); frames(a, 1.2); const b = await tab(); expect(books(b.profile).runs).toBe(1); b.act((p: any) => { p.resources.shards = 77; return { ok: true }; }); frames(b, 1); await settle(); const theirs = disk.get('rogue-duo-eclipse:main');
    frames(a, 16); await settle(); expect(a.system.conflict).toBe(true); expect(a.toasts.join()).not.toContain('fehlgeschlagen'); expect(a.system.saveError).toBeNull(); const t = w.state.time; a.setPaused(false); frames(a, 1); expect(w.state.time).toBe(t); expect(a.calm()).toBe(false); expect(await a.flush()).toBe(false);
    const writes = vi.spyOn(a.store, 'save'); frames(a, 20); fire('pagehide'); expect(writes).not.toHaveBeenCalled(); writes.mockRestore();
    fire('pagehide'); await a.reload(); expect(reload).toHaveBeenCalledTimes(1); expect(disk.get('rogue-duo-eclipse:main')).toBe(theirs);
    a.takeOver(); await settle(); expect(a.system.conflict).toBe(false); expect(saved().openRun.loot.kills).toBe(40); expect(books(saved()).runs).toBe(0); expect((await a.backups()).length).toBeGreaterThan(0); a.quitToTitle(); await settle(); expect(books(saved())).toMatchObject({ runs: 1, kills: 40 });
    // Danach wacht der Schutz in beiden Fenstern weiter
    b.act((p: any) => { p.resources.shards = 88; return { ok: true }; }); frames(b, 1); await settle(); expect(b.system.conflict).toBe(true); b.takeOver(); await settle(); expect(saved().resources.shards).toBe(88); a.updateSettings((s: any) => { s.shake = 0.3; }); frames(a, 1); await settle(); expect(a.system.conflict).toBe(true); expect(saved().resources.shards).toBe(88);
  });
  it('bemerkt beim Zurückkehren sofort, dass anderswo weitergespielt wurde', async () => { const a = await tab(); expedition(a); hidden = true; fire('visibilitychange'); const only = { ...events }; const b = await tab(); b.updateSettings((s: any) => { s.shake = 0.2; }); frames(b, 1); await settle(); hidden = false; for (const f of only.visibilitychange!) f(); a.frame(1 / 30); await settle(); expect(a.system.conflict).toBe(true); });
  it('fragt nicht nach einem anderen Fenster, wenn IndexedDB beim Start schweigt und später einen älteren Stand liefert', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}), idb = memoryBackend(); let dead = false; const slow: Backend = { name: 'indexeddb', read: () => (dead ? Promise.reject(new Error('stumm')) : idb.read()), commit: (plan) => (dead ? Promise.reject(new Error('stumm')) : idb.commit(plan)) };
    const a = await tab({ also: slow }); a.createCharacter('Torvald', 'guardian'); await settle(); const old = idb.entries.main!; dead = true; a.act((p: any) => { p.resources.shards = 70; return { ok: true }; }); fire('pagehide'); await settle(); kill(a);
    const b = await tab({ also: slow }); expect(b.profile.resources.shards).toBe(70); expedition(b); frames(b, 1.5); await settle(); dead = false; frames(b, 16); await settle(); expect(b.system.conflict).toBe(false); expect(b.calm()).toBe(false);
    expect(idb.entries.main).toBe(disk.get('rogue-duo-eclipse:main')); expect(idb.entries.conflictOld).toBe(old); expect(idb.entries.conflict).toBeUndefined(); b.quitToTitle(); await settle(); expect(books(saved())).toMatchObject({ runs: 1, kills: 40 }); warn.mockRestore();
  });
});

describe('Speicherfehler und Bildverlust', () => {
  it('zeigt scheiterndes Speichern, solange es anhält', async () => {
    const a = await tab(), log = quiet(), warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); a.createCharacter('Torvald', 'guardian'); await settle(); expect(a.system.saveError).toBeNull(); full = true; a.touch(); frames(a, 1); await settle(); expect(a.system.saveError).toContain('nicht sichern'); frames(a, 40); await settle(); expect(a.system.saveError).not.toBeNull(); expect(a.toasts).toHaveLength(1);
    full = false; frames(a, 16); await settle(); expect(a.system.saveError).toBeNull(); expect(saved().characters).toHaveLength(1); log.mockRestore(); warn.mockRestore();
  });
  it('sagt dauerhaft, wenn der Browser gar nichts speichert', async () => { const n = () => {}, a: any = new App(newProfile(), createSaveStore([]), { applySettings: n, setBackdrop: n, frame: n } as any, { applySettings: n } as any, { applySettings: n, update: n } as any); apps.push(a); expect(a.system.saveError).toContain('speichert nichts'); a.touch(); a.save(); await settle(); expect(a.system.saveError).toContain('speichert nichts'); });
  it('hält allein an, sichert den Lauf und lässt ohne Bild keine Zeit vergehen', async () => {
    const a = await tab(), w = expedition(a), t = w.state.time; a.lose(true); expect(a.paused).toBe(true); expect(a.system.lost).toBe(true); expect(saved().openRun.loot.kills).toBe(40); a.setPaused(false); frames(a, 2); expect(w.state.time).toBe(t); a.lose(false); expect(a.system.lost).toBe(false); frames(a, 0.5); expect(w.state.time).toBeGreaterThan(t);
  });
  it('lädt während eines Systemfensters keine neue Fassung', async () => { const a = await tab(); expect(a.calm()).toBe('title'); a.lose(true); expect(a.calm()).toBe(false); a.lose(false); expect(a.calm()).toBe('title'); a.setSystem({ recovered: { hero: 'x', summary: {} } }); expect(a.calm()).toBe(false); a.dismissRecovered(); expect(a.calm()).toBe('title'); });
});

describe('Fenster für Störungen', () => {
  const s = { lost: false, conflict: false, saveError: null, recovered: null };
  it('zeigt das Dringendste zuerst und im Duo ohne Bild kein Fenster', () => { const all = { ...s, lost: true, conflict: true, recovered: {} as any }; expect(systemWindow(all, true)).toBe('conflict'); expect(systemWindow({ ...all, conflict: false }, true)).toBe('lost'); expect(systemWindow({ ...all, conflict: false }, false)).toBe('recovered'); expect(systemWindow({ ...s, lost: true }, false)).toBeNull(); expect(systemWindow(s, true)).toBeNull(); });
  it('sagt vor dem Neuladen ehrlich, was es kostet', () => { expect(reloadText(true, 'solo', '')).toContain('wie aufgegeben'); expect(reloadText(true, 'host', 'X')).toContain('euch beide'); expect(reloadText(true, 'guest', 'ABCDEF')).toMatch(/ABCDEF.*sonst geht deine Beute verloren/); expect(reloadText(true, 'guest', '')).toContain('verloren'); expect(reloadText(false, 'solo', '')).toBe('Dein Fortschritt ist gesichert.'); });
  it('nennt Geborgenes und Verlorenes in Klartext', () => {
    const t = recoveredText({ hero: 'Astra', summary: { victory: false, regionId: 'woods', difficulty: 'wanderer', time: 1, kills: 4, damage: 0, secrets: 0, xpGained: 1900, levelsGained: 1, kept: { gold: 1325 }, lost: { gold: 10 }, itemsKept: ['A', 'B', 'C', 'D', 'E'].map((name) => ({ ...item({}), name })), itemsLost: 1, unlocked: ['Level 2 erreicht', 'Neue Region: Valtheris'] } });
    expect(t.title).toBe('Expedition unterbrochen'); expect(t.intro).toContain('Astra'); expect(t.gains).toEqual(['1.900 Erfahrung, ein Aufstieg', '1.325 Gold', '5 Funde: A, B, C und 2 weitere', 'Neue Region: Valtheris']); expect(t.lost).toBe('10 Gold und ein Fund');
  });
  it('verschweigt nicht, was bei vollem Gepäck zerlegt wurde', async () => {
    const a = await tab(), w = expedition(a, false), l = w.lootOf(a.session.localId); while (a.character.inventory.length < INVENTORY_CAP) a.character.inventory.push(item({})); for (let i = 0; i < 6; i++) l.items.push(item({ rarity: 'rare' })); fire('pagehide'); kill(a);
    const { recovered } = (await tab()).system, n = recovered.summary.autoSalvaged; expect(n).toBeGreaterThan(1); expect(recovered.summary.itemsKept).toHaveLength(0); expect(recoveredText(recovered).gains).toContain(`Gepäck voll: ${n} Funde zerlegt`); expect(recoveredText(recovered).lost).toBe(`${6 - n} Funde`);
  });
});

describe('Startseite', () => {
  /** Führt das Skript aus index.html mit einem winzigen DOM aus. */
  function page() {
    const code = /<script>([\s\S]*?)<\/script>/.exec(readFileSync(new URL('../index.html', import.meta.url), 'utf8'))![1]!, el = (tagName: string): any => ({ tagName, textContent: '', kids: [] as any[], classList: { toggle() {} }, setAttribute() {}, append(...k: any[]) { for (const x of k) if (!this.kids.includes(x)) this.kids.push(x); }, querySelector(s: string) { return this.kids.find((k: any) => k.tagName === s.toUpperCase()) ?? null; }, remove() {} });
    const boot = el('DIV'), on: Record<string, (e: any) => void> = {}, loc = { pathname: '/', search: '', reload: vi.fn() }, net = { ok: true }, win: any = {}; let later: (() => void) | null = null; boot.append(el('SPAN'));
    new Function('window', 'document', 'location', 'addEventListener', 'fetch', 'setTimeout', 'clearTimeout', code)(win, { getElementById: () => boot, createElement: (t: string) => el(t.toUpperCase()), querySelector: () => ({ src: 'x/index-A.js' }) }, loc, (t: string, f: any) => { on[t] = f; }, () => (net.ok ? Promise.resolve({ ok: true }) : Promise.reject(new Error('offline'))), (f: () => void) => { later = f; return 1; }, () => { later = null; });
    return { boot, on, loc, net, win, text: () => boot.querySelector('p')?.textContent ?? '', button: () => boot.querySelector('button'), slow: () => later?.() };
  }
  it('sagt Bescheid, wenn die Programmdatei nicht lädt, und versucht es nur mit Verbindung erneut', async () => {
    const p = page(); expect(p.button()).toBeNull(); p.on.error!({ target: { tagName: 'IMG' } }); expect(p.button()).toBeNull(); p.on.error!({ target: { tagName: 'SCRIPT' } }); expect(p.text()).toContain('nicht geladen'); expect(p.button().textContent).toBe('Erneut versuchen');
    p.net.ok = false; p.button().onclick(); await settle(); expect(p.loc.reload).not.toHaveBeenCalled(); expect(p.text()).toContain('keine Verbindung'); p.net.ok = true; p.button().onclick(); await settle(); expect(p.loc.reload).toHaveBeenCalledTimes(1);
  });
  it('erklärt langes Laden, ohne es abzubrechen, und zeigt Startfehler des Programms', () => { const p = page(); p.slow(); expect(p.text()).toContain('länger'); expect(p.loc.reload).not.toHaveBeenCalled(); p.win.bootFailed('Kaputt'); expect(p.text()).toBe('Kaputt'); });
});
