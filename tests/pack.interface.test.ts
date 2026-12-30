import { describe, expect, it } from 'vitest';
import { type InterfaceData, matcher, patternOf, safeSelector, safeValue, shape, toCss, within } from '../src/pack/shape/interface';

const data = (d: Partial<InterfaceData>): InterfaceData => ({ ...shape.empty(), ...d });
describe('Abschnitt Spieloberfläche', () => {
  it('nimmt Gültiges unverändert an und zählt es', () => { const d = data({ vars: { '--gold': '#ffffff' }, rules: { a: { name: 'Karte', sel: '.minimap', css: { translate: '1rem 2rem' }, on: 'phone' } }, texts: { t: { from: 'Level {n}', to: 'Stufe {n}', sel: '' } }, parts: { p: { name: 'Balken', kind: 'bar', into: '.hud', css: {}, value: 'hp' }, c: { name: 'Kopie', kind: 'copy', into: '.hud', css: {}, of: '.minimap' } } }); expect(shape.check(structuredClone(d))).toEqual(d); expect(shape.count(d)).toBe(5); });
  it('lässt nichts aus einer Regel ausbrechen und nichts aus dem Netz laden', () => {
    for (const v of ['red;} body{display:none', 'url(https://x.example/a.png)', 'url("//x.example/a")', 'URL(data:image/png,AA)', 'image-set("https://x.example/a" 1x)', 'a/*b', '</style>', '\\75rl(x)', '']) expect(safeValue(v), v).toBe(false); for (const v of ['#fff', 'var(--gold)', 'calc(1px + 2rem)', '0 2px 8px #0008', 'linear-gradient(#fff, #000)']) expect(safeValue(v), v).toBe(true);
    for (const s of ['a{', '.x, body', '@media x', '<style>', '']) expect(safeSelector(s), s).toBe(false); for (const s of ['.a.b > .c:nth-child(2)', '[data-panel="map"] .btn', ':is(.a, .b)']) expect(safeSelector(s), s).toBe(true);
    expect(() => shape.check({ rules: { a: { sel: '.x', css: { color: 'red}' } } } })).toThrow(/nicht zulässig/); expect(() => shape.check({ parts: { a: { kind: 'button', into: '.hud', action: 'boese' } } })).toThrow(/Befehl/); expect(() => shape.check({ parts: { a: { kind: 'copy', into: '.hud' } } })).toThrow(/Vorlage/); expect(() => shape.check({ vars: { gold: 'red' } })).toThrow(/Variable/);
  });
  it('schreibt ein Stylesheet, das nur die Spieloberfläche trifft', () => { const css = toCss(data({ vars: { '--gold': '#fff' }, rules: { a: { name: '', sel: '.x', css: { color: 'red', width: '1rem' }, on: 'phone' }, b: { name: '', sel: '.y', css: { color: 'red' }, off: true } }, parts: { p: { name: '', kind: 'text', into: '.hud', css: { left: '1px' } } } })); expect(css).toBe(':root{--gold:#fff!important}\n#ui [data-pack="p"]{left:1px!important}\n#ui.phone .x{color:red!important;width:1rem!important}'); expect(toCss(shape.empty())).toBe(''); expect(within('#ui')).toBe('#ui'); });
});
describe('Texte ersetzen', () => {
  it('findet den genauen Wortlaut und lässt Ränder stehen', () => { const m = matcher({ from: 'Weiter', to: 'Los $& geht’s' }); expect(m(' Weiter\n')).toBe(' Los $& geht’s\n'); expect(m('Weiterlesen')).toBeNull(); });
  it('trägt Zahlen weiter, auch vertauscht', () => { expect(patternOf(' 364 / 1.200 ')).toBe('{n} / {n}'); expect(patternOf('Level 7')).toBe('Level {n}'); const m = matcher({ from: '{n} / {n}', to: '{2} von {1}' }); expect(m('364 / 1.200')).toBe('1.200 von 364'); expect(matcher({ from: 'Level {n}', to: 'Stufe {n}!' })('Level 12')).toBe('Stufe 12!'); expect(m('a / b')).toBeNull(); });
  it('nimmt Sonderzeichen wörtlich', () => { expect(matcher({ from: 'Fertig? ({n})', to: 'Ja {n}' })('Fertig? (3)')).toBe('Ja 3'); expect(matcher({ from: 'a.c {n}', to: 'x' })('abc 1')).toBeNull(); });
});
