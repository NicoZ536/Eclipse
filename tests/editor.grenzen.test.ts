import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PREFIX, isApi, lockDown, scoped } from '../src/editor/game/sandbox';

const ROOT = resolve(import.meta.dirname, '..'), walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : /\.ts$/.test(f) && !/\.d\.ts$/.test(f) ? [relative(ROOT, p)] : []; });
/** Einfuhr von Werten; `import type` und Listen nur aus `type`-Angaben zählen nicht */
const values = (file: string): string[] => [...readFileSync(join(ROOT, file), 'utf8').matchAll(/(?:^|\n)\s*(?:import|export)\s+(?!type\b)(?:([^'";]*?)\s+from\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)(?!\.)/g)].flatMap((m) => { const names = m[1]?.match(/^\{([^}]*)\}$/)?.[1]; if (names && names.split(',').map((n) => n.trim()).filter(Boolean).every((n) => n.startsWith('type '))) return []; const to = m[2] ?? m[3]!; return [to.startsWith('.') ? relative(ROOT, resolve(ROOT, dirname(file), to)) : to]; });
const inner = (f: string) => f.startsWith('src/editor/game/') || /^src\/editor\/modules\/[^/]+\/game(\.ts|\/)/.test(f);

describe('Grenzen des Debugging-Modus', () => {
  it('Das Spiel kennt den Editor nicht', () => { for (const f of walk(join(ROOT, 'src')).filter((x) => !x.startsWith('src/editor/'))) for (const v of values(f)) expect(v.startsWith('src/editor'), `${f} lädt ${v}`).toBe(false); });
  it('Der äußere Teil lädt keine Werte des Spiels: Es wäre eine zweite, unbeteiligte Kopie', () => {
    const open = /^src\/(editor\/(?!game\/|modules\/[^/]+\/game)|contracts\/|pack\/shape\/|ui\/core\/dom$|app\/desk$)/; for (const f of walk(join(ROOT, 'src/editor')).filter((x) => !inner(x))) for (const v of values(f)) if (v.startsWith('src/')) expect(open.test(v), `${f} lädt ${v}; Werte des Spiels kommen über ctx.game.kit`).toBe(true); else expect(['three'].includes(v), `${f} lädt ${v}`).toBe(false);
  });
  it('Die Form eines Abschnitts kommt ohne das Spiel aus, seine Regeln ohne Bild und Oberfläche', () => {
    for (const f of walk(join(ROOT, 'src/pack')).filter((x) => x.startsWith('src/pack/shape/'))) for (const v of values(f)) expect(/^src\/(contracts|pack\/shape)\//.test(v), `${f} lädt ${v}`).toBe(true);
    for (const f of walk(join(ROOT, 'src/pack')).filter((x) => x.startsWith('src/pack/sim/'))) for (const v of values(f)) expect(/^(three|src\/(render|ui|audio|app|film|input)\/)/.test(v), `${f} lädt ${v}`).toBe(false);
  });
  it('Jeder Befehl des Rahmens und jedes Moduls steht nur einmal da: Ein doppelter hält den Editor beim Start an', () => {
    const groups = new Map<string, string[]>(); for (const f of walk(join(ROOT, 'src/editor'))) { const g = /^src\/editor\/(modules\/[^/]+|[^/]+)/.exec(f)![1]!; groups.set(g, [...(groups.get(g) ?? []), ...[...readFileSync(join(ROOT, f), 'utf8').matchAll(/\{ id: '([a-z][\w-]*(?:\.[a-zA-Z][\w-]*)+)', title: [^\n]*?(?=\{ id: '|\n|$)/g)].filter((m) => /\brun[:(]/.test(m[0])).map((m) => m[1]!)]); }
    for (const [g, ids] of groups) expect(ids.filter((id, i) => ids.indexOf(id) !== i), g).toEqual([]); expect(groups.get('shell')!.length).toBeGreaterThan(20);
  });
  it('Der innere Teil lädt nichts von der Oberfläche des Editors', () => { for (const f of walk(join(ROOT, 'src/editor')).filter(inner)) for (const v of values(f)) expect(/^src\/editor\/(ui|shell)\//.test(v), `${f} lädt ${v}`).toBe(false); });
});

describe('Sandkasten', () => {
  const store = (): Storage => { const m = new Map<string, string>(); return { get length() { return m.size; }, key: (i: number) => [...m.keys()][i] ?? null, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), clear: () => m.clear() } as Storage; };
  it('sieht und löscht nur eigene Schlüssel', () => { const real = store(); real.setItem('eclipse-save', 'echt'); const s = scoped(real, PREFIX); expect(s.getItem('eclipse-save')).toBeNull(); expect(s.length).toBe(0); s.setItem('eclipse-save', 'probe'); expect(real.getItem('eclipse-save')).toBe('echt'); expect(s.key(0)).toBe('eclipse-save'); s.clear(); expect(real.getItem('eclipse-save')).toBe('echt'); expect(real.length).toBe(1); });
  it('sperrt den Spielserver, lässt aber Dateien des Spiels laden', async () => {
    const base = 'https://spiel.example.org/Eclipse/editor-spiel.html'; expect(['api/save', './api/login', '/Eclipse/api/x', 'https://spiel.example.org/api'].every((u) => isApi(u, base))).toBe(true); expect(['assets/a.bin', 'audio/apiary.mp3', './audio/x.mp3'].some((u) => isApi(u, base))).toBe(false);
    const asked: string[] = [], w = { localStorage: store(), sessionStorage: store(), document: { baseURI: base }, navigator: { sendBeacon: () => true }, fetch: async (u: string) => { asked.push(u); return 'ok'; }, WebSocket: class {} }; lockDown(w as unknown as Window & typeof globalThis);
    await expect(w.fetch('api/save')).rejects.toThrow(/Spielserver/); expect(await w.fetch('assets/a.bin')).toBe('ok'); expect(asked).toEqual(['assets/a.bin']); expect(() => new w.WebSocket()).toThrow(); expect(w.navigator.sendBeacon()).toBe(false);
  });
});
