import { afterEach, describe, expect, it } from 'vitest';
import { gzipSync } from 'node:zlib';
import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { RunShare } from '../server/ports';
import { rotate, unpack, verify } from '../server/worker/backup';
import { Db } from '../server/worker/db';
import { MIGRATIONS } from '../server/worker/migrations';
import { createJobs } from '../server/worker/jobs';
import { SAVE_VERSION } from '../src/contracts/meta';
import { Rng } from '../src/core/rng';
import { generateItem } from '../src/data/items';
import { LEGENDARIES } from '../src/data/legendaryIds';
import { worldFor } from '../src/meta/common';
import { newCharacter } from '../src/meta/profile';
import { stampFormat } from '../src/meta/saving/format';
import { activate, startWorld } from '../src/meta/worlds';
import { contentSum } from '../src/meta/saving/compare';
import { importText, open } from '../src/meta/saving/envelope';
import { hero, item, loot } from './meta.helpers';
import { PASSWORD, browser, cleanup, envelope, folder, profile, serve } from './server.kit';
import { usePace } from '../src/data/pace';
usePace(false); // prüft die bisherige Stellung, auch wenn CHAPTERS_LIVE an ist
afterEach(cleanup);
const DAY = 864e5;
const player = async (s: Awaited<ReturnType<typeof serve>>, name = 'Mira') => { const b = browser(s.url); await b.json('POST', 'api/register', { name, password: PASSWORD }); return b; };
const share = (o: Partial<RunShare> = {}): RunShare => ({ run: { time: 700, cleared: [1, 2, 3], secrets: 1 }, loot: loot({ xp: 500, resources: { gold: 300 }, items: [item({ rarity: 'rare' })], kills: 12 }), story: ['lore_x1', 'veyra_1'], outcome: 'victory', ...o });
const jobs = (dir = folder(), now?: () => number) => createJobs({ db: join(dir, 'daten', 'spiel.db'), backups: join(dir, 'sicherungen'), backupDays: 14, now });
const account = (j: ReturnType<typeof jobs>, name = 'Mira', p = profile()) => { const id = j.create(name, 'x', 'y'); j.savePut(id, 0, 'client', Buffer.from(envelope(p)), 'Test'); return { id, p, hero: p.characters[0]!.id }; };

