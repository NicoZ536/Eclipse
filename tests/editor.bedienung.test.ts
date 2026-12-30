import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { type Command, Commands } from '../src/editor/core/commands';
import { Keys, chordText, kept } from '../src/editor/core/keys';
import { DEFAULTS, cleanPrefs } from '../src/editor/core/prefs';
import { score } from '../src/editor/shell/palette';
import { PRESETS } from '../src/editor/shell/layouts';
import { TOUR, WAYS } from '../src/editor/shell/ways';
import { WORDS, explained } from '../src/editor/shell/words';
import { ICONS } from '../src/editor/ui/icons';

const cmd = (id: string, more: Partial<Command> = {}): Command => ({ id, title: id, group: 'Probe', run: vi.fn(), ...more });
const press = (keys: Keys, key: string, o: Partial<KeyboardEvent> = {}) => keys.handle({ key, code: `Key${key.toUpperCase()}`, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, target: null, preventDefault: () => {}, stopPropagation: () => {}, ...o } as KeyboardEvent);

describe('Tastenkürzel', () => {
  it('Ein Werkzeug hat Vorrang, solange es gilt, und zählt nicht als doppelt belegt', () => {
    let on = false; const c = new Commands(), all = cmd('a.all', { key: 'R' }), own = cmd('z.own', { key: 'R', local: true, when: () => on }); c.add(all, own); const keys = new Keys(c, () => {}); expect(keys.clashes()).toEqual([]);
    press(keys, 'r'); expect(all.run).toHaveBeenCalledTimes(1); on = true; press(keys, 'r'); expect(own.run).toHaveBeenCalledTimes(1); expect(all.run).toHaveBeenCalledTimes(1); c.add(cmd('b.other', { key: 'R' })); expect(keys.clashes()).toEqual([['a.all', 'b.other']]);
  });
  it('Nach Enter gehören Buchstaben wieder den Werkzeugen, Ziffern weiter dem Zahlenfeld', () => {
    const c = new Commands(), move = cmd('a.move', { key: 'W' }), load = cmd('a.load', { key: '1' }), keys = new Keys(c, () => {}); c.add(move, load); const field = (done: boolean) => ({ closest: (q: string) => (q.startsWith('input') ? {} : null), matches: (q: string) => done && q === 'input[data-done]' }) as unknown as EventTarget;
    press(keys, 'w', { target: field(false) }); expect(move.run).not.toHaveBeenCalled(); press(keys, 'w', { target: field(true) }); expect(move.run).toHaveBeenCalledTimes(1); press(keys, '1', { code: 'Digit1', target: field(true) }); expect(load.run).not.toHaveBeenCalled();
  });
  it('stehen überall so da wie auf einer deutschen Tastatur', () => { expect(['Ctrl+Shift+Z', 'Alt+Enter', 'Delete', 'Shift+ArrowUp', 'End', 'Escape'].map(chordText)).toEqual(['Strg+Umschalt+Z', 'Alt+Eingabe', 'Entf', 'Umschalt+↑', 'Ende', 'Esc']); expect(chordText('Strg+Z')).toBe('Strg+Z'); });
  it('Kein Befehl liegt auf einem Kürzel, das der Browser behält', () => {
    const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(`${d}/${f.name}`) : f.name.endsWith('.ts') ? [`${d}/${f.name}`] : [])); let n = 0;
    for (const f of walk('src/editor')) for (const m of readFileSync(f, 'utf8').matchAll(/\bkey: '((?:Ctrl|Alt|Shift)\+[^']+|F\d+)'/g)) { n++; expect(kept(m[1]!), `${m[1]} in ${f}`).toBe(false); } expect(n).toBeGreaterThan(30); expect(['Ctrl+N', 'Ctrl+Shift+N', 'Ctrl+W', 'Ctrl+T'].every(kept)).toBe(true); expect(['Ctrl+S', 'Ctrl+Alt+N', 'N', 'F5'].some(kept)).toBe(false);
  });
});
describe('Einstieg', () => {
  it('Jeder Weg hat Anordnung, Fenster, Zeichen und verständliche Schritte', () => {
    expect(new Set(WAYS.map((w) => w.id)).size).toBe(WAYS.length); expect(WAYS.filter((w) => w.main).map((w) => w.title)).toEqual(['Gegner setzen', 'Karte bauen', 'Szene filmen', 'Werte ändern', 'Fehler nachstellen']);
    for (const w of WAYS) { expect(PRESETS[w.layout], w.id).toBeTruthy(); expect(WORDS[w.panel], w.id).toBeTruthy(); expect(ICONS[w.icon], w.id).toBeTruthy(); expect(w.steps.length).toBeGreaterThan(0); } for (const s of [...TOUR.steps, ...WAYS.flatMap((w) => w.steps)]) { expect(s.title.length, s.title).toBeLessThan(32); expect(s.text.length, s.title).toBeLessThan(260); }
  });
  it('Begrüßung und Rundgang kommen von selbst nur beim ersten Mal', () => { expect(DEFAULTS).toMatchObject({ welcome: true, toured: false }); expect(cleanPrefs({ welcome: false, toured: true })).toMatchObject({ welcome: false, toured: true }); expect(cleanPrefs({ toured: 'ja' }).toured).toBe(false); });
  it('Der Hinweis eines Fensters nennt Fachwort und Zweck', () => { const p = { id: 'inspector', title: 'Inspektor', icon: '', group: 'scene', home: 'right', mount: () => {} } as const; expect(explained(p).hint).toMatch(/Object Inspector.*Werte/); expect(explained({ ...p, id: 'fremd' }).hint).toBeUndefined(); expect(score(WORDS.profiler!.term, 'profiler')).toBeGreaterThan(0); });
});
