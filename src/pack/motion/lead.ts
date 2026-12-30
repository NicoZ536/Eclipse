/**
 * Führt einen Darsteller des Schauplatzes wie eine eigene Figur: Er geht mit seinen Füßen, wohin der Film ihn schickt, und kann jede Bewegung seiner Figur.
 * Solange er geführt wird, ruht sein vorgegebenes Spiel; danach übernimmt es wieder. Ohne Weg und ohne Bewegung im Film bleibt er unberührt.
 */
import * as THREE from 'three';
import type { RiggedFigure } from '../../render/figures/figure';
import type { RoleDoc } from '../shape/cutscenes';
import type { Motion } from './clips';
import { Subject } from './subject';

/** Innenteile des Darstellers (src/render/film/puppet.ts) */
export interface Doll { root: THREE.Object3D; fig: RiggedFigure; role: { play?: unknown; scale?: number }; held: { o: THREE.Object3D; bone: number; off: THREE.Vector3; turn: THREE.Quaternion }[]; reset(): void }
const q = new THREE.Quaternion(), idle = () => {};

/** Ab wann führt der Film ihn? Mit der ersten Bewegung oder dem ersten Schritt; nie = Infinity */
export function leadFrom(d: Pick<RoleDoc, 'acts' | 'tracks' | 'walk'>): number {
  let at = Infinity; for (const a of d.acts) if (a.move) at = Math.min(at, a.at); if (!d.walk) return at; const keys = d.tracks.find((x) => x.prop === 'pos' && !x.mute)?.keys ?? []; for (let i = 0; i + 1 < keys.length; i++) { const a = keys[i]!, b = keys[i + 1]!; if (a.e !== 'step' && Math.hypot(b.v[0]! - a.v[0]!, b.v[2]! - a.v[2]!) > 0.02) { at = Math.min(at, a.t); break; } } return at;
}
export class Lead {
  readonly act: Subject; doing = -2; /** Überblendung und Lage in der Bewegung, siehe Truppe */ mix: { q: THREE.Quaternion[]; p: THREE.Vector3[]; left: number; all: number } | null = null; u = 0; private rests: RiggedFigure['rests']; private play: unknown;
  constructor(private doll: Doll, motion: Motion) { const { fig } = doll; this.rests = fig.rests; fig.root.rotation.order = 'YXZ'; this.act = new Subject(fig, {}, motion); this.hold(); }
  /** vor jedem Bild: Der Schauplatz stellt ihn weiter hin, bewegt ihn aber nicht */
  hold() { const x = this.doll as unknown as { pose?: unknown; fig: { tick?: unknown } }; x.pose = idle; x.fig.tick = idle; if (this.doll.role.play) { this.play = this.doll.role.play; this.doll.role = { ...this.doll.role, play: undefined }; } }
  size(k: number) { this.act.actor.scale = (this.doll.role.scale ?? 1) * k; }
  /** Was er trägt, bleibt in seiner Hand */
  carry() { const { fig, root, held } = this.doll; for (const h of held) { fig.boneWorld(h.bone, h.o.position, h.off.x, h.off.y, h.off.z); root.getWorldQuaternion(q); h.o.quaternion.copy(q).multiply(fig.S.q[h.bone]!).multiply(h.turn); } }
  free() { this.act.dispose(); const x = this.doll as unknown as { pose?: unknown; fig: { tick?: unknown } }; delete x.pose; delete x.fig.tick; this.doll.fig.rests = this.rests; if (this.play && !this.doll.role.play) this.doll.role = { ...this.doll.role, play: this.play }; this.doll.reset(); }
}
