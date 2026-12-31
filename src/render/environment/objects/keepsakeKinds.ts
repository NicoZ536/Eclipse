/** Das Holzschild neben den Katern: Modell aus Holz, davor die Abzüge und die gemalte Schrift aus einem gemeinsamen Bild (public/andenken/schild.webp). */
import * as THREE from 'three';
import type { Interactable, InteractableKind } from '../../../contracts/sim';
import { FACE, PRINTS, SIGN } from '../../../data/keepsake';
import { closeUp } from '../../closeup';
import { uploadEarly } from '../../core/uploads';
import { DISTANCE_ONLY, WRITES_DEPTH } from '../../core/viewDepth';
import type { Rig, Spec } from './kinds';
import { FRONT } from './keepsakeModels';

const FILE = `${import.meta.env?.BASE_URL ?? './'}andenken/schild.webp`;
/** Grundfläche mit Schrift und Schatten, davor jeder Abzug als leicht gewölbtes Blatt. Alle lesen ihr Bild an ihrem eigenen Ort: Von vorn liegt darum alles genau aufeinander. */
export function sheets(): THREE.BufferGeometry {
  const at: number[] = [], uv: number[] = [], idx: number[] = [], lit: number[] = [], vert = (x: number, y: number, z: number, l = 1) => { at.push(x, y + SIGN.mid, z); uv.push(x / FACE.w + 0.5, y / FACE.h + 0.5); lit.push(l); };
  const w = FACE.w / 2, h = FACE.h / 2; for (const [x, y] of [[-w, -h], [w, -h], [w, h], [-w, h]] as const) vert(x, y, FRONT + 0.003); idx.push(0, 1, 2, 0, 2, 3); const nx = 4, ny = 8;
  for (const p of PRINTS) { const o = at.length / 3, c = Math.cos(p.turn), s = Math.sin(p.turn), pad = 0.004;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx - 0.5, v = 0.5 - j / ny, x = u * (p.w + pad), y = v * (p.h + pad), low = Math.max(0, 0.25 - v) / 0.75, bend = p.curl * low * low * (1 + 0.7 * u * Math.sign(p.turn)); vert(p.x + x * c - y * s, p.y + x * s + y * c, FRONT + 0.006 + bend, 1 - 0.16 * low * low * (p.curl / 0.019)); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = o + j * (nx + 1) + i; idx.push(a, a + nx + 1, a + nx + 2, a, a + nx + 2, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aLit', new THREE.Float32BufferAttribute(lit, 1)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}
/** Eigener Stoff ohne Stichlinien: Fotos bleiben Fotos. `uLit` = Helligkeit samt Farbe des Feuerscheins, am Bildschirm so hell wie auf dem Papier */
const VERT = 'attribute float aLit; varying vec2 vQ; varying float vL; void main(){ vQ=uv; vL=aLit; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
/** Bildpunkt lesen, Leeres auslassen */ const HEAD = `varying vec2 vQ; varying float vL; uniform sampler2D tex; uniform vec3 uLit; /* abgenommener Abzug samt Schatten: Mitte, halbe Größe, Drehung */ uniform vec4 uGone; uniform float uTurn; void main(){ if(uGone.z>0.){ vec2 d=(vQ-.5)*vec2(${FACE.w.toFixed(3)},${FACE.h.toFixed(3)})-uGone.xy; float s=sin(uTurn),k=cos(uTurn); d=abs(vec2(d.x*k+d.y*s,d.y*k-d.x*s)); if(d.x<uGone.z&&d.y<uGone.w) discard; } vec4 c=texture2D(tex,vQ); if(c.a<.02) discard;`;
const FRAG = `${HEAD} gl_FragColor=vec4(c.rgb*uLit*vL,c.a); }`;
/** Im Hof liegt Nacht auf den Bildern, beim Lesen sind sie gut zu sehen */ const FAR = new THREE.Color(0.62, 0.54, 0.5), NEAR = new THREE.Color(1.08, 1.05, 1);

export const KEEPSAKE_KINDS: Partial<Record<InteractableKind, (r: Rig, i: Interactable) => Spec>> = {
  keepsake(r) {
    const stand = new THREE.Group(); stand.rotation.x = -SIGN.lean; stand.scale.setScalar(SIGN.size); r.root.add(stand); r.part('keepsake', 0, r.solid(), stand);
    const tex = new THREE.Texture(); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const lit = FAR.clone(), gap = new THREE.Vector4(), turn = { value: 0 }, geo = sheets(), mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { tex: { value: tex }, uLit: { value: lit }, uGone: { value: gap }, uTurn: turn }, transparent: true, depthWrite: true }), face = new THREE.Mesh(geo, mat); face.visible = false; face.renderOrder = 1; stand.add(face);
    // Die Fotos mischen, ihr Alpha ist Deckung: Die Entfernung für die Kontur der Blätter trägt ein zweiter Zug nach (core/viewDepth.ts)
    const far = new THREE.ShaderMaterial({ ...DISTANCE_ONLY, defines: { ...WRITES_DEPTH }, vertexShader: VERT, fragmentShader: `${HEAD} gl_FragColor=vec4(0.,0.,0.,1.); }`, uniforms: mat.uniforms }), trace = new THREE.Mesh(geo, far); trace.renderOrder = 2; face.add(trace);
    // Das Bild kommt nach und nach dazu; scheitert es am Netz, versucht es das nächste Lesen noch einmal
    let busy = false, gone = false; const load = () => { if (busy || face.visible || typeof Image === 'undefined') return; busy = true; const img = new Image(); img.src = FILE; img.decode().then(() => { if (gone) return; tex.image = img; tex.needsUpdate = true; /* 10 MB samt Verkleinerungen: vor dem Bild hinüber, nicht mitten in den Durchgang */ uploadEarly((gl) => { if (gone) return; gl.initTexture(tex); face.visible = true; }); }, () => { busy = false; }); }; load();
    return { tint: '#ffe2a8', ring: 0, usable: () => false, dispose() { gone = true; geo.dispose(); mat.dispose(); far.dispose(); tex.dispose(); }, draw(q, _dt, t) {
      if (!face.visible && (q.data.read as number[] | undefined)?.length) load(); const off = PRINTS[closeUp.print]; if (off) { gap.set(off.x, off.y, off.w / 2 + 0.02, off.h / 2 + 0.02); turn.value = off.turn; } else gap.set(0, 0, 0, 0); const k = closeUp.read, fire = 1 + (1 - k) * 0.05 * Math.sin(t * 7.3) * Math.sin(t * 3.1); lit.copy(FAR).lerp(NEAR, k).multiplyScalar(fire / r.ctx.theme.exposure);
    } };
  },
};
