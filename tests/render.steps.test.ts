/** Laden in Schritten: Zwischen ihnen atmet der Browser. Am Ergebnis und an der Szene darf das nichts ändern, auch nicht beim Abbruch mittendrin. */
import './packs.all';
import './modelle.dateien';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { Loader, type LoadSteps } from '../src/app/loading';
import { linked, warmSteps } from '../src/render/core/warm';
import { createWorldUniforms } from '../src/render/core/world';
import { environmentSteps, type EnvDeps } from '../src/render/environment';
import { finishSteps, meanwhile, waitFor, type Steps } from '../src/render/figures/core/tables';
import { qualityFor } from '../src/render/quality';
import { generateLevel } from '../src/sim/world/generator';
import { spec } from './helpers';

describe('Schritte', () => {
  it('warten nur, wenn zwischendurch jemand drankommt, und höchstens so lange wie erlaubt', () => {
    let ready = false; const g = waitFor(() => ready, 1e6); expect([g.next().value, g.next().value]).toEqual(['wait', 'wait']); ready = true; expect(g.next().done).toBe(true);
    finishSteps(waitFor(() => false, 1e6)); // am Stück gebaut: sofort weiter
    const short = waitFor(() => false, 5), until = performance.now() + 8; expect(short.next().value).toBe('wait'); while (performance.now() < until); expect(short.next().done).toBe(true);
  });
  it('füllen Wartezeiten mit der Nebenarbeit und räumen beim Abbruch beide auf', () => {
    const log: string[] = [], main = function* (): Steps { try { log.push('a'); yield; log.push('b'); yield 'wait'; yield 'wait'; log.push('c'); } finally { log.push('a zu'); } }, side = function* (): Steps<number> { try { for (let i = 1; i < 5; i++) { log.push(`${i}`); yield; } return 7; } finally { log.push('b zu'); } };
    expect(finishSteps(meanwhile(main(), side()))).toBe(7); expect(log).toEqual(['a', 'b', '1', '2', 'c', 'a zu', '3', '4', 'b zu']);
    log.length = 0; const g = meanwhile(main(), side()); g.next(); g.next(); g.next(); g.return(0); expect(log).toEqual(['a', 'b', '1', '2', 'a zu', 'b zu']); expect(g.next().done).toBe(true);
  });
  it('lassen den Hauptfaden beim Warten wirklich los', async () => {
    const l = new Loader(); let ready = false, asked = 0, done = false; l.curtain = { up: true, raise: async () => {}, lower() {} } as never; setTimeout(() => { ready = true; }, 40);
    l.run({ place: 'hub' } as never, function* (): LoadSteps { yield* waitFor(() => { asked++; return ready; }, 5000); done = true; }, (e) => { throw e; }); while (!done) await new Promise((ok) => setTimeout(ok, 5)); expect(asked).toBeGreaterThan(2); expect(asked).toBeLessThan(40);
  });
});

