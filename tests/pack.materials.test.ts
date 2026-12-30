import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type MaterialsData, PALETTES, STYLE, editFor, isCatMaterial, shape, styleAt, sum } from '../src/pack/shape/materials';
import { faultsIn, numbered } from '../src/pack/view/materials/compile';
import { nameOf } from '../src/pack/view/materials/names';
import { activeText, needsOf, placeOf, weave, writeValue } from '../src/pack/view/materials/patch';
import { engravedMaterial } from '../src/render/style/engraving';
import { createWorldUniforms, worldMaterial } from '../src/render/core/world';
import { createFigureMaterial } from '../src/render/figures/core/material';
import { flameMaterial } from '../src/render/backdrop/ambience';

const data = (d: Partial<MaterialsData>): MaterialsData => ({ ...shape.empty(), ...d }), pixel = 'data:image/png;base64,iVBORw0KGgo=';

describe('Abschnitt Materialien', () => {
  it('nimmt Gültiges unverändert an und zählt es', () => {
    const d = data({ style: { '*': { sat: 0.5, ink: { c: '#112233', k: 1 } }, woods: { grain: 2 } }, edits: { 'figur.guardian': { look: { tint: '#ff0000', opacity: 0.5 }, uniforms: { uGlow: 2, uK: [1, 2, 3, 4] }, textures: { uDetail: { img: 'a' }, uAtlas: { mat: 'welt.ground', uni: 'uGround' } }, overlay: { tex: { img: 'a' }, size: 2, k: 1, mode: 'replace' }, props: { side: 'double', color: { c: '#ffffff', k: 2 } }, shaders: { abc: { vertex: 'v', fragment: 'f' } } } }, own: { x: { name: 'Neu', of: '' } }, swaps: { 'welt.ground': 'eigen.x' }, images: { a: { name: 'Bild', url: pixel, w: 1, h: 1 } } }); expect(shape.check(structuredClone(d))).toEqual(d); expect(shape.count(d)).toBe(6); expect(shape.count(shape.empty())).toBe(0);
  });
  it('weist Unbrauchbares mit verständlichem Text ab', () => {
    expect(() => shape.check(null)).toThrow(/fehlt oder ist unlesbar/); expect(() => shape.check({ edits: { a: { look: { opacity: 7 } } } })).toThrow(/kein zulässiger Wert/); expect(() => shape.check({ edits: { a: { uniforms: { u: NaN } } } })).toThrow(); expect(() => shape.check({ images: { a: { name: 'x', url: 'https://fremd.example/x.png', w: 1, h: 1 } } })).toThrow(/Bild/); expect(() => shape.check({ images: { a: { name: 'x', url: 'data:image/svg+xml;base64,AAAA', w: 1, h: 1 } } })).toThrow(/Bild/); expect(() => shape.check({ edits: { a: { shaders: { b: { vertex: 'x' } } } } })).toThrow(/Shadertext/); expect(shape.check({ style: { '*': { gibtsnicht: 1 } } }).style).toEqual({});
  });
  it('legt Gebiet über alles und Einzelnes über seine Art', () => {
    const d = data({ style: { '*': { sat: 0.5, grain: 2 }, woods: { sat: 1 } }, edits: { 'figur.*': { look: { bright: 2, sat: 0 } }, 'figur.guardian': { look: { sat: 1.5 } } } }); expect(styleAt(d, 'woods')).toEqual({ sat: 1, grain: 2 }); expect(styleAt(d, 'hub')).toEqual({ sat: 0.5, grain: 2 }); expect(editFor(d, 'figur.guardian')!.look).toEqual({ bright: 2, sat: 1.5 }); expect(editFor(d, 'figur.lost')!.look).toEqual({ bright: 2, sat: 0 }); expect(editFor(d, 'welt.ground')).toBeNull();
  });
  it('Jeder Farbsatz benutzt nur vorhandene Stellgrößen in ihren Grenzen', () => { for (const p of PALETTES) for (const [id, v] of Object.entries(p.values)) { const s = STYLE.find((x) => x.id === id); expect(s, `${p.id}/${id}`).toBeTruthy(); if (typeof v === 'number') { expect(v).toBeGreaterThanOrEqual(s!.min); expect(v).toBeLessThanOrEqual(s!.max); } else expect(s!.kind).toBe('color'); } });
});

