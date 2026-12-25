/** Herzen über dem Kater, der gerade gestreichelt wird: von Hand gemalt wie das auf dem Holzschild, steigen sie langsam auf und verblassen. */
import * as THREE from 'three';
import type { Interactable } from '../../contracts/sim';
import { closeUp } from '../closeup';
import { InstMesh } from './zonesGl';
import type { FxKit, FxModule } from './types';

/** höchstens so viele zugleich; s bis zum ersten, dann zwischen zweien */ const MAX = 24, FIRST = 0.45, EVERY = [0.5, 0.68, 0.42, 0.6] as const;
/** Rot des gemalten Herzens und zwei hellere Töne */ const REDS = ['#d2323c', '#e25562', '#ec8490'].map((c) => new THREE.Color(c));
/** Höhe über dem Boden, in der sie entstehen: über dem Kopf, im Liegen tiefer */ const HIGH = 0.66, LOW = 0.46, /** in der Nahaufnahme so weit vor dem Kater, m: Der Held daneben verdeckt sie sonst */ FRONT = 0.16, FLAT = new Set(['loaf', 'curl', 'side', 'belly', 'sphinx']);
interface Heart { x: number; y: number; z: number; t: number; life: number; size: number; up: number; seed: number; tone: number }
/** Wie groß und wie deckend ein Herz nach `t` von `life` s ist: Es springt auf, schwebt und verblasst */
export function heartAt(t: number, life: number): { size: number; alpha: number } {
  const u = Math.min(1, t / 0.32), pop = u < 1 ? 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2 : 1; return { size: Math.max(0, pop), alpha: Math.min(1, t / 0.12) * Math.min(1, Math.max(0, (life - t) / (life * 0.38))) };
}

// Das Blatt steht immer zur Kamera. aStyle: Neigung, Startwert
const VERT = /* glsl */`
attribute vec4 aPos,aCol,aStyle; varying vec2 vP; varying vec4 vCol; varying float vSeed;
void main(){ vP=position.xy*1.3; vCol=aCol; vSeed=aStyle.y; float c=cos(aStyle.x),s=sin(aStyle.x); vec4 v=viewMatrix*vec4(aPos.xyz,1.); v.xy+=mat2(c,s,-s,c)*vP*aPos.w; gl_Position=projectionMatrix*v; }`;
const FRAG = /* glsl */`
varying vec2 vP; varying vec4 vCol; varying float vSeed; uniform vec3 uInk;
float dd(vec2 v){ return dot(v,v); }
float heart(vec2 p){ p.x=abs(p.x); if(p.y+p.x>1.) return sqrt(dd(p-vec2(.25,.75)))-.35355; return sqrt(min(dd(p-vec2(0.,1.)),dd(p-.5*max(p.x+p.y,0.))))*sign(p.x-p.y); }
void main(){
 vec2 p=vP; p+=.022*vec2(sin(p.y*9.+vSeed),sin(p.x*8.+vSeed*1.7)); float d=heart(p*.62+vec2(0.,.55)),aa=max(fwidth(d),.002)*1.2;
 float shape=1.-smoothstep(.045-aa,.045+aa,d),fill=1.-smoothstep(-.02-aa,-.02+aa,d); if(shape*vCol.a<.01) discard;
 float shade=smoothstep(.15,-.75,p.x*-.55+p.y),line=smoothstep(.35,.62,abs(fract((p.x+p.y)*4.6+vSeed)-.5)*2.)*shade;
 vec3 c=vCol.rgb*(1.-.22*shade); c=mix(c,c*.62,line*.55);
 vec2 g=p-vec2(-.42,.4); g=mat2(.8,.6,-.6,.8)*g; float lamp=1.-smoothstep(.0,.05,length(vec2(max(abs(g.y)-.13,0.),g.x))-.055); c=mix(c,vec3(1.,.9,.86),lamp*.75);
 gl_FragColor=vec4(mix(uInk,c,fill),shape*vCol.a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

export function createHearts(k: FxKit): FxModule & { /** wie viele gerade schweben */ readonly count: number } {
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uInk: { value: new THREE.Color('#2a0c18') } }, transparent: true, depthWrite: false }), mesh = new InstMesh(k.ctx.scene, new THREE.PlaneGeometry(2, 2), mat, MAX, ['aPos', 'aCol', 'aStyle'], 9), D = mesh.data;
  const all: Heart[] = [], due = new Map<number, number>(); let n = 0;
  const rise = (i: Interactable) => { const a = n * 2.4, r = 0.03 + 0.045 * (n % 3); all.push({ x: i.x + Math.sin(a) * r + closeUp.dx * closeUp.k * FRONT, y: FLAT.has(String(i.data.pose)) ? LOW : HIGH, z: i.z + Math.cos(a) * r + closeUp.dz * closeUp.k * FRONT, t: 0, life: 1.9 + 0.25 * (n % 4), size: 0.062 + 0.014 * ((n * 2) % 3), up: 0.3 + 0.05 * (n % 3), seed: n * 1.9, tone: n % 3 }); n++; };
  return {
    get count() { return all.length; },
    update(dt, s) {
      if (s?.map?.regionId === 'hub') for (const i of s.state.interactables) { if (i.kind !== 'cat' || !i.data.cat) continue; if (!i.data.pat?.length) { due.delete(i.id); continue; }
        let left = (due.get(i.id) ?? FIRST) - dt; if (left <= 0) { if (all.length < MAX) rise(i); left += EVERY[n % EVERY.length]!; } due.set(i.id, Math.max(left, 0)); }
      mesh.begin(); for (let j = all.length - 1; j >= 0; j--) { const h = all[j]!; h.t += dt; if (h.t >= h.life) { all.splice(j, 1); continue; }
        const { size, alpha } = heartAt(h.t, h.life), o = mesh.push(), c = REDS[h.tone]!, sway = Math.sin(h.t * 2.3 + h.seed); if (o < 0) break;
        D[o] = h.x + sway * 0.03; D[o + 1] = k.ctx.heightAt(h.x, h.z) + h.y + h.up * h.t; D[o + 2] = h.z - sway * 0.03; D[o + 3] = h.size * size; D[o + 4] = c.r; D[o + 5] = c.g; D[o + 6] = c.b; D[o + 7] = alpha; D[o + 8] = sway * 0.22; D[o + 9] = h.seed; D[o + 10] = D[o + 11] = 0; }
      mesh.end();
    },
    reset() { all.length = 0; due.clear(); mesh.begin(); mesh.end(); }, dispose() { mesh.dispose(); },
  };
}
