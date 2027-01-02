import * as THREE from 'three';
import type { LevelMap, LightPlacement } from '../../contracts/sim';
import type { GameSession } from '../../contracts/app';
import type { QualitySettings } from '../quality';
import type { BakedTextures } from '../core/textures';
import { beamRegion, worldMaterial, type WorldMatOpts, type WorldUniforms } from '../core/world';
import { bakeLightMap, LiveLights, type LightPool } from '../core/lights';
import { damp } from '../../core/math';
import { engraveUniforms } from '../style/engraving';
import { depthShift } from '../core/size';
import { aimStages, stagePlan } from '../geo/stages';
import { clearPropCache, restProps, settleProps, wakeProps } from '../props';
import { fetchPlans, plansFor, planSteps } from '../props/plans';
import { closeFiles, propFiles } from '../props/imported';
import { accept, delivery } from '../props/pack';
import { itemsOf } from './propsFiles';
import { buildingLights } from '../props/buildings';
import { primerGeometry } from '../geo/primer';
import { fieldSteps, propY, type Field } from './field';
import type { Steps } from '../figures/core/tables';
import { groundKey, groundSteps } from './ground';
import { groundPrint, type GroundPrint } from './groundPrint';
import { trimming } from './clumps';
import { propFieldSteps } from './propField';
import { borderSteps } from './borders';
import { hallOf, hallTop } from './borders/hall';
import { liquidSteps  } from './liquids';
import { createGrass } from './grass';
import { createWeather } from './weather';
import { beamSteps } from './beam';
import { gatesSteps } from './gates';
import { interactableSteps } from './interactables';
import { propLight } from './propLights';
import { shadeMapSteps } from './shadeMap';
import { themeOf, type Theme } from './theme';
import { folkSteps } from './folk';
import { Occluders } from './occluders';
import { closeUp } from '../closeup';
import { lootAhead } from '../questCast';
import { SunFrame } from './sunFrame';
import { Sunrise } from './sunrise';
import type { EnvCtx, EnvModule, Placed } from './types';
import { createNpcFigure, npcMeasured, npcModelSteps } from '../figures';
import { hasFigure } from '../figures/packs';
import { useNpcs } from './objects/npc';
useNpcs({ has: hasFigure, make: createNpcFigure, prepare: npcModelSteps, ready: npcMeasured });

/** Verfinsterte Sonne: links oben im Bild, 50° hoch. Die Kamera dreht sich nie, daher fest in Weltkoordinaten. */
export const SUN_DIR = new THREE.Vector3(-Math.cos((50 / 180) * Math.PI), Math.sin((50 / 180) * Math.PI), 0);
/** Bildschirm-Oben auf dem Boden (Blickrichtung der festen Kamera) */
/** Hierher kommt man erst, wenn die Sonne frei ist: Sie scheint golden, nicht schwarz */ const FREE: readonly string[] = ['skychain', 'mistsea', 'undercity', 'morningland'];
const SCREEN_UP = new THREE.Vector3(-Math.SQRT1_2, 0, -Math.SQRT1_2);
/** So hoch steht die Lampe über der Mitte ihres Ausschnitts, m */ const HIGH_SUN = 38;
/** Warmes Papier aller Gebiete und die Welt, die es gerade durch ihr eigenes ersetzt */
const PAPER = engraveUniforms.uPaper.value.clone(); let paperBy: THREE.Group | null = null;
export interface Environment { /** Farbwelt; am Morgen wandert ihre Farbkorrektur mit der Sonne */ readonly theme: Theme; /** Farbkorrektur, falls sie sich seit dem letzten Bild geändert hat */ regrade(): Theme | null; /** Nur Inhaltspaket und Editor: liest Licht, Himmel und Nebel neu aus der geänderten Farbwelt */ retint(): void; readonly field: Field; readonly root: THREE.Group; readonly occluders: Occluders; update(dt: number, focus: THREE.Vector3, s: GameSession | null, cam: THREE.Camera): void; /** Bodenfenster: vor dem ersten Bild fertig machen, vor jedem weiteren nachdrucken, nach einem Kontextverlust von vorn */ readonly print: GroundPrint; /** Schalter für das Zuschneiden am Bildrand (clumps.ts), nur für die Laufprobe */ readonly trim: { off: boolean }; /** siehe `EnvModule.arrive` */ arrive(focus: THREE.Vector3, s: GameSession): Steps; dispose(): void }
export interface EnvDeps { scene: THREE.Scene; q: QualitySettings; u: WorldUniforms; tex: BakedTextures; lights: LightPool; /** über Kartenwechsel geteilte Weltmaterialien */ mats: Map<string, THREE.MeshLambertMaterial> }

