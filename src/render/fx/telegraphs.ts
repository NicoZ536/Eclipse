/** Warnflächen: angekündigte Angriffe und scharf werdende Zonen der Gegner, zurückhaltend blau auch eigene. Form = exakt die Trefferfläche der Simulation. */
import * as THREE from 'three';
import type { AbilityDef } from '../../contracts/defs';
import type { Actor, Shape, Zone } from '../../contracts/sim';
import { lerp, lerpAngle } from '../../core/math';
import { Abilities } from '../../sim/registry';
import { AREA_GLSL, AREA_VERT, drawMaterial, InstMesh, unitQuad, writeShape, zoneUniforms } from './zonesGl';
import type { FxKit, FxModule } from './types';

/** iSt: Füllung, Aufblitz 0..1, Art (0 normal, 1 unblockbar, 2 eigene Zone), Deckung */
const FRAG = AREA_GLSL + /* glsl */`
void main(){ vec2 p=vP; metric(p); float d=areaSd(p); if(d>.3) discard; float q=clamp(areaQ(p),0.,1.),H=areaH(),k=clamp(H/.85,.34,1.),fill=vSt.x,fl=vSt.y,own=step(1.5,vSt.z),red=vSt.z*(1.-own);
 vec3 main_=mix(vec3(1.,.42,.045),vec3(.95,.018,.03),red),hot=mix(vec3(1.7,.92,.25),vec3(1.75,.2,.12),red),ink=mix(vec3(.07,.022,.012),vec3(.075,.004,.016),red); main_=mix(main_,vec3(.12,.36,.95),own); hot=mix(hot,vec3(.62,.95,1.7),own);
 float in_=inside(d),done=step(q,fill)*in_,late=smoothstep(.72,1.,fill),beat=.5+.5*sin(uFxT*(red>.5?13.:7.));
 // Grundton: Papierfläche leicht getönt, gefüllter Teil satt
 lay(main_*.62,in_*(.13+.05*red)+done*(.24+.16*late));
 // Schraffur: gefüllt dicht, davor nur angedeutet; Rot bekommt Kreuzlagen
 vec2 w=vec2(p.x+p.y,p.y-p.x)*.7071; float hs=engLines(w.x+.02*sin(p.y*6.),mix(.1,.42,done)+.25*fl),hx=red*engLines(w.y+.02*sin(p.x*5.),.34*done);
 lay(mix(main_*.8,hot,.25+.5*late),max(hs,hx)*in_*mix(.34,.72,done));
 // Füllfront: heller Strich mit nachlaufenden Zinken
 float fr=(fill-q)/max(fwidth(areaQ(p)),1e-4)*gPx; float front=in_*step(.02,fill)*(1.-step(.995,fill));
 lay(ink,front*ln(fr+.02,.055*k+.015)*.55); lay(hot,front*ln(fr,.03*k+.008));
 // Rand: Tusche – Farbe – Tusche, dann feine Innenlinie mit Teilstrichen
 float b=.085*k*(1.+red*(.25+.35*beat)); lay(ink,ln(d+b*.5,b*.5+.055*k)*.82); lay(mix(main_*1.25,hot,.35+.45*beat*max(late,red)),ln(d+b*.5,b*.5));
 float e=-d; if(red>.5){ float band=step(b+.05*k,e)*step(e,b+.3*k); lay(hot*.9,band*iso((w.x+uFxT*.12)/(.36*k),.2)*(.55+.35*beat)); lay(ink,ln(e-b-.33*k,.012)*.8); }
 else { lay(hot*.85,ln(e-b-.12*k,.012)*.75); }
 // Auslösen: kurzer greller Druck, Rand springt auf
 lay(vec3(2.4,2.,1.5)*mix(vec3(1.),main_+.35,.55),fl*in_*(.18+.6*max(hs,hx))); lay(vec3(2.6,2.1,1.6),fl*ln(d-.12*(1.-fl),.07*fl+.01));
 L*=vSt.w*(1.-own*.4); outFx(); }`;

interface Flash { x: number; y: number; z: number; rot: number; shape: Shape; red: number; t: number }
interface Watch { id: string; t: number; fired: number; seen: number }
const FLASH = 0.2, CAP = 96, NO_HITS: never[] = [];
/** Zonen, deren Einschlag schwer wiegt; mem ist im Koop nicht verfügbar, daher nach Aussehen. */
const HEAVY_ZONE = /^(quake|boulder|volatile|ground_wave|eclipse_(wave|ring|void)|meteor|nova)/;
export const isHeavyZone = (z: Zone) => HEAVY_ZONE.test(z.look) || z.tags.some((t) => t === 'heavy' || t === 'mechanic' || t === 'arena' || t === 'unblockable');

