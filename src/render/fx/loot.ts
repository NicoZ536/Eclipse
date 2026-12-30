/** Beute am Boden: aufspringende, schwebende Stücke mit Lichtsäule in Seltenheitsfarbe; beim Aufheben zieht es sie zum Helden. */
import { turns } from '../../core/turns';
import { finishSteps, type Steps } from '../figures/core/tables';
import * as THREE from 'three';
import { RARITIES, RARITY_COLOR, type Rarity } from '../../contracts/ids';
import type { Pickup } from '../../contracts/sim';
import { lerp } from '../../core/math';
import { drawMaterial, InstMesh, PULL_GLSL, SolidBatch, unitQuad, zoneUniforms } from './zonesGl';
import { actorOf } from './pool';
import { findBase, localBases } from '../../data/items';
import { squeezed, type ItemLook } from '../../data/items/looks/solids';
import type { GameSession } from '../../contracts/app';
import { sourcesOf } from '../../sim/loot';
import { DOORS_READY, doorsOf } from '../../data/doors';
import type { Source } from '../../data/items/sources';
import type { RegionId } from '../../contracts/ids';
import { stagedGeometry, stagePlan } from '../geo/stages';
import { gearGeometry, groundSize, groundTones } from './lootGear';
import { importedFile, importedName, importedSettled } from '../imported';
import { itemModel, LOOT, lootSteps, resourceModel, type LootModel } from './lootModels';
import { TINT } from './palette';
import { SPR, type FxKit, type FxModule } from './types';

/** iPos Fußpunkt + Art (0 Säule, 1 Bodenring, 2 Schimmer) · iSz Breite, Höhe, Zufall, Deckung · iCol Farbe + Rang 0..5 */
const VERT = PULL_GLSL + /* glsl */`
attribute vec4 iPos,iSz,iCol; varying vec2 vU; flat varying vec4 vSz,vC; flat varying float vK;
void main(){ vU=vec2(position.x*2.-1.,position.y); vSz=iSz; vC=iCol; vK=iPos.w; vec3 r=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x),u=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y); vec3 w=iPos.xyz;
 if(iPos.w<.5) w+=r*vU.x*iSz.x*.5+vec3(0.,vU.y*iSz.y,0.); else if(iPos.w<1.5){ vU.y=vU.y*2.-1.; w+=vec3(vU.x,0.,vU.y)*iSz.x*.5; } else { vU.y=vU.y*2.-1.; w+=(r*vU.x+u*vU.y)*iSz.x*.5; }
 gl_Position=fxPull(w,iPos.w<.5?-.1:iPos.w<1.5?.25:-.35); }`;
