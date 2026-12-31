import { ZoneMotion } from './zoneMotion';
/** Bodenzonen: gezeichnete Flächen je Aussehen, dazu Flammen, Kristalle, Kuppeln, Licht und Partikel; klingen nach dem Ende aus. */
import * as THREE from 'three';
import type { Actor, Shape, Zone } from '../../contracts/sim';
import { damp, lerp, lerpAngle } from '../../core/math';
import { AREA_N, areaReach, areaVert, bandGeometry, drawMaterial, InstMesh, PAL_VERT, palHex, palIndex, SolidBatch, writeShape, zoneUniforms } from './zonesGl';
import { GROUND_EDGE, GROUND_FRAG, GROUND_STYLE } from './zonesGround';
import { TINT } from './palette';
import { createRelease, hasColumn, releaseOf, spot } from './zonesRelease';
import { namedLook, zoneLook, type ZoneLook } from './zonesLooks';
import { briarGeometry, ZONE_SOLID, zoneGeometries } from './zonesModels';
import { DOME_FRAG, DOME_VERT, domeGeometry, FORM, hullGeometry, UPRIGHT, UPRIGHT_FRAG, UPRIGHT_VERT } from './zonesUpright';
import { drawFrost, fireFrost, isFrost, preFrost, streamFrost } from './zonesFrost';
import { DoorZones, isDoor, type DoorVis, type DrawFloor } from './zonesDoors';
import { HuntZones, isHunt } from './zonesHunts';
import { isLight, LightZones } from './zonesLight';
import { SeaZones, isSeaZone } from './zonesSea';
import { isDawn, DawnZones } from './zonesMorningFoes';
import { drawMorning, inView, streamMorning } from './zonesMorning';
import { UnderZones, isUnder } from './zonesUnder';
import { BRIAR, BRIAR_CAP, briarEach, drawZoneForm, tideEnds } from './zonesForms';
import { actorOf } from './pool';
import { reportDanger } from './telegraphs';
import { SPR, type FxKit, type FxModule } from './types';

