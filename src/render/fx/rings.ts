import * as THREE from 'three';
import { lerp } from '../../core/math';
import { EliteMods } from '../../sim/registry';
import type { LobbyPlayer } from '../../contracts/app';
import type { Actor } from '../../contracts/sim';
import type { FxKit, FxModule } from './types';

/** Farben der Mitspieler nach ihrem Platz im Raum, dieselben wie in der Anzeige (ui/core/party.ts): einer allein bleibt Seelentürkis */
export const MATE_COLORS = ['#44e6cf', '#9dbdf0', '#cda4f4'] as const;
type Seats = readonly Pick<LobbyPlayer, 'classId' | 'local' | 'slot'>[];
/** Fester Platz im Raum (jede Klasse gibt es dort einmal); ohne Angabe die Akteur-ID. In der Zuflucht nimmt ein Rückkehrer den freien Platz ein, seine ID aber ist die höchste. */
const rank = (a: Actor, seats: Seats) => { for (const p of seats) if (!p.local && p.classId === a.defId) return p.slot ?? 100 + a.id; return 100 + a.id; };
/** Stelle eines Mitspielers unter allen außer dem eigenen Helden, wie in readParty() der Anzeige */
export function mateIndex(actors: readonly Actor[], own: number, mate: Actor, seats: Seats = []): number { const r = rank(mate, seats); let n = 0; for (const a of actors) if (a.kind === 'player' && a.id !== own && a !== mate && rank(a, seats) < r) n++; return n; }
const MATES = MATE_COLORS.map((c) => new THREE.Color(c));
const MAX = 64, GOLD = new THREE.Color('#ffd58a'), TEAL = new THREE.Color('#44e6cf'), RED = new THREE.Color('#ff2f14'), VIOLET = new THREE.Color('#b04bff');
const VERT = /* glsl */`
attribute vec4 aPos,aCol; attribute vec2 aStyle; varying vec2 vP; varying vec4 vCol; varying vec2 vStyle;
void main(){ vP=position.xz*1.35; vCol=aCol; vStyle=aStyle; vec3 w=vec3(aPos.x+position.x*1.35*aPos.w,aPos.y,aPos.z+position.z*1.35*aPos.w); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
// Radius 1 = Ring; Stil 0 gezackt (eigener Held), 1 Doppelring (Partner), 2 dünn (Gegner), 3 Runenkreis (Elite, Boss)
const FRAG = /* glsl */`
varying vec2 vP; varying vec4 vCol; varying vec2 vStyle; uniform float uTime; uniform vec3 uInk;
float h(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*9.7); }
float ln(float d,float w,float aa){ return 1.-smoothstep(w-aa,w+aa,abs(d)); }
void main(){
 float r=length(vP),a=atan(vP.y,vP.x)/6.28318+.5,aa=fwidth(r)*.9,seed=vStyle.y,m=0.,ink=0.; float hand=.012*sin(a*37.7+seed)+.008*sin(a*81.7+seed*2.);
 if(vStyle.x<.5){ float s=fract(a*20.+uTime*.05)-.5; float spike=mix(1.0,1.2,pow(1.-abs(s)*2.,1.6)); m=smoothstep(.93-aa,.93+aa,r)*(1.-smoothstep(spike-aa,spike+aa,r)); m=max(m,ln(r-.84+hand,.018,aa)); ink=smoothstep(.87-aa,.87+aa,r)*(1.-smoothstep(spike+.07-aa,spike+.07+aa,r)); }
 else if(vStyle.x<1.5){ m=max(ln(r-1.+hand,.035,aa),ln(r-.87+hand,.014,aa)); ink=ln(r-1.+hand,.095,aa); }
 else if(vStyle.x<2.5){ m=ln(r-1.+hand,.028,aa)*smoothstep(.02,.06,abs(fract(a*3.+seed)-.5)); }
 else { m=max(ln(r-1.12,.022,aa),max(ln(r-.84,.016,aa),ln(r-.98,.008,aa)*.6)); float n=18.; float q=a*n+uTime*.12; vec2 c=vec2(fract(q)-.5,(r-.98)/.13); float id=floor(q); float g=0.; float k=h(vec2(mod(id,n),seed)); float l=aa*7.;
  if(abs(c.y)<1.){ g=max(ln(c.x,.05,l),ln(c.y-(k-.5),.12,l)*step(abs(c.x),.26)); if(k>.5) g=max(g,ln(abs(c.x)+abs(c.y)*.45-.3,.05,l)); g*=step(abs(c.y),.72); } m=max(m,g*.95); float ray=ln(fract(a*6.-uTime*.02)-.5,.012,.004)*step(.62,r)*step(r,.84); m=max(m,ray); ink=ln(r-.98,.17,aa)*.35; }
 float al=max(m,ink*(vStyle.x<1.5?.9:.7))*vCol.a; if(al<.01) discard; gl_FragColor=vec4(mix(uInk,vCol.rgb,m),al);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
/** Bodenringe nach docs/GRAFIKSTIL.md: eigener Held gezacktes Gold, Partner Türkis, Gegner dünn rot, Elite und Bosse Runenkreis. */
export function createRings(k: FxKit): FxModule {
  // Die Ringe der Spieler liegen über Zonen, Warnflächen und Schutzkuppeln: Zu viert decken deren Flächen den Boden zu, und „wo bin ich?“ muss immer beantwortet sein
  const low = ringLayer(k, 1, false), top = ringLayer(k, 8.5, true); return {
    update(dt, s, cam) { low.update(dt, s, cam); top.update(dt, s, cam); }, reset() { low.reset(); top.reset(); }, dispose() { low.dispose(); top.dispose(); } };
}
function ringLayer(k: FxKit, order: number, players: boolean): Required<Pick<FxModule, 'update' | 'reset'>> & FxModule {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const buf = (n: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; }, pos = buf(4), col = buf(4), style = buf(2); g.setAttribute('aPos', pos); g.setAttribute('aCol', col); g.setAttribute('aStyle', style); g.instanceCount = 0;
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uTime: k.ctx.u.uTime, uInk: { value: new THREE.Color('#160f24') } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = order; mesh.visible = false; k.ctx.scene.add(mesh); const fade = new Map<number, number>(), tmp = new THREE.Color(), elite = new Map<string, THREE.Color>();
  const eliteColor = (a: Actor) => { const id = a.elite[0]; if (!id) return VIOLET; let c = elite.get(id); if (!c) elite.set(id, (c = new THREE.Color(EliteMods.find(id)?.color ?? '#b04bff'))); return c; };
  return {
    update(dt, s, cam) {
      let n = 0; if (s) for (const a of s.state.actors) {
        if ((a.kind === 'player') !== players || n >= MAX || a.defId === 'training_dummy') continue; const hidden = a.dead || a.y > 2.5 || a.statuses.some((q) => q.id === 'invisible' && a.team === 'foes'); let f = fade.get(a.id) ?? 0; f = Math.max(0, Math.min(1, f + (hidden ? -dt * 3 : dt * 4))); fade.set(a.id, f); if (f <= 0) continue;
        const x = lerp(a.px, a.x, s.alpha), z = lerp(a.pz, a.z, s.alpha); if (Math.hypot(x - cam.position.x, z - cam.position.z) > 46) continue;
        const me = a.id === s.localId, foe = a.team === 'foes', big = foe && (!!a.boss || a.elite.length > 0), st = me ? 0 : !foe ? 1 : big ? 3 : 2, c = me ? GOLD : a.kind === 'player' ? MATES[mateIndex(s.state.actors, s.localId, a, k.ctx.seats?.()) % MATES.length]! : !foe ? TEAL : a.boss ? VIOLET : big ? eliteColor(a) : RED, r = me ? 0.86 : !foe ? (a.kind === 'summon' ? 0.55 : 0.72) : big ? a.radius * 1.35 + 0.35 : a.radius * 1.15 + 0.22;
        tmp.copy(c); pos.setXYZW(n, x, k.ctx.heightAt(x, z) + 0.05, z, r); col.setXYZW(n, tmp.r, tmp.g, tmp.b, f * (me ? 0.95 : a.kind === 'summon' ? 0.5 : foe && !big ? 0.7 : 0.85) * (a.downed ? 0.5 : 1)); style.setXY(n, st, a.id % 17); n++;
      }
      g.instanceCount = n; mesh.visible = n > 0; if (n) { pos.needsUpdate = col.needsUpdate = style.needsUpdate = true; } if (fade.size > 200) fade.clear();
    },
    reset() { fade.clear(); g.instanceCount = 0; mesh.visible = false; }, dispose() { k.ctx.scene.remove(mesh); g.dispose(); m.dispose(); },
  };
}