const FRAG = /* glsl */`
varying vec2 vU; flat varying vec4 vSz,vC; flat varying float vK;
void main(){ float T=uFxT,rk=vC.w; vec3 c=vC.rgb,hot=mix(c,vec3(1.),.55); int k=int(vK+.5);
 if(k==0){ // Säule: feine Striche, unten breit gebündelt, nach oben ausdünnend
  metric(vec2(vU.x*vSz.x*.5,vU.y*vSz.y)); float y=vU.y,wd=mix(.62,.2,smoothstep(0.,.55,y)); float x=vU.x/wd; float n=rk>3.5?7.:5.; float g=x*n*.5+.5+vSz.z*7.; float id=floor(g),h=h1(id+vSz.z*31.); float top=1.-.55*abs(x)-.25*h; float w=.26*(1.-y/top)*(.7+.3*sin(T*2.+h*20.)); float s=abs(fract(g)-.5); float aa=fwidth(g); float in_=step(abs(x),1.)*step(y,top);
  lay(c*1.1,in_*(.1+.16*(1.-abs(x)))*pow(1.-y/max(top,.01),1.4)); lay(c*1.45,(1.-smoothstep(w-aa,w+aa,s))*step(.015,w)*in_*(1.-y*.6)); 
  float run=fract(T*.38+h); lay(hot*1.9,(1.-smoothstep(w*.6-aa,w*.6+aa,s))*in_*step(abs(y-run*top),.05+.03*rk*.2)*(1.-run)); lay(hot*1.6,ln(vU.x*vSz.x*.5,.022*(1.-y))*(1.-y)*step(1.5,rk)); 
  if(rk>3.5){ for(int i=0;i<2;i++){ float a=y*9.-T*2.6+float(i)*3.1416; float xx=sin(a)*.42*(1.-y*.6); lay((cos(a)>0.?hot:c)*1.5,ln((vU.x-xx)*vSz.x*.5,.028*(1.-y))*(1.-y)*(cos(a)>0.?1.:.5)); } } }
 else if(k==1){ vec2 p=vU*vSz.x*.5; metric(p); float R=vSz.x*.5,r=length(p); lay(uInk,inside(r-R*.8)*.28); lay(c*1.2,ln(r-R*.8,.022)); if(rk>1.5) lay(c*.9,ln(r-R*.62,.012)); if(rk>2.5) lay(hot*1.1,ln(spoke(p,12.,T*.12),.014)*step(R*.62,r)*step(r,R*.8)); if(rk>3.5){ float a=pol(p)*8.-T*.16; float f=abs(fract(a)-.5)*2.; lay(c*1.4,inside((r-R*(.8+.17*(1.-f)))*.7)*step(R*.8,r)); lay(hot*1.3,ln(r-R*.45-.02*sin(T*3.),.014)); } float pu=fract(T*.5+vSz.z); lay(hot*1.2,ln(r-R*.8*pu,.018*(1.-pu))*(1.-pu)); }
 else { metric(vU*vSz.x*.5); float r=length(vU); float n=rk>3.5?14.:10.; float a=pol(vU)*n+T*.18; float h=h1(mod(floor(a),n)+vSz.z*9.); float s=abs(fract(a)-.5)/n*TAU*r*vSz.x*.5; float len=.55+.42*h*(.8+.2*sin(T*3.+h*20.)); lay(c*1.25,ln(s,.045*(1.-r/len))*step(r,len)*step(.3,r)*.8); lay(c*.9,inside((r-.42)*vSz.x*.5)*.22); }
 L*=vSz.w; outFx(); }`;

interface Look { /** Grundform mit eigenem Bodenstück */ base?: string; model: LootModel; color: string; rank: number; scale: number; y: number; /** Schweben und Drehen */ float: boolean; spin: number; light: number }
const RES: Record<string, string> = { gold: '#ffc24a', essence: '#4fe8b8', shards: '#a85bff', moonwood: '#8fd0ff', valtherite: '#6f9cff', tidepearl: '#8ff0dc', emberglass: '#ff7a2c', voidcore: '#b04bff', wintersilver: '#bfe8ff', sunglass: '#ffe08a', seaamber: '#ffc774', dawnamber: '#ffc861', bellbrass: '#ffd070' };
function lookOf(p: Pickup): Look {
  if (p.kind === 'item') { const r = (p.item?.rarity ?? 'common') as Rarity, rank = RARITIES.indexOf(r), model = itemModel(p.item); return { ...(p.item && findBase(p.item.baseId)?.look ? { base: p.item.baseId } : {}), model, color: RARITY_COLOR[r], rank, scale: (model === 'ring' || model === 'amulet' ? 0.95 : 0.88) + rank * 0.03, y: 0.95, float: true, spin: 1.1, light: rank < 1 ? 1.5 : 3 + rank * 2.8 }; }
  if (p.kind === 'health') return { model: 'ember', color: TINT.heal, rank: -1, scale: 1.05, y: 0.6, float: true, spin: 1.6, light: 5 };
  if (p.kind === 'potion') return { model: 'potion', color: TINT.heal, rank: -1, scale: 1, y: 0.6, float: true, spin: 0.9, light: 3 };
  const r = p.resource ?? 'essence'; if (r === 'gold') return { model: 'gold', color: RES.gold!, rank: -2, scale: 0.75 + Math.min(0.5, Math.log10(Math.max(1, p.amount)) * 0.2), y: 0, float: false, spin: 0, light: 0 };
  return { model: resourceModel(r), color: RES[r] ?? '#ffffff', rank: -1, scale: 0.85, y: 0.62, float: true, spin: 0.8, light: 4 };
}
interface Vis { id: number; l: Look; tint: THREE.Color; soft: THREE.Color; x: number; y: number; z: number; age: number; seed: number; seen: number; landed: boolean; emit: number; /** Einsaugen: Zeit, Ziel */ pull: number; hero: number; sx: number; sy: number; sz: number }
/** Bauzeit je Bild und Höchstzahl gleichzeitig liegender Stücke mit eigener Gestalt */ const STOCK_MS = 2, GEAR_CAP = 48;
const PULL = 0.3, POP = 0.5;

