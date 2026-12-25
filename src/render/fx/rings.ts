import { closeUp } from '../closeup';
import * as THREE from 'three';
import { lerp } from '../../core/math';
import { MATE_COLORS } from '../../data/mates';
import { EliteMods } from '../../sim/registry';
import type { LobbyPlayer } from '../../contracts/app';
import type { Actor } from '../../contracts/sim';
import { tintOf } from '../../data/tints';
import { hasStatus } from '../figures/status';
import { engraveUniforms } from '../style/engraving';
import { depthShift } from '../core/size';
import { bandGeometry, InstMesh } from './zonesGl';
import type { FxKit, FxModule } from './types';

type Seats = readonly Pick<LobbyPlayer, 'classId' | 'local' | 'slot' | 'tint'>[];
/** Klasse und Farbsatz zusammen gibt es in einer Gruppe nur einmal. */
const seatOf = (a: Actor, seats: Seats) => seats.find((p) => !p.local && p.classId === a.defId && (p.tint ?? 0) === (a.tint ?? 0)), NO_SEATS: Seats = [];
/**
 * Stelle eines Mitspielers unter allen außer dem eigenen Helden, dieselbe Regel wie `readParty` und `mateColor` der Anzeige (ui/core/party.ts): der Platz in der Gruppe,
 * auch wenn jemand davor gerade nicht in der Welt steht. Ist einer der Anwesenden unbekannt, zählt für alle die Reihenfolge der Anwesenden.
 */
export function mateIndex(actors: readonly Actor[], own: number, mate: Actor, seats: Seats = NO_SEATS): number {
  const mine = seatOf(mate, seats)?.slot ?? 100 + mate.id; let n = 0, known = mine < 100;
  for (const a of actors) if (a.kind === 'player' && a.id !== own && a !== mate) { const slot = seatOf(a, seats)?.slot ?? 100 + a.id; if (slot >= 100) known = false; if (slot < mine) n++; }
  if (known) { n = 0; for (const p of seats) if (!p.local && (p.slot ?? 100) < mine) n++; } return n;
}
const MATES = MATE_COLORS.map((c) => new THREE.Color(c));
const MAX = 64, GOLD = new THREE.Color('#ffd58a'), TEAL = new THREE.Color('#44e6cf'), RED = new THREE.Color('#ff2f14'), VIOLET = new THREE.Color('#b04bff');
/** Ringfarben der Farbsätze, einmal je Farbe angelegt */
const badges = new Map<string, THREE.Color>();
export const badgeOf = (a: Actor): THREE.Color | null => { const t = tintOf(a.defId, a.tint); if (!t) return null; let c = badges.get(t.badge); if (!c) badges.set(t.badge, (c = new THREE.Color(t.badge))); return c; };
const SEGS = 20;
/** Das Netz ist ein Reif um den gezeichneten Teil, je Stil verschieden breit; dazu zwei Bildpunkte Luft für die geglätteten Kanten. */
const VERT = /* glsl */`
attribute vec4 aPos,aCol; attribute vec2 aStyle; uniform vec2 uResolution; varying vec2 vP; varying vec4 vCol; varying vec2 vStyle;
void main(){ vCol=aCol; vStyle=aStyle; float st=aStyle.x,w=position.x*${((Math.PI * 2) / SEGS).toFixed(6)},px=3.*(viewMatrix*vec4(aPos.xyz,1.)).z*-2./(projectionMatrix[1][1]*uResolution.y*aPos.w);
 vec2 band=st<.5?vec2(.8,1.29):st<1.5?vec2(.83,1.12):st<2.5?vec2(.94,1.06):vec2(.6,1.16); vP=vec2(cos(w),-sin(w))*(position.y>.5?min(band.y+px,1.35)*${(1 / Math.cos(Math.PI / SEGS) + 1e-4).toFixed(6)}:max(band.x-px,0.));
 gl_Position=projectionMatrix*viewMatrix*vec4(aPos.x+vP.x*aPos.w,aPos.y,aPos.z+vP.y*aPos.w,1.); }`;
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
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uTime: k.ctx.u.uTime, uResolution: engraveUniforms.uResolution, uInk: { value: new THREE.Color('#160f24') } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new InstMesh(k.ctx.scene, bandGeometry(SEGS), m, MAX, ['aPos', 'aCol', 'aStyle'], order), D = mesh.data, fade = new Map<number, { f: number }>(), elite = new Map<string, THREE.Color>();
  const eliteColor = (a: Actor) => { const id = a.elite[0]; if (!id) return VIOLET; let c = elite.get(id); if (!c) elite.set(id, (c = new THREE.Color(EliteMods.find(id)?.color ?? '#b04bff'))); return c; };
  return {
    update(dt, s, cam) {
      /* hochkant steht die Kamera weiter weg: Der Bereich reicht gleich weit über die Bildmitte hinaus */ const reach = 46 + depthShift((cam as THREE.PerspectiveCamera).aspect ?? 2) * 0.6;
      mesh.begin(); if (s) for (const a of s.state.actors) {
        if ((a.kind === 'player') !== players || mesh.n >= MAX || a.defId === 'training_dummy') continue; const hidden = a.dead || a.y > 2.5 || /* im Schnee eingegraben */ a.y < -0.6 || (a.team === 'foes' && hasStatus(a, 'invisible')); let e = fade.get(a.id); if (!e) fade.set(a.id, (e = { f: 0 })); const f = (e.f = Math.max(0, Math.min(1, e.f + (hidden ? -dt * 3 : dt * 4)))); if (f <= 0) continue;
        const x = lerp(a.px, a.x, s.alpha), z = lerp(a.pz, a.z, s.alpha); if ((x - cam.position.x) ** 2 + (z - cam.position.z) ** 2 > reach * reach) continue;
        const me = a.id === s.localId, foe = a.team === 'foes', big = foe && (!!a.boss || !!a.midboss || a.elite.length > 0 || a.defId === 'twin_image') /* Hannos Spiegelbilder dürfen sich am Ring nicht verraten */, st = me ? 0 : !foe ? 1 : big ? 3 : 2, c = me ? GOLD : a.kind === 'player' ? badgeOf(a) ?? MATES[mateIndex(s.state.actors, s.localId, a, k.ctx.seats?.()) % MATES.length]! : !foe ? TEAL : a.boss ? VIOLET : big ? eliteColor(a) : RED, r = me ? 0.86 : !foe ? (a.kind === 'summon' ? 0.55 : 0.72) : big ? a.radius * 1.35 + 0.35 : a.radius * 1.15 + 0.22;
        const o = mesh.push(); D[o] = x; D[o + 1] = k.ctx.heightAt(x, z) + 0.05; D[o + 2] = z; D[o + 3] = r; D[o + 4] = c.r; D[o + 5] = c.g; D[o + 6] = c.b; D[o + 7] = f * (1 - closeUp.k) * (me ? 0.95 : a.kind === 'summon' ? 0.5 : foe && !big ? 0.7 : 0.85) * (a.downed ? 0.5 : 1); D[o + 8] = st; D[o + 9] = a.id % 17;
      }
      mesh.end(); if (fade.size > 200) fade.clear();
    },
    reset() { fade.clear(); mesh.begin(); mesh.end(); }, dispose() { mesh.dispose(); },
  };
}
