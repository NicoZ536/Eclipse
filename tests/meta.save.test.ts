import { afterEach, describe, expect, it, vi } from 'vitest';
import { hero, item } from './meta.helpers';
import type { ProfileSave } from '../src/contracts/meta';
import { PLAIN_SAVE, SAVE_VERSION } from '../src/contracts/meta';
import { StaleSaveError, createSaveStore, planSave } from '../src/meta/save';
import { type Backend, localStorageBackend, memoryBackend } from '../src/meta/saving/backends';
import { NewerSaveError, checksum, exportText, importText, open, seal } from '../src/meta/saving/envelope';
import { MIGRATIONS, migrate } from '../src/meta/saving/migrate';
import { repairItem, repairProfile } from '../src/meta/saving/repair';
import { Rng } from '../src/core/rng';
import { generateItem } from '../src/data/items';
import { LEGENDARY_CLASSES } from '../src/data/legendaries';
import { LEGENDARIES } from '../src/data/legendaryIds';
import { newProfile } from '../src/meta/profile';
import { Talents } from '../src/sim/registry';

const full = () => { const { p, c } = hero({ level: 14, rich: true, hub: 2 }); c.name = 'Ästrid ⚔'; c.attributes.vitality += 9; c.attributePoints -= 9; for (let i = 0; i < 40; i++) c.inventory.push(item({ rarity: i % 7 ? undefined : 'legendary' })); c.equipment.ring1 = item({ slot: 'ring', rarity: 'epic' }); c.unlockedAbilities.push('sp_smoke'); c.loadout.special = 'sp_smoke'; p.story.bosses.hollow_stag = 'veteran'; p.story.unlockedRegions.push('valtheris'); p.story.lore.push('l1'); p.story.flags.met = 2; p.hub.sanctuary.sa_might = 2; return p; };
const same = (a: ProfileSave, b: ProfileSave) => expect(JSON.parse(JSON.stringify(a))).toEqual(JSON.parse(JSON.stringify(b)));
const gold = (n: number) => { const p = newProfile(); p.resources.gold = n; return p; };
const damage = (t: string) => { const e = JSON.parse(t); e.data = e.data.replace('"gold":', '"gald":'); return JSON.stringify(e); };
const goldIn = (t: string | undefined): number => JSON.parse((open(t) as any).env.data).resources.gold;
const quiet = () => vi.spyOn(console, 'warn').mockImplementation(() => {});