/** Gebiete mit vereisten Türen halten auch deren Stücke bereit */
const stocked = (r: RegionId): Source[] => [...sourcesOf(r), ...(DOORS_READY && doorsOf(r).length ? ['doors' as const] : [])];

/** Dateien eines Bodenstücks: das Stück und, falls eigens gebaut, sein Gegenstück der linken Hand */
const filesOf = (id: string): string[] => [id, `${id}#side`].map((k) => importedName('items', k)).filter(Boolean);
/** Form eines Stücks am Boden, aus seinen Dateien oder aus dem Bauplan. Hat das Stück eine eigene Anordnung für den Boden (gekreuztes Paar, Schwert mit Schild, Zierde am Helm), treten die Dateien dort an die Stelle ihrer Körper. */
export function pieceOf(e: { id: string; look: ItemLook }, seed: number): THREE.BufferGeometry {
  const get = (id: string) => { const name = importedName('items', id); return name ? importedFile(name) : null; }, file = get(e.id);
  return !file ? gearGeometry(e.look, seed) : e.look.item ? gearGeometry(e.look, seed, { main: file.data, side: get(`${e.id}#side`)?.data }) : file.make.groundMesh(file.data, seed, groundSize, groundTones(e.look), (y) => squeezed(e.look, y));
}

