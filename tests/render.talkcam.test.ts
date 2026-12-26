/** Im Gespräch fährt die Kamera an das Gegenüber heran, etwas über Augenhöhe, und danach zurück. */
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { GameSession } from '../src/contracts/app';
import type { Actor, DialogSpec } from '../src/contracts/sim';
import { CameraRig } from '../src/render/camera';
import { clearOf, closeUp } from '../src/render/closeup';
import { HOLD, faceFor, hear, hush, talk } from '../src/render/talkcam';
import { angleDiff } from '../src/core/math';
import { run, world } from './helpers';

const SIZES = [[1280, 720], [852, 393], [393, 852], [768, 1024]] as const;
const spec = (who?: string): DialogSpec => ({ id: 'd1', title: 'Reesa', text: 'Willkommen.', kind: 'talk', options: [], ...(who ? { who } : {}) });
function scene(w: number, h: number, angle = 0) {
  const { w: sim, p } = world({ region: 'hub' }); run(sim, 0.1); const i = sim.state.interactables.find((q) => q.data.npc === 'veyra')!, rig = new CameraRig(), s = { state: sim.state, map: sim.map, localId: p.id, alpha: 1 } as unknown as GameSession;
  p.x = p.px = i.x + Math.sin(angle) * 1.5; p.z = p.pz = i.z + Math.cos(angle) * 1.5; rig.resize(w, h); rig.snap(p.x, p.z); rig.update(s, 1 / 60);
  return { rig, sim, p, i, s, say: (who?: string) => hear({ type: 'dialog', playerId: p.id, dialog: spec(who) }, p.id), end: () => hear({ type: 'dialogClose', playerId: p.id, id: 'd1' }, p.id), /** Das Gegenüber meldet jedes Bild, ob sein feinstes Netz steht (sonst tut das die Umgebung) */ go: (sec: number, ready = true) => { for (let n = 0; n < sec * 60; n++) { talk.ready = ready; rig.update(s, 1 / 60); } } };
}
afterEach(() => { hush(); closeUp.k = closeUp.talk = 0; });

