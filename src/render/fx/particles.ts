import * as THREE from 'three';
import type { Burst, FxCtx, Held, Range } from './types';
import { SPR } from './types';
import { RULES } from '../../sim/rules';
import { Crowd, FX_LINE, FxPool, fxMaterial, glow, isGlut, lin, type FxUniforms } from './pool';

const TAU = Math.PI * 2;
const HOT = FX_LINE.slice(FX_LINE.indexOf('vec3 fxHot'));
/** vC Farbe, Deckung · vH Glutfarbe, ihr Anteil · vK Ausblenden (-1 = ätzen), Ätzstand, Tusche, Leuchtanteil · vS Rauchfülle (-1 = kein Rauch) */
const VERT = HOT + /* glsl */`
attribute vec4 a0,a1,a2,a3,a4,a5; uniform float uFxT,uHull[96]; uniform vec2 uResolution; varying vec2 vUv; flat varying vec4 vC,vH,vK; flat varying float vS;
/* über Figuren ganz verblasste Teilchen fallen im Eckpunkt weg, statt unsichtbar Fläche zu kosten */
void main(){
 float t=uFxT-a0.w,u=t/a1.w; if(t<0.||u>=1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
 float k=max(a3.y,.05),d=exp(-k*t),e=(1.-d)/k; vec3 p=a0.xyz+a1.xyz*e; p.y-=a3.x*(t-e)/k; vec3 v=a1.xyz*d; v.y-=a3.x*e;
 if(a3.x>0.&&p.y<.07){ p.y=.07; v=vec3(0.); }
 float g=1.-(1.-u)*(1.-u),s=a2.x*mix(1.,a2.y,g)*.5; if(floor(a3.w)==2.||floor(a3.w)==3.||a3.w<1.) s*=1.-smoothstep(.55,1.,u)*.75; vec4 mv=viewMatrix*vec4(p,1.); vec2 w=(viewMatrix*vec4(v,0.)).xy; float sp=length(w); vec2 up;
 if(a3.z>0.&&sp>.08) up=w/sp; else { float an=a2.z+a2.w*e; up=vec2(-sin(an),cos(an)); }
 float L=1.+a3.z*min(1.6,sp*.2),id=floor(a3.w),seed=fract(a3.w),flip=seed>.5?-1.:1.; // nur der belegte Teil des Felds, dazu Luft für die gefilterten Kanten
 float cell=id>19.5?id-4.:id; int h=int(cell+.5)*4; float px=-6.*mv.z/(projectionMatrix[1][1]*uResolution.y*max(s,1e-4)); vec2 c=vec2(position.x<0.?max(uHull[h]-px,-1.):min(uHull[h+2]+px,1.),position.y<0.?max(uHull[h+1]-px,-1.):min(uHull[h+3]+px,1.)); c.x*=flip; float keep=step(1.5,a4.a),clear=keep>.5?1.:fxClear(mv.xy,s,t); if(clear<.004){ gl_Position=vec4(2.,2.,2.,1.); return; } mv.xy+=vec2(up.y,-up.x)*c.x*s+up*c.y*s*L;
 vec2 q=vec2(c.x*flip,c.y); vUv=(vec2(mod(cell,4.),floor(cell*.25))+q*.488+.5)*vec2(.25,1./6.);
 bool soft=id>13.5&&id<14.5,light=id<.5||abs(id-3.)<1.5; vec3 col=mix(a4.rgb,a5.rgb,smoothstep(.12,.85,u));
 vC=vec4(col,(a4.a-keep*2.)*smoothstep(0.,.035,t)*clear); vH=vec4(fxHot(col,.72)*1.3,(1.-smoothstep(.25,.8,u))*step(.45,max(col.r,max(col.g,col.b))));
 vK=vec4(soft?1.-u*u:light?1.-smoothstep(.6,1.,u):-1.,smoothstep(.5,1.,u)*1.15,1.-smoothstep(.75,1.,u)*.5,a5.a); vS=id>.5&&id<1.5?1.-smoothstep(.12,.6,u)*.8:-1.; gl_Position=fxProject(mv,.95);
}`;
/** Was nur vom Alter abhängt, rechnet der Eckpunkt; je Bildpunkt bleiben Form, Tusche und Ätzkante. */
const FRAG = FX_LINE + /* glsl */`
uniform sampler2D uAtlas; varying vec2 vUv; flat varying vec4 vC,vH,vK; flat varying float vS;
void main(){
 vec4 t=texture2D(uAtlas,vUv); if(t.a<=0.) discard; if(t.a<=0.) return; // leere Ecken der Sprites. Beides: Unter Metal läuft der Shader nach dem Verwerfen weiter (docs/befunde/opt6-p14.md)
 // Ausklang: Form wird weggeätzt statt weich ausgeblendet
 float er=vK.y,a=t.a*(vK.x>=0.?vK.x:smoothstep(er-.16,er,t.b+.02));
 if(vS>=0.) a=max(a*vS,t.a*t.g*smoothstep(er-.1,er+.06,t.b+.3)); // Rauch dünnt zur Strichzeichnung aus
 vec3 c=mix(vC.rgb,vH.rgb,t.r*vH.a);
 float ink=t.g*vK.z; c=mix(c,mix(uInk,c*.12,.35),ink); fxOut(c,a*vC.a,vK.w*(1.-ink)*(1.-t.r*.35)); }`;

