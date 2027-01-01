import { lockHelp } from '../src/ui/turn';
import { startFault } from '../src/app/startFault';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';

const css = readFileSync(new URL('../src/ui/styles/loading.css', import.meta.url), 'utf8');

/** Gerade genug Dokument für das Ladebild */
class El {
  childNodes: any[] = []; className = ''; hidden = false; attrs: Record<string, string> = {}; private text = ''; style = { cssText: '' };
  constructor(readonly tag: string) {}
  classList = { toggle: (c: string, on: boolean) => { this.className = this.list().filter((x) => x !== c).concat(on ? c : []).join(' '); }, add: (c: string) => this.classList.toggle(c, true), remove: (c: string) => this.classList.toggle(c, false), contains: (c: string) => this.list().includes(c) };
  private list() { return this.className.split(' ').filter(Boolean); }
  set innerHTML(v: string) { this.childNodes = (v.match(/<svg/g) ?? []).map(() => new El('svg')); }
  get textContent(): string { return this.text + this.childNodes.map((c) => c.textContent ?? '').join(''); } set textContent(v: string) { this.childNodes = []; this.text = v; }
  setAttribute(k: string, v: string) { this.attrs[k] = v; } addEventListener() {} appendChild(c: any) { this.childNodes.push(c); return c; }
  cloneNode() { const e = new El(this.tag); e.childNodes = [...this.childNodes]; return e; }
}

describe('Ladebild', () => {
  let frames: (() => void)[] = []; const frame = () => { for (const f of frames.splice(0)) f(); };
  beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }); frames = []; vi.stubGlobal('Node', El); vi.stubGlobal('document', { createElement: (t: string) => new El(t), createTextNode: (t: string) => { const e = new El('#'); e.textContent = t; return e; } }); vi.stubGlobal('requestAnimationFrame', (f: () => void) => frames.push(f)); });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  const open = async () => { const { LoadScreen, MIN_SHOWN } = await import('../src/ui/loading'), seen: boolean[] = [], s = new LoadScreen((v) => seen.push(v)), [veil, say] = (s.el as unknown as El).childNodes as El[]; return { s, seen, veil: veil!, say: say!, MIN_SHOWN }; };
  const after = async (p: Promise<void>) => { let done = false; void p.then(() => { done = true; }); return async () => { await vi.advanceTimersByTimeAsync(0); return done; }; };

  it('gibt den Hauptfaden erst frei, wenn es zwei Bilder lang steht und aufgeblendet ist', async () => {
    const { s, veil, say, seen } = await open(); expect(veil.hidden).toBe(true); const done = await after(s.raise({ place: 'woods' })); expect([veil.hidden, s.up, seen]).toEqual([false, true, [true]]); expect(say.textContent).toBe('Die Verlorenen Wälder. Das Gebiet wird geladen …'); expect(say.attrs).toMatchObject({ role: 'status', 'aria-live': 'polite' });
    frame(); expect(await done()).toBe(false); frame(); expect(await done()).toBe(false); await vi.advanceTimersByTimeAsync(110); expect(await done()).toBe(true);
  });
  it('wartet in einem verdeckten Fenster nicht auf Bilder, die nie kommen', async () => { const { s } = await open(), done = await after(s.raise({ place: 'hub' })); await vi.advanceTimersByTimeAsync(450); expect(await done()).toBe(true); });
  it('blitzt nicht nur auf und blendet dann aus', async () => {
    const { s, veil, say, seen, MIN_SHOWN } = await open(); void s.raise({ place: 'hub' }); await vi.advanceTimersByTimeAsync(120); s.lower(); s.lower(); expect(s.up).toBe(true); await vi.advanceTimersByTimeAsync(MIN_SHOWN);
    expect([s.up, veil.hidden, veil.classList.contains('load-out'), say.textContent, seen]).toEqual([false, false, true, '', [true, false]]); await vi.advanceTimersByTimeAsync(500); expect(veil.hidden).toBe(true);
  });
  it('bleibt stehen, wenn gleich das nächste Laden folgt', async () => {
    const { s, veil, seen } = await open(); void s.raise({ place: 'woods' }); await vi.advanceTimersByTimeAsync(480); s.lower(); const done = await after(s.raise({ place: 'title' })); expect(await done()).toBe(true); await vi.advanceTimersByTimeAsync(3000); expect([s.up, veil.hidden, seen]).toEqual([true, false, [true]]);
    s.lower(); await vi.advanceTimersByTimeAsync(20); void s.raise({ place: 'hub' }); await vi.advanceTimersByTimeAsync(3000); expect([s.up, veil.hidden, veil.classList.contains('load-out')]).toEqual([true, false, false]);
  });
  it('deckt noch, solange die ersten Bilder des Spiels ruckeln, aber nie lange', async () => {
    const run = async (gaps: number[]) => { const { s, veil } = await open(); frames = []; void s.raise({ place: 'hub' }); frame(); frame(); await vi.advanceTimersByTimeAsync(600); s.lower(); await vi.advanceTimersByTimeAsync(0); expect(s.up).toBe(false); let n = 0; for (const g of gaps) { if (veil.classList.contains('load-out')) break; frame(); await vi.advanceTimersByTimeAsync(g); n++; } return n; };
    expect(await run([45, 16, 16, 16, 16, 16]), 'nach zwei schnellen Bildern').toBe(4); expect(await run([16, 16, 16, 16])).toBe(3); expect(await run(Array(20).fill(50)), 'höchstens 110 ms').toBe(3);
  });
  it('nennt jedes Ziel beim Namen', async () => { const { loadText } = await import('../src/ui/loading'); for (const place of ['hub', ...EXPEDITION_REGIONS, 'title', 'select', 'create'] as const) { const t = loadText({ place }); expect(t.name.length, place).toBeGreaterThan(3); expect(t.line).toMatch(/ …$/); } expect(loadText({ place: 'hub', why: 'build' }).name).toBe(''); });
});

