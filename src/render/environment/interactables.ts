import * as THREE from 'three';
import type { Actor, Interactable, LightPlacement } from '../../contracts/sim';
import { damp } from '../../core/math';
import { ENGRAVE_GLSL, engraveUniforms } from '../style/engraving';
import { createView, resourceOf, type View } from './objects/kinds';
import { createMaterials } from './objects/materials';
import type { EnvCtx, EnvModule } from './types';
import { finishSteps, type Steps } from '../figures/core/tables';

const RANGE = 40, HINT = 7, RINGS = 8;
/** Bodenring jedes nutzbaren Objekts: Koronagold. Rot am Boden gehört allein den gegnerischen Angriffen. */
const RING = new THREE.Color('#ffd58a');
/** Grundlicht je Art für die Lichtkarte: Höhe, Farbe, Stärke, Reichweite, Flackern */
const LIGHT: Partial<Record<Interactable['kind'], [number, string, number, number, number]>> = { campfire: [0.9, 'warm', 24, 12, 0.5], shrine: [1.6, '#7cc6ff', 6, 7, 0.08], cursed_shrine: [1.5, '#b04bff', 9, 7, 0.25], blood_altar: [1.2, 'warm', 4, 5, 0.35], exit_portal: [2, '#a884ff', 16, 10, 0.15], merchant: [1.8, 'warm', 12, 8, 0.15], lost_soul: [1.2, '#5fe8d8', 7, 6, 0.1], lore: [1.2, '#ffb648', 2, 4, 0.05] };
const RES_LIGHT: Record<string, string> = { moonwood: '#8fdcff', valtherite: '#a85bff', tidepearl: '#5ff0d0', emberglass: '#ff7a24', voidcore: '#b04bff' };

