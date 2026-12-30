/** Helfer für e2e/editor-film-f3.mjs. Läuft in der Spielseite des Editors: spielt Vorlagen ohne Projekt vor und prüft, ob jeder steht, wo er soll, und zu sehen ist. */
import * as THREE from 'three';
import { type Reel, starts } from '../src/pack/shape/cutscenes';
import { filmsOf } from '../src/pack/view/cutscenes';
import type { CutPart } from '../src/editor/modules/cutscene/game';
import type { ShotPlan } from '../src/editor/modules/cutscene/simple/contract';
import { PLACES, placeOf } from '../src/editor/modules/cutscene/simple/places';
import { TEMPLATES, type TemplateId, compose } from '../src/editor/modules/cutscene/simple/templates';
import { theDeck } from '../src/film/deck';
import { FilmScene } from '../src/render/film/film';

type Kit = Parameters<typeof filmsOf>[0] & { part<T>(id: string): T };
const kit = () => (window.parent as unknown as { __editor: { game: { kit: Kit } } }).__editor.game.kit, part = () => kit().part<CutPart>('cutscene');
let made: { reel: Reel; plans: Record<string, ShotPlan> } | null = null, n = 0, scene: FilmScene | null = null;
const catchScene = () => { if (patched) return; patched = true; const P = FilmScene.prototype as unknown as { show(...a: unknown[]): void }, was = P.show; /* Zum Ansehen genügt das letzte Drittel einer Sekunde; den ganzen Vorlauf nachzurechnen dauerte je Bild mehrere Sekunden */ P.show = function (this: FilmScene, ...a) { scene = this; if (theDeck.now && theDeck.now.clock.t < target - 0.35) return; was.apply(this, a); }; };
let target = 0, patched = false;
export const all = () => ({ places: PLACES.map((p) => p.id), templates: TEMPLATES.map((t) => t.id) });
export function show(template: TemplateId, place: string, cast?: string[]) {
  const names = part() && (kit().part<{ figures(): { id: string; name: string; group: string }[] }>('animation')).figures(), t = TEMPLATES.find((x) => x.id === template)!, refs = cast ?? t.cast;
  made = compose({ template, place: placeOf(place), id: () => `x_l${(n++).toString(36)}`, sounds: { utter: () => null, music: () => true, cue: () => true, bed: () => true }, cast: refs.map((ref) => { const f = names.find((x) => x.id === ref); return { ref, name: ref === 'hero' ? 'Held' : ref === 'mate' ? 'Begleiter' : f?.name ?? ref, boss: f?.group === 'Bosse' || f?.group === 'Gegner' }; }) }); target = 0; scene = null; part().open(`x_bogen${n}`, made.reel); catchScene();
  const at = starts(made.reel.cuts); return made.reel.cuts.map((c, i) => ({ id: c.id, at: at[i]!, dur: c.dur }));
}
export const seek = (t: number) => { target = t; part().seek(t); }, ready = () => { const p = part(); return !!p.id && !p.busy && !!scene?.built; };
const solid = (root: THREE.Object3D): THREE.Mesh[] => { const out: THREE.Mesh[] = [], walk = (o: THREE.Object3D) => { if (!o.visible) return; const m = o as THREE.Mesh; if (m.isMesh && !(m as THREE.InstancedMesh).isInstancedMesh && !(m as THREE.SkinnedMesh).isSkinnedMesh && m.geometry.boundingSphere?.radius !== 0) out.push(m); o.children.forEach(walk); }; walk(root); return out; };
const hits = (r: THREE.Raycaster, l: THREE.Mesh[]) => { let d = Infinity; for (const m of l) { try { for (const h of r.intersectObject(m, false)) d = Math.min(d, h.distance); } catch { /* Netz ohne Knochen lässt sich nicht treffen */ } } return d; };
/** Boden unter einer Stelle; mehrere Strahlen dicht beieinander, denn zwischen Dielen fällt einer durch */
const under = (world: THREE.Mesh[], x: number, y: number, z: number, far = 9) => Math.min(...[[0, 0], [0.07, 0.04], [-0.05, 0.08], [0.04, -0.09]].map(([a, b]) => hits(new THREE.Raycaster(new THREE.Vector3(x + a!, y, z + b!), new THREE.Vector3(0, -1, 0), 0, far), world)));
const worldOf = () => { const s = scene as unknown as { sets: Map<string, { inner?: { group: THREE.Group } }> }; return [...s.sets.values()].flatMap((h) => (h.inner?.group.visible ? solid(h.inner.group) : [])); };
/** Mängel des jetzigen Bildes: wer schwebt, einsinkt, verdeckt ist oder nicht im Bild */
export function faults(cutId: string): string[] {
  const s = scene as unknown as { st: ConstructorParameters<typeof Object>[0] & { camera: THREE.PerspectiveCamera }; sets: Map<string, { inner?: { group: THREE.Group; cast?: { root: THREE.Object3D; held?: { o: THREE.Object3D }[] }[] } }> } | null, crew = s && filmsOf(kit()).reels.troupeOf(s.st as never); if (!s || !made || !crew) return ['kein Bild']; const cam = s.st.camera, plan = made.plans[cutId]!, out: string[] = []; cam.updateMatrixWorld();
  const world = worldOf();
  for (const r of made.reel.roles) {
    const o = crew.rootOf(r.id), f = crew.figureOf(r.id); if (r.at > theDeck.now!.clock.t) continue; if (!o || !f) { out.push(`${r.name} fehlt`); continue; } const p = o.position, h = Math.max(0.5, f.model.height * o.scale.x);
    const down = under(world, p.x, p.y + 0.6, p.z, 4), gap = down - 0.6; if (down === Infinity) { if (!/@void/.test([...s.sets.keys()].join())) out.push(`${r.name} ohne Boden`); } else if (Math.abs(gap) > 0.12) out.push(`${r.name} ${gap > 0 ? 'schwebt' : 'steckt'} ${gap.toFixed(2)}`);
    if (plan.who && plan.who !== r.id) continue; const i = f.model.rig.names.indexOf('head'), eye = i >= 0 ? f.S.p[i]!.clone().applyMatrix4(o.matrixWorld) : new THREE.Vector3(p.x, p.y + h * 0.85, p.z), v = eye.clone().project(cam); if (Math.abs(v.x) > 0.97 || Math.abs(v.y) > 0.8 || v.z > 1) { out.push(`${r.name} nicht im Bild ${v.x.toFixed(2)}/${v.y.toFixed(2)}`); continue; }
    const dir = eye.clone().sub(cam.position), d = dir.length(), first = hits(new THREE.Raycaster(cam.position.clone(), dir.normalize(), 0.05, d - 0.25), world); if (first < d - 0.25) out.push(`${r.name} verdeckt bei ${first.toFixed(1)} von ${d.toFixed(1)} m`);
  } return out;
}
/** Höhen des Bodens um einen Ort herum, für `floor` in places.ts */
export function heights(place: string, w = 4, d = 4, step = 1): (number | null)[][] {
  const p = placeOf(place), world = worldOf(), a = (p.turn * Math.PI) / 180, out: (number | null)[][] = [];
  for (let j = -d; j <= d; j++) { const row: (number | null)[] = []; for (let i = -w; i <= w; i++) { const x = p.at[0] + (Math.cos(a) * i + Math.sin(a) * j) * step, z = p.at[2] + (Math.cos(a) * j - Math.sin(a) * i) * step, far = under(world, x, p.at[1] + 2.2, z); row.push(far === Infinity ? null : Math.round((2.2 - far) * 100) / 100); } out.push(row); } return out;
}
/** Teile der Kulisse mit Ort und Größe, für `without` in places.ts */
export function things(): string[] { const s = scene as unknown as { sets: Map<string, { inner?: { group: THREE.Group; cast?: { root: THREE.Object3D }[] } }> }, h = [...s.sets.values()].find((x) => x.inner?.group.visible)?.inner; if (!h) return []; const roots = new Set((h.cast ?? []).map((c) => c.root)); return h.group.children.filter((o) => !roots.has(o) && !(o as THREE.Light).isLight).map((o, i) => { let t = '?'; try { const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), z = b.getSize(new THREE.Vector3()); t = `${c.toArray().map((x) => x.toFixed(1))} Größe ${z.toArray().map((x) => x.toFixed(1))}`; } catch { /* siehe oben */ } return `${i}${o.visible ? '' : ' (aus)'} ${o.name || o.type}: ${t}`; }); }
