import type { Actor, StatusInstance, Team } from '../../../contracts/sim';
import type { EliteModId } from '../../../contracts/ids';
import type { Kit } from '../../game/kit';
import type { ViewPointer, ViewTool } from '../../game/view';
import type { World } from '../../../sim/World';
import { insight } from '../../../sim/ai/insight';
import { Nav, adoptNav, navOf, sizeClass } from '../../../sim/ai/nav';
import { canPerceive, leashOf, seen } from '../../../sim/ai/senses';
import { TEMPERS, rangeOf, temper, type Temper } from '../../../sim/ai/temper';
import { cooldownOf, tryCast } from '../../../sim/combat/actions';
import { kill } from '../../../sim/combat/damage';
import { removeStatus } from '../../../sim/combat/status';
import { recomputeStats } from '../../../sim/combat/effects';
import { Abilities, Brains, Companions, Enemies, Statuses, Summons } from '../../../sim/registry';
import { Pen } from '../physics/game/pen';
import { Leash, type Mode, type Reins } from './game/leash';
import { Minds, type Mind } from './game/mind';
import type { ViewId } from './overlays';
import { DOING } from './words';

export interface SpawnSpec { kind: 'enemy' | 'companion' | 'summon'; defId: string; level: number; elite: string[]; count: number; team: Team | null; /** mit angehaltener KI */ calm: boolean; /** als Spawnpunkt ins Projekt statt nur in die laufende Szene */ fixed: boolean }
export interface Row { id: number; name: string; kind: Actor['kind']; defId: string; level: number; hp: number; maxHp: number; team: Team; dead: boolean; state: string; mode: Mode; target: string; distance: number; elite: boolean; ordered: boolean }
export interface Skill { id: string; name: string; range: number; cooldown: number; left: number; energy: number; extra: boolean; off: boolean }
export interface Sight { id: number; name: string; distance: number; /** Bedrohung, Anteil 0..1 */ threat: number; seen: boolean }
export type AiTool = 'spawn' | 'target' | 'walk' | 'teleport' | 'cast' | null;
export interface AiHooks { /** Klick auf den Boden; Umschalt = weiter so */ ground(x: number, z: number, more: boolean): void; actor(id: number, more: boolean): void; done(): void }
export interface AiPart {
  readonly views: Set<ViewId>; selected: readonly number[]; tool: AiTool; hooks: AiHooks | null; ghost: { defId: string; radius: number; count: number } | null; listening: boolean;
  rows(): Row[]; mind(id: number): Mind | null; state(a: Actor): string; skills(id: number): Skill[]; sights(id: number): Sight[]; reins(id: number): Reins | null; modeOf(id: number): Mode; readonly all: Mode; brainOf(id: number): string; brains(): string[]; sense(a: Actor): number;
  setMode(id: number | null, m: Mode): void; step(id: number | null, n: number): void; target(id: number, to: number): void; walk(id: number, way: { x: number; z: number }[], stay: boolean): void; release(id: number): void;
  spawn(s: SpawnSpec, x: number, z: number): number[]; place(id: number, x: number, z: number): void; free(x: number, z: number, r: number): { x: number; z: number }; cast(id: number, ability: string, at: { x: number; z: number; id?: number } | null, force: boolean): string | null;
  temper(id: number): Temper; setTemper(id: number, t: Temper | null): void; setTeam(id: number, t: Team): void; statuses(id: number): { id: string; name: string; left: number; stacks: number; good: boolean }[]; addStatus(id: number, status: string, dur: number, stacks: number): boolean; setStatuses(id: number, l: StatusInstance[]): void; dropStatus(id: number, status: string): void; heal(id: number): void; kill(id: number): void;
  /** Figuren einer Art neu bauen, nachdem sich ihr Aussehen geändert hat */ redress(ids: readonly string[]): void; pathOf(id: number): number[] | null;
}
const HUE: Record<Mode, string> = { on: '#f4eede', pause: '#ffd24a', off: '#9a94a4' };

