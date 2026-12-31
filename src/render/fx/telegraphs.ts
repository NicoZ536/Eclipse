/** Warnflächen: angekündigte Angriffe und scharf werdende Zonen der Gegner; eigene nur als dünner Doppelring in Elementfarbe.
 * Form = exakt die Trefferfläche der Simulation. */
import * as THREE from 'three';
import type { AbilityDef } from '../../contracts/defs';
import type { Actor, Shape, Zone } from '../../contracts/sim';
import { lerp, lerpAngle } from '../../core/math';
import { Abilities } from '../../sim/registry';
import { AREA_GLSL, AREA_N, areaVert, bandGeometry, drawMaterial, InstMesh, palIndex, writeShape, zoneUniforms } from './zonesGl';
import { ZoneMotion } from './zoneMotion';
import { namedLook, zoneLook } from './zonesLooks';
import type { FxKit, FxModule } from './types';

/** Nur der Aufblitz springt über die Kante hinaus; eigene Flächen zeichnen bloß einen Saum */
const EDGE = 'm=iSt.y>0.?.3:.16; if(iSt.z>1.5) h=.44;';
/** iSt: Füllung, Aufblitz 0..1, Art (0 normal, 1 unblockbar, 2 + Farbnummer = eigene Zone, -1 nur schraffiert, -2 sicherer Lichtkreis, -3 Schutzschatten), Deckung */
const FRAG = AREA_GLSL + /* glsl */`
void main(){ vec2 p=vP; metric(p); float d=areaSd(p); if(d>.3) discard; if(d>.3) return; float aq=areaQ(p),qw=fwidth(aq),q=clamp(aq,0.,1.),H=areaH(),k=clamp(H/.85,.34,1.),fill=vSt.x,fl=vSt.y,red=vSt.z;
 if(vSt.z<-2.5){ // Schutzschatten: kühl und still, deckt die Warnschraffur zu; Füllung 1 = gleich trifft das volle Licht
  float pu=.5+.5*sin(uFxT*4.),r=length(p-areaC()),in_=inside(d); vec3 te=vec3(.3,1.2,1.08); lay(vec3(.035,.10,.16),in_*mix(.12,.8,fill)); lay(te*.42,engLines((p.x+p.y)*.62,.2)*inside(d+.3)*mix(.35,.75,fill)); lay(uInk,ln(d+.13,.16)*.85); lay(te*1.25,ln(d+.13,.06+.03*fill)); lay(vec3(1.1,1.5,1.4),ln(d+.13,.018)*fill);
  float a=abs(fract(pol(p-areaC())*12.)-.5)/12.*TAU*r,y=-d-.42-.12*pu,t=max(a-(.3-y)*.6,max(-y,y-.3)); lay(uInk,inside(t-.05)*fill*.8); lay(te*1.2,inside(t)*fill); L*=vSt.w; outFx(); return; }
 if(vSt.z<-1.5){ // rettender Kreis: warm und hell wie Papier, liegt über jeder Warnfläche und jeder Finsternis
  float a=pol(p-areaC()),r=length(p-areaC()),pu=.5+.5*sin(uFxT*3.); vec3 gold=vec3(1.5,1.08,.42),pap=vec3(1.05,.95,.72); lay(pap,inside(d)*(.3+.05*pu)); lay(pap*1.2,engLines(r+uFxT*.25,.16)*inside(d+.25)*.5);
  lay(uInk,ln(d+.12,.2)); lay(pap*1.5,ln(d+.12,.11)); lay(gold,ln(d+.42,.03)); lay(gold,ln(spoke(p-areaC(),24.,uFxT*.04),.028)*step(d,-.44)*step(-.72-.12*pu,d)); L*=vSt.w; outFx(); return; }
 if(vSt.z>1.5){ // eigene Fläche: Boden bleibt frei, der äußere Zug schließt sich bis zum Einschlag
  vec3 cM=pal(vSt.z-2.,1),cK=pal(vSt.z-2.,0); vec2 o=p-areaC(); float w=pol(o),go=step(w+.5,fill),tick=ln(spoke(w,length(o),12.,0.),.016)*step(d,-.1)*step(-.34,d);
  lay(uInk,ln(d+.05,.05)*.5); lay(cM*1.05,ln(d+.05,.024)*.75); lay(cM*.95,ln(d+.2,.011)*.8); lay(cM*1.1,tick*.7); lay(uInk,ln(d+.05,.075)*go*.6); lay(mix(cM,cK,.45)*1.15,ln(d+.05,.05)*go);
  L*=vSt.w; outFx(); return; }
 if(vSt.z<-.5){ // ganze Arena oder bloßer Vorlauf: nur Schraffur, Boden, Figuren und Lichtkreise bleiben lesbar
  vec2 w=vec2(p.x+p.y,p.y-p.x)*.7071; float in_=inside(d),done=step(q,fill)*in_; vec3 rd=vec3(1.,.028,.007); lay(rd*.6,in_*.05+done*.09); lay(rd*1.05,engLines(w.x+.05*sin(w.y*2.),mix(.07,.3,done))*in_*.8); if(fill<=.995) lay(vec3(1.5,.52,.2),in_*ln((fill-q)/max(qw,1e-4)*gPx,.045)); if(fl>0.) lay(vec3(1.5,.5,.2),fl*in_*.08); lay(rd*1.2,ln(d+.05,.035)); L*=vSt.w; outFx(); return; }
 vec3 main_=mix(vec3(1.,.028,.007),vec3(.93,.016,.009),red),hot=mix(vec3(1.5,.52,.2),vec3(1.5,.3,.12),red),ink=mix(vec3(.07,.022,.012),vec3(.075,.004,.016),red);
 float in_=inside(d),done=step(q,fill)*in_,late=smoothstep(.72,1.,fill),beat=.5+.5*sin(uFxT*(red>.5?13.:7.));
 // Grundton: Papierfläche leicht getönt, gefüllter Teil satt
 float wide=smoothstep(8.,12.,H); // Arenaweite Flächen bleiben Schraffur, sonst ertrinkt das Bild in Rot
 lay(main_*.7,(in_*(.16+.06*red)+done*(.26+.16*late))*mix(1.,.4,wide));
 // Schraffur: gefüllt dicht, davor nur angedeutet; Rot bekommt Kreuzlagen
 vec2 w=vec2(p.x+p.y,p.y-p.x)*.7071; float hc=w.x+.02*sin(p.y*6.),hf=fwidth(hc),bx=0.,bw=0.,hs=0.,hx=0.; if(red>.5){ hx=red*engLines(w.y+.02*sin(p.x*5.),.34*done); bx=(w.x+uFxT*.12)/(.36*k); bw=fwidth(bx); } if(in_>0.) hs=engLine(hc,hf,mix(.1,.42,done)+.25*fl);
 lay(mix(main_*1.05,hot,.08+.34*late),max(hs,hx)*in_*mix(.4,.78,done)*mix(1.,.62,wide));
 // Füllfront: heller Strich mit nachlaufenden Zinken
 // Ab hier rechnet jeder Punkt nur, was ihn erreicht: Jenseits von Strichbreite und Kantenglättung (höchstens 1,15 Bildpunkte) ist die Deckung genau 0
 float fr=(fill-q)/max(qw,1e-4)*gPx,px=1.2*gPx; if(fill>=.02&&fill<.995&&abs(fr)<.055*k+.035+px){ lay(ink,in_*ln(fr+.02,.055*k+.015)*.55); lay(hot,in_*ln(fr,.03*k+.008)); }
 // Rand: Tusche – Farbe – Tusche, dann feine Innenlinie mit Teilstrichen
 float b=.085*k*(1.+red*(.25+.35*beat)),e=-d; if(e<b+.345*k+.012+px){ lay(ink,ln(d+b*.5,b*.5+.055*k)*.82); lay(mix(main_*1.25,hot,.35+.45*beat*max(late,red)),ln(d+b*.5,b*.5));
 if(red>.5){ float band=step(b+.05*k,e)*step(e,b+.3*k); lay(hot*.9,band*iso(bx,bw,.2)*(.55+.35*beat)); lay(ink,ln(e-b-.33*k,.012)*.8); }
 else { lay(hot*.85,ln(e-b-.12*k,.012)*.75); } }
 // Auslösen: kurzer greller Druck, Rand springt auf
 if(fl>0.){ lay(vec3(1.5,.62,.22),fl*in_*(.18+.6*max(hs,hx))*mix(1.,.5,wide)); lay(vec3(1.9,1.2,.6),fl*ln(d-.12*(1.-fl),.07*fl+.01)); }
 L*=vSt.w; outFx(); }`;

