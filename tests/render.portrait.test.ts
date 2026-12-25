/** Hochkant zeigt dieselbe Zeichnung wie quer: gleicher Maßstab, gleicher Strich, gleich feine Schatten, nicht mehr Bildpunkte. */
import './packs.all';
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { GameSession } from '../src/contracts/app';
import { CameraRig } from '../src/render/camera';
import { closeUp } from '../src/render/closeup';
import { LightPool } from '../src/render/core/lights';
import { depthShift, standNow, standOff } from '../src/render/core/size';
import { createWorldUniforms } from '../src/render/core/world';
import { environmentSteps, type EnvDeps } from '../src/render/environment';
import { finishSteps } from '../src/render/figures/core/tables';
import { inkWidth } from '../src/render/post';
import { pixelScale, qualityFor } from '../src/render/quality';
import { spec, world } from './helpers';
import { generateLevel } from '../src/sim/world/generator';

const session = (w: ReturnType<typeof world>['w'], id: number) => ({ role: 'solo', state: w.state, map: w.map, localId: id, alpha: 1, update() {}, drain: () => [], command() {}, dispose() {} }) as GameSession;
const settle = (r: CameraRig, s: GameSession, sec = 8) => { for (let i = 0; i < sec * 60; i++) r.update(s, 1 / 60); };
/** Punkte je Meter quer zum Blick am Ort x, z */
const metre = (r: CameraRig, w: number, x: number, z: number) => { const at = (k: number) => new THREE.Vector3(x + k, 0.7, z - k).project(r.cam).x; return (Math.abs(at(Math.SQRT1_2 / 2) - at(-Math.SQRT1_2 / 2)) / 2) * w; };
const SIZES = [[393, 852], [393, 760], [393, 660], [430, 932], [375, 667]] as const;
afterEach(() => { closeUp.k = 0; });