describe('Gesprächskamera', () => {
  it.each(SIZES)('zeigt bei %i x %i das Gesicht groß in der oberen Bildhälfte und fährt danach zurück', (w, h) => {
    const { rig, i, go, say, end } = scene(w, h); go(1); const from = rig.cam.position.clone(), fov = rig.cam.fov; say('veyra'); let last = from.clone(), jump = 0;
    for (let n = 0; n < 120; n++) { go(1 / 60); jump = Math.max(jump, last.distanceTo(rig.cam.position)); last = rig.cam.position.clone(); } expect(jump, 'ohne Ruck').toBeLessThan(0.9);
    const at = rig.cam.position; expect(Math.hypot(at.x - i.x, at.z - i.z)).toBeLessThan(3); expect(at.y, 'etwas über Augenhöhe').toBeGreaterThan(1.65); expect(at.y).toBeLessThan(2.4);
    const eyes = new THREE.Vector3(i.x, 1.6, i.z).project(rig.cam); expect(Math.abs(eyes.x)).toBeLessThan(0.1); expect(eyes.y).toBeGreaterThan(0.3); expect(eyes.y).toBeLessThan(0.75); expect(closeUp.talk).toBe(1);
    end(); go(3); expect(closeUp.k).toBe(0); expect(rig.cam.position.distanceTo(from)).toBeLessThan(0.05); expect(rig.cam.fov).toBeCloseTo(fov, 3);
  });
  it('fährt erst los, wenn das feinste Netz steht, wartet aber nicht ewig', () => {
    const { rig, go, say, end } = scene(1280, 720); go(1, false); const home = rig.cam.position.clone(), way = () => rig.cam.position.distanceTo(home);
    say('veyra'); go(0.5, false); expect(way(), 'steht noch').toBeLessThan(0.01); expect(talk.k, 'meldet das Gespräch schon').toBeGreaterThan(0);
    go(0.5); expect(way(), 'fährt, sobald es da ist').toBeGreaterThan(1); end(); go(3);
    say('veyra'); go(HOLD - 0.1, false); expect(way()).toBeLessThan(0.01); go(1.5, false); expect(way(), 'fährt auch ohne').toBeGreaterThan(5);
    end(); go(3); say('veyra'); go(0.3, false); end(); go(0.1, false); expect(talk.k, 'abgebrochen, ehe es losging').toBe(0); expect(way()).toBeLessThan(0.01);
  });
  it('sieht am Helden vorbei, egal von wo er jemanden anspricht, und sein Gegenüber wendet sich ihm zu', () => {
    for (let a = 0; a < 6.2; a += 0.5) {
      const { p, i, s, go, say, rig } = scene(1280, 720, a); say('veyra'); go(2); const x = p.x - i.x, z = p.z - i.z, ahead = x * closeUp.dx + z * closeUp.dz, off = Math.abs(x * closeUp.dz - z * closeUp.dx);
      expect(ahead < 0.3 || off > 0.6, `Held bei ${a.toFixed(1)}`).toBe(true); expect(clearOf(p)).toBe(1); const face = faceFor(i, s)!; expect(Math.abs(angleDiff(face, Math.atan2(rig.cam.position.x - i.x, rig.cam.position.z - i.z)))).toBeLessThan(0.5); hush();
    }
  });
  it('bleibt zwischen zwei Sätzen beim Gegenüber und bei Erzähler, fremdem Gespräch und Abwesenden, wo sie ist', () => {
    const { rig, sim, p, go, say, end } = scene(1280, 720); say('veyra'); go(2); const near = rig.cam.position.clone(); end(); say('veyra'); go(0.1); expect(rig.cam.position.distanceTo(near)).toBeLessThan(0.01); end(); go(3); const home = rig.cam.position.clone();
    say(); go(1); expect(rig.cam.position.distanceTo(home)).toBeLessThan(0.01); say('niemand'); go(1); expect(rig.cam.position.distanceTo(home)).toBeLessThan(0.01);
    hear({ type: 'dialog', playerId: p.id + 1, dialog: spec('veyra') }, p.id); expect(talk.who).toBe('niemand'); expect(sim.state.interactables.length).toBeGreaterThan(0);
  });
  it('zu mehreren hält die Welt nicht an: Wer beim Reden getroffen wird oder fällt, sieht wieder sich selbst', () => {
    const { rig, p, s, go, say } = scene(1280, 720), home = rig.cam.position.clone(), hit = { type: 'hit', srcId: 99, dstId: p.id, amount: 5, element: 'physical', dot: false } as unknown as Parameters<typeof hear>[0]; say('veyra'); go(2); expect(closeUp.talk).toBe(1); hear(hit, p.id); go(2); expect(closeUp.talk, 'allein ruht die Welt').toBe(1);
    (s as { role?: string }).role = 'client'; hear({ ...hit, dstId: 7 } as typeof hit, p.id); go(1); expect(closeUp.talk, 'der Kampf des anderen stört nicht').toBe(0); talk.hurt = 0; go(2); expect(closeUp.talk).toBe(1); hear({ ...hit, dstId: 7 } as typeof hit, p.id); go(1); expect(closeUp.talk).toBe(1); hear(hit, p.id); go(3); expect(closeUp.talk).toBe(0); expect(rig.cam.position.distanceTo(home)).toBeLessThan(0.05); talk.hurt = 0; go(2); p.downed = true; go(3); expect(closeUp.talk).toBe(0);
  });
  it('findet auch, wer mit geliehener Stimme spricht: Der Name über dem Gespräch zählt zuerst', () => {
    const { p, i, go } = scene(852, 393); i.data = { ...i.data, npc: 'berta' }; go(1);
    hear({ type: 'dialog', playerId: p.id, dialog: { ...spec('maera'), speaker: 'Berta' } }, p.id); go(2); expect(talk.with?.id).toBe(i.id); expect(closeUp.talk).toBe(1);
  });
  it('findet auch Begleiter und blendet aus, wer vor ihnen steht', () => {
    const { p, s, sim, go, say } = scene(1280, 720); const mate = { ...p, id: 77, kind: 'companion', defId: 'c_healer', facing: 0.8, x: p.x + 1.2, z: p.z, px: p.x + 1.2, pz: p.z } as unknown as Actor; sim.state.actors.push(mate); say('c_healer'); go(2);
    expect(talk.actor).toBe(77); expect(closeUp.talk).toBe(1); expect(clearOf(mate)).toBe(1); expect(clearOf({ ...mate, id: 78, x: mate.x + closeUp.dx, z: mate.z + closeUp.dz } as Actor)).toBe(0); expect(s.localId).toBe(p.id);
  });
});
