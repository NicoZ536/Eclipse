import * as THREE from 'three';
import type { LevelMap } from '../../contracts/sim';
import type { GameSession } from '../../contracts/app';
import type { QualitySettings } from '../quality';
import { engravedMaterial } from '../style/engraving';
import { Regions } from '../../sim/registry';
export interface Environment { update(dt: number, focus: THREE.Vector3, s: GameSession): void; dispose(): void }
/** Platzhalterumgebung. Paket „Umgebung, Effekte & Performance“ ersetzt sie. */
export function createEnvironment(scene: THREE.Scene, map: LevelMap, _q: QualitySettings): Environment {
  const g = new THREE.Group(), p = Regions.get(map.regionId).palette; scene.add(g); scene.background = new THREE.Color(p.sky); scene.fog = new THREE.Fog(p.fog, p.fogNear + 10, p.fogFar);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(map.w, map.h).rotateX(-Math.PI / 2), engravedMaterial({ color: p.ground, vertexColors: false }, { space: 'world', hatch: 0.5 })); floor.position.set(map.w / 2, 0, map.h / 2); floor.receiveShadow = true; g.add(floor);
  const cells: number[] = []; for (let i = 0; i < map.solid.length; i++) if (map.solid[i]) { const x = i % map.w, z = (i / map.w) | 0; if ([1, -1, map.w, -map.w].some((o) => map.solid[i + o] === 0) && x) cells.push(x, z); }
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 2, 1), engravedMaterial({ color: p.ambient, vertexColors: false }, { space: 'world' }), cells.length / 2), m4 = new THREE.Matrix4(); for (let i = 0; i < cells.length; i += 2) im.setMatrixAt(i / 2, m4.setPosition(cells[i]! + 0.5, 1, cells[i + 1]! + 0.5)); g.add(im);
  const pm = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 2, 6), engravedMaterial({ color: 0x9aa4ad, vertexColors: false }, { space: 'world' }), map.props.length); map.props.forEach((q, i) => pm.setMatrixAt(i, m4.setPosition(q.x, 1, q.z))); g.add(pm);
  const sun = new THREE.DirectionalLight(p.key, p.keyIntensity * 1.5); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26 }); sun.shadow.mapSize.set(1024, 1024); g.add(sun, sun.target, new THREE.HemisphereLight(p.ambient, p.ground, 2));
  return { update(_d, f) { sun.position.set(f.x + 8, 20, f.z - 6); sun.target.position.copy(f); }, dispose() { scene.remove(g); g.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); } };
}