describe('Bewegung beim Laden', () => {
  const frames = [...css.matchAll(/@keyframes (load-[\w-]+)\{((?:[^{}]+\{[^{}]*\})+)\}/g)];
  it('läuft nur über Verschieben, Drehen und Deckkraft, sonst bliebe sie bei blockierter Seite stehen', () => {
    expect(frames.length).toBeGreaterThan(3); for (const [, name, body] of frames) for (const m of body!.matchAll(/([\w-]+):/g)) expect(['transform', 'opacity'], name).toContain(m[1]); expect(css).not.toMatch(/(?:^|[;{])\s*(?:-webkit-)?(?:filter|mask)/);
  });
  it('hält bei weniger Bewegung nicht ganz still', () => {
    expect(css).toMatch(/#ui\.reduced :is\(\.load-rays,\.load-orbit,\.load-ring>i\)\{animation:load-breathe [^}]*infinite[^}]*!important\}/); expect(css).toMatch(/prefers-reduced-motion:reduce\)\{:is\([^)]*\)\{animation:load-breathe [^}]*infinite/); expect(/@keyframes load-breathe\{(.*)\}/.exec(css)![1]).not.toContain('transform');
    expect(readFileSync(new URL('../index.html', import.meta.url), 'utf8')).not.toMatch(/prefers-reduced-motion[^}]*animation:none/);
  });
});

describe('Start scheitert', () => {
  it('sagt es auf Deutsch und ohne technische Meldung', () => {
    const gl = startFault(new Error('Error creating WebGL context.')), other = startFault(new TypeError("Cannot read properties of undefined (reading 'x')"));
    expect(gl).toContain('3D-Grafik'); for (const t of [gl, other, startFault('kaputt')]) { expect(t).toContain('Spielstand'); expect(t).not.toMatch(/Error|WebGL|undefined|kaputt/); }
  });
});

describe('Drehhinweis', () => {
  it('nennt den Schalter des eigenen Geräts', () => {
    expect(lockHelp('Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X)')).toContain('Kontrollzentrum');
    const android = lockHelp('Mozilla/5.0 (Linux; Android 15; Pixel 9)'); expect(android).toContain('Schnelleinstellungen'); expect(android).not.toContain('Kontrollzentrum');
  });
});
