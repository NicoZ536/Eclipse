/** Schlanke Fassungen: eigene Schattenkörper und Konturen ohne Rückseiten zeigen denselben Umriss wie das volle Modell. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import '../src/render/environment/propsOf';
import { createWorldUniforms } from '../src/render/core/world';
import { THEMES } from '../src/render/environment/theme';
import { ZONE_SOLID, zoneGeometries, zoneShades } from '../src/render/fx/zonesModels';
import { shellOf } from '../src/render/geo/hidden';
import { dropSlivers } from '../src/render/geo/simplify';
import { propGeometry, propLod, propSeen, propTwin } from '../src/render/props';
import { SightCut } from '../src/render/sightCut';

const tris = (g: THREE.BufferGeometry) => g.index!.count / 3;
/** Umriss in ein Raster gezeichnet: `at` bildet Punkte auf Rasterzellen ab */
function cover(g: THREE.BufferGeometry, at: (v: THREE.Vector3) => [number, number] | null, R: number, count = g.index!.count): Uint8Array {
  const out = new Uint8Array(R * R), p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < count; i += 3) {
    const q = [0, 1, 2].map((k) => at(v.fromBufferAttribute(p, g.index!.getX(i + k)))); if (q.some((o) => !o)) continue; const [[ax, ay], [bx, by], [cx, cy]] = q as [[number, number], [number, number], [number, number]], A = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(A) < 1e-9) continue;
    for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)); y <= Math.min(R - 1, Math.max(ay, by, cy) - 0.5); y++) for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)); x <= Math.min(R - 1, Math.max(ax, bx, cx) - 0.5); x++) { const px = x + 0.5 - ax, py = y + 0.5 - ay, u = (px * (cy - ay) - (cx - ax) * py) / A, w = ((bx - ax) * py - px * (by - ay)) / A; if (u >= -1e-6 && w >= -1e-6 && u + w <= 1 + 1e-6) out[y * R + x] = 1; }
  } return out;
}
/** Schattenwurf auf den Boden bei Sonnenhöhe `h`, ein Raster von 2 cm; was unter dem Boden steckt, wirft keinen */
const shadow = (g: THREE.BufferGeometry, h: number, a: number) => { const k = 1 / Math.tan((h * Math.PI) / 180), R = 360; return cover(g, (v) => { const y = Math.max(0, v.y); return [(v.x + Math.sin(a) * k * y) / 0.02 + R / 2, (v.z + Math.cos(a) * k * y) / 0.02 + R / 2]; }, R); };
const differ = (a: Uint8Array, b: Uint8Array) => { let both = 0, one = 0; a.forEach((v, i) => { if (v && b[i]) both++; else if (v || b[i]) one++; }); return one / Math.max(1, both); };

describe('Schlanke Schattenkörper', () => {
  it('Eisspitzen werfen denselben Schatten mit höchstens zwei Dritteln der Dreiecke', () => {
    const full = zoneGeometries(), names = Object.keys(ZONE_SOLID); expect(zoneShades().size).toBeGreaterThanOrEqual(6);
    for (const [i, g] of zoneShades()) { expect(tris(g), names[i]).toBeLessThanOrEqual(tris(full[i]!) * 0.67); for (const [h, a] of [[37, 0.8], [51, 3.9]] as const) expect(differ(shadow(full[i]!, h, a), shadow(g, h, a)), `${names[i]} bei ${h}°`).toBeLessThan(0.1); }
  });
  it('die Feuerschale ebenso, mit höchstens zwei Dritteln, und bleibt innen offen', () => {
    const g = propGeometry('i_firebowl', 0, THEMES.frostcrown), t = propTwin(g); expect(tris(t)).toBeLessThan(tris(g) * 0.65); expect(Object.keys(t.attributes)).toEqual(['position']); for (const [h, a] of [[37, 0.8], [51, 3.9]] as const) expect(differ(shadow(g, h, a), shadow(t, h, a)), `${h}° ${tris(t)} von ${tris(g)}`).toBeLessThan(0.1);
    const top = (q: THREE.BufferGeometry, x: number, z: number) => new THREE.Raycaster(new THREE.Vector3(x, 5, z), new THREE.Vector3(0, -1, 0)).intersectObject(new THREE.Mesh(q, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })))[0]!.point.y; for (const [x, z] of [[0.01, 0.02], [0.3, 0.1], [-0.2, 0.33]] as const) expect(top(t, x, z), 'kein Deckel über der Schale').toBeLessThan(top(g, x, z) + 0.02);
  });
  it('Splitter entfallen, alles Breitere bleibt', () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0.002], 3)); g.setIndex([0, 1, 2, 0, 1, 3]); expect([...dropSlivers(g).index!.array]).toEqual([0, 1, 2]); });
});