interface Flash { x: number; y: number; z: number; rot: number; shape: Shape; red: number; t: number }
interface Watch { id: string; t: number; fired: number; seen: number; /** Absprung: Ort zuletzt im Ausholen */ x: number; z: number; /** gemerkt? */ held: boolean }
const FLASH = 0.2, CAP = 96, NO_HITS: never[] = [];
/** Zonen, deren Einschlag schwer wiegt; mem ist im Koop nicht verfügbar, daher nach Aussehen. */
const HEAVY_ZONE = /^(quake|boulder|volatile|ground_wave|eclipse_(wave|ring|void)|meteor|nova)/;
export const isHeavyZone = (z: Zone) => HEAVY_ZONE.test(z.look) || z.tags.some((t) => t === 'heavy' || t === 'mechanic' || t === 'arena' || t === 'unblockable');

/** Hier überlebt man eine Gefahr, die sonst überall ist (Licht in der Finsternis, Luftblase in der Flut) */
interface Arming { id: number; seen: number; red: number }
export const isSafe = (z: Zone) => z.team === 'heroes' && z.look !== 'hand_mirror' /* Lichtbahn, kein Schutz */ && (z.look === 'tide_gap' || (z.tags.includes('light') || z.tags.includes('bubble')));

/**
 * Anzukündigende Formen einer Fähigkeit: eigene Warnform oder alle unterschiedlichen Treffer.
 * Beim Sprung und Vorstoß (`lunge`) liegt die Fläche fest am Boden: Eigene Warnformen sind vom Absprung aus bemessen,
 * Trefferformen rücken um das Stück vor (`ahead`), das der Angreifer bis zum Treffer zurücklegt.
 */
