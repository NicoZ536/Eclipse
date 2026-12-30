import type { Ctx } from '../core/module';

/** Zeichnet um jedes gewählte Objekt einen Ring am Boden und eine Box; das führende in Gold. */
export function highlight(ctx: Ctx): void {
  const { game, scene, selection } = ctx; let drawn = '';
  game.on('frame', () => {
    const k = game.kit; if (!k) return; const g = k.view.layer('selection'); g.visible = game.mode === 'edit'; if (!g.visible) return;
    const l = selection.all.slice(-60).flatMap((ref) => { const b = scene.source(ref)?.bounds?.(ref); return b ? [{ ref, ...b }] : []; }), key = l.map((b) => b.ref).join() + selection.main;
    if (key !== drawn || g.children.length !== l.length) { drawn = key; k.view.clear('selection'); const { THREE } = k; for (const b of l) { const m = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: b.ref === selection.main ? 0xf2c766 : 0x9ec7ff, depthTest: false, transparent: true, opacity: 0.95 })); g.add(m); } }
    l.forEach((b, i) => { const m = g.children[i]!, r = b.radius, s = b.size; m.position.set(b.center.x, b.center.y, b.center.z); m.rotation.y = ((b.yaw ?? 0) * Math.PI) / 180; if (s) m.scale.set(s.x + 0.08, s.y + 0.08, s.z + 0.08); else m.scale.set(r * 1.5, r * 2, r * 1.5); });
  });
  game.bus.on('gone', () => { drawn = ''; });
}
