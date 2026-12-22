/** Block C, Taten: Schritte, Beute, Truhen, Ereignisse, Oberfläche (docs/SOUNDDESIGN.md, 11). */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { CAPS, MIB, TOTAL, postOf, type Post } from '../src/audio/bank';
import { Combat } from '../src/audio/combat';
import { FOE_FX } from '../src/audio/foes';
import { KIT_FX } from '../src/audio/kits';
import type { Cue, Desk, Scene } from '../src/audio/desk';
import { MANIFEST, SOUNDS } from '../src/audio/manifest';
import { Limits, limitsOf } from '../src/audio/mix';
import { WorldMood } from '../src/audio/mood';
import { START, scoreSounds } from '../src/audio/preload';
import { Footwork, GEAR, VOICES, stepSound } from '../src/audio/steps';
import { RECIPES } from '../src/audio/synth';
import { WorldPart } from '../src/audio/world';
import { HARVEST, UI_NEXT, UI_SOUND, WORLD_FX, worldCues } from '../src/audio/worldCues';
import { BOSS_IDS, CLASS_WEAPONS, EXPEDITION_REGIONS, GROUND, type ClassId } from '../src/contracts/ids';
import { crewOf, crewSound } from '../src/ui/screens/lobby/seats';

const root = fileURLToPath(new URL('..', import.meta.url)), measured = JSON.parse(readFileSync(`${root}tools/audio/messwerte.json`, 'utf8')) as Record<string, [number]>;
const known = (n: string) => !!MANIFEST.sfx[n]?.length, longest = (n: string) => Math.max(...(MANIFEST.sfx[n] ?? []).map((f) => measured[f]![0]));
const actor = (id: number, o: any = {}): any => ({ id, x: 0, z: 0, vx: 0, vz: 0, y: 0, action: null, kind: 'player', team: 'heroes', defId: 'guardian', look: { armorTier: 3 }, boss: null, dead: false, downed: false, ...o });
function stage(o: { actors?: any[]; pickups?: any[]; interactables?: any[]; region?: string; map?: any; danger?: number } = {}) {
  const me = actor(1), g: any = { localId: 1, map: o.map ?? { w: 0, ground: [], rooms: [], props: [], interactables: [] }, state: { spec: { regionId: o.region ?? 'woods' }, actors: [me, ...(o.actors ?? [])], pickups: o.pickups ?? [], interactables: o.interactables ?? [], gates: [], run: { cleared: [], phase: 'active' } } };
  const s: Scene = { g, screen: 'game', me, boss: null, danger: o.danger ?? 0, eclipse: 0, now: 0, dt: 1 / 60, room: 'platz', roomIndex: -1, mood: new WorldMood(), phone: false }, heard: { t: number; cue: Cue }[] = [], stops: string[] = [], ducks: { name: string; delay: number }[] = [];
  const desk = { loop() {}, stop: (id: string) => stops.push(id), ready: () => true, duck: { trigger: (name: string, _h?: number, delay = 0) => ducks.push({ name, delay }), hold() {}, release() {} }, play: (cue: Cue) => heard.push({ t: s.now + (cue.when ?? 0), cue }) } as unknown as Desk; return { s, g, me, desk, heard, stops, ducks };
}

