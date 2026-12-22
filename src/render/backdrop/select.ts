import * as THREE from 'three';
import type { Backdrop, GameSession } from '../../contracts/app';
import type { Actor } from '../../contracts/sim';
import { Classes } from '../../sim/registry';
import type { EnvDeps } from '../environment';
import { createPreviewFigure } from '../figures';
import type { BackdropScene } from '../backdrop';
import { STAGE_CENTER, type Stage } from './stage';

/** Bildlage der Figur je Seitenverhältnis: Öffnungswinkel, Abstand, Bildort der Figurenmitte (-1..1) */
const LAYOUTS = [{ a: 0.46, fov: 43, dist: 8.4, x: 0, y: 0.4 }, { a: 0.75, fov: 36, dist: 8.2, x: 0, y: 0.3 }, { a: 1.33, fov: 31, dist: 8.2, x: -0.04, y: -0.06 }, { a: 1.78, fov: 30, dist: 8.2, x: -0.05, y: -0.08 }, { a: 2.16, fov: 30, dist: 8.2, x: -0.14, y: -0.06 }];
/** Unbewegter Scheinakteur im Ruheclip; nur die Vorschaufigur liest ihn. */
function dummyActor(b: Extract<Backdrop, { kind: 'select' }>): Actor {
  return { id: 1, kind: 'player', team: 'heroes', defId: b.classId, name: '', level: 1, x: 0, z: 0, facing: 0, px: 0, pz: 0, pf: 0, vx: 0, vz: 0, kx: 0, kz: 0, y: 0, radius: 0.4, scale: 1, hp: 100, shield: 0, energy: 100, stamina: 100, ult: 0, stats: { maxHp: 100, moveSpeed: 5 } as unknown as Actor['stats'], poise: 100, maxPoise: 100, action: null, statuses: [], cooldowns: {}, anim: { clip: 'idle', t: 0, dur: 0, seq: 1 }, guarding: false, downed: false, revive: 0, bleedout: 0, dead: false, deadT: 0, ownerId: 0, setup: null, potions: 0, elite: [], boss: null, look: b.look, intent: {} as Actor['intent'], mem: {} };
}
export function createSelect(b: Extract<Backdrop, { kind: 'select' }>, d: Omit<EnvDeps, 'scene'>, stage: Stage, release: () => void): BackdropScene {
  const camera = new THREE.PerspectiveCamera(30, 1.78, 0.5, 60), actor = dummyActor(b), fig = createPreviewFigure(b.classId, b.look, d.q), view = { role: 'solo', state: { time: 0, actors: [actor], mood: { eclipse: 0, danger: 0, arena: 0 } }, map: null, localId: 1, alpha: 1, update() {}, drain: () => [], command() {}, dispose() {} } as unknown as GameSession, spot = new THREE.Group(), v = new THREE.Vector3(); let t = 0;
  stage.setClass(Classes.find(b.classId)?.color ?? '#7fb4ff'); spot.position.set(STAGE_CENTER.x, stage.top, STAGE_CENTER.z); spot.add(fig.root); stage.scene.add(spot);
  return { scene: stage.scene, camera, theme: stage.theme,
    update(dt, aspect) {
      t += dt; actor.anim.t += dt; stage.update(dt); fig.root.position.set(0, 0, 0); fig.root.rotation.y = 0.35 + Math.sin(t * 0.32) * 0.75; fig.update(actor, dt, view);
      let i = 1; while (i < LAYOUTS.length - 1 && aspect > LAYOUTS[i]!.a) i++; const p = LAYOUTS[i - 1]!, q = LAYOUTS[i]!, k = Math.min(1, Math.max(0, (aspect - p.a) / (q.a - p.a))), m = (n: 'fov' | 'dist' | 'x' | 'y') => p[n] + (q[n] - p[n]) * k, cx = STAGE_CENTER.x, cz = STAGE_CENTER.z, y = stage.top + 1.0;
      camera.fov = m('fov'); camera.aspect = aspect; const s = Math.sin(t * 0.11) * 0.09; camera.position.set(cx + Math.sin(s) * m('dist'), y + 1.0 + Math.sin(t * 0.17) * 0.05, cz + Math.cos(s) * m('dist')); camera.lookAt(cx, y, cz); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); v.set(cx, y, cz).project(camera);
      const e = camera.projectionMatrix.elements; e[8] = -(m('x') - v.x); e[9] = -(m('y') - v.y); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); stage.aim(camera);
    },
    dispose() { stage.scene.remove(spot); spot.clear(); fig.dispose(); release(); } };
}
