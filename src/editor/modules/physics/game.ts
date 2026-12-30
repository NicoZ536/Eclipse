import type { Actor, PropPlacement, SimEvent } from '../../../contracts/sim';
import type { Kit } from '../../game/kit';
import type { ViewPointer, ViewTool } from '../../game/view';
import type { World } from '../../../sim/World';
import { Abilities } from '../../../sim/registry';
import { COLLIDERS } from '../../../data/colliders';
import { renewNav } from '../../../sim/ai/nav';
import { rangeOf } from '../../../sim/ai/temper';
import { allBodies, bodyDist, lintelsOf, looseOf, reshape, type Body } from '../../../sim/colliders';
import { guardOf } from '../../../sim/combat/guard';
import { ownMass } from '../../../sim/movement';
import { RULES, bodyRule, frictionOf, type BodyRule, type ClothRule } from '../../../sim/rules';
import type { ClothPatch, PropPatch } from '../../../pack/shape/physics';
import { Pen } from './game/pen';
import { coast, contacts, flight, impulseFor } from './game/motion';
import { type LayerId, colorOf } from './layers';

/** Einmal ausgelöster Treffer, damit man ihn auch sieht: Er gilt nur einen Schritt */ interface Mark { draw(pen: Pen, a: number): void; left: number; full: number }
export interface PropInfo { /** Platz in `map.props` */ index: number; kind: string; variant: number; /** so viele dieser Art stehen auf der Karte */ same: number; solid: boolean; cover: boolean; forms: number[][]; scale: number }
export interface ClothInfo { model: string; chains: number; hair: number; own: ClothPatch | null }
/** Was ein Werkzeug außen melden muss: Der Verlauf gehört dem Editor */
export interface PhysicsHooks { pushed(id: number, dx: number, dz: number): void; radius(ref: string, from: number, to: number, end: boolean): void; form(kind: string, forms: number[][][]): void; picked(index: number | null): void }
export interface PhysicsPart {
  readonly layers: Set<LayerId>; /** nur um die gewählten Figuren zeichnen */ only: boolean; tool: 'edit' | 'push' | null; hooks: PhysicsHooks | null; selected: readonly string[];
  hold(on: boolean): void; readonly held: boolean; step(n: number): void;
  body(id: number): Actor | undefined; rule(id: number): BodyRule; setRule(id: number, r: BodyRule | null): void; massOf(id: number): number;
  push(id: number, dx: number, dz: number): () => void;
  prop(index: number): PropInfo | null; readonly chosen: number | null; choose(index: number | null): void; setSolid(index: number, on: boolean): void; formsOf(kind: string): number[][][] | null; near(): number;
  cloth(id: number): ClothInfo | null; setCloth(id: number, c: ClothPatch | null): void; jolt(id: number): void;
  /** Regeln für Requisiten, wie sie im Projekt stehen */ rules: Readonly<Record<string, PropPatch>>;
  /** Zahlen für die Fußzeile */ stats(): { contacts: number; shots: number; bodies: number };
}
interface Dressed { model: { key: string; rig: { chains: { name: string; first: number; count: number; hair?: boolean }[] } }; cloth: ClothRule | null; boneWorld(i: number, out: import('three').Vector3): import('three').Vector3; jolt(dir: number, power?: number): void }

