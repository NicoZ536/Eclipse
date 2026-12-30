import { describe, expect, it } from 'vitest';
import { type Item, check, contrast, parseColor } from '../src/editor/modules/ui-editor/checks';
import { snap } from '../src/editor/modules/ui-editor/overlay';
import { type Rung, base, choices } from '../src/editor/modules/ui-editor/selectors';
import { appendToMain, changedLines, dense, tidyGlsl, tokens } from '../src/editor/modules/materials/glsl';

const rung = (cls: string, nth = 1, of = 1, data: Record<string, string> = {}, tag = 'div'): Rung => ({ tag, classes: cls ? cls.split(' ') : [], data, nth, of });
describe('Merkmale eines Elements', () => {
  it('lässt Zustände weg und bevorzugt Fenster', () => { expect(base(rung('hud-btn on low'))).toBe('.hud-btn'); expect(base(rung('panel', 1, 1, { panel: 'map' }))).toBe('[data-panel="map"]'); expect(base(rung('', 1, 1, {}, 'p'))).toBe('p'); expect(base(rung('a b'), new Set(['b']))).toBe('.a'); expect(base(rung('hud-tr'))).toBe('.hud-tr'); });
  it('geht nur so weit nach oben, bis der Ausdruck eindeutig ist', () => {
    const hits: Record<string, number> = { '.btn': 9, '.btn:nth-child(2)': 4, '.row > .btn:nth-child(2)': 2, '[data-panel="map"] > .row > .btn:nth-child(2)': 1, '[data-panel="map"] .btn': 3 }, l = choices([rung('btn', 2, 3), rung('row'), rung('', 1, 1, { panel: 'map' })], (s) => hits[s] ?? 0); expect(l.map((c) => [c.reach, c.sel, c.count])).toEqual([['one', '[data-panel="map"] > .row > .btn:nth-child(2)', 1], ['here', '[data-panel="map"] .btn', 3], ['all', '.btn', 9]]);
  });
  it('bietet bei einem einzigen Element keine Wahl an', () => { const l = choices([rung('minimap'), rung('hud-tr')], () => 1); expect(l).toEqual([{ reach: 'one', sel: '.minimap', count: 1 }]); });
});
describe('Prüfungen', () => {
  const item = (id: string, o: Partial<Item>): Item => ({ id, name: id, box: { x: 100, y: 100, w: 60, h: 60 }, text: '', button: false, fg: null, bg: null, outlined: false, size: 16, bold: false, clipped: false, family: [], layer: 'hud', ...o }), view = { w: 852, h: 393, touch: true, safe: { l: 59, r: 59, t: 0, b: 21 } }, kinds = (l: Item[], v = view) => check(l, v).map((f) => f.kind);
  it('rechnet Farben und Kontrast wie WCAG', () => { expect(contrast([0, 0, 0, 1], [1, 1, 1, 1])).toBeCloseTo(21); expect(parseColor('rgba(255, 0, 0, 0.5)')).toEqual([1, 0, 0, 0.5]); expect(parseColor('color(srgb 1 0.5 0)')).toEqual([1, 0.5, 0, 1]); expect(parseColor('unsinn')).toBeNull(); expect(kinds([item('a', { text: 'x', fg: [0.5, 0.5, 0.5, 1], bg: [0.4, 0.4, 0.4, 1] })])).toEqual(['contrast']); expect(kinds([item('a', { text: 'x', fg: [0.5, 0.5, 0.5, 1], bg: null })])).toEqual([]); });
  it('misst Tasten am Finger strenger als an der Maus', () => { const b = item('a', { button: true, box: { x: 100, y: 100, w: 30, h: 30 } }); expect(kinds([b])).toEqual(['small']); expect(kinds([b], { ...view, touch: false })).toEqual([]); });
  it('findet Überlappung, aber nicht zwischen Eltern und Kindern oder Ebenen', () => { const a = item('a', { text: 'x' }), b = item('b', { text: 'y', box: { x: 120, y: 120, w: 60, h: 60 } }); expect(kinds([a, b])).toEqual(['overlap']); expect(kinds([a, { ...b, family: ['a'] }])).toEqual([]); expect(kinds([a, { ...b, layer: 'panel' }])).toEqual([]); });
  it('nennt Abgeschnittenes, Winziges und den sicheren Rand', () => { expect(kinds([item('a', { text: 'x', clipped: true })])).toEqual(['clipped']); expect(kinds([item('a', { text: 'x', size: 9 })])).toEqual(['tiny']); expect(kinds([item('a', { text: 'x', box: { x: 10, y: 100, w: 60, h: 20 } })])).toEqual(['outside']); });
});
describe('Einrasten', () => { it('nimmt die nächste Linie in Reichweite', () => { expect(snap([10, 50], [13, 48], 5)).toEqual({ by: -2, line: 48 }); expect(snap([10], [30], 5)).toBeNull(); }); });

describe('Shadertext', () => {
  const code = 'uniform float u; void main(){ for(int i=0;i<3;i++){ x+=1.; } if(a>0.){ b=1.; } else { b=2.; } /* c; d */ gl_FragColor=vec4(1.); // Ende\n}', bare = (s: string) => s.replace(/\s+/g, '');
  it('bricht um, ohne ein Zeichen zu verändern', () => { const t = tidyGlsl(code); expect(bare(t)).toBe(bare(code)); expect(t.split('\n').length).toBeGreaterThan(8); expect(t).toContain('for(int i=0;i<3;i++){\n    x+=1.;'); expect(t).toContain('} else {'); expect(tidyGlsl(t)).toBe(t); expect(dense('x'.repeat(200))).toBe(true); expect(dense(t)).toBe(false); });
  it('lässt Anweisungen des Vorübersetzers in ihrer Zeile', () => { const t = '#define A(x) { x; \\\n y; }\nfloat a;float b;\n#include <common>\n', out = tidyGlsl(t).split('\n'); expect(out).toEqual(['#define A(x) { x; \\', ' y; }', 'float a;', 'float b;', '#include <common>']); });
  it('erkennt Wörter und Kommentare über Zeilen hinweg', () => { expect(tokens('float uTime = sin(1.5); // x').list.map((t) => t.kind)).toEqual(['type', 'plain', 'uniform', 'plain', 'call', 'plain', 'number', 'plain', 'comment']); const a = tokens('a /* b'); expect(a.inside).toBe(true); expect(tokens('c */ d', true)).toMatchObject({ inside: false, list: [{ kind: 'comment', text: 'c */' }, { kind: 'plain', text: ' d' }] }); });
  it('fügt am Ende des Hauptprogramms ein und nicht in einem Kommentar', () => { expect(appendToMain('void main(){ a; /* } */ if(b){ c; } }\nfloat z(){}', 'NEU;')).toMatch(/c; \}\s+NEU;\s+\}\s*float z/); expect(appendToMain('float a;', 'x')).toBeNull(); });
  it('markiert geänderte Zeilen', () => { expect([...changedLines('a\nX\nc', 'a\nb\nc')]).toEqual([2]); expect([...changedLines('a\nb\nn\nc', 'a\nb\nc')]).toEqual([3]); expect(changedLines('a', 'a').size).toBe(0); });
});
