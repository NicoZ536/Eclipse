/**
 * Misst die acht Etappen mit 1, 2, 3 und 4 Bots, mit zweimal und mit viermal derselben Klasse. Die Helden haben Kapitel und Etappen wirklich gespielt (tests/stages.heroes.ts, HEROES=ordner); ohne sie treten durchschnittliche an.
 * Von Hand: `VITE_ETAPPEN=alle HEROES=ordner N=12 PART=1/4 CASE=gebiet,jagd ONLY=frostcrown SIZE=1,4,same npx vite-node tests/stages.groups.ts >> messung.csv`; danach `node tests/quests.groups.sum.mjs messung.csv [gebiet|klasse]`.
 * CASE: gebiet · kette · morgen (Wanderer) · jagd, tuer (ganze Läufe in alten Gebieten) · hauptmann, waerter (nur der Kampf). GRADE=nightmare gilt für die vier letzten, `GEAR=0.8` schwächt alle Helden.
 * Dieselben Spalten wie quests.groups.ts, dazu Leben, das je Kopf und Minute verloren geht.
 */
import './helpers';
import { readFileSync } from 'node:fs';
import { storyOf } from '../src/sim/world/api';
import { CAPTAIN_IDS, CLASS_IDS, DOOR_IDS, type CaptainId, type ClassId, type DifficultyId, type DoorId, type RegionId } from '../src/contracts/ids';
import { BTN, type Actor, type PlayerSetup, type SimEvent } from '../src/contracts/sim';
import { dist } from '../src/core/math';
import { currentOrder } from '../src/sim/ai/orders';
import { lamps } from '../src/sim/world/doors/archive';
import { CAPTAINS } from '../src/data/hunts/captains';
import { DOORS } from '../src/data/doors';
import { usePace } from '../src/data/pace';
import { EARLY_REGIONS, FROST } from '../src/data/stages';
import { InteractableHandlers, Regions } from '../src/sim/registry';
import { World } from '../src/sim/World';
import { annexOf, withDoor } from '../src/sim/world/gen/annex';
import { bareLevel, generateLevel } from '../src/sim/world/generator';
import { use } from '../src/sim/world/interactables';
import { climb } from './climb.bot';
import { drive, hero } from './ai.bot';
import { act, playRun } from './world.bot';
import { spec } from './helpers';

usePace(true);
const list = (v: string | undefined, d: string[]) => v?.split(',') ?? d, n = Number(process.env.N ?? 4), from = Number(process.env.FROM ?? 0), [part, parts] = (process.env.PART ?? '1/1').split('/').map(Number) as [number, number], grade = (process.env.GRADE ?? 'nightmare') as DifficultyId, gear = Number(process.env.GEAR ?? 1);
/** Neue Gebiete mit ihrer Etappe */ const REGIONS: [RegionId, number][] = [['frostcrown', 1], ['lightsands', 4], ['mistsea', 6], ['undercity', 7], ['morningland', 8]];
const cases = list(process.env.CASE, ['gebiet', 'jagd', 'tuer', 'kette', 'morgen', 'hauptmann', 'waerter']), only = process.env.ONLY?.split(','), sizes = list(process.env.SIZE, ['1', '2', '3', '4', 'pair', 'same']);
/** Gruppe des k-ten Laufs: Jede Klasse kommt gleich oft vor */
const party = (size: string, k: number): ClassId[] => (size === 'same' ? Array.from({ length: 4 }, () => CLASS_IDS[k % 4]!) : size === 'pair' ? [CLASS_IDS[k % 4]!, CLASS_IDS[k % 4]!] : size === '3' ? CLASS_IDS.filter((_, i) => i !== k % 4) : size === '2' ? [CLASS_IDS[k % 4]!, CLASS_IDS[(k + 1 + (Math.floor(k / 4) % 3)) % 4]!] : size === '4' ? [0, 1, 2, 3].map((i) => CLASS_IDS[(i + k) % 4]!) : [CLASS_IDS[k % 4]!]);
interface Row { phase: string; minutes: number; done: string; downs: number; stuck?: string; xp: number; hurt?: number }
/** Held `i` des k-ten Laufs, wie er in dieser Etappe ankommt */
const files = new Map<string, Record<number, PlayerSetup>>();
function setupOf(cls: ClassId, stage: number, i: number): PlayerSetup {
  const dir = process.env.HEROES; let s: PlayerSetup; if (dir) { const name = `${cls}_${1 + (i % 3)}`; if (!files.has(name)) files.set(name, JSON.parse(readFileSync(`${dir}/${name}.json`, 'utf8'))); s = structuredClone(files.get(name)![stage]!); }
  else { const level = Math.min(30, FROST.level - 3 + stage); s = structuredClone(hero(new World(spec('woods')), cls, level, 1 + stage * 0.15).setup!); }
  s.stats.power *= gear; s.stats.maxHp *= gear; return s;
}
const crew = (who: ClassId[], k: number, stage: number) => who.map((c, i) => setupOf(c, stage, k + i));
/** Mitstreiter wie im Laufbot: Der Wächter nimmt die Heilerin mit, die übrigen den Wächter */
const mateOf = (cls: ClassId) => (cls === 'guardian' ? 'c_healer' as const : 'c_guardian' as const), friend = (w: World, ps: Actor[]) => { if (ps.length === 1) w.addCompanion(ps[0]!.id, mateOf(ps[0]!.defId as ClassId), ps[0]!.level); };
const xpOf = (w: World, ps: Actor[]) => Math.round(ps.reduce((a, p) => a + w.lootOf(p.id).xp, 0) / ps.length), mean = (l: number[]) => Math.round(l.reduce((a, b) => a + b, 0) / l.length);
/** Summe der Treffer auf Helden in Vielfachen ihres Lebens */
const pain = (w: World, ev: readonly SimEvent[]) => { let s = 0; for (const e of ev) if (e.type === 'hit' && e.amount > 0) { const p = w.actor(e.dstId); if (p?.kind === 'player') s += e.amount / p.stats.maxHp; } return s; };