const TOUCH = 13;
export default (kit: Kit): PhysicsPart => {
  const { THREE, view } = kit, fine = new Pen(kit, 'physics', 2), still = new Pen(kit, 'physics', 1, 16384), at = new THREE.Vector3(), layers = new Set<LayerId>(); still.fixed = 0.035;
  RULES.live = true; let tool: PhysicsPart['tool'] = null, hooks: PhysicsHooks | null = null, held = false, owed = 0, chosen: number | null = null, marks: Mark[] = [], drawnFor = '', touched = { contacts: 0, shots: 0, bodies: 0 }, sketch: { kind: string; forms: number[][][] } | null = null, seenBodies: Body[] | null = null;
  const hitsOf = new Map<number, { act: object; hit: number }>(), show = (id: LayerId) => layers.has(id), world = (): World => { if (!kit.world) throw new Error('Es läuft keine Szene.'); return kit.world; }, actor = (id: number) => kit.world?.state.actors.find((a) => a.id === id), figure = (id: number) => kit.parts.stage?.figs.get(id) as unknown as Dressed | undefined;
  const refresh = () => { const w = world(); reshape(w.map); renewNav(w.map, w); };
  /** Mitte des Bildes am Boden: Nur ringsum wird gezeichnet */
  const middle = () => { const s = view.size, g = view.groundAt(s.w / 2, s.h / 2); return g ?? { x: view.camera.position.x, z: view.camera.position.z }; }, SPAN = 34;

  // ---- Anhalten der Physik allein
  kit.on('before', (w) => { if (held) w.mem.stilled = owed <= 0; }); kit.on('after', (w) => { if (held && owed > 0) owed--; watchHits(w); }); kit.on('world', () => { held = false; owed = 0; chosen = null; marks = []; hitsOf.clear(); part.only = false; hooks?.picked(null); drawnFor = ''; });
  function watchHits(w: World) {
    if (!show('hit')) { if (hitsOf.size) hitsOf.clear(); return; }
    for (const a of w.state.actors) {
      const act = a.action, was = hitsOf.get(a.id); if (!act) { if (was) hitsOf.delete(a.id); continue; } const from = was?.act === act ? was.hit : 0; hitsOf.set(a.id, { act, hit: act.hit }); if (act.hit <= from) continue; const d = Abilities.find(act.id);
      for (const h of d?.hits?.slice(from, act.hit) ?? []) { const x = h.origin === 'aim' ? act.aimX : a.x, z = h.origin === 'aim' ? act.aimZ : a.z, aim = act.aim; marks.push({ left: 0.3, full: 0.3, draw: (p, q) => p.shape(h.shape, x, z, aim, { c: colorOf('hit'), a: q, fill: 0.45 * q, w: 2.4 }) }); }
    }
  }
  kit.on('sim', (e: SimEvent) => { if (e.type !== 'hit' || !show('hit')) return; const s = actor(e.srcId), t = actor(e.dstId); marks.push({ left: 0.35, full: 0.35, draw: (p, q) => { if (t) p.circle(t.x, t.z, t.radius + 0.12, { c: e.crit ? '#ffe14d' : '#ff4d4d', a: q, w: 3 }); if (s && t) p.flat(s.x, s.z, t.x, t.z, { c: '#ff4d4d', a: q * 0.6, w: 1.2 }); } }); if (marks.length > 120) marks.splice(0, marks.length - 120); });

  // ---- Zeichnen
  const cover = (b: Body) => (b.cover ? 0 : 0.22);
  function drawStill(w: World) {
    const c = middle(), { map } = w, list = allBodies(map), key = [Math.round(c.x / 6), Math.round(c.z / 6), show('walls'), show('props'), map.seed, map.regionId, w.state.gates.map((g) => +g.closed).join(''), looseOf(map).length, chosen].join(); if (key === drawnFor && list === seenBodies) return; drawnFor = key; seenBodies = list; still.begin();
    const x0 = Math.max(0, Math.floor(c.x - SPAN)), x1 = Math.min(map.w - 1, Math.ceil(c.x + SPAN)), z0 = Math.max(0, Math.floor(c.z - SPAN)), z1 = Math.min(map.h - 1, Math.ceil(c.z + SPAN));
    if (show('walls')) {
      const solid = (x: number, z: number) => x < 0 || z < 0 || x >= map.w || z >= map.h || map.solid[z * map.w + x] === 1, open = (x: number, z: number) => { const f = map.fill[z * map.w + x]; return f === 1 || f === 5 || f === 6; };
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        if (!solid(x, z)) continue; const k = { c: open(x, z) ? '#5a8dff' : colorOf('walls'), a: 0.95, fill: 0.16 }, l = !solid(x - 1, z), r = !solid(x + 1, z), t = !solid(x, z - 1), b = !solid(x, z + 1); if (l || r || t || b || !solid(x - 1, z - 1) || !solid(x + 1, z + 1) || !solid(x + 1, z - 1) || !solid(x - 1, z + 1)) { still.tri(x, z, x + 1, z, x + 1, z + 1, k); still.tri(x, z, x + 1, z + 1, x, z + 1, k); }
        if (l) still.flat(x, z, x, z + 1, k); if (r) still.flat(x + 1, z, x + 1, z + 1, k); if (t) still.flat(x, z, x + 1, z, k); if (b) still.flat(x, z + 1, x + 1, z + 1, k);
      }
      for (const g of w.state.gates) { const ux = Math.cos(g.rot) * g.len, uz = -Math.sin(g.rot) * g.len; still.capsule(g.x - ux / 2, g.z - uz / 2, ux, uz, 0.3, g.closed ? { c: '#ff8f6b', fill: 0.3 } : { c: '#ff8f6b', a: 0.5, w: 0.6 }); }
      for (const b of lintelsOf(map)) still.capsule(b.x, b.z, b.dx, b.dz, b.r, { c: '#a38bff', a: 0.6, w: 0.6 });
    }
    if (show('props')) { let n = 0; for (const b of [...list, ...looseOf(map)]) if (Math.abs(b.x - c.x) < SPAN && Math.abs(b.z - c.z) < SPAN) { n++; const mine = chosen !== null && b.prop === map.props[chosen]; still.capsule(b.x, b.z, b.dx, b.dz, b.r, { c: mine ? '#ffffff' : colorOf('props'), fill: mine ? 0.4 : 0.14, w: mine ? 1.5 : 1, dash: cover(b) }); } touched.bodies = n; }
    still.end();
  }
  const near = (c: { x: number; z: number }, x: number, z: number) => Math.abs(x - c.x) < SPAN && Math.abs(z - c.z) < SPAN;
  function draw(dt: number) {
    const w = kit.world, on = !!w && (layers.size > 0 || !!tool), group = view.layer('physics'); group.visible = on; if (!on || !w) return; fine.begin(); const c = middle(), pickedIds = new Set(part.selected.filter((r) => r.startsWith('actor:')).map((r) => Number(r.slice(6)))), all = w.state.actors.filter((a) => near(c, a.x, a.z)), list = part.only && pickedIds.size ? all.filter((a) => pickedIds.has(a.id)) : all;
    still.visible = show('walls') || show('props'); if (still.visible) drawStill(w);
    if (show('trigger')) {
      const k = { c: colorOf('trigger') }; for (const i of w.state.interactables) if (near(c, i.x, i.z)) fine.circle(i.x, i.z, i.radius, { ...k, a: i.state === 2 ? 0.35 : 0.9, fill: i.state === 2 ? 0 : 0.08, dash: i.prompt ? 0 : 0.3 }); for (const r of w.map.rooms) if (Math.hypot(r.x - c.x, r.z - c.z) < SPAN + r.r) fine.circle(r.x, r.z, r.r, { ...k, a: 0.45, dash: 0.6, w: 1.2 });
    }
    for (const z of w.state.zones) {
      if (!near(c, z.x, z.z)) continue; const harm = !!z.mem.spec, waiting = z.t < z.arm; if (waiting && show('warn')) { fine.shape(z.shape, z.x, z.z, z.rot, { c: colorOf('warn'), w: 1.8 }); fine.shape(z.shape, z.x, z.z, z.rot, { c: colorOf('warn'), a: 0, fill: 0.28 }, Math.min(1, z.t / z.arm)); }
      else if (!waiting && show('hit')) fine.shape(z.shape, z.x, z.z, z.rot, { c: harm ? colorOf('hit') : '#9ad0ff', fill: harm ? 0.24 : 0.08, w: 1.6, dash: harm ? 0 : 0.4 });
    }
    for (const a of list) {
      if (a.dead) continue; const act = a.action, d = act ? Abilities.find(act.id) : undefined;
      if (show('warn') && act && d && act.phase === 'windup' && d.telegraph !== null) {
        const l = d.telegraph ? [{ s: d.telegraph, aim: d.hits?.[0]?.origin === 'aim' }] : (d.hits ?? []).map((h) => ({ s: h.shape, aim: h.origin === 'aim' })), p = act.windup > 0 ? act.t / act.windup : 1, hue = d.unblockable ? '#ff5533' : colorOf('warn'); for (const { s, aim } of l) { const x = aim ? act.aimX : a.x, z = aim ? act.aimZ : a.z; fine.shape(s, x, z, act.aim, { c: hue, w: 2 }); fine.shape(s, x, z, act.aim, { c: hue, a: 0, fill: 0.3 }, Math.min(1, p)); }
        if (d.lunge) fine.arrow(a.x, a.z, Math.sin(act.aim) * d.lunge, Math.cos(act.aim) * d.lunge, { c: hue, w: 2 });
      }
      if (show('reach') && pickedIds.has(a.id)) { const ids = a.setup ? [...a.setup.abilities, a.setup.ultimate] : kit.registry.Enemies.find(a.defId)?.abilities ?? kit.registry.Companions.find(a.defId)?.abilities ?? kit.registry.Summons.find(a.defId)?.abilities ?? []; for (const id of new Set(ids)) { const e = Abilities.find(id); if (e && e.range > 0) fine.circle(a.x, a.z, rangeOf(a, e), { c: colorOf('reach'), a: (a.cooldowns[id] ?? 0) > 0 ? 0.3 : 0.85, w: 1.3 }); } }
      if (show('hurt')) {
        const safe = act?.id === 'dodge' && act.phase === 'active' || a.statuses.some((s) => s.id === 'invulnerable') || a.downed, hue = safe ? '#9a9aa8' : colorOf('hurt'); fine.circle(a.x, a.z, a.radius, { c: hue, fill: 0.26, w: 2, dash: safe ? 0.15 : 0 }); fine.y = 1.6 * a.scale; fine.circle(a.x, a.z, a.radius, { c: hue, a: 0.6, w: 1.2 }); fine.y = 0.05; for (const q of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const x = a.x + Math.sin(q) * a.radius, z = a.z + Math.cos(q) * a.radius; fine.line(x, 0.05, z, x, 1.6 * a.scale, z, { c: hue, a: 0.35, w: 1 }); }
        if (a.guarding) fine.sector(a.x, a.z, a.radius + 0.35, a.facing, guardOf(a).arc * 2, { c: '#ffffff', w: 2.4 });
      }
      if (show('body')) { const firm = bodyRule(a, 'solid') ?? !Number.isFinite(ownMassSafe(a)), ghost = bodyRule(a, 'ghost'), frozen = bodyRule(a, 'frozen'); fine.circle(a.x, a.z, a.radius, { c: frozen ? '#7fd4ff' : ghost ? '#777784' : colorOf('body'), w: firm || frozen ? 3 : 1.6, dash: firm || frozen ? 0 : 0.18, fill: frozen ? 0.3 : 0.05 }); fine.flat(a.x, a.z, a.x + Math.sin(a.facing) * a.radius, a.z + Math.cos(a.facing) * a.radius, { c: colorOf('body'), w: 1.6 }); }
      if (show('speed')) fine.arrow(a.x, a.z, a.vx * 0.5, a.vz * 0.5, { c: colorOf('speed'), w: 2.4 }, 0.3); if (show('force') && (a.kx || a.kz)) { const e = coast(a, frictionOf(a)); fine.arrow(a.x, a.z, e.x, e.z, { c: colorOf('force'), w: 3 }, 0.4); }
      if (show('cloth')) { const f = figure(a.id), l = f?.model.rig.chains ?? []; for (const ch of l) { let px = 0, py = 0, pz = 0; for (let i = 0; i < ch.count; i++) { f!.boneWorld(ch.first + i, at); if (i) fine.line(px, py, pz, at.x, at.y, at.z, { c: ch.hair ? '#ffd08a' : colorOf('cloth'), w: 1.6 }); ({ x: px, y: py, z: pz } = at); } } }
    }
    if (show('shots')) for (const p of w.state.projectiles) { const f = flight(w, p), k = { c: colorOf('shots'), w: 1.8 }; fine.way(f.points, { ...k, dash: 0 }); fine.circle(p.x, p.z, p.radius, { ...k, fill: 0.3 }); const n = f.points.length, x = f.points[n - 2]!, z = f.points[n - 1]!; if (f.end === 'life') fine.circle(x, z, 0.12, k); else fine.dot(x, z, 9, { c: f.end === 'hit' ? '#ff4d4d' : '#c9b8ff' }); } touched.shots = w.state.projectiles.length;
    if (show('contact')) { const l = contacts(w, list); touched.contacts = l.length; for (const k of l) { fine.dot(k.x, k.z, 8, { c: k.b ? '#ffffff' : '#ffb37a' }); fine.arrow(k.x, k.z, k.nx * 0.5, k.nz * 0.5, { c: k.b ? '#ffffff' : '#ffb37a', w: 1.6 }); } }
    if (dt > 0 || marks.length) { const pace = kit.clock.paused ? 0 : dt; marks = marks.filter((m) => { m.draw(fine, Math.max(0, m.left / m.full)); return (m.left -= pace) > 0; }); }
    if (tool) drawTool(w); fine.end();
  }
  const ownMassSafe = (a: Actor) => ((a.kind === 'enemy' && kit.registry.Enemies.find(a.defId)?.speed === 0) || a.defId === 'ward_fire' || a.defId === 'ward_site' ? Infinity : ownMass(a));
  kit.on('frame', ({ dt }) => draw(dt));

  // ---- Werkzeuge: Stoß ziehen, Halbmesser und Formen anfassen
  interface Grip { x: number; z: number; set(x: number, z: number, end: boolean): void; label: string }
  let grips: Grip[] = [], taken: Grip | null = null, pull: { id: number; x: number; z: number } | null = null, hover = -1;
  const drawTool = (w: World) => {
    if (pull) { const a = w.actor(pull.id); if (a) { fine.arrow(a.x, a.z, pull.x - a.x, pull.z - a.z, { c: colorOf('force'), w: 4 }, 0.15); fine.circle(pull.x, pull.z, a.radius, { c: colorOf('force'), dash: 0.2, w: 1.6 }); } } if (tool !== 'edit') return; if (!taken) grips = gripsOf(w);
    grips.forEach((g, i) => { fine.dot(g.x, g.z, i === hover || g === taken ? 17 : 13, { c: '#17140c' }, 0.06); fine.dot(g.x, g.z, i === hover || g === taken ? 13 : 9, { c: i === hover || g === taken ? '#ffffff' : '#f2c766' }, 0.07); });
  };
  function gripsOf(w: World): Grip[] {
    const l: Grip[] = [], round = (v: number) => Math.round(v * 100) / 100; for (const ref of part.selected.slice(-6)) { const [kind, key] = ref.split(':'), o = kind === 'actor' ? w.actor(Number(key)) : kind === 'thing' ? w.state.interactables.find((i) => i.id === Number(key)) : undefined; if (!o) continue; fine.circle(o.x, o.z, o.radius, { c: '#f2c766', w: 2 }); const from = o.radius; let start = from; l.push({ x: o.x + o.radius, z: o.z, label: 'Halbmesser', set: (x, z, end) => { const r = Math.min(kind === 'actor' ? 5 : 20, Math.max(0.05, round(Math.hypot(x - o.x, z - o.z)))); o.radius = r; hooks?.radius(ref, start, r, end); if (end) start = r; } }); }
    const p = chosen === null ? undefined : w.map.props[chosen], forms = p && part.formsOf(p.kind); if (!p || !forms || p.soft || p.collide <= 0) return l; const v = (((p.body ?? p.variant) % forms.length) + forms.length) % forms.length, s = Math.sin(p.rot) * p.scale, c = Math.cos(p.rot) * p.scale, q = p.scale * p.scale, out = (x: number, z: number) => ({ x: p.x + x * c + z * s, z: p.z + z * c - x * s }), into = (x: number, z: number) => { const dx = x - p.x, dz = z - p.z; return { x: round((dx * c - dz * s) / q), z: round((dx * s + dz * c) / q) }; };
    /* Beim Ziehen nur die Körper neu; das Wegenetz rechnet erst am Ende, es kostet zu viel für jedes Bild */ const write = (i: number, fn: (f: number[]) => void, end: boolean) => { const next = structuredClone(part.formsOf(p.kind)!); fn(next[v]![i]!); sketch = { kind: p.kind, forms: next }; if (end) { sketch = null; hooks?.form(p.kind, next); } else reshape(w.map, { ...part.rules, [p.kind]: { ...part.rules[p.kind], forms: next } }); };
    forms[v]!.forEach((f, i) => { const a = out(f[0]!, f[1]!); l.push({ ...a, label: 'Form verschieben', set: (x, z, end) => { const t = into(x, z); write(i, (g) => { if (g.length > 3) { g[3] = round(g[3]! + t.x - g[0]!); g[4] = round(g[4]! + t.z - g[1]!); } g[0] = t.x; g[1] = t.z; }, end); } }); if (f.length > 3) { const b = out(f[3]!, f[4]!); l.push({ ...b, label: 'Ende verschieben', set: (x, z, end) => { const t = into(x, z); write(i, (g) => { g[3] = t.x; g[4] = t.z; }, end); } }); } const e = out(f[0]! + f[2]!, f[1]!); l.push({ ...e, label: 'Halbmesser', set: (x, z, end) => { const t = into(x, z); write(i, (g) => { g[2] = Math.max(0.05, round(Math.hypot(t.x - g[0]!, t.z - g[1]!))); }, end); } }); }); return l;
  }
  const gripAt = (p: ViewPointer) => { let best = -1, bd = TOUCH; grips.forEach((g, i) => { const s = view.project(g.x, 0.05, g.z), d = Math.hypot(s.x - p.x, s.y - p.y); if (s.visible && d < bd) { bd = d; best = i; } }); return best; };
  const propAt = (w: World, g: { x: number; z: number }): number | null => { let best: PropPlacement | null = null, bd = 0.25; for (const b of allBodies(w.map)) { const d = bodyDist(b, g.x, g.z); if (d < bd) { bd = d; best = b.prop; } } const i = best ? w.map.props.indexOf(best) : -1; if (i >= 0) return i; const soft = w.map.props.findIndex((p) => p.soft && p.collide > 0 && Math.hypot(p.x - g.x, p.z - g.z) < p.collide); return soft >= 0 ? soft : null; };
  const editor: ViewTool = {
    exact: true,
    down(p) {
      const w = kit.world; if (!w || !tool || p.alt) return false;
      if (tool === 'push') { const h = view.pick(p.x, p.y), id = h?.ref.startsWith('actor:') ? Number(h.ref.slice(6)) : 0; if (!id || !p.ground) return false; pull = { id, ...p.ground }; return true; }
      const g = gripAt(p); if (g >= 0) { taken = grips[g]!; return true; } const hit = view.pick(p.x, p.y); /* Requisiten der Karte wählt der Szenen-Editor auch: Hier geht es um ihren Körper */ if ((hit && !hit.ref.startsWith('prop:')) || !p.ground) { if (chosen !== null) part.choose(null); return false; } const i = propAt(w, p.ground); if (i === null) { if (chosen !== null) part.choose(null); return false; } part.choose(i); return true;
    },
    move(p, dragging) { if (!tool) return; if (!dragging) { hover = tool === 'edit' ? gripAt(p) : -1; return; } if (!p.ground) return; if (pull) { pull.x = p.ground.x; pull.z = p.ground.z; } else if (taken) { taken.x = p.ground.x; taken.z = p.ground.z; taken.set(p.ground.x, p.ground.z, false); } },
    up(p) { if (pull) { const a = actor(pull.id), { id } = pull; const dx = pull.x - (a?.x ?? 0), dz = pull.z - (a?.z ?? 0); pull = null; if (a && Math.hypot(dx, dz) > a.radius * 0.6) hooks?.pushed(id, dx, dz); } else if (taken) { const g = p.ground ?? taken; taken.set(g.x, g.z, true); taken = null; } },
    cancel() { pull = null; if (taken) { const g = taken; taken = null; g.set(g.x, g.z, true); } },
  }; view.tools.unshift(editor);

  const part: PhysicsPart = {
    layers, only: false, selected: [], rules: {}, get tool() { return tool; }, set tool(t) { tool = t; pull = null; taken = null; hover = -1; if (t !== 'edit' && chosen !== null) part.choose(null); }, get hooks() { return hooks; }, set hooks(h) { hooks = h; },
    hold(on) { held = on; owed = 0; if (kit.world && !on) kit.world.mem.stilled = false; }, get held() { return held; }, step(n) { held = true; owed += n; },
    body: actor, rule: (id) => ({ ...(actor(id)?.mem.body as BodyRule | undefined) }), setRule(id, r) { const a = actor(id); if (!a) throw new Error('Diese Figur ist nicht mehr da.'); if (r && Object.keys(r).length) a.mem.body = r; else delete a.mem.body; }, massOf: (id) => { const a = actor(id); return a ? bodyRule(a, 'mass') ?? ownMassSafe(a) : 0; },
    push(id, dx, dz) { const a = actor(id); if (!a) throw new Error('Diese Figur ist nicht mehr da.'); const was = { x: a.x, z: a.z, kx: a.kx, kz: a.kz }, k = impulseFor(a, dx, dz); a.kx += k.x; a.kz += k.z; return () => { const b = actor(id); if (b) Object.assign(b, was, { px: was.x, pz: was.z }); }; },
    prop(index) { const w = kit.world, p = w?.map.props[index]; if (!w || !p) return null; const mine = allBodies(w.map).filter((b) => b.prop === p), forms = part.formsOf(p.kind); return { index, kind: p.kind, variant: p.variant, same: w.map.props.filter((q) => q.kind === p.kind).length, solid: mine.length > 0, cover: mine.some((b) => b.cover), forms: forms?.[(((p.body ?? p.variant) % forms.length) + forms.length) % forms.length] ?? [], scale: p.scale }; },
    get chosen() { return chosen; }, choose(i) { chosen = i; drawnFor = ''; hooks?.picked(i); },
    setSolid(index, on) { const p = world().map.props[index]; if (!p) throw new Error('Diese Requisite gibt es nicht.'); if (on) { delete p.soft; if (p.collide <= 0) p.collide = 0.5 * p.scale; } else p.soft = true; refresh(); },
    formsOf(kind) { const own = kit.world ? shapes(kind) : undefined; return own ?? null; }, near: () => touched.bodies,
    cloth(id) { const f = figure(id); return f?.model.rig.chains.length ? { model: f.model.key, chains: f.model.rig.chains.filter((c) => !c.hair).length, hair: f.model.rig.chains.filter((c) => c.hair).length, own: f.cloth } : null; }, setCloth(id, c) { const f = figure(id); if (f) f.cloth = c && Object.keys(c).length ? { stiff: 1, damping: 1, gravity: 1, wind: 1, ...c } : null; }, jolt(id) { const f = figure(id), a = actor(id); if (f && a) f.jolt(a.facing + 2.4, 1.4); },
    stats: () => ({ ...touched }),
  };
  /** Formen dieser Art: geänderte aus dem Projekt, sonst die des Spiels; runde Requisiten ohne Eintrag bekommen einen Kreis */
  const shapes = (kind: string): number[][][] | undefined => { const own = sketch?.kind === kind ? sketch.forms : part.rules[kind]?.forms; if (own) return own; const usual = COLLIDERS[kind as PropPlacement['kind']]; if (usual) return usual; const p = kit.world?.map.props.find((q) => q.kind === kind && q.collide > 0); return p ? [[[0, 0, Math.round((p.collide / p.scale) * 100) / 100]]] : undefined; };
  return part;
};
