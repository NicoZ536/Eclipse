/** Detail nach Bildgröße: Auswahl, Spielraum, Unterseiten, und dass der Wechsel der Liste an der Form nichts ändert. */
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../src/sim/content';
import { MOVE } from '../src/render/core/move';
import { standOff, ViewSize, worldView } from '../src/render/core/size';
import { Sieve } from '../src/render/environment/sieve';
import { THEMES } from '../src/render/environment/theme';
import { limitsFor, pickStage as pickFigure } from '../src/render/figures/core/stages';
import { addGrades, aimStages, BAND, gradeOf, pickStage, PLANS, seesUnder, SLACK, stagedGeometry, stageInfo, stageOnDraw, type Stage } from '../src/render/geo/stages';
import { propGeometry, propStages } from '../src/render/props';
import { lootGeometries } from '../src/render/fx/lootModels';
import { engraveUniforms } from '../src/render/style/engraving';

const KINDS = ['tree_pine', 'tree_giant', 'barrel', 'crate', 'cart', 'pillar', 'statue', 'campfire', 'tent', 'banner_torn', 'lantern', 'rock', 'bush', 'arch'], P = PLANS.medium;
const staged = (k: string) => propStages(propGeometry(k, 0, THEMES.woods), 'medium');
/** Kamera wie im Spiel: 55° geneigt, `d` Meter vor dem Punkt x, z */
function camera(d: number, w: number, h: number, pitch = 55, x = 0, z = 0) { engraveUniforms.uResolution.value.set(w * 2, h * 2); engraveUniforms.uOutlinePx.value = 2.5; const c = new THREE.PerspectiveCamera(35, w / h, 1, 160), a = (pitch / 180) * Math.PI; c.position.set(x + Math.cos(a) * d * Math.SQRT1_2, Math.sin(a) * d, z + Math.cos(a) * d * Math.SQRT1_2); c.lookAt(x, 0, z); c.updateMatrixWorld(); return c; }
const see = (c: THREE.Camera) => { const v = new ViewSize(); v.see(c); return v; };
afterEach(() => { worldView.forget(); worldView.full = false; });

