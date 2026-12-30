/**
 * Kern des Kartengenerators. `generateLevel` ist deterministisch: gleiche MapSpec -> gleiche Karte auf jedem Gerät.
 * Gebiete, Nebelmeer, Prolog, Zuflucht, Türen, Jagden und Abschnitte stecken in eigenen Teilen (gen/parts). Wer alles auf einmal will (Spielserver, Tests, Entwicklung), bindet `./generator` ein;
 * die gebaute Seite holt vorher nur, was diese Karte braucht (app/maps). Fehlt ein Teil, wirft der Bau, statt still eine andere Karte zu liefern.
 * Ablauf: Grundriss (gen/layouts) -> Raumplan und Wege (gen/plan) -> Gelände und Szenen je Region (gen/regions) -> Objekte (gen/populate) -> Nachweis (gen/validate).
 */
import { exact } from '../../core/exact';
import type { RegionId } from '../../contracts/ids';
import type { LevelMap, MapSpec } from '../../contracts/sim';
import { Rng, hash2 } from '../../core/rng';
import { hypot, wrapAngle } from '../../core/math';
import { BACK, MapCanvas, sdCircle } from './gen/canvas';
import { LAYOUTS } from './gen/layouts';
import { doorOf, hasPart, isHunt, part, partsOf, withDoorOf } from './gen/parts';
import { makePlan, type GenRoom, type Plan } from './gen/plan';
import { carveVault, planSides, populate, sprinkle } from './gen/populate';
import type { RegionGen, RoomModule } from './gen/regions/types';
import { isSection } from './gen/sites';
import { RoomCtx, Stage } from './gen/stage';
import { makeRoom } from './gen/room';
import { finalize } from './gen/validate';
import { withCloths } from './early';
import './gen/outlineData';
import { firm } from './gen/firm';
import { LANDS, type Land } from '../../data/lands';
import { baseSpec, handLevel, rollLayout, rolledGen } from './gen/lands';
import { ashore } from './gen/ashore';
import { dryFeet } from './gen/shore';
import { trim } from './gen/trim';
import { trodden } from './gen/trodden';
import { setMaker, touched } from './maker';
import { questText } from '../../data/chapters';
import { beatWays, questTrails } from './quests/beatmap';
import '../../data/events/late';
import '../../data/quests/late';
import { openView, placeMark, planQuest, questSite } from './quests/map';

