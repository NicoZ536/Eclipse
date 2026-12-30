import { isOwnKind } from '../../../pack/shape/objects';
import type { Actor, LevelMap, LightPlacement, PropPlacement } from '../../../contracts/sim';
import { MANIFEST } from '../../../audio/manifest';
import { infoOf } from '../../../audio/mix';
import { roomView } from '../../../pack/view/environment';
import type { SceneSpec, Vec } from '../../../pack/shape/scene';
import { type Origin, originOf } from '../../../pack/sim/scene/work';
import { type Thing, anchorAt, keys, stageOf } from '../../../pack/sim/scene/place';
import { clearSpawns, fireSpawn, fireTrigger, spawnInfo } from '../../../pack/sim/scene/play';
import { aimCamera, sceneView } from '../../../pack/view/scene';
import { originalTheme } from '../../../pack/view/environment';
import { themeOf } from '../../../render/environment/theme';
import { buildField, propY, type Field } from '../../../render/environment/field';
import { theWorld } from '../../../render/world';
import { COLLIDE, OPENWORK } from '../../../sim/world/gen/canvas';
import { EliteMods } from '../../../sim/registry';
import type { Kit } from '../../game/kit';
import type { ViewTool } from '../../game/view';
import { Band, Brush } from './game/tools';
import { type Lost, unreachable } from './game/check';
import { Gizmo } from './game/gizmo';
import { Marks } from './game/marks';
import { Thumbs, allPlans, loadModels, modelOf, variantsOf } from './game/models';
import { Redraw } from './game/redraw';
import { Hands } from './game/hands';
import { eventsFor, flat, refOfUse, renewUse, useOf } from '../../../pack/sim/scene/things';
import { WORTH, type WorthKey } from '../../../pack/sim/scene/worth';
import { scaleEnemy } from '../../../sim/world/director';
import { modulesFor } from '../../../pack/sim/scene/rooms';
import { fightState, resetFight } from '../../../pack/sim/scene/fights';
import { setLock } from '../../../pack/sim/scene/play';
import './game/scene.css';

