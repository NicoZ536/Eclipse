/** Haar bewegt sich mit der Nähe der Kamera: nah fällt es frei, fern hält es die Form, ganz fern ruht es und kostet nichts. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BoneState } from '../src/render/figures/anim/biped';
import { ChainSim, hairNear } from '../src/render/figures/anim/chains';
import { bipedRig, body } from '../src/render/figures/core/rig';

const DT = 1 / 60;
function braid(hair: boolean) {
  const rig = bipedRig(body({}));
  rig.chain('haar', 'head', [[0, 1.6, -0.14], [0, 1.45, -0.16], [0, 1.3, -0.17], [0, 1.15, -0.17]], { hair, stiff: 0.04, gravity: 6, drag: 2, collide: false });
  const state = new BoneState(rig), sim = new ChainSim(state, rig.chains, []), root = new THREE.Matrix4();
  const tip = rig.chains[0]!.first + rig.chains[0]!.count - 1, head = rig.id('head');
  /** Schritt nach rechts bis zur Stelle x; liefert, wie weit die Spitze seitlich hinter dem Kopf hängt (Modellmaß) */
  const go = (x: number) => { root.makeTranslation(x, 0, 0); for (let i = 1; i < head + 1; i++) state.follow(i); sim.step(root, DT, 1); return state.p[tip]!.x - state.p[head]!.x; };
  return { sim, go };
}
/** Anlaufen, laufen, anhalten: größter seitlicher Ausschlag */
function swing(size: number | undefined, hair = true) {
  const { sim, go } = braid(hair); let most = 0, x = 0;
  for (let i = 0; i < 150; i++) { if (size !== undefined) sim.view(size); if (i > 20 && i < 90) x += 4 * DT; most = Math.max(most, Math.abs(go(x))); }
  return most;
}

describe('Haar und Kameraabstand', () => {
  it('Nähe wächst stetig mit der Größe im Bild', () => {
    expect([hairNear(5), hairNear(18), hairNear(144), hairNear(400)]).toEqual([0, 0, 1, 1]);
    for (let size = 19, last = 0; size < 144; size++) { const near = hairNear(size); expect(near).toBeGreaterThan(last); last = near; }
    expect(hairNear(0), 'ohne Bild gilt ganz nah').toBe(1);
  });
  it('schwingt nah am stärksten, fern weniger und ganz fern gar nicht', () => {
    const near = swing(270), play = swing(40), far = swing(10);
    expect(near).toBeGreaterThan(0.03); expect(play).toBeGreaterThan(0.003); expect(play).toBeLessThan(near * 0.9); expect(far).toBeLessThan(1e-6);
  });
  it('Stoff kümmert sich nicht um den Abstand', () => { expect(swing(10, false)).toBeGreaterThan(0.03); });
  it('wacht weich auf: Fährt die Kamera heran, springt keine Strähne', () => {
    const { sim, go } = braid(true); let x = 0, last = 0, jump = 0;
    for (let i = 0; i < 240; i++) { sim.view(i < 60 ? 10 : 270); x += 4 * DT; const now = go(x); jump = Math.max(jump, Math.abs(now - last)); last = now; }
    expect(Math.abs(last)).toBeGreaterThan(0.005); expect(jump).toBeLessThan(0.03);
  });
});

describe('Haar unter einem Rückenteil', () => {
  const lid = { at: 0.2, slope: 0.2, down: 0.3 };
  /** Lauf mit Drehung, Halt und Wind: weitester Abstand eines Kettenpunkts hinter der Ebene am Brustkorb, solange er auf Höhe des Teils liegt (Modellmaß) */
  function beyond(under: boolean) {
    const rig = bipedRig(body({})), c = rig.at('chest');
    rig.chain('haar', 'head', [[0, 1.6, -0.14], [0, c[1] + 0.2, c[2] - 0.15], [0, c[1], c[2] - 0.19], [0, c[1] - 0.2, c[2] - 0.23], [0, c[1] - 0.45, c[2] - 0.27]], { hair: true, stiff: 0.028, gravity: 5, drag: 3, collide: false, radial: [0, 0, -1], ...(under ? { lid } : {}) });
    const state = new BoneState(rig), sim = new ChainSim(state, rig.chains, []), root = new THREE.Matrix4(), chain = rig.chains[0]!, head = rig.id('head'), chest = rig.id('chest'), p = new THREE.Vector3(), turn = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1); let most = -1, z = 0;
    for (let i = 0; i < 300; i++) {
      if (i > 20 && i < 200) z += 6 * DT; sim.wind = i > 200 ? 6 : 0;
      root.compose(p.set(0, 0, z), turn.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i > 100 ? Math.min(2.4, (i - 100) * 0.08) : 0), one);
      for (let b = 1; b <= head; b++) state.follow(b); sim.step(root, DT, 1);
      for (let b = 1; b < chain.count; b++) { p.copy(state.p[chain.first + b]!).sub(state.p[chest]!); if (p.y > -lid.down) most = Math.max(most, (p.y * lid.slope - p.z - lid.at) / Math.hypot(1, lid.slope)); }
    }
    return most;
  }
  it('bleibt in Lauf, Drehung und Wind darunter', () => { expect(beyond(true)).toBeLessThan(0.004); });
  it('schwänge ohne Grenze hindurch', () => { expect(beyond(false)).toBeGreaterThan(0.03); });
});
