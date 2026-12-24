/** Dinge der Unterstadt: Glocken zum Läuten und der Einstieg in einen Gang. Der Gang entsteht erst nach dem Boss und wird darum beim Laden als Muster gebaut. */
import * as THREE from 'three';
import type { RegionId } from '../../../contracts/ids';
import type { Interactable, InteractableKind } from '../../../contracts/sim';
import { damp, smoothstep } from '../../../core/math';
import { tunnelsFrom } from '../../../data/tunnels';
import type { Paint } from '../../geo/Geo';
import { box, ico, lathe, plate, rock, tube } from '../../geo/Part';
import { ExtraDefs } from '../../props';
import { iron } from '../../props/campGear';
import type { Kit, PropDef } from '../../props/kit';
import { beam, relight, timber } from '../../props/stonework';
import type { Rig, Spec } from './kinds';

const add = (name: string, build: PropDef['build']) => { ExtraDefs[name] = { n: 1, build(k, v) { build(k, v); relight(k, 2.2); } }; };
const brass = (k: Kit, o: Partial<Paint> = {}) => k.metal({ c: '#e4b658', lo: '#a47a38', edge: 1, vivid: true, glow: 0.3, ...o });
/** Aufhängung der Glocke */ const HANG = 1.86;
add('u_chime_post', (k) => {
  const W = timber(k, { c: '#b08a5e', lo: '#6a4c34' }); k.add(box(0.62, 0.16, 0.62, 0.04).move(-0.42, -0.02, 0), k.stone()); k.add(beam([-0.42, 0, 0], [-0.4, 2.3, 0], 0.17, 0.17, 2), W); k.add(beam([-0.52, 2.08, 0], [0.42, 2.12, 0], 0.15, 0.14, 4), W); k.add(beam([-0.4, 1.5, 0], [0.08, 2.05, 0], 0.09, 0.09, 6), W);
  for (const y of [0.5, 1.95]) k.add(box(0.21, 0.08, 0.21, 0.01).move(-0.41, y, 0), iron(k)); k.add(tube([[0.16, 2.05, 0], [0.16, HANG + 0.04, 0]], [0.026], 5), iron(k)); for (let i = 0; i < 3; i++) k.add(rock(0.2, 0.13, 0.17, i + 4, 1).move(-0.42 + Math.sin(i * 2.2) * 0.4, 0.02, Math.cos(i * 2.2) * 0.36), k.rock());
});
/** Ursprung = Aufhängung */
add('u_chime_bell', (k) => {
  k.add(lathe([[0.31, -0.66], [0.33, -0.63], [0.32, -0.57], [0.23, -0.44], [0.19, -0.26], [0.17, -0.12], [0.1, -0.04], [0.001, 0]], 14), brass(k)); k.add(lathe([[0.335, -0.6], [0.35, -0.565], [0.32, -0.53]], 14, 0, false), brass(k, { c: '#f0cc78' })); k.add(lathe([[0.2, -0.3], [0.215, -0.275], [0.195, -0.25]], 14, 0, false), brass(k, { c: '#f0cc78' }));
  k.add(lathe([[0.3, -0.655], [0.001, -0.6]], 12), { c: '#2a1c14', lo: '#2a1c14', noAo: true }); k.add(tube([[0, -0.3, 0], [0, -0.7, 0]], [0.02], 5), iron(k)); k.add(ico(0.065, 1).move(0, -0.73, 0), iron(k)); k.add(tube([[0, -0.76, 0], [0.02, -1.0, 0.02], [0, -1.2, 0]], [0.014], 4), { c: '#c9b182', lo: '#6e5a3a' }); k.add(ico(0.035, 0).move(0, -1.22, 0), { c: '#a4493c', lo: '#5c2620' }); // Zugseil
});
/** Einstieg: ausgehobener Schacht mit Rahmen und Leiter, oben ein Balken mit Laterne */
add('u_tunnel', (k) => {
  const W = timber(k, { c: '#8c6846' }), soil = k.rock({ c: '#8a6448', lo: '#4a3226', topAmt: 0 }); for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.283, s = 0.34 + 0.13 * Math.abs(Math.sin(i * 2.3)); if (Math.cos(a) > 0.75) continue; k.add(rock(s * 1.25, s * 0.85, s, i + 3, 1, 5).move(Math.sin(a) * 1.28, 0.02, Math.cos(a) * 1.22), i % 3 ? soil : k.rock()); }
  k.add(plate(Array.from({ length: 12 }, (_, i): [number, number] => [Math.sin((i / 12) * 6.283) * 0.98, Math.cos((i / 12) * 6.283) * 0.98]), 0.02, 0).rotX(-Math.PI / 2).move(0, 0.05, 0), { c: '#1c1216', lo: '#1c1216', noAo: true, vary: 0, edge: 0 });
  for (const s of [-1, 1]) { k.add(beam([s * 0.96, 0.05, -0.92], [s * 0.96, 0.05, 0.96], 0.16, 0.16, s + 2), W); k.add(beam([-1, 0.05, s * 0.94], [1, 0.05, s * 0.94], 0.16, 0.16, s + 5), W); k.add(beam([s * 0.86, 0, -0.98], [s * 0.8, 2.2, -0.98], 0.15, 0.15, s + 8), W); }
  k.add(beam([-1.06, 2.28, -0.98], [1.06, 2.32, -0.98], 0.18, 0.17, 3), W); for (const s of [-0.24, 0.24]) k.add(beam([s, -0.1, 0.3], [s, 1.25, 0.86], 0.07, 0.07, s + 1), W); for (let i = 0; i < 4; i++) k.add(beam([-0.26, 0.14 + i * 0.3, 0.41 + i * 0.125], [0.26, 0.14 + i * 0.3, 0.41 + i * 0.125], 0.05, 0.05, i), W);
  k.add(tube([[0, 2.24, -0.98], [0, 2.02, -0.96]], [0.018], 4), iron(k)); k.add(lathe([[0.03, 0.36], [0.14, 0.3], [0.13, 0.28]], 6).move(0, 1.68, -0.96), iron(k)); k.add(lathe([[0.13, 0], [0.13, 0.04], [0.1, 0.05]], 6).move(0, 1.68, -0.96), iron(k)); k.add(lathe([[0.085, 0.04], [0.1, 0.16], [0.08, 0.28]], 6).move(0, 1.68, -0.96), k.glow(k.t.warm, 0.95, { flicker: true }));
});
export const UNDER_KINDS: Partial<Record<InteractableKind, (r: Rig, i: Interactable) => Spec>> = {
  /** 0 = still, 1 = läutet, 2 = schwingt aus und lässt sich noch nicht wieder läuten */
  chime(r) {
    const m = r.solid({ tall: true }), g = r.solid({ tall: true }), bell = new THREE.Group(); bell.position.set(0.16, HANG, 0); r.root.add(bell); r.part('u_chime_post', 0, m); r.part('u_chime_bell', 0, g, bell); let amp = 0, ph = 0;
    return { tint: '#ffd58a', ring: 1.05, usable: (q) => q.state === 0, draw(q, dt) { amp = damp(amp, q.state === 1 ? 0.72 : 0.05 + 0.16 * q.progress, q.state === 1 ? 7 : 1.1, dt); ph += dt * 7.4; bell.rotation.set(Math.sin(ph * 0.5) * amp * 0.15, 0, Math.sin(ph) * amp); g.k.x = 0.9 + (q.state === 1 ? 0.5 : 0); } };
  },
  tunnel(r) {
    const m = r.solid({ tall: true }), ray = r.fx('rays', '#fff2cc', '#ffd58a', 2.2, 1.7, 0.1); r.part('u_tunnel', 0, m); let born = 0;
    return { tint: '#ffd58a', ring: 1.75, usable: (q) => q.state === 0, draw(q, dt) { born += dt; const a = smoothstep(born / 1.2); m.k.z = a >= 1 ? 1 : a; ray.f.k.x = a * (0.35 + 0.5 * q.progress); } };
  },
};
/** Muster für die Ladezeit, siehe `huntSamples` */
export const underSamples = (region: RegionId): Pick<Interactable, 'kind' | 'data'>[] => (tunnelsFrom(region).length ? [{ kind: 'tunnel', data: {} }] : []);