describe('Vorwärmen in Portionen', () => {
  const scene = () => { const s = new THREE.Scene(), small = new THREE.BoxGeometry(), big = new THREE.SphereGeometry(1, 40, 40), mats = [new THREE.MeshBasicMaterial(), new THREE.MeshLambertMaterial()]; for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(i < 8 ? big : small, mats[i % 2]); m.name = `${i}`; m.visible = i % 3 > 0; m.layers.set(i % 2); s.add(m); } s.add(new THREE.DirectionalLight()); return s; };
  const state = (s: THREE.Scene) => s.children.map((o) => [o.name, o.visible, o.layers.mask, o.frustumCulled]);
  /** Grafikkarte, die nur mitschreibt; `lag`: so viele Fragen lang ist sie noch beschäftigt */
  const card = (s: THREE.Scene, lag = 0) => { const drawn: string[][] = [], programs: object[] = []; let asked = 0, marks = 0, total = 0; return { drawn, programs, get marks() { return marks; }, get asked() { return total; }, gl: { shadowMap: {}, info: { programs }, getRenderTarget: () => null, setRenderTarget() {}, getContext: () => ({ fenceSync: () => { marks++; total++; asked = 0; return {}; }, flush() {}, getSyncParameter: () => (asked++ >= lag ? 1 : 0), SIGNALED: 1, isContextLost: () => false, deleteSync() { marks--; } }), render() { drawn.push(s.children.filter((o) => o.name && o.visible && o.layers.mask !== 2 ** 31).map((o) => o.name)); if (drawn.length === 1) programs.push({}); } } as unknown as THREE.WebGLRenderer }; };
  const cam = new THREE.PerspectiveCamera();
  it('zeichnen jedes Netz genau einmal, leichte Vertreter jeder Art zuerst, und lassen die Szene, wie sie war', () => {
    const s = scene(), was = state(s), c = card(s, 2), kinds: unknown[] = []; for (const k of warmSteps(c.gl, s, cam, null)) { kinds.push(k); expect(state(s)).toEqual(was); }
    expect(c.drawn.flat().sort()).toEqual(was.map((x) => x[0] as string).filter(Boolean).sort()); expect(c.drawn.length).toBeGreaterThan(2); expect(c.drawn[0]!.length).toBe(1); expect(+c.drawn[0]![0]!).toBeGreaterThanOrEqual(8);
    expect(kinds.filter((k) => k === 'wait').length).toBe(2); expect(c.marks).toBe(0); // nur nach neuen Programmen wird gewartet, die Marke ist wieder frei
  });
  it('gehen in zwei Durchgängen: erst nur Vertreter, dann der Rest', () => {
    const s = scene(), c = card(s), done = new WeakSet<THREE.Object3D>(); finishSteps(warmSteps(c.gl, s, cam, null, { samples: true, done })); const first = c.drawn.flat(); expect(first.length).toBe(2); c.drawn.length = 0;
    finishSteps(warmSteps(c.gl, s, cam, null, { done })); expect(c.drawn.flat().length).toBe(10); expect(c.drawn.flat().some((n) => first.includes(n))).toBe(false);
  });
  it('stellen die Szene auch wieder her, wenn das Zeichnen scheitert', () => { const s = scene(), was = state(s), c = card(s); c.gl.render = () => { throw new Error('Grafik'); }; expect(() => finishSteps(warmSteps(c.gl, s, cam, null))).toThrow('Grafik'); expect(state(s)).toEqual(was); });
  it('binden jedes Programm einzeln und nur einmal', () => { const s = scene(), c = card(s), bound: number[] = []; for (let i = 0; i < 6; i++) c.programs.push({ isReady: () => true, getUniforms: () => bound.push(i) }); const g = linked(c.gl); g.next(); expect(bound).toEqual([0]); finishSteps(g); expect(bound).toEqual([0, 1, 2, 3, 4, 5]); const marks = c.asked; expect(marks).toBe(1); expect(linked(c.gl).next().done).toBe(true); expect(c.asked).toBe(marks); /* nichts Neues: kein Warten */ });
});

describe('Umgebung in Schritten', () => {
  it('räumt Halbfertiges weg, egal wo sie abbricht, und steht sonst vollständig da', () => {
    const map = generateLevel(spec('hub', 7)), scene = new THREE.Scene(), tex = { texture: new THREE.Texture() }, lights = { map: [] as unknown[], skip: { value: 1 } }, d = { scene, q: { ...qualityFor('low'), shadows: false }, u: createWorldUniforms(), tex: { detail: tex, ground: tex }, lights, mats: new Map() } as unknown as EnvDeps;
    const whole = () => { let n = 0; const all = environmentSteps(d, map); let r = all.next(); while (!r.done) { n++; r = all.next(); } const parts = r.value.root.children.length; expect(n).toBeGreaterThan(40); expect(parts).toBeGreaterThan(8); r.value.dispose(); expect(scene.children.length).toBe(0); return n; };
    // Der erste Aufbau packt auch Modelldateien aus, das sind eigene Schritte: Den letzten Schritt kennt erst der zweite
    const cold = whole(), n = whole(); expect(n).toBeLessThanOrEqual(cold);
    for (const at of [1, Math.floor(n * 0.5), n]) { const g = environmentSteps(d, map); for (let i = 0; i < at; i++) g.next(); expect(scene.children.length).toBe(1); g.return(undefined as never); expect(scene.children.length).toBe(0); expect(lights.map).toEqual([]); }
  });
});