describe('Spielstände', () => {
  it('legt die Hülle bytegenau ab und zählt Fassungen', async () => {
    const s = await serve(), b = await player(s), a = JSON.parse(envelope(profile('Mira', 'guardian', 5))), text = ` ${JSON.stringify({ ...a, spaeter: 'bleibt' })}\n`; expect((await b.json('GET', 'api/save')).status).toBe(404); expect((await b.put(0, text)).body).toEqual({ rev: 1 }); const g = await b.fetch(`${s.url}api/save`); expect(g.headers.get('etag')).toBe('"1"'); expect(await g.text()).toBe(text);
    expect((await b.put(1, gzipSync(envelope(profile('Mira', 'guardian', 9))), { 'content-encoding': 'gzip' })).body).toEqual({ rev: 2 }); expect((await b.json('GET', 'api/account')).body).toMatchObject({ saveRev: 2, save: { rev: 2, characters: [{ name: 'Mira', classId: 'guardian', level: 1 }], regions: 1 } }); expect((await b.json('GET', 'api/save?rev=1')).body.spaeter).toBe('bleibt');
  });
  it('erkennt zwei Geräte: genau einer schreibt, der andere erfährt es', async () => {
    const s = await serve(), b = await player(s), c = browser(s.url); await c.json('POST', 'api/login', { name: 'Mira', password: PASSWORD }); await b.put(0, envelope(profile('Mira', 'guardian', 1)));
    const r = await Promise.all([b.put(1, envelope(profile('Mira', 'guardian', 2))), c.put(1, envelope(profile('Mira', 'guardian', 3))), b.put(1, envelope(profile('Mira', 'guardian', 4)))]); expect(r.map((x) => x.status).sort()).toEqual([200, 409, 409]); expect(r.find((x) => x.status === 409)!.body).toMatchObject({ error: 'save_conflict', server: { rev: 2 } });
    expect((await c.json('POST', 'api/save/keep', envelope(profile('Verloren', 'shade', 77)), { 'content-type': 'text/plain' })).body).toEqual({ rev: 3 }); expect((await b.json('GET', 'api/account')).body.saveRev).toBe(2); expect((await b.put(2, envelope(profile('Mira', 'guardian', 5)))).body).toEqual({ rev: 4 }); const l = (await b.json('GET', 'api/saves')).body; expect(l.find((v: any) => v.rev === 3)).toMatchObject({ source: 'conflict', current: false, characters: [{ name: 'Verloren' }] }); expect(l.filter((v: any) => v.current).map((v: any) => v.rev)).toEqual([4]);
    expect((await b.json('POST', 'api/saves/restore', { rev: 3, base: 2 })).status).toBe(409); expect((await b.json('POST', 'api/saves/restore', { rev: 99, base: 4 })).status).toBe(404); expect((await b.json('POST', 'api/saves/restore', { rev: 3, base: 4 })).body).toEqual({ rev: 5 }); expect(importText(await (await b.fetch(`${s.url}api/save`)).text()).profile.resources.gold).toBe(77);
  });
  it('weist kaputte, neuere und fremde Daten ab, ohne den Stand anzutasten', async () => {
    const s = await serve(), b = await player(s), good = JSON.parse(envelope(profile())); await b.put(0, JSON.stringify(good)); const bad = async (v: unknown, base = 1) => (await b.put(base, typeof v === 'string' ? v : JSON.stringify(v))).body.error;
    expect(await bad('')).toBe('save_invalid'); expect(await bad('{}')).toBe('save_invalid'); expect(await bad({ ...good, checksum: 'x' })).toBe('save_invalid'); expect(await bad({ ...good, version: 99 })).toBe('save_newer'); expect(await bad({ ...good, format: 'anders' })).toBe('save_invalid'); const deep = '['.repeat(200_000) + ']'.repeat(200_000); expect(await bad({ ...good, data: deep })).toBe('save_invalid');
    const { checksum } = await import('../src/meta/saving/envelope'), sealed = (data: string) => ({ ...good, data, checksum: checksum(data) }); for (const d of ['null', '[]', '5', '{"characters":[]', '"x"', deep]) expect(await bad(sealed(d))).toBe('save_invalid'); expect((await b.put(1, Buffer.from([0xff, 0xfe, 0x7b]))).body.error).toBe('save_invalid');
    for (const h of ['', '*', 'W/"1"', '1', '"-1"', '"1", "2"']) expect((await b.put(1, JSON.stringify(good), { 'if-match': h })).status).toBe(400); expect((await b.put(1, JSON.stringify(good), { 'x-save-reason': 'run' })).status).toBe(400); expect((await b.json('GET', 'api/account')).body.saveRev).toBe(1);
  });
  it('drosselt das Schreiben und kennt keine fremden Stände', async () => {
    const s = await serve(), b = await player(s), c = await player(s, 'Jon'); let n = 0; for (let i = 0; i < 22; i++) { const r = await b.put(n, envelope(profile('Mira', 'guardian', i + 1))); if (r.status === 200) n = r.body.rev; else expect(r.status).toBe(429); } expect(n).toBe(20); expect((await c.json('GET', 'api/save')).status).toBe(404); expect((await c.json('GET', 'api/save?rev=1')).status).toBe(404); expect((await c.json('GET', 'api/saves')).body).toEqual([]);
  });
  it('hebt ältere Fassungen gestaffelt auf, auch bei dauerndem Speichern', () => {
    let t = Date.UTC(2026, 0, 5, 0, 7); const j = jobs(folder(), () => t), { id } = account(j); let rev = 1; const step = (ms: number, gold: number) => { t += ms; rev = j.savePut(id, rev, 'client', Buffer.from(envelope(profile('Mira', 'guardian', gold))), 'T').rev; };
    for (let i = 0; i < 1200; i++) step(i < 400 ? 20_000 : 21 * 60_000, i + 1); const l = j.saveList(id), ages = l.map((v) => t - v.savedAt); expect(l.length).toBeLessThan(15); expect(l[0]).toMatchObject({ rev, current: true }); for (const min of [10 * 60_000, 36e5, DAY, 7 * DAY]) expect(ages.some((a) => a >= min && a <= 2.2 * min)).toBe(true); expect(j.profile(id).profile.resources.gold).toBe(1200); return j.close();
  });
  it('bewahrt den vorigen Stand, wenn alle Charaktere verschwinden oder eine Wahl ihn ablöst', () => {
    let t = Date.UTC(2026, 0, 5); const j = jobs(folder(), () => t), { id } = account(j, 'Mira', profile('Alt', 'guardian', 42)), put = (p: ReturnType<typeof profile>, why: 'client' | 'adopt' | 'resolve' = 'client') => { t += 1000; j.savePut(id, j.info(id).saveRev, why, Buffer.from(envelope(p)), 'T'); }; const empty = profile(); empty.characters = []; put(empty); for (let i = 0; i < 80; i++) { t += 6 * 36e5; put(profile('Neu', 'shade', i + 1)); }
    expect(j.saveList(id).map((v) => v.characters[0]?.name)).toContain('Alt'); for (let i = 0; i < 9; i++) put(profile(`Wahl${i}`), 'resolve'); expect(j.saveList(id).filter((v) => /^Wahl/.test(v.characters[0]?.name ?? '')).length).toBeLessThanOrEqual(9); t += 31 * DAY; put(profile('Ende')); expect(j.saveList(id).map((v) => v.characters[0]?.name)).not.toContain('Alt'); return j.close();
  });
});

