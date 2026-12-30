import { under } from './scene/worth';
import type { CompanionDef, EnemyDef, RegionDef, SummonDef } from '../../contracts/defs';
import type { Element, EnemyId } from '../../contracts/ids';
import type { World } from '../../sim/World';
import type { Applier, SimHost } from '../section';
import { genuine } from './forge/shelf';
import { foesAt } from './story/foes';
import { shape, type EntitiesData, type KindPatch } from '../shape/entities';

type Def = EnemyDef | CompanionDef | SummonDef;
const FROM = { hp: 'maxHp', power: 'power', armor: 'armor', speed: 'moveSpeed' } as const, NUMBERS = ['hp', 'power', 'armor', 'speed', 'scale', 'poise'] as const;
type Values = Record<(typeof NUMBERS)[number], number>;
const isMate = (d: Def): d is CompanionDef => 'stats' in d;
/** Werte, die auch schon stehende Figuren betreffen; Begleiter führen sie in ihrem Wertesatz */
const values = (d: Def): Values => { const o = {} as Values, r = d as unknown as Partial<Values>; for (const k of NUMBERS) o[k] = isMate(d) && k in FROM ? d.stats[FROM[k as keyof typeof FROM]] : r[k] ?? 0; return o; };
function wear(d: Def, p: KindPatch) {
  const { hp, power, armor, speed, resist, figure, coat, ...rest } = p, four = { hp, power, armor, speed }; for (const [k, v] of Object.entries(rest)) if (v !== undefined && (k in d || k === 'name')) (d as unknown as Record<string, unknown>)[k] = v;
  for (const k of Object.keys(four) as (keyof typeof four)[]) if (four[k] !== undefined) { if (isMate(d)) d.stats[FROM[k]] = four[k]!; else if (k in d) (d as unknown as Record<string, number>)[k] = four[k]!; }
  if (!('family' in d)) return; if (resist) d.resist = { ...d.resist, ...(resist as Partial<Record<Element, number>>) }; if (figure) d.figure = figure; if (coat) d.coat = coat;
}

/** Geänderte und neue Arten in den Registern. Die ursprünglichen Einträge werden beim ersten Griff gemerkt und vor jeder Anwendung wieder hergestellt. */
export default { shape, mount: ({ registry }) => {
  const { Enemies, Companions, Summons } = registry, usual = new Map<Def, Def>(), lists = new Set<RegionDef['enemies']>(); let made: string[] = [];
  /* Eine in der Werkbank angepasste Art steht für sich; geändert wird immer nur der Eintrag des Spiels */ const find = (id: string): Def | undefined => { const d: Def | undefined = Enemies.find(id) ?? Companions.find(id) ?? Summons.find(id); return d && genuine(d); }, shelf = (Enemies as unknown as { m: Map<string, EnemyDef> }).m;
  return {
    set(data, world: World | null) {
      const before = new Map<string, Values>(), called = new Map<string, string>(); if (world) for (const a of world.state.actors) { const d = find(a.defId); if (d && !before.has(a.defId)) { before.set(a.defId, values(d)); called.set(a.defId, d.name); } }
      for (const [d, was] of usual) { for (const k of Object.keys(d)) if (!(k in was)) delete (d as unknown as Record<string, unknown>)[k]; Object.assign(d, structuredClone(was)); } usual.clear(); for (const l of lists) for (let i = l.length - 1; i >= 0; i--) if (made.includes(l[i]!.id)) l.splice(i, 1); lists.clear(); for (const id of made) shelf.delete(id); made = []; const lost: string[] = [];
      // Neue Arten erben, was im Spiel steht, nicht die Änderungen an ihrem Vorbild: So bleibt jede für sich verständlich.
      for (const [id, k] of Object.entries(data.kinds)) {
        const { base, regions, ...p } = k, from = Enemies.find(base); if (!from) { lost.push(`Für „${k.name}“ fehlt das Vorbild „${base}“.`); continue; }
        const d = structuredClone(from); d.id = id as EnemyId; d.kin = base; d.figure = from.figure ?? base; wear(d, p); Enemies.add(id, d); made.push(id);
        for (const [r, w] of Object.entries(regions ?? {})) { const l = foesAt(r); if (!l) continue; lists.add(l); l.push({ id: id as EnemyId, w }); }
      }
      for (const [id, p] of Object.entries(data.tweaks)) { const d = find(id); if (!d) continue; if (!usual.has(d)) usual.set(d, structuredClone(d)); wear(d, p); }
      if (world) for (const a of [...world.state.actors]) {
        const d = find(a.defId); if (a.kind === 'player') continue; if (!d) { world.removeActor(a.id); continue; } const was = before.get(a.defId), now = values(d); if (!was) continue; const k = (v: keyof Values) => (was[v] > 0 ? now[v] / was[v] : 1);
        /* Eigene Werte eines Spawnpunkts gelten weiter, die der Art darunter ändern sich */ under(a, () => { if (k('hp') !== 1) { const share = a.hp / a.stats.maxHp; a.stats.maxHp = Math.max(1, Math.round(a.stats.maxHp * k('hp'))); a.hp = a.stats.maxHp * share; } a.stats.power *= k('power'); a.stats.armor *= k('armor'); a.stats.moveSpeed = was.speed > 0 ? a.stats.moveSpeed * k('speed') : was.speed === now.speed ? a.stats.moveSpeed : now.speed; a.scale *= k('scale'); a.maxPoise *= k('poise'); a.poise = Math.min(a.poise * k('poise'), a.maxPoise); if (a.name === called.get(a.defId)) a.name = d.name; });
      }
      if (lost.length) throw new Error(lost.join(' '));
    },
  };
} } satisfies Applier<EntitiesData, SimHost>;