export default (kit: Kit): AiPart => {
  const { view } = kit, pen = new Pen(kit, 'ai', 5), floor = new Pen(kit, 'ai', 4, 8192), leash = new Leash(), views = new Set<ViewId>(); floor.fixed = 0.03;
  const actor = (id: number): Actor | undefined => kit.world?.state.actors.find((a) => a.id === id), must = (id: number): Actor => { const a = actor(id); if (!a) throw new Error('Diese Figur ist nicht mehr da.'); return a; }, world = (): World => { if (!kit.world) throw new Error('Es läuft keine Szene.'); return kit.world; }, minds = new Minds(() => ({ t: kit.world?.state.time ?? 0, tick: kit.world?.state.tick ?? 0 }), (id) => actor(id)?.name ?? '');
  TEMPERS.live = true; let tool: AiTool = null, hooks: AiHooks | null = null, own: { w: World; ground: object; nav: Nav } | null = null, at: { x: number; z: number } | null = null, paths = new Map<number, { t: number; p: number[] | null }>(), gridKey = '', labels: HTMLElement | null = null; const tags = new Map<number, HTMLElement>();
  kit.on('before', (w) => leash.before(w)); kit.on('after', (w) => { leash.after(w); if (w.state.tick % 300 === 0) minds.forget((id) => !!w.actor(id)); }); kit.on('world', () => { leash.reset(); minds.clear(); paths.clear(); own = null; gridKey = ''; at = null; for (const t of tags.values()) t.remove(); tags.clear(); });

  // ---- Lesen
  const defOf = (a: Actor) => Enemies.find(a.defId) ?? Companions.find(a.defId) ?? Summons.find(a.defId), sense = (a: Actor) => temper(a, 'sense') ?? Enemies.find(a.defId)?.sense ?? 0;
  const state = (a: Actor): string => {
    if (a.dead) return 'besiegt'; if (a.downed) return 'liegt am Boden'; const act = a.action; if (a.statuses.some((s) => s.id === 'freeze')) return 'eingefroren'; if (a.statuses.some((s) => s.id === 'stun')) return 'betäubt';
    if (act) { const d = Abilities.find(act.id); if (act.id === 'dodge') return 'rollt'; if (act.id === 'stagger') return 'taumelt'; if (act.id === 'hit') return 'zuckt zusammen'; if (act.id === 'spawn') return 'erscheint'; if (d) return `${act.phase === 'windup' ? 'holt aus' : act.phase === 'active' ? 'greift an' : 'klingt aus'}: ${d.name || act.id}`; return act.id; }
    if (a.kind === 'player') return Math.hypot(a.vx, a.vz) > 0.4 ? 'läuft' : 'steht'; const r = leash.get(a.id), mode = leash.modeOf(a.id); if (r?.way.length) return 'geht zum Wegpunkt'; if (r?.stuck === -1) return 'findet keinen Weg dorthin'; if (mode === 'off') return 'KI aus'; if (mode === 'pause') return 'KI angehalten'; if (r?.stay) return 'wartet am Wegpunkt';
    const m = minds.get(a.id); if (m?.doing) return m.aboutName && ['follow', 'approach', 'orbit', 'rescue', 'stalk'].includes(m.doing) ? `${DOING[m.doing]}: ${m.aboutName}` : DOING[m.doing]; return a.mem.alert ? 'kämpft' : 'ruht';
  };
  const part: AiPart = {
    views, selected: [], ghost: null, get tool() { return tool; }, set tool(t) { tool = t; at = null; if (t !== 'spawn') part.ghost = null; }, get hooks() { return hooks; }, set hooks(h) { hooks = h; }, get listening() { return insight.ear === minds.ear; }, set listening(on) { insight.ear = on ? minds.ear : null; if (!on) minds.clear(); },
    rows() { const w = kit.world, me = w?.players[0]; return (w?.state.actors ?? []).map((a) => ({ id: a.id, name: a.name, kind: a.kind, defId: a.defId, level: a.level, hp: a.hp, maxHp: a.stats.maxHp, team: a.team, dead: a.dead, state: state(a), mode: a.kind === 'player' ? 'on' : leash.modeOf(a.id), target: a.mem.target ? w!.actor(a.mem.target)?.name ?? '' : '', distance: me ? Math.hypot(a.x - me.x, a.z - me.z) : 0, elite: a.elite.length > 0, ordered: !!leash.get(a.id)?.target || !!leash.get(a.id)?.way.length })); },
    mind: (id) => minds.get(id), state, reins: (id) => leash.get(id), modeOf: (id) => leash.modeOf(id), get all() { return leash.all; }, brainOf: (id) => { const a = actor(id); return a && a.kind !== 'player' ? leash.brainOf(a) : ''; }, brains: () => Brains.ids().filter((b) => !b.startsWith('editor_')), sense,
    skills(id) {
      const a = actor(id); if (!a) return []; const d = defOf(a), extra = (temper(a, 'extra') ?? []).map((x) => x.id), su = a.setup, list = su ? [...su.abilities, su.ultimate] : [...(d?.abilities ?? []), ...extra];
      return [...new Set(list)].flatMap((k) => { const e = Abilities.find(k); return e ? [{ id: k, name: e.name || k, range: rangeOf(a, e), cooldown: cooldownOf(a, e), left: a.cooldowns[k] ?? 0, energy: e.energy ?? 0, extra: extra.includes(k), off: temper(a, 'off')?.includes(k) ?? false }] : []; });
    },
    sights(id) { const w = kit.world, a = actor(id); if (!w || !a || a.kind === 'player') return []; const far = leashOf(a), r = sense(a), threat = (a.mem.threat ?? {}) as Record<string, number>, sum = Object.values(threat).reduce((s, v) => s + v, 0) || 1; return w.state.actors.filter((b) => b.team !== a.team && !b.dead && Math.hypot(b.x - a.x, b.z - a.z) < Math.max(far, 18)).map((b) => { const d = Math.hypot(b.x - a.x, b.z - a.z); return { id: b.id, name: b.name, distance: d, threat: (threat[b.id] ?? 0) / sum, seen: a.kind === 'enemy' ? (a.mem.alert ? seen(w, a, b) && d < far : canPerceive(w, a, b, r)) : seen(w, a, b) && d < 18 }; }).sort((x, y) => x.distance - y.distance); },
    setMode: (id, m) => leash.setMode(id, m), step: (id, n) => leash.step(id, n), target: (id, to) => leash.target(id, to), walk: (id, way, stay) => { leash.walk(id, way, stay); paths.delete(id); }, release: (id) => leash.release(id),

    // ---- Eingreifen
    spawn(s, x, z) {
      const w = world(), hero = w.players[0], out: number[] = [];
      for (let i = 0; i < s.count; i++) {
        // Mehrere in Ringen um die Stelle, damit sie nicht ineinander stehen
        const ring = i ? Math.ceil((Math.sqrt(1 + (4 * i) / 3) - 1) / 2) : 0, before = 3 * ring * (ring - 1) + 1, q = i ? ((i - before) / (6 * ring)) * Math.PI * 2 : 0, px = x + Math.sin(q) * ring * 1.5, pz = z + Math.cos(q) * ring * 1.5; let a: Actor;
        if (s.kind === 'enemy') a = w.spawnEnemy(s.defId as never, px, pz, { level: s.level, elite: s.elite as EliteModId[], look: 'emerge' }); else if (!hero) throw new Error('Dafür muss ein Held in der Szene sein.'); else if (s.kind === 'companion') { a = w.addCompanion(hero.id, s.defId as never, s.level); part.place(a.id, px, pz); } else { a = w.spawnSummon(s.defId as never, hero, px, pz, 1e6); a.level = s.level; }
        if (s.team && s.team !== a.team) part.setTeam(a.id, s.team); if (s.calm) leash.setMode(a.id, 'pause'); out.push(a.id);
      }
      return out;
    },
    free: (x, z, r) => world().freeSpot(x, z, r), place(id, x, z) { const a = must(id); a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = a.kx = a.kz = 0; a.mem.navUntil = 0; a.mem.way = null; a.mem.homeX = x; a.mem.homeZ = z; paths.delete(id); },
    cast(id, ability, to, force) {
      const w = world(), a = must(id), d = Abilities.find(ability); if (!d) return 'Diese Fähigkeit gibt es nicht.'; if (a.dead || a.downed) return `${a.name} ist kampfunfähig.`; const t = to?.id ? w.actor(to.id) : a.mem.target ? w.actor(a.mem.target) : undefined, x = to?.x ?? t?.x ?? a.x + Math.sin(a.facing) * Math.min(4, d.range), z = to?.z ?? t?.z ?? a.z + Math.cos(a.facing) * Math.min(4, d.range);
      if (force) { delete a.cooldowns[ability]; a.energy = Math.max(a.energy, d.energy ?? 0); if (d.stamina) a.stamina = Math.max(a.stamina, d.stamina); if (d.slot === 'ultimate') a.ult = 100; a.action = null; } if (d.aim !== 'self' && (x !== a.x || z !== a.z)) a.facing = Math.atan2(x - a.x, z - a.z);
      return tryCast(w, a, ability, x, z, t?.id ?? 0) ? null : a.action ? `${a.name} ist mitten in einer Aktion.` : (a.cooldowns[ability] ?? 0) > 0 ? `Lädt noch ${a.cooldowns[ability]!.toFixed(1)} s.` : `${a.name} kann das gerade nicht: betäubt, gesperrt oder zu wenig Energie.`;
    },
    temper: (id) => ({ ...(actor(id)?.mem.temper as Temper | undefined) }), setTemper(id, t) { const a = must(id); if (t && Object.keys(t).length) a.mem.temper = t; else delete a.mem.temper; }, setTeam(id, t) { const a = must(id); a.team = t; a.mem.target = 0; a.mem.threat = {}; a.mem.alert = false; a.mem.alarmed = false; a.mem.alarmAt = 0; for (const b of world().state.actors) if (b.mem.target === id) b.mem.target = 0; },
    statuses: (id) => (actor(id)?.statuses ?? []).map((s) => { const d = Statuses.find(s.id); return { id: s.id, name: d?.name ?? s.id, left: s.t, stacks: s.stacks, good: !!d?.good }; }), addStatus(id, status, dur, stacks) { const w = world(), a = must(id); if (a.mem.cc) a.mem.cc.n = 0; w.status(a, status as never, dur, { stacks, src: null }); return w.has(a, status as never); }, dropStatus(id, status) { removeStatus(world(), must(id), status as never); }, setStatuses(id, l) { const a = must(id); a.statuses = structuredClone(l); }, heal(id) { const w = world(), a = must(id); if (a.kind === 'player') recomputeStats(w, a); a.downed = false; a.bleedout = 0; a.hp = a.stats.maxHp; a.energy = a.stats.maxEnergy; a.stamina = a.stats.maxStamina; }, kill(id) { const w = world(), a = must(id); a.shield = 0; w.clearStatus(a, 'invulnerable'); kill(w, a, null); },
    redress(ids) { for (const a of kit.world?.state.actors ?? []) if (ids.includes(a.defId)) { const f = kit.parts.stage?.figs.get(a.id); if (f) f.who = ''; } }, pathOf: (id) => { const a = actor(id); return a && kit.world ? pathOf(kit.world, a) : null; },
  };

  // ---- Pfad: eigenes Netz neben dem des Spiels, denn das teilt sich Vorrat und Rechenzeit je Schritt mit der KI. So ändert das Zusehen nichts.
  const netOf = (w: World): Nav => { const { ground } = navOf(w); if (own?.w !== w || own.ground !== ground) { adoptNav(w.map, ground); own = { w, ground, nav: new Nav(w.map) }; paths.clear(); } own.nav.sync(w); return own.nav; };
  function pathOf(w: World, a: Actor): number[] | null {
    const m = a.mem, r = leash.get(a.id), goals = r?.way.length ? r.way : m.navTx !== undefined && w.state.tick - (m.restSeen ?? -99) < 50 ? [{ x: m.navTx as number, z: m.navTz as number }] : []; if (!goals.length) return null; const nav = netOf(w), out = [a.x, a.z]; let x = a.x, z = a.z;
    for (const g of goals) { for (let i = 0; i < 60 && Math.hypot(g.x - x, g.z - z) > 0.3; i++) { const p = nav.waypoint(x, z, g.x, g.z, a.radius); if (!p) return p === null ? null : out; if (Math.hypot(p.x - x, p.z - z) < 0.02) break; x = p.x; z = p.z; out.push(x, z); } } return out;
  }

  // ---- Zeichnen
  function draw() {
    const w = kit.world, on = !!w && (views.size > 0 || !!tool || !!part.selected.length); view.layer('ai').visible = on; tag(on && !!w && views.has('names') ? w : null); if (!on || !w) return; pen.begin(); const picked = new Set(part.selected), all = !picked.size, now = w.state.time;
    floor.visible = views.has('grid'); if (floor.visible) grid(w);
    for (const a of w.state.actors) {
      if (a.dead || a.kind === 'player') continue; const mine = picked.has(a.id); if (!mine && !all) continue; const t = a.mem.target ? w.actor(a.mem.target) : undefined;
      if (views.has('sense') && a.kind === 'enemy') { const r = sense(a), k = { c: '#ffd24a', a: a.mem.alert ? 0.35 : 0.95, w: 1.5 }, front = 3.8; pen.sector(a.x, a.z, r, a.facing, front, { ...k, fill: a.mem.alert ? 0.02 : 0.05 }); pen.sector(a.x, a.z, r * 0.6, a.facing + Math.PI, Math.PI * 2 - front, { ...k, fill: a.mem.alert ? 0.02 : 0.05 }); if (mine) pen.circle(a.x, a.z, leashOf(a), { c: '#ffd24a', a: 0.35, dash: 0.8, w: 1.2 }); }
      if (views.has('seen')) for (const s of part.sights(a.id)) { const b = s.seen && w.actor(s.id); if (b) { pen.circle(b.x, b.z, b.radius + 0.28, { c: '#8fd0ff', w: 2 }); if (b !== t) pen.flat(a.x, a.z, b.x, b.z, { c: '#8fd0ff', a: 0.5, w: 1, dash: 0.35 }); } }
      if (views.has('target') && t && !t.dead) { const clear = seen(w, a, t); pen.flat(a.x, a.z, t.x, t.z, { c: '#ff7a5c', a: 0.9, w: leash.get(a.id)?.target ? 3.2 : 1.8, dash: clear ? 0 : 0.35 }); pen.circle(t.x, t.z, t.radius + 0.18, { c: '#ff7a5c', w: 2 }); }
      if (views.has('path') || (mine && leash.get(a.id)?.way.length)) { let p = paths.get(a.id); if (!p || now - p.t > 0.12 || now < p.t) paths.set(a.id, (p = { t: now, p: pathOf(w, a) })); if (p.p) { const l = [a.x, a.z, ...p.p.slice(2)]; pen.way(l, { c: '#6fe08a', w: 2.6 }); for (let i = 2; i < l.length; i += 2) pen.dot(l[i]!, l[i + 1]!, 7, { c: '#6fe08a' }); } leash.get(a.id)?.way.forEach((q) => pen.circle(q.x, q.z, 0.35, { c: '#6fe08a', fill: 0.35, w: 2 })); }
    }
    if (tool && at) { const c = tool === 'spawn' ? '#f2c766' : tool === 'target' ? '#ff7a5c' : tool === 'cast' ? '#ff66ff' : '#6fe08a', g = part.ghost; pen.circle(at.x, at.z, g?.radius ?? 0.45, { c, fill: 0.3, w: 2.4 }); if (g && g.count > 1) pen.circle(at.x, at.z, 1.5 * Math.ceil((Math.sqrt(1 + (4 * (g.count - 1)) / 3) - 1) / 2) + g.radius, { c, dash: 0.3 }); if (tool === 'walk' || tool === 'cast') for (const id of part.selected) { const a = w.actor(id), last = tool === 'walk' ? leash.get(id)?.way.at(-1) : undefined; if (a) pen.flat(last?.x ?? a.x, last?.z ?? a.z, at.x, at.z, { c, dash: 0.3, w: 1.6 }); } }
    pen.end();
  }
  /** Begehbare Zellen rings um die Bildmitte für die gewählte Größe */
  function grid(w: World) {
    const s = view.size, c = view.groundAt(s.w / 2, s.h / 2) ?? { x: 0, z: 0 }, a = part.selected.length ? w.actor(part.selected[0]!) : undefined, r = a?.radius ?? 0.45, nav = netOf(w), key = [Math.round(c.x / 4), Math.round(c.z / 4), sizeClass(r), w.state.gates.map((g) => +g.closed).join('')].join(); if (key === gridKey) return; gridKey = key; floor.begin(); const R = 26;
    for (let z = Math.floor(c.z - R); z < c.z + R; z++) for (let x = Math.floor(c.x - R); x < c.x + R; x++) { if (!nav.fits(x + 0.5, z + 0.5, r)) continue; const v = Math.min(1, nav.clearance(x + 0.5, z + 0.5) / 2), k = { c: '#59b7a0', fill: 0.1 + v * 0.28 }; floor.tri(x + 0.05, z + 0.05, x + 0.95, z + 0.05, x + 0.95, z + 0.95, k); floor.tri(x + 0.05, z + 0.05, x + 0.95, z + 0.95, x + 0.05, z + 0.95, k); } floor.end();
  }
  /** Schilder über den Köpfen: ein eigenes Element über dem Bild, das keine Maus fängt */
  function tag(w: World | null) {
    if (!labels) { if (!w) return; labels = kit.window.document.createElement('div'); labels.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:40;overflow:hidden'; kit.window.document.body.append(labels); } labels.style.display = w ? '' : 'none'; if (!w) return; const used = new Set<number>(), picked = new Set(part.selected), spots: { x: number; y: number }[] = [];
    for (const a of [...w.state.actors].sort((p, q) => +picked.has(q.id) - +picked.has(p.id))) {
      if (a.kind === 'player' || a.dead) continue; const h = kit.part<{ height(id: number): number }>('entities').height(a.id), p = view.project(a.x, a.y + h + 0.35, a.z), s = view.size; if (!p.visible || p.x < 0 || p.y < 0 || p.x > s.w || p.y > s.h) continue; let y = p.y; for (let i = 0; i < 5 && spots.some((q) => Math.abs(q.x - p.x) < 130 && Math.abs(q.y - y) < 19); i++) y -= 19; spots.push({ x: p.x, y });
      used.add(a.id); let e = tags.get(a.id); if (!e) { e = kit.window.document.createElement('div'); e.style.cssText = 'position:absolute;left:0;top:0;padding:1px 7px;border-radius:4px;background:#121116d9;font:13px/1.3 "Alegreya Sans",system-ui,sans-serif;white-space:nowrap'; labels.append(e); tags.set(a.id, e); }
      const m = leash.modeOf(a.id), text = picked.has(a.id) ? `${a.name}: ${state(a)}` : state(a); if (e.textContent !== text) e.textContent = text; e.style.color = picked.has(a.id) ? '#f2c766' : HUE[m]; e.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
    }
    for (const [id, e] of tags) if (!used.has(id)) { e.remove(); tags.delete(id); }
  }
  kit.on('frame', draw);

  // ---- Werkzeuge
  const hand: ViewTool = {
    exact: true,
    down(p: ViewPointer) { if (!tool || p.alt) return false; if (tool === 'target') { const h = view.pick(p.x, p.y); if (h?.ref.startsWith('actor:')) { hooks?.actor(Number(h.ref.slice(6)), p.shift); return true; } hooks?.done(); return true; } if (!p.ground) return false; if (tool === 'cast') { const h = view.pick(p.x, p.y), id = h?.ref.startsWith('actor:') ? Number(h.ref.slice(6)) : 0; if (id && !part.selected.includes(id)) { hooks?.actor(id, p.shift); return true; } } hooks?.ground(p.ground.x, p.ground.z, p.shift); return true; },
    move(p) { at = tool ? p.ground : null; }, up() {}, cancel() { hooks?.done(); },
  }; view.tools.unshift(hand);
  return part;
};