const hi = (r: Range) => (typeof r === 'number' ? r : Math.max(r[0], r[1])), pick = (r: Range | undefined, d: number) => (r === undefined ? d : typeof r === 'number' ? r : r[0] + (r[1] - r[0]) * Math.random());
/** Sprites, die ohne Drehangabe aufrecht stehen */
const UPRIGHT = 1 << SPR.flame | 1 << SPR.rune | 1 << SPR.ring | 1 << SPR.bubble | 1 << SPR.bolt | 1 << SPR.shield | 1 << SPR.cure | 1 << SPR.sun | 1 << SPR.soul;

/** „Bewegung verringern“: Kampfzeichen erscheinen und vergehen am Ort, ohne Drehen, Wachsen oder weiten Flug */
export const still = (b: Burst): Burst => { const slow = (r: Range | undefined): Range | undefined => (r === undefined ? r : typeof r === 'number' ? r * 0.3 : [r[0] * 0.3, r[1] * 0.3]); return { ...b, spin: 0, grow: 1, speed: slow(b.speed), up: slow(b.up) }; };

export function createParticles(ctx: FxCtx, u: FxUniforms, time: THREE.IUniform) {
  const base = new THREE.PlaneGeometry(2, 2), q = ctx.q.particles, pool = new FxPool(ctx.scene, base, fxMaterial(u, VERT, FRAG), Math.max(700, Math.round(3000 * q)), 24, ['a0', 'a1', 'a2', 'a3', 'a4', 'a5'], 30, 64), D = pool.data, crowd = new Crowd(); /** Vorlauf der Effektzeit in diesem Bild: gemeldet wird vor dem Weiterstellen der Uhr */ let heldLead = 0;
  return { pool, reset() { crowd.clear(); }, lead(dt: number) { heldLead = dt; },
    emit(b: Burst) {
      const now = time.value as number;
      if (b.n <= 2 && (b.sprite === SPR.star || b.sprite === SPR.impact || b.sprite === SPR.crash) && hi(b.size) * Math.max(1, (b.grow ?? 1) * 0.75) > 1.25 && !crowd.take(b.sprite, b.x, b.z, now, hi(b.life), b.sprite === SPR.star ? 2 : 1)) return;
      if (b.sprite >= SPR.hew && (ctx.u.uMotion?.value ?? 1) < 1) b = still(b);
      const raw = b.n <= 3 ? b.n : b.n * q, n = Math.floor(raw) + (Math.random() < raw % 1 ? 1 : 0), c = lin(b.color), e = lin(b.color2 ?? b.color), h = glow(c, b.hdr ?? 1), add = isGlut(c) ? 0 : b.add ?? 0, r = b.r ?? 0, off = Math.random();
      for (let i = 0; i < n; i++) {
        const t0 = now + pick(b.delay, 0), life = Math.max(0.05, pick(b.life, 0.4)), o = pool.next(t0 + life);
        const ring = ((i + 0.15 + Math.random() * 0.7) / n + off) * TAU, rad = b.rim ? r : r * Math.sqrt(Math.random()), dx = Math.sin(ring), dz = Math.cos(ring);
        const yaw = b.dir === undefined ? ring : b.dir + (Math.random() * 2 - 1) * (b.spread ?? 0), sp = pick(b.speed, 0);
        const rot = b.rot !== undefined ? b.rot : b.spin === undefined ? (UPRIGHT >> b.sprite & 1 ? (Math.random() - 0.5) * 0.3 : Math.random() * TAU) : b.spin === 0 ? 0 : Math.random() * TAU;
        D[o] = b.x + dx * rad; D[o + 1] = b.y + (r && !b.rim && b.y > 0.35 ? (Math.random() - 0.5) * Math.min(r, 0.6) : 0); D[o + 2] = b.z + dz * rad; D[o + 3] = t0;
        D[o + 4] = Math.sin(yaw) * sp; D[o + 5] = pick(b.up, 0); D[o + 6] = Math.cos(yaw) * sp; D[o + 7] = life;
        D[o + 8] = pick(b.size, 0.3); D[o + 9] = b.grow ?? 1; D[o + 10] = rot; D[o + 11] = (b.spin ?? 0) * (Math.random() < 0.5 ? -1 : 1);
        D[o + 12] = (b.gravity ?? 0) * RULES.gravity; D[o + 13] = b.drag ?? 0; D[o + 14] = b.stretch ?? 0; D[o + 15] = b.sprite + Math.random() * (b.rot === undefined ? 0.98 : 0.49); /* feste Drehung: nie gespiegelt */
        D[o + 16] = c.r * h; D[o + 17] = c.g * h; D[o + 18] = c.b * h; D[o + 19] = (b.alpha ?? 1) + (b.keep ? 2 : 0); D[o + 20] = e.r * h; D[o + 21] = e.g * h; D[o + 22] = e.b * h; D[o + 23] = add;
      }
    },
    /** nur dieses Bild: Alter und Dauer sind fest, die Lage kommt jedes Bild neu */
    hold(b: Held) {
      const o = pool.hold(); if (o < 0) return; const c = lin(b.color), h = glow(c, b.hdr ?? 1), T = 0.04, vx = b.vx ?? 0, vy = b.vy ?? 0, vz = b.vz ?? 0; D[o] = b.x - vx * T; D[o + 1] = b.y - vy * T; D[o + 2] = b.z - vz * T; D[o + 3] = (time.value as number) + heldLead - T; D[o + 4] = vx; D[o + 5] = vy; D[o + 6] = vz; D[o + 7] = 1; D[o + 8] = b.size; D[o + 9] = 1; D[o + 10] = b.rot ?? 0; D[o + 11] = 0; D[o + 12] = 0; D[o + 13] = 0; D[o + 14] = b.stretch ?? 0; D[o + 15] = b.sprite + 0.2;
      D[o + 16] = D[o + 20] = c.r * h; D[o + 17] = D[o + 21] = c.g * h; D[o + 18] = D[o + 22] = c.b * h; D[o + 19] = (b.alpha ?? 1) + 2; D[o + 23] = isGlut(c) ? 0 : b.add ?? 0;
    },
    dispose() { pool.dispose(); base.dispose(); } };
}
