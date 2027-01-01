/** Baupläne laufen in Abschnitten (`inBits`), Dreiecke ordnen sich in Schritten: Das Ergebnis ist Feld für Feld dasselbe wie am Stück. */
import './packs.all';
import './modelle.dateien';
import type * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import { figureModel, figureModelSteps, forgetFigures } from '../src/render/figures';
import { finishSteps, inBits, mark } from '../src/render/figures/core/tables';
import type { FigureModel } from '../src/render/figures/model';
import { MODELS } from '../src/render/figures/models';

/** Jede Abfrage der Uhr kostet 2 ms: So hält der Aufruf an jedem Haltepunkt an, an dem er darf */
const slowClock = () => { let t = performance.now(); vi.spyOn(performance, 'now').mockImplementation(() => (t += 2)); };
afterEach(() => { vi.restoreAllMocks(); });
const fields = (g: THREE.BufferGeometry | undefined) => g && { ...Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, a.array])), index: g.index!.array, body: g.userData.body };
const plain = (m: FigureModel) => ({ near: fields(m.geometry), far: fields(m.far), solid: fields(m.solid), names: m.rig.names, pos: m.rig.pos, parent: m.rig.parent, chains: m.rig.chains, limits: m.limits, height: m.height, tip: m.tip });

describe('Aufruf in Abschnitten', () => {
  it('beginnt nach jedem Abschnitt von vorn, kommt jedes Mal weiter und liefert den vollständigen Durchgang', () => {
    slowClock(); const runs: number[] = [], g = inBits(() => { const at = runs.push(0) - 1; for (let i = 0; i < 10; i++) { mark(); runs[at]!++; } return at; }); let r = g.next(), steps = 0; while (!r.done) { steps++; r = g.next(); }
    expect(r.value).toBe(runs.length - 1); expect(runs.at(-1)).toBe(10); expect(steps).toBe(runs.length); expect(steps).toBeGreaterThan(3); for (let i = 1; i < runs.length; i++) expect(runs[i]!).toBeGreaterThan(runs[i - 1]!);
  });
  it('am Stück gebaut läuft er einmal; ein Fehler des Bauplans kommt an, und danach hält nichts mehr an', () => {
    slowClock(); let n = 0; expect(finishSteps(inBits(() => { n++; for (let i = 0; i < 9; i++) mark(); return 'da'; }))).toBe('da'); expect(n).toBe(1);
    const g = inBits(() => { throw new Error('Knochen fehlt'); }); g.next(); expect(() => g.next()).toThrow('Knochen fehlt'); for (let i = 0; i < 9; i++) mark();
  });
  it.each(['lost', 'cursed_knight', 'fallen_guardian', 'mirror_image', 'hollow_stag', 'npc_ysolde'])('%s entsteht in Abschnitten genau wie am Stück', (id) => {
    const whole = plain(figureModel(id, null, 0.65)), was = MODELS[id]!; forgetFigures(); slowClock(); let calls = 0; MODELS[id] = (...a) => { calls++; return was(...a); };
    try { const g = figureModelSteps(id, null, 0.65); let r = g.next(); while (!r.done) r = g.next(); expect(plain(r.value)).toEqual(whole); expect(calls).toBeGreaterThan(5); } finally { MODELS[id] = was; }
  });
});
