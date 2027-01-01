/** Baut alle Filme ohne Grafikkarte und spielt sie Bild für Bild: keine kaputten Haltungen, haftende Füße, sauberes Aufräumen. */
import './packs.all';
import * as THREE from 'three';
import { afterAll, describe, expect, it } from 'vitest';
import type { FilmId } from '../src/contracts/film';
import { previewCast } from '../src/app/filmPreview';
import { FILM_PARTS } from '../src/film/late';
import { releasedFilms } from '../src/film/live';
import { makeDeck } from '../src/film/deck';
import '../src/film/morning';
import { SUN_AT, SUN_R } from '../src/film/shots';
import { cutAt, SCRIPTS } from '../src/film/script';
import { B } from '../src/render/figures/core/rig';
import { FilmKeeper, FilmScene, filmSets } from '../src/render/film/film';
import { cachedModels } from '../src/render/figures';
import { knownShadow } from '../src/render/figures/core/shadow';
import { clearPropCache } from '../src/render/props';
import type { Puppet } from '../src/render/film/puppet';
import { qualityFor } from '../src/render/quality';

const deps = { q: qualityFor('low'), tex: { detail: { texture: new THREE.Texture() } } } as never, scenes = new Map<FilmId, FilmScene>();
type Inside = { sets: Map<string, { group: THREE.Object3D; cast: Puppet[] }> };
const built = (id: FilmId) => { let s = scenes.get(id); if (!s) { scenes.set(id, (s = new FilmScene(id, previewCast('guardian'), deps))); s.finish(); } return s; };
afterAll(() => { for (const s of scenes.values()) s.dispose(); });
/** Spielt wie im Spiel: Vor dem Haltepunkt steht noch nicht fest, wann die Kamera sich hebt. */
function roll(id: FilmId, from: number, to: number, each: (p: Puppet[], t: number, s: FilmScene) => void, fps = 30) {
  const s = built(id), k = makeDeck(id, previewCast('guardian')); k.rolling = true; k.clock.seek(from); for (; k.clock.t < to; k.clock.step(1 / fps, null)) { if (k.clock.t >= k.script.hold && k.lift === Infinity) k.lift = k.clock.t; s.show(k, 1 / fps, 393 / 852); const set = (s as unknown as Inside).sets.get(cutAt(k.script, k.clock.t).set)!; each(set.cast, k.clock.t, s); }
}
await Promise.all(releasedFilms().map((id) => FILM_PARTS[id].whole())); { const { SET_PARTS } = await filmSets.whole(); await Promise.all(releasedFilms().map((id) => SET_PARTS[id].whole())); } // im Spiel kommen die Kulissen, sobald ein Film ansteht
describe('Schauplätze', () => {
  for (const id of Object.keys(SCRIPTS) as FilmId[]) it(`${id}: jede Haltung, jeder Stoff und die Kamera bleiben in jedem Bild gültig`, () => {
    let shown = 0; roll(id, 0, SCRIPTS[id].dur, (cast, t, s) => { for (const p of cast) { if (!p.root.visible) continue; shown++; const { S, model } = p.fig; for (let i = 0; i < S.n; i++) { const v = S.p[i]!; if (!(Math.abs(v.x) + Math.abs(v.y) + Math.abs(v.z) < 12)) throw new Error(`${model.key} ${model.rig.names[i]} bei ${t.toFixed(2)}: ${v.toArray()}`); } } expect(s.camera.matrix.elements.every(Number.isFinite)).toBe(true); }); expect(shown).toBeGreaterThan(300);
  });
  it('kein Kopf der beiden Hüter steckt in der Sonne, solange die Kette sie einschnürt', () => {
    const sun = new THREE.Vector3(...SUN_AT), at = new THREE.Vector3(); let seen = 0, least = Infinity, when = 0;
    roll('kette', 28.5, 31.35, (cast, t, s) => { if (cutAt(SCRIPTS.kette, t).id !== '3c') return; s.scene.updateMatrixWorld(true); for (const p of cast) { if (!p.root.visible) continue; seen++; const d = p.root.localToWorld(at.copy(p.fig.S.p[B.head]!)).distanceTo(sun) - SUN_R; if (d < least) { least = d; when = t; } } });
    expect(seen).toBeGreaterThan(100); expect(least, `bei ${when.toFixed(2)} s`).toBeGreaterThan(0.7);
  });
  it('niemand steckt in Fels, Grabstein oder Kerzenwand', () => {
    // Von innen sieht man in fünf von sechs Richtungen die Rückseite desselben Gegenstands (unten sind die meisten offen)
    const rays = [[1, 0.1, 0.07], [-1, 0.05, -0.1], [0.08, 1, 0.05], [0.1, -1, -0.07], [-0.06, 0.1, 1], [0.05, -0.08, -1]].map((d) => new THREE.Vector3(...(d as [number, number, number])).normalize()), ray = new THREE.Raycaster(), at = new THREE.Vector3(), mid = new THREE.Vector3(), n = new THREE.Vector3(); ray.far = 4;
    const within = (m: THREE.Mesh) => { const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (mid.copy(g.boundingSphere!.center).applyMatrix4(m.matrixWorld).distanceTo(at) > g.boundingSphere!.radius * m.matrixWorld.getMaxScaleOnAxis()) return false; const mat = m.material as THREE.Material, side = mat.side; let free = 0; mat.side = THREE.DoubleSide; for (const d of rays) { ray.set(at, d); const h = ray.intersectObject(m, false)[0]; if (!(h && h.distance > 0.03 && n.copy(h.face!.normal).transformDirection(m.matrixWorld).dot(d) > 0) && ++free > 1) break; } mat.side = side; return free < 2; };
    const bones = [B.spine, B.chest, B.head, B.handL, B.handR, B.shinL, B.shinR, B.footL, B.footR], stuck = new Set<string>(); let seen = 0;
    for (const [id, from, to] of [['k_valtheris', 10.3, 15.9], ['kette', 71.5, 76.9], ['u_close', 0.1, 8]] as const) roll(id, from, to, (cast, t, s) => {
      s.scene.updateMatrixWorld(true); const own = new Set<THREE.Object3D>(), things: THREE.Mesh[] = []; for (const p of cast) p.root.traverse((o) => own.add(o)); (s as unknown as Inside).sets.get(cutAt(SCRIPTS[id], t).set)!.group.traverseVisible((o) => { if ((o as THREE.Mesh).isMesh && !own.has(o) && !(o as THREE.InstancedMesh).isInstancedMesh) { const g = (o as THREE.Mesh).geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere!.radius < 5) /* einzelne Dinge; Boden und Mauern sind je ein großes Netz */ things.push(o as THREE.Mesh); } });
      for (const p of cast) if (p.root.visible) for (const b of bones) { seen++; p.root.localToWorld(at.copy(p.fig.S.p[b]!)); for (const m of things) if (within(m)) stuck.add(`${id} ${t.toFixed(1)} s: ${p.fig.model.key} ${p.fig.model.rig.names[b]}`); }
    }, 2.5);
    expect(seen).toBeGreaterThan(1500); expect([...stuck]).toEqual([]);
  }, 60_000);
  it('in der offenen Kellertür hängt nichts in der Luft', () => {
    roll('u_close', 9, 9.1, () => {}); const set = (built('u_close') as unknown as Inside).sets.get('cellar') as unknown as { outside: THREE.Group }, w = new THREE.Vector3(), found = new Set<string>(); let seen = 0; set.outside.updateMatrixWorld(true);
    set.outside.traverse((o) => { const m = o as THREE.Mesh, p = m.geometry?.attributes.position; if (!p) return; for (let i = 0; i < p.count; i++) { seen++; w.fromBufferAttribute(p as THREE.BufferAttribute, i).applyMatrix4(m.matrixWorld); if (Math.abs(w.x) < 1.6 && w.y > 0.4 && w.y < 3.5 && w.z > -0.9 && w.z < 0.95) found.add(`${m.position.toArray()}`); } });
    expect(seen).toBeGreaterThan(5000); expect([...found]).toEqual([]);
  });
  it('wer geht, dessen stehender Fuß haftet am Boden', () => {
    // Der ruhigere Fuß jedes Bilds im Verhältnis zum Körper. Beim Rennen gibt es Flugphasen, darum zählt die Mitte aller Bilder; gemessen wird am Knöchel, der beim Abrollen etwas wandert.
    const slip = (from: number, to: number, who: number) => { const at = [new THREE.Vector3(), new THREE.Vector3()], was = [new THREE.Vector3(), new THREE.Vector3()], root = new THREE.Vector3(), k: number[] = []; let way = 0, n = 0; roll('kette', from, to, (cast) => { const p = cast[who]!, flat = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z); p.root.updateMatrixWorld(true); [B.footL, B.footR].forEach((b, i) => p.fig.boneWorld(b, at[i]!)); const d = flat(p.root.position, root); if (n++ > 3) { way += d; k.push(Math.min(flat(at[0]!, was[0]!), flat(at[1]!, was[1]!)) / d); } was[0]!.copy(at[0]!); was[1]!.copy(at[1]!); root.copy(p.root.position); }, 60); return { way, mid: k.sort((a, b) => a - b)[k.length >> 1]! }; };
    for (const [name, r] of [['Held', slip(83.6, 86.8, 0)], ['Gefährte', slip(83.6, 86.8, 1)], ['Kind', slip(1, 4.6, 0)]] as const) { expect(r.way, name).toBeGreaterThan(3); expect(r.mid, name).toBeLessThan(0.25); }
  });
});
describe('Vorbau', () => {
  it('derselbe Film wird nur einmal gebaut, nach dem Abspielen neu', () => {
    const k = new FilmKeeper(), none = (() => { throw new Error(); }) as never, a = k.take('laterne', previewCast('shade'), deps, none); expect(k.take('laterne', previewCast('shade'), deps, none)).toBe(a); const b = k.take('laterne', previewCast('arcanist'), deps, none); expect(b).not.toBe(a); expect(a.gone).toBe(true); b.dispose(); expect(k.take('laterne', previewCast('arcanist'), deps, none)).not.toBe(b); k.drop();
  });
  it('nimmt auch Figuren mit, die nur im Film vorkommen: Netz, Fernnetz und Schatten', () => {
    // Was der Vorrat der Figuren und der Requisiten kennt, gehört nicht dem Film. Beides geht hier zuletzt, dann darf nichts übrig sein
    for (const id of ['kette', 'k_citadel', 'k_woods'] as FilmId[]) { const s = new FilmScene(id, previewCast('guardian'), deps); s.finish(); const open = new Map<THREE.BufferGeometry, string>(); s.scene.traverse((o) => { const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; if (g && !open.has(g)) { open.set(g, `${o.type} n${g.attributes.position?.count}`); g.addEventListener('dispose', () => open.delete(g)); } }); const all = open.size; s.dispose(); clearPropCache(); for (const c of cachedModels()) for (const g of [c.geometry, c.far, c.solid, knownShadow(c.solid ?? c.geometry)]) if (g) open.delete(g); expect(all, id).toBeGreaterThan(10); expect([...open.values()], id).toEqual([]); }
  });
  it('gibt alle Netze und Texturen der Bühne wieder frei', () => {
    const s = new FilmScene('laterne', previewCast('soulcaller'), deps); s.finish(); const open = new Set<THREE.BufferGeometry>(); s.scene.traverse((o) => { const m = o as THREE.InstancedMesh; if (m.isInstancedMesh) { open.add(m.geometry); m.geometry.addEventListener('dispose', () => open.delete(m.geometry)); } }); const all = open.size; s.dispose(); expect(all).toBeGreaterThan(3); expect(open.size).toBeLessThan(all); expect(s.gone).toBe(true);
  });
});