describe('Abrechnung von Mehrspielerläufen', () => {
  const start = (j: ReturnType<typeof jobs>, a: { id: number; hero: string }, id = 'lauf1') => j.runOpen({ id, region: 'woods', difficulty: 'wanderer', seed: 5, players: [{ accountId: a.id, characterId: a.hero }] });
  it('bewahrt die Taten der Gruppe in der Abrechnung, auch über einen Zwischenstand; ältere Einträge haben keine', () => {
    const party = [{ slot: 0, name: 'Mira', classId: 'guardian' as const, damage: 900, revives: 2, own: true }, { slot: 1, name: 'Nyx', classId: 'shade' as const, damage: 1200, revives: 0, own: false }], j = jobs(), a = account(j); start(j, a); expect(j.runBook('lauf1', a.id, share({ party })).summary.party).toEqual(party); expect(j.runUnseen(a.id)[0]!.summary.party).toEqual(party);
    start(j, a, 'lauf2'); j.runCheckpoint('lauf2', [{ accountId: a.id, share: share({ party }) }]); expect(j.runRecover()).toEqual({ booked: 1, failed: 0 }); expect(j.runUnseen(a.id).map((r) => r.summary.party?.length)).toEqual([2, 2]); start(j, a, 'lauf3'); expect(j.runBook('lauf3', a.id, share()).summary.party).toBeUndefined(); return j.close();
  });
  it('bucht einmal, auch wenn sie zweimal gerufen wird', () => {
    const j = jobs(), a = account(j, 'Mira', profile('Mira', 'guardian', 10)); start(j, a); const r = j.runBook('lauf1', a.id, share()), again = j.runBook('lauf1', a.id, share({ loot: loot({ xp: 9999 }) })); expect(again).toEqual(r); expect(r).toMatchObject({ runId: 'lauf1', rev: 2, characterId: a.hero, summary: { victory: true, kills: 12 } });
    const p = j.profile(a.id).profile, c = p.characters[0]!; expect([c.stats.runs, c.stats.victories, p.resources.gold > 300, p.story.lore, p.story.flags.veyra_1]).toEqual([1, 1, true, ['x1'], 1]); expect(p.story.unlockedRegions.length).toBeGreaterThan(1); expect(j.saveList(a.id).map((v) => [v.rev, v.source])).toEqual([[2, 'run'], [1, 'client']]); expect(j.info(a.id).unseenRuns).toBe(1); expect(j.runUnseen(a.id)).toEqual([r]); j.runSeen(a.id, ['lauf1']); expect(j.info(a.id).unseenRuns).toBe(0); return j.close();
  });
  it('übernimmt eine allein begonnene Mission genau einmal, mit der bisherigen Beute als erstem Zwischenstand', () => {
    const p = profile('Mira'), hero = p.characters[0]!.id; p.openRun = { id: 'solo-1', characterId: hero, regionId: 'woods', difficulty: 'wanderer', phase: 'active', time: 60, cleared: [1], secrets: 0, loot: loot() } as never; const dir = folder(), j = jobs(dir), a = account(j, 'Mira', p), k = account(j, 'Jon', profile('Jon', 'shade'));
    const go = (id: string, openRun: string, other = k.hero) => j.runAdopt({ id, region: 'woods', difficulty: 'wanderer', seed: 5, players: [{ accountId: a.id, characterId: a.hero }, { accountId: k.id, characterId: other }] }, { accountId: a.id, openRun, share: share({ loot: loot({ xp: 70 }), outcome: 'disconnected' }) });
    expect(() => go('s1', 'solo-1', 'fehlt')).toThrow(); expect(j.runKnown('s1', a.id)).toBe(false); expect(j.profile(a.id).profile.openRun?.id).toBe('solo-1'); // alles oder nichts
    expect(go('s1', 'solo-1')).toEqual({ rev: 2 }); const q = j.profile(a.id).profile; expect(q.openRun).toBeUndefined(); expect(q.lastRun).toBe('solo-1'); expect([j.runKnown('s1', a.id), j.runKnown('s1', k.id), j.runKnown('s2', a.id)]).toEqual([true, true, false]); expect(() => go('s1', 'solo-1')).toThrow(); expect(() => go('s2', 'solo-1'), 'laut Stand schon übergeben').toThrow(); expect(go('s3', 'solo-3')).toEqual({ rev: 2 }); // Browser laden den offenen Lauf sonst nie hoch: Dann bleibt der Stand, wie er ist
    expect(j.runRecover()).toEqual({ booked: 2, failed: 0 }); expect(j.runUnseen(a.id).map((r) => r.summary.xpGained > 0)).toEqual([true, true]); expect(j.runUnseen(k.id), 'ohne Zwischenstand gibt es nichts zu verbuchen').toEqual([]); expect(() => go('s1', 'solo-1')).toThrow(); return j.close();
  });
  it('schreibt den übergebenen Stand in der Formatfassung, die sein Inhalt verlangt, und bucht in der Welt dessen, der spielt', () => {
    const p = profile('Mira'), alt = p.characters[0]!, neu = newCharacter('Neu', 'shade'), rare = LEGENDARIES.find((l) => l.from && (!l.classes || l.classes.includes('guardian')))!; alt.inventory.push(generateItem(new Rng(3), { itemLevel: 25, classId: 'guardian', legendary: rare.id })); startWorld(p, neu); activate(p, neu.id);
    p.openRun = { id: 'solo-1', characterId: alt.id, regionId: 'woods', difficulty: 'wanderer', phase: 'active', time: 60, cleared: [1], secrets: 0, loot: loot() } as never; const j = jobs(), a = account(j, 'Mira', stampFormat(p)), had = worldFor(p, neu).resources.gold;
    expect(j.runAdopt({ id: 's1', region: 'woods', difficulty: 'wanderer', seed: 5, players: [{ accountId: a.id, characterId: alt.id }] }, { accountId: a.id, openRun: 'solo-1', share: share() })).toEqual({ rev: 2 }); expect(j.profile(a.id).profile.version).toBe(SAVE_VERSION);
    j.runBook('s1', a.id, share()); const q = j.profile(a.id).profile, by = (n: string) => q.characters.find((c) => c.name === n)!; expect([q.version, by('Mira').stats.runs]).toEqual([SAVE_VERSION, 1]); expect(by('Neu').stats.runs).toBe(0); expect(worldFor(q, by('Neu')).resources.gold).toBe(had); expect(worldFor(q, by('Mira')).resources.gold).toBeGreaterThan(300); return j.close();
  });
  it('legt einen Fund genau einmal an: Stand und Vermerk zusammen, auch über Absturz und verspätete Zwischenstände', async () => {
    const dir = folder(), j = jobs(dir), a = account(j), find = item({ slot: 'helm', rarity: 'epic' }), rest = item({ slot: 'boots' }), run = share({ loot: loot({ items: [find, rest] }), outcome: 'disconnected' }), own = (x = j) => { const c = x.profile(a.id).profile.characters[0]!; return [...Object.values(c.equipment), ...c.inventory].filter((i) => i?.uid === find.uid).length; }; start(j, a);
    expect(j.runWear('lauf1', a.id, { item: find, rev: 7 }, run)).toEqual({ stale: true }); expect(own()).toBe(0); const r = j.runWear('lauf1', a.id, { item: find, slot: 'helm', rev: 1 }, run); expect(r).toMatchObject({ hero: { rev: 2, characterId: a.hero } }); expect((r as any).hero.gear.worn.some((g: string) => g.startsWith(find.uid))).toBe(true); expect(j.profile(a.id).profile.characters[0]!.equipment.helm!.uid).toBe(find.uid);
    expect(j.runWear('lauf1', a.id, { item: find, rev: 1 }, run)).toMatchObject({ hero: { rev: 2 } }); expect(own()).toBe(1); // die Antwort ging verloren, der Browser fragt noch einmal
    expect(j.runWear('lauf1', a.id, { item: item({ slot: 'weapon', classId: 'shade' }), rev: 2 }, run)).toHaveProperty('error'); expect(j.profile(a.id).rev).toBe(2);
    j.runCheckpoint('lauf1', [{ accountId: a.id, share: run }]); await j.close(); // dieser Zwischenstand weiß noch nichts vom Anlegen
    const n = jobs(dir); expect(n.runRecover()).toEqual({ booked: 1, failed: 0 }); expect(own(n)).toBe(1); const [q] = n.runUnseen(a.id); expect(q!.summary.itemsWorn!.map((i) => i.uid)).toEqual([find.uid]); expect(q!.summary.itemsKept.map((i) => i.uid)).toEqual([rest.uid]); expect(n.runWear('lauf1', a.id, { item: rest, rev: q!.rev }, run)).toHaveProperty('error'); return n.close();
  });
  it('behält beim Verlassen den angelegten Fund, auch wenn die Abrechnung ihn noch als Beute führt', () => {
    const j = jobs(), a = account(j), find = item({ slot: 'helm', rarity: 'common' }), items = [find, ...Array.from({ length: 6 }, () => item({ rarity: 'epic' }))], run = share({ run: { time: 5, cleared: [], secrets: 0 }, loot: loot({ items }), outcome: 'left' }); start(j, a); j.runWear('lauf1', a.id, { item: find, rev: 1 }, run);
    const r = j.runBook('lauf1', a.id, run), c = j.profile(a.id).profile.characters[0]!; expect(r.summary).toMatchObject({ itemsLost: 0 }); expect(c.equipment.helm!.uid).toBe(find.uid); for (const i of items) expect([...Object.values(c.equipment), ...c.inventory].filter((x) => x?.uid === i.uid)).toHaveLength(1); return j.close();
  });
  it('gibt einen angelegten Fund wieder frei, wenn ein älterer Stand den mit ihm ablöst; Zerlegtes kommt nicht wieder', () => {
    for (const how of ['resolve', 'adopt', 'restore'] as const) {
      const j = jobs(), a = account(j), [helm, boots, ring] = [item({ slot: 'helm', rarity: 'epic' }), item({ slot: 'boots' }), item({ slot: 'ring' })] as const, run = share({ loot: loot({ items: [helm, boots, ring] }), outcome: 'failed' }), before = j.profile(a.id).profile; start(j, a);
      j.runWear('lauf1', a.id, { item: helm, rev: 1 }, run); j.runWear('lauf1', a.id, { item: boots, rev: 2 }, run); expect(j.hero(a.id, a.hero)).toMatchObject({ claims: [helm.uid, boots.uid] });
      const sold = j.profile(a.id).profile; delete sold.characters[0]!.equipment.boots; j.savePut(a.id, 3, 'client', Buffer.from(envelope(sold)), 'T'); expect(j.hero(a.id, a.hero)).toMatchObject({ claims: [helm.uid, boots.uid] }); // gewöhnliches Speichern gibt nichts frei
      if (how === 'restore') j.saveRestore(a.id, 1, 4, 'T'); else j.savePut(a.id, 4, how, Buffer.from(envelope(before)), 'T'); expect(j.hero(a.id, a.hero)).toMatchObject({ claims: [boots.uid] });
      // Der Raum weiß davon vielleicht noch nichts und führt den Vermerk weiter
      const late = { ...run, loot: { ...run.loot, claimed: [helm.uid, boots.uid] } }; j.runCheckpoint('lauf1', [{ accountId: a.id, share: late }]); const { summary } = j.runBook('lauf1', a.id, late), c = j.profile(a.id).profile.characters[0]!, own = [...Object.values(c.equipment), ...c.inventory].map((i) => i!.uid);
      expect([helm, boots, ring].map((i) => own.filter((u) => u === i.uid).length)).toEqual([1, 0, 1]); expect(summary.itemsKept.map((i) => i.uid)).toEqual([helm.uid, ring.uid]); void j.close();
    }
  });
  it('hält den Charakter bis zur Abrechnung fest', async () => {
    const s = await serve(), b = await player(s), p = profile('Mira'), h = p.characters[0]!.id; await b.put(0, envelope(p)); await s.helper.runOpen({ id: 'l', region: 'woods', difficulty: 'wanderer', seed: 1, players: [{ accountId: 1, characterId: h }] }); const q = structuredClone(p); q.characters = [newCharacter('Jon', 'shade')]; expect((await b.put(1, envelope(q))).body.error).toBe('character_in_run'); q.characters.push(p.characters[0]!); expect((await b.put(1, envelope(q))).status).toBe(200);
    const r = await s.helper.runBook('l', 1, share({ outcome: 'left' })); expect(r.summary.victory).toBe(false); expect((await b.json('GET', 'api/runs/unseen')).body).toEqual([r]); expect((await b.json('POST', 'api/runs/seen', { runIds: 'x' })).status).toBe(400); expect((await b.json('POST', 'api/runs/seen', { runIds: ['l'] })).status).toBe(204); q.characters.shift(); expect((await b.put(3, envelope({ ...q, characters: [q.characters[0]!] }))).status).toBe(200);
    // Ein Gerät mit alter Basis überschreibt die Buchung nicht
    expect((await b.put(2, envelope(q))).status).toBe(409);
  });
  it('verbucht nach einem Absturz den letzten Zwischenstand als getrennt, mit allen Funden', async () => {
    const dir = folder(), a = jobs(dir), m = account(a), k = account(a, 'Jon', profile('Jon', 'shade')); a.runOpen({ id: 'l', region: 'woods', difficulty: 'wanderer', seed: 1, players: [{ accountId: m.id, characterId: m.hero }, { accountId: k.id, characterId: k.hero }] }); a.runCheckpoint('l', [{ accountId: m.id, share: share({ outcome: 'left' }) }]);
    const b = jobs(dir); expect(b.runRecover()).toEqual({ booked: 1, failed: 0 }); expect(b.runRecover()).toEqual({ booked: 0, failed: 0 }); const [r] = b.runUnseen(m.id); expect(r!.summary).toMatchObject({ victory: false, disconnected: true, kept: { gold: 300 }, itemsLost: 0 }); expect(b.runUnseen(k.id)).toEqual([]); expect(b.profile(k.id).rev).toBe(1); await a.close(); await b.close();
  });
  it('lässt einen Lauf offen, wenn der Stand aus einer neueren Fassung stammt', () => {
    const dir = folder(), j = jobs(dir), a = account(j); start(j, a); j.runCheckpoint('lauf1', [{ accountId: a.id, share: share() }]); const d = new Db(join(dir, 'daten', 'spiel.db')), e = JSON.parse(envelope(a.p)); d.run('UPDATE saves SET envelope=?', gzipSync(JSON.stringify({ ...e, version: 99 }))); expect(j.runRecover()).toEqual({ booked: 0, failed: 1 }); d.run('UPDATE saves SET envelope=?', gzipSync(JSON.stringify(e))); expect(j.runRecover()).toEqual({ booked: 1, failed: 0 }); d.close(); return j.close();
  });
  it('merkt sich Räume über eine Erneuerung', () => { const j = jobs(); const live = { code: 'ABC234', data: { leader: 1 } }, soon = Date.now() + 1e5; j.roomsSave([{ code: 'OLD234', data: {} }], soon); j.roomsSave([live], soon); expect(j.roomsTake()).toEqual([live]); expect(j.roomsTake()).toEqual([]); j.roomsSave([live], Date.now() - 1); expect(j.roomsTake()).toEqual([]); j.roomsSave([live], soon); j.roomsSave([], soon); expect(j.roomsTake()).toEqual([]); return j.close(); });
});