const shapes = new WeakMap<AbilityDef, { shape: Shape; aim: boolean; at: number; ahead: number }[]>();
export function warnShapes(d: AbilityDef) {
  let l = shapes.get(d); if (l) return l; const hits = d.hits ?? NO_HITS; l = [];
  if (d.telegraph) l.push({ shape: d.telegraph, aim: hits[0]?.origin === 'aim', at: hits[0]?.at ?? 0, ahead: 0 });
  else if (d.telegraph !== null) for (const h of hits) { const aim = h.origin === 'aim'; if (l.length < 4 && !l.some((o) => o.aim === aim && JSON.stringify(o.shape) === JSON.stringify(h.shape))) l.push({ shape: h.shape, aim, at: h.at, ahead: aim || !d.lunge || d.active <= 0 ? 0 : d.lunge * Math.min(1, h.at / d.active) }); }
  shapes.set(d, l); return l;
}

/** Gegnerfläche beim Zeichenbaukasten anmelden: Strecke durch die Form plus Radius */
export function reportDanger(kit: FxKit, x: number, z: number, rot: number, s: Shape) {
  const sx = Math.sin(rot), sz = Math.cos(rot);
  if (s.k === 'rect') { const r = s.w / 2, a = (s.offset ?? 0) + Math.min(r, s.l / 2), b = (s.offset ?? 0) + Math.max(s.l - r, s.l / 2); kit.danger(x + sx * a, z + sz * a, x + sx * b, z + sz * b, r); }
  else if (s.k === 'cone') kit.danger(x + sx * s.r * 0.35, z + sz * s.r * 0.35, x + sx * s.r * 0.6, z + sz * s.r * 0.6, s.r * Math.min(0.75, 0.3 + s.arc * 0.2));
  else if (s.k === 'circle' || s.inner < s.r * 0.35) { const o = s.k === 'circle' ? s.offset ?? 0 : 0; kit.danger(x + sx * o, z + sz * o, x + sx * o, z + sz * o, s.r); }
}