/** Ein aufgestellter Teil: Ort relativ zur Zone, Größe, Zufall */
interface Bit { x: number; z: number; s: number; k: number; rot: number; tilt: number; up: boolean; kind: number; /** Abstand zur Mitte als Anteil der Reichweite */ far: number }
interface Vis {
  /** Name laut Simulation: Eine Falle schnappt zu, ohne eine neue Fläche zu werden */ name: string; aux: DoorVis['aux'];
  id: number; look: ZoneLook; shape: Shape; x: number; y: number; z: number; rot: number; foe: boolean; owner: number; seed: number; bits: Bit[];
  /** Laufrichtung wandernder Hügel */ head: number; /** Zeit seit dem Scharfwerden */ age: number; /** Einschlag statt Dauerfläche */ burst: boolean; /** Ausklang: Zeit seit dem Ende, -1 = lebt */ out: number; /** Restzeit laut Simulation */ left: number; progress: number; seen: number; /** Pelze laut Schlagwort */ layers: number; /** Abschwächung in einer größeren Kuppel 0..1, weich nachgeführt; -1 = noch nie gezeichnet */ over: number; emit: number; area: number; reach: number;
}
const BURST = 0.7, FADE = 0.55, SNAP = 0.45, white = new THREE.Color(1, 1, 1), tint = new THREE.Color(1, 1, 1);
const frac = (n: number) => n - Math.floor(n), rnd = (a: number, b: number) => frac(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
const outBack = (t: number) => { t = Math.min(1, Math.max(0, t)) - 1; return 1 + t * t * (2.6 * t + 1.6); };

const SPOT = { x: 0, z: 0 };
/** Punkt in der Trefferform; u, v in 0..1. Gilt bis zum nächsten Aufruf. */
function inShape(s: Shape, u: number, v: number, rim: boolean): { x: number; z: number } {
  if (s.k === 'rect') { SPOT.x = (u - 0.5) * s.w * 0.86; SPOT.z = (s.offset ?? 0) + s.l * (0.08 + v * 0.84); return SPOT; }
  const inner = s.k === 'ring' ? s.inner + 0.15 : 0, R = Math.max(inner, s.r - 0.22), r = rim ? R * (0.86 + 0.12 * v) : Math.sqrt(inner * inner + (R * R - inner * inner) * v), a = s.k === 'cone' ? (u - 0.5) * s.arc * 0.92 : u * Math.PI * 2;
  SPOT.x = Math.sin(a) * r; SPOT.z = Math.cos(a) * r + (s.k === 'circle' ? s.offset ?? 0 : 0); return SPOT;
}
/** Gegnerische Fläche, die wehtut: `mark` heißt Ding oder Anzeige */ const harms = (z: Zone) => z.team === 'foes' && !z.tags.includes('mark');
/** `layers:N` */ const layersOf = (z: Zone) => { for (const t of z.tags) if (t.startsWith('layers:')) return +t.slice(7) || 0; return 0; };
const areaOf = (s: Shape) => (s.k === 'rect' ? s.l * s.w : s.k === 'cone' ? (s.arc / 2) * s.r * s.r : Math.PI * (s.r * s.r - (s.k === 'ring' ? s.inner * s.inner : 0)));

export function createZones(kit: FxKit, /** aus `zoneSteps` */ models = zoneGeometries()): FxModule {
  const { ctx } = kit, time = { value: 0 }, u = zoneUniforms(ctx, time), sc = ctx.scene, dense = 0.45 + 0.55 * ctx.q.particles;
  const ground = new InstMesh(sc, bandGeometry(AREA_N), drawMaterial(u, areaVert(GROUND_EDGE, ...PAL_VERT), GROUND_FRAG), 72, ['iPos', 'iShp', 'iSt', 'iEx'], 2), G = ground.data, ups = new InstMesh(sc, hullGeometry(), drawMaterial(u, UPRIGHT_VERT, UPRIGHT_FRAG), 260, ['iPos', 'iSz', 'iEx'], 7), U = ups.data;
  const domes = new InstMesh(sc, domeGeometry(), drawMaterial(u, DOME_VERT, DOME_FRAG, { side: THREE.FrontSide }), 10, ['iPos', 'iSt'], 8), O = domes.data, solids = new SolidBatch(ctx, models, 180), briars = new SolidBatch(ctx, [briarGeometry()], BRIAR_CAP, false);
  const live = new Map<number, Vis>(), release = createRelease(kit), eye = new THREE.Vector3(); let tick = 0;
  const put = (kind: number, x: number, y: number, z: number, ry: number, rx: number, rz: number, s: number, sy: number) => solids.put(kind, x, y, z, ry, rx, rz, s, white, sy);

  BRIAR.put = (x, y, z, ry, rx, rz, s, sy) => briars.put(0, x, y, z, ry, rx, rz, s, white, sy);
  const upright = (kind: number, x: number, y: number, z: number, w: number, h: number, seed: number, a: number, pal: number, phase = 0, lean = 0, hdr = 1) => { const o = ups.push(); if (o < 0) return; U[o] = x; U[o + 1] = y; U[o + 2] = z; U[o + 3] = kind; U[o + 4] = w; U[o + 5] = h; U[o + 6] = seed; U[o + 7] = a; U[o + 8] = pal; U[o + 9] = phase; U[o + 10] = lean; U[o + 11] = hdr; };
  let actors: readonly Actor[] | null = null;
  function plan(v: Vis) {
    const l = v.look, add = (n: number, up: boolean, rim: boolean) => { for (let i = 0; i < n; i++) { const { x, z } = inShape(v.shape, frac(i * 0.618 + v.seed), rnd(i + v.seed * 9, 1.7), rim), k = rnd(i, v.seed + 3); v.bits.push({ x, z, s: 0.55 + 0.8 * rnd(i + 5, v.seed), k, rot: k * 6.283, tilt: (rnd(i + 2, v.seed + 7) - 0.5) * 0.6, up, kind: i, far: Math.hypot(x, z) / Math.max(0.5, v.reach) }); } };
    const ring = l.ground === 'fire' && !v.foe && v.shape.k !== 'rect'; // eigenes Feuer brennt nur am Rand
    if (l.up) { const n = ring ? Math.max(5, Math.round(v.reach * 4.4 * dense)) : Math.min(v.burst ? 14 : 20, Math.max(3, Math.round(v.area * (l.upN ?? 1) * (l.ground === 'fire' ? 0.6 : 1) * dense))); add(n, true, ring || !!l.upRim); }
    if (l.solid === 'jaw') v.bits.push({ x: 0, z: 0, s: 1.15, k: 0, rot: 0, tilt: 0, up: false, kind: 0, far: 0 }); else if (l.solid) add(Math.min(22, Math.max(3, Math.round(v.area * (l.solidN ?? 1) * (0.6 + 0.4 * dense)))), false, l.solid === 'ice');
  }
  function begin(z: Zone): Vis {
    const look = zoneLook(z), burst = z.life <= SNAP && z.progress === undefined, v: Vis = { name: z.look, aux: null, id: z.id, look, shape: z.shape, x: z.x, y: ctx.heightAt(z.x, z.z), z: z.z, rot: z.rot, foe: harms(z), owner: z.ownerId, seed: frac(z.id * 0.7548) * 7, bits: [], head: z.rot, age: Math.max(0, z.t - z.arm), burst, out: -1, left: 1, progress: z.progress ?? -1, seen: tick, layers: layersOf(z), over: -1, emit: 0, area: areaOf(z.shape), reach: areaReach(z.shape) };
    if (burst && (look.solid === 'ice' || look.solid === 'rock' || look.solid === 'shade')) v.look = { ...look, solid: undefined }; /* Einschläge werfen ihren Stoff selbst auf */ plan(v); if (isDoor(look)) doors.fire(v, look.door); else if (isHunt(look)) hunts.fire(v, look.hunt); else if (isLight(look)) lights.fire(v, look.sun); else if (isSeaZone(look)) { seas.fire(v, look.sea); if (look.ground === 'fire') release(v, look, time.value, burst, false); } else if (isDawn(look)) dawns.fire(v, look.dawn); else if (isUnder(look)) unders.fire(v, look.under); else if (isFrost(look)) fireFrost(kit, v, look.frost); else if (!look.quiet && (burst || (v.age < 0.12 && z.progress === undefined && (v.foe || look.ground === 'fire')))) release(v, look, time.value, burst, !!(look.form || look.bare)); return v;
  }
  /** sparsamer Dauerstrom, etwa jede Zehntelsekunde ein Stoß */
  function stream(v: Vis) {
    if (v.look.morn) return streamMorning(kit, v);
    if (isDoor(v.look)) { doors.stream(v, v.look.door, Math.max(0, v.progress)); if (v.look.door !== 'coals') return; }
    if (isHunt(v.look)) { hunts.stream(v, v.look.hunt); return; }
    if (isLight(v.look)) { lights.stream(v, v.look.sun); return; }
    if (isSeaZone(v.look)) { seas.stream(v, v.look.sea); return; }
    if (isDawn(v.look)) { dawns.stream(v, v.look.dawn); return; }
    if (isUnder(v.look)) { unders.stream(v, v.look.under); return; }
    if (isFrost(v.look)) { streamFrost(kit, v, v.look.frost); return; }
    const [core, main] = palHex(v.look.pal), s = v.shape, r = s.k === 'rect' ? Math.min(s.l, s.w) * 0.5 : s.r, off = s.k === 'rect' ? (s.offset ?? 0) + s.l / 2 : s.k === 'circle' ? s.offset ?? 0 : 0, x = v.x + Math.sin(v.rot) * off, z = v.z + Math.cos(v.rot) * off, y = v.y + 0.12; if (v.look.ground === 'wave') return front(v); if (s.k === 'ring' && s.r > 9) return; if (v.look.sky) sky(v, r, main);
    switch (v.look.ground) {
      case 'fire': kit.emit({ sprite: SPR.streak, n: 2, x, y, z, r: r * 0.8, speed: [0, 0.5], up: [1.4, 3], life: [0.6, 1.2], size: [0.05, 0.11], color: core, color2: main, hdr: 2, stretch: 1.6 }); break;
      case 'vortex': kit.emit({ sprite: SPR.streak, n: 3, x, y: y + 0.25, z, r: r * 0.95, rim: true, speed: [-r * 1.5, -r * 1.1], up: [0, 0.4], life: [0.5, 0.7], size: [0.09, 0.17], color: main, color2: core, hdr: 1.6, stretch: 3 }); break;
      case 'frost': kit.emit({ sprite: SPR.star, n: 1, x, y: y + 0.3, z, r: r * 0.8, speed: [0, 0.2], up: [0.1, 0.5], life: [0.6, 1.1], size: [0.08, 0.16], color: core, hdr: 1.6, spin: 1 }); break;
      case 'heal': case 'soul': kit.emit({ sprite: v.look.ground === 'heal' ? SPR.star : SPR.glow, n: 1, x, y, z, r: r * 0.85, speed: [0, 0.15], up: [0.8, 1.6], life: [0.9, 1.4], size: [0.08, 0.17], color: core, color2: main, hdr: 1.7 }); break;
      case 'shadow': kit.emit({ sprite: SPR.ash, n: 1, x, y, z, r: r * 0.8, speed: [0, 0.3], up: [0.6, 1.4], life: [0.7, 1.2], size: [0.12, 0.24], color: main, color2: '#150524', hdr: 1.2, spin: 2 }); break;
      case 'storm': kit.emit({ sprite: SPR.streak, n: 2, x, y: y + 0.1, z, r: r * 0.9, speed: [0.5, 2], up: [1, 3], gravity: 8, life: [0.2, 0.4], size: [0.06, 0.12], color: core, hdr: 2.2, stretch: 2.5 }); break;
      case 'seal': if (v.progress > 0) kit.emit({ sprite: SPR.glow, n: v.progress >= 1 ? 3 : 1, x, y, z, r: r * 0.9, rim: true, speed: [-0.6, -0.1], up: [0.7, 1.8], life: [0.7, 1.2], size: [0.07, 0.15], color: core, color2: main, hdr: 2 }); break;
    }
  }
  /** Wolken kreisen am Rand hoch über der Fläche, zwischen ihnen zucken Vorblitze: man sieht, woher der Einschlag kommt */
  function sky(v: Vis, r: number, main: string) {
    if (Math.random() < 0.3) { const a = 3.93 + (Math.random() - 0.5) * 3.4, q = r * (0.9 + 0.2 * Math.random()); kit.forms.add({ kind: 'swath', x: v.x + Math.sin(a) * q, y: 2.1 + Math.random() * 0.7, z: v.z + Math.cos(a) * q, w: 1.8 + Math.random() * 2.2, h: 0.6 + 0.4 * Math.random(), pal: 'smoke', life: 1.3, rise: 0.3, vx: Math.cos(a) * r * 0.3, vz: -Math.sin(a) * r * 0.3, grow: 1.25, alpha: 0.75 }); } // drei bis vier flache Wolken, nur an der abgewandten Seite
    if (Math.random() < 0.3) { const a = 3.93 + (Math.random() - 0.5) * 2.6, b = a + 0.4 + Math.random() * 0.5; kit.beam(v.x + Math.sin(a) * r * 0.95, v.y + 2.2, v.z + Math.cos(a) * r * 0.95, v.x + Math.sin(b) * r * 0.95, v.y + 2.6, v.z + Math.cos(b) * r * 0.95, main, 0.08, 0.16, 0.7); }
  }
  /** Laufende Welle: an der Front brechen Schollen, Zacken oder Gischt auf */
  function front(v: Vis) {
    const s = v.shape, kind = releaseOf(v.look), n = Math.min(5, 2 + v.area * 0.08); for (let i = 0; i < n; i++) { const q = spot(v, Math.floor(rnd(time.value * 60, i) * 97), 97, 0.35); if (kind === 'water') { kit.debris({ shape: 'drop', n: 1, x: q.x, y: 1.1, z: q.z, dir: v.rot, spread: 0.7, speed: [1, 4], up: [2, 5], life: [0.5, 0.8], size: [0.1, 0.24], color: '#a8def0', lo: '#2d5f78' }); continue; }
      const stone = kind === 'stone'; kit.rise({ shape: stone ? 'slab' : 'spike', n: 1, x: q.x, z: q.z, dir: s.k === 'rect' ? v.rot : undefined, lean: stone ? [0.4, 0.9] : [0.1, 0.4], time: 0.07, life: [0.45, 0.7], size: stone ? [0.3, 0.5] : [0.6, 1.1], width: 0.16, color: stone ? '#b8aeb8' : kind === 'fire' ? '#d8743a' : '#7440b4', lo: stone ? '#4a4456' : kind === 'fire' ? '#2a1414' : '#120620' }); kit.emit({ sprite: SPR.smoke, n: 1, x: q.x, y: 0.3, z: q.z, r: 0.2, up: [0.4, 1], life: [0.4, 0.7], size: [0.45, 0.8], grow: 1.5, color: stone ? TINT.dust : '#2a0f48', color2: stone ? TINT.dustLo : TINT.ink, alpha: 0.85 }); }
  }
  /** Aufrechte Körper aus einem Stück: Wassersäule, Wellenwand */
  function bodies(v: Vis, env: number, pal: number, sn: number, cs: number) {
    const s = v.shape, l = v.look; if (l.form || l.door || l.hunt || l.sun || l.sea || l.dawn || l.under) return; /* zonesForms.ts, zonesDoors.ts, zonesHunts.ts und zonesLightzonesMorningFoes.ts stellen den Körper */ if (v.burst && hasColumn(l)) { const p = v.age / BURST, up = outBack(v.age / 0.13), m = s.k === 'rect' ? Math.max(1, Math.round(s.l / Math.max(1.4, s.w))) : 1; for (let i = 0; i < m; i++) { const q = spot(v, i, m, s.k === 'rect' ? s.w / 2 : 0), w = Math.min(3.2, s.k === 'rect' ? s.w * 1.3 : s.k === 'ring' ? 1.6 : s.r * 1.55); if (s.k === 'circle') { q.x = v.x - s.r * 0.22; q.z = v.z - s.r * 0.22; } /* knapp hinter der Mitte: der Getroffene bleibt sichtbar */ upright(FORM.column, q.x, v.y - 0.1, q.z, w, (2.1 + w * 0.7) * up * (1 - 0.35 * p * p), frac(v.seed + i * 0.37), 1, pal, p); } }
    else if (l.ground === 'wave' && s.k === 'rect' && l.pal === 'water') { const mid = (s.offset ?? 0) + s.l * 0.45; upright(FORM.wave, v.x + sn * mid, v.y - 0.1, v.z + cs * mid, s.w, 2.1 * Math.min(1, v.age * 5) * env, v.x * cs - v.z * sn, Math.min(1, env * 2), pal, 3, v.rot); }
  }
  function draw(v: Vis, dt: number) {
    if (v.look.morn && ctx.u?.uFocus && !inView(v, ctx.u.uFocus.value)) return; const l = v.look, dying = v.out >= 0, total = v.burst ? BURST : 0, env = v.burst ? Math.max(0, 1 - Math.max(0, v.age - 0.12) / (total - 0.12)) : dying ? Math.max(0, 1 - v.out / (l.fade ?? FADE)) : 1, pal = palIndex(l.pal), sn = Math.sin(v.rot), cs = Math.cos(v.rot);
    const o = l.hide || (l.quiet && v.burst) ? -1 : ground.push(); if (o >= 0) { G[o] = v.x; G[o + 1] = v.y + 0.04; G[o + 2] = v.z; G[o + 3] = v.rot; writeShape(G, o + 4, v.shape); G[o + 8] = env; G[o + 9] = v.burst ? Math.min(1, v.age / BURST) : -1; G[o + 10] = v.foe && l.ground !== 'seal' && !l.calm ? 1 : 0; G[o + 11] = Math.max(0, v.progress); G[o + 12] = GROUND_STYLE[l.ground]; G[o + 13] = pal; G[o + 14] = v.seed; G[o + 15] = v.age; }
    if (o >= 0 && l.door) { G[o + 1] = G[o + 1]! + doors.lift(v, l.door); G[o + 11] = doors.level(v, l.door, v.left); }
    if (o >= 0 && l.hunt) hunts.paint(v, l.hunt, G, o);
    if (o >= 0 && l.sun) lights.paint(v, l.sun, G, o);
    if (o >= 0 && l.dawn) dawns.paint(v, l.dawn, G, o);
    bodies(v, env, pal, sn, cs);
    for (const b of v.bits) {
      const x = v.x + cs * b.x + sn * b.z, z = v.z - sn * b.x + cs * b.z, far = b.far, grow = outBack((v.age - far * 0.16) / 0.26);
      if (b.up) {
        const small = l.ground === 'fire' ? Math.min(1, 0.35 + v.reach * 0.24) : 1, w = (l.upSize?.[0] ?? 0.7) * small, h = (l.upSize?.[1] ?? 1) * small; if (l.up === 'curl') { const ph = frac(time.value * 0.22 + b.k), a = Math.min(1, ph * 5) * env; upright(UPRIGHT.curl, x + Math.sin(b.rot) * ph * 0.5, v.y - 0.35 + ph * 0.75, z + Math.cos(b.rot) * ph * 0.5, w * b.s * (0.6 + ph * 0.7), h * b.s * (0.6 + ph * 0.7), b.k, a * 0.92, pal, ph); }
        else { const k = v.burst ? Math.min(1, v.age * 9) * Math.max(0, 1 - v.age / BURST) * 1.5 : grow * (0.25 + 0.75 * env) * (env <= 0 ? 0 : 1), bob = l.up === 'wisp' ? 0.25 + 0.2 * Math.sin(time.value * 1.6 + b.rot) : 0; if (k > 0.02) upright(UPRIGHT[l.up!], x, v.y + bob, z, w * b.s * (0.5 + 0.5 * k), h * b.s * k * (1.12 - 0.4 * far), b.k, Math.min(1, env * 2.2), pal, 0, b.tilt * 0.25, v.burst ? 1.2 : 1); }
      } else if (l.solid === 'arrow') { // fällt schräg ein, steckt, verschwindet
        const cyc = v.burst ? v.age / 0.6 : time.value * 0.95 + b.k * 3, ph = v.burst ? Math.min(1, cyc) : frac(cyc), n = Math.floor(cyc), rx = frac(b.k * 13.7 + n * 0.37), rz = frac(b.k * 5.1 + n * 0.71), { x: ax, z: az } = inShape(v.shape, rx, rz, false), X = v.x + cs * ax + sn * az, Z = v.z - sn * ax + cs * az, fall = Math.min(1, ph / 0.22), hgt = (1 - fall) * 9; if (dying && ph < 0.22) continue;
        solids.put(ZONE_SOLID.arrow, X - hgt * 0.25, v.y + 0.02 + hgt, Z - hgt * 0.12, 1.12, Math.PI / 2 - 0.27, 0, 1.15 * (ph > 0.85 ? (1 - ph) / 0.15 : 1) * env);
      } else if (l.solid === 'jaw') solids.put(ZONE_SOLID.jaw, x, v.y + 0.02, z, v.seed, 0, 0, 1.25 * outBack(v.age / 0.12) * Math.min(1, env * 4), tint, 1.25 * (0.35 + 0.9 * outBack(v.age / 0.1)) * Math.min(1, env * 4));
      else { const ice = l.solid === 'ice', sh = l.solid === 'shade', kind = ice ? b.kind % 3 : sh ? ZONE_SOLID.shadeSpike : ZONE_SOLID.rockA + (b.kind & 1), hop = !ice && !sh ? Math.sin(Math.min(1, v.age / 0.4) * 3.14) * 0.55 * b.s * (1 - far * 0.5) : 0, k = v.burst ? outBack(v.age / 0.14) * Math.min(1, env * 3) : grow * Math.min(1, env * 1.6), base = ice ? (v.burst ? 1.25 : 0.95) : 0.9; if (k <= 0.01) continue; tint.setScalar(1);
        solids.put(kind, x, v.y - 0.04 + hop, z, b.rot, Math.cos(b.rot - v.rot) * 0.3 * far + (hop ? b.tilt * 2 : 0), b.tilt * 0.5, b.s * base * (1.1 - 0.35 * far * (ice ? -0.4 : 1)), tint, b.s * base * k * (1.15 - 0.3 * far)); }
    }
    if (l.door) doors.draw(v, l.door, env, pal, Math.max(0, v.progress));
    if (l.morn) drawMorning(v, l.morn, env, pal, upright);
    if (l.hunt) hunts.draw(v, l.hunt, env, pal);
    if (l.sun) lights.draw(v, l.sun, env, pal);
    if (l.sea) seas.draw(v, l.sea, env);
    if (l.dawn) dawns.draw(v, l.dawn, env);
    if (l.under) unders.draw(v, l.under, env);
    if (l.frost) drawFrost(v, l.frost, env, pal, time.value, upright, put);
    if (l.form) drawZoneForm(v, env, l.formPal ? palIndex(l.formPal) : pal, l.form === 'tide' ? tideEnds(v, live.values()) : 0, l.form === 'gaze' ? ctx.figure(v.owner)?.socket('head', eye) ?? null : null, upright, put);
    if (l.bolt) { const k = v.age < 0.34 ? 1 - v.age / 0.34 : 0; if (k > 0) upright(UPRIGHT.bolt, v.x, v.y, v.z, 2.6, 11, frac(v.seed), Math.min(1, k * 2.2), pal); }
    if (l.dome && v.shape.k !== 'rect') { const d = domes.push(); if (d >= 0) { O[d] = v.x; O[d + 1] = v.y; O[d + 2] = v.z; O[d + 3] = v.shape.r * (0.7 + 0.3 * outBack(v.age / 0.3)); O[d + 4] = pal; O[d + 5] = v.burst ? env : dying ? env * env : Math.min(1, v.age * 5); let over = 0; for (const q of live.values()) if (q !== v && q.look.dome && q.out < 0 && q.shape.k !== 'rect' && (q.shape.r > v.shape.r || (q.shape.r === v.shape.r && q.id < v.id)) && Math.hypot(q.x - v.x, q.z - v.z) < q.shape.r) over++; over = Math.min(1, over * 0.75); O[d + 6] = v.over = v.over < 0 ? over : damp(v.over, over, 7, dt); /* Mitte liegt in einer größeren Kuppel: fast nur noch Linien, sonst verschwinden die Helden darin */ O[d + 7] = v.age; } }
    if (l.ground === 'seal' && v.progress >= 1 && !dying) for (let i = 0; i < 6; i++) { const a = i * 1.047 + time.value * 0.25; upright(UPRIGHT.rays, v.x + Math.sin(a) * v.reach * 0.9, v.y, v.z + Math.cos(a) * v.reach * 0.9, 1.1, 2.1, i * 0.17, 0.9, pal, 0, 0, 1.2); }
    const li = l.light ?? 0; if (li && !(v.shape.k === 'ring' && v.shape.r > 9)) { const fl = l.ground === 'fire' ? 0.8 + 0.2 * Math.sin(time.value * 13 + v.seed) * Math.sin(time.value * 7.7) : l.ground === 'storm' ? 0.4 + 0.6 * rnd(Math.floor(time.value * 14), v.seed) : 1, gain = l.ground === 'seal' ? 0.4 + 2 * Math.max(0, v.progress) : 1; ctx.lights.hold(v.x + sn * (v.shape.k === 'rect' ? v.shape.l / 2 : 0), v.y + 1, v.z + cs * (v.shape.k === 'rect' ? v.shape.l / 2 : 0), palHex(l.pal)[1], li * fl * gain * env, 3.5 + v.reach * 1.6); }
    if (!v.burst && !dying) { v.emit -= dt; if (v.emit <= 0) { v.emit = 0.11 / Math.min(1.6, 0.6 + v.area * 0.05); stream(v); } }
  }
  const floorOf: DrawFloor = (x, y, z, rot, s, style, pal, a, level, foe, seed) => { const o = ground.push(); if (o < 0) return; G[o] = x; G[o + 1] = y; G[o + 2] = z; G[o + 3] = rot; writeShape(G, o + 4, s); G[o + 8] = a; G[o + 9] = -1; G[o + 10] = foe ? 1 : 0; G[o + 11] = level; G[o + 12] = GROUND_STYLE[style]; G[o + 13] = palIndex(pal); G[o + 14] = seed; G[o + 15] = 9; }, doors = new DoorZones(kit, upright, put, floorOf), hunts = new HuntZones(kit, upright, put, floorOf), lights = new LightZones(kit, upright, put, floorOf), seas = new SeaZones(kit, upright, put, floorOf), dawns = new DawnZones(kit, upright, put, floorOf), unders = new UnderZones(kit, upright, put);
  const motion = new ZoneMotion();
  return {
    update(dt, s) {
      time.value = (time.value + dt) % 3600; tick++; ground.begin(); ups.begin(); domes.begin(); solids.begin(); briars.begin(); solids.limit = solids.cap - 48; /* Reserve für die Körper der Rezepte */ let fields = 0; for (const v of live.values()) if (v.look.form === 'briar') fields++; BRIAR.each = briarEach(fields); actors = s?.state.actors ?? null; hunts.frame(dt); lights.frame(dt, actors); seas.frame(dt); dawns.frame(dt, s); unders.frame(dt); doors.frame(dt, s, ctx.heightAt, ctx.u?.uFocus?.value ?? eye);
      if (s) for (const z of s.state.zones) {
        if (z.t < z.arm) { const n = namedLook(z.look), f = n?.frost; if (n?.dawn) dawns.pre(z, n.dawn, ctx.heightAt(z.x, z.z)); if (n?.hunt) hunts.pre(z, n as ZoneLook & { hunt: NonNullable<ZoneLook['hunt']> }, ctx.heightAt(z.x, z.z)); if (n?.sun) lights.pre(z, n as ZoneLook & { sun: NonNullable<ZoneLook['sun']> }, ctx.heightAt(z.x, z.z)); if (n?.sea) seas.pre(z, n as ZoneLook & { sea: NonNullable<ZoneLook['sea']> }, ctx.heightAt(z.x, z.z)); if (n?.under) unders.pre(z, n as ZoneLook & { under: NonNullable<ZoneLook['under']> }, ctx.heightAt(z.x, z.z)); if (n?.door) doors.pre(z, n as ZoneLook & { door: NonNullable<ZoneLook['door']> }, ctx.heightAt(z.x, z.z)); if (f) preFrost(z, f, ctx.heightAt(z.x, z.z), time.value, kit, upright, put); continue; } if (harms(z) && z.progress === undefined && !namedLook(z.look)?.calm) reportDanger(kit, z.x, z.z, z.rot, z.shape); let v = live.get(z.id); if (!v) live.set(z.id, (v = begin(z)));
        if (v.name !== z.look) { v.name = z.look; v.look = zoneLook(z); v.foe = z.team === 'foes'; v.aux = null; v.bits.length = 0; }
        if (v.look.hunt) v.foe = harms(z); /* die Pfahlreihe steht nach dem Aufbrechen nur noch im Weg */ if (v.look.door === 'hole') v.foe = !z.tags.includes('taken'); /* steckt Hakon darin, droht dort nichts mehr */ v.seen = tick; v.left = Math.min(1, Math.max(0, (z.arm + z.life - z.t) / Math.max(0.1, z.life))); v.shape = v.look.door === 'fume' ? doors.smooth(v, z.shape) : z.shape; const m = motion.at(z, s.state.tick, s.alpha); v.rot = m.rot; if (z.progress !== undefined) v.progress = z.progress; const f = z.followId ? actorOf(s.state.actors, z.followId) : undefined;
        const nx = f ? lerp(f.px, f.x, s.alpha) : m.x, nz = f ? lerp(f.pz, f.z, s.alpha) : m.z; if (f || nx !== v.x || nz !== v.z) v.y = ctx.heightAt(nx, nz); /* wandernde Flächen folgen dem Gelände, sonst versinken sie */ if (v.look.frost === 'mound') v.rot = v.head = Math.hypot(nx - v.x, nz - v.z) > 0.004 ? lerpAngle(v.head, Math.atan2(nx - v.x, nz - v.z), Math.min(1, dt * 9)) : v.head; /* der Hügel zeigt, wohin er kriecht */ v.x = nx; v.z = nz;
      }
      // Finsternis und Tageslicht zuunterst, dann Dauerflächen, Einschläge zuletzt (liegen oben)
      for (let pass = 0; pass < 3; pass++) for (const v of live.values()) { if (pass !== (v.burst ? 2 : v.look.ground === 'dusk' || v.look.morn ? 0 : 1)) continue; v.age += dt; if (v.seen !== tick) v.out = v.out < 0 ? 0 : v.out + dt; if (v.burst ? v.age >= BURST : v.out >= (v.look.fade ?? FADE)) { if (v.seen !== tick) { live.delete(v.id); continue; } if (v.burst) continue; } draw(v, dt); }
      solids.mesh.receiveShadow = doors.floor; solids.limit = solids.cap; if (s) kit.forms?.spare(s.state.actors, s.state.zones); kit.forms?.update(dt, upright, put); ground.end(); ups.end(); domes.end(); solids.end(); briars.end();
    },
    reset() { doors.reset(); motion.clear(); live.clear(); kit.forms?.clear(); for (const m of [ground, ups, domes, solids, briars]) { m.begin(); m.end(); } },
    dispose() { live.clear(); for (const m of [ground, ups, domes, solids, briars]) m.dispose(); },
  };
}
