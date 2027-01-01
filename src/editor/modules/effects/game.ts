import type * as T from 'three';
import type { GameSession } from '../../../contracts/app';
import type { Element, WeaponType } from '../../../contracts/ids';
import { ELEMENTS } from '../../../contracts/ids';
import type { Actor, FigureLook, SimEvent } from '../../../contracts/sim';
import { type At, toLayer } from '../../../pack/view/effects/calls';
import { type Run, type Watch, engage, watchOf, within } from '../../../pack/view/effects/hook';
import { effectsView } from '../../../pack/view/effects';
import { type Change, type Effect, type Layer, LIMITS, NORMAL, lengthOf } from '../../../pack/shape/effects';
import { LightPool } from '../../../render/core/lights';
import { createWorldUniforms } from '../../../render/core/world';
import { createPreviewFigure } from '../../../render/figures';
import type { Figure } from '../../../render/figures';
import { createFx, type Fx, type FxCtx } from '../../../render/fx';
import { recipeIds } from '../../../render/fx/recipes/named';
import { SYNERGY } from '../../../render/fx/recipes/synergy';
import type { Kit } from '../../game/kit';
import { Stage } from '../animation/game/stage';

export interface Known { id: string; name: string; group: string; /** weitere Suchwörter */ words?: string }
/** Womit ein Effekt des Spiels ausgelöst wird; im Spiel kommt das aus dem Kampf */
export interface Trigger { element: Element; r: number; /** Abstand zum Ziel in m, falls er zwei Stellen verbindet */ reach: number }
export interface Recorded { layers: Layer[]; r: number; reach?: number; trigger: Trigger; /** kennt der Effekt ein Ziel, ein Element? */ asks: { target: boolean; element: boolean }; /** mehr Aufrufe, als sich als Schichten zeigen lassen */ cut: number }
export type Shown = { kind: 'own'; id: string; effect: Effect } | { kind: 'game'; id: string; change: Change | null };
export interface Load { /** lebende Teilchen jetzt und höchstens */ now: number; peak: number; /** Plätze im Vorrat der laufenden Qualitätsstufe */ cap: number; /** Zeichenaufrufe höchstens */ draws: number; /** Dreiecke höchstens */ tris: number; tier: string }
export interface Timing { /** ms je Bild für den Effekt allein */ ms: number; /** Streuung der Messung (ms) */ noise: number; w: number; h: number; at: number }
export interface EffectPart {
  known(): Known[]; record(id: string, t?: Partial<Trigger>): Recorded; show(s: Shown | null, t?: Partial<Trigger>): void; /** neue Werte des gezeigten Effekts, ohne ihn neu zu öffnen */ update(s: Shown): void;
  readonly showing: Shown | null; readonly open: boolean; playing: boolean; loop: boolean; speed: number; readonly t: number; /** Dauer einer Runde */ readonly dur: number; seek(t: number): void; restart(): void;
  figure: 'beside' | 'inside' | 'none'; view(v: 'game' | 'near' | 'side'): void; sound: boolean; load(): Load; measure(): Promise<Timing>; on(fn: (n: 'tick' | 'closed') => void): () => void; close(): void;
  /** Spielt einen Effekt in der laufenden Szene neben dem Helden */ inScene(id: string): void; abilities(): { id: string; name: string; group: string }[]; elements(): { id: string; name: string }[];
}
interface Inner { tex: FxCtx['tex']; q: FxCtx['q']; post: { flash(c: string, s: number, d: number): void; shock(x: number, y: number, s: number): void } | null; worldToScreen(x: number, y: number, z: number): { x: number; y: number }; w: number; h: number; gl: T.WebGLRenderer }
const ELEMENT: Record<Element, string> = { physical: 'Körperlich', fire: 'Feuer', ice: 'Eis', lightning: 'Blitz', shadow: 'Schatten', arcane: 'Arkan', poison: 'Gift', spirit: 'Geist' };
const LOOK = { weapon: 'hammer', armorTier: 2, weaponTier: 2, tint: '#5a3fa0' } as unknown as FigureLook & { weapon: WeaponType };
/** Ereignisse ohne eigenen Namen im Spiel */
const MOMENTS: [string, string, string, string?][] = [...ELEMENTS.flatMap((e): [string, string, string][] => [[`hit.${e}`, `Treffer: ${ELEMENT[e]}`, 'Treffer'], [`crit.${e}`, `Kritischer Treffer: ${ELEMENT[e]}`, 'Treffer'], [`tick.${e}`, `Schaden über Zeit: ${ELEMENT[e]}`, 'Treffer']]),
  ['heal', 'Heilung', 'Figuren'], ['miss', 'Daneben', 'Figuren', 'ausgewichen'], ['parry', 'Parade', 'Figuren', 'abwehren block'], ['dodge', 'Ausweichen', 'Figuren', 'rolle'], ['stagger', 'Taumeln', 'Figuren'], ['downed', 'Am Boden', 'Figuren'], ['revived', 'Wiederbelebt', 'Figuren'], ['level', 'Aufstieg', 'Figuren', 'level'], ['death', 'Gegner stirbt', 'Figuren', 'tod'], ['death.boss', 'Boss stirbt', 'Figuren', 'tod'], ['spawn.emerge', 'Gegner erscheint', 'Figuren', 'spawn'], ['spawn.portal', 'Gegner tritt durch ein Portal', 'Figuren', 'spawn'], ['spawn.summon', 'Beschwörung', 'Figuren', 'spawn'],
  ...(['burn', 'chill', 'freeze', 'shock', 'bleed', 'stun', 'root', 'slow', 'silence', 'mark', 'curse', 'weaken', 'vulnerable', 'soulbind', 'haste', 'fortify', 'empower', 'enrage', 'regen', 'invisible', 'invulnerable'] as const).map((s, i): [string, string, string] => [`status.${s}`, `Zustand beginnt: ${['Brennen', 'Unterkühlt', 'Gefroren', 'Geschockt', 'Blutung', 'Betäubt', 'Festgewurzelt', 'Verlangsamt', 'Verstummt', 'Markiert', 'Verflucht', 'Geschwächt', 'Verwundbar', 'Seelengebunden', 'Eile', 'Gestärkt', 'Ermächtigt', 'Raserei', 'Regeneration', 'Unsichtbar', 'Unverwundbar'][i]}`, 'Zustände']),
  ['pickup.resource', 'Rohstoff aufgehoben', 'Welt', 'beute'], ['pickup.item', 'Gegenstand aufgehoben', 'Welt', 'beute'], ['pickup.potion', 'Trank aufgehoben', 'Welt', 'beute'], ['pickup.health', 'Lebenskugel aufgehoben', 'Welt', 'beute'], ['reward', 'Erfahrung', 'Welt', 'belohnung'], ['boon', 'Segen gewählt', 'Welt'], ['interact.chest', 'Truhe öffnet sich', 'Welt'], ['interact.shrine', 'Schrein benutzt', 'Welt'], ['interact.campfire', 'Feuerstelle benutzt', 'Welt'], ['ping', 'Zeichen geben', 'Welt'], ['bossIntro', 'Boss tritt auf', 'Bosse'], ['bossPhase', 'Boss wechselt die Phase', 'Bosse'], ['bossDown', 'Boss besiegt', 'Bosse'], ['midboss.intro', 'Zwischengegner tritt auf', 'Bosse'], ['midboss.down', 'Zwischengegner fällt', 'Bosse']];