/** Anzukündigende Formen einer Fähigkeit: eigene Warnform oder alle unterschiedlichen Treffer. */
const shapes = new WeakMap<AbilityDef, { shape: Shape; aim: boolean; at: number }[]>();
function warnShapes(d: AbilityDef) {
  let l = shapes.get(d); if (l) return l; const hits = d.hits ?? NO_HITS; l = [];
  if (d.telegraph) l.push({ shape: d.telegraph, aim: hits[0]?.origin === 'aim', at: hits[0]?.at ?? 0 });
  else if (d.telegraph !== null) for (const h of hits) { const aim = h.origin === 'aim'; if (l.length < 4 && !l.some((o) => o.aim === aim && JSON.stringify(o.shape) === JSON.stringify(h.shape))) l.push({ shape: h.shape, aim, at: h.at }); }
  shapes.set(d, l); return l;
}

export function createTelegraphs(kit: FxKit): FxModule {
  const { ctx } = kit, time = { value: 0 }, mesh = new InstMesh(ctx.scene, unitQuad(), drawMaterial(zoneUniforms(ctx, time), AREA_VERT, FRAG), CAP, ['iPos', 'iShp', 'iSt'], 4), D = mesh.data;
  let flashes: Flash[] = [], tick = 0; const watch = new Map<number, Watch>(), zones = new Map<number, number>();
  const put = (x: number, y: number, z: number, rot: number, s: Shape, fill: number, flash: number, red: number, a: number) => { const o = mesh.push(); if (o < 0) return; D[o] = x; D[o + 1] = y; D[o + 2] = z; D[o + 3] = rot; writeShape(D, o + 4, s); D[o + 8] = fill; D[o + 9] = flash; D[o + 10] = red; D[o + 11] = a; };
  const fire = (x: number, y: number, z: number, rot: number, shape: Shape, red: number) => { if (flashes.length > 40) flashes.shift(); flashes.push({ x, y, z, rot, shape, red, t: 0 }); };
  const warn = (a: Actor, al: number) => {
    const act = a.action; if (!act || a.dead || act.phase === 'recover') return; const d = Abilities.find(act.id); if (!d) return; const list = warnShapes(d); if (!list.length) return;
    let w = watch.get(a.id); if (!w) watch.set(a.id, (w = { id: '', t: 0, fired: 0, seen: 0 })); if (w.id !== act.id || act.t < w.t) { w.id = act.id; w.fired = 0; } w.t = act.t; w.seen = tick;
    const k = d.active > 0 ? act.active / d.active : 1, red = d.unblockable ? 1 : 0, x = lerp(a.px, a.x, al), z = lerp(a.pz, a.z, al), rot = act.phase === 'windup' && d.turn ? lerpAngle(a.pf, act.aim, al) : act.aim;
    for (let i = 0; i < list.length; i++) {
      const s = list[i]!, end = act.windup + s.at * k, X = s.aim ? act.aimX : x, Z = s.aim ? act.aimZ : z, y = ctx.heightAt(X, Z) + 0.05;
      if (act.t >= end - 1e-4 && act.phase === 'active') { if (!(w.fired & (1 << i))) { w.fired |= 1 << i; fire(X, y, Z, rot, s.shape, red); } continue; }
      put(X, y, Z, rot, s.shape, Math.min(1, act.t / Math.max(0.01, end)), 0, red, Math.min(1, act.t / 0.1 + 0.25));
    }
  };
  return {
    update(dt, s) {
      time.value = (time.value + dt) % 3600; tick++; mesh.begin();
      if (s) {
        for (const a of s.state.actors) if (a.team === 'foes') warn(a, s.alpha);
        for (const z of s.state.zones) {
          const own = z.team !== 'foes'; if (z.arm <= (own ? 0.3 : 0)) continue; const y = ctx.heightAt(z.x, z.z) + 0.05, red = own ? 2 : isHeavyZone(z) ? 1 : 0;
          if (z.t < z.arm) { zones.set(z.id, tick); put(z.x, y, z.z, z.rot, z.shape, z.t / z.arm, 0, red, Math.min(1, z.t / 0.1 + 0.25)); }
          else if (zones.delete(z.id) && !own) fire(z.x, y, z.z, z.rot, z.shape, red);
        }
        if (tick % 120 === 0) { for (const [id, w] of watch) if (tick - w.seen > 120) watch.delete(id); for (const [id, t] of zones) if (tick - t > 120) zones.delete(id); }
      }
      if (flashes.length) { let live = false; for (const f of flashes) { f.t += dt; if (f.t < FLASH) { live = true; put(f.x, f.y, f.z, f.rot, f.shape, 1, (1 - f.t / FLASH) ** 1.5, f.red, 1 - (f.t / FLASH) ** 2); } } if (!live) flashes = []; }
      mesh.end();
    },
    reset() { flashes = []; watch.clear(); zones.clear(); mesh.begin(); mesh.end(); },
    dispose() { mesh.dispose(); },
  };
}
