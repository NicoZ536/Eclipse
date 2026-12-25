/**
 * Alle neun Schalterstellungen: Etappen 1 bis n an, der Rest aus. In jeder Stellung schließen Geschichte und Level lückenlos an,
 * und nichts, was ein Spieler zu sehen bekommt, stammt aus einer späteren Etappe. Neue Etappen brauchen hier nur eine Zeile in `STAGES`.
 */
import { afterAll, describe, expect, it, vi } from 'vitest';

/** Je Etappe: Gebiet, eigene Bosse und Wörter, die vorher nirgends stehen dürfen */
const STAGES: { region?: string; bosses: RegExp; words: RegExp }[] = [
  { region: 'frostcrown', bosses: /^(frost_nurse|snow_warden)$/, words: /Frostkrone|\bEdda\b|Halvar|Wintersilber|Linns Laterne/ },
  { bosses: /_warden$/, words: /vereiste/i },
  { bosses: /^cap_/, words: /Jagdbrett|Hauptleute|\bJagd\b/ },
  { region: 'lightsands', bosses: /^(light_keeper|chain_marshal)$/, words: /Leuchtturm|zwölfte[ns]? (Ketten)?[Gg]lied|Nesrin|Kasimir|\bTarik\b|Sonnenglas/ },
  { region: 'skychain', bosses: /^chain_(father|daughter)$/, words: /Die Kette hinauf|Kette des Tages|Arnulf|Frauke/ },
  { region: 'mistsea', bosses: /^(fleet_captain|net_master|fog_ringer|wreck_bosun)$/, words: /Nebelmeer|\bRuna\b|Swantje|\bOnno\b|Heringsholm|Nebelbernstein/ },
  { region: 'undercity', bosses: /^(councilman|town_crier)$/, words: /Unterstadt|Osric|Wenzel|Glockenmessing|Kellertür/ },
  { region: 'morningland', bosses: /^(house_steward|cloth_weaver)$/, words: /Land im Morgen|Albrecht|Wendel|Sommerhaus|Morgenbernstein|Morgenaufgabe/ },
];
/** Steht schon im fertigen Spiel und meint etwas anderes */
const OLD = /^In der Unterstadt$/;

/** Lädt das Spiel frisch in dieser Stellung und sammelt alles, was einem Spieler begegnen kann. */
async function load(n: number) {
  vi.resetModules(); vi.stubEnv('VITE_ETAPPEN', String(n)); await import('../src/sim/content');
  const [ids, regions, npcs, vis, goals, lore, words, arrival, texts, boss, reg, events, loot, bases, profile, run, realm, library, tunnels, captains, jobs, doors, harbor, stages, chapters, early, pace] = await Promise.all([
    import('../src/contracts/ids'), import('../src/data/regions'), import('../src/data/npcs'), import('../src/data/story/visions'), import('../src/data/goals'), import('../src/data/lore'), import('../src/data/story/companions'), import('../src/data/story/arrival'), import('../src/data/story/regions'), import('../src/data/story/bossLines'),
    import('../src/sim/registry'), import('../src/sim/world/events/registry'), import('../src/sim/loot'), import('../src/data/items/bases'), import('../src/meta/profile'), import('../src/meta/run'), import('../src/ui/panels/buildings/realm'), import('../src/ui/panels/buildings/library'), import('../src/data/tunnels'), import('../src/data/hunts/captains'), import('../src/data/hunts/jobs'), import('../src/meta/doors'), import('../src/data/harbor'), import('../src/data/stages'), import('../src/data/chapters'), import('../src/meta/early'), import('../src/data/pace'),
  ]);
  return { ids, regions, npcs, vis, goals, lore, words, arrival, texts, boss, reg, events, loot, bases, profile, run, realm, library, tunnels, captains, jobs, doors, harbor, stages, chapters, early, pace };
}
type Game = Awaited<ReturnType<typeof load>>;
const on = (n: number) => STAGES.slice(0, n), off = (n: number) => STAGES.slice(n);
/** Alle Texte eines Wertes mit dem Ort, an dem sie stehen */
function read(at: string, v: unknown, out: [string, string][] = []): [string, string][] {
  if (typeof v === 'string') out.push([at, v]); else if (Array.isArray(v)) v.forEach((x, i) => read(`${at}[${i}]`, x, out)); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) read(`${at}.${k}`, x, out); return out;
}
/** Spielstand, der alles gesehen hat, was es überhaupt je geben wird */
function veteran(g: Game) { const p = g.profile.newProfile(); for (const b of g.ids.BOSS_IDS) p.story.bosses[b] = 'eclipse'; for (const b of [...g.ids.BOSS_IDS, ...g.ids.MINI_BOSS_IDS]) p.story.flags[`boss_${b}`] = 1; for (const x of g.npcs.NPCS) for (const t of x.talks) p.story.flags[t.id] = 1; return p; }