describe('C3 Schritte', () => {
  it('jeder Bodenwert hat einen Klang mit Datei', () => { for (const [name, v] of Object.entries(GROUND)) { const n = stepSound({ w: 1, ground: new Uint8Array([v]) }, 0.5, 0.5); expect(known(n), `${name}: ${n}`).toBe(true); } });
  it('Sohle, Rüstung und vier Sekunden Nässe nach flachem Wasser; die Rüstung kommt nach dem Halt zur Ruhe', () => {
    const map = { w: 400, ground: new Uint8Array(400).fill(GROUND.stone) }; map.ground.fill(GROUND.shallow, 0, 10); const x = stage({ map }), f = new Footwork(); x.me.vx = 5; for (; x.s.now < 8; x.s.now += 1 / 60) { x.me.x += 5 / 60; f.update(x.s, x.desk); }
    const at = (n: string) => x.heard.filter((h) => h.cue.name === n).map((h) => h.t); expect(at('step_water').length).toBeGreaterThan(4); expect(at('foot_stone').length).toBeGreaterThan(15); expect(at(GEAR.guardian).length).toBeGreaterThan(20); const wet = at('wet_step'), left = at('step_water').at(-1)!; expect(wet.length).toBeGreaterThan(5); expect(wet[0]!).toBeGreaterThan(left); expect(wet.at(-1)! - left).toBeLessThanOrEqual(4);
    const n = x.heard.length; x.me.vx = 0; for (let i = 0; i < 60; i++) { x.s.now += 1 / 60; f.update(x.s, x.desk); } expect(x.heard.slice(n).map((h) => h.cue.name)).toEqual([GEAR.guardian]);
  });
  it('nach Rolle und Sprung setzt der Mantel auf', () => { const x = stage(), f = new Footwork(), run = () => { x.s.now += 1 / 60; f.update(x.s, x.desk); }; run(); x.me.action = { id: 'dodge' }; run(); run(); expect(x.heard).toEqual([]); x.me.action = null; run(); run(); expect(x.heard.map((h) => h.cue.name)).toEqual(['cloak_land']); });
  it('Partner und höchstens drei Gegner, zusammen nie über sechs Stimmen, eigene Sohlen fallen nie aus', () => {
    const ids = ['lost', 'cursed_knight', 'thorn_beast', 'colossus', 'drowned', 'ruin_archer', 'shadeling', 'eclipse_acolyte'], foes = ids.map((defId, i) => actor(10 + i, { kind: 'enemy', team: 'foes', defId, look: null, z: 2 + i * 0.5 })), mates = ['shade', 'arcanist', 'soulcaller'].map((defId, i) => actor(2 + i, { defId, z: -1 - i })), x = stage({ actors: [...mates, ...foes] }), f = new Footwork(); let peak = 0;
    for (; x.s.now < 60; x.s.now += 1 / 60) { for (const a of x.g.state.actors) { a.vx = 5.8; a.x += 5.8 / 60; } f.update(x.s, x.desk); peak = Math.max(peak, f.voices(x.s.now)); }
    const names = new Set(x.heard.map((h) => h.cue.name)); expect(peak).toBeLessThanOrEqual(VOICES); expect(names).toContain('bone_step'); expect(names).toContain('knight_step'); expect(names).toContain('paw_step'); expect(names).not.toContain('heavy_step');
    // Nachgemessen mit den wirklichen Längen der Dateien statt mit der Schätzung im Code
    const real = x.heard.map((h) => ({ from: h.t, to: h.t + longest(h.cue.name) * 0.92 })), most = Math.max(...real.map((a) => real.filter((b) => b.from <= a.from && b.to > a.from).length)); console.info(`Schrittstimmen: Zähler höchstens ${peak}, nach Dateilängen höchstens ${most}, ${(x.heard.length / 60).toFixed(1)} Starts/s`); expect(most).toBeLessThanOrEqual(VOICES);
    const own = x.heard.filter((h) => h.cue.bus === 'own' && h.cue.name.startsWith('foot')).length; expect(own).toBeGreaterThanOrEqual(Math.floor((60 * 5.8) / 1.55) - 1); for (const h of x.heard) if (h.cue.at && !names.has('x') && h.cue.name.startsWith('foot')) expect(h.cue.db).toBe(-6);
  });
  it('sind alle Stimmen belegt, weicht ein fremder Schritt; keiner sperrt den eigenen auf gleichem Boden', () => {
    const mates = [2, 3, 4].map((id) => actor(id, { defId: 'shade', z: -id })), foes = [10, 11, 12].map((id) => actor(id, { kind: 'enemy', team: 'foes', defId: 'mist_witch', look: null, z: id - 7 })), map = { w: 4000, ground: new Uint8Array(4000 * 40).fill(GROUND.stone) }, x = stage({ actors: [...foes, ...mates], map }), f = new Footwork(), limits = new Limits(), ids = new Map<string, number>(); let peak = 0, blocked = 0, own = 0, cut = 0;
    // Maschine nachgestellt: echte Mindestabstände, echte Dateilängen
    const voices: { id?: string; end: number }[] = [], desk = { ...x.desk, ready: () => true, stop: (id: string) => { for (const v of voices) if (v.id === id && v.end > x.s.now) { v.end = x.s.now + 0.03; cut++; } }, play: (c: Cue) => { const ok = limits.allow(c.limits ?? limitsOf(c.name), x.s.now); if (c.bus === 'own') { own++; if (!ok) blocked++; } else ids.set(c.id!, 1); if (ok) voices.push({ id: c.id, end: x.s.now + longest(c.name) }); } } as unknown as Desk;
    for (const a of x.g.state.actors) { a.z += 20; } for (; x.s.now < 120; x.s.now += 1 / 60) { x.g.state.actors.forEach((a: any, i: number) => { a.vx = 7 + i * 0.05; a.x += a.vx / 60; if (a.id !== 1 && a.x > x.me.x + 6) a.x -= 8; }); f.update(x.s, desk); peak = Math.max(peak, voices.filter((v) => v.end > x.s.now + 0.03).length); }
    console.info(`Gedränge: ${own} eigene Schrittklänge, davon ${blocked} gesperrt, ${cut} fremde verdrängt, höchstens ${peak} Stimmen`); expect(blocked).toBe(0); expect(own).toBeGreaterThan(700); expect(peak).toBeLessThanOrEqual(VOICES); expect(ids.has(undefined as never)).toBe(false);
  });
  it('im Kampf nur die eigenen und die des Bosses; Schattlinge, Akolythen und Orakel haben keine, der Schattenjäger kaum', () => {
    const hear = (defId: string, danger: number, boss = false) => { const a = actor(9, { kind: 'enemy', team: 'foes', defId, z: 3, boss: boss ? { id: defId } : null }), x = stage({ actors: [a], danger }), f = new Footwork(); for (; x.s.now < 5; x.s.now += 1 / 60) { a.vx = 3; a.x += (x.s.now % 2 < 1 ? 3 : -3) / 60; f.update(x.s, x.desk); } return x.heard.map((h) => h.cue); };
    expect(hear('lost', 0).length).toBeGreaterThan(5); expect(hear('lost', 0.5)).toEqual([]); const stag = hear('hollow_stag', 1, true); expect(stag.length).toBeGreaterThan(5); expect(new Set(stag.map((c) => `${c.name}:${c.bus}`))).toEqual(new Set(['hoof_step:boss'])); for (const id of ['shadeling', 'eclipse_acolyte', 'drowned_oracle', 'eclipse_heart']) expect(hear(id, 0), id).toEqual([]); expect(hear('shadow_hunter', 0)[0]!.db).toBeLessThanOrEqual(-12);
  });
});