/**
 * Baut aus einer LevelMap die vollständige Umgebung, in kleinen Schritten. Reihenfolge: Felder → Platzierungen → Lichtkarte → Netze.
 * Hört jemand mittendrin auf (`return()`), verschwindet das Halbfertige aus der Szene.
 */
export function* environmentSteps(d: EnvDeps, map: LevelMap): Steps<Environment> {
  const undo: (() => void)[] = []; let whole = false;
  try { const env = yield* raise(d, map, undo); whole = true; return env; } finally { if (!whole) for (const f of undo.reverse()) f(); }
}
/** Dateien der Karte (Dinge und Benutzbares) alle zugleich anfordern; gewartet wird nur auf die Baupläne, denn sie kennen die Namen. Während Figuren und Boden entstehen, sind die Dateien schon unterwegs. */
export function* askFiles(map: LevelMap): Steps { wakeProps(map.regionId); yield* planSteps(plansFor(map)); if (delivery.now) return; /* der Helfer kennt sie schon, danach muss niemand sie zur Probe auspacken */ for (const g of filesOf(map, themeOf(map))) { g.next(); g.return(); } }
const filesOf = (map: LevelMap, theme: Theme): Steps[] => itemsOf(map, theme).map((l) => propFiles(l, theme.id));
function* raise(d: EnvDeps, map: LevelMap, undo: (() => void)[]): Steps<Environment> {
  yield* planSteps(plansFor(map));
  const { scene, u, q } = d, theme = themeOf(map), root = new THREE.Group(), mats = d.mats, placed: Placed[] = [], lights: LightPlacement[] = map.lights.slice(), occluders = new Occluders(); scene.add(root); clearPropCache([map.regionId, 'hub']); undo.push(() => { scene.remove(root); occluders.dispose(); }); const field = yield* fieldSteps(map); yield* accept(); yield* settleProps(map.regionId); yield;
  const ctx: EnvCtx = { root, map, field, theme, q, u, tex: d.tex, occluders, files: (l) => propFiles(l, theme.id), loot: (s) => lootAhead(s.state.spec), place: (p) => placed.push(p), light: (l) => lights.push(l),
    material(w: WorldMatOpts = {}) { const o: WorldMatOpts = { ...w, dim: !beamRegion(map.regionId), ...(w.hole ? { smooth: q.tier !== 'low' } : {}) }, k = JSON.stringify([o.dim, o.hole, o.firm, o.side, o.key, o.transparent, o.local, o.hatch]); let m = mats.get(k); if (!m) mats.set(k, (m = worldMaterial(u, d.lights.skip, o))); return m; } };
  for (const p of map.props) { if (p.hidden) continue; placed.push({ kind: p.kind, variant: p.variant, x: p.x, z: p.z, rot: p.rot, scale: p.scale, y: propY(field, p) }); if (p.kind.startsWith('b_')) for (const b of buildingLights(p.kind, p.variant)) { const sn = Math.sin(p.rot), cs = Math.cos(p.rot); lights.push({ x: p.x + (b.dx * cs + b.dz * sn) * p.scale, z: p.z + (b.dz * cs - b.dx * sn) * p.scale, y: b.y * p.scale, color: b.color, intensity: b.intensity, range: b.range, flicker: b.flicker }); }
    const l = propLight(p, theme); if (l && !lights.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 1.8)) lights.push(l); }
  for (const g of filesOf(map, theme)) yield* g;
  const mods: EnvModule[] = []; undo.push(() => { for (const m of mods) m.dispose(); }); for (const make of [borderSteps, liquidSteps, (c: EnvCtx) => interactableSteps(c), gatesSteps, beamSteps, folkSteps]) { mods.push(yield* make(ctx)); yield; }
  // Orange auf Schneeblau druckt rosa: Feuerlicht dort zum Gelben ziehen
  if (theme.id === 'frostcrown') { const c = new THREE.Color(), y = new THREE.Color('#ffc23c'); lights.forEach((l, i) => { c.set(l.color); if (c.r <= c.b * 1.5) return; const color = `#${c.lerp(y, 0.6).getHexString()}`; if ('full' in l) l.color = color; /* wechselnde Lichter behalten ihre Kennung */ else lights[i] = { ...l, color }; }); }
  const lm = bakeLightMap(map, lights), live = new LiveLights(lm, map, lights); undo.push(() => { lm.dispose(); if (d.lights.map === lights) d.lights.map = []; }); yield; d.lights.map = lights;
  const C = (h: string) => new THREE.Color(h), base = { fog: C(theme.fog), deep: C(theme.fogDeep), moon: C(theme.moon), sky: C(theme.ambSky), ground: C(theme.ambGround), rim: C(theme.rim) }, ecl = { fog: C('#1c0a38'), moon: C('#c07bff'), sky: C('#5a35a8') }, /** Sonnenaufgang nach dem Sieg über das Herz der Eclipse */ sunrise = { fog: C('#d9a878'), deep: C('#a8705a'), moon: C('#ffd894'), sky: C('#f0c8a0') };
  u.uLightMap.value = lm; if (theme.corona) u.uCorona.value.set(theme.corona).convertLinearToSRGB(); else u.uCorona.value.setRGB(1, 0.67, 0.26); u.uDusk.value.set(...(theme.dusk ?? [1, 1, 1, 0])); u.uMapInv.value.set(1 / map.w, 1 / map.h); u.uDetail.value = d.tex.detail.texture; u.uFogDeep.value.copy(base.deep); u.uFogP.value.set(theme.fogNear, theme.fogFar, theme.mist, theme.wet); u.uAccent.value.set(theme.glow); if (theme.paper) u.uAccent.value.multiplyScalar(0.45); /* auf hellem Boden stechen die Leuchtrisse sonst alles andere aus */ u.uHeroGlow.value.set(theme.heroGlow); u.uRim.value.copy(base.rim).multiplyScalar(0.55); u.uMood.value.set(0, 0, 0, 1);
  engraveUniforms.uPaper.value.copy(theme.paper ? C(theme.paper) : PAPER); paperBy = theme.paper ? root : null;
  if (map.arena) u.uArena.value.set(map.arena.x, map.arena.z, map.arena.r, 0); else u.uArena.value.set(-1e4, -1e4, 1, 0);
  const ground = yield* groundSteps(map, field, theme, u, d.lights.skip, mats, d.tex.ground.texture, q.tier === 'high' ? 0.625 : 1.25, q.shadows); root.add(...ground.meshes); undo.push(() => ground.dispose()); yield;
  mods.push(createGrass(ctx)); yield; mods.push(createWeather(ctx)); yield; yield* propFiles(placed, theme.id); /* samt Rändern */ mods.push(yield* propFieldSteps(ctx, placed)); yield; occluders.prepare(); closeFiles(placed, theme.id); yield* restProps(map.regionId); fetchPlans(); // die übrigen Baupläne nebenher: Die nächste Karte findet sie vor
  // Nur fürs Vorwärmen (warm.ts): einseitiger Schattenwerfer direkt nach dem Schattenstapel. Three.js legt die Schattenfassung je nach Vorgänger an, sonst entstünde diese erst unterwegs
  const primer = new THREE.Mesh(primerGeometry(['position', 'normal']), mats.get(groundKey(map))); primer.visible = false; primer.castShadow = q.shadows; root.add(primer);
  const shade = q.shadows ? null : yield* shadeMapSteps(map.w, map.h, placed, theme); u.uShadeMap.value = shade; u.uShadeK.value = shade ? 0.56 : 0;
  // Mond + Himmelslicht; Schattenkamera folgt dem Fokus auf ganze Texel gerastet
  const moon = new THREE.DirectionalLight(theme.moon, theme.moonI), hemi = new THREE.HemisphereLight(theme.ambSky, theme.ambGround, theme.ambI), dir = SUN_DIR.clone(), down = SUN_DIR.clone().negate(), ext = new SunFrame(); root.add(moon, moon.target, hemi);
  moon.castShadow = q.shadows; moon.shadow.mapSize.set(q.shadowMap, q.shadowMap); moon.shadow.camera.near = 1; moon.shadow.camera.far = 64; moon.shadow.camera.up.copy(SCREEN_UP); moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.05; moon.shadow.radius = 2.2;
  scene.background = new THREE.Color(theme.fogDeep); scene.fog = new THREE.Fog(theme.fog, theme.fogNear + 22, theme.fogFar + 26);
  const X = new THREE.Vector3().crossVectors(SCREEN_UP, dir).normalize(), Z = dir.clone(), Y = new THREE.Vector3().crossVectors(Z, X);
  const aim = (el: number) => { const e = ((theme.sunEl ?? el) / 180) * Math.PI, z = ((theme.sunAz ?? 0) / 180) * Math.PI; dir.set(-Math.cos(e) * Math.cos(z), Math.sin(e), Math.cos(e) * Math.sin(z)); down.copy(dir).negate(); X.crossVectors(SCREEN_UP, dir).normalize(); Z.copy(dir); Y.crossVectors(Z, X); }, rise = new Sunrise(map, theme), sky = { u, moon, hemi, scene, aim, gloom: 0 };
  let stale = false; const own = () => { moon.shadow.intensity = theme.shade ?? 1; moon.shadow.radius = theme.shadeSoft ?? 2.2; if (theme.sunEl !== undefined || theme.sunAz !== undefined) aim(theme.sunEl ?? 50); }; own();
  /** Schattenausschnitt = sichtbarer Boden. Die Lampe steht `HIGH_SUN` über dessen Mitte */
  const fit = (cam: THREE.PerspectiveCamera, f: THREE.Vector3) => { if (!ext.fit(cam, f, X, Y, Z)) return; Object.assign(moon.shadow.camera, { left: -ext.x, right: ext.x, top: ext.y, bottom: -ext.y, far: HIGH_SUN + Math.max(26, ext.deep + 3) }); moon.shadow.camera.updateProjectionMatrix(); };
  /** Schattenkarte in der Form des Bilds: Hochkant ist der Ausschnitt schmal und lang, ein Quadrat gäbe längs doppelt so grobe Schatten wie quer. Nie mehr Bildpunkte als das Quadrat; gewechselt wird nur beim Drehen */
  const shape = (aspect: number) => { const s = moon.shadow, f = aspect < 0.7 ? 0.6875 : 1, w = q.shadowMap * f, h = f < 1 ? Math.floor(q.shadowMap / f / 16) * 16 : q.shadowMap; if (s.mapSize.x === w && s.mapSize.y === h) return; s.mapSize.set(w, h); s.map?.dispose(); s.map = null; };
  const m = { e: 0, d: 0, a: 0, h: 0, s: map.dawn ? 1 : 0 }, hall = hallOf(ctx), roof = hall ? hallTop(hall) : Infinity;
  return { get theme() { return rise.tint; }, regrade: () => { if (stale) { stale = false; return rise.tint; } return rise.fresh(); }, retint() {
    for (const [c, h] of [[base.fog, theme.fog], [base.deep, theme.fogDeep], [base.moon, theme.moon], [base.sky, theme.ambSky], [base.ground, theme.ambGround], [base.rim, theme.rim]] as const) c.set(h);
    u.uFogDeep.value.copy(base.deep); u.uFogP.value.set(theme.fogNear, theme.fogFar, theme.mist, theme.wet); u.uHeroGlow.value.set(theme.heroGlow); u.uRim.value.copy(base.rim).multiplyScalar(0.55); hemi.groundColor.copy(base.ground); (scene.background as THREE.Color).copy(base.deep); aim(rise['aimed'] > 0 ? rise['aimed'] : 50); own(); groundPrint.forget(); Object.assign(rise.tint, { gradeLo: theme.gradeLo, gradeHi: theme.gradeHi, sat: theme.sat, exposure: theme.exposure }); stale = true;
  }, field, root, occluders, print: groundPrint, trim: trimming, *arrive(f, s) { for (const q2 of mods) if (q2.arrive) yield* q2.arrive(f, s); },
    update(dt, f, s, cam) {
      u.uTime.value = (u.uTime.value + dt) % 3600; u.uFocus.value.copy(f); u.uClear.value.set(closeUp.x, closeUp.z, closeUp.read > 0 ? 0 : closeUp.k, Math.atan2(closeUp.dz, closeUp.dx)); occluders.focus(f.x, f.z); const mood = s?.state.mood; m.e = damp(m.e, mood?.eclipse ?? 0, 1.2, dt); m.d = damp(m.d, mood?.danger ?? 0, 1.5, dt); aimStages(u.uStage.value, cam, stagePlan(q.tier), m.d); m.a = damp(m.a, mood?.arena ? 1 : 0, 1.5, dt); if (FREE.includes(map.regionId)) m.s = 1; else if (map.regionId === 'citadel') m.s = damp(m.s, s?.state.run.bossDown ? 1 : 0, 0.7, dt); u.uDawn.value = m.s; u.uMood.value.set(m.e, m.d, m.a, (1 + m.d * 0.7 + m.e) * u.uMotion.value);
      if ((cam as THREE.PerspectiveCamera).isPerspectiveCamera) { const { aspect } = cam as THREE.PerspectiveCamera, back = depthShift(aspect), fog = scene.fog as THREE.Fog; fit(cam as THREE.PerspectiveCamera, f); shape(aspect); fog.near = theme.fogNear + 22 + back; fog.far = theme.fogFar + 26 + back; } const { x: tx, y: ty } = moon.shadow.mapSize, px = (ext.x * 2) / tx, py = (ext.y * 2) / ty, a = Math.round((f.dot(X) + ext.u) / px) * px, b = Math.round((f.dot(Y) + ext.v) / py) * py, c = f.dot(Z) + ext.w; moon.target.position.set(0, 0, 0).addScaledVector(X, a).addScaledVector(Y, b).addScaledVector(Z, c); moon.position.copy(moon.target.position).addScaledVector(dir, HIGH_SUN); ground.look(cam); groundPrint.aim(f.x, f.z); ground.shade(cam, down, moon.target.position, X, Y, ext.x, ext.y);
      moon.color.copy(base.moon).lerp(ecl.moon, m.e * 0.8); /* unter Dach: weniger Sonne, Fenster und Laternen tragen mehr */ m.h = f.z > roof ? 1 : 0; moon.intensity = theme.moonI * (1 - m.e * 0.35) * (1 - m.h * 0.3); hemi.color.copy(base.sky).lerp(ecl.sky, m.e * 0.8); hemi.intensity = theme.ambI * (1 - m.e * 0.15); u.uFogCol.value.copy(base.fog).lerp(ecl.fog, m.e * 0.85); u.uMoon.value.copy(dir); u.uMoonCol.value.copy(moon.color).multiplyScalar(moon.intensity * 0.32); (scene.fog as THREE.Fog).color.copy(u.uFogCol.value);
      if (map.regionId === 'citadel' && m.s > 0.001) { moon.color.lerp(sunrise.moon, m.s); moon.intensity *= 1 + 0.6 * m.s; hemi.color.lerp(sunrise.sky, m.s); hemi.intensity *= 1 + 0.5 * m.s; u.uFogCol.value.lerp(sunrise.fog, m.s * 0.8); u.uFogDeep.value.copy(base.deep).lerp(sunrise.deep, m.s * 0.8); u.uMoonCol.value.copy(moon.color).multiplyScalar(moon.intensity * 0.32); (scene.fog as THREE.Fog).color.copy(u.uFogCol.value); (scene.background as THREE.Color).copy(u.uFogDeep.value); }
      sky.gloom = m.e; rise.update(dt, s, sky);
      for (const q2 of mods) q2.update?.(dt, f, s, cam); live.update();
    },
    dispose() { if (paperBy === root) { engraveUniforms.uPaper.value.copy(PAPER); paperBy = null; } for (const q2 of mods) q2.dispose(); occluders.dispose(); primer.geometry.dispose(); ground.dispose(); lm.dispose(); shade?.dispose(); moon.shadow.map?.dispose(); moon.dispose(); hemi.dispose(); scene.remove(root); d.lights.map = []; },
  };
}
