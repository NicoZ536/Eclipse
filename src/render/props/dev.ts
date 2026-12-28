/**
 * Objektvorschau (nur Entwicklung), bedient von tools/modelle/objekt.mjs: Jedes Bild zeigt ein Objekt in einem Gebiet, wahlweise mit einem Helden als Größenvergleich.
 * `window.__props.list(gebiet)` nennt Arten, Spielarten und Maße, `window.__props.shoot(…)` liefert ein Bild als Daten-URL.
 */
import '../dev/all';
import * as THREE from 'three';
import { THEMES } from '../environment/theme';
import { createFigure } from '../figures';
import { IDLE_ACTOR } from '../figures/figure';
import { installShadowOnly } from '../core/shadowOnly';
import { createTextures } from '../core/textures';
import { createWorldUniforms, worldMaterial } from '../core/world';
import { qualityFor } from '../quality';
import { engravedMaterial, engraveUniforms } from '../style/engraving';
import type { RegionId } from '../../contracts/ids';
import type { Actor } from '../../contracts/sim';
import { ExtraDefs, findDef, propGeometry } from '.';
import { PropDefs } from './kit';

/** Blick: Drehung, Neigung der Kamera, Vergrößerung (1 = ganz im Bild) und Höhe der Bildmitte als Anteil der Objekthöhe */
export interface PropShot { kind: string; variant: number; region: RegionId; yaw: number; tilt: number; zoom?: number; at?: number; /** mit Held daneben */ hero?: boolean; /** vorher und nachher: der Bauplan statt der Modelldatei */ plan?: boolean; w: number; h: number }

const canvas = document.createElement('canvas'), gl = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
gl.shadowMap.enabled = true; installShadowOnly(gl); gl.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#cbbd9c');
const sun = new THREE.DirectionalLight('#fff3e2', 2.9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.03; sun.shadow.bias = -0.0008; scene.add(sun, sun.target, new THREE.HemisphereLight('#a19fc8', '#6a5e6a', 1.35));
const floor = new THREE.Mesh(new THREE.CircleGeometry(80, 48).rotateX(-Math.PI / 2), engravedMaterial({ color: '#cfc09c', vertexColors: false }, { space: 'world', hatch: 0.5 })); floor.receiveShadow = true; scene.add(floor);
const world = createWorldUniforms(), textures = createTextures(gl), blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blank.needsUpdate = true; textures.bake(gl);
world.uLightMap.value = blank; world.uDetail.value = textures.detail.texture; world.uHero.value.set(1e4, 0, 1e4); world.uFogP.value.set(900, 1000, 0, 0); world.uMood.value.w = 0; world.uMoonCol.value.copy(sun.color); world.uRim.value.copy(sun.color).multiplyScalar(0.3);
const material = worldMaterial(world, { value: 0 }, { side: THREE.DoubleSide, firm: true }), cam = new THREE.PerspectiveCamera(35, 1, 0.1, 400);

const hero = createFigure({ ...IDLE_ACTOR, kind: 'player', team: 'heroes', defId: 'guardian', look: { weapon: 'sword_shield', armorTier: 2, weaponTier: 2 }, stats: { maxHp: 100 } } as unknown as Actor, { ...qualityFor('high'), outline: 'hull' });
for (let i = 0; i < 30; i++) hero.update({ ...IDLE_ACTOR, kind: 'player', defId: 'guardian' } as Actor, 1 / 60, null);
const beside = new THREE.Group(); beside.add(hero.root); scene.add(beside);

const box = (kind: string, variant: number, region: RegionId) => { const g = propGeometry(kind, variant, THEMES[region]); if (!g.boundingBox) g.computeBoundingBox(); return { g, b: g.boundingBox! }; };
const round = (v: number) => Math.round(v * 100) / 100;

function list(region: RegionId) {
  return [...Object.keys(PropDefs), ...Object.keys(ExtraDefs)].flatMap((kind) => Array.from({ length: findDef(kind)!.n }, (_, variant) => {
    const { g, b } = box(kind, variant, region);
    return { kind, variant, x: [round(b.min.x), round(b.max.x)], y: [round(b.min.y), round(b.max.y)], z: [round(b.min.z), round(b.max.z)], triangles: (g.index?.count ?? g.attributes.position!.count) / 3 };
  }));
}

function shoot(o: PropShot): string {
  const { g, b } = box(o.kind, o.variant, o.region), size = b.getSize(new THREE.Vector3()), mid = b.getCenter(new THREE.Vector3()), mesh = new THREE.Mesh(g, material);
  mesh.castShadow = mesh.receiveShadow = true; mesh.rotation.y = o.yaw; scene.add(mesh);
  // Der Held steht in jeder Ansicht rechts neben dem Objekt
  const wide = Math.hypot(size.x, size.z) / 2, reach = Math.max(wide, 0.3), off = o.hero ? 1.3 : 0; beside.visible = !!o.hero; beside.position.set(reach + 0.7, 0, 0);
  const turned = new THREE.Vector3(mid.x, 0, mid.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), o.yaw), high = Math.max(size.y, o.hero ? 1.9 : 0), half = Math.tan((35 * Math.PI) / 360), aspect = o.w / o.h;
  const tall = high * Math.cos(o.tilt) + 2 * reach * Math.sin(o.tilt), d = (Math.max(tall, (2 * reach + off) / aspect) / 2 / half) * 1.12 + reach * 0.5, eye = new THREE.Vector3(turned.x + off / 2, b.min.y + high * (o.at ?? 0.5), turned.z), near = d / (o.zoom ?? 1);
  gl.setSize(o.w, o.h, false); cam.aspect = aspect; cam.updateProjectionMatrix(); cam.position.set(eye.x, eye.y + Math.sin(o.tilt) * near, eye.z + Math.cos(o.tilt) * near); cam.lookAt(eye);
  const span = Math.max(reach + 2, high + 1); sun.position.set(eye.x - span, eye.y + span * 1.7, eye.z + span * 0.9); sun.target.position.copy(eye); world.uMoon.value.copy(sun.position).sub(eye).normalize(); world.uFocus.value.copy(cam.position); Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 0.1, far: span * 6 }); sun.shadow.camera.updateProjectionMatrix();
  engraveUniforms.uResolution.value.set(o.w, o.h); engraveUniforms.uInk.value.set('#160f24'); engraveUniforms.uLinePx.value = 4.6; engraveUniforms.uOutlinePx.value = 1.25;
  gl.render(scene, cam); scene.remove(mesh); return canvas.toDataURL('image/png');
}
Object.assign(window, { __props: { list, shoot } });