const item = (id: number, rarity: string, o: any = {}) => ({ id, kind: 'item', ownerId: 0, x: 2, z: 1, t: 0, item: { rarity }, ...o });
describe('C4 Beute, Truhen, Tore, Ereignisse', () => {
  it('jeder fx-Name aus Welt und Ereignissen hat einen Klang mit Datei', () => {
    const dirs = ['src/data/events', 'src/sim/world'], src = dirs.flatMap((d) => readdirSync(root + d).filter((f) => f.endsWith('.ts')).map((f) => readFileSync(`${root}${d}/${f}`, 'utf8'))).join('\n'), names = new Set<string>();
    for (const m of src.matchAll(/fx: '([a-z_]+)'/g)) names.add(m[1]!); for (const m of src.matchAll(/\bfx\((?:c\.)?w, [a-z.]+, ([^)]*?), '?[a-z]/g)) for (const n of m[1]!.matchAll(/'([a-z_]+)'/g)) names.add(n[1]!); for (const m of src.matchAll(/fx: s \? '([a-z_]+)' : '([a-z_]+)'/g)) { names.add(m[1]!); names.add(m[2]!); }
    for (const l of ['urn', 'barrel', 'crate']) names.add(`break_${l}`); for (const n of ['chest_open', 'harvest', 'rest', 'rune_on', 'rune_off', 'curse_bind', 'scales_tip', 'soul_release', 'chain_break', 'blood_rite', 'mirror_break', 'rift_close', 'dice_win', 'dice_lose', 'wish', 'wisp_touch']) expect([...names], n).toContain(n);
    const silent = [...names].filter((n) => { const out: Cue[] = []; const other = FOE_FX[n]?.[0] ?? KIT_FX[n]?.name; if (other) return !known(other); worldCues({ type: 'fx', fx: n, x: 0, z: 0, r: 2, element: 'arcane' }, stage().g, (c) => out.push(c)); return !out.length || !out.every((c) => known(c.name)); }); console.info(`${names.size} fx-Namen geprüft`); expect(silent.filter((n) => n !== 'blink')).toEqual([]); // `blink` ist Kampf: das Versetzen des Begleiters
    for (const s of [...Object.values(WORLD_FX).map((x) => x[0]), ...Object.values(HARVEST)]) expect(known(s), s).toBe(true);
  });
  it('Funde: gestaffelt mit 60–90 ms, das Seltenste zuletzt, Gewöhnliches höchstens dreimal, Fremdes nie', () => {
    const x = stage(), w = new WorldPart(); w.update(x.s, x.desk); x.s.now = 1; x.g.state.pickups.push(item(1, 'legendary'), ...[2, 3, 4, 5, 6].map((i) => item(i, 'common')), item(7, 'rare'), item(8, 'mythic', { ownerId: 2 })); w.update(x.s, x.desk);
    const d = x.heard.filter((h) => h.cue.name.startsWith('drop_')); expect(d.map((h) => h.cue.name)).toEqual(['drop_common', 'drop_common', 'drop_common', 'drop_rare', 'drop_legendary']); for (let i = 1; i < d.length; i++) { expect(d[i]!.t - d[i - 1]!.t).toBeGreaterThanOrEqual(0.06 - 1e-9); expect(d[i]!.t - d[i - 1]!.t).toBeLessThanOrEqual(0.09 + 1e-9); } expect(x.ducks).toHaveLength(1); expect(x.ducks[0]!.name).toBe('legendary'); x.s.now = 2; w.update(x.s, x.desk); expect(x.heard.filter((h) => h.cue.name.startsWith('drop_'))).toHaveLength(5);
  });
  it('Mythisches: erst 0,35 s Stille, dann der Schlag', () => { const x = stage(), w = new WorldPart(); w.update(x.s, x.desk); x.s.now = 1; x.g.state.pickups.push(item(1, 'mythic')); w.update(x.s, x.desk); expect(x.ducks).toEqual([{ name: 'mythic', delay: 0 }]); expect(x.heard[0]!.cue).toMatchObject({ name: 'drop_mythic', bus: 'ui' }); expect(x.heard[0]!.t).toBeCloseTo(1.35); });
  it('Beitritt und Wiederverbindung: 0 Beuteklänge für alles, was schon liegt', () => {
    const lying = () => Array.from({ length: 12 }, (_, i) => item(i + 1, ['common', 'epic', 'mythic'][i % 3]!, { t: 30 + i })), n = (x: ReturnType<typeof stage>) => x.heard.filter((h) => h.cue.name.startsWith('drop_')).length + x.ducks.length;
    const join = stage({ pickups: lying() }), a = new WorldPart(); a.update(join.s, join.desk); join.s.now = 1; a.update(join.s, join.desk); expect(n(join)).toBe(0);
    // dieselbe Sitzung läuft weiter, der erste volle Abgleich bringt alles auf einmal
    const back = stage(), b = new WorldPart(); b.update(back.s, back.desk); back.s.now = 5; back.g.state.pickups = lying(); b.update(back.s, back.desk); expect(n(back)).toBe(0); back.s.now = 6; b.reset(); b.update(back.s, back.desk); expect(n(back)).toBe(0); back.g.state.pickups.push(item(99, 'rare')); b.update(back.s, back.desk); expect(n(back)).toBe(1);
  });
  it('Truhe: ächzt beim Halten, bricht beim Loslassen ab, öffnet nach Stufe, 0,25 s später fliegt der Inhalt', () => {
    const chest = { id: 7, kind: 'chest', x: 1, z: 0, state: 0, progress: 0, data: { tier: 3 } }, x = stage({ interactables: [chest] }), w = new WorldPart(), frame = () => { x.s.now += 1 / 60; w.update(x.s, x.desk); }; frame(); chest.progress = 0.1; frame(); chest.progress = 0.3; frame(); expect(x.heard.map((h) => h.cue.name)).toEqual(['chest_creak']); chest.progress = 0.2; frame(); expect(x.stops).toEqual(['creak']); chest.progress = 0; frame(); chest.progress = 0.4; frame(); expect(x.heard).toHaveLength(2); x.stops.length = 0;
    chest.state = 2; chest.progress = 0; const t = x.s.now; w.handle({ type: 'interact', actorId: 1, interactableId: 7, kind: 'chest' }, x.g, x.desk); w.handle({ type: 'fx', fx: 'chest_open', x: 1, z: 0, r: 2.2, element: 'arcane' } as any, x.g, x.desk); x.g.state.pickups.push(item(1, 'epic')); x.s.now += 1 / 60; w.update(x.s, x.desk); expect(x.stops).toEqual([]);
    const got = x.heard.slice(2); expect(got.map((h) => h.cue.name)).toEqual(['chest_t3', 'chest_burst', 'drop_epic']); expect(got[1]!.t - t).toBeCloseTo(0.25); expect(got[2]!.t).toBeGreaterThan(got[1]!.t + 0.1);
  });
  it('Riegel nach den Toren, nicht im Bossraum; Runenfolge steigt, die falsche Rune meldet sich; Münzen reihen sich', () => {
    const x = stage({ map: { w: 0, ground: [], rooms: [{ id: 1, type: 'combat', x: 0, z: 0, r: 5, tags: [], name: '' }, { id: 2, type: 'boss', x: 0, z: 0, r: 5, tags: [], name: '' }], props: [], interactables: [] }, interactables: [0, 1, 2, 3].map((rune) => ({ id: rune, kind: 'rune_plate', x: rune * 3, z: 9, state: 0, data: { rune } })).concat([{ id: 9, kind: 'lever', x: -5, z: 0, state: 0, data: { runes: 4 } } as any]) }), w = new WorldPart(), names = () => x.heard.splice(0).map((h) => h.cue.name);
    w.handle({ type: 'room', roomId: 2, what: 'locked' }, x.g, x.desk); w.update(x.s, x.desk); expect(names()).toEqual([]); w.handle({ type: 'room', roomId: 1, what: 'locked' }, x.g, x.desk); w.update(x.s, x.desk); expect(x.heard[0]!.t).toBeCloseTo(0.1); expect(names()).toEqual(['room_locked']);
    for (let i = 0; i < 4; i++) w.handle({ type: 'fx', fx: 'rune_on', x: i * 3, z: 9, r: 1, element: 'arcane' } as any, x.g, x.desk); const rates = x.heard.splice(0).map((h) => h.cue.rate!); expect(new Set(rates).size).toBe(4); expect([...rates].sort((a, b) => a - b)).toEqual(rates); w.handle({ type: 'shake', x: -5, z: 0, power: 0.35 }, x.g, x.desk); w.handle({ type: 'shake', x: 5, z: 0, power: 0.35 }, x.g, x.desk); expect(names()).toEqual(['rune_fail']);
    for (let i = 0; i < 9; i++) { x.s.now += 0.1; w.update(x.s, x.desk); w.handle({ type: 'pickup', playerId: 1, kind: 'resource', resource: 'gold', amount: 1 } as any, x.g, x.desk); } const coins = x.heard.splice(0).filter((h) => h.cue.name === 'coin_up').map((h) => h.cue.rate!); expect(coins[1]! / coins[0]!).toBeCloseTo(2 ** (1 / 12)); expect(Math.max(...coins)).toBeCloseTo(2 ** 0.5);
  });
});

describe('C6 Oberfläche', () => {
  const api = readFileSync(`${root}src/contracts/app.ts`, 'utf8').match(/\bui\(sound: ([^,]+),/)![1]!, names = [...api.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]!), ui = readdirSync(`${root}src/ui`, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts') && !f.startsWith('dev')).map((f) => readFileSync(`${root}src/ui/${f}`, 'utf8')).join('\n');
  it('jeder Name aus AudioApi.ui hat eine Datei, dazu ein Ersatz mit Datei oder Rezept', () => { expect(names.length).toBeGreaterThan(30); expect(Object.keys(UI_SOUND).sort()).toEqual([...names].sort()); for (const n of names) { const [name, fallback] = UI_SOUND[n as keyof typeof UI_SOUND]; expect(known(name), `${n}: ${name}`).toBe(true); if (fallback) expect(known(fallback) || fallback in RECIPES, `${n}: ${fallback}`).toBe(true); } for (const l of Object.values(UI_NEXT)) for (const n of l) expect(known(n), n).toBe(true); });
  it('jeder eigene Klang der Oberfläche wird dort auch ausgelöst', () => { expect(names.filter((n) => n.includes('_') && !ui.includes(`'${n}'`))).toEqual([]); });
  it('wer kommt, geht oder bereit ist, ist zu hören; der eigene Beitritt nicht', () => { const p = (classId: string, ready = false, connected = true) => ({ classId, ready, connected, local: classId === 'guardian' }) as any, a = crewOf([p('guardian')]), b = crewOf([p('guardian'), p('shade')]), c = crewOf([p('guardian'), p('shade', true)]), d = crewOf([p('guardian'), p('shade', true, false)]); expect([crewSound(crewOf([]), b), crewSound(a, b), crewSound(b, c), crewSound(c, d), crewSound(b, b)]).toEqual([null, 'ui_join', 'ui_ready', 'ui_leave', null]); });
});

describe('Speicher mit der ganzen Welt', () => {
  it('Kampf- und Weltwünsche zusammen bleiben je Gebiet und Klasse unter den Deckeln', () => {
    const rows: string[] = []; for (const [i, region] of EXPEDITION_REGIONS.entries()) for (const [c, weapons] of Object.entries(CLASS_WEAPONS)) for (const when of ['Weg', 'Tor', 'Boss'] as const) for (const mates of [0, 3]) {
      const late = when === 'Boss', others = Object.keys(CLASS_WEAPONS).filter((k) => k !== c).slice(0, mates).map((k, n) => actor(20 + n, { defId: k, level: 60, setup: null, look: { weapon: CLASS_WEAPONS[k as ClassId][0] } })), x = stage({ region, actors: others }), sum = {} as Record<Post, number>; Object.assign(x.me, { defId: c, level: 60, setup: null, look: { weapon: weapons[0], armorTier: 3 } }); if (late) x.s.boss = actor(5, { boss: { id: BOSS_IDS[i], phase: 1 } }); if (when !== 'Weg') { x.g.map.rooms = [{ id: 0, tags: ['key'], x: 0, z: 0, r: 3, type: 'fight', name: '' }]; x.g.state.run.cleared = [0]; }
      for (const n of new Set([...START, ...new Combat().wants(x.s), ...new WorldPart().wants(x.s), ...scoreSounds(region, when === 'Weg' ? null : BOSS_IDS[i]!, late)])) { const p = postOf(n, c as ClassId); sum[p] = (sum[p] ?? 0) + (MANIFEST.sfx[n] ?? []).reduce((a, f) => a + measured[f]![0] * SOUNDS[n]!.rate * 4, 0) / MIB; }
      for (const [p, n] of Object.entries(sum)) expect(n, `${region}/${c}: ${p}`).toBeLessThan(CAPS[p as Post]); const all = Object.values(sum).reduce((a, b) => a + b, 0); /* Zufallsklänge weichen, sobald es eng wird */ expect(all, `${region}/${c}/${when}/${mates}`).toBeLessThan(TOTAL); if (c === 'guardian') rows.push(`${region} ${when} ${mates + 1}: ${Object.entries(sum).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}; zusammen ${all.toFixed(1)} MiB`);
    } console.info(rows.join('\n'));
  });
  it('auch die Heimatbasis mit allen Klängen der Gebäude', () => {
    for (const [c, weapons] of Object.entries(CLASS_WEAPONS)) { const x = stage({ region: 'hub' }), sum = {} as Record<Post, number>; Object.assign(x.me, { defId: c, level: 60, setup: null, look: { weapon: weapons[0], armorTier: 3 } }); for (const n of new Set([...START, ...new Combat().wants(x.s), ...new WorldPart().wants(x.s)])) { const p = postOf(n, c as ClassId); sum[p] = (sum[p] ?? 0) + (MANIFEST.sfx[n] ?? []).reduce((a, f) => a + measured[f]![0] * SOUNDS[n]!.rate * 4, 0) / MIB; }
      for (const [p, n] of Object.entries(sum)) expect(n, `hub/${c}: ${p}`).toBeLessThan(CAPS[p as Post]); expect(Object.values(sum).reduce((a, b) => a + b, 0) + CAPS.air).toBeLessThan(TOTAL); if (c === 'guardian') console.info(`hub: ${Object.entries(sum).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}`); }
  });
});
