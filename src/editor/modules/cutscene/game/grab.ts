/** Anfassen im Bild für die Ansicht „Einfach“: Ring und Name an der gewählten Figur, Griff zum Drehen, Zielmarke für den nächsten Klick. */
import * as THREE from 'three';
import type { Kit } from '../../../game/kit';
import type { P3 } from '../../../../pack/shape/cutscenes';

/** Gewähltes, wie es gerade steht */ export interface Held { p: P3; yaw: number; /** halbe Breite */ r: number; top: number; name: string; /** dreht sich (Lampen nicht) */ turns: boolean }
const GOLD = 0xf2c766, INK = 0x17140c, N = 72, KNOB = 9;
export class Grab {
  private ring: THREE.Mesh | null = null; private edge: THREE.Mesh | null = null; private knob: THREE.Mesh | null = null; private rim: THREE.Mesh | null = null; private nose: THREE.Mesh | null = null; private goal: THREE.Mesh | null = null; private chip: HTMLElement | null = null; private held: Held | null = null; private at: THREE.Vector3 | null = null; hot = false; /** Stelle für den nächsten Klick */ target: P3 | null = null;
  constructor(private kit: Kit) {}
  private get layer() { return this.kit.view.layer('cutscene-grab'); }
  private mesh(g: THREE.BufferGeometry, color: number, order: number, opacity = 1) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true, opacity, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = order; this.layer.add(m); return m; }
  private band() { const g = new THREE.BufferGeometry(), ix: number[] = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 6), 3)); for (let i = 0; i < N; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix); return g; }
  /** Band mit fester Breite in Bildpunkten: aus der Nähe nicht plump, aus der Ferne nicht unsichtbar */
  private draw(m: THREE.Mesh, p: P3, r: number, a: number, b: number) { const g = m.geometry.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i <= N; i++) { const w = (i / N) * Math.PI * 2, x = Math.sin(w), z = Math.cos(w), px = this.kit.view.scaleAt(p[0] + x * r, p[1], p[2] + z * r); g.setXYZ(i * 2, p[0] + x * (r + a * px), p[1] + 0.02, p[2] + z * (r + a * px)); g.setXYZ(i * 2 + 1, p[0] + x * (r + b * px), p[1] + 0.02, p[2] + z * (r + b * px)); } g.needsUpdate = true; }
  show(h: Held | null, frame: HTMLElement | null) {
    this.held = h; if (!h && !this.target && !this.ring) return; if (!this.ring) { this.edge = this.mesh(this.band(), INK, 6, 0.75); this.ring = this.mesh(this.band(), GOLD, 7); const ball = new THREE.SphereGeometry(1, 20, 14); this.rim = this.mesh(ball, INK, 8, 0.85); this.knob = this.mesh(ball, GOLD, 9); this.nose = this.mesh(new THREE.ConeGeometry(1, 1.8, 20), GOLD, 9); this.goal = this.mesh(this.band(), 0x8fc7ff, 7); }
    for (const m of [this.ring, this.edge!]) m.visible = !!h; for (const m of [this.knob!, this.rim!, this.nose!]) m.visible = !!h?.turns; this.at = null;
    if (h) {
      this.draw(this.edge!, h.p, h.r, -2.6, 5.2); this.draw(this.ring, h.p, h.r, -0.8, 3.4);
      if (h.turns) { const x = Math.sin(h.yaw), z = Math.cos(h.yaw), at = this.at = new THREE.Vector3(h.p[0] + x * h.r, h.p[1] + 0.02, h.p[2] + z * h.r), px = this.kit.view.scaleAt(at.x, at.y, at.z), k = this.hot ? 1.3 : 1; at.x += x * px * KNOB; at.z += z * px * KNOB; this.knob!.position.copy(at); this.knob!.scale.setScalar(px * KNOB * k); this.rim!.position.copy(at); this.rim!.scale.setScalar(px * (KNOB * k + 2)); (this.knob!.material as THREE.MeshBasicMaterial).color.setHex(this.hot ? 0xffffff : GOLD); this.nose!.position.set(at.x + x * px * 20, at.y, at.z + z * px * 20); this.nose!.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, 0, z)); this.nose!.scale.setScalar(px * 7); }
    }
    this.goal!.visible = !!this.target; if (this.target) this.draw(this.goal!, this.target, 0.38, -2, 3); this.name(h, frame);
  }
  /** Name über dem Kopf; ragt der aus dem Bild, bleibt das Schild am Rand */
  private name(h: Held | null, frame: HTMLElement | null) {
    if (!h || !frame) { this.chip?.remove(); this.chip = null; return; } if (!this.chip) { this.chip = document.createElement('div'); this.chip.className = 'cs-chip'; this.chip.style.cssText = 'position:absolute;left:0;top:0;padding:3px 10px;border-radius:12px;background:#17140ce0;color:#f2c766;border:1px solid #f2c766;font:600 14px/1.3 system-ui,sans-serif;white-space:nowrap;pointer-events:none;will-change:transform'; frame.append(this.chip); } if (this.chip.textContent !== h.name) this.chip.textContent = h.name;
    const s = this.kit.view.project(h.p[0], h.top, h.p[2]), { w, h: hh } = this.kit.view.size, cw = this.chip.offsetWidth, ch = this.chip.offsetHeight; this.chip.style.opacity = s.visible ? '1' : '0'; this.chip.style.transform = `translate(${Math.round(Math.min(w - cw - 8, Math.max(8, s.x - cw / 2)))}px,${Math.round(Math.min(hh - ch - 8, Math.max(8, s.y - ch - 10)))}px)`;
  }
  /** Liegt der Drehgriff unter der Maus? */
  over(x: number, y: number) { if (!this.at || !this.held?.turns) return false; const s = this.kit.view.project(this.at.x, this.at.y, this.at.z); return s.visible && Math.hypot(s.x - x, s.y - y) < KNOB + 9; }
  wipe() { for (const m of [this.ring, this.edge, this.knob, this.rim, this.nose, this.goal]) if (m) { this.layer.remove(m); m.geometry.dispose(); (m.material as THREE.Material).dispose(); } this.ring = this.edge = this.knob = this.rim = this.nose = this.goal = null; this.chip?.remove(); this.chip = null; this.held = null; this.at = null; this.target = null; this.hot = false; }
}
