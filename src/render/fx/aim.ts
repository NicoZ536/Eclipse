/** Zielanzeige des eigenen Helden, solange der Daumen zieht: wahre Bahn, wahrer Fächer, wahre Fläche. Koronagold und Papier, ohne Schraffur und Füllstand: Beides gehört den Warnflächen. */
import type { AbilityDef } from '../../contracts/defs';
import type { GameSession } from '../../contracts/app';
import type { Actor, Shape } from '../../contracts/sim';
import { lerp } from '../../core/math';
import { blocksShot } from '../../sim/movement';
import { Abilities } from '../../sim/registry';
import type { World } from '../../sim/World';
import { aimParts, type AimPart } from './aimShapes';
import { AREA_GLSL, AREA_N, areaVert, bandGeometry, drawMaterial, InstMesh, palIndex, writeShape, zoneUniforms } from './zonesGl';
import type { FxKit, FxModule } from './types';

/** iSt: Art (0 Trefferfläche, 1 Reichweite), Farbnummer des Elements, Deckung, 1 = Loslassen bewirkt nichts */
const EDGE = `m=.2; if((iSt.x>.5||iSt.w>.5)&&k!=1) h=.2; /* Reichweite und vergebliches Ziel sind nur ein Saum, zwei Striche breit */`;
const FRAG = AREA_GLSL + /* glsl */`
void main(){ vec2 p=vP; metric(p); float d=areaSd(p); if(d>.2) discard; int k=int(vShp.x+.5); float off=vSt.w,in_=inside(d); vec3 gold=vec3(1.25,.86,.36),pap=vec3(.96,.88,.68),mist=vec3(.42,.42,.52);
 vec2 o=p-areaC(); float run=k==2?abs(p.x)>vShp.z*.5-.12?p.y:p.x:k==1&&length(p)<vShp.y-.12?length(p):pol(o)*TAU*max(length(o),.01);
 if(vSt.x>.5){ lay(uInk,ln(d,.045)*.35); lay(mix(gold,mist,off)*.9,ln(d,.02)*step(.5,fract(run*1.1))*.8); L*=vSt.z; outFx(); return; }
 if(off>.5){ lay(uInk,ln(d+.05,.07)*.5); lay(mist,ln(d+.05,.03)*step(.45,fract(run*1.6))); L*=vSt.z*.8; outFx(); return; }
 // Fläche: Papierton, zum Ende hin etwas kräftiger; der Boden bleibt sichtbar
 lay(pap,in_*mix(.18,.36,k==2||k==1?clamp(areaQ(p),0.,1.):.35));
 if(k==2){ float y=p.y-vShp.w,c=vShp.y-y-.32,x=abs(p.x),t=min(vShp.z*.32,.5); lay(uInk,ln(c+x*.8-t*.8,.06)*step(x,t)*.4); lay(gold,ln(c+x*.8-t*.8,.032)*step(x,t)); } // Spitze am Ende der Bahn
 lay(uInk,ln(d+.05,.085)*.75); lay(gold,ln(d+.05,.042)); lay(pal(vSt.y,1),ln(d+.2,.016)*step(.34,areaH())*.9); L*=vSt.z; outFx(); }`;
const CAP = 16, STEP = 0.25, SPOT: Shape = { k: 'circle', r: 0.9 }, NONE: AimPart[] = [];
/** Ton des Feuers wäre auf dem Boden eine Warnung */
const TONE = (d: AbilityDef) => palIndex(d.element === 'fire' || d.element === 'physical' ? 'gold' : d.element);

/** Strecke bis zur ersten Wand, höchstens `far`. Dieselbe Regel wie für Geschosse. */
export function openWay(s: Pick<GameSession, 'map' | 'state'>, x: number, z: number, dir: number, far: number): number {
  const sx = Math.sin(dir), sz = Math.cos(dir); for (let t = STEP; t < far; t += STEP) if (blocksShot(s as unknown as World /* liest nur Karte und Tore */, x + sx * t, z + sz * t, 0.05)) return t; return far;
}

