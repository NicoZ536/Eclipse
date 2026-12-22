import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Deck } from '../src/input/deck';
import { KeyMouse } from '../src/input/keyboard';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

describe('Seitengrund', () => {
  // Safari zeigt ihn unter seiner schwebenden Leiste: Weicht er vom Fenster oder vom Ladebild ab, steht dort ein Streifen.
  it('hat überall dieselben zwei Farben', () => {
    const page = read('index.html'), shell = read('src/ui/core/shell.css'), ui = read('src/ui/UI.ts'), base = read('src/ui/styles/base.css'), night = /--night:(#\w+)/.exec(base)![1]!, dark = /--void:(#\w+)/.exec(base)![1]!;
    expect(page).toContain(`<meta name="theme-color" content="${dark}" />`); expect(page).toMatch(new RegExp(`html,body\\{[^}]*background:${dark}`)); expect(shell).toContain('html.night,html.night body{background:var(--night)}'); expect(ui).toContain(`'${night}' : '${dark}'`);
  });
  it('lässt das Ladebild hochkant dort stehen, wo der Titel seine Sonne zeichnet', () => {
    const boot = /orientation:portrait\)\{.*top:([\d.]+)%;width:auto;height:([\d.]+)%/.exec(read('index.html'))!, title = /\.port \.title-art\{--sx:50%;--sy:([\d.]+)%;--art:([\d.]+)%/.exec(read('src/ui/styles/title.css'))!;
    expect(boot[1]).toBe(title[1]); expect(+boot[2]!).toBeCloseTo(+title[2]! * 0.15 * 380 / 100, 0); // Halbmesser 150 von 1000 gegen 100 von 380
  });
});

describe('Zuletzt benutztes Gerät', () => {
  afterEach(() => vi.unstubAllGlobals());
  const setup = (enabled: boolean) => {
    const on: Record<string, ((e: unknown) => void)[]> = {}; class None {} class Field { type = 'text'; } for (const n of ['HTMLTextAreaElement', 'HTMLSelectElement', 'HTMLElement']) vi.stubGlobal(n, None); vi.stubGlobal('HTMLInputElement', Field);
    vi.stubGlobal('innerWidth', 393); vi.stubGlobal('innerHeight', 660); vi.stubGlobal('document', { activeElement: null, addEventListener() {} }); vi.stubGlobal('addEventListener', (t: string, f: (e: unknown) => void) => (on[t] ??= []).push(f));
    const used = vi.fn(), deck = { enabled, settings: null, used, menu: vi.fn(), button: vi.fn() } as unknown as Deck; new KeyMouse({ addEventListener() {} } as unknown as HTMLCanvasElement, { classList: { contains: () => false }, querySelector: () => null } as unknown as HTMLElement, deck);
    return { used, Field, key: (code: string, o: object = {}) => { for (const f of on.keydown!) f({ code, repeat: false, defaultPrevented: false, target: null, preventDefault() {}, stopImmediatePropagation() {}, ...o }); } };
  };
  it('ist die Tastatur auch dann, wenn die Taste nur den Fokus im Fenster bewegt hat', () => { const k = setup(false); k.key('Tab', { defaultPrevented: true }); expect(k.used).toHaveBeenCalledWith('mouse'); });
  it('bleibt der Finger, solange nur getippt wird; Tab verlässt das Feld', () => { const k = setup(false); k.key('KeyA', { target: new k.Field() }); expect(k.used).not.toHaveBeenCalled(); k.key('Tab', { target: new k.Field(), defaultPrevented: true }); expect(k.used).toHaveBeenCalledWith('mouse'); });
});
