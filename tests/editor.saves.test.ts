import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import type { ProfileSave } from '../src/contracts/meta';
import { SAVE_VERSION } from '../src/contracts/meta';
import './helpers';
import { Docs, memoryShelf, serverRemote } from '../src/editor/core/docs';
import type { Kit } from '../src/editor/game/kit';
import savesPart, { type SavesPart } from '../src/editor/modules/saves/game';
import { Saves } from '../src/editor/modules/saves/shelf';

function make() {
  let profile = {} as ProfileSave; const used: ProfileSave[] = [], kit = { app: { get profile() { return profile; }, snapshot: () => profile }, useProfile: (p: ProfileSave) => { profile = p; used.push(p); }, part: () => part } as unknown as Kit, part: SavesPart = savesPart(kit); profile = part.fresh('Astra', 'guardian');
  const docs = new Docs(memoryShelf(), null), ctx = { docs, game: { kit: null, need: () => ({ part: () => part }) }, log: () => {} }; return { part, used, docs, saves: new Saves(ctx as never), get profile() { return profile; } };
}
let k: ReturnType<typeof make>; beforeEach(() => { k = make(); });

describe('Spielstand-Editor: Lesen und Prüfen', () => {
  it('nimmt einen frischen Stand ohne Anmerkung an und liest ihn aus einer Datei bitgenau zurück', () => {
    const p = k.part.fresh('Mira', 'arcanist'), i = k.part.inspect(p); expect(i).toMatchObject({ ok: true, error: '', issues: [], changes: [], current: SAVE_VERSION }); const r = k.part.read(k.part.text(p)); expect(r).toMatchObject({ sealed: true, version: p.version }); expect(r.raw).toEqual(JSON.parse(JSON.stringify(p))); expect(k.part.read(JSON.stringify(p))).toMatchObject({ sealed: null, version: p.version });
  });
  it('erkennt fremde, leere und veränderte Dateien', () => {
    for (const bad of ['', 'hallo', '{}', '[]', '{"characters":3}', 'ECLIPSE1:???']) expect(() => k.part.read(bad), bad).toThrow(); const text = k.part.text(k.part.fresh('Mira', 'shade')), env = new TextDecoder().decode(Uint8Array.from(atob(text.replace('ECLIPSE1:', '')), (c) => c.charCodeAt(0))); expect(k.part.read(env.replace('Mira', 'Mina')).sealed).toBe(false);
  });
  it('meldet Schäden, zeigt die Anpassungen und lehnt neuere Fassungen ab, ohne den Stand anzufassen', () => {
    const p = k.part.fresh('Mira', 'guardian'); p.resources.gold = -5; p.characters[0]!.level = 9999; const before = JSON.stringify(p), i = k.part.inspect(p); expect(i.ok).toBe(true); expect(i.issues.length + i.changes.length).toBeGreaterThan(0); expect(i.fixed!.resources.gold).toBeGreaterThanOrEqual(0); expect(i.fixed!.characters[0]!.level).toBeLessThan(9999); expect(JSON.stringify(p)).toBe(before);
    expect(k.part.inspect({ ...p, version: SAVE_VERSION + 5 })).toMatchObject({ ok: false, fixed: null });
  });
  it('bringt ältere Fassungen über die Umstellungen des Spiels auf den heutigen Stand', () => { const old = { ...JSON.parse(JSON.stringify(k.part.fresh('Mira', 'guardian'))), version: 1 }; const i = k.part.inspect(old); expect(i.ok).toBe(true); expect(i.version).toBe(1); expect(i.fixed!.characters[0]!.name).toBe('Mira'); });
  it('lädt in den Sandkasten ohne offene Expedition und mit dessen Bildeinstellungen', () => { const p = k.part.fresh('Mira', 'shade'); p.openRun = { regionId: 'woods' } as never; p.settings.quality = 'high' as never; k.profile.settings.quality = 'low' as never; k.part.use(p); expect(k.used[0]!.openRun).toBeUndefined(); expect(k.used[0]!.settings.quality).toBe('low'); expect(k.used[0]!.characters[0]!.name).toBe('Mira'); expect(p.openRun).toBeDefined(); });
});

describe('Spielstand-Editor: Kopien', () => {
  it('ändert, sichert, benennt um und löscht nur die Kopie', async () => {
    const src = k.part.fresh('Mira', 'guardian'), before = JSON.stringify(src), id = await k.saves.create('Probe', src, 'Test'), b = await k.saves.body(id); const next = structuredClone(b.profile); next.resources.gold = 777; k.saves.write(id, { profile: next }); await k.saves.flush(id); expect(JSON.stringify(src)).toBe(before);
    expect(((await k.docs.read<{ profile: ProfileSave; first: ProfileSave }>(id.slice(5)))!.body).profile.resources.gold).toBe(777); expect((await k.saves.body(id)).first).toEqual(JSON.parse(before)); await k.saves.rename(id, 'Neu'); expect(k.saves.find('neu').id).toBe(id); await k.saves.remove(id); expect(k.saves.copies).toEqual([]);
  });
  it('bringt eine gelöschte oder umbenannte Kopie nicht durch ein noch laufendes Ablegen zurück', async () => {
    const save = k.docs.save.bind(k.docs), id = await k.saves.create('Probe', k.part.fresh('Mira', 'guardian'), 'Test'); let go = () => {}; const slow = () => { const gate = new Promise<void>((ok) => { go = ok; }); k.docs.save = (async (...a: Parameters<typeof save>) => { k.docs.save = save; await gate; return save(...a); }) as typeof save; };
    slow(); k.saves.write(id, { note: 'eins' }); let sent = k.saves.flush(id); const named = k.saves.rename(id, 'Neu'); go(); await Promise.all([sent, named]); expect(k.saves.copies.map((c) => c.name)).toEqual(['Neu']);
    slow(); k.saves.write(id, { note: 'zwei' }); sent = k.saves.flush(id); const gone = k.saves.remove(id); go(); await Promise.all([sent, gone]); await k.saves.refresh(); expect(k.saves.copies).toEqual([]); expect(k.saves.pending.size).toBe(0);
  });
  it('lässt geschützte Stände nicht ändern oder löschen', async () => { expect(() => k.saves.write('real:3', {})).toThrow('Geschützte'); expect(() => k.saves.write('stored:main', {})).toThrow('Geschützte'); await expect(k.saves.remove('real:3')).rejects.toThrow('Geschützte'); });
  it('spricht mit dem Server über echte Stände nur lesend und macht selbst keine Netzaufrufe', async () => {
    const src = ['game', 'shelf', 'index'].map((f) => readFileSync(new URL(`../src/editor/modules/saves/${f}.ts`, import.meta.url), 'utf8')).join('\n'); expect(src).not.toMatch(/fetch\(|XMLHttpRequest|sendBeacon|localStorage|indexedDB/);
    const seen: string[] = [], text = k.part.text(k.part.fresh('Echt', 'shade')), r = serverRemote('http://x/api/', (async (u: URL, i: RequestInit) => { seen.push(`${i.method} ${u.pathname}${u.search}`); return u.pathname.endsWith('saves') ? new Response('[]', { headers: { 'content-type': 'application/json' } }) : new Response(text, { headers: { 'content-type': 'text/plain; charset=utf-8' } }); }) as never); expect(await r.saves()).toEqual([]); expect(await r.save(7)).toBe(text); expect(seen).toEqual(['GET /api/dev/saves', 'GET /api/dev/save?rev=7']);
  });
});
