/** Beim Kartenwechsel geht alles wieder von der Grafikkarte: Three.js gibt ein Netz erst frei, wenn jemand `dispose` ruft, und hält bis dahin auch seine Rechenfelder. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { THEMES } from '../src/render/environment/theme';
import { createWorldUniforms } from '../src/render/core/world';
import { figureModel, releaseModels } from '../src/render/figures';
import { clearPropCache, propGeometry, propLod, propShadow } from '../src/render/props';
import { SightContour } from '../src/render/sightContour';
import { Uploads } from '../src/render/warm';

const freed = (g: THREE.BufferGeometry) => { const o = { n: 0 }; g.addEventListener('dispose', () => { o.n++; }); return o; };
describe('Freigabe beim Kartenwechsel', () => {
  it('gibt Requisiten samt Neben- und Schattenmodell frei, die der Zuflucht bleiben', () => {
    const away = propGeometry('tree_dead', 0, THEMES.woods), home = propGeometry('tree_dead', 0, THEMES.hub), all = [away, propLod(away, 0.09), propShadow(away, 2)].map(freed), kept = [home, propLod(home, 0.09)].map(freed);
    clearPropCache(['citadel', 'hub']); expect(all.map((f) => f.n)).toEqual([1, 1, 1]); expect(kept.map((f) => f.n)).toEqual([0, 0]);
  });
  it('gibt die Netze fremder Gegner frei, behält die eigenen und die der Helden', () => {
    const wolf = figureModel('thorn_beast', null, 0.65), lost = figureModel('lost', null, 0.65), hero = figureModel('shade', null, 0.78), extra = new THREE.BufferGeometry(), gone = [wolf.geometry, wolf.far!, wolf.solid!, extra].map(freed), stay = [lost.geometry, lost.far!, hero.geometry].map(freed);
    releaseModels(['lost'], (m) => (m === wolf ? extra : undefined)); expect(gone.map((f) => f.n)).toEqual([1, 1, 1, 1]); expect(stay.map((f) => f.n)).toEqual([0, 0, 0]); expect(figureModel('thorn_beast', null, 0.65)).toBe(wolf); // gerechnet bleibt es
  });
  it('lässt die Modelle der Sichtfenster los', () => {
    const scene = new THREE.Scene(), c = new SightContour(scene, createWorldUniforms()), geo = new THREE.BoxGeometry(), uses = () => scene.children.filter((o) => (o as THREE.Mesh).geometry === geo).length;
    c.show([{ geo, matrix: new THREE.Matrix4() }]); expect(uses()).toBe(2); c.show([]); expect(uses()).toBe(2); c.clear(); expect(uses()).toBe(0);
  });
  it('lädt nach dem Wechsel auch bekannte Netze wieder vorab hoch', () => { const u = new Uploads(new THREE.Scene()), g = new THREE.BufferGeometry(); u.add(g); expect(u.next()).toBe(true); u.add(g); expect(u.next()).toBe(false); u.clear(); u.add(g); expect(u.next()).toBe(true); });
});