type Item<T> = T & { key: string };
/** Dinge der Karte in ihrer Urfassung, mit bleibendem Schlüssel */
export interface Base { id: number; w: number; h: number; region: string; spec: SceneSpec; props: Item<PropPlacement>[]; lights: Item<LightPlacement>[]; gates: Item<Origin['gates'][number]>[]; rooms: Item<Origin['rooms'][number]>[]; /** Benutzbares, Angaben flach als `data.tier` */ uses: Item<ReturnType<typeof flat>>[]; spawn: Origin['spawn']; arena: Origin['arena'] }
export interface ScenePart { /** Zeigt die Stimmung dieses Raums, -1 = die des Helden */ roomLook(i: number): void;
  readonly gizmo: Gizmo; readonly band: Band; readonly brush: Brush; readonly marks: Marks; readonly redraw: Redraw; readonly hands: Hands;
  /** Name einer eigenen Karte, sonst leer */ title(): string; base(): Base | null; /** Bodenhöhe */ height(x: number, z: number): number; anchor(name: string): { x: number; z: number } | null;
  /** Zelle der laufenden Karte */ cell(x: number, z: number): { ground: number; fill: number } | null; origin(x: number, z: number): { ground: number; fill: number } | null;
  /** Maße eines Modells bei Größe 1 */ size(kind: string, variant: number): { center: Vec; size: Vec } | null; stand(p: PropPlacement): number; collide(kind: string): number;
  /** Welche Requisite trifft der Blick? Die Liste kommt von außen: Sie kennt Sperren und Verstecktes. */ pickable: () => { ref: string; p: PropPlacement }[]; bodies: () => { ref: string; at: Vec; rot: Vec; size: Vec }[];
  nudge(id: string, t: Pick<Thing, 'at' | 'rot' | 'size'>): void;
  look(cam: { at: Vec; rot: Vec; fov: number } | null): void; pose(): { at: Vec; rot: Vec; fov: number };
  library(): Promise<{ kinds: { kind: string; n: number }[]; loops: string[]; sounds: string[]; elites: { id: string; name: string }[] }>; /** Ereignisse und Händler, die in dieses Gebiet passen */ events(): { id: string; name: string; shop: boolean }[]; thumb(kind: string, variant: number): Promise<string>; ready(kind: string, variant: number): Promise<void>;
  fire(id: string): void; spawnNow(id: string): void; clearSpawns(id?: string): void; /** lebende Gegner eines Spawnpunkts */ spawned(id: string): number[]; /** Wert, den die Art mit diesem Level und diesen Eigenschaften hier hätte */ usual(p: Readonly<Record<string, unknown>>, key: string): number; spawnState(id: string): { wave: number; alive: number; done: boolean } | null;
  /** Eintrag, zu dem ein Ding der laufenden Welt gehört */ refOf(id: number): string | null; /** unbenutzt wieder hinstellen */ renew(ref: string): void; used(ref: string): boolean | null; /** Tor oder Truhe von Hand schließen und öffnen */ lock(ref: string, closed: boolean): void; closed(ref: string): boolean | null;
  /** Engste Stelle quer durch den Durchgang; null, wenn dort kein freier Boden ist */ fit(x: number, z: number): { x: number; z: number; yaw: number; len: number } | null;
  /** Einrichtungen des Gebiets für eine Raumart */ modules(type: string): string[]; /** Stand der Begegnung in einem Raum */ fight(ref: string): string; refight(ref: string): void;
  /** Stelle für einen neuen Raum: dort, wo gezeigt wurde, oder daneben im Fels, falls dort schon ein Raum liegt */ roomSpot(x: number, z: number, r: number): { x: number; z: number };
  check(): { lost: Lost[]; stuck: boolean } | null; theme(original?: boolean): Record<string, unknown> | null; hear(name: string): void;
}
export default (kit: Kit): ScenePart => {
  const { THREE, view } = kit, gizmo = new Gizmo(kit), band = new Band(kit), brush = new Brush(kit), marks = new Marks(kit), redraw = new Redraw(kit, () => theWorld.now?.environmentSteps ?? null), gl = (kit.parts as { gl: import('three').WebGLRenderer }).gl, hands = new Hands(kit, (x, z) => part.height(x, z)), thumbs = new Thumbs(THREE, gl), inverse = new THREE.Matrix4(), M = new THREE.Matrix4(), box = new THREE.Box3(), hit = new THREE.Vector3(), ray = new THREE.Ray(), probe = new THREE.Mesh(), caster = new THREE.Raycaster();
  probe.material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); probe.matrixAutoUpdate = false; kit.on('frame', () => thumbs.work());
  // Zuerst der Pinsel, dann die Anfasser, zuletzt das Gummiband
  view.tools.push(brush as ViewTool, gizmo, band);
  const map = (): LevelMap | null => kit.world?.map ?? null, field = (): Field | null => kit.parts.env?.field ?? own(), own = () => { const m = map(); return m ? buildField(m) : null; }; let last: { o: Origin; base: Base } | null = null, count = 0;
  const roomId = (ref: string): number | null => { const m = map(), o = m && originOf(m); if (!m || !o) return null; const own = stageOf(m).rooms.get(ref); if (own !== undefined) return own; const n = keys('room', o).indexOf(ref.slice(5)); return n < 0 ? null : m.rooms[n]?.id ?? null; };
  /** Laufendes Tor zu einem Eintrag: eigene und geänderte nennt die Bühne, unberührte zählt die Urfassung durch */
  const gateOf = (ref: string) => { const w = kit.world; if (!w) return undefined; const own = stageOf(w.map).gates.get(ref); if (own !== undefined) return w.state.gates[own]; const n = keys('gate', originOf(w.map)).indexOf(ref.slice(5)); return ref.startsWith('gate:') && n >= 0 && !stageOf(w.map).gates.size ? w.state.gates[n] : undefined; };
  /** Rechnet an einer Figur, die nie in die Welt kommt, denselben Weg wie das Spiel */
  const usual: ScenePart['usual'] = (p, key) => {
    const w = kit.world, d = kit.registry.Enemies.find(String(p.enemy)); if (!w || !d) return 0; const elite = String(p.elite ?? '').split(',').filter((e) => EliteMods.find(e));
    const a = { kind: 'enemy', defId: d.id, level: Number(p.level) || (w.mem.level as number) || 1, elite, boss: d.boss ? {} : null, midboss: d.midboss ? {} : undefined, stats: { maxHp: d.hp, power: d.power, armor: d.armor, moveSpeed: d.speed }, scale: 1, radius: 1, poise: 1, maxPoise: 1, mem: {} }; scaleEnemy(w, a as unknown as Actor);
    return Math.round((a.stats as Record<string, number>)[WORTH[key as WorthKey]]! * 10) / 10;
  };
  const part: ScenePart = {
    gizmo, band, brush, marks, redraw, hands,
    title() { const m = map(); return (m && stageOf(m).title) || ''; },
    roomLook(i) { roomView.now = i; }, base() { const m = map(), w = kit.world; if (!m || !w) return null; const o = originOf(m); if (last?.o === o) return last.base; const add = <T extends object>(l: readonly T[], k: string[]) => l.map((v, i) => ({ ...v, key: k[i]! })); last = { o, base: { id: ++count, w: m.w, h: m.h, region: m.regionId, spec: w.state.spec, props: add(o.props, keys('prop', o)), lights: add(o.lights, keys('light', o)), gates: add(o.gates, keys('gate', o)), rooms: add(o.rooms, keys('room', o)), uses: add(o.interactables.map(flat), keys('use', o)), spawn: o.spawn, arena: o.arena } }; return last.base; },
    height: (x, z) => field()?.heightAt(x, z) ?? 0, anchor: (name) => { const m = map(); return m && anchorAt(originOf(m), name); },
    cell(x, z) { const m = map(); if (!m || x < 0 || z < 0 || x >= m.w || z >= m.h) return null; const i = z * m.w + x; return { ground: m.ground[i]!, fill: m.solid[i] ? m.fill[i]! || 4 : 0 }; }, origin(x, z) { const m = map(); if (!m || x < 0 || z < 0 || x >= m.w || z >= m.h) return null; const o = originOf(m), i = z * m.w + x; return { ground: o.ground[i]!, fill: o.solid[i] ? o.fill[i]! || 4 : 0 }; },
    size(kind, variant) { const m = map(), g = m && modelOf(kind, variant, themeOf(m)); if (!g) return null; const b = g.geo.boundingBox!; return { center: [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2], size: [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z] }; },
    stand: (p) => { const f = field(); return f ? propY(f, p) : 0; }, collide: (kind) => isOwnKind(kind) ? 1 /* die Form kommt aus der Werkstatt */ : (COLLIDE as Record<string, number>)[kind] ?? (OPENWORK as Record<string, number>)[kind] ?? 0,
    pickable: () => [], bodies: () => [],
    nudge: (id, t) => sceneView.now?.nudge(id, t),
    look(cam) { view.director = cam && ((c) => { aimCamera(c, { at: cam.at, rot: cam.rot, p: { fov: cam.fov } }); return true; }); if (!cam) { const c = view.camera; if (!view.free && c.fov !== 35) { /* die Spielkamera setzt ihren Bildwinkel selbst nur beim Größenwechsel */ c.fov = 35; c.updateProjectionMatrix(); } } },
    pose() { const c = view.camera, d = c.getWorldDirection(new THREE.Vector3()), DEG = 180 / Math.PI; return { at: [c.position.x, c.position.y, c.position.z], rot: [Math.asin(Math.max(-1, Math.min(1, -d.y))) * DEG, Math.atan2(d.x, d.z) * DEG, 0], fov: Math.round(c.fov) }; },
    async library() { await allPlans(); const { PropDefs } = await import('../../../render/props/kit'), loop = (n: string) => { try { return !!infoOf(n).loop; } catch { return false; } }, names = Object.keys(MANIFEST.sfx).sort(); return { kinds: Object.keys(PropDefs).map((kind) => ({ kind, n: variantsOf(kind) })), loops: names.filter(loop), sounds: names.filter((n) => !loop(n)), elites: EliteMods.all().map((e) => ({ id: e.id, name: e.name })) }; },
    thumb: (kind, variant) => { const m = map(); return m ? thumbs.of(kind, variant, themeOf(m)) : Promise.resolve(''); }, ready: async (kind, variant) => { const m = map(); if (m) await loadModels([{ kind, variant }], themeOf(m)); },
    fire: (id) => { if (kit.world) fireTrigger(kit.world, id); }, spawnNow: (id) => { if (kit.world) fireSpawn(kit.world, id); }, clearSpawns: (id) => { if (kit.world) clearSpawns(kit.world, id); }, spawned: (id) => (kit.world && spawnInfo(kit.world, id)?.ids) ?? [], usual,
    spawnState: (id) => { const s = kit.world && spawnInfo(kit.world, id); return s ? { wave: s.wave, alive: s.ids.length, done: s.done } : null; },
    events: () => (map() ? eventsFor(map()!.regionId).map((e) => ({ id: e.id, name: e.name, shop: e.room === 'merchant' })) : []), refOf: (id) => (kit.world ? refOfUse(kit.world, id) : null), renew: (ref) => { if (kit.world) renewUse(kit.world, ref); }, used: (ref) => { const i = kit.world && useOf(kit.world, ref); return i ? i.state >= 1 : null; },
    lock: (ref, closed) => { const w = kit.world; if (!w || setLock(w, ref, closed)) return; const g = gateOf(ref); if (!g || g.closed === closed) return; g.closed = closed; if (g.look !== 'hidden') w.emit({ type: 'gate', gateId: g.id, closed }); }, closed: (ref) => { const w = kit.world; if (!w) return null; const g = gateOf(ref); if (g) return g.closed; const u = useOf(w, ref); return u ? !!u.data.sealed : null; },
    modules: (type) => (map() ? [...new Set(modulesFor(map()!.regionId, type).map((m) => m.name))] : []), fight: (ref) => { const id = roomId(ref); return id === null ? 'nicht in der Szene' : fightState(kit.world!, id); }, refight: (ref) => { const id = roomId(ref); if (id !== null) resetFight(kit.world!, id); },
    roomSpot(x, z, r) {
      const m = map(), here = m?.rooms.find((q) => Math.hypot(q.x - x, q.z - z) < q.r + 2); if (!m || !here) return { x, z }; let best = { x, z }, top = -Infinity;
      for (const far of [5, 9, 14]) for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2, px = Math.round(here.x + Math.sin(a) * (here.r + r + far)), pz = Math.round(here.z + Math.cos(a) * (here.r + r + far)); if (px < r + 5 || pz < r + 5 || px > 300 || pz > 300) continue; let open = 0, n = 0; for (let i = -r - 2; i <= r + 2; i += 2) for (let j = -r - 2; j <= r + 2; j += 2) { n++; const cx = Math.floor(px + i), cz = Math.floor(pz + j); if (cx >= 0 && cz >= 0 && cx < m.w && cz < m.h && !m.solid[cz * m.w + cx]) open++; } const near = Math.min(...m.rooms.filter((q) => q !== here).map((q) => Math.hypot(q.x - px, q.z - pz) - q.r - r), 20), score = -(open / n) * 60 + Math.min(4, near) * 4 - far * 0.6; if (score > top) { top = score; best = { x: px, z: pz }; } } return best;
    },
    fit(x, z) { const m = map(); if (!m) return null; const open = (px: number, pz: number) => px >= 0 && pz >= 0 && px < m.w && pz < m.h && !m.solid[Math.floor(pz) * m.w + Math.floor(px)]; if (!open(x, z)) return null; let best: { x: number; z: number; yaw: number; len: number } | null = null; for (let k = 0; k < 24; k++) { const a = (k * Math.PI) / 24, ux = Math.cos(a), uz = -Math.sin(a), scan = (s: number) => { let d = 0; while (d < 14 && open(x + ux * d * s, z + uz * d * s)) d += 0.25; return d; }, l = scan(1), r = scan(-1), len = Math.min(24, l + r + 1.6); if (!best || len < best.len - 0.3) best = { x: x + (ux * (l - r)) / 2, z: z + (uz * (l - r)) / 2, yaw: (a * 180) / Math.PI, len: Math.round(len * 10) / 10 }; } return best; },
    check: () => { const m = map(); return m ? unreachable(m) : null; }, theme: (original) => { const m = map(); return m ? ((original ? originalTheme(m) : themeOf(m)) as unknown as Record<string, unknown>) : null; },
    hear: (name) => { const d = (kit.audio as unknown as { desk?: { play(c: object): void } }).desk; if (!d) throw new Error('Der Klang ist noch gesperrt. Klicke einmal ins Bild.'); d.play({ name, bus: 'ui', prio: 1, limits: [] }); },
  };
  // Auswahl per Klick: erst die Hülle jedes Modells, dann seine Dreiecke
  view.pickers.add((r) => {
    const m = map(), f = m && field(); if (!m || !f) return null; const theme = themeOf(m), near: { ref: string; d: number; p: PropPlacement; geo: import('three').BufferGeometry }[] = [];
    for (const { ref, p } of part.pickable()) { const g = modelOf(p.kind, p.variant, theme); if (!g) continue; place(p, f); inverse.copy(M).invert(); ray.copy(r).applyMatrix4(inverse); if (ray.intersectBox(g.geo.boundingBox!, hit)) near.push({ ref, d: hit.applyMatrix4(M).distanceTo(r.origin), p, geo: g.geo }); }
    let best: { ref: string; distance: number } | null = null; for (const n of near.sort((a, b) => a.d - b.d).slice(0, 24)) { if (best && n.d > best.distance) break; place(n.p, f); probe.geometry = n.geo; probe.matrixWorld.copy(M); caster.ray.copy(r); caster.near = 0; caster.far = Infinity; const h = caster.intersectObject(probe, false)[0]; if (h && (!best || h.distance < best.distance)) best = { ref: n.ref, distance: h.distance }; }
    for (const b of part.bodies()) { M.compose(new THREE.Vector3(...b.at), new THREE.Quaternion().setFromEuler(new THREE.Euler(b.rot[0] * RAD, b.rot[1] * RAD, b.rot[2] * RAD, 'YXZ')), new THREE.Vector3(...b.size)); inverse.copy(M).invert(); ray.copy(r).applyMatrix4(inverse); if (!ray.intersectBox(box.set(new THREE.Vector3(-0.5, -0.5, -0.5), new THREE.Vector3(0.5, 0.5, 0.5)), hit)) continue; const d = hit.applyMatrix4(M).distanceTo(r.origin); if (!best || d < best.distance) best = { ref: b.ref, distance: d }; }
    return best;
  });
  const RAD = Math.PI / 180, spot = new THREE.Vector3(), turn = new THREE.Quaternion(), grow = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), place = (p: PropPlacement, f: Field) => M.compose(spot.set(p.x, propY(f, p), p.z), turn.setFromAxisAngle(UP, p.rot), grow.setScalar(p.scale));
  return part;
};