export function createTelegraphs(kit: FxKit): FxModule {
  const { ctx } = kit, time = { value: 0 }, mesh = new InstMesh(ctx.scene, bandGeometry(AREA_N), drawMaterial(zoneUniforms(ctx, time), areaVert(EDGE), FRAG), CAP, ['iPos', 'iShp', 'iSt'], 4), D = mesh.data;
  let flashes: Flash[] = [], tick = 0, /** zuletzt kündigte sich die Glocke an: bis zum Schlag retten die Strohmatten */ tolling = -9, /** das volle Licht kündigt sich an */ dawning = -9; const watch = new Map<number, Watch>(), /** scharf werdende Zonen: zuletzt gesehen, Zeichenart (einmal bestimmt) */ zones = new Map<number, Arming>();
  const put = (x: number, y: number, z: number, rot: number, s: Shape, fill: number, flash: number, red: number, a: number) => { const o = mesh.push(); if (o < 0) return; D[o] = x; D[o + 1] = y; D[o + 2] = z; D[o + 3] = rot; writeShape(D, o + 4, s); D[o + 8] = fill; D[o + 9] = flash; D[o + 10] = red; D[o + 11] = a; };
  const fire = (x: number, y: number, z: number, rot: number, shape: Shape, red: number) => { if (flashes.length > 40) flashes.shift(); flashes.push({ x, y, z, rot, shape, red, t: 0 }); };
  const warn = (a: Actor, al: number) => {
    const act = a.soon === undefined ? a.action : a.soon; if (!act || a.dead || act.phase === 'recover') return; const d = Abilities.find(act.id); if (!d) return; const list = warnShapes(d); if (!list.length) return;
    let w = watch.get(a.id); if (!w) watch.set(a.id, (w = { id: '', t: 0, fired: 0, seen: 0, x: 0, z: 0, held: false })); if (w.id !== act.id || act.t < w.t) { w.id = act.id; w.fired = 0; w.held = false; } w.t = act.t; w.seen = tick;
    const k = d.active > 0 ? act.active / d.active : 1, red = d.unblockable ? 1 : 0, rot = act.phase === 'windup' && d.turn ? lerpAngle(a.pf, act.aim, al) : act.aim;
    let x = lerp(a.px, a.x, al), z = lerp(a.pz, a.z, al);
    if (act.phase === 'windup') { w.x = x; w.z = z; w.held = true; }
    else if (d.lunge) { // im Sprung: Fläche bleibt am Absprung liegen; wer das Ausholen nicht sah (eben dazugekommen), rechnet zurück
      if (!w.held) { const gone = d.lunge * Math.min(1, Math.max(0, (act.t - act.windup) / Math.max(0.01, act.active))); w.x = x - Math.sin(rot) * gone; w.z = z - Math.cos(rot) * gone; w.held = true; }
      x = w.x; z = w.z;
    }
    for (let i = 0; i < list.length; i++) {
      const s = list[i]!, end = act.windup + s.at * k, X = s.aim ? act.aimX : x + Math.sin(rot) * s.ahead, Z = s.aim ? act.aimZ : z + Math.cos(rot) * s.ahead, y = ctx.heightAt(X, Z) + 0.05;
      if (act.t >= end - 1e-4 && act.phase === 'active') { if (!(w.fired & (1 << i))) { w.fired |= 1 << i; fire(X, y, Z, rot, s.shape, red); } continue; }
      reportDanger(kit, X, Z, rot, s.shape); put(X, y, Z, rot, s.shape, Math.min(1, act.t / Math.max(0.01, end)), 0, red, Math.min(1, act.t / 0.1 + 0.25));
    }
  };
  const motion = new ZoneMotion();
  return {
    update(dt, s) {
      time.value = (time.value + dt) % 3600; tick++; mesh.begin();
      if (s) {
        for (const a of s.state.actors) if (a.team === 'foes') warn(a, s.alpha);
        for (const z of s.state.zones) {
          /* Feindliches zählt ab dem Augenblick, in dem die Eingabe auf dem Server wirkt */ const zt = z.t + (z.team === 'foes' ? s.ahead ?? 0 : 0); if (z.look === 'bell_toll') tolling = tick; if (z.look === 'dawn_flash') dawning = tick; if (namedLook(z.look)?.still || (z.team === 'foes' && z.arm > 0 && zt < z.arm && z.tags.includes('mark'))) continue; const own = z.team !== 'foes'; if (z.arm <= (own ? 0.3 : 0)) continue; let q = zones.get(z.id); if (!q && zt >= z.arm) continue;
          const y = ctx.heightAt(z.x, z.z) + 0.05; if (!q) zones.set(z.id, (q = { id: z.id, seen: tick, red: own ? 2 + palIndex(zoneLook(z).pal) : z.look === 'void_beam_lead' || z.look === 'eclipse_dark' || namedLook(z.look)?.wide ? -1 : isHeavyZone(z) ? 1 : 0 }));
          if (zt < z.arm) { q.seen = tick; if (!own && !namedLook(z.look)?.wide) reportDanger(kit, z.x, z.z, z.rot, z.shape); const m = motion.at(z, s.state.tick, s.alpha), late = own ? 0 : namedLook(z.look)?.late ?? 0, wait = late && z.arm - zt > late, from = late ? Math.max(0, z.arm - late) : 0; put(m.x, y, m.z, m.rot, z.shape, wait ? 0 : (zt - from) / (z.arm - from), 0, wait ? -1 : q.red, Math.min(1, zt / 0.1 + 0.25)); }
          else { zones.delete(z.id); if (!own) fire(z.x, y, z.z, z.rot, z.shape, q.red); }
        }
        if (tick % 120 === 0) { for (const [id, w] of watch) if (tick - w.seen > 120) watch.delete(id); for (const q of zones.values()) if (tick - q.seen > 120) zones.delete(q.id); }
      }
      if (s) for (const z of s.state.zones) if (isSafe(z) || (z.look === 'straw_mat' && tolling === tick)) { const m = motion.at(z, s.state.tick, s.alpha); put(m.x, ctx.heightAt(m.x, m.z) + 0.06, m.z, m.rot, z.shape, 1, 0, -2, Math.min(1, z.t / 0.2 + 0.2)); }
      if (flashes.length) { let live = false; for (const f of flashes) { f.t += dt; if (f.t < FLASH) { live = true; put(f.x, f.y, f.z, f.rot, f.shape, 1, (1 - f.t / FLASH) ** 1.5, f.red, 1 - (f.t / FLASH) ** 2); } } if (!live) flashes = []; }
      if (s) for (const z of s.state.zones) if (z.tags.includes('shade')) { const m = motion.at(z, s.state.tick, s.alpha); put(m.x, ctx.heightAt(m.x, m.z) + 0.06, m.z, m.rot, z.shape, dawning === tick ? 1 : 0, 0, -3, Math.min(1, z.t / 0.3 + 0.1)); } /* zuoberst, auch über dem Aufblitzen */ mesh.end();
    },
    reset() { motion.clear(); flashes = []; watch.clear(); zones.clear(); mesh.begin(); mesh.end(); },
    dispose() { mesh.dispose(); },
  };
}