/** Mitgeschnitten wird höchstens so lange (s) */ const TAPE = 4, STEP = 1 / 60;

/** Leere Bühne mit eigenem Effektsystem: Hier laufen die echten Rezepte des Spiels mit seinen Shadern, nur ohne Welt drumherum. */
export default (kit: Kit): EffectPart => {
  const { THREE, registry } = kit, stage = new Stage(kit), inner = kit.render as unknown as Inner, ears = new Set<(n: 'tick' | 'closed') => void>(), tell = (n: 'tick' | 'closed') => { for (const f of ears) f(n); };
  let group: T.Group | null = null, fx: Fx | null = null, lights: LightPool | null = null, leave: (() => void) | null = null, hero: Figure | null = null, showing: Shown | null = null, trigger: Partial<Trigger> = {}, t = 0, dur = 1.5, peak = 0, draws = 0, tris = 0, jolt = 0, tier = '', drop: { dispose(): void }[] = []; const tapes = new Map<string, Recorded>(), u = createWorldUniforms();
  const focus = new THREE.Vector3(), session = {} as { state: { actors: Actor[]; time: number; tick: number } & Record<string, unknown>; map: unknown; localId: number; alpha: number };
  const body = (id: number, x: number, z: number, more: object): Actor => ({ id, kind: 'player', team: 'heroes', defId: 'guardian', name: '', x, z, px: x, pz: z, y: 0, vx: 0, vz: 0, facing: 0, pf: 0, scale: 1, r: 0.45, hp: 100, dead: false, deadT: 0, downed: false, guarding: false, statuses: [], action: null, anim: { clip: 'idle', t: 0, dur: 0, seq: 1 }, stats: { maxHp: 100 }, intent: { targetId: 0, aimX: 0, aimZ: 4 }, elite: [], tags: [], mem: {}, look: LOOK, level: 1, shield: 0, ownerId: 0, ...more }) as unknown as Actor;
  /** Die Runde, die ein Ereignis braucht: ein Held in der Mitte, ein Gegner vor ihm */
  const fresh = () => { session.localId = 1; session.alpha = 1; session.map = { rooms: [{ id: 1, x: 0, z: 0, r: 8, type: 'combat' }], regionId: 'hub', w: 40, h: 40 }; session.state = { actors: [body(1, 0, 0, {}), body(2, 0, 0, { kind: 'enemy', team: 'foes', defId: 'lost' })], interactables: [{ id: 1, kind: 'chest', x: 0, z: 0, used: false, data: {} }], pickups: [], projectiles: [], zones: [], gates: [], run: { bossId: 0 }, spec: { regionId: 'hub' }, time: 0, tick: 0, over: false } as never; };
  const seeded = <R>(work: () => R, seed = 7): R => { const was = Math.random; let s = seed; Math.random = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; try { return work(); } finally { Math.random = was; } };
  const s = () => session as unknown as GameSession;

  // ---- Auslösen
  const specs = (id: string) => registry.Abilities.all().flatMap((d) => (d.hits ?? []).filter((h) => h.fx === id).map((h) => ({ d, h })));
  /** Womit das Spiel diesen Effekt auslöst: aus der Fähigkeit, zu der er gehört, sonst eine mittlere Größe */
  const usual = (id: string): Trigger => { const hit = specs(id)[0], shape = hit?.h.shape as { k: string; r?: number; l?: number } | undefined, r = shape ? shape.r ?? shape.l ?? 2 : /^(impact|hit|crit|tick)/.test(id) ? 1.2 : 2, word = ELEMENTS.find((e) => id.includes(e)) ?? (/fire|flame|lava|ember|ash|forge|heat|sun/.test(id) ? 'fire' : /frost|ice|snow|cold|water|tide|sea/.test(id) ? 'ice' : /soul|spirit|heal|light/.test(id) ? 'spirit' : /shadow|dark|eclipse|void/.test(id) ? 'shadow' : 'physical'); return { element: (hit?.d.element as Element | undefined) ?? word, r: Math.min(12, r), reach: 4 }; };
  const eventOf = (id: string, g: Trigger, asks: { target: boolean; element: boolean }): SimEvent | 'level' => {
    const [a, b = '', c = ''] = id.split('.'), el = (ELEMENTS as readonly string[]).includes(b) ? (b as Element) : g.element, at = { x: 0, z: 0 }, me = session.state.actors[0]!;
    switch (a) {
      case 'hit': case 'crit': case 'tick': return { type: 'hit', srcId: 1, dstId: 2, ...at, amount: 20, crit: a === 'crit', element: el, heavy: a === 'crit', blocked: false, shielded: false, dot: a === 'tick', dir: 0 }; case 'heal': return { type: 'heal', srcId: 1, dstId: 1, amount: 20 }; case 'miss': return { type: 'miss', dstId: 1, reason: 'dodge' }; case 'parry': return { type: 'parry', srcId: 2, dstId: 1, ...at };
      case 'cast': { const d = registry.Abilities.find(b), phase = c === 'windup' ? 'windup' : 'active', w = Math.max(0.2, d?.windup ?? 0.3); me.action = { id: b, phase, t: phase === 'windup' ? 0 : w, windup: w, active: Math.max(0.1, d?.active ?? 0.15), recover: d?.recover ?? 0.4, aim: 0, aimX: 0, aimZ: 4, targetId: 0, hit: 0 } as never; return { type: 'cast', actorId: 1, ability: b, phase }; }
      case 'dodge': case 'stagger': case 'downed': return { type: a, actorId: 1 }; case 'revived': return { type: 'revived', actorId: 1, byId: 1 }; case 'level': return 'level'; case 'status': return { type: 'status', actorId: 1, status: b as never, on: true }; case 'death': return { type: 'death', actorId: 2, killerId: 1, kind: 'enemy', defId: 'lost', ...at, elite: false, boss: b === 'boss' }; case 'spawn': return { type: 'spawn', actorId: 2, look: b as never };
      case 'pickup': return { type: 'pickup', playerId: 1, kind: b as never, amount: 10, ...(b === 'resource' ? { resource: 'gold' as never } : {}) }; case 'reward': return { type: 'reward', playerId: 1, xp: 120 }; case 'boon': return { type: 'boon', playerId: 1, boon: { id: registry.Boons.all()[0]!.id, rank: 1 } as never }; case 'interact': return { type: 'interact', actorId: 1, interactableId: 1, kind: b as never }; case 'ping': return { type: 'ping', playerId: 1, ...at };
      case 'syn': return { type: 'synergy', id: b, name: '', ...at, byId: 1, withId: 1 }; case 'bossIntro': return { type: 'bossIntro', actorId: 2, bossId: 'hollow_stag' }; case 'bossPhase': return { type: 'bossPhase', actorId: 2, bossId: 'hollow_stag', phase: 2 }; case 'bossDown': return { type: 'bossDown', bossId: 'hollow_stag' }; case 'midboss': return { type: 'midboss', actorId: 2, midboss: 'raven_hunter', what: b as never };
      default: { // Fragt das Rezept nach einem Ziel oder dem Element, merkt sich das der Mitschnitt; ein Ziel bekommt es nur dann
        const e = { type: 'fx', fx: id, ...at, r: g.r, dir: 0 } as Record<string, unknown>; Object.defineProperties(e, { x2: { enumerable: true, get: () => { asks.target = true; return g.reach > 0 ? 0 : undefined; } }, z2: { enumerable: true, get: () => { asks.target = true; return g.reach > 0 ? g.reach : undefined; } }, element: { enumerable: true, get: () => { asks.element = true; return g.element; } } }); return e as unknown as SimEvent; }
    }
  };
  const fire = (id: string, g: Trigger, run: Omit<Run, 'born' | 'at'>, asks = { target: false, element: false }) => {
    const e = eventOf(id, g, asks), linked = typeof e === 'object' && e.type === 'fx', at: At = { x: 0, z: 0, dir: 0, r: g.r, ...(linked && g.reach > 0 && tapes.get(id)?.asks.target ? { x2: 0, z2: g.reach } : {}) };
    try { within({ ...run, at, born: watch()?.time ?? 0 }, () => { if (e === 'level') fx!.levelUp?.(1); else fx!.handle(e, s()); }); } catch (x) { console.warn(`Effekt „${id}“ braucht mehr, als die Bühne bietet`, x); } return at;
  };
  const watch = (): Watch | null => (group ? watchOf(group) : null);
  /** Ein Schritt der Effektzeit */
  const step = (dt: number) => { const st = session.state; st.time += dt; st.tick++; for (const a of st.actors) { const ac = a.action as { t: number; windup: number; active: number; recover: number; phase: string } | null; if (!ac) continue; ac.t += dt; if (ac.phase === 'windup' && ac.t >= ac.windup) ac.phase = 'active'; if (ac.t > ac.windup + ac.active + ac.recover) a.action = null; } fx!.update(dt, s(), kit.view.camera); lights!.update(dt, focus); };

  // ---- Bühne
  const build = () => {
    if (fx) return; group = new THREE.Group(); group.name = 'effekte'; stage.add(group); lights = new LightPool(group as never, inner.q); const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); black.needsUpdate = true; u.uLightMap.value = black; u.uDetail.value = inner.tex.detail.texture; u.uFocus.value.set(0, 0, 0); drop.push(black); tier = inner.q.tier;
    const ctx = { scene: group, q: inner.q, u, tex: inner.tex, lights, figure: (id: number) => (id === 1 ? hero ?? undefined : undefined), heightAt: () => 0, hitstop() {}, kick(_d: number, a: number) { jolt = Math.max(jolt, a * 1.5); }, shake(_x: number, _z: number, p: number) { jolt = Math.max(jolt, p); }, flash(c: string, k: number, d: number) { inner.post?.flash(c, k, d); }, shock(x: number, z: number, k: number) { const p = inner.worldToScreen(x, 0.5, z); inner.post?.shock(p.x / inner.w, 1 - p.y / inner.h, k); } } as unknown as FxCtx;
    leave = engage(); fx = createFx(ctx); /* Die Standringe der Figuren gehören zum Spielfeld, nicht zum Effekt */ for (const o of group.children) { const m = (o as T.Mesh).material as T.ShaderMaterial | undefined; if (m?.uniforms && Object.keys(m.uniforms).sort().join() === 'uInk,uResolution,uTime') m.visible = false; } fresh(); hero = createPreviewFigure('guardian', LOOK, inner.q); stage.add(hero.root); fx.update(0, s(), kit.view.camera); const w = watch(); if (w) w.sound = (n) => { if (self.sound) effectsView.now?.noise({ ...n, ...ear() }); };
  };
  /** Klänge gehören an die Stelle, von der aus das Spiel gerade hört */ const ear = () => { const a = kit.world?.actor(kit.session!.localId); return a ? { x: a.x, z: a.z } : { x: 0, z: 0 }; };
  const tear = () => { fx?.dispose(); fx = null; leave?.(); leave = null; lights = null; if (hero) { stage.remove(hero.root); hero.dispose(); hero = null; } if (group) stage.remove(group); group = null; for (const d of drop) d.dispose(); drop = []; };
  const place = () => { if (!hero) return; hero.root.visible = self.figure !== 'none'; hero.root.position.set(self.figure === 'inside' ? 0 : 1.9, 0, self.figure === 'inside' ? 0 : -1.4); hero.root.rotation.y = self.figure === 'inside' ? 0 : -0.7; hero.root.updateMatrixWorld(true); };
  /** Leert alles. Das Spiel zählt Treffer je Bild und zeichnet beim zweiten weniger: Jede Runde beginnt deshalb zu einer anderen Zeit. */ let rounds = 0; const clean = () => { fx!.reset(); watch()?.stop(); fresh(); step(((rounds = (rounds + 1) % 500) + 1) * 1e-5); };
  /** Beginnt die Runde von vorn */
  const begin = () => {
    if (!fx || !showing) return; clean(); jolt = 0; t = 0; const x = showing, w = watch(); if (!w) return;
    seeded(() => { if (x.kind === 'own') w.play(x.effect, { x: 0, z: 0, dir: 0 }); else { const g = { ...usual(x.id), ...trigger }, c = x.change, at = fire(x.id, g, { all: c?.all ?? NORMAL, mute: !!c?.layers }); if (c?.layers) w.play({ layers: c.layers, all: c.all, r: c.r, reach: c.reach }, at); } });
  };
  /** So weit (m) reicht der gezeigte Effekt nach vorn: Die Kamera nimmt auch sein Ende ins Bild */ let far = 0;
  const forward = () => { const x = showing, l = !x ? [] : x.kind === 'own' ? x.effect.layers : x.change?.layers ?? part.record(x.id, trigger).layers, n = (v: unknown) => (typeof v === 'number' ? v : 0); const most = l.reduce((m, q) => (q.off ? m : Math.max(m, q.at[2] + (q.kind === 'shot' || q.kind === 'lance' ? n(q.p.len) * Math.cos((n(q.p.turn) * Math.PI) / 180) : 0), q.kind === 'beam' ? n(q.p.tz) : 0)), 0); return most > 3 ? Math.min(16, most) : 0; };
  const length = () => { const x = showing; if (!x) return 1.5; if (x.kind === 'own') return Math.max(0.3, x.effect.every); const l = x.change?.layers ?? part.record(x.id, trigger).layers; return Math.min(LIMITS.dur, Math.max(0.6, lengthOf(l) * (x.change?.all.life ?? 1) + 0.35)); };
  const count = () => { let n = 0, d = 0, f = 0, first = true; const time = watch()?.time; if (!group || time === undefined) return { n, d, f }; for (const o of group.children) { const m = o as T.Mesh; if (!m.isMesh) continue; const geo = m.geometry as T.InstancedBufferGeometry; if (!geo.isInstancedBufferGeometry) continue; const top = first; first = false; if (!m.visible || !geo.instanceCount) continue; d++; f += ((geo.index?.count ?? geo.attributes.position!.count) / 3) * geo.instanceCount; if (top) { const a = geo.attributes.a0 as T.InterleavedBufferAttribute, data = a.data.array, now = (((m.material as T.ShaderMaterial).uniforms.uFxT as { value: number }).value); for (let i = 0; i < geo.instanceCount; i++) { const born = data[i * a.data.stride + 3]!; if (born <= now && now < born + data[i * a.data.stride + 7]!) n++; } } } return { n, d, f }; };
  const cap = () => { const m = group?.children.find((o) => ((o as T.Mesh).geometry as T.InstancedBufferGeometry | undefined)?.isInstancedBufferGeometry) as T.Mesh | undefined; return m ? (m.geometry.attributes.a0 as T.InterleavedBufferAttribute).data.count : 0; };
  let live = 0;
  const watchLoad = () => { const c = count(); live = c.n; peak = Math.max(peak, c.n); draws = Math.max(draws, c.d); tris = Math.max(tris, c.f); };
  stage.tick = (dt) => {
    if (!fx || !showing) return; if (inner.q.tier !== tier) { tear(); build(); place(); begin(); }
    hero?.tick(dt); if (self.playing) { const go = Math.min(0.1, dt) * self.speed; if (t + go >= dur) { if (self.loop) begin(); else self.playing = false; } if (self.playing) { t += go; step(go); } } else step(0);
    if (jolt > 0.002) { const c = kit.view.camera, k = jolt * 0.16; c.position.x += (Math.random() - 0.5) * k; c.position.y += (Math.random() - 0.5) * k; c.updateMatrixWorld(); jolt *= Math.exp(-dt * 7); }
    watchLoad(); tell('tick');
  };
  stage.closed = () => { showing = null; tear(); tell('closed'); };
  const wait = () => new Promise((ok) => { setTimeout(ok, 30); });

  const self = { playing: true, loop: true, speed: 1, figure: 'beside' as EffectPart['figure'], sound: false };
  const part: EffectPart = {
    known: () => {
      const byFx = new Map<string, string>(); for (const d of registry.Abilities.all()) for (const h of d.hits ?? []) if (h.fx && !byFx.has(h.fx)) byFx.set(h.fx, d.name); const syn = registry.Synergies.all();
      return [...recipeIds().map((id): Known => ({ id, name: byFx.get(id) ?? registry.Abilities.find(id)?.name ?? '', group: byFx.has(id) || registry.Abilities.find(id) ? 'Wirkung von Fähigkeiten' : 'Weitere' })), ...MOMENTS.map(([id, name, group, words]): Known => ({ id, name, group, words })), ...Object.keys(SYNERGY).map((id): Known => ({ id: `syn.${id}`, name: syn.find((x) => x.id === id)?.name ?? id, group: 'Synergien' })), ...registry.Abilities.all().flatMap((d): Known[] => [{ id: `cast.${d.id}.active`, name: `${d.name}: Auslösen`, group: 'Schwung und Zauber', words: 'cast' }, ...(d.windup >= 0.14 ? [{ id: `cast.${d.id}.windup`, name: `${d.name}: Ausholen`, group: 'Schwung und Zauber', words: 'cast' }] : [])])];
    },
    abilities: () => registry.Abilities.all().map((d) => ({ id: d.id, name: d.name, group: d.id.startsWith('x_') ? 'Eigene' : d.slot === 'enemy' ? 'Gegner' : 'Helden' })).sort((a, b) => Number(b.group === 'Eigene') - Number(a.group === 'Eigene')), elements: () => ELEMENTS.map((id) => ({ id, name: ELEMENT[id] })),
    record(id, o = {}) {
      const g = { ...usual(id), ...o }, key = `${id}|${g.element}|${g.r}|${g.reach}`, had = tapes.get(key); if (had) return had; const was = !fx; if (was) build(); clean(); const layers: Layer[] = [], asks = { target: false, element: false }; let cut = 0, place: At | null = null;
      seeded(() => { place = fire(id, g, { all: NORMAL, mute: true, tape: (c, at) => { if (layers.length >= LIMITS.layers) { cut++; return; } layers.push(toLayer(c, at, place ?? { x: 0, z: 0, dir: 0 })); } }, asks); for (let i = 0; i < TAPE / STEP; i++) step(STEP); }); layers.sort((a, b) => a.t - b.t).forEach((l, i) => { l.id = `s${i + 1}`; });
      // Ein Rezept, das ein Ziel liest, bekommt eines; die Schichten merken sich, für welche Entfernung sie gelten
      const rec: Recorded = { layers, r: g.r, trigger: g, asks, cut, ...(asks.target && g.reach > 0 ? { reach: g.reach } : {}) }; tapes.set(key, rec); tapes.set(id, rec); if (was && !showing) tear(); else begin(); return rec;
    },
    show(x, g = {}) { if (!x) { part.close(); return; } const same = showing?.id === x.id; showing = x; trigger = g; const first = !stage.open; if (first) stage.enter(); build(); place(); peak = draws = tris = 0; if (!same) t = 0; if (x.kind === 'game') part.record(x.id, g); dur = length(); const was = far; if (!same) far = forward(); if (first || far !== was) part.view('game'); self.playing = true; begin(); },
    update(x) { showing = x; dur = length(); peak = draws = tris = 0; const at = t; begin(); if (!self.playing) part.seek(at); },
    get showing() { return showing; }, get open() { return stage.open; }, get playing() { return self.playing; }, set playing(v) { if (v && t >= dur - 0.02) begin(); self.playing = v; }, get loop() { return self.loop; }, set loop(v) { self.loop = v; }, get speed() { return self.speed; }, set speed(v) { self.speed = Math.min(4, Math.max(0.05, v)); }, get t() { return t; }, get dur() { return dur; }, get sound() { return self.sound; }, set sound(v) { self.sound = v; }, get figure() { return self.figure; }, set figure(v) { self.figure = v; place(); },
    seek(to) { self.playing = false; const quiet = self.sound; self.sound = false; begin(); const end = Math.min(dur, Math.max(0, to)); seeded(() => { while (t < end - 1e-6) { const h = Math.min(STEP, end - t); t += h; step(h); } }, 11); self.sound = quiet; watchLoad(); }, restart() { begin(); self.playing = true; },
    view(v) { const p = kit.view.pose, r = v === 'near' ? 5.5 : 11 + far * 0.5, yaw = v === 'side' ? Math.PI : -2.356, pitch = v === 'side' ? 0.14 : 0.96; Object.assign(p, { fov: 35, yaw, pitch }); const f = kit.view.forward(), y = v === 'side' ? 1.4 : 0.6; p.x = -f.x * r; p.y = y - f.y * r; p.z = (v === 'near' ? 0 : far / 2) - f.z * r; },
    load: () => ({ now: live, peak, cap: cap(), draws, tris: Math.round(tris), tier: inner.q.tier }),
    async measure() {
      if (!group || !showing) throw new Error('Erst einen Effekt öffnen.'); const was = { t, playing: self.playing }, { gl } = inner, w = 1280, h = 720, target = new THREE.WebGLRenderTarget(w, h, { samples: 0 }), pixel = new Uint8Array(4), scene = group.parent as T.Scene, cam = kit.view.camera;
      // Die Stelle mit den meisten Teilchen suchen, dort mit und ohne Effekt zeichnen; das Auslesen eines Punkts wartet, bis die Karte fertig ist
      let best = 0, at = 0; for (let q = 0; q < dur; q += Math.max(0.05, dur / 24)) { part.seek(q); const n = count().n + count().d * 4; if (n > best) { best = n; at = q; } } part.seek(at); step(0); const shot = () => { const from = performance.now(); gl.setRenderTarget(target); gl.render(scene, cam); gl.readRenderTargetPixels(target, 0, 0, 1, 1, pixel); gl.setRenderTarget(null); return performance.now() - from; };
      const on: number[] = [], off: number[] = [], mid = (l: number[]) => [...l].sort((a, b) => a - b)[l.length >> 1]!, meshes = group.children.filter((o) => (o as T.Mesh).isMesh && o.visible); shot(); await wait(); for (let i = 0; i < 9; i++) { on.push(shot()); for (const m of meshes) m.visible = false; off.push(shot()); for (const m of meshes) m.visible = true; if (i % 3 === 2) await wait(); if (!group) throw new Error('Der Effekt wurde geschlossen.'); }
      target.dispose(); part.seek(was.t); self.playing = was.playing; const ms = mid(on) - mid(off), noise = mid(off.map((x) => Math.abs(x - mid(off)))); return { ms: Math.max(0, ms), noise, w, h, at };
    },
    on(fn) { ears.add(fn); return () => { ears.delete(fn); }; }, close() { if (!stage.open && !showing) return; showing = null; tear(); stage.leave(); tell('closed'); },
    inScene(id) { const w = kit.world; if (!w) throw new Error('Dafür muss eine Szene laufen. Starte oben eine.'); const me = w.actor(kit.session!.localId), at = { x: (me?.x ?? 0) + 2, z: (me?.z ?? 0) + 1 }; kit.render.handle({ type: 'fx', fx: id, ...at, r: usual(id).r, element: usual(id).element, dir: 0 } as never, kit.session as never); },
  };
  kit.on('world', () => { tapes.clear(); }); return part;
};
