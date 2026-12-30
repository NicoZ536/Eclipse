import type { AbilityCtx, AbilityDef, ClassDef, HitSpec, StatusApply } from '../../contracts/defs';
import type { AffixStat } from '../../contracts/meta';
import type { AnimClip, Element, StatusId, SummonId } from '../../contracts/ids';
import type { Actor } from '../../contracts/sim';
import { ITEM_BASES, type ItemBase, byId } from '../../data/items/bases';
import { alliesNear, blink, bolt, callSpirit, dash, field, giveEnergy, grantShield } from '../../sim/combat/kit';
import type { World } from '../../sim/World';
import type { Applier, Finding, SimHost } from '../section';
import { type Part, type Skill, type SkillsData, shape } from '../shape/skills';

const DEG = Math.PI / 180;
const num = (q: Part, k: string) => Number(q.p[k]), str = (q: Part, k: string) => String(q.p[k]);
const harm = (q: Part): { status?: StatusApply[] } => (q.p.status ? { status: [{ id: str(q, 'status') as StatusId, dur: num(q, 'dur') }] } : {});
/** Treffer gibt es im Spiel als Beschreibung: So kennen ihn Warnfläche, KI und Trefferanzeige von selbst. */
function hitOf(q: Part, s: Skill): HitSpec {
  const r = num(q, 'r'), form = str(q, 'form'); return { at: q.at, shape: form === 'cone' ? { k: 'cone', r, arc: num(q, 'arc') * DEG } : form === 'rect' ? { k: 'rect', l: r, w: num(q, 'w') } : form === 'ring' ? { k: 'ring', r, inner: Math.min(r - 0.2, num(q, 'inner')) } : { k: 'circle', r }, damage: num(q, 'damage'), element: s.element as Element, heavy: q.p.heavy === true, knockback: num(q, 'push'), poise: num(q, 'poise'), origin: str(q, 'origin') as 'self' | 'aim', ...harm(q), fx: str(q, 'fx') || `impact_${s.element}` };
}
/** Alles Übrige: ein Baustein in dem Augenblick, in dem er an der Reihe ist */
function act(c: AbilityCtx, q: Part): void {
  const { w, a, def } = c, el = def.element, near = (k = 'r') => (num(q, k) > 0 ? alliesNear(w, a, a.x, a.z, num(q, k)) : [a]), at = q.p.origin === 'self' ? { x: a.x, z: a.z } : { x: c.aimX, z: c.aimZ };
  switch (q.kind) {
    case 'bolt': { const n = num(q, 'n'), fan = num(q, 'fan') * DEG; for (let i = 0; i < n; i++) { const full = fan > 6.2, dir = c.aim + (n > 1 ? -fan / 2 + (fan * i) / (full ? n : n - 1) : 0); bolt(w, a, { look: str(q, 'look'), element: el, amount: num(q, 'damage'), dir, speed: num(q, 'speed'), range: num(q, 'range'), radius: num(q, 'size'), pierce: num(q, 'pierce'), homing: num(q, 'homing'), targetId: num(q, 'homing') > 0 ? c.target?.id ?? 0 : 0, ...(num(q, 'blast') > 0 ? { explode: { r: num(q, 'blast'), amount: num(q, 'blastDamage') } } : {}), knockback: num(q, 'push'), ability: def.id, ...harm(q) }); } return; }
    case 'field': { const mend = num(q, 'mend') / 100, hurt = num(q, 'damage') > 0 || !!q.p.status; field(w, a, { look: str(q, 'look'), element: el, ...at, r: num(q, 'r'), life: num(q, 'life') + num(q, 'arm'), arm: num(q, 'arm'), every: num(q, 'every'), followId: q.p.follow ? a.id : 0, ...(hurt ? { spec: { amount: num(q, 'damage'), element: el, ability: def.id, ground: true, ...harm(q) } } : {}), ...(num(q, 'pull') > 0 ? { pull: num(q, 'pull') } : {}), blockShots: q.p.wall === true, ...(mend > 0 ? { allies: (world: World, _z: unknown, t: Actor, dt: number) => { world.heal(a, t, t.stats.maxHp * mend * dt); } } : {}) }); return; }
    case 'dash': dash(a, c.aim + (q.p.back ? Math.PI : 0), num(q, 'way'), num(q, 'time'), num(q, 'up')); return;
    case 'blink': { const dx = c.aimX - a.x, dz = c.aimZ - a.z, L = Math.sqrt(dx * dx + dz * dz), k = L > num(q, 'way') ? num(q, 'way') / L : 1; blink(w, a, a.x + dx * k, a.z + dz * k); return; }
    case 'heal': for (const t of near()) w.heal(a, t, (t.stats.maxHp * num(q, 'share')) / 100); return; case 'shield': for (const t of near()) grantShield(w, a, t, (t.stats.maxHp * num(q, 'share')) / 100, num(q, 'dur')); return; case 'buff': for (const t of near()) w.status(t, str(q, 'status') as StatusId, num(q, 'dur'), { src: a }); return; case 'energy': giveEnergy(a, num(q, 'amount')); return;
    case 'summon': for (let i = 0, n = num(q, 'n'); i < n; i++) callSpirit(w, a, str(q, 'who') as SummonId, a.x + (i % 2 ? -1.4 : 1.4), a.z + (i > 1 ? -1.4 : 1.4), { life: num(q, 'life'), max: 4 }); return;
    case 'show': if (q.p.fx) w.emit({ type: 'fx', fx: str(q, 'fx'), ...at, r: num(q, 'r'), element: el, dir: c.aim }); return; case 'hit': return;
  }
}
/** Baut aus der Beschreibung eine Fähigkeit, wie sie auch das Spiel anmeldet. Wie weit sie ist, steht an der Figur (`mem.sk`), damit jede gesicherte Lage weiterläuft. */
export function abilityOf(id: string, s: Skill, has: (id: string) => boolean): AbilityDef {
  const hits = s.parts.filter((q) => q.kind === 'hit').sort((a, b) => a.at - b.at).map((q) => hitOf(q, s)), rest = s.parts.filter((q) => q.kind !== 'hit').sort((a, b) => a.at - b.at), last = s.parts.reduce((m, q) => Math.max(m, q.at + (q.kind === 'dash' ? num(q, 'time') : 0)), 0), active = Math.max(s.active, last + 0.05), kinds = new Set(s.parts.map((q) => q.kind));
  const until = (c: AbilityCtx, t: number) => { const m = c.a.mem as { sk?: { id: string; n: number } }; if (m.sk?.id !== id) m.sk = { id, n: 0 }; while (m.sk.n < rest.length && rest[m.sk.n]!.at <= t) act(c, rest[m.sk.n++]!); }, pace = (c: AbilityCtx) => (c.a.action && active > 0 ? c.a.action.active / active : 1), start = (c: AbilityCtx) => { (c.a.mem as { sk?: unknown }).sk = { id, n: 0 }; };
  const tags = [...new Set([...(kinds.has('field') || s.parts.some((q) => q.p.form === 'circle') ? ['aoe'] : []), ...(kinds.has('heal') || kinds.has('shield') ? ['protect'] : []), ...(s.element === 'ice' ? ['frost'] : s.element === 'lightning' ? ['lightning'] : []), ...(s.parts.some((q) => q.p.heavy === true) ? ['heavy'] : [])])];
  return { id, name: s.name, desc: s.desc, icon: s.icon, slot: s.slot, ...(s.cls !== 'all' && s.slot !== 'enemy' ? { classId: s.cls as ClassDef['id'] } : {}), element: s.element as Element, cooldown: s.cooldown, energy: s.energy, windup: s.windup, active, recover: s.recover, hasted: s.slot === 'light' || s.slot === 'heavy', anim: s.anim as AnimClip, move: s.move, turn: 8, range: s.range, aim: s.aim, armored: s.firm, tags, ...(s.slot === 'light' && s.next && has(s.next) ? { next: s.next } : {}), ...(hits.length ? { hits } : {}), ...(rest.length ? { onStart: start, onTick: (c: AbilityCtx, t: number) => until(c, t / (pace(c) || 1)), onEnd: (c: AbilityCtx) => until(c, Infinity) } : {}) };
}
type Shelf = { m: Map<string, AbilityDef> };
/** Eigene Fähigkeiten in den Registern, bei ihren Klassen und an den Waffen */
export default { shape, mount: ({ registry }: SimHost) => {
  const { Abilities, Classes } = registry, shelf = (Abilities as unknown as Shelf).m, bases = ITEM_BASES as ItemBase[]; let made: string[] = [], arms: string[] = []; const lists = new Map<ClassDef, Pick<ClassDef, 'abilities' | 'ultimates'>>(), moves = new Map<ClassDef['weapons'][number], { light: string; heavy: string }>();
  return {
    set(d: Readonly<SkillsData>, world: World | null) {
      const before = new Set(made); for (const [c, l] of lists) Object.assign(c, l); lists.clear(); for (const [w, m] of moves) Object.assign(w, m); moves.clear(); for (const id of made) shelf.delete(id); made = []; for (const id of arms) { byId.delete(id); const i = bases.findIndex((b) => b.id === id); if (i >= 0) bases.splice(i, 1); } arms = []; const lost: string[] = [];
      for (const [id, s] of Object.entries(d.own)) { shelf.set(id, abilityOf(id, s, (x) => x in d.own)); made.push(id); if (s.slot !== 'active' && s.slot !== 'ultimate') continue; for (const c of Classes.all()) if (s.cls === 'all' || s.cls === c.id) { if (!lists.has(c)) { lists.set(c, { abilities: c.abilities, ultimates: c.ultimates }); c.abilities = [...c.abilities]; c.ultimates = [...c.ultimates]; } (s.slot === 'active' ? c.abilities : c.ultimates).push({ id, level: s.level }); } }
      for (const [key, m] of Object.entries(d.moves)) { const [cls, type] = key.split('/'), w = Classes.find(cls!)?.weapons.find((x) => x.type === type); if (!w) { lost.push(`Die Waffenart „${key}“ gibt es nicht.`); continue; } moves.set(w, { light: w.light, heavy: w.heavy }); if (m.light && shelf.has(m.light)) w.light = m.light; if (m.heavy && shelf.has(m.heavy)) w.heavy = m.heavy; }
      for (const [id, w] of Object.entries(d.weapons)) { const like = byId.get(w.like); if (!like || like.slot !== 'weapon') { lost.push(`Für „${w.name}“ fehlt das Vorbild „${w.like}“.`); continue; } const b: ItemBase = { id, name: w.name, gender: w.gender, slot: 'weapon', tier: w.level >= 21 ? 2 : w.level >= 10 ? 1 : 0, minLevel: w.level, classId: like.classId, weapon: like.weapon, kind: like.kind, stats: w.stats.map((q) => ({ stat: q.stat as AffixStat, k: q.k })), look: like.look, ...(w.drops ? {} : { unique: id }) }; byId.set(id, b); bases.push(b); arms.push(id); }
      // Wer eine Fähigkeit gerade ausführt oder trägt, die es nicht mehr gibt, bekommt die übliche seiner Klasse
      if (world) for (const a of world.state.actors) { const id = a.action?.id; if (id && before.has(id) && !shelf.has(id)) a.action = null; const su = a.setup; if (!su) continue; const c = Classes.find(su.classId); if (!c) continue; su.abilities = su.abilities.map((x, i) => (x && before.has(x) && !shelf.has(x) ? c.startAbilities[i] ?? null : x)) as typeof su.abilities; if (su.ultimate && before.has(su.ultimate) && !shelf.has(su.ultimate)) su.ultimate = c.ultimate; }
      if (lost.length) throw new Error(lost.join(' '));
    },
  };
}, verify(d: Readonly<SkillsData>): Finding[] {
  const out: Finding[] = []; for (const [id, s] of Object.entries(d.own)) { if (!s.parts.length) out.push({ level: 'warn', text: `Fähigkeit „${s.name}“ tut nichts: Ihr fehlt ein Baustein.` }); if (s.next && !(s.next in d.own)) out.push({ level: 'error', text: `Fähigkeit „${s.name}“: Der Folgeschlag fehlt.` }); let q: string | undefined = id; const seen = new Set<string>(); while (q && !seen.has(q)) { seen.add(q); q = d.own[q]?.next; } if (q && s.slot === 'light' && seen.size > 8) out.push({ level: 'warn', text: `Fähigkeit „${s.name}“: Die Schlagkette ist sehr lang.` }); }
  for (const w of Object.values(d.weapons)) if (!byId.get(w.like)) out.push({ level: 'error', text: `Waffe „${w.name}“: Das Vorbild „${w.like}“ gibt es nicht.` }); return out;
} } satisfies Applier<SkillsData, SimHost>;