type Extra = Pick<Parameters<typeof playRun>[0], 'door' | 'difficulty' | 'full'>;
function region(id: RegionId, stage: number, who: ClassId[], k: number, extra: Extra = {}, board?: { hunt: CaptainId }, ok: (w: World) => boolean = () => true): Row {
  let hurt = 0; const r = playRun({ region: id, seed: 1000 + k * 37, setups: crew(who, k, stage).map((s) => ({ ...s, ...(board ? { board } : {}) })), companion: mateOf(who[0]!), maxMin: 40, bot: { rules: true, stages: stage === 2 || stage === 3 }, ...extra, watch: (w, _p, ev) => { hurt += pain(w, ev); } });
  return { phase: r.phase === 'victory' && !ok(r.w) ? 'verpasst' : r.phase, minutes: r.minutes, done: `${r.rooms}@${r.bossAt}`, downs: r.downs, stuck: r.stuck, xp: mean(r.xps), hurt: hurt / who.length / Math.max(0.1, r.minutes) };
}
const early = (id: RegionId, who: ClassId[], k: number): Row => {
  const w = new World({ ...spec(id, 1000 + k * 37), early: true }), ps = crew(who, k, 9).map((s) => w.addPlayer(s)), skip = new Set<number>(); friend(w, ps); return watch(w, ps, 25, () => { for (const p of ps) act(w, p, true, false, false, skip); }, () => false);
};
/** Spielt, bis der Lauf endet oder `won` gilt. Dialoge beantwortet der Bot. */
function watch(w: World, ps: Actor[], maxMin: number, move: () => void, won: () => boolean): Row {
  let downs = 0, ok = false, hurt = 0; const t0 = w.state.time; for (let i = 0; i < maxMin * 3600 && w.state.run.phase === 'active' && !(ok = won()); i++) {
    move(); w.step(); const ev = w.drain(); hurt += pain(w, ev); for (const e of ev) { if (e.type === 'downed' && ps.some((p) => p.id === e.actorId)) downs++; if (e.type === 'dialog') w.command(e.playerId, { cmd: 'dialog', dialogId: e.dialog.id, option: e.dialog.kind === 'boon' ? e.dialog.options[0]!.id : 'close' }); }
  }
  return { phase: ok ? 'victory' : w.state.run.phase, minutes: +((w.state.time - t0) / 60).toFixed(1), done: '', downs, xp: xpOf(w, ps), hurt: hurt / ps.length / Math.max(0.1, (w.state.time - t0) / 60) };
}
const put = (w: World, p: Actor, x: number, z: number) => { const q = w.freeSpot(x, z, p.radius); p.x = p.px = q.x; p.z = p.pz = q.z; };
/** Lager und Versteck eines Hauptmanns; die übrige Karte schläft, alle drei Spuren sind gelesen */
function hunt(id: CaptainId, who: ClassId[], k: number): Row {
  const regionId = CAPTAINS[id].region, s = { ...spec(regionId, 1000 + k * 37), difficulty: grade }, w = new World(s, generateLevel(s)); w.mem.huntTest = true;
  const ps = crew(who, k, 3).map((x) => w.addPlayer({ ...x, board: { hunt: id } })); friend(w, ps); for (let i = 0; i < 180; i++) w.step(); w.drain(); const h = w.mem.hunt; if (!h) return { phase: 'ohne', minutes: 0, done: '', downs: 0, stuck: 'keine Jagd', xp: 0 };
  w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); for (const t of w.state.interactables.filter((q) => q.kind === 'hunt_track')) InteractableHandlers.get('hunt_track').use(w, t, ps[0]!);
  const all: Row = { phase: 'victory', minutes: 0, done: '', downs: 0, xp: 0 }; for (const roomId of [h.camp, h.hide]) {
    const r = w.map.rooms.find((q) => q.id === roomId)!, was = w.state.run.hunt!.step; w.heroes.forEach((p, i) => { put(w, p, r.x + i - 1.5, r.z + 3); p.hp = p.stats.maxHp; });
    const o = watch(w, ps, 7, () => { for (const p of ps) drive(w, p, { seed: p.id }); }, () => w.state.run.hunt!.step !== was && !w.mem.fights.some((f: { roomId: number; done: boolean }) => f.roomId === roomId && !f.done)); all.minutes = +(all.minutes + o.minutes).toFixed(1); all.downs += o.downs; all.done += `${o.phase === 'victory' ? '1' : '0'}`; all.xp = o.xp; all.hurt = Math.max(all.hurt ?? 0, o.hurt ?? 0); if (o.phase !== 'victory') { all.phase = o.phase; break; }
  } return all;
}
/** Die Regel des Ortes: Wer im Dunkeln an einer Lampe oder im dichten Rauch an einem Blasebalg steht, benutzt sie. Allein tut es sonst der Begleiter. */
function useRule(w: World, p: Actor) {
  const id = w.mem.door?.id; if ((id !== 'archive' && id !== 'kiln') || !w.isAlive(p) || (id === 'archive' && lamps(w).some((i) => i.state === 1)) || (id === 'kiln' && currentOrder(w)?.kind !== 'hold')) return;
  const it = w.state.interactables.find((i) => i.data.door === id && i.state === 0 && (i.kind === 'firebowl' || i.kind === 'lever') && dist(i.x, i.z, p.x, p.z) < 2); if (!it) return; const inp = w.inputs.get(p.id)!; inp.mx = inp.mz = 0; inp.buttons = BTN.interact;
}
/** Der Kampf hinter einer vereisten Tür */
function door(id: DoorId, who: ClassId[], k: number): Row {
  const s = { ...spec(DOORS[id].region, 1000 + k * 37), difficulty: grade }, map = withDoor(bareLevel(s), id), room = annexOf(map); if (!room) return { phase: 'ohne', minutes: 0, done: '', downs: 0, stuck: 'keine Tür', xp: 0 };
  const w = new World(s, map); w.mem.spawned = Object.fromEntries(map.rooms.map((r) => [r.id, true])); const ps = crew(who, k, 2).map((x) => w.addPlayer({ ...x, story: [...(x.story ?? []), 'boss_frost_nurse'] })); friend(w, ps);
  const gate = w.state.interactables.find((i) => i.kind === 'ice_door' && !i.data.exit)!; for (const p of ps) put(w, p, gate.x + Math.sin(gate.rot) * 1.6, gate.z + Math.cos(gate.rot) * 1.6); w.drain(); use(w, gate, ps[0]!); const d = w.drain().find((e) => e.type === 'dialog'); if (d?.type === 'dialog') w.command(ps[0]!.id, { cmd: 'dialog', dialogId: d.dialog.id, option: 'enter' });
  return watch(w, ps, 9, () => { for (const p of ps) { drive(w, p, { seed: p.id }); useRule(w, p); } }, () => !!w.mem.door?.won);
}
function chain(home: number, who: ClassId[], k: number): Row { let hurt = 0; const r = climb({ setups: crew(who, k, 5), companion: mateOf(who[0]!), home, seed: 1000 + k * 37, maxMin: 40, watch: (w, ev) => { hurt += pain(w, ev); } }); return { phase: r.height >= home ? 'victory' : r.phase, minutes: r.minutes, done: String(r.height), downs: r.downs, stuck: r.stuck, xp: 0, hurt: hurt / who.length / Math.max(0.1, r.minutes) }; }

