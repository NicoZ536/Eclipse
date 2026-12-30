import type * as T from 'three';
import type { LevelMap, PropPlacement } from '../../../../contracts/sim';
import type { Environment, EnvDeps } from '../../../../render/environment';
import { propY } from '../../../../render/environment/field';
import type { Theme } from '../../../../render/environment/theme';
import type { Sieve } from '../../../../render/environment/sieve';
import { worldMaterial } from '../../../../render/core/world';
import { stageOnDraw } from '../../../../render/geo/stages';
import type { Steps } from '../../../../render/figures/core/tables';
import type { Kit } from '../../../game/kit';
import { loadModels, modelOf, stagesOf } from './models';

interface Inner { env: Environment | null; map: LevelMap | null; scene: T.Scene; deps: EnvDeps; q: { tier: 'low' | 'medium' | 'high'; shadows: boolean }; post: { theme(t: Theme): void } | null; gl: T.WebGLRenderer; tex: { floors(gl: T.WebGLRenderer, map: ArrayLike<number>): Steps }; sight: { clear(): void }; lights: { map: unknown[] } }
type Build = (d: EnvDeps, map: LevelMap) => Steps<Environment>;
/** Rechenzeit je Bild für den Nachbau, ms */ const BUDGET = 7, /** Ruhe nach der letzten Änderung, ms */ CALM = 320, /** so viele neue Dinge zeigt die Vorschau einzeln */ MANY = 400;
const keyOf = (p: PropPlacement) => `${p.kind}|${p.variant}|${p.x}|${p.z}|${p.rot}|${p.scale}|${p.hidden ? 1 : 0}`;

/**
 * Zieht das Bild einer geänderten Karte nach. Sofort: Verändertes verschwindet aus den Stapeln des Renderers und steht als einzelnes Netz an der neuen Stelle.
 * Danach baut derselbe Code wie beim Betreten die Umgebung in kleinen Stücken neben dem laufenden Bild neu und tauscht sie am Ende aus.
 */
export class Redraw {
  private group: T.Group; private lifted: { sieve: Sieve; id: number }[] = []; private shown = new Map<string, T.Mesh>(); private seen: LevelMap | null = null; private since = 0; private wanted = false;
  private job: { steps: Steps; stop(): void } | null = null; private at = new Map<string, { sieve: Sieve; id: number }[]>(); private indexed: Environment | null = null; /** gerade gezogen: ref → Netz */ private held = new Map<string, { mesh: T.Object3D; back(): void }>();
  /** meldet Beginn und Ende des Nachbaus */ busy: (on: boolean) => void = () => {}; /** Zahl der fertigen Nachbauten, für Prüfungen */ builds = 0; /** nach jedem Austausch */ done: () => void = () => {};
  constructor(private kit: Kit, private build: () => Build | null) { this.group = new kit.THREE.Group(); this.group.name = 'editor.preview'; kit.on('frame', () => this.frame()); kit.on('world', () => this.reset()); }
  private get r(): Inner { return this.kit.render as unknown as Inner; }
  get working() { return !!this.job || this.wanted; }

  private reset() { this.job?.stop(); this.job = null; this.wanted = false; this.at.clear(); this.indexed = null; this.lifted = []; for (const m of this.shown.values()) this.group.remove(m); this.shown.clear(); this.held.clear(); this.shade = null; this.group.clear(); this.group.removeFromParent(); this.seen = null; this.busy(false); }
  /** Umgebung neu bauen lassen, auch ohne geänderte Karte (Bewuchs, Wetter, Wasserfarbe) */
  request() { this.wanted = true; this.since = performance.now(); }