describe('Datenbank und Sicherung', () => {
  it('sichert im Betrieb, prüft und stellt her', async () => {
    const s = await serve(), b = await player(s); await b.put(0, envelope(profile('Mira', 'guardian', 123))); const r = await s.backup('taeglich'); await b.put(1, envelope(profile('Mira', 'guardian', 999))); expect(readdirSync(join(s.at.backups, 'taeglich'))).toHaveLength(1); const to = join(s.home, 'neu.db'); expect(await unpack(r.file, to)).toBe(1); const d = new Db(to); expect(d.get<{ save_rev: number }>('SELECT save_rev FROM accounts')!.save_rev).toBe(1); d.close();
    writeFileSync(join(s.home, 'kaputt.db.gz'), gzipSync(Buffer.alloc(5000, 1))); await expect(unpack(join(s.home, 'kaputt.db.gz'), join(s.home, 'x.db'))).rejects.toThrow(); expect(() => verify(join(s.home, 'x.db'))).toThrow(); expect((await s.stats()).lastBackup).toBeTruthy();
  });
  it('räumt nur eigene, alte Sicherungen weg', () => { const d = folder(), now = new Date(2026, 5, 30, 4, 17); for (let i = 0; i < 120; i++) { const t = new Date(2026, 5, 30 - i); writeFileSync(join(d, `spiel-${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}.db.gz`), ''); } writeFileSync(join(d, 'fremd.txt'), ''); rotate(d, 'taeglich', 14, now); const l = readdirSync(d).sort(); expect(l).toContain('fremd.txt'); expect(l).toHaveLength(14 + 8 + 1); expect(l.at(-1)).toBe('spiel-2026-06-30.db.gz'); });
  it('weist eine Datenbank aus der Zukunft nur ab, wenn sie es verlangt', () => {
    const p = join(folder(), 'x.db'), d = new Db(p); expect(d.version).toBe(MIGRATIONS.length); d.raw.exec(`PRAGMA user_version=${MIGRATIONS.length + 3}`); d.close(); new Db(p).close(); const e = new Db(p); e.run("UPDATE meta SET value=? WHERE key='min_reader'", String(MIGRATIONS.length + 1)); e.close(); expect(() => new Db(p)).toThrow(/neueren Fassung/);
  });
  it('rollt eine gescheiterte Transaktion ganz zurück', () => { const j = jobs(), a = account(j); expect(() => j.runOpen({ id: 'l', region: 'woods', difficulty: 'wanderer', seed: 1, players: [{ accountId: a.id, characterId: a.hero }, { accountId: a.id, characterId: 'fehlt' }] })).toThrow(); expect(() => j.runBook('l', a.id, share())).toThrow(); expect(j.runRecover()).toEqual({ booked: 0, failed: 0 }); return j.close(); });
});
describe('Vergleich', () => {
  it('erkennt gleichen Inhalt trotz Zeit, Einstellungen, Spielzeit und Feldreihenfolge', () => { const { p } = hero({ level: 12, rich: true, hub: 2 }), q = importText(envelope(p)).profile; q.updatedAt = 5; q.settings.shake = 0; q.characters[0]!.playTime = 99; q.activeCharacter = null; expect(contentSum(q)).toBe(contentSum(p)); q.resources.gold--; expect(contentSum(q)).not.toBe(contentSum(p)); const h = open(envelope(p)); expect(contentSum(h.state === 'broken' ? null : h.raw)).toBe(contentSum(p)); });
});