describe('Hochformat', () => {
  it('zeigt Figuren genauso groß wie quer', () => {
    const { w, p } = world({ empty: true }), s = session(w, p.id); p.px = p.x; p.pz = p.z; const at = (W: number, H: number) => { const r = new CameraRig(); r.resize(W, H); r.snap(p.x, p.z); settle(r, s, 2); return metre(r, W, r.focus.x, r.focus.z); };
    for (const [W, H] of SIZES) expect(Math.abs(at(W, H) / at(H, W) - 1), `${W}x${H}`).toBeLessThan(0.02);
  });
  it('lässt Querformat und Rechner, wie sie waren, und ändert am Tablet kaum etwas', () => {
    for (const a of [1.25, 4 / 3, 1.6, 16 / 9, 2.168]) { expect(standOff(a)).toBe(1); expect(depthShift(a)).toBe(0); } expect(standOff(0.75) / (1.25 / 0.75) ** 0.55).toBeCloseTo(1, 1);
    let last = standOff(0.4); for (let a = 0.41; a < 1.4; a += 0.01) { const k = standOff(a); expect(k).toBeLessThanOrEqual(last); expect(last - k, `Sprung bei ${a.toFixed(2)}`).toBeLessThan(0.07); last = k; }
    const { w, p } = world({ empty: true }), r = new CameraRig(); p.px = p.x; p.pz = p.z; r.resize(852, 393); r.snap(p.x, p.z); settle(r, session(w, p.id), 2); expect(r.cam.position.distanceTo(r.focus)).toBeCloseTo(21, 6); expect(r.stand).toBe(1);
  });
  it('geht beim Boss nicht weiter hinaus als früher und hält den Helden mittig und den Boss im Bild', () => {
    for (const d of [6, 9, 12]) for (let k = 0; k < 8; k++) {
      const { w, p } = world({ region: 'valtheris', empty: true }), an = (k / 8) * Math.PI * 2, b = w.spawnEnemy('fallen_guardian', p.x, p.z, { level: 5, roomId: -1 }); p.px = p.x; p.pz = p.z; b.x = b.px = p.x + Math.sin(an) * d; b.z = b.pz = p.z + Math.cos(an) * d; w.state.run.bossId = b.id;
      const r = new CameraRig(); r.resize(393, 852); r.snap(p.x, p.z); settle(r, session(w, p.id), 6); const see = (y: number, q: { x: number; z: number }) => new THREE.Vector3(q.x, y, q.z).project(r.cam), info = `${d} m, ${k * 45}°`;
      expect(r.cam.position.distanceTo(r.focus), info).toBeLessThan(21 * 1.5 * 1.88 + 1); for (const v of [see(0, p), see(1.9, p)]) expect(Math.max(Math.abs(v.x), Math.abs(v.y)), info).toBeLessThan(0.12);
      // Der Held steht in der Mitte: Seitlich reicht das schmale Bild 8,6 m weit. Bis dahin ist der Boss im Bild (von einem in 9 m noch die zugewandte Seite), nach oben und unten immer; weiter draußen weist die Randmarke hin (ui.hud.test.ts)
      const near = 1 - 1.2 / d, v = see(2, { x: p.x + (b.x - p.x) * near, z: p.z + (b.z - p.z) * near }); expect(Math.abs(v.y), info).toBeLessThan(0.8); if (d <= 9) expect(Math.abs(v.x), info).toBeLessThan(1);
      expect(metre(r, 393, p.x, p.z), `${info}: Held bleibt lesbar`).toBeGreaterThan(22);
    }
  }, 60_000);
  it('zeichnet die Kontur gedreht gleich fein: Maß ist die kurze Seite', () => {
    for (const phone of ['strong', 'sharp'] as const) for (const t of ['low', 'medium', 'high'] as const) for (const [w, h] of SIZES) { const size = (W: number, H: number) => { const r = pixelScale(W, H, 3, qualityFor(t, phone), 1).ratio; return [Math.round(W * r), Math.round(H * r)] as const; }, up = size(w, h), flat = size(h, w); expect(up[0] * up[1]).toBe(flat[0] * flat[1]); expect(inkWidth(...up)).toBe(inkWidth(...flat)); }
    expect(inkWidth(884, 1917)).toBe(1); for (const [w, h] of [[1280, 720], [1600, 900], [1920, 1080], [2560, 1440]] as const) expect(inkWidth(w, h)).toBe(Math.max(1, Math.round(h / 720)));
  });
  it('rechnet in der Nahaufnahme wie quer', () => { closeUp.k = 1; expect(standNow(393 / 852)).toBeCloseTo(1, 9); closeUp.k = 0; expect(standNow(393 / 852)).toBe(standOff(393 / 852)); });
  it('wirft Schatten so fein wie quer, ohne mehr Bildpunkte, und wechselt die Karte nur beim Drehen; der Nebel rückt mit hinaus', () => {
    const q = qualityFor('medium', 'strong'), scene = new THREE.Scene(), tex = { detail: { texture: new THREE.Texture() }, ground: { texture: new THREE.Texture() } }, map = generateLevel(spec('woods', 7)), env = finishSteps(environmentSteps({ scene, q, u: createWorldUniforms(), tex, lights: new LightPool(scene, q), mats: new Map() } as unknown as EnvDeps, map));
    const sun = env.root.children.find((o) => (o as THREE.DirectionalLight).isDirectionalLight) as THREE.DirectionalLight, f = new THREE.Vector3(map.spawn.x, 0, map.spawn.z), fog = scene.fog as THREE.Fog;
    const see = (aspect: number) => { const c = new THREE.PerspectiveCamera(35, aspect, 1, 160), d = 21 * standOff(aspect), k = Math.cos(0.96) * d * Math.SQRT1_2; c.position.set(f.x + k, Math.sin(0.96) * d, f.z + k); c.lookAt(f.x, 0.7, f.z); c.updateMatrixWorld(); env.update(0.016, f, null, c); const s = sun.shadow, m = s.mapSize; return { texel: Math.max((s.camera.right - s.camera.left) / m.x, (s.camera.top - s.camera.bottom) / m.y), pixels: m.x * m.y, near: fog.near }; };
    const flat = see(852 / 393), up = see(393 / 852); expect(flat.pixels).toBe(q.shadowMap ** 2); expect(up.pixels).toBeLessThanOrEqual(flat.pixels); expect(up.texel).toBeLessThanOrEqual(flat.texel); expect(up.near - flat.near).toBeCloseTo(depthShift(393 / 852), 6);
    let gone = 0; const lay = () => { sun.shadow.map = Object.assign(new THREE.WebGLRenderTarget(4, 4), { dispose() { gone++; } }); }; lay(); see(393 / 760); see(393 / 852); expect(gone).toBe(0); const back = see(852 / 393); expect(gone).toBe(1); expect(sun.shadow.map).toBe(null); expect(back).toEqual(flat); env.dispose();
  }, 60_000);
});
