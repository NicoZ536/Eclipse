import type * as T from 'three';
import type { LevelMap } from '../../contracts/sim';
import type { Desk } from '../../audio/desk';
import type { Applier } from '../section';
import { type Stage, type Thing, stageOf } from '../sim/scene/place';
import { lendSounds } from '../motion/sounds';
import { isAssetRef } from '../shape/sounds';
import { type Look, looks } from './scene/looks';

/** Bild und Klang eigener Objekte: Grundkörper, Scheinwerfer, Partikel, Klangquellen und Kamerablicke. Die Regeln dazu stehen in `sim/scene.ts`; von dort kommt auch die Liste, eigene Daten hat dieser Teil nicht. */
interface Inside { scene: T.Scene; rig: { cam: T.PerspectiveCamera; update(s: unknown, dt: number): void } }
export interface SceneView { /** Netz eines Objekts */ mesh(id: string): T.Object3D | undefined; /** Lage während des Ziehens vorwegnehmen */ nudge(id: string, t: Pick<Thing, 'at' | 'rot' | 'size'>): void; /** Kamera eines Objekts zeigen, `seconds` lang */ shot(id: string, seconds: number): void }
/** Der Teil, der gerade läuft; der Editor greift beim Ziehen darauf zu */ export const sceneView: { now: SceneView | null } = { now: null };

export default { shape: { id: 'scene.view', title: 'Szene (Bild)', empty: () => ({}), check: () => ({}), count: () => 0 }, mount(host) {
  const { THREE } = host, inside = host.render as unknown as Inside, group = new THREE.Group(), alive = new Map<string, Look>(); group.name = 'pack.scene'; let stage: Stage | null = null, map: LevelMap | null = null, time = 0, cut: { id: string; until: number } | null = null, wired = false; const due = new Map<string, number>();
  const make = looks(host), desk = () => (host.audio as unknown as { desk?: Desk }).desk, pick = (id: string) => stage?.things.find((t) => t.id === id);
  /** Eigene Aufnahmen auf der Karte */ const borrow = () => lendSounds(alive, new Map((stage?.things ?? []).flatMap((t) => (t.kind === 'sound' && isAssetRef(String(t.p.name)) ? [[String(t.p.name), typeof t.p.lufs === 'number' ? t.p.lufs : undefined] as const] : []))));
  const clear = () => { for (const l of alive.values()) l.dispose(); alive.clear(); group.clear(); group.removeFromParent(); };
  /** Baut nur, was neu oder anders ist: Beim Bearbeiten eines Objekts bleiben die anderen stehen. */
  const build = (m: LevelMap) => {
    map = m; stage = stageOf(m); const keep = new Set<string>(); borrow();
    for (const t of stage.things) { const key = JSON.stringify(t), had = alive.get(t.id); if (t.hidden && t.kind !== 'camera') continue; if (had?.key === key) { keep.add(t.id); continue; } const l = make(t); if (!l) continue; if (had) { had.dispose(); group.remove(had.root); } l.key = key; alive.set(t.id, l); group.add(l.root); keep.add(t.id); }
    for (const [id, l] of alive) if (!keep.has(id)) { l.dispose(); group.remove(l.root); alive.delete(id); } if (alive.size) inside.scene.add(group); else group.removeFromParent();
  };
  /** Kamerablick: legt sich nach der Kamera des Spiels über deren Lage, nur solange ein Auslöser ihn zeigt */
  const wire = () => { if (wired) return; wired = true; const { rig } = inside, update = rig.update.bind(rig); let fov = 0; rig.update = (s, dt) => { update(s, dt); const t = cut && pick(cut.id); if (!t) { if (fov) { rig.cam.fov = fov; rig.cam.updateProjectionMatrix(); fov = 0; } return; } fov ||= rig.cam.fov; aimCamera(rig.cam, t); }; };
  sceneView.now = { mesh: (id) => alive.get(id)?.root, nudge(id, t) { const o = pick(id); if (!o) return; Object.assign(o, structuredClone(t)); const l = alive.get(id); if (l) { l.lay(o); l.key = JSON.stringify(o); } }, shot(id, seconds) { cut = { id, until: time + seconds }; wire(); } };
  host.on('world', (w) => { cut = null; due.clear(); if (w) build(w.map); else { clear(); stage = null; map = null; borrow(); } });
  host.on('frame', ({ dt }) => {
    const w = host.world; if (!w) return; if (w.map !== map) build(w.map); time += dt; if (cut && time > cut.until) cut = null; if (!stage?.things.length) return; for (const l of alive.values()) l.update?.(time);
    // Dauerklänge wünscht sich das Spiel in jedem Bild neu; wer fehlt, blendet aus
    const d = desk(); if (d) for (const t of stage.things) if (t.kind === 'sound' && !t.hidden && t.p.name) {
      const cue = { name: String(t.p.name), bus: 'air' as const, at: { x: t.at[0], z: t.at[2] }, db: Number(t.p.db), range: Number(t.p.range), rate: Number(t.p.rate) }, every = Number(t.p.every ?? 0); if (!every) { d.loop(`pack:${t.id}`, cue); continue; }
      // In Abständen; wer die Zeit verkürzt, wartet nicht die alte ab
      const next = due.get(t.id); if (next !== undefined && time < next && next - time <= every) continue; due.set(t.id, time + every); d.play({ ...cue, prio: 1, limits: [] });
    }
  });
  host.on('sim', (e) => { if (e.type !== 'cue') return; const t = pick(e.id); if (!t) return; if (t.p.sound) desk()?.play({ name: String(t.p.sound), bus: 'world', prio: 2, at: { x: e.x, z: e.z }, limits: [] }); const cam = stage?.things.find((q) => q.ref === t.p.camera); if (cam) sceneView.now!.shot(cam.id, Number(t.p.shot)); });
  return { set() { /* keine eigenen Daten */ } };
} } satisfies Applier<object>;

const RAD = Math.PI / 180;
/** Blick einer Kamera: `rot[0]` = Neigung (positiv nach unten), `rot[1]` = Richtung */
export function aimCamera(cam: T.PerspectiveCamera, t: Pick<Thing, 'at' | 'rot' | 'p'>): void { const y = t.rot[1] * RAD, p = t.rot[0] * RAD, c = Math.cos(p); cam.position.set(...t.at); cam.up.set(0, 1, 0); cam.lookAt(t.at[0] + Math.sin(y) * c, t.at[1] - Math.sin(p), t.at[2] + Math.cos(y) * c); const fov = Number(t.p.fov); if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); }