describe('Namen der Materialien', () => {
  it('hängen weder an Gebiet noch an Fassung oder Reihenfolge', () => {
    const u = createWorldUniforms(), n = (o: object, skip = 1) => nameOf(worldMaterial(u, { value: skip }, o)).key; expect([n({}), n({ hole: true }), n({ firm: true, dim: true }), n({ hole: true, smooth: true }, 3)]).toEqual(Array(4).fill('welt.kulisse')); expect([n({ ground: true, key: 'ground', hatch: 0.5 }), n({ ground: true, key: 'ground', hatch: 0.5, dim: true })]).toEqual(['welt.ground', 'welt.ground']); expect(n({ local: true, key: 'live' })).toBe('welt.live'); for (const key of ['film', 'fxTint', 'flow', 'live', 'stock']) for (const o of [{}, { firm: true }, { hole: true, dim: true }, { local: true, hatch: 0.25 }]) expect(n({ ...o, key })).toBe(`welt.${key}`);
  });
  it('erkennen Figuren an ihrem Modell und eigene Shader an ihrem Inhalt', () => {
    const f = createFigureMaterial(); f.material.userData.figure = 'guardian|1'; expect(nameOf(f.material, () => 'Wächter')).toEqual({ key: 'figur.guardian', label: 'Wächter', kind: 'figur' }); f.cut(true); expect(nameOf(f.material).key).toBe('figur.guardian'); expect(nameOf(flameMaterial({ value: 0 }, { value: 5 })).key).toBe('menue.menueflamme');
    const s = () => new THREE.ShaderMaterial({ vertexShader: 'attribute vec2 aX; void main(){}', fragmentShader: `void main(){ /* ${Math.random()} */ }`, uniforms: { b: { value: 1 }, a: { value: 1 } } }); expect(nameOf(s()).key).toBe(nameOf(s()).key); expect(nameOf(s()).key).toMatch(/^sonst\.shader-/);
  });
  it('Die Kennzeichen eigener Shader kommen im Quelltext des Spiels noch vor', () => {
    const walk = (d: string): string => readdirSync(d).map((f) => { const p = join(d, f); return statSync(p).isDirectory() ? (/figures|film/.test(f) ? '' : walk(p)) : f.endsWith('.ts') ? readFileSync(p, 'utf8') : ''; }).join('\n'), all = walk(join(import.meta.dirname, '../src/render')); for (const token of ['uDangA', 'crater', 'prof', 'iDir', 'aTan', 'iCol', 'heart', 'vStyle', 'fl=vSt.y', 'off=vSt.w', 'iEx', 'iShp', 'ndv', 'iSz', 'flameInk', 'ru1', 'corona', 'aTint', 'uGone', 'uTuck', 'uSoft', 'uHalo', 'uBeamMap', 'uLeafA', 'uInkM', 'uSunRef', 'uLayer', 'sightAt', 'billow', 'vS=o.x*3.1', 'texelFetch(grain,']) expect(all.includes(token), token).toBe(true); expect(all).toMatch(/g\*=\.925\+\.15\*texelFetch\(grain,/);
  });
});

describe('Shader verändern', () => {
  const frag = 'uniform float uTime;\nvarying vec3 vWPos;\nvoid main() { if (vWPos.x < 0.) discard; gl_FragColor = vec4(1.); }';
  it('hängt Farbabgleich hinter das Hauptprogramm und lässt den Rest unberührt', () => { const m = new THREE.ShaderMaterial(), n = needsOf({ look: { tint: '#ff0000' } }, m); expect(n).toMatchObject({ grade: true, map: false }); const out = weave(frag, n); expect(out).toContain('void packMain() { if (vWPos.x < 0.) discard; gl_FragColor = vec4(1.); }'); expect(out.match(/void main\(\)/g)).toHaveLength(1); expect(weave(frag, needsOf({}, m))).toBe(frag); });
  it('regelt fest eingebaute Schraffur und fasst Shader mit eigenen Ausgängen nicht an', () => { const m = new THREE.ShaderMaterial(); expect(weave('float hatchK=0.50; void main(){}', needsOf({ look: { hatch: 2 } }, m))).toContain('hatchK=0.50*uPackHatch'); const own = 'out vec4 farbe; void main(){ farbe=vec4(1.); }'; expect(weave(own, needsOf({ look: { bright: 2 } }, m))).toBe(own); });
  it('findet die Ruhelage, damit Bilder nicht auf Bewegtem schwimmen', () => { expect(placeOf('varying vec3 vEngPos; varying vec3 vEngNrm;')).toBe('vEngPos'); expect(placeOf('varying vec4 vEng;')).toBe('vEng.xyz'); expect(placeOf(frag)).toBe('vWPos'); expect(placeOf('void main(){}')).toBe('packAt()'); });
  it('lässt nicht gesetzte Schalter weg', () => { expect(activeText('#ifdef A\nattribute vec3 a;\n#endif\nattribute vec3 b;')).not.toContain('vec3 a'); expect(activeText('#define A\n#ifdef A\nattribute vec3 a;\n#endif')).toContain('vec3 a'); });
  it('schreibt Werte nur in passende Behälter', () => { const c = { value: new THREE.Color() }, v = { value: new THREE.Vector2() }, n = { value: 1 }; expect(writeValue(n, 3)).toBe(true); expect(n.value).toBe(3); expect(writeValue(c, { c: '#ffffff', k: 2 })).toBe(true); expect(c.value.r).toBeCloseTo(2); expect(writeValue(v, [1, 2])).toBe(true); expect(writeValue(v, [1, 2, 3])).toBe(false); expect(writeValue(n, [1])).toBe(false); expect(writeValue(v, 1)).toBe(false); });
  it('nummeriert Zeilen über Bausteine hinweg und liest die Meldungen zurück', () => {
    const t = 'a\n#include <common>\nb', l = numbered(t).split('\n'); expect(l).toEqual(['#line 1 1', 'a', '#line 1 2', '#include <common>', '#line 3 1', 'b']); const f = faultsIn("ERROR: 1:12: 'foo' : undeclared identifier\nERROR: 2:5: 'x' : syntax error\nWARNING: 1:2: egal", 'fragment'); expect(f).toHaveLength(2); expect(f[0]).toMatchObject({ line: 12, token: 'foo', stage: 'fragment' }); expect(f[0]!.text).toContain('nicht bekannt'); expect(f[1]!.line).toBe(0);
  });
  it('Prüfsummen unterscheiden Texte und bleiben gleich', () => { expect(sum('abc')).toBe(sum('abc')); expect(sum('abc')).not.toBe(sum('abd')); expect(engravedMaterial().customProgramCacheKey()).toMatch(/^engrave:/); });
});
describe('Kuschel und Gizmo', () => {
  const edit = { props: { hidden: true }, look: { opacity: 0, tint: '#ff0000' } }, d = { ...shape.empty(), edits: { 'figur.npc_cat_kuschel': edit, 'figur.cat_gizmo': edit, 'figur.*': edit, 'figur.guardian': edit }, swaps: { 'figur.npc_cat_kuschel': 'figur.guardian', 'figur.guardian': 'figur.npc_cat_kuschel' } } as MaterialsData;
  it('behalten Fell und Farbe, auch wenn eine Änderung allen Figuren gilt', () => { for (const k of ['figur.npc_cat_kuschel', 'figur.npc_cat_gizmo', 'figur.cat_gizmo']) { expect(isCatMaterial(k)).toBe(true); expect(editFor(d, k)).toBeNull(); } expect(editFor(d, 'figur.guardian')).not.toBeNull(); expect(isCatMaterial('figur.lost')).toBe(false); });
  it('bleiben auch beim Laden fremder Projekte verschont', () => { const c = shape.check!(JSON.parse(JSON.stringify(d))); expect(Object.keys(c.edits).sort()).toEqual(['figur.*', 'figur.guardian']); expect(c.swaps).toEqual({ 'figur.guardian': 'figur.npc_cat_kuschel' }); });
});