type Job = [string, (who: ClassId[], k: number) => Row]; const said = (w: World, flag: string) => storyOf(w, w.players[0]!.id).has(flag);
const JOBS: Record<string, Job[]> = {
  gebiet: REGIONS.map(([r, stage]): Job => [r, (who, k) => region(r, stage, who, k)]), kette: [10, 20].map((h): Job => [`bis${h}`, (who, k) => chain(h, who, k)]), morgen: EARLY_REGIONS.map((r): Job => [r, (who, k) => early(r, who, k)]),
  jagd: CAPTAIN_IDS.map((c): Job => [c, (who, k) => region(CAPTAINS[c].region, 3, who, k, { difficulty: grade, full: true }, { hunt: c }, (w) => !!w.state.run.hunted)]),
  tuer: DOOR_IDS.map((d): Job => [d, (who, k) => region(DOORS[d].region, 2, who, k, { difficulty: grade, full: true, door: { id: d } }, undefined, (w) => said(w, `door_${d}`))]),
  hauptmann: CAPTAIN_IDS.map((c): Job => [c, (who, k) => hunt(c, who, k)]), waerter: DOOR_IDS.map((d): Job => [d, (who, k) => door(d, who, k)]),
};
let job = 0;
for (let k = from; k < from + n; k++) for (const c of cases) for (const [id, play] of JOBS[c]!) {
  if (only && !only.includes(id)) continue; for (const size of sizes) {
    if (job++ % parts !== part - 1) continue; const who = party(size, k), c0 = Date.now(), r = play(who, k);
    console.log([c, id, size, k, id, Date.now() - c0, who.join('+'), r.phase, r.minutes, r.done, r.downs, who.length, (r.stuck ?? '').replace(/,/g, ';'), r.xp, (r.hurt ?? 0).toFixed(2)].join(','));
  }
}
