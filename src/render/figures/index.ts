import * as THREE from 'three';
import type { Actor, FigureLook } from '../../contracts/sim';
import type { ClassId } from '../../contracts/ids';
import type { GameSession } from '../../contracts/app';
import type { QualitySettings } from '../quality';
import { addOutlineNormals, engravedMaterial, outlineMaterial } from '../style/engraving';

export interface Figure {
  /** Ursprung am Boden, Blick nach +Z. Position/Drehung setzt der Renderer. */ root: THREE.Object3D;
  update(a: Actor, dt: number, s: GameSession): void;
  /** Weltposition von Waffe/Hand für Effekte */ socket(name: 'hand' | 'offhand' | 'weaponTip' | 'chest' | 'head', out: THREE.Vector3): THREE.Vector3;
  dispose(): void;
}
/** Platzhalterfigur. Paket „Figuren“ ersetzt sie. */
export function createFigure(a: Actor, _q: QualitySettings): Figure {
  const root = new THREE.Group(), c = a.kind === 'player' ? 0x6f8fd8 : a.team === 'heroes' ? 0x55cc99 : 0xaa3355, m = engravedMaterial({ color: c, vertexColors: false }), b = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 1, 4, 10), m), n = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.9), m);
  b.position.y = 0.85; b.castShadow = true; n.position.set(0.35, 1, 0.5); addOutlineNormals(b.geometry); b.add(new THREE.Mesh(b.geometry, outlineMaterial())); root.add(b, n); root.scale.setScalar(a.scale);
  return { root, update(x) { b.rotation.x = x.dead ? -1.5 : x.action ? 0.4 * Math.sin(Math.min(1, x.anim.t / (x.anim.dur || 1)) * 3.14) : 0; }, socket: (_n, o) => root.localToWorld(o.set(0, 1.1, 0.5)), dispose() { m.dispose(); } };
}
/** Vorschaufigur für Menüs. */
export function createPreviewFigure(classId: ClassId, look: FigureLook, q: QualitySettings): Figure { return createFigure({ kind: 'player', team: 'heroes', defId: classId, look, scale: 1 } as Actor, q); }