const seen: { n: number; talks: string[]; goals: string[]; visions: string[]; regions: string[] }[] = [];
afterAll(() => { vi.unstubAllEnvs(); vi.resetModules(); });
describe.each([0, 1, 2, 3, 4, 5, 6, 7, 8])('Etappen bis %i', { timeout: 120_000 }, (n) => {
  it('zeigt alles bis hierher und nichts von später, und jeder Schritt führt zum nächsten', async () => {
    const g = await load(n), { EXPEDITION_REGIONS: open, BOSS_IDS, MINI_BOSS_IDS } = g.ids, late = off(n), veterans = veteran(g), wrong: string[] = [];
    // ---- Gebiete: genau die eingeschalteten, in der Reihenfolge der Etappen, auf der Karte wie in der Freischaltung
    const own = on(n).flatMap((s) => s.region ?? []); expect(open.slice(5)).toEqual(own); expect(g.realm.PLACES.slice(6).sort()).toEqual([...own].sort()); expect(Object.keys(g.regions.REGION_GATE).sort()).toEqual([...own].sort());
    g.run.updateUnlocks(veterans, 60); expect(veterans.story.unlockedRegions.filter((r) => late.some((s) => s.region === r))).toEqual([]);
    // ---- Wer hier zu besiegen ist
    const foe = (id: string) => !late.some((s) => s.bosses.test(id)) || (id === 'snow_warden' && n > 0), flags = new Set<string>([...BOSS_IDS, ...MINI_BOSS_IDS].filter(foe).map((b) => `boss_${b}`)); if (n > 1) for (const d of g.ids.DOOR_IDS) flags.add(`door_${d}`); if (n > 1) for (const f of ['door_near', 'door_freed']) flags.add(f); // merkt sich die Simulation
    const people = g.npcs.NPCS.filter((x) => n > 1 || !x.id.startsWith('guest_')) /* Gäste ziehen erst mit den Türen ein */, talks = [...people.flatMap((x) => x.talks), ...g.vis.VISIONS], names = talks.map((t) => t.id); expect(names.filter((id, i) => names.indexOf(id) !== i), 'Gesprächskennung doppelt').toEqual([]); for (const id of names) flags.add(id);
    // ---- Freischaltung: Jedes Tor hat hier eine Lösung, und zwar schon eine Etappe vorher
    own.forEach((r) => { const gate = g.regions.REGION_GATE[r as 'frostcrown']!; for (const f of typeof gate === 'string' ? [`boss_${gate}`] : gate.flags) if (/^(boss|talk)_/.test(f)) expect(flags.has(f), `${r} wartet auf ${f}`).toBe(true); });
    // ---- Level steigen ohne Sprung
    for (const chapters of [false, true]) g.pace.withPace(chapters, () => { const c = g.reg.Regions.get('citadel').level, last0 = chapters ? g.chapters.CHAPTERS.citadel!.bossLevel : c; let last = last0; for (const r of own) { const { level } = g.reg.Regions.get(r); expect(level, r).toBeGreaterThan(last); expect(level - last, `${r} schließt an`).toBeLessThanOrEqual(2); last = level; } });
    // ---- Gespräche: nichts wartet auf etwas, das es noch nicht gibt
    for (const t of talks) for (const f of [...(t.needs ?? []), ...(t.later ? [t.later] : [])]) if (/^(boss|talk|vision|door)_/.test(f) && !flags.has(f)) wrong.push(`${t.id} wartet auf ${f}`);
    for (const x of people) for (const l of x.idle) for (const f of l.needs ?? []) if (/^(boss|talk|vision|door)_/.test(f) && !flags.has(f)) wrong.push(`${x.id}: „${l.text.slice(0, 40)}“ wartet auf ${f}`);
    for (const t of talks) { for (const s of Object.values(t.steps)) for (const [, to] of s.options) if (to && to !== 'close' && !t.steps[to]) wrong.push(`${t.id}: Schritt ${to} fehlt`); }
    // ---- Texte: alles, was in den offenen Gebieten und in der Zuflucht zu lesen ist
    const here: string[] = ['hub', ...open], lords = open.flatMap((r) => { const d = g.reg.Regions.get(r); return [d.boss, d.mini].filter((b): b is NonNullable<typeof b> => !!b); }), sources = [...open.flatMap(g.loot.sourcesOf), 'market', 'market2', 'smithy', 'smithy2', ...(n > 1 ? ['doors'] : [])] as const;
    const all: [string, string][] = [
      ...open.flatMap((r) => { const d = g.reg.Regions.get(r); return read(`Gebiet ${r}`, [d.name, d.subtitle, d.desc, d.rumor, ...d.enemies.map((e) => { const x = g.reg.Enemies.get(e.id); return [x.name, x.desc]; })]); }),
      ...(['hub', ...open] as const).flatMap((r) => [...read(`Ankunft ${r}`, g.arrival.ARRIVAL[r].filter((l) => (l.needs ?? []).every((f) => !/^boss_/.test(f) || flags.has(f)))), ...read(`Ziel ${r}`, g.texts.REGION_TEXT[r])]), ...lords.flatMap((b) => read(`Boss ${b}`, g.boss.BOSS_LINES[b])), ...read('Tor', g.regions.REGION_GATE), ...read('Ziele', g.goals.GOALS), ...read('Funde', g.lore.LORE.filter((l) => here.includes(l.region))), ...read('Feuer', [g.vis.VISIONS, g.vis.REST]),
      ...people.flatMap((x) => read(`Figur ${x.id}`, { name: x.name, role: x.role, talks: x.talks.map((t) => Object.values(t.steps).map(({ alt, ...rest }) => ({ ...rest, alt: alt?.filter(([f]) => f !== 'links_12' /* das trägt erst Kasimir */ || n > 3) }))), idle: x.idle, bye: x.bye })),
      ...Object.entries(g.words.COMPANION_LINES).flatMap(([id, c]) => read(`Begleiter ${id}`, { rescue: c.rescue, hurt: c.hurt, shard: c.shard, ...(n > 5 ? { sea: c.sea } : null), arrival: (['hub', ...open] as const).map((r) => c.arrival[r]), won: open.map((r) => c.won[r]) })),
      ...g.ids.CLASS_IDS.flatMap((c) => read(`Fund ${c}`, g.bases.localBases([...sources] as never, c).map((b) => b.name))), ...g.events.allEvents().filter((e) => (e.regions ?? open).some((r) => (open as string[]).includes(r))).map((e): [string, string] => [`Ereignis ${e.id}`, e.name]),
      ...g.library.bestiary(veterans, true).flatMap((b) => read(`Archiv ${b.def.id}`, [b.def.name, b.def.desc])), ...read('Aufzeichnungen', g.library.loreGroups(veterans).map((x) => x.name)), ...read('Kapitel', open.map((r) => g.chapters.CHAPTERS[r])),
    ];
    expect(all.length).toBeGreaterThan(1500); for (const [at, text] of all) if (!OLD.test(text)) for (const s of late) { const hit = s.words.exec(text); if (hit) wrong.push(`${at}: „${hit[0]}“ (Etappe ${STAGES.indexOf(s) + 1}) in „${text.slice(0, 90)}“`); }
    expect(wrong).toEqual([]);
    // ---- Türen, Brett, Hafen, Gänge und früher Morgen hängen an ihrer Etappe, auch mit einem Spielstand aus der Zukunft
    const has = () => true; expect([g.doors.doorsAt(veterans.story.flags, 'woods') !== null || n < 2, g.captains.boardOpen(has), g.harbor.harborOpen(has), open.some((r) => g.tunnels.tunnelsFrom(r).length > 0)]).toEqual([true, n > 2, n > 5, n > 6]); if (n < 8) expect(g.early.earlyOpen(veterans, 'woods')).toBe(false);
    for (const r of open) for (const to of g.tunnels.tunnelsFrom(r)) expect(open, `Gang von ${r}`).toContain(to);
    seen.push({ n, talks: names, goals: g.goals.GOALS.map((x) => x.id), visions: g.vis.VISIONS.map((v) => v.id), regions: [...open] });
  });
});
it('jede Etappe bringt etwas Neues und nimmt nichts weg', () => {
  expect(seen.map((s) => s.n)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  for (let i = 1; i < seen.length; i++) { const a = seen[i - 1]!, b = seen[i]!; for (const k of ['talks', 'goals', 'visions', 'regions'] as const) expect(a[k].filter((x) => !(b[k] as string[]).includes(x)), `Etappe ${b.n} nimmt ${k} weg`).toEqual([]); expect(b.talks.length + b.goals.length, `Etappe ${b.n}`).toBeGreaterThan(a.talks.length + a.goals.length + 3); }
});
it('ausgeliefert sind lückenlos die Etappen bis zur freigegebenen, und `VITE_ETAPPEN=0` schaltet alle aus', async () => { vi.resetModules(); vi.unstubAllEnvs(); vi.stubEnv('VITE_ETAPPEN', ''); const s = await import('../src/data/stages'); const on = (x: object) => Object.entries(x).filter(([k, v]) => k.endsWith('_READY') && v).map(([k]) => k); const order = ['FROST', 'DOORS', 'HUNTS', 'LIGHT', 'CHAIN', 'SEA', 'UNDERCITY', 'MORNING'].map((k) => `${k}_READY`), ready = on(s).filter((k) => k !== 'STAGES_READY'); expect(ready.length, 'freigegeben sind zurzeit Frostkrone, Türen, Jagdbrett, Wüste, Kette, Nebelmeer und Unterstadt').toBe(7); expect(ready.sort()).toEqual(order.slice(0, ready.length).sort()); expect(s.STAGES_READY).toBe(true); vi.resetModules(); vi.stubEnv('VITE_ETAPPEN', '0'); expect(on(await import('../src/data/stages'))).toEqual([]); });
