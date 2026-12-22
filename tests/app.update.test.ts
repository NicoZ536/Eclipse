import { describe, expect, it } from 'vitest';
import { filesOf, takeResume, Updater, versionOf } from '../src/app/update';

const html = (js: string, css = 'index-S1.css') => `<link rel="icon" href="./favicon.svg"><script type="module" crossorigin src="./assets/${js}"></script><link rel="stylesheet" crossorigin href="./assets/${css}">`;
function setup(o: { online?: string | null; calm?: false | 'title' | 'hub'; ready?: boolean; saved?: boolean; store?: Map<string, string> } = {}) {
  const m = o.store ?? new Map<string, string>(), s = { online: o.online === undefined ? html('index-B.js') : o.online, calm: o.calm ?? 'title' as false | 'title' | 'hub', ready: o.ready ?? true, saved: o.saved ?? true, t: 0, loads: 0, asked: 0, notes: [] as string[], store: m };
  const u = new Updater({ calm: () => s.calm, flush: async () => s.saved, notice: (t) => void s.notes.push(t) }, {
    current: versionOf(filesOf(html('index-A.js'))), page: async () => { s.asked++; return s.online; }, preload: async () => s.ready, reload: () => void s.loads++, now: () => s.t,
    store: { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) },
  });
  return { s, u, run: async (sec: number) => { for (let i = 0; i < sec; i++) { await u.tick(); s.t += 1000; } } };
}
describe('Selbstaktualisierung', () => {
  it('erkennt Fassungen an den Dateinamen, unabhängig vom Pfad', () => {
    expect(filesOf(html('index-A.js'))).toEqual(['./assets/index-A.js', './assets/index-S1.css']); expect(versionOf(['https://x.y/Eclipse/assets/index-A.js'])).toBe(versionOf(['./assets/index-A.js']));
    expect(filesOf('<script type="module" src="/src/main.ts"></script>')).toEqual([]);
  });
  it('lädt im Hauptmenü nach kurzer Ansage neu, bei gleicher Fassung nie', async () => {
    const a = setup(); await a.run(2); expect(a.s.loads).toBe(0); expect(a.s.notes).toHaveLength(1); await a.run(20); expect(a.s.loads).toBe(1); expect(takeResume(asStore(a.s.store))).toBe(false);
    const b = setup({ online: html('index-A.js') }); await b.run(1000); expect(b.s.loads).toBe(0); expect(b.s.notes).toEqual([]); expect(b.s.asked).toBe(4);
  });
  it('wartet während einer Expedition, sagt es einmal und kehrt danach in die Basis zurück', async () => {
    const a = setup({ calm: false }); await a.run(900); expect(a.s.loads).toBe(0); expect(a.s.notes).toHaveLength(1); a.s.calm = 'hub'; await a.run(5); expect(a.s.loads).toBe(1);
    const st = asStore(a.s.store); expect(takeResume(st)).toBe(true); expect(takeResume(st)).toBe(false);
  });
  it('lädt nicht neu, wenn in der Ansagezeit ein Fenster aufgeht', async () => { const a = setup(); await a.run(2); a.s.calm = false; await a.run(10); expect(a.s.loads).toBe(0); a.s.calm = 'title'; await a.run(2); expect(a.s.loads).toBe(0); await a.run(3); expect(a.s.loads).toBe(1); });
  it('lädt nicht neu ohne gesicherten Stand, ohne Verbindung oder bei unvollständiger Veröffentlichung', async () => {
    for (const o of [{ saved: false }, { online: null }, { ready: false }]) { const a = setup(o); await a.run(700); expect(a.s.loads).toBe(0); }
  });
  it('gerät in keine Schleife, wenn das Neuladen die alte Fassung bringt; eine weitere Fassung zählt wieder', async () => {
    const a = setup(); await a.run(10); expect(a.s.loads).toBe(1); const b = setup({ store: a.s.store }); await b.run(700); expect(b.s.loads).toBe(0); b.s.online = html('index-C.js'); await b.run(310); expect(b.s.loads).toBe(1);
  });
  it('sieht beim Zurückkehren auf die Seite bald nach', async () => { const a = setup({ online: html('index-A.js') }); await a.run(40); expect(a.s.asked).toBe(1); a.u.wake(); await a.run(1); expect(a.s.asked).toBe(2); a.u.wake(); await a.run(1); expect(a.s.asked).toBe(2); });
});
const asStore = (m: Map<string, string>) => ({ getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) });