  private frame() {
    const { r, kit } = this, w = kit.world; if (!w || !r.env || !r.map || kit.app.screen !== 'game') return; if (!this.seen) this.seen = r.map;
    if (w.map !== this.seen) { this.seen = w.map; this.differ(r.map, w.map); this.request(); if (this.job) { this.job.stop(); this.job = null; } }
    if (this.held.size) return; if (this.wanted && !this.job && performance.now() - this.since > CALM) this.begin(w.map);
    if (this.job) { const end = performance.now() + BUDGET; try { for (;;) { const s = this.job.steps.next(); if (s.done) { this.job = null; break; } if (s.value === 'wait' || performance.now() > end) break; } } catch (e) { this.job?.stop(); this.job = null; this.busy(false); throw e; } }
  }

  // ---- sofortige Vorschau
  private find(p: PropPlacement) {
    const env = this.r.env!; if (this.indexed !== env) { this.indexed = env; this.at.clear(); const M = new this.kit.THREE.Matrix4(); for (const o of env.root.children) { const m = o as T.BatchedMesh, sieve = m.userData.sieve as Sieve | undefined; if (!m.isBatchedMesh || !sieve) continue; for (let id = 0; id < sieve.cap; id++) { try { m.getMatrixAt(id, M); } catch { break; } const k = `${M.elements[12]}|${M.elements[14]}`, l = this.at.get(k); if (l) l.push({ sieve, id }); else this.at.set(k, [{ sieve, id }]); } } }
    const M = new this.kit.THREE.Matrix4(), c = Math.cos(p.rot) * p.scale; return (this.at.get(`${Math.fround(p.x)}|${Math.fround(p.z)}`) ?? []).filter(({ sieve, id }) => { sieve.mesh.getMatrixAt(id, M); return Math.abs(M.elements[0]! - c) < 1e-3; });
  }
  private hide(p: PropPlacement) { const l = this.find(p); for (const q of l) q.sieve.lift(q.id, true); return l; }
  private differ(old: LevelMap, now: LevelMap) {
    for (const h of this.held.values()) this.group.remove(h.mesh); this.held.clear(); for (const q of this.lifted) q.sieve.lift(q.id, false); this.lifted = [];
    const a = new Map(old.props.map((p) => [keyOf(p), p])), b = new Map(now.props.map((p) => [keyOf(p), p])); for (const [k, p] of a) if (!b.has(k) && !p.hidden) this.lifted.push(...this.hide(p));
    const fresh = [...b].filter(([k, p]) => !a.has(k) && !p.hidden).slice(0, MANY), keep = new Set(fresh.map(([k]) => k)); for (const [k, m] of this.shown) if (!keep.has(k)) { this.group.remove(m); this.shown.delete(k); }
    for (const [k, p] of fresh) if (!this.shown.has(k)) { const m = this.stand(p); if (m) { this.shown.set(k, m); this.group.add(m); } } this.attach();
  }
  private attach() { if (this.group.children.length) { if (this.group.parent !== this.r.scene) this.r.scene.add(this.group); } else this.group.removeFromParent(); }
  /** Einzelnes Netz wie im Stapel; fehlt seine Datei noch, folgt es, sobald sie da ist */
  stand(p: PropPlacement): T.Mesh | null {
    const { kit, r } = this, env = r.env; if (!env || !r.map) return null; const m = new kit.THREE.Mesh<T.BufferGeometry, T.Material>(new kit.THREE.BufferGeometry(), this.material(false)), own = () => { if (r.env !== env && !r.map) return; const g = modelOf(p.kind, p.variant, env.theme); if (!g) return; m.geometry = stagesOf(g.geo, r.q.tier); m.material = this.material(g.tall); m.castShadow = r.q.shadows; m.receiveShadow = true; stageOnDraw(m, true); };
    m.frustumCulled = false; this.pose(m, p); void loadModels([p], env.theme).then(own, () => {}); own(); return m;
  }
  pose(m: T.Object3D, p: PropPlacement) { const f = this.r.env!.field; m.position.set(p.x, propY(f, p), p.z); m.rotation.set(0, p.rot, 0); m.scale.setScalar(p.scale); }
  /** dasselbe Material wie die Stapel: kein zweiter Shader */
  private material(tall: boolean): T.Material { const { mats, u, lights } = this.r.deps, id = this.r.map!.regionId, o = { firm: tall, side: this.kit.THREE.DoubleSide, dim: id !== 'lightsands' }, k = JSON.stringify([o.dim, undefined, o.firm, o.side, undefined, undefined, undefined, undefined]); let m = mats.get(k); if (!m) mats.set(k, (m = worldMaterial(u, lights.skip, o))); return m; }