describe('Prüfen und Reparieren', () => {
  it('lässt gesunde Spielstände unverändert und ist wiederholbar', () => { const p = full(), r = repairProfile(JSON.parse(JSON.stringify(p))); expect(r.issues).toEqual([]); same(r.profile, p); same(repairProfile(r.profile).profile, p); });
  it('behält Felder späterer Ergänzungen', () => { const p: any = full(); p.extra = { a: 1 }; p.settings.neu = true; p.characters[0].hut = 'rot'; p.characters[0].inventory[0].gravur = 'x'; p.story.kapitel = 3; const r: any = repairProfile(p).profile; expect(r.extra).toEqual({ a: 1 }); expect(r.settings.neu).toBe(true); expect(r.characters[0].hut).toBe('rot'); expect(r.characters[0].inventory[0].gravur).toBe('x'); expect(r.story.kapitel).toBe(3); });
  it('heilt unmögliche Werte, ohne Brauchbares zu verlieren', () => {
    const p: any = full(), c = p.characters[0], n = c.inventory.length; p.resources.gold = NaN; p.resources.essence = -5; delete p.resources.voidcore; p.hub.buildings.smithy = 99; p.hub.sanctuary = { vow_blood: 1, vow_stone: 1, quatsch: 4, sa_blood: 77 }; p.story.unlockedRegions = ['citadel', 'mond']; p.settings.keys.attack = 5; p.settings.volume.music = 40; p.settings.quality = 'ultra';
    c.level = 14.9; c.xp = 1e12; c.attributes.strength = 5000; c.talents = { gibtsnicht: 9, ...Object.fromEntries(Talents.all().filter((t) => t.classId === 'guardian').map((t) => [t.id, t.maxRank])) }; c.loadout.abilities = ['earthsplitter', 'earthsplitter', 'frost_nova']; c.loadout.ultimate = 'nix'; c.inventory[0] = null; c.inventory[1].slot = 'schuh'; c.inventory[3].uid = c.inventory[2].uid; c.inventory[4].upgrade = 500; c.inventory[5].affixes = [{ stat: 'power', value: Infinity }, { stat: 'gott', value: 3 }]; c.equipment.helm = c.equipment.ring1; c.equipment.boots = 'x';
    const { profile: r, issues } = repairProfile(JSON.parse(JSON.stringify(p))), k = r.characters[0]!; expect(issues.length).toBeGreaterThan(2); expect(r.resources).toMatchObject({ gold: 0, essence: 0, voidcore: 0, shards: 1_000_000 }); expect(r.hub.buildings.smithy).toBe(3); expect(r.hub.sanctuary).toEqual({ sa_blood: 5, vow_blood: 1 });
    expect(r.story.unlockedRegions).toEqual(['woods', 'valtheris', 'citadel']); expect(r.settings.keys.attack).toBe('Mouse0'); expect(r.settings.volume.music).toBe(1); expect(r.settings.quality).toBe('auto'); expect(k.level).toBe(14); expect(k.attributePoints).toBe(39); expect(k.talents).toEqual({}); expect(k.talentPoints).toBe(13);
    expect(new Set(k.loadout.abilities).size).toBe(4); expect(k.loadout.abilities[0]).toBe('earthsplitter'); expect(k.loadout.ultimate).toBe('bulwark'); expect(k.inventory).toHaveLength(n - 2 + 1); expect(new Set(k.inventory.map((i) => i.uid)).size).toBe(n - 1); expect(k.equipment.helm).toBeUndefined(); expect(k.equipment.ring1).toBeDefined(); same(repairProfile(r).profile, r);
  });
  it('kennt alle drei Bildraten und verwirft andere', () => { for (const [v, want] of [['auto', 'auto'], ['60', '60'], ['max', 'max'], ['120', undefined]] as const) { const p = full(); Object.assign(p.settings, { frameRate: v }); expect(repairProfile(p).profile.settings.frameRate).toBe(want); } });
  it('behält freiwillige Einstellungen und begrenzt sie', () => { const p = full(); Object.assign(p.settings, { uiScale: 9, frameRate: '60', highContrast: true, toggleGuard: 'ja', hints: false, seenHints: ['a', 'a', 3, 'b'] }); Object.assign(p.settings.touch, { attackHold: 'quatsch', attackAim: 'quatsch', offsetX: 12, offsetY: NaN }); const s = repairProfile(p).profile.settings; expect(s).toMatchObject({ uiScale: 1.8, frameRate: '60', highContrast: true, hints: false, seenHints: ['a', 'b'] }); expect(s.toggleGuard).toBeUndefined(); expect(s.touch.offsetX).toBe(12); expect('attackAim' in s.touch).toBe(false); expect('attackHold' in s.touch || 'offsetY' in s.touch).toBe(false); expect('uiScale' in repairProfile(full()).profile.settings).toBe(false); });
  it('übersteht zufällig zerstörte Felder und liefert stets einen spielbaren Stand', () => {
    const junk = [null, 0, -1, 1e99, '', 'x', [], {}, true, [null], { a: 1 }]; let seed = 7; const rnd = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    for (let i = 0; i < 400; i++) { const p: any = JSON.parse(JSON.stringify(full())); for (let k = 0; k < 6; k++) { let o = p; for (;;) { const keys = Object.keys(o); if (!keys.length) break; const key = keys[rnd(keys.length)]!; if (o === p && key === 'characters' && rnd(2)) break; if (o[key] && typeof o[key] === 'object' && rnd(4)) o = o[key]; else { o[key] = structuredClone(junk[rnd(junk.length)]); /* eigene Kopie: Müll im selben Müll ergäbe einen Kreis */ break; } } }
      let r; try { r = repairProfile(p).profile; } catch (e) { expect((e as Error).message).toContain('kein Spielstand'); continue; } expect(JSON.stringify(r)).not.toMatch(/null,"active|NaN/); expect(Object.values(r.resources).every(Number.isInteger)).toBe(true); for (const c of r.characters) { expect(c.loadout.abilities.every((a) => c.unlockedAbilities.includes(a))).toBe(true); expect(c.attributePoints).toBeGreaterThanOrEqual(0); expect(c.inventory.every((x) => x.uid && x.name)).toBe(true); } }
  });
});

describe('Legendäre nach geänderten Standardwerten', () => {
  const at = (id: string, value: unknown) => { const it: any = item({ legendary: id }); it.legendary.value = value; return it; }, value = (it: unknown) => repairItem(JSON.parse(JSON.stringify(it)))!.legendary!.value;
  it('zieht früher gefundene Stücke auf den kleinsten heutigen Wurf nach, einmal und nicht bei jedem Laden', () => {
    // Werte aus den Spielständen vor der Anhebung und bereits auf die Hälfte angehobene
    for (const [id, old, now] of [['lg_void_heart', 100, 450], ['lg_void_heart', 250, 450], ['lg_echo_blade', 50, 90], ['lg_wanderer_boots', 30, 90], ['lg_plague_thread', 40, 63], ['lg_mirror_bulwark', 150, 225]] as const) { const once = repairItem(at(id, old))!; expect(once.legendary, id).toEqual({ id, value: now }); expect(value(once)).toBe(now); }
  });
  it('lässt jeden heute möglichen Wurf unverändert und begrenzt Unmögliches', () => {
    const rng = new Rng(11); for (const l of LEGENDARIES) { for (let i = 0; i < 60; i++) { const it = generateItem(rng, { itemLevel: 30, classId: LEGENDARY_CLASSES[l.id]?.[0] ?? 'guardian', legendary: l.id }); expect(value(it), l.id).toBe(it.legendary!.value); }
      expect(value(at(l.id, 1e6))).toBe(Math.round(l.value * 1.15)); expect(value(at(l.id, 0))).toBe(Math.round(l.value * 0.9)); expect(value(at(l.id, 'viel'))).toBe(l.value); }
  });
  it('erreicht Ausrüstung, Gepäck und Händlerware, auch über Speichern, Sicherung und Import', async () => {
    const p = full(), c = p.characters[0]!, weak = () => at('lg_void_heart', 100), values = (q: ProfileSave) => [q.characters[0]!.equipment.amulet!, q.characters[0]!.inventory.at(-1)!, q.hub.market.items.at(-1)!.item, q.hub.market.others!.x!.at(-1)!.item].map((i) => i.legendary?.value);
    c.id = 'x'; p.activeCharacter = 'x'; c.equipment.amulet = weak(); c.inventory.push(weak()); p.hub.market.items = [{ item: weak(), price: 5, sold: false }]; p.hub.market.others = { x: [{ item: weak(), price: 5, sold: false }] };
    const b = memoryBackend({ main: seal(p, 1, 'alt', 1) }), s = createSaveStore([b]), l = await s.load(); expect(values(l)).toEqual([450, 450, 450, 450]); expect(s.report.message).toBeNull(); await s.save(l);
    expect(values(await createSaveStore([b]).load())).toEqual([450, 450, 450, 450]); expect(values(await s.restore((await s.backups())[0]!.id))).toEqual([450, 450, 450, 450]); expect(values(importText(exportText(p)).profile)).toEqual([450, 450, 450, 450]);
  });
});

describe('Umwandlung alter Versionen', () => {
  it('führt Schritte der Reihe nach auf einer Kopie aus', () => { const raw = { log: [] as number[] }, chain = { 0: (r: any) => ({ log: [...r.log, 0] }), 1: (r: any) => ({ log: [...r.log, 1] }), 2: (r: any) => ({ log: [...r.log, 2] }) }; expect(migrate(raw, 0, 3, chain)).toEqual({ log: [0, 1, 2], version: 3 }); expect(migrate(raw, 2, 3, chain)).toEqual({ log: [2], version: 3 }); expect(raw).toEqual({ log: [] }); expect(() => migrate(raw, 0, 4, chain)).toThrow('Version'.toLowerCase()); });
  it('hebt Vorabstände ohne Version an; die Kette ist lückenlos', () => { for (let v = 0; v < SAVE_VERSION; v++) expect(MIGRATIONS[v]).toBeTypeOf('function'); const p = importText(JSON.stringify({ characters: [{ name: 'Alt', classId: 'shade', level: 3, resources: { gold: 50 } }], resources: { gold: 5 } })).profile; expect(p.version).toBe(PLAIN_SAVE); expect(p.resources.gold).toBe(55); expect(p.characters[0]).toMatchObject({ name: 'Alt', level: 3, talentPoints: 2 }); });
});

describe('Export und Import', () => {
  it('überträgt alles, auch mit Zeilenumbrüchen und Sonderzeichen', () => { const p = full(), t = exportText(p); same(importText(t).profile, p); same(importText(`  ${t.replace(/(.{70})/g, '$1\n')} `).profile, p); same(importText(JSON.stringify(p)).profile, p); });
  it('weist Fremdes, Abgeschnittenes, Verändertes und Neueres verständlich ab', () => {
    const t = exportText(full()); expect(() => importText('')).toThrow('eingefügt'); expect(() => importText('hallo')).toThrow('kein Spielstand'); expect(() => importText('{"a":1}')).toThrow('kein Spielstand'); expect(() => importText('null')).toThrow(); expect(() => importText(t.slice(0, -40))).toThrow('beschädigt');
    const s = seal(full(), 1, 'x', 1); expect(() => importText(damage(s))).toThrow('beschädigt'); expect(() => importText(seal({ ...full(), version: SAVE_VERSION + 1 }, 1, 'x', 1))).toThrow(NewerSaveError); expect(checksum('a')).not.toBe(checksum('b'));
  });
});

describe('Speicher', () => {
  it('speichert und lädt über Neustarts hinweg', async () => { const b = memoryBackend(), p = full(); await createSaveStore([b]).save(p); const s = createSaveStore([b]); same(await s.load(), p); expect(s.report).toMatchObject({ source: 'main', message: null }); expect((await createSaveStore([memoryBackend()]).load()).characters).toEqual([]); });
  it('hält den Stand zum Zeitpunkt des Aufrufs fest und schreibt zuletzt den neuesten', async () => { const b = memoryBackend(), s = createSaveStore([b]), p = gold(1); const a = s.save(p); p.resources.gold = 2; const c = s.save(p); p.resources.gold = 3; const d = s.save(p); p.resources.gold = 99; await Promise.all([a, c, d]); expect((await createSaveStore([b]).load()).resources.gold).toBe(3); });
  it('greift bei Beschädigung zur Sicherung und bewahrt das beschädigte Original', async () => {
    quiet(); const b = memoryBackend(); vi.useFakeTimers({ now: 1e12 }); const s = createSaveStore([b]); await s.save(gold(1)); vi.advanceTimersByTime(11 * 60_000); await s.save(gold(2)); vi.useRealTimers();
    for (const bad of [b.entries.main!.slice(0, 200), damage(b.entries.main!), '', '{}']) { const c = memoryBackend({ ...b.entries, main: bad }), t = createSaveStore([c]), p = await t.load(); expect(p.resources.gold).toBe(1); expect(t.report.source).toBe('backup'); expect(t.report.message).toContain('Sicherung'); await t.save(p); expect(c.entries.broken).toBe(bad); expect(open(c.entries.main).state).toBe('ok'); }
    const only = memoryBackend({ main: damage(seal(full(), 4, 'x', 5)) }), r = createSaveStore([only]); expect((await r.load()).characters).toHaveLength(1); expect(r.report.source).toBe('repaired'); const none = createSaveStore([memoryBackend({ main: 'müll' })]); expect((await none.load()).characters).toEqual([]); expect(none.report.message).toContain('Kopie');
  });
  it('staffelt Sicherungen über Minuten, Stunden und Tage', async () => {
    const b = memoryBackend(), s = createSaveStore([b]); vi.useFakeTimers({ now: 1e12 }); for (let m = 0; m < 60 * 60; m += 5) { await s.save(gold(m)); vi.advanceTimersByTime(5 * 60_000); } const now = Date.now(), age = (k: string) => (now - (open(b.entries[k]) as any).env.savedAt) / 60_000; vi.useRealTimers();
    expect(age('main')).toBeLessThanOrEqual(5); expect(age('backup1')).toBeLessThanOrEqual(20); expect(age('backup2')).toBeGreaterThan(20); expect(age('backup2')).toBeLessThanOrEqual(150); expect(age('backup3')).toBeGreaterThanOrEqual(12 * 60); const l = await s.backups(); expect(l).toHaveLength(3); expect((await s.restore(l[2]!.id)).resources.gold).toBeLessThanOrEqual(60 * 48); await expect(s.restore('weg')).rejects.toThrow('nicht mehr');
  });
  it('verliert bei zwei offenen Fenstern keinen der beiden Stände', async () => {
    const b = memoryBackend(); await createSaveStore([b]).save(gold(1)); const one = createSaveStore([b]), two = createSaveStore([b]); await one.load(); await two.load(); const conflict = () => JSON.parse((open(b.entries.conflict) as any).env.data).resources.gold;
    await one.save(gold(10)); expect(b.entries.conflict).toBeUndefined(); await two.save(gold(20)); expect(conflict()).toBe(10); await one.save(gold(11)); expect(conflict()).toBe(20); expect((await one.backups()).some((x) => x.id)).toBe(true);
  });
  it('sichert den alten Stand vor einem Import', async () => { const b = memoryBackend(), s = createSaveStore([b]); await s.save(gold(5)); await s.save(gold(6)); const p = s.importText(exportText(full())); await s.save(p); expect(goldIn(b.entries.beforeImport)).toBe(6); });
  it('behält bei mehreren Importen den eigenen, auch ungespeicherten Stand', async () => {
    const b = memoryBackend(), s = createSaveStore([b]), mine = gold(5); await s.save(mine); mine.resources.gold = 4321; let cur = mine; for (const n of [1, 2, 3]) { cur = s.importText(exportText(gold(n)), cur); await s.save(cur); } expect(goldIn(b.entries.main)).toBe(3); expect(goldIn(b.entries.beforeImport)).toBe(4321);
    const id = (open(b.entries.beforeImport) as any).env.checksum; expect((await s.backups()).some((x) => x.id === id)).toBe(true); const back = await s.restore(id, cur); expect(back.resources.gold).toBe(4321);
  });
  it('behält den eigenen Stand auch bei zwei Importen ohne Angabe des laufenden', async () => { const b = memoryBackend(), s = createSaveStore([b]); await s.save(gold(1)); await s.save(gold(9100)); for (const n of [1, 2]) await s.save(s.importText(exportText(gold(n)))); expect([goldIn(b.entries.main), goldIn(b.entries.beforeImport)]).toEqual([2, 9100]); });
  it('erkennt fremde Stände bei stehender und springender Uhr', async () => {
    let r = 11; const rnd = (n: number) => (r = (r * 48271) % 2147483647) % n;
    for (let i = 0; i < 300; i++) {
      vi.useFakeTimers({ now: 1e12, toFake: ['Date'] }); const b = memoryBackend(), pre = createSaveStore([b]); for (let k = rnd(5); k >= 0; k--) await pre.save(gold(1));
      const one = createSaveStore([b]), two = createSaveStore([b]); await one.load(); for (let k = rnd(4); k > 0; k--) await one.save(gold(50)); await two.load(); for (let k = rnd(3); k >= 0; k--) { if (!rnd(3)) vi.setSystemTime(Date.now() + rnd(3) - 1); await one.save(gold(777)); }
      await two.save(gold(3)); vi.useRealTimers(); expect([goldIn(b.entries.main), goldIn(b.entries.conflict)]).toEqual([3, 777]);
    }
  });
  it('verkraftet eine zurückgestellte Uhr', async () => {
    const b = memoryBackend(), day = 24 * 3600_000; vi.useFakeTimers({ now: 1e12 + day }); await createSaveStore([b]).save(gold(1)); vi.setSystemTime(1e12); const one = createSaveStore([b]), two = createSaveStore([b]); await one.load(); await two.load(); for (let i = 0; i < 45; i++) { vi.advanceTimersByTime(15_000); await one.save(gold(1000 + i)); } for (let i = 0; i < 28; i++) { vi.advanceTimersByTime(15_000); await two.save(gold(5000 + i)); }
    const n = createSaveStore([b]), p = await n.load(); vi.useRealTimers(); expect(p.resources.gold).toBe(5027); expect(n.report.source).toBe('main'); expect(goldIn(b.entries.conflict)).toBe(1044);
  });
  it('meldet bei drei Fenstern nacheinander beide fremden Stände', async () => {
    const b = memoryBackend(); await createSaveStore([b]).save(gold(1)); const l = [1, 2, 3].map(() => createSaveStore([b])); for (const s of l) await s.load(); await l[0]!.save(gold(1119)); await l[1]!.save(gold(2)); await l[2]!.save(gold(3)); const seen: number[] = []; for (let i = 0; i < 3; i++) { const s = createSaveStore([b]), p = await s.load(); if (s.report.message) seen.push(goldIn(b.entries.conflict)); await s.save(p); } expect(seen).toEqual([2, 1119]); expect(goldIn(b.entries.conflictOld)).toBe(1119);
  });
  it('hebt einen abweichenden Stand der zweiten Ablage auf', async () => { const a = memoryBackend(), b = memoryBackend(); await createSaveStore([a]).save(gold(5)); await createSaveStore([b]).save(gold(6)); const s = createSaveStore([a, b]), p = await s.load(), other = p.resources.gold === 6 ? a : b; await s.save(p); expect(goldIn(other.entries.conflictOld)).toBe(p.resources.gold === 6 ? 5 : 6); expect(s.report.message).toBeNull(); });
  it('hält auf Wunsch an, statt den Stand eines anderen Fensters zu ersetzen', async () => {
    const b = memoryBackend(); await createSaveStore([b]).save(gold(1)); const calls: string[] = [], old = createSaveStore([b], { onConflict: (m) => calls.push(m) }), other = createSaveStore([b]); await old.load(); await other.load(); await other.save(gold(5000));
    await expect(old.save(gold(1))).rejects.toThrow(StaleSaveError); expect(calls[0]).toContain('anderen Fenster'); expect(goldIn(b.entries.main)).toBe(5000); old.takeOver(); await old.save(gold(2)); expect([goldIn(b.entries.main), goldIn(b.entries.conflict)]).toEqual([2, 5000]);
  });
  it('hält nur an, wenn der vorgefundene Stand wirklich neuer ist als der geladene', async () => {
    quiet(); const t = (n: number, rev: number) => seal(gold(n), rev, 'fremd', rev);
    for (const [found, stops] of [[5, false], [10, false], [11, true]] as const) {
      const idb = memoryBackend({ main: t(1, found) }), ls = memoryBackend({ main: t(2, 10) }); let dead = true; const slow: Backend = { name: 'indexeddb', read: () => (dead ? Promise.reject(new Error('stumm')) : idb.read()), commit: (plan) => idb.commit(plan) }, calls: string[] = [], s = createSaveStore([slow, ls], { onConflict: (m) => calls.push(m) });
      expect((await s.load()).resources.gold).toBe(2); dead = false; const w = s.save(gold(3)); if (stops) await expect(w).rejects.toThrow(StaleSaveError); else await w; expect(calls).toHaveLength(stops ? 1 : 0); expect([goldIn(idb.entries.main), goldIn(idb.entries.conflictOld ?? idb.entries.main)]).toEqual(stops ? [1, 1] : [3, 1]); expect((await s.backups()).length).toBeGreaterThan(0);
    }
    // Ganz ohne geladenen Stand ist jeder vorgefundene neuer, auch nach eigenen, gescheiterten Speicherversuchen
    const only = memoryBackend({ main: t(9, 5) }); let dead = true; const late: Backend = { name: 'indexeddb', read: () => (dead ? Promise.reject(new Error('stumm')) : only.read()), commit: (plan) => (dead ? Promise.reject(new Error('stumm')) : only.commit(plan)) }, s = createSaveStore([late], { onConflict: () => {} }); await s.load(); await expect(s.save(gold(0))).rejects.toThrow('stumm'); dead = false; await expect(s.save(gold(0))).rejects.toThrow(StaleSaveError); expect(goldIn(only.entries.main)).toBe(9);
  });
  it('meldet beim Laden den Stand eines anderen Fensters genau einmal und behält ihn', async () => {
    const b = memoryBackend(); await createSaveStore([b]).save(gold(1)); const a = createSaveStore([b]), c = createSaveStore([b]); await a.load(); await c.load(); await c.save(gold(5000)); await a.save(gold(2)); const n = createSaveStore([b]), p = await n.load(); expect(p.resources.gold).toBe(2); expect(n.report.message).toContain('anderen Fenster'); await n.save(p); const m = createSaveStore([b]); await m.load(); expect(m.report.message).toBeNull(); expect(goldIn(b.entries.conflictOld)).toBe(5000);
  });
  it('erkennt fremde Stände auch bei drei Fenstern in beliebiger Folge', async () => {
    vi.useFakeTimers({ now: 1e12 }); const tick = () => vi.advanceTimersByTime(1000), b = memoryBackend(); await createSaveStore([b]).save(gold(1)); const one = createSaveStore([b]), two = createSaveStore([b]); await one.load(); await two.load(); for (let i = 0; i < 40; i++) { tick(); await two.save(gold(100 + i)); } tick(); await one.save(gold(7)); const three = createSaveStore([b]); await three.load(); tick(); await one.save(gold(8)); tick(); await three.save(gold(3)); vi.useRealTimers(); expect(goldIn(b.entries.conflict)).toBe(8);
  });
  it('nimmt den neuesten heilen Stand aus allen Fächern', async () => {
    quiet(); const t = (n: number, rev: number) => seal(gold(n), rev, 'x', rev), s = createSaveStore([memoryBackend({ main: 'kaputt', backup1: t(9000, 900) }), memoryBackend({ main: t(10, 5) })]); expect((await s.load()).resources.gold).toBe(9000); expect(s.report.source).toBe('backup');
    const only = createSaveStore([memoryBackend({ main: 'kaputt', conflict: t(77, 3) })]); expect((await only.load()).resources.gold).toBe(77); const none = createSaveStore([]); await none.load(); expect(none.report.message).toContain('speichert nichts');
  });
  it('überschreibt nie einen Stand aus einer neueren Spielversion', async () => { const t = seal({ ...gold(9), version: SAVE_VERSION + 1 }, 3, 'x', 1), b = memoryBackend({ main: t }), s = createSaveStore([b]); await expect(s.load()).rejects.toThrow(NewerSaveError); await expect(s.save(gold(0))).rejects.toThrow(NewerSaveError); expect(b.entries.main).toBe(t); expect(() => planSave({ main: t }, 'x', { writer: 'a', known: new Set(), time: 1 })).toThrow(NewerSaveError); });
  it('nutzt die jeweils neuere Ablage und kommt mit dem Ausfall einer Ablage zurecht', async () => {
    quiet(); const a = memoryBackend(), b = memoryBackend(); await createSaveStore([a, b]).save(gold(1)); const s = createSaveStore([b]); await s.load(); await s.save(gold(2)); expect((await createSaveStore([a, b]).load()).resources.gold).toBe(2);
    const dead: Backend = { name: 'indexeddb', read: () => Promise.reject(new Error('tot')), commit: () => Promise.reject(new Error('tot')) }, t = createSaveStore([dead, b]); expect((await t.load()).resources.gold).toBe(2); await t.save(gold(3)); expect((await createSaveStore([b]).load()).resources.gold).toBe(3); const x = createSaveStore([dead]); await x.load(); expect(x.report.message).toContain('antwortet nicht'); await expect(x.save(gold(1))).rejects.toThrow('tot');
  });
  it('schreibt localStorage noch im selben Aufruf und opfert bei Platzmangel nur Sicherungen', async () => {
    const m = new Map<string, string>(); let quota = Infinity; const ls = { get length() { return m.size; }, key: (i: number) => [...m.keys()][i] ?? null, getItem: (k: string) => m.get(k) ?? null, removeItem: (k: string) => void m.delete(k), clear: () => m.clear(), setItem: (k: string, v: string) => { let n = v.length; for (const [q, w] of m) if (q !== k) n += w.length; if (n > quota) throw new Error('voll'); m.set(k, v); } } as Storage;
    const s = createSaveStore([localStorageBackend(ls)]); void s.save(gold(7)); void s.save(gold(8)); expect(JSON.parse(JSON.parse(m.get('rogue-duo-eclipse:main')!).data).resources.gold).toBe(8);
    const old = m.get('rogue-duo-eclipse:main')!; for (const k of ['backup1', 'backup2', 'backup3']) m.set(`rogue-duo-eclipse:${k}`, old); quota = old.length * 3.5; await s.save(gold(9)); expect((await createSaveStore([localStorageBackend(ls)]).load()).resources.gold).toBe(9); expect(m.has('rogue-duo-eclipse:backup1')).toBe(true);
    // Fremder Stand bei knappem Platz: die Konfliktkopie geht vor älteren Sicherungen
    m.clear(); quota = Infinity; const one = createSaveStore([localStorageBackend(ls)]), later = Date.now() + 1000; vi.spyOn(Date, 'now').mockImplementation(() => later); /* sonst gälte eine Sicherung aus derselben Millisekunde als neuer */ await one.save(gold(1)); for (const k of ['backup1', 'backup2', 'backup3']) m.set(`rogue-duo-eclipse:${k}`, old); const two = createSaveStore([localStorageBackend(ls)]); await two.load(); await one.save(gold(777)); quota = [...m.values()].reduce((n, v) => n + v.length, 0) + 10; await two.save(gold(3)); expect([goldIn(m.get('rogue-duo-eclipse:main')), goldIn(m.get('rogue-duo-eclipse:conflict'))]).toEqual([3, 777]);
    // Reicht der Platz gar nicht, bleibt alles wie zuvor
    const before = new Map(m); quota = 50; await expect(two.save(gold(4))).rejects.toThrow('voll'); quota = Infinity; expect(m.get('rogue-duo-eclipse:main')).toBe(before.get('rogue-duo-eclipse:main'));
    vi.restoreAllMocks();
  });
});

describe('Dauerhafter Speicher des Browsers', () => {
  const disk = (): Backend => ({ ...memoryBackend(), name: 'indexeddb' }), browser = (storage: unknown, more: object = {}) => vi.stubGlobal('navigator', { storage, ...more }), settle = () => new Promise((r) => setTimeout(r)), born = () => hero({ level: 1 }).p;
  const played = async () => { const s = createSaveStore([disk()]); await s.load(); await s.save(born()); await settle(); return s.storage.persistence; };
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
  it('meldet Zusage und Ablehnung; ohne Antwort bleibt der Zustand offen', async () => {
    browser({ persist: async () => true, persisted: async () => false }); expect(await played()).toBe('granted'); browser({ persist: async () => false, persisted: async () => false }); expect(await played()).toBe('denied');
    browser(undefined); expect(await played()).toBe('unknown'); browser({}); expect(await played()).toBe('unknown'); vi.stubGlobal('navigator', undefined); expect(await played()).toBe('unknown');
    quiet(); browser({ persist: async () => { throw new Error('gesperrt'); }, persisted: () => { throw new Error('gesperrt'); } }); expect(await played()).toBe('unknown');
  });
  it('kennt eine frühere Zusage schon nach dem Laden und fragt erst mit Charakter, dann nur einmal', async () => {
    const persist = vi.fn(async () => true); browser({ persist, persisted: async () => true }); const s = createSaveStore([disk()]); await s.load(); await settle(); expect(s.storage.persistence).toBe('granted');
    await s.save(gold(1)); expect(persist).not.toHaveBeenCalled(); await s.save(born()); await s.save(born()); expect(persist).toHaveBeenCalledTimes(1);
    browser({ persist, persisted: async () => false }); const n = createSaveStore([disk()]); await n.load(); await settle(); expect(n.storage.persistence).toBe('unknown'); // ungefragt ist nicht abgelehnt
  });
  it('warnt im Safari-Tab unabhängig von der Zusage, nicht in der Web-App und nicht anderswo', () => {
    const s = createSaveStore([disk()]); browser({}, { standalone: false }); expect(s.storage.mayExpire).toBe(true); browser({}, { standalone: true }); expect(s.storage.mayExpire).toBe(false); browser({}); expect(s.storage.mayExpire).toBe(false);
  });
});

describe('Speichern im Spiel bleibt billig', () => {
  const twin = (): [Backend, Backend & { entries: Record<string, string> }] => { const m = memoryBackend(); return [m, m]; };
  it('zerlegt unveränderte Stände und Sicherungen nicht bei jedem Speichern erneut', async () => {
    let now = 1.7e12; vi.spyOn(Date, 'now').mockImplementation(() => now); const [b, m] = twin(), s = createSaveStore([b]), p = gold(1); await s.load(); for (let i = 0; i < 12; i++) { now += 11 * 60_000 * (i + 1); p.resources.gold = i; await s.save(p); } expect(Object.keys(m.entries)).toEqual(expect.arrayContaining(['main', 'backup1', 'backup2']));
    const parse = vi.spyOn(JSON, 'parse'); for (let i = 0; i < 5; i++) { now += 15_000; p.resources.gold = 100 + i; await s.save(p); } expect(parse).not.toHaveBeenCalled(); parse.mockRestore(); expect(goldIn(m.entries.main)).toBe(104); vi.restoreAllMocks();
  });
  it('bemerkt trotzdem jeden von außen veränderten Hauptstand', async () => {
    const [b, m] = twin(), s = createSaveStore([b]); await s.load(); await s.save(gold(1)); await s.save(gold(2)); const hurt = (m.entries.main = damage(m.entries.main!)); await s.save(gold(3)); expect(m.entries.broken).toBe(hurt); expect(goldIn(m.entries.main)).toBe(3);
    const other = seal(gold(77), Date.now() + 1e6, 'fremd', Date.now()); m.entries.main = other; await s.save(gold(4)); expect(m.entries.conflict).toBe(other); expect(goldIn(m.entries.main)).toBe(4); expect((open(m.entries.main) as any).env.rev).toBeGreaterThan((open(other) as any).env.rev);
  });
});
