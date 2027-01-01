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
    const undo = cmd('a.undo', { key: 'Ctrl+Z' }); c.add(undo); press(keys, 'z', { ctrlKey: true, target: field(false) }); expect(undo.run).not.toHaveBeenCalled(); press(keys, 'z', { ctrlKey: true, target: field(true) }); expect(undo.run).toHaveBeenCalledTimes(1);
  });
  it('wirkt auf „Spielen“ in den Fenstern des Editors weiter; im Spielbild nur, was immer gilt', () => {
    const c = new Commands(); let n = 0; c.add({ id: 'a.copy', title: 'x', group: 'x', key: 'Ctrl+D', run: () => { n++; } }, { id: 'a.save', title: 'x', group: 'x', key: 'Ctrl+S', always: true, run: () => { n += 10; } }, { id: 'a.move', title: 'x', group: 'x', key: 'W', run: () => { n += 100; } });
    const top = {}, game = {}; vi.stubGlobal('window', top); const keys = new Keys(c, () => {}); keys.playing = () => true; const press = (key: string, ctrlKey: boolean, view: object) => keys.handle({ key, code: `Key${key.toUpperCase()}`, ctrlKey, metaKey: false, shiftKey: false, altKey: false, view, target: { closest: () => null, matches: () => false }, preventDefault() {}, stopPropagation() {} } as unknown as KeyboardEvent);
    try { expect([press('d', true, top), press('s', true, top), press('w', false, top)]).toEqual([true, true, false]); expect([press('d', true, game), press('s', true, game)]).toEqual([false, true]); expect(n).toBe(21); } finally { vi.unstubAllGlobals(); }
  });
  it('nach Enter nimmt Strg+Z die Änderung zurück, beim Tippen gehört es dem Text', () => {
    const c = new Commands(); let n = 0; c.add({ id: 'e.undo', title: 'x', group: 'x', key: 'Ctrl+Z', always: true, run: () => { n++; } }); const keys = new Keys(c, () => {}), press = (done: boolean) => { const target = { closest: (q: string) => (q.startsWith('input') ? {} : null), matches: (q: string) => done && q === 'input[data-done]' }; return keys.handle({ key: 'z', code: 'KeyZ', ctrlKey: true, metaKey: false, altKey: false, shiftKey: false, target, preventDefault() {}, stopPropagation() {} } as unknown as KeyboardEvent); };
    press(false); expect(n).toBe(0); press(true); expect(n).toBe(1);
  });
  it('Nach Enter nimmt Strg+Z die Zahl zurück, beim Tippen bleibt es beim Feld; Kopieren gehört immer dem Feld', () => {
    const c = new Commands(), undo = cmd('a.undo', { key: 'Ctrl+Z' }), copy = cmd('a.copy', { key: 'Ctrl+C' }), keys = new Keys(c, () => {}); c.add(undo, copy); const field = (done: boolean) => ({ closest: (q: string) => (q.startsWith('input') ? {} : null), matches: (q: string) => done && q === 'input[data-done]' }) as unknown as EventTarget;
    press(keys, 'z', { ctrlKey: true, target: field(false) }); expect(undo.run).not.toHaveBeenCalled(); press(keys, 'z', { ctrlKey: true, target: field(true) }); expect(undo.run).toHaveBeenCalledTimes(1); press(keys, 'c', { ctrlKey: true, target: field(true) }); expect(copy.run).not.toHaveBeenCalled();
  });
  it('in einem unberührten Zahlenfeld und in einer Auswahl gehört Strg+Z der letzten Änderung, mit angefangener Eingabe dem Feld', () => {
    const c = new Commands(), undo = cmd('a.undo', { key: 'Ctrl+Z' }), keys = new Keys(c, () => {}); c.add(undo); const field = (hit: boolean) => ({ closest: (q: string) => (q.startsWith('input') ? {} : null), matches: (q: string) => hit && q === 'select, input.num:not([data-dirty])' }) as unknown as EventTarget;
    press(keys, 'z', { ctrlKey: true, target: field(false) }); expect(undo.run).not.toHaveBeenCalled(); press(keys, 'z', { ctrlKey: true, target: field(true) }); expect(undo.run).toHaveBeenCalledTimes(1);
  });
  it('stehen überall so da wie auf einer deutschen Tastatur', () => { expect(['Ctrl+Shift+Z', 'Alt+Enter', 'Delete', 'Shift+ArrowUp', 'End', 'Escape'].map(chordText)).toEqual(['Strg+Umschalt+Z', 'Alt+Eingabe', 'Entf', 'Umschalt+↑', 'Ende', 'Esc']); expect(chordText('Strg+Z')).toBe('Strg+Z'); });
  it('Keine zwei Befehle teilen sich eine Taste, über alle Module; nur `local` darf es', () => {
    const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${d}/${f.name}`) : f.name.endsWith('.ts') ? [`${d}/${f.name}`] : [])), by = new Map<string, string[]>(); let n = 0;
    for (const f of files('src/editor')) {
      const text = readFileSync(f, 'utf8'), heads = [...text.matchAll(/\bid: '([a-z][\w-]*(?:\.[\w-]+)+)'|\bcmd\('(\w+)'|\blabel: /g)]; // Menüeinträge (`label`) nennen das Kürzel nur
      heads.forEach((h, i) => { const id = h[1] ?? h[2]; if (!id) return; const part = text.slice(h.index, heads[i + 1]?.index ?? h.index + 2000), key = /\bkey: '([^']+)'/.exec(part)?.[1]; if (!key) return; n++; if (!/\blocal: true/.test(part)) by.set(key, [...(by.get(key) ?? []), `${id} (${f})`]); });
      for (const m of text.matchAll(/\['(select|move|rotate|scale|universal)', '[^']+', '\w+', '([A-Z])'\]/g)) { n++; by.set(m[2]!, [...(by.get(m[2]!) ?? []), `tool.${m[1]}`]); }
    }
    expect(n).toBeGreaterThan(70); expect([...by].filter(([, l]) => l.length > 1)).toEqual([]);
  });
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
  it('Begrüßung und Rundgang kommen von selbst nur beim ersten Mal', () => { expect(DEFAULTS).toMatchObject({ welcome: true, toured: false, uiEdit: false, uiPlay: true }); expect(cleanPrefs({ welcome: false, toured: true })).toMatchObject({ welcome: false, toured: true }); expect(cleanPrefs({ toured: 'ja' }).toured).toBe(false); });
  it('Der Hinweis eines Fensters nennt Fachwort und Zweck', () => { const p = { id: 'inspector', title: 'Inspektor', icon: '', group: 'scene', home: 'right', mount: () => {} } as const; expect(explained(p).hint).toMatch(/Object Inspector.*Werte/); expect(explained({ ...p, id: 'fremd' }).hint).toBeUndefined(); expect(score(WORDS.profiler!.term, 'profiler')).toBeGreaterThan(0); });
});