  /** Ziehen: zeigt die Requisite `was` an der Stelle `now`, ohne die Karte anzufassen */
  drag(ref: string, was: PropPlacement, now: PropPlacement) {
    let h = this.held.get(ref); if (!h) { const k = keyOf(was), mine = this.shown.get(k); if (mine) { h = { mesh: mine, back: () => this.pose(mine, was) }; } else { const l = was.hidden ? [] : this.hide(was), m = this.stand(was); if (!m) return; this.group.add(m); this.attach(); h = { mesh: m, back: () => { this.group.remove(m); for (const q of l) q.sieve.lift(q.id, false); } }; } this.held.set(ref, h); }
    this.pose(h.mesh, now);
  }
  /** Ziehen vorbei. Hat sich die Karte geändert, übernimmt deren Vorschau; sonst steht alles wieder am alten Platz. */
  drop() { if (!this.held.size) return; if (this.kit.world && this.kit.world.map === this.seen) for (const h of this.held.values()) h.back(); else return; this.held.clear(); }

  private shade: { key: string; mesh: T.Mesh } | null = null;
  /** Vorschau unter dem Zeiger beim Platzieren; null = keine */
  ghost(p: PropPlacement | null) { const key = p ? `${p.kind}/${p.variant}` : ''; if (this.shade && this.shade.key !== key) { this.group.remove(this.shade.mesh); this.shade = null; } if (p) { if (!this.shade) { const mesh = this.stand(p); if (!mesh) return; this.shade = { key, mesh }; this.group.add(mesh); } this.pose(this.shade.mesh, p); } this.attach(); }

  // ---- Nachbau
  private begin(map: LevelMap) {
    const make = this.build(); if (!make) return; const { r, kit } = this, d = r.deps, { scene } = r; this.wanted = false; this.busy(true); let root: T.Group | null = null;
    const texture = (v: unknown) => v === null || !!(v as T.Texture | null)?.isTexture, looks = Object.entries(d.u as unknown as Record<string, { value: unknown }>).filter(([, x]) => texture(x.value)).map(([, x]) => [x, x.value] as const), floor = [...d.mats].filter(([k]) => k.startsWith('ground')).flatMap(([, m]) => Object.values((m.userData.extra ?? {}) as Record<string, { value: unknown }>).map((x) => [x, x.value] as const)), lights = d.lights.map;
    // Die neue Umgebung entsteht unsichtbar neben der alten
    const stage = { add(o: T.Group) { root = o; o.visible = false; scene.add(o); }, remove(o: T.Object3D) { scene.remove(o); }, get background() { return scene.background; }, set background(v) { scene.background = v; }, get fog() { return scene.fog; }, set fog(v) { scene.fog = v; } } as unknown as T.Scene, inner = make({ ...d, scene: stage }, map); let over = false;
    const steps = function* (this: Redraw): Steps {
      yield* r.tex.floors(r.gl, map.ground); const env = yield* inner; over = true; const old = r.env, fresh = d.lights.map; r.sight.clear(); old?.dispose(); d.lights.map = fresh; r.env = env; r.map = map; if (root) root.visible = true;
      r.post?.theme(env.theme); r.gl.toneMappingExposure = env.theme.exposure; for (const m of this.shown.values()) this.group.remove(m); this.shown.clear(); this.lifted = []; this.at.clear(); this.indexed = null; this.attach(); this.builds++; this.busy(false); this.done();
    }.call(this);
    this.job = { steps, stop: () => { if (over) return; over = true; inner.return(undefined as never); for (const [x, v] of [...looks, ...floor]) x.value = v; d.lights.map = lights; void kit; } };
  }
}