/** mit Detailstufen */ const refine = (g: THREE.BufferGeometry, ctx: FxKit['ctx']) => stagedGeometry(g, stagePlan(ctx.q.tier));
/** Beutestücke samt Detailstufen in Schritten */
export function* lootParts(ctx: FxKit['ctx']): Steps<THREE.BufferGeometry[]> { const out: THREE.BufferGeometry[] = []; for (const g of yield* lootSteps()) { out.push(refine(g, ctx)); yield; } return out; }
export function createLoot(kit: FxKit, /** aus `lootParts` */ models = finishSteps(lootParts(kit.ctx))): FxModule {
  const { ctx } = kit, fine = (g: THREE.BufferGeometry) => refine(g, ctx), time = { value: 0 }, light = new InstMesh(ctx.scene, unitQuad(), drawMaterial(zoneUniforms(ctx, time), VERT, FRAG), 150, ['iPos', 'iSz', 'iCol'], 5), D = light.data, solids = new SolidBatch(ctx, models, 90, ctx.q.tier === 'high');
  // Bodenstücke des Gebiets: Beim Betreten entstehen sie in kleinen Schritten, fertig gehen sie Feld für Feld auf die Grafikkarte. Bis dahin und für Fremdes vertritt das Modell der Art.
  const slots = new Map<string, number>(); let gear: SolidBatch | null = null, /** noch nicht ganz auf der Grafikkarte */ coming: SolidBatch | null = null, place = '', todo: { id: string; look: ItemLook }[] = [], done: THREE.BufferGeometry[] = [];
  const clearGear = () => { gear?.dispose(); coming?.dispose(); gear = coming = null; slots.clear(); for (const g of done) g.dispose(); done = []; todo = []; work = null; };
  /** fragt alle Dateien zugleich an, nicht eine nach der anderen */ const ready = () => !todo.flatMap((e) => filesOf(e.id)).filter((name) => !importedSettled(name)).length;
  /** Form und Detailstufen eines Stücks sind zwei Schritte: Zusammen dauern sie leicht länger als ein ganzes Bild */ let work: Generator<void, void> | null = null;
  function* pieces(): Generator<void, void> { while (todo.length) { const e = todo.pop()!, raw = pieceOf(e, done.length + 40); yield; slots.set(e.id, done.push(fine(raw)) - 1); yield; } }
  function stock(s: GameSession) {
    const region = s.state.spec.regionId, me = s.state.actors.find((a) => a.id === s.localId), cls = me?.setup?.classId; if (!cls) return; const key = `${region}|${cls}`;
    if (key !== place) { place = key; clearGear(); todo = localBases(stocked(region), cls).map((b) => ({ id: b.id, look: b.look!() })); }
    if (!coming && !work && !todo.length && !done.length) return; if (!work && todo.length && !ready()) return; if (!turns.ask('beute')) return;
    if (coming) { if (!coming.lay()) { gear = coming; coming = null; gear.begin(); } return; }
    if (todo.length) work ??= pieces(); if (work) { const t = performance.now(); do if (work.next().done) { work = null; break; } while (performance.now() - t < STOCK_MS); return; }
    coming = new SolidBatch(ctx, done, GEAR_CAP, ctx.q.tier === 'high'); done = []; // eigenes Bild: Der Stapel kopiert alle Punkte auf einmal
  }
  const body = (l: Look, x: number, y: number, z: number, ry: number, rx: number, rz: number, s: number, tint: THREE.Color) => { const k = gear && l.base ? slots.get(l.base) : undefined; if (k === undefined) solids.put(LOOT[l.model], x, y, z, ry, rx, rz, s, tint); else gear!.put(k, x, y, z, ry, rx, rz, s * 1.08, tint); };
  const live = new Map<number, Vis>(); let tick = 0;
  const sheet = (kind: number, x: number, y: number, z: number, w: number, h: number, v: Vis, a: number, rank: number) => { const o = light.push(); if (o < 0) return; D[o] = x; D[o + 1] = y; D[o + 2] = z; D[o + 3] = kind; D[o + 4] = w; D[o + 5] = h; D[o + 6] = v.seed; D[o + 7] = a; D[o + 8] = v.tint.r; D[o + 9] = v.tint.g; D[o + 10] = v.tint.b; D[o + 11] = rank; };
  function draw(v: Vis, dt: number) {
    const l = v.l, t = v.age, pop = Math.min(1, t / POP), rest = ctx.heightAt(v.x, v.z), T = time.value;
    if (v.pull >= 0) { const k = v.pull / PULL, s = l.scale * (1 - k * 0.75); body(l, v.x, v.y, v.z, T * 9, 0, 0, s, v.soft); sheet(2, v.x, v.y, v.z, 1.1 * (1 - k * 0.4), 0, v, 1 - k * k, Math.max(0, l.rank)); return; }
    // hochspringen, aufsetzen, einmal nachfedern, dann schweben
    const arc = pop < 1 ? Math.sin(pop * Math.PI) * 1.15 : 0, hop = pop >= 1 && t < POP + 0.22 ? Math.sin(((t - POP) / 0.22) * Math.PI) * 0.16 : 0, lift = l.float ? Math.min(1, Math.max(0, t - POP) / 0.45) : 0, bob = l.float ? Math.sin(T * 1.9 + v.seed * 6.283) * 0.07 : 0, base = l.float ? l.y * (0.45 + 0.55 * lift * lift * (3 - 2 * lift)) : 0;
    v.y = rest + base + arc + hop + bob * lift; const s = l.scale * Math.min(1, 0.25 + pop * 1.1), ang = l.model === 'ember' ? 0.785 + Math.sin(T * 1.7 + v.seed * 6) * 0.65 : l.float ? T * l.spin + v.seed * 6.283 + (1 - pop) * 7 : v.seed * 6.283;
    body(l, v.x, v.y, v.z, ang, l.float ? (1 - pop) * 5 : 0, l.float && l.rank >= 0 ? 0.16 : 0, s, v.soft);
    const on = Math.min(1, Math.max(0, t - POP * 0.75) / 0.35); if (on > 0) {
      if (l.rank >= 0) { const big = l.rank >= 4, h = (l.rank < 1 ? 0.9 : l.rank < 2 ? 1.6 : 2.4 + l.rank * 0.62 + (big ? 1.6 : 0)) * (0.3 + 0.7 * on); /* Gewöhnliches bleibt leise, Seltenes ruft */ sheet(1, v.x, rest + 0.05, v.z, 1.35 + l.rank * 0.17, 0, v, on, l.rank); sheet(0, v.x, rest + 0.04, v.z, 0.75 + l.rank * 0.12, h, v, on, l.rank); if (l.rank >= 2) sheet(2, v.x, v.y, v.z, 1.5 + l.rank * 0.16, 0, v, on * 0.9, l.rank); }
      else if (l.rank === -1) { sheet(2, v.x, v.y, v.z, 1.15, 0, v, on * 0.75, 0); sheet(1, v.x, rest + 0.05, v.z, 0.95, 0, v, on * 0.8, 0); }
    }
    if (l.light) ctx.lights.hold(v.x, v.y + 0.3, v.z, l.color, l.light * (0.4 + 0.6 * on), 4 + Math.max(0, l.rank) * 0.6);
    if (!v.landed && pop >= 1) { v.landed = true; kit.emit({ sprite: SPR.smoke, n: 4, x: v.x, y: rest + 0.12, z: v.z, r: 0.18, rim: true, speed: [0.8, 1.8], up: [0.1, 0.4], drag: 4, life: [0.35, 0.55], size: [0.28, 0.45], grow: 1.6, color: TINT.dust, color2: TINT.dustLo, alpha: 0.8 }); if (l.rank === -2) kit.debris({ shape: 'slab', n: 4, x: v.x, y: rest + 0.2, z: v.z, speed: [0.6, 1.6], up: [1.6, 3], life: [0.6, 0.9], size: [0.06, 0.1], color: '#ffd65a', lo: '#8a5210', hdr: 1.15 }); if (l.rank >= 2) kit.rise({ shape: 'crystal', n: 3 + l.rank, x: v.x, z: v.z, r: 0.45, rim: true, even: true, lean: [0.35, 0.6], life: [0.6, 0.9], size: [0.3, 0.5 + l.rank * 0.06], width: 0.16, color: l.color, lo: '#1c1230', hdr: 1.15 }); if (l.rank >= 2) { kit.emit({ sprite: SPR.streak, n: 6 + l.rank * 5, x: v.x, y: rest + 0.2, z: v.z, r: 0.2, speed: [1.5, 3 + l.rank * 0.6], up: [2, 5], gravity: 9, drag: 1, life: [0.35, 0.8], size: [0.08, 0.17], color: '#ffffff', color2: l.color, hdr: 2, stretch: 2.4 }); } if (l.rank >= 4) kit.decal({ sprite: SPR.ring, x: v.x, z: v.z, r: 2.4, color: l.color, life: 0.5, from: 0.1, hdr: 1.7 }); }
    if (l.rank >= 3 && (v.emit -= dt) <= 0) { v.emit = l.rank >= 4 ? 0.14 : 0.32; kit.emit({ sprite: l.rank >= 4 ? SPR.star : SPR.glow, n: 1, x: v.x, y: rest + 0.2, z: v.z, r: 0.55, speed: [0, 0.15], up: [0.8, 1.9], life: [0.8, 1.5], size: [0.09, 0.19], color: '#fff6e2', color2: l.color, hdr: 1.9, spin: 1.5 }); }
  }
  return {
    handle(e, s) {
      if (e.type !== 'pickup') return; const a = s.state.actors.find((q) => q.id === e.playerId); if (!a) return; let best: Vis | null = null, bd = 9;
      for (const v of live.values()) { if (v.pull >= 0 || v.seen === tick) { if (v.pull >= 0) continue; } const d = Math.hypot(v.x - a.x, v.z - a.z); if (d < bd && s.state.pickups.every((p) => p.id !== v.id)) { bd = d; best = v; } }
      if (best) { best.pull = 0; best.hero = a.id; best.sx = best.x; best.sy = best.y; best.sz = best.z; }
    },
    update(dt, s) {
      time.value = (time.value + dt) % 3600; tick++; light.begin(); solids.begin(); if (s) stock(s); gear?.begin();
      if (s) for (const p of s.state.pickups) {
        if ((p.ownerId && p.ownerId !== s.localId) || p.t < -1) continue; let v = live.get(p.id);
        if (!v) { const l = lookOf(p), tint = new THREE.Color(l.color); live.set(p.id, (v = { id: p.id, l, tint, soft: l.rank >= 0 ? tint.clone().lerp(new THREE.Color(1, 1, 1), 0.18) : new THREE.Color(1, 1, 1), x: p.x, y: 0, z: p.z, age: p.t, seed: (p.id * 0.618) % 1, seen: tick, landed: p.t > POP + 0.3, emit: 0, pull: -1, hero: 0, sx: 0, sy: 0, sz: 0 })); }
        const k = 1 - Math.exp(-22 * dt); v.x = lerp(v.x, p.x, k); v.z = lerp(v.z, p.z, k); v.age = Math.max(v.age + dt, p.t); v.seen = tick;
      }
      for (const v of live.values()) {
        if (v.seen !== tick && v.pull < 0) { // ohne Ereignis verschwunden: zum nächsten Helden, sonst einfach weg
          let best = 0, bd = 3.5; if (s) for (const a of s.state.actors) if (a.kind === 'player') { const d = Math.hypot(a.x - v.x, a.z - v.z); if (d < bd) { bd = d; best = a.id; } } if (!best) { live.delete(v.id); continue; } v.pull = 0; v.hero = best; v.sx = v.x; v.sy = v.y; v.sz = v.z; }
        if (v.pull >= 0) {
          v.pull += dt; const a = s ? actorOf(s.state.actors, v.hero) : undefined; if (v.pull >= PULL || !a || !s) { if (a) kit.emit({ sprite: SPR.streak, n: 5 + Math.max(0, v.l.rank) * 3, x: a.x, y: a.y + 1.1, z: a.z, r: 0.2, speed: [0.6, 2], up: [0.5, 2.4], gravity: 3, life: [0.25, 0.5], size: [0.06, 0.13], color: '#ffffff', color2: v.l.color, hdr: 1.8, stretch: 2 }); live.delete(v.id); continue; }
          const k = (v.pull / PULL) ** 2; v.x = lerp(v.sx, lerp(a.px, a.x, s.alpha), k); v.z = lerp(v.sz, lerp(a.pz, a.z, s.alpha), k); v.y = lerp(v.sy, a.y + 1.15, k) + Math.sin(k * Math.PI) * 0.5;
        }
        draw(v, dt);
      }
      light.end(); solids.end(); gear?.end();
    },
    reset() { place = ''; clearGear(); live.clear(); light.begin(); light.end(); solids.begin(); solids.end(); },
    dispose() { clearGear(); live.clear(); light.dispose(); solids.dispose(); },
  };
}
