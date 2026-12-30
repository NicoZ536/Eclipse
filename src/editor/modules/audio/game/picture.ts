import type * as T from 'three';
import type { Kit } from '../../../game/kit';
import type { Heard } from '../game';

import { HUE as HUES } from '../colours';
interface Mark { root: T.Group; range: T.LineLoop; loud: T.Mesh; line: T.Line; tag: T.Sprite; text: string; key: string; at: { x: number; z: number } }
const MOST = 40, HEIGHT = 1.4;

/** Zeichnet laufende Quellen an ihren Ort: Kreis = Hörweite, Scheibe = Lautstärke am Hörer, Strich = Richtung zum Hörer. */
export function picture(kit: Kit, ear: () => { x: number; z: number }) {
  const { THREE } = kit, marks = new Map<string, Mark>(), circle = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 64 }, (_, i) => new THREE.Vector3(Math.sin((i / 64) * Math.PI * 2), 0, Math.cos((i / 64) * Math.PI * 2)))), disc = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2); let on = false, chosen: string | null = null;
  const label = (text: string, hue: string) => { const c = document.createElement('canvas'), g = c.getContext('2d')!, font = '600 26px "Alegreya Sans", system-ui, sans-serif'; g.font = font; const w = Math.ceil(g.measureText(text).width) + 24; c.width = w; c.height = 38; g.font = font; g.fillStyle = '#121116e0'; g.beginPath(); g.roundRect(0, 0, w, 38, 8); g.fill(); g.fillStyle = hue; g.fillText(text, 12, 27); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { t, w }; };
  const make = (h: Heard): Mark => {
    const hue = HUES[h.bus] ?? '#ffffff', line = () => new THREE.LineBasicMaterial({ color: hue, transparent: true, opacity: 0.8, depthTest: false }), root = new THREE.Group(), range = new THREE.LineLoop(circle, line()), loud = new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ color: hue, transparent: true, opacity: 0.35, depthTest: false, side: THREE.DoubleSide })), ray = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), line()), tag = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false })); root.add(range, loud, ray, tag); kit.view.layer('audio').add(root); return { root, range, loud, line: ray, tag, text: '', key: h.key, at: { x: 0, z: 0 } };
  };
  const drop = (m: Mark) => { m.root.removeFromParent(); m.line.geometry.dispose(); for (const o of [m.range, m.loud, m.line]) (o.material as T.Material).dispose(); m.tag.material.map?.dispose(); m.tag.material.dispose(); };
  const clear = () => { for (const m of marks.values()) drop(m); marks.clear(); };
  kit.view.pickers.add((ray, x, y) => { if (!on) return null; let best: { ref: string; distance: number } | null = null; for (const m of marks.values()) { const p = kit.view.project(m.at.x, HEIGHT, m.at.z), d = Math.hypot(p.x - x, p.y - y); if (p.visible && d < 26) { const distance = Math.max(0.01, ray.origin.distanceTo(m.root.position) - 3); if (!best || distance < best.distance) best = { ref: `klang:${m.key}`, distance }; } } return best; });
  return {
    /** Titel einer Quelle, setzt das Fenster */ title: (id: string) => id,
    get on() { return on; }, show(v: boolean) { on = v; if (!v) clear(); }, choose(key: string | null) { chosen = key; }, get count() { return marks.size; },
    draw(list: readonly Heard[]) {
      const seen = new Set<string>(), e = ear(); for (const h of list.filter((x) => x.at).sort((a, b) => b.loud - a.loud).slice(0, MOST)) {
        seen.add(h.key); let m = marks.get(h.key); if (!m) marks.set(h.key, (m = make(h))); m.at = h.at!; m.root.position.set(h.at!.x, 0.08, h.at!.z); m.range.scale.setScalar(Math.max(0.5, h.range)); const loud = Math.min(1, h.loud), bold = chosen === h.key; m.loud.scale.setScalar(0.35 + 1.8 * Math.sqrt(loud)); (m.range.material as T.LineBasicMaterial).opacity = bold ? 1 : h.silent ? 0.18 : 0.45; (m.loud.material as T.MeshBasicMaterial).opacity = h.silent ? 0.1 : bold ? 0.7 : 0.4;
        const p = m.line.geometry.getAttribute('position') as T.BufferAttribute; p.setXYZ(1, e.x - h.at!.x, 0, e.z - h.at!.z); p.needsUpdate = true; m.line.geometry.computeBoundingSphere(); (m.line.material as T.LineBasicMaterial).opacity = h.silent ? 0 : 0.2 + 0.8 * loud;
        const text = `${this.title(h.id)} · ${h.silent ? 'wartet' : `${Math.round(20 * Math.log10(Math.max(1e-3, h.loud)))} dB`} · ${Math.round(h.dist)} m`; if (text !== m.text) { m.text = text; m.tag.material.map?.dispose(); const { t, w } = label(text, HUES[h.bus] ?? '#fff'); m.tag.material.map = t; m.tag.material.needsUpdate = true; m.tag.userData.w = w; } const k = kit.view.scaleAt(h.at!.x, HEIGHT, h.at!.z) * 0.55; m.tag.position.set(0, HEIGHT, 0); m.tag.scale.set((m.tag.userData.w as number) * k, 38 * k, 1);
      } for (const [k, m] of marks) if (!seen.has(k)) { drop(m); marks.delete(k); }
    },
  };
}