describe('Regel nach Größe im Bild', () => {
  it('wird mit dem Abstand nie feiner und kennt alle drei Stufen', () => { let cur: Stage = 0; const met = new Set<Stage>(); for (let size = 200; size > 5; size -= 0.5) { const n = pickStage(cur, size, P); expect(n).toBeGreaterThanOrEqual(cur); met.add((cur = n)); } expect(met.size).toBe(3); expect(pickStage(2, 0, P), 'ohne Kamera die feinste').toBe(0); expect(pickStage(2, Infinity, P)).toBe(0); });
  it('hält an beiden Grenzen, was gilt, und wechselt nur, wo die Form schon genau die gröbere ist', () => {
    for (const l of [P.near, P.away]) { const mid = l * (SLACK.in + SLACK.out) / 2, fine = (l === P.near ? 0 : 1) as Stage, rough = (fine + 1) as Stage; expect(pickStage(fine, mid, P)).toBe(fine); expect(pickStage(rough, mid, P)).toBe(rough); expect(pickStage(rough, l, P)).toBe(fine); expect(SLACK.out).toBeLessThan(1); }
    expect(BAND).toBeGreaterThan(1.2);
  });
  it('lässt eine Rasterzelle auf Mittel und Hoch höchstens 2 bzw. 2,6 Bildpunkte groß erscheinen; kleine Dinge zählen mit ihrem feineren Raster', () => {
    for (const t of ['medium', 'high'] as const) { expect(PLANS[t].near * PLANS[t].mid).toBeLessThanOrEqual(2.001); expect(PLANS[t].away * PLANS[t].far).toBeLessThanOrEqual(2.601); } for (const p of Object.values(PLANS)) { expect(p.away * 1.2).toBeLessThan(p.near); expect(p.far).toBeGreaterThan(p.mid * 1.5); }
    expect(stageInfo(staged('tree_giant'))!.ease).toBe(1); expect(stageInfo(staged('lantern'))!.ease).toBeGreaterThanOrEqual(1);
  });
  it('vergröbert im Kampf etwas früher, in ruhenden Schritten, und danach wieder wie zuvor', () => { const u = new THREE.Vector4(), c = camera(21, 852, 393); aimStages(u, c, P, 0); const calm = u.x; aimStages(u, c, P, 1); expect(u.x).toBeLessThan(calm * 0.85); expect(u.x).toBeGreaterThan(calm * 0.74); expect(worldView.zoom).toBeCloseTo(u.x, 9); aimStages(u, c, P, 0.5); const half = u.x; aimStages(u, c, P, 0.504); expect(u.x).toBe(half); aimStages(u, c, P, 0.001); expect(u.x).toBe(calm); });
  it('gilt am Telefon hoch und quer und am Rechner gleich; Figuren messen mit demselben Maß', () => {
    const at = (d: number, w: number, h: number) => see(camera(d, w, h)).at(0, 0, 0); expect(at(21, 852, 393)).toBeCloseTo((393 / 2) / Math.tan((17.5 / 180) * Math.PI) / 21, 1); for (const h of [852, 760, 660]) expect(at(21 * standOff(393 / h), 393, h), `hochkant ${h}`).toBeCloseTo(at(21, 852, 393), 5);
    expect(pickStage(0, at(21, 1600, 900), P)).toBe(0); expect(pickStage(0, at(21, 852, 393), P)).toBe(1); expect(pickStage(0, at(32, 852, 393), P)).toBe(2); expect(pickStage(1, at(5, 852, 393), P)).toBe(0); expect(pickFigure(1, at(4, 852, 393), limitsFor(0.04, 0.096))).toBe(0);
  });
});
describe('Netze', () => {
  it('werden je Stufe leichter; nah fehlt keine Fläche der Vorlage, auch keine Unterseite', () => {
    let near = 0, mid = 0, far = 0; for (const k of KINDS) {
      const g = propGeometry(k, 0, THEMES.woods), s = staged(k), i = stageInfo(s)!, p = g.attributes.position!, ix = g.index!, area = (q: THREE.BufferGeometry, from: number, n: number, up = false) => { const P2 = q.attributes.position!, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let sum = 0; for (let t = from; t < from + n; t += 3) { a.fromBufferAttribute(P2, q.index!.getX(t)); b.fromBufferAttribute(P2, q.index!.getX(t + 1)).sub(a); c.fromBufferAttribute(P2, q.index!.getX(t + 2)).sub(a); b.cross(c); sum += up ? Math.max(0, -b.y) : b.length(); } return sum; };
      expect(p.count).toBeGreaterThan(0); for (const up of [false, true]) { const was = area(g, 0, ix.count, up); expect(area(s, 0, i.count[0]! + i.under[0]!, up), `${k} ${up ? 'nach unten' : ''}`).toBeGreaterThan(was * 0.999 - 1e-6); }
      for (let q = 0; q < 2; q++) expect(i.count[q + 1]! + i.under[q + 1]!, k).toBeLessThanOrEqual(i.count[q]! + i.under[q]!); near += i.count[0]!; mid += i.count[1]!; far += i.count[2]!;
    } expect(mid).toBeLessThan(near * 0.95); expect(far).toBeLessThan(near * 0.75); expect(KINDS.filter((k) => stageInfo(staged(k))!.under[0]! > 0).length).toBeGreaterThan(8);
  });
  it('haben in jeder Stufe dieselbe Form, ob die feine oder die gröbere Liste gezeichnet wird: Was die kürzere weglässt, ist dort auf einen Strich zusammengefallen', () => {
    for (const k of KINDS) {
      const s = staged(k), i = stageInfo(s)!, M = s.attributes.aMid!, F = s.attributes.aFar!, ix = s.index!, spot = (v: number, q: number) => [0, 1, 2].map((c) => M.getComponent(v, c) + (q === 2 ? F.getComponent(v, c) : 0)).join(), tri = (t: number, q: number) => [0, 1, 2].map((e) => spot(ix.getX(t + e), q)), kind = (v: number) => s.attributes.aMove!.array[v * 4]!;
      for (let v = 0; v < F.count; v++) expect(F.getW(v)).toBeLessThanOrEqual(0);
      for (const q of [1, 2]) { const fine = new Map<string, number>(), add = (from: number, n: number, d: number) => { for (let t = from; t < from + n; t += 3) { if (kind(ix.getX(t)) >= MOVE.smoke && kind(ix.getX(t)) < MOVE.shine) continue; const T = tri(t, q); if (new Set(T).size < 3) { expect(d, `${k}: entartet`).toBe(1); continue; } const id = T.join('|'); fine.set(id, (fine.get(id) ?? 0) + d); } }; add(0, i.count[0]!, 1); add(i.from[q]!, i.count[q]!, -1); expect([...fine.values()].filter((n) => n).length, `${k} Stufe ${q}`).toBe(0); }
    }
  });
  it('rücken kaum einen Punkt weiter als eine Zelle, im Mittel unter einem Bildpunkt an der Grenze', () => {
    for (const k of KINDS) { const s = staged(k), M = s.attributes.aMid!, F = s.attributes.aFar!, p = s.attributes.position!, i = stageInfo(s)!; let a = 0, b = 0; for (let v = 0; v < p.count; v++) { const d = (f: number) => Math.hypot(...[0, 1, 2].map((c) => (M.getComponent(v, c) + f * F.getComponent(v, c)) * 0.002 - p.getComponent(v, c))); a += d(0); b += d(1); expect(d(0)).toBeLessThan(P.mid * 1.75); expect(d(1)).toBeLessThan((P.mid + P.far) * 1.75); } expect((a / p.count) * P.near * i.ease, k).toBeLessThan(1); expect((b / p.count) * P.away * i.ease, k).toBeLessThan(1.5); }
  });
  it('bewegen in gröberen Stufen alles gleich, was auf einen Punkt zusammenfällt', () => {
    for (const k of ['banner_torn', 'campfire', 'tent']) { const s = staged(k), i = stageInfo(s)!, M = s.attributes.aMid!, mv = s.attributes.aMove!.array, seen = new Map<string, string>(); for (let t = i.from[1]!; t < i.from[1]! + i.count[1]!; t++) { const v = s.index!.getX(t), K = mv[v * 4]!; if (!(K > 0 && K <= MOVE.hover)) continue; const at = `${K}|${M.getX(v)},${M.getY(v)},${M.getZ(v)}`, how = [1, 2, 3].map((c) => mv[v * 4 + c]).join(), was = seen.get(at); if (was !== undefined) expect(how, k).toBe(was); seen.set(at, how); } expect(seen.size + 1).toBeGreaterThan(0); }
  });
});
describe('Unterseiten', () => {
  it('fehlen nur, solange die Kamera sie nicht sehen kann, und stehen in der Nahaufnahme da', () => {
    const v = see(camera(21, 852, 393)); expect(seesUnder(v, 0, 1, 0, 0.5, 0.75)).toBe(false); expect(seesUnder(v, -5, 2, -5, 1, 0.75), 'oberer Bildrand').toBe(false); const low = see(camera(4, 852, 393, 8)); expect(seesUnder(low, 0, 1, 0, 0.5, 0.75)).toBe(true); expect(seesUnder(low, -10, 3, -10, 1, 0.02)).toBe(true);
    // Jede wirklich sichtbare Unterseite wird gemeldet: Fläche mit steilster erlaubter Neigung, zur Kamera gekippt
    for (const pitch of [5, 20, 35, 45, 55, 70]) for (const lid of [0.5, 2, 6]) for (const off of [-15, 0, 10]) { const c = see(camera(21, 852, 393, pitch)), to = new THREE.Vector3(c.x - off, c.y - lid, c.z - off), flat = Math.hypot(to.x, to.z) || 1, n = new THREE.Vector3((to.x / flat) * 0.6, -0.8, (to.z / flat) * 0.6); if (n.dot(to) > 0) expect(seesUnder(c, off, lid, off, 0, 0.75)).toBe(true); }
  });
});
describe('Zeichnen', () => {
  const list = (m: THREE.BatchedMesh) => { const b = m as unknown as { _multiDrawCount: number; _multiDrawStarts: Int32Array; _multiDrawCounts: Int32Array }; return Array.from({ length: b._multiDrawCount }, (_, i) => [b._multiDrawStarts[i]!, b._multiDrawCounts[i]!]); };
  it('wechselt im Stapel nur die Dreiecksliste, ruht bei stehender Kamera und kehrt mit ihr zurück', () => {
    const g = staged('barrel'), i = stageInfo(g)!, m = new THREE.BatchedMesh(3, g.attributes.position!.count, g.index!.count, new THREE.MeshBasicMaterial()), id = m.addGeometry(g), ids = addGrades(m, id, i), s = new Sieve(m, 3), scene = new THREE.Scene(); expect(new Set(ids).size).toBe(6); s.stages(new ViewSize(), P);
    for (const x of [0, 0.5, -0.5]) { const n = m.addInstance(id); m.setMatrixAt(n, new THREE.Matrix4().makeTranslation(x, 0, 0)); s.add(n, id); s.grade(n, i, ids); s.reach(n, true); } const draw = (c: THREE.Camera) => { m.onBeforeRender({} as never, scene, c as never, m.geometry, m.material as THREE.Material, null as never); return list(m).map((q) => q[1]); };
    const start = (m.geometry.attributes.position as THREE.BufferAttribute).version, near = camera(8, 852, 393, 65), away = camera(46, 852, 393); expect(new Set(draw(near))).toEqual(new Set([i.count[0]])); expect(s.look(near)).toBe(false); expect(new Set(draw(away))).toEqual(new Set([i.count[2]])); expect(s.look(away)).toBe(false); expect(new Set(draw(near))).toEqual(new Set([i.count[0]])); expect(Math.max(...draw(camera(4, 852, 393, 6)))).toBe(i.count[0]! + i.under[0]!);
    expect((m.geometry.attributes.position as THREE.BufferAttribute).version, 'beim Wechsel geht kein Netz hinüber').toBe(start);
  });
  it('gibt einzelnen Dingen unmittelbar vor dem Zeichnen ihre Liste, dem Schatten immer die feinste', () => {
    const g = staged('barrel'), i = stageInfo(g)!, m = stageOnDraw(new THREE.Mesh(g)), u = new THREE.Vector4(), no = null as never, draw = () => { m.onBeforeRender(no, no, no, no, no, no); return [g.drawRange.start, g.drawRange.count]; };
    aimStages(u, camera(6, 852, 393), P); expect(draw()).toEqual([0, i.count[0]! + i.under[0]!]); expect(u.x).toBeGreaterThan(600); aimStages(u, camera(46, 852, 393), P); expect(draw()).toEqual([i.from[2], i.count[2]! + i.under[2]!]); m.onBeforeShadow(no, no, no, no, no, no, no); expect(g.drawRange).toMatchObject({ start: 0, count: i.count[0]! + i.under[0]! });
    const plain = stageOnDraw(new THREE.Mesh(new THREE.BoxGeometry())); plain.onBeforeRender(no, no, no, no, no, no); expect(plain.geometry.drawRange.count).toBe(Infinity);
  });
  it('misst Maßstab und Höhe des Dings mit', () => { const i = stageInfo(staged('tree_giant'))!, v = see(camera(30, 852, 393)), M = (s: number) => new THREE.Matrix4().makeScale(s, s, s); expect(gradeOf(i, M(0.4), v, P)).toBeGreaterThan(gradeOf(i, M(3), v, P)); });
  it('nimmt Modelle, die nicht ins Raster passen, unverändert', () => { const g = propGeometry('barrel', 0, THEMES.woods).clone().scale(90, 90, 90); g.computeBoundingBox(); const s = stagedGeometry(g, P), i = stageInfo(s)!; expect(i.count[2]).toBe(i.count[0]); expect(s.attributes.aFar!.getW(0)).toBe(1); });
});
describe('Beute', () => {
  it('hat Stufen wie die Requisiten und wird in der Ferne deutlich leichter', () => { let near = 0, far = 0; for (const g of lootGeometries()) { const i = stageInfo(stagedGeometry(g, P))!; near += i.count[0]!; far += i.count[2]!; expect(i.count[2]!).toBeGreaterThan(0); } expect(far).toBeLessThan(near * 0.7); });
});