/** Karte für ein Gebiet; in alten Gebieten hängt der Ort hinter einer vereisten Tür daran. */
export const generateLevel = (spec: MapSpec): LevelMap => touched(rawLevel(spec), spec);
function rawLevel(spec: MapSpec): LevelMap {
  const land = LANDS.get(spec.regionId); if (land) return landLevel(spec, land);
  if (spec.quest?.kind === 'own') { const { quest: _, ...free } = spec; return rawLevel(free); } // eigene Aufträge spielen auf der ganzen Karte und stellen ihre Dinge erst in der Welt auf
  if (spec.regionId === 'hub') {
    // Wechselnde Bilder eines Dings liegen auf demselben Körper: Rückt nur das Bild, stößt man daneben an
    const m = assemble(spec, bareLevel(spec)), firm = (p: LevelMap['props'][number]) => p.collide > 0 && !p.soft, at = (p: { x: number; z: number }) => `${p.x} ${p.z}`, bodies = new Set(m.props.filter(firm).map(at));
    return trim(m, { keep: (p) => firm(p) || bodies.has(at(p)), reach: 0.45 });
  }
  if (!spec.early) return finish(assemble(spec, bareLevel(spec)));
  // Früher Morgen: erst die Tageskarte aufräumen, danach weicht den Tüchern (und einer Tür samt ihrem Raum) nur, was neben ihnen steht
  const day = finish(bareLevel(spec)), map = assemble(spec, day), key = (i: { kind: string; x: number; z: number }) => `${i.kind} ${i.x} ${i.z}`, had = new Set([...day.interactables, ...day.props].map(key)), fresh = map.interactables.filter((i) => !had.has(key(i)));
  /* Die Tür hängt auch am Tag dort: Um sie herum läuft alles wie im einzigen Gang der Tageskarte */ const doors = fresh.filter((i) => i.kind === 'ice_door');
  return finish(map, { only: (p) => p.z >= day.h || fresh.some((i) => hypot(i.x - p.x, i.z - p.z) < 5), settled: (q) => had.has(key(q)) && !doors.some((i) => hypot(i.x - q.x, i.z - q.z) < 8) });
}
/** Karte eines eigenen Gebiets (gen/lands); ohne Regeln und ohne Zeichnung sieht es aus wie sein Vorbild */
function landLevel(spec: MapSpec, land: Land): LevelMap { if (land.hand) return handLevel(land, land.hand, spec.seed); const plain = baseSpec(spec, land); return finish(sealed(plain, land)); }
/** Letzte Handgriffe an jeder Karte außer der Zuflucht: Nachlese, feste Körper, trockene Füße, Spuren um alles herum */
export const finish = (m: LevelMap, o: Parameters<typeof trim>[1] = {}): LevelMap => trodden(dryFeet(ashore(firm(trim(m, o)), o.only)));
const assemble = (spec: MapSpec, bare: LevelMap): LevelMap => { const map = spec.early ? withCloths(bare) : bare; if (spec.early) map.early = true; return withDoorOf(spec) ? part('doors')(map, doorOf(spec), { empty: spec.door?.empty, shut: spec.door?.shut ?? (!!spec.quest && spec.quest.kind !== 'door'), goal: spec.quest?.kind === 'door' }) : map; };
/** Dieselbe Karte ohne vereiste Tür */
export function bareLevel(spec: MapSpec): LevelMap {
  if (spec.scene === 'prolog') return part('prolog').generateProlog(spec);
  if (spec.regionId === 'hub') return part('hub')(spec);
  if (spec.regionId === 'mistsea' && !spec.quest) return part('sea')(spec);
  if (spec.quest && questSite(spec.quest).road) return part('prolog').generateRoad(spec, questSite(spec.quest));
  return sealed(spec);
}
/** Lässt sich ein Boss- oder Siegelraum nicht abschließen, wird der Entwurf verworfen und derselbe Startwert neu gezogen. */
function sealed(spec: MapSpec, land?: Land): LevelMap {
  let map!: LevelMap; for (let attempt = 0; attempt < 5; attempt++) { map = draft(spec, spec.regionId as Exclude<RegionId, 'hub'>, attempt, land); if (!map.rooms.some((r) => r.tags.includes('leaky') && (r.type === 'boss' || r.type === 'elite' || r.tags.includes('key')))) break; }
  return map;
}
/** Fester, freier Platz für das Ziel eines Auftrags; hinten im Bild zuerst */
function markSpot(x: RoomCtx): Stage {
  // Seitlich stehende Ziele wenden sich halb der Kamera zu: Bücher, Altäre und Siegel sind sonst nur von der Kante zu sehen
  const s = placeOf(x), off = wrapAngle(s.rot - BACK - Math.PI); if (Math.abs(off) < 1 || Math.abs(off) > 2.2) return s;
  return new Stage(x.c, x.rng, s.x, s.z, BACK + Math.PI + Math.sign(off), x.room.id);
}
function placeOf(x: RoomCtx): Stage {
  const { room: r, c } = x, dry = (s: Stage) => c.clear(s.x, s.z, 1.7, { lane: true }) && c.clear(s.x, s.z, 1); let a: number | undefined, first: Stage | null = null;
  // Zuerst eine Stelle, um die herum auch die kleine Szene des Auftrags Platz hat; die anderen Richtungen bleiben den Bausteinen des Raums
  const roomy = x.take((ang) => [r.r - 4.6, r.r - 5.8, r.core + 3.2].some((d) => { const s = x.at(ang, d), n = [-2.4, 2.4].filter((k) => { const p = s.w(k, -0.9); return c.clear(p.x, p.z, 0.9); }).length; if (n < 2 || !dry(s)) return false; first = s; return true; })); if (roomy !== undefined) return first!;
  while ((a = x.spot()) !== undefined) for (const d of [r.r - 4.6, r.r - 5.8, r.core + 3.2]) { const s = x.at(a, d); if (dry(s)) return s; first ??= s; }
  for (let i = 0; i < 32; i++) { const s = x.at(i * 2.4, Math.max(r.core + 2.6, r.r * (0.7 - i * 0.015))); if (c.clear(s.x, s.z, 1.5, { lane: true })) return s; }
  return first ?? x.at(0, r.core + 3);
}
/** Abschnitte legen ihre Wege selbst fest */
const charted = (g: RegionGen, p: Plan): Plan => { g.chart?.(p); return p; };
function draft(spec: MapSpec, region: Exclude<RegionId, 'hub'>, attempt: number, land?: Land): LevelMap {
  const rules = land?.rolled, own = rules && rollLayout(rules, land.boss, hash2(spec.seed, attempt)), site = spec.quest && questSite(spec.quest), whole = rules ? rolledGen(part(region), rules) : part(region), g = (site && (whole.sections?.[site.id] ?? (isHunt(site.id) ? part('hunts')(site.id, whole) : undefined))) ?? whole, rng = new Rng(hash2(spec.seed, 0x3c1d + attempt));
  if (site && isSection(site) && !site.layout) throw new Error(`Abschnitt ohne Grundriss: ${site.id}`); // sonst entstünde still ein ganz anderer Ort
  const plan = charted(g, { ...makePlan(own ?? site?.layout ?? rng.pick(LAYOUTS[region as Exclude<RegionId, 'hub' | 'mistsea'>].filter((l) => !l.quest)), rng, site?.layout?.route ?? g.route), ...(site ? {} : { free: true as const }) }), marks = site ? planQuest(spec.quest!, plan, site) : [], c = new MapCanvas(plan.w, plan.h, rng.fork(1), g.base, g.ground); c.railed = region === 'skychain';
  c.stages = plan.rooms; const sides = planSides(c, plan, region);
  const ctx = new Map(plan.rooms.map((r) => [r.id, new RoomCtx(c, plan, r, c.rng)]));

  // Gelände
  g.land(c, plan);
  for (const r of plan.rooms) g.room(c, r, ctx.get(r.id)!);
  for (const l of plan.links) g.link(c, l);
  for (const [id, s] of sides) if (s.vault) carveVault(c, plan.rooms[id]!, s.vault.ang, g.ground);

  // Raumbausteine ziehen, ohne Wiederholung innerhalb eines Laufs
  const deck = (l: RoomModule[]) => { let d: RoomModule[] = []; return (at = 0) => { if (!d.length) d = rng.shuffle([...l]); let i = d.length - 1; while (i > 0 && !fits(d[i]!, at)) i--; return d.splice(fits(d[i]!, at) ? i : d.length - 1, 1)[0]!; }; }, fits = (m: RoomModule, at: number) => !m.zone || (at >= m.zone[0] && at <= m.zone[1]), themed = marks.map((_, n) => { const name = questText(spec.quest!.id)?.rooms?.[n]; return name ? [...g.fights, ...g.keys, ...g.extra ?? []].find((m) => m.name === name) : undefined; }), free = (l: RoomModule[]) => l.filter((m) => !themed.includes(m)), fight = deck(free(g.fights)), key = deck(free(g.keys)), side = new Map(Object.entries(g.sides).map(([k, l]) => [k, deck(l!.filter((m) => !m.home))]));
  // Manche Ereignisse haben einen eigenen Raum; die übrigen Räume ihrer Art kommen aus dem Stapel
  const homes = Object.values(g.sides).flatMap((l) => l!.filter((m) => m.home)), homeOf = (r: GenRoom) => { const id = sides.get(r.id)?.event?.id; return id ? homes.find((m) => m.home === id) : undefined; };
  const pick = (r: GenRoom): RoomModule => r.slot === 'fight' ? fight(r.depth) : r.slot === 'key' ? key(r.depth) : r.slot === 'side' ? homeOf(r) ?? side.get(r.type)!(r.depth) : g[r.slot];
  /** In Aufträgen wartet der Zwischenboss nur, wo der Text ihn nennt */ const chief = site && questText(spec.quest!.id)?.chief, den = (g.mini && (!site || chief)) || typeof chief === 'string' ? plan.rooms.filter((r) => r.slot === 'key').reduce((a, b) => (b.depth > a.depth ? b : a)) : null; if (den) den.tags.push(`mini:${typeof chief === 'string' ? chief : g.mini!.boss}`);
  const mods = new Map(plan.rooms.map((r) => { const m = r === den && typeof chief !== 'string' ? g.mini! : g.module?.(plan, r) ?? themed[marks.indexOf(r)] ?? pick(r); r.name = m.name; r.core = m.core ?? 0; r.tags.push(...(m.tags ?? [])); return [r.id, m]; }));

  // Laufwege freihalten: Verbindungen bis zur Raummitte, Ring um Wahrzeichen, freie Kampffläche
  for (const l of plan.links) c.keepPath(l.pts, l.kind === 'secret' ? 1.2 : 1.6);
  for (const r of plan.rooms) {
    if (r.core) { c.keep(sdCircle(r.x, r.z, r.core + 2.4), r, r.core + 4); c.keep(sdCircle(r.x, r.z, r.core + 0.2), r, r.core + 2, 0); }
    else c.keep(sdCircle(r.x, r.z, r.slot === 'boss' ? r.r * 0.74 : r.slot === 'start' ? r.r * 0.72 : r.r * 0.4), r, r.r);
  }
  for (const r of plan.rooms) mods.get(r.id)!.shape?.(ctx.get(r.id)!);
  for (const r of plan.rooms) populate(ctx.get(r.id)!, sides.get(r.id), region, !!site);
  marks.forEach((r, n) => { const at = mods.get(r.id)!.mark, own = Array.isArray(at) ? new Stage(c, c.rng, r.x + at[0], r.z + at[1], BACK + Math.PI, r.id) : at?.(ctx.get(r.id)!); placeMark(spec.quest!, own ?? markSpot(ctx.get(r.id)!), n, typeof at === 'function'); });
  for (const r of plan.rooms) mods.get(r.id)!.dress(ctx.get(r.id)!);
  for (const l of plan.links) for (let i = 3, n = 0; i < l.pts.length - 3; i += 3, n++) {
    const p = l.pts[i]!, a = l.pts[i - 1]!, b = l.pts[i + 1]!; if (c.owner[c.idx(p.x, p.z)]) continue;
    const s = new Stage(c, c.rng, p.x, p.z, exact.atan2(b.x - a.x, b.z - a.z)); for (const side of [-1, 1]) g.wayside(s, l, n, side, l.width / 2);
  }
  sprinkle(c, plan, ctx, region);
  g.finish(c, plan); if (site) openView(c);
  finalize(c, plan, g.gate, g.base); const shut = c.gates.length; if (site) questTrails(spec.quest!, c, plan, marks); if (site) beatWays(spec.quest!, region, c, plan, marks, plan.byKey[site.end] ?? plan.start); if (c.gates.length > shut) makeRoom(c, c, { around: c.gates.slice(shut) }); /* Tore der Abläufe kommen als Letztes: Was in ihnen steckt, weicht */ c.tone(...g.glow);

  const s = plan.start, b = plan.boss, first = plan.rooms[s.links[0]!]!;
  const map: LevelMap = {
    regionId: region, seed: spec.seed, w: plan.w, h: plan.h, solid: c.solid, fill: c.fill, ground: c.ground,
    rooms: plan.rooms.map((r) => ({ id: r.id, type: r.type, x: r.x, z: r.z, r: r.r, name: r.name, links: r.links, depth: r.depth, tags: [...r.tags, ...(r.lock ? ['lock'] : []), ...(r.slot === 'key' && r.type === 'elite' ? ['key'] : [])] })),
    props: c.props, lights: c.lights, interactables: c.interactables, gates: c.gates,
    spawn: { x: s.x, z: s.z, facing: exact.atan2(first.x - s.x, first.z - s.z) }, arena: b.slot === 'boss' ? { x: b.x, z: b.z, r: b.r } : null, ...(g.tower ? { tower: g.tower(plan) } : {}),
  };
  g.last?.(map, plan, rng); return map;
}
setMaker(generateLevel, (spec) => partsOf(spec).every(hasPart));
