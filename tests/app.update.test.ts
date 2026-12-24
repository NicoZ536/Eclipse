import { describe, expect, it } from 'vitest';
import { filesOf, loadsOf, Updater, versionOf } from '../src/app/update';

const html = (js: string, css = 'index-S1.css') => `<link rel="icon" href="./favicon.svg"><script type="module" crossorigin src="./assets/${js}"></script><link rel="stylesheet" crossorigin href="./assets/${css}">`;
function setup(o: { online?: string | null; menu?: boolean; ready?: boolean; saved?: boolean; store?: Map<string, string> } = {}) {
  const m = o.store ?? new Map<string, string>(), s = { online: o.online === undefined ? html('index-B.js') : o.online, menu: o.menu ?? true, ready: o.ready ?? true, saved: o.saved ?? true, t: 0, loads: 0, asked: 0, fetched: 0, signs: [] as string[], store: m, duringWait: () => {} };
  const u = new Updater({ inMenu: () => s.menu, flush: async () => s.saved, sign: (t) => void s.signs.push(t) }, {
    current: versionOf(filesOf(html('index-A.js'))), page: async () => { s.asked++; return s.online; }, preload: async () => { s.fetched++; return s.ready; }, reload: () => void s.loads++, now: () => s.t, wait: async (ms) => { s.t += ms; s.duringWait(); },
    store: { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) },
  });
  return { s, u, run: async (sec: number) => { for (let i = 0; i < sec; i++) { await u.tick(); s.t += 1000; } } };
}
describe('Selbstaktualisierung', () => {
  it('erkennt Fassungen an den Dateinamen, unabhängig vom Pfad', () => {
    expect(filesOf(html('index-A.js'))).toEqual(['./assets/index-A.js', './assets/index-S1.css']); expect(versionOf(['https://x.y/Eclipse/assets/index-A.js'])).toBe(versionOf(['./assets/index-A.js']));
    expect(filesOf('<script type="module" src="/src/main.ts"></script>')).toEqual([]);
    // Vorablade-Verweise gehören nicht zur Kennung: Der Browser trägt beim Nachladen selbst welche ein, sonst lüde sich die Seite gleich nach dem Start neu
    const split = html('index-A.js').replace('</head>', '') + '<link rel="modulepreload" crossorigin href="./assets/three-T1.js">'; expect(versionOf(filesOf(split))).toBe(versionOf(filesOf(html('index-A.js')))); expect(loadsOf(split)).toContain('./assets/three-T1.js');
  });
  it('lädt im Hauptmenü von selbst, bei gleicher Fassung nie', async () => {
    const a = setup(); await a.run(3); expect(a.s.signs).toEqual(['loading']); expect(a.s.loads).toBe(1); await a.run(700); expect(a.s.loads).toBe(1);
    const b = setup({ online: html('index-A.js') }); await b.run(1000); expect([b.s.loads, b.s.fetched, b.s.signs.length, b.s.asked]).toEqual([0, 0, 0, 4]);
  });
  it('weist im Spiel nur hin, lädt dort nichts herunter und holt es im Hauptmenü nach', async () => {
    const a = setup({ menu: false }); await a.run(2000); expect(a.s.signs).toEqual(['available']); expect([a.s.loads, a.s.fetched]).toEqual([0, 0]); a.s.menu = true; await a.run(1); expect(a.s.signs).toEqual(['available', 'loading']); expect([a.s.loads, a.s.fetched]).toEqual([1, 1]);
  });
  it('lädt nicht neu, wenn der Spieler währenddessen losspielt', async () => { const a = setup(); a.s.duringWait = () => { a.s.menu = false; }; await a.run(60); expect(a.s.loads).toBe(0); expect(a.s.signs.at(-1)).toBe('available'); a.s.duringWait = () => {}; a.s.menu = true; await a.run(1); expect(a.s.loads).toBe(1); expect(a.s.fetched).toBe(1); });
  it('nimmt die neueste Fassung, wenn während des Spielens noch eine erscheint', async () => { const a = setup({ menu: false }); await a.run(10); a.s.online = html('index-C.js'); await a.run(400); a.s.menu = true; await a.run(1); expect(a.s.store.get('eclipse.update.tried')).toContain('index-C.js'); });
  it('lädt nicht neu ohne gesicherten Stand, ohne Verbindung oder bei unvollständiger Veröffentlichung', async () => {
    for (const o of [{ saved: false }, { online: null }, { ready: false }]) { const a = setup(o); await a.run(700); expect(a.s.loads).toBe(0); expect(a.s.fetched).toBeLessThan(30); expect(a.s.signs.at(-1) ?? 'none').toBe('none'); }
  });
  it('gerät in keine Schleife, wenn das Neuladen die alte Fassung bringt; eine weitere Fassung zählt wieder', async () => {
    const a = setup(); await a.run(10); expect(a.s.loads).toBe(1); const b = setup({ store: a.s.store }); await b.run(700); expect(b.s.loads).toBe(0); b.s.online = html('index-C.js'); await b.run(310); expect(b.s.loads).toBe(1);
  });
  it('sieht beim Zurückkehren auf die Seite bald nach', async () => { const a = setup({ online: html('index-A.js') }); await a.run(40); expect(a.s.asked).toBe(1); a.u.wake(); await a.run(1); expect(a.s.asked).toBe(2); a.u.wake(); await a.run(1); expect(a.s.asked).toBe(2); });
});