/** Bodenring als gestochener Strahlenkranz: Doppellinie, wandernde Marken, kurze Striche nach innen */
function hintRings(ctx: EnvCtx) {
  const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), tint = new THREE.InstancedBufferAttribute(new Float32Array(RINGS * 4), 4); tint.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aTint', tint);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { uTime: ctx.u.uTime, uLinePx: engraveUniforms.uLinePx }, vertexShader: 'attribute vec4 aTint; varying vec4 vT; varying vec2 vQ; varying float vR; void main(){ vQ=position.xz; vT=aTint; vR=length(instanceMatrix[0].xyz); gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec4 vT; varying vec2 vQ; varying float vR; uniform float uTime,uLinePx; ${ENGRAVE_GLSL}
void main(){ float r=length(vQ)*vR,a=atan(vQ.y,vQ.x),e=vR-.06; float fw=fwidth(r)+.002; float pulse=.5+.5*sin(uTime*2.4); float l=1.-smoothstep(.016,.016+fw,abs(r-e+.05)); float seg=step(.16,abs(fract(a*.95493+uTime*.06)-.5)*2.); l*=seg; l=max(l,(1.-smoothstep(.009,.009+fw,abs(r-e+.15)))*.8);
 float n=floor(vR*22.),u=fract(a*n/6.2831853+.5)-.5,len=.1+.16*step(.5,fract(floor(a*n/6.2831853+.5)*.5))+.06*pulse; float w=.2*(1.-clamp((e-.2-r)/len,0.,1.)); float t=(1.-smoothstep(w-.08,w+.08,abs(u)))*step(e-.2-len,r)*step(r,e-.2); l=max(l,t*.85); float al=l*vT.a*(.75+.25*pulse); if(al<.01) discard; gl_FragColor=vec4(vT.rgb*1.25+.12,al);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
  const mesh = new THREE.InstancedMesh(g, m, RINGS); mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.count = 0; const M = new THREE.Matrix4(); ctx.root.add(mesh);
  return { begin() { mesh.count = 0; }, add(x: number, y: number, z: number, r: number, c: THREE.Color, a: number) { const n = mesh.count; if (n >= RINGS) return; mesh.setMatrixAt(n, M.makeScale(r, 1, r).setPosition(x, y, z)); tint.setXYZW(n, c.r, c.g, c.b, a); mesh.count = n + 1; }, end() { if ((mesh.visible = mesh.count > 0)) mesh.instanceMatrix.needsUpdate = tint.needsUpdate = true; }, dispose() { mesh.dispose(); g.dispose(); m.dispose(); } };
}
/** Zeichnet alle Interaktionsobjekte des Zustands; Liste darf sich jederzeit ändern (Zuordnung über id). */
export const createInteractables = (ctx: EnvCtx, ahead?: boolean): EnvModule => finishSteps(interactableSteps(ctx, ahead));
export function* interactableSteps(ctx: EnvCtx, ahead = ctx.map.regionId !== 'hub'): Steps<EnvModule> {
  const M = createMaterials(ctx), rings = hintRings(ctx), views = new Map<number, { v: View | null; kind: string; stamp: number }>(), group = new THREE.Group(); let t = 0, stamp = 0; ctx.root.add(group, M.warm);
  for (const i of ctx.map.interactables) { const l = LIGHT[i.kind], res = i.kind === 'resource' ? RES_LIGHT[resourceOf(i, ctx.theme.id)] : undefined, p: LightPlacement | null = l ? { x: i.x, z: i.z, y: l[0], color: l[1] === 'warm' ? ctx.theme.warm : l[1], intensity: l[2], range: l[3], flicker: l[4] } : res ? { x: i.x, z: i.z, y: 0.8, color: res, intensity: 4, range: 6, flicker: 0.06 } : null; if (p && !ctx.map.lights.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 1.5)) ctx.light(p); }
  // Jede Art einmal beim Laden bauen, statt beim ersten Näherkommen das Bild anzuhalten: alles auf der Karte (Kennungen vergibt die Welt der Reihe nach ab 1, sie bestimmen die Spielart) und was die Regie später hinstellt.
  // Die Muster stehen bis zum ersten echten Bild da, damit auch ihre Programme gezeichnet sind. Die Zuflucht steht ohnehin vom ersten Bild an im Blick.
  const caged = ctx.map.interactables.some((i) => i.kind === 'quest' && i.data.look === 'cage') ? [0, 1, 2].map((n) => ({ kind: 'npc' as const, data: { npc: 'woodcutter', n } })) : [];
  const later = ([['exit_portal', {}], ['chest', { tier: 1 }], ['chest', { tier: 2 }], ['chest', { tier: 3 }], ['chest', { tier: 4 }]] as const).map(([kind, data]) => ({ kind, data })), blank = { x: 0, z: 0, rot: 0, radius: 1, state: 0, prompt: '', hold: 0, roomId: -1, progress: 0 };
  let samples: View[] = [], n = 0; if (ahead) for (const i of [...ctx.map.interactables, ...later, ...caged]) { const v = createView(ctx, M, { ...blank, ...i, id: ++n } as Interactable); if (v) samples.push(v); yield; } for (const v of samples) group.add(v.root);
  const clear = () => { for (const v of samples) { group.remove(v.root); v.dispose(); } samples = []; };
  return {
    update(dt, f, s, cam) {
      if (!s) return; if (samples.length) clear(); t += dt; stamp++; rings.begin(); let live = 0; const hero = ctx.u.uHero.value;
      for (const i of s.state.interactables) {
        let e = views.get(i.id); if (e && e.kind !== i.kind) { if (e.v) { group.remove(e.v.root); e.v.dispose(); } views.delete(i.id); e = undefined; }
        const d = Math.sqrt((i.x - f.x) ** 2 + (i.z - f.z) ** 2); if (!e) { if (d > RANGE) continue; e = { v: createView(ctx, M, i), kind: i.kind, stamp }; views.set(i.id, e); if (e.v) group.add(e.v.root); }
        e.stamp = stamp; live++; const v = e.v; if (!v) continue; v.root.visible = d < RANGE; if (d >= RANGE) continue;
        const h = Math.sqrt((i.x - hero.x) ** 2 + (i.z - hero.z) ** 2), want = i.data?.call ? 1 /* hierher mit der Last: von Weitem zu sehen */ : v.usable(i) && h < HINT ? Math.min(1, (HINT - h) / 1.5) : 0; v.near = damp(v.near, want, 5, dt); if (v.near < 0.005) v.near = 0; const by = i.data?.by && i.state === 1 ? s.state.actors.find((o) => o.id === i.data.by) : undefined; if (by) carry(v.root, by, s.alpha); else { v.root.position.x = i.x; v.root.position.z = i.z; } if (by || v.up) { const g = (v.up = Math.min(1, Math.max(0, (v.up ?? 0) + (by ? dt : -dt) / HOLD.time))), e = g * g * (3 - 2 * g); v.root.position.y = ctx.field.heightAt(v.root.position.x, v.root.position.z) - 0.02 + e * HOLD.up; v.root.scale.setScalar(1 - (1 - HOLD.size) * e); } v.draw(i, dt, t, s, cam);
        if (v.ring && v.near > 0) rings.add(i.x, v.root.position.y + 0.075, i.z, v.ring * (0.86 + 0.14 * v.near), v.hue ?? RING, v.near);
      }
      rings.end(); if (live < views.size) for (const [id, e] of views) if (e.stamp !== stamp && !s.state.interactables.some((i) => i.id === id)) { if (e.v) { group.remove(e.v.root); e.v.dispose(); } views.delete(id); }
    },
    dispose() { clear(); for (const e of views.values()) e.v?.dispose(); views.clear(); M.dispose(); rings.dispose(); ctx.root.remove(group, M.warm); },
  };
}
/** Getragenes liegt vor der Brust in beiden Händen (Haltung `load` in figures/anim/folk.ts), auf den Zwischenpositionen der Figur: Sonst ruckelt es bei Mitspielern hinterher. */
function carry(root: THREE.Object3D, a: Actor, k: number) { const f = a.pf + Math.atan2(Math.sin(a.facing - a.pf), Math.cos(a.facing - a.pf)) * k; root.position.x = a.px + (a.x - a.px) * k + Math.sin(f) * HOLD.ahead; root.position.z = a.pz + (a.z - a.pz) * k + Math.cos(f) * HOLD.ahead; root.rotation.y = f; }
/** Lage der Last: Abstand vor dem Leib, Höhe über dem Boden (m), Größe; so lange dauert Aufheben und Absetzen (s) */
const HOLD = { ahead: 0.6, up: 0.8, size: 0.66, time: 0.3 };