describe('Kontur ohne Rückseiten', () => {
  it('erkennt dichte Körper, auch verkehrt herum gewickelte und unten offene; nach oben Offenes zählt nicht', () => {
    const box = () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), lose = (g: THREE.BufferGeometry, y: number) => { const p = g.attributes.position!, ix = g.index!, l: number[] = []; for (let i = 0; i < ix.count; i += 3) if (![0, 1, 2].every((k) => p.getY(ix.getX(i + k)) === y)) for (let k = 0; k < 3; k++) l.push(ix.getX(i + k)); g.setIndex(l); return g; };
    expect([...shellOf(box())].every((v) => v === 1)).toBe(true); expect([...shellOf(lose(box(), 0))].every((v) => v === 1)).toBe(true); expect([...shellOf(lose(box(), 1))].every((v) => v === 0)).toBe(true); const back = box(), ix = back.index!; for (let i = 0; i < ix.count; i += 3) { const v = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, v); } expect([...shellOf(back)].every((v) => v === -1)).toBe(true); expect([...shellOf(new THREE.PlaneGeometry(1, 1))]).toEqual([0, 0]);
  });
  it('der Umriss bleibt derselbe, volle wie vereinfachte Modelle, bei spürbar weniger Dreiecken', () => {
    const u = createWorldUniforms(); for (const b of u.uWinB.value) b.set(0, 0, 0, 0); const cut = new SightCut(u), eye = new THREE.PerspectiveCamera(35, 1, 1, 160), R = 500; eye.position.set(12.8, 25.8, 12.8); eye.lookAt(0, 1.5, 0); eye.updateMatrixWorld(); u.uWinA.value[0]!.set(0, 0, 0.5, 0.5); u.uWinB.value[0]!.set(Math.SQRT1_2, Math.SQRT1_2, -60, 1); let kept = 0, all = 0;
    for (const [kind, region] of [['pillar_broken', 'lightsands'], ['bw_seg', 'lightsands'], ['well', 'morningland'], ['i_cloth_frame', 'morningland'], ['i_shutter_wall', 'morningland'], ['bc_wall', 'frostcrown'], ['crate', 'woods'], ['statue', 'valtheris']] as const) for (const coarse of [0, 0.09]) for (const turn of [0.4, 2.6]) {
      const base = propGeometry(kind, 0, THEMES[region]), g = propSeen(coarse ? propLod(base, coarse) : base), m = new THREE.Matrix4().makeRotationY(turn), at = (v: THREE.Vector3): [number, number] => { v.applyMatrix4(m).project(eye); return [(v.x * 1.6 + 0.5) * R, (v.y * 1.6 + 0.5) * R]; };
      cut.begin(); const whole = cut.of(g, m, eye)!, a = cover(whole, at, R, whole.drawRange.count), n = whole.drawRange.count; cut.begin(); const slim = cut.of(g, m, eye, true)!, b = cover(slim, at, R, slim.drawRange.count); kept += slim.drawRange.count; all += n; expect(differ(a, b), `${kind} ${coarse} ${turn}`).toBeLessThan(0.003);
    } expect(kept).toBeLessThan(all * 0.9);
  });
  it('gekippte Dinge behalten alle Flächen', () => { const u = createWorldUniforms(); for (const b of u.uWinB.value) b.set(0, 0, 0, 0); const cut = new SightCut(u), eye = new THREE.PerspectiveCamera(35, 1, 1, 160); eye.position.set(0, 20, 14); eye.lookAt(0, 0, 0); eye.updateMatrixWorld(); u.uWinA.value[0]!.set(0, 0, 0.5, 0.5); u.uWinB.value[0]!.set(0, 1, -60, 1); const g = propGeometry('crate', 0, THEMES.woods); cut.begin(); expect(cut.of(g, new THREE.Matrix4(), eye, true)!.drawRange.count).toBeLessThan(g.index!.count); expect(cut.of(g, new THREE.Matrix4().makeRotationX(0.5), eye, true)!.drawRange.count).toBe(g.index!.count); });
});