export function createAim(kit: FxKit): FxModule {
  const { ctx } = kit, time = { value: 0 }, mesh = new InstMesh(ctx.scene, bandGeometry(AREA_N), drawMaterial(zoneUniforms(ctx, time), areaVert(EDGE), FRAG), CAP, ['iPos', 'iShp', 'iSt'], 3.9 /* unter den Warnflächen: Gefahr zuerst */), D = mesh.data;
  let id = '', known: unknown = null, parts = NONE, tone = 0, fade = 0; const cut: Shape = { k: 'rect', l: 1, w: 1 }, blast: Shape = { k: 'circle', r: 1 }, reach: Shape = { k: 'circle', r: 1 };
  const put = (x: number, z: number, rot: number, s: Shape, kind: number, off: number) => { const o = mesh.push(); if (o < 0) return; D[o] = x; D[o + 1] = ctx.heightAt(x, z) + 0.05; D[o + 2] = z; D[o + 3] = rot; writeShape(D, o + 4, s); D[o + 8] = kind; D[o + 9] = tone; D[o + 10] = fade; D[o + 11] = off; };
  const draw = (s: GameSession, me: Actor, d: AbilityDef, dir: number, far: number, target: number, off: number) => {
    const x = lerp(me.px, me.x, s.alpha), z = lerp(me.pz, me.z, s.alpha), ax = x + Math.sin(dir) * far, az = z + Math.cos(dir) * far;
    if (!parts.length) { // gilt einem Einzelnen: Faden bis zu ihm und eine Marke unter ihm
      let tx = ax, tz = az, r = SPOT.k === 'circle' ? SPOT.r : 1; if (target) for (const a of s.state.actors) if (a.id === target) { tx = lerp(a.px, a.x, s.alpha); tz = lerp(a.pz, a.z, s.alpha); r = Math.max(r, a.radius + 0.4); }
      const len = Math.hypot(tx - x, tz - z); if (len > 1) { cut.l = target ? Math.max(0.3, len - r) : len; cut.w = 0.5; put(x, z, Math.atan2(tx - x, tz - z), cut, 0, off); } if (target) { blast.r = r; put(tx, tz, dir, blast, 0, off); } return;
    }
    if (d.aim === 'point') { reach.r = d.range; put(x, z, 0, reach, 1, off); }
    for (const p of parts) {
      const rot = dir + (p.turn ?? 0), side = p.side ?? 0, on = p.ahead ?? 0, bx = (p.at ? ax : x + Math.sin(rot) * on) + Math.cos(rot) * side, bz = (p.at ? az : z + Math.cos(rot) * on) - Math.sin(rot) * side;
      if (p.shape.k !== 'rect' || !p.stops) { put(bx, bz, rot, p.shape, 0, off); continue; }
      cut.l = openWay(s, bx, bz, rot, p.shape.l); cut.w = p.shape.w; put(bx, bz, rot, cut, 0, off); if (p.burst) { blast.r = p.burst; put(bx + Math.sin(rot) * cut.l, bz + Math.cos(rot) * cut.l, rot, blast, 0, off); }
    }
  };
  const clear = () => { fade = 0; if (mesh.n) { mesh.begin(); mesh.end(); } };
  return {
    update(dt, s) {
      const a = s && ctx.aiming?.(); if (!a) return clear(); let me: Actor | undefined; for (const h of s.state.actors) if (h.id === s.localId) me = h; const d = Abilities.find(a.ability); if (!me || !d) return clear();
      const has = me.mem?.fxv; if (id !== d.id || known !== has) { id = d.id; known = has; parts = aimParts(d, me); tone = TONE(d); }
      fade = Math.min(1, fade + dt * 9); mesh.begin(); draw(s, me, d, a.dir, a.far, a.target, a.cancel ? 1 : 0); mesh.end();
    },
    reset: clear, dispose() { mesh.dispose(); },
  };
}
