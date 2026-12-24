/**
 * Misst die acht Etappen mit 1, 2, 3 und 4 Bots, mit zweimal und mit viermal derselben Klasse: ganze Läufe durch die neuen Gebiete, jede Jagd, jede Tür, den Aufstieg und den frühen Morgen.
 * Von Hand: `VITE_ETAPPEN=alle N=12 PART=1/4 CASE=gebiet,jagd ONLY=frostcrown SIZE=1,4,same npx vite-node tests/stages.groups.ts >> messung.csv`; danach `node tests/quests.groups.sum.mjs messung.csv [gebiet]`.
 * Dieselben Spalten wie quests.groups.ts. `LEVEL=2` verschiebt das Level der Helden gegenüber der Etappe, `GEAR=1.1` ihre Ausrüstung.
 */
import './helpers';
import { CAPTAIN_IDS, CLASS_IDS, DOOR_IDS, type CaptainId, type ClassId, type DoorId, type RegionId } from '../src/contracts/ids';
import { BTN, type Actor } from '../src/contracts/sim';
import { dist } from '../src/core/math';
import { currentOrder } from '../src/sim/ai/orders';
import { lamps } from '../src/sim/world/doors/archive';
import { CAPTAINS } from '../src/data/hunts/captains';
import { DOORS } from '../src/data/doors';
import { usePace } from '../src/data/pace';
import { EARLY_REGIONS, FROST, MIGHT } from '../src/data/stages';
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
// MIGHT=captain:1.4:1.5,undercity:1.1:1 probiert andere Gegnerwerte (Leben, Kraft), ohne die Tabelle zu ändern
for (const m of (process.env.MIGHT ?? '').split(',').filter(Boolean)) { const [id, hp, power] = m.split(':'), v = { hp: Number(hp), power: Number(power) }; if (id === 'captain' || id === 'warden') MIGHT[id] = v; else MIGHT.region[id as RegionId] = v; }
const list = (v: string | undefined, d: string[]) => v?.split(',') ?? d, n = Number(process.env.N ?? 4), from = Number(process.env.FROM ?? 0), [part, parts] = (process.env.PART ?? '1/1').split('/').map(Number) as [number, number], up = Number(process.env.LEVEL ?? 0), gear = Number(process.env.GEAR ?? 1);
const REGIONS: RegionId[] = ['frostcrown', 'lightsands', 'mistsea', 'undercity', 'morningland'], cases = list(process.env.CASE, ['gebiet', 'jagd', 'tuer', 'kette', 'morgen']), only = process.env.ONLY?.split(','), sizes = list(process.env.SIZE, ['1', '2', '3', '4', 'pair', 'same']);
/** Gruppe des k-ten Laufs: Jede Klasse kommt gleich oft vor */
const party = (size: string, k: number): ClassId[] => (size === 'same' ? Array.from({ length: 4 }, () => CLASS_IDS[k % 4]!) : size === 'pair' ? [CLASS_IDS[k % 4]!, CLASS_IDS[k % 4]!] : size === '3' ? CLASS_IDS.filter((_, i) => i !== k % 4) : size === '2' ? [CLASS_IDS[k % 4]!, CLASS_IDS[(k + 1 + (Math.floor(k / 4) % 3)) % 4]!] : size === '4' ? [0, 1, 2, 3].map((i) => CLASS_IDS[(i + k) % 4]!) : [CLASS_IDS[k % 4]!]);
interface Row { phase: string; minutes: number; done: string; downs: number; stuck?: string; xp: number }
/** Wer mit einem Lebenspunkt weniger als `level` ankommt, trägt trotzdem Ausrüstung seiner Stufe; über 30 steigt niemand */
const cap = (level: number) => Math.max(1, Math.min(30, level + up));
/** Mitstreiter wie im Laufbot: Der Wächter nimmt die Heilerin mit, die übrigen den Wächter */
const friend = (w: World, ps: Actor[], level: number) => { if (ps.length === 1) w.addCompanion(ps[0]!.id, ps[0]!.defId === 'guardian' ? 'c_healer' : 'c_guardian', level); };
const xpOf = (w: World, ps: Actor[]) => Math.round(ps.reduce((a, p) => a + w.lootOf(p.id).xp, 0) / ps.length);

function region(id: RegionId, who: ClassId[], k: number): Row {
  const r = playRun({ region: id, seed: 1000 + k * 37, party: who, level: cap(Regions.get(id).level), boost: gear, maxMin: 40, bot: { rules: true } }); return { phase: r.phase, minutes: r.minutes, done: `${r.rooms}@${r.bossAt}`, downs: r.downs, stuck: r.stuck, xp: Math.round(r.xps.reduce((a, b) => a + b, 0) / r.xps.length) };
}
function early(id: RegionId, who: ClassId[], k: number): Row {
  const level = cap(30), w = new World({ ...spec(id, 1000 + k * 37), early: true }), ps = who.map((c) => hero(w, c, level, gear)), skip = new Set<number>(); friend(w, ps, level); return watch(w, ps, 25, () => { for (const p of ps) act(w, p, true, false, false, skip); }, () => false);
}
/** Spielt, bis der Lauf endet oder `won` gilt. Dialoge beantwortet der Bot. */
function watch(w: World, ps: Actor[], maxMin: number, move: () => void, won: () => boolean): Row {
  let downs = 0, ok = false; const t0 = w.state.time; for (let i = 0; i < maxMin * 3600 && w.state.run.phase === 'active' && !(ok = won()); i++) {
    move(); w.step(); for (const e of w.drain()) { if (e.type === 'downed' && ps.some((p) => p.id === e.actorId)) downs++; if (e.type === 'dialog') w.command(e.playerId, { cmd: 'dialog', dialogId: e.dialog.id, option: e.dialog.kind === 'boon' ? e.dialog.options[0]!.id : 'close' }); }
  }
  return { phase: ok ? 'victory' : w.state.run.phase, minutes: +((w.state.time - t0) / 60).toFixed(1), done: '', downs, xp: xpOf(w, ps) };
}
const put = (w: World, p: Actor, x: number, z: number) => { const q = w.freeSpot(x, z, p.radius); p.x = p.px = q.x; p.z = p.pz = q.z; };
/** Lager und Versteck eines Hauptmanns; die übrige Karte schläft, alle drei Spuren sind gelesen */
function hunt(id: CaptainId, who: ClassId[], k: number): Row {
  const regionId = CAPTAINS[id].region, level = cap(FROST.level + 1), s = spec(regionId, 1000 + k * 37), w = new World(s, generateLevel(s)); w.mem.huntTest = true;
  const ps = who.map((c) => { const p = hero(w, c, level, gear); p.setup!.board = { hunt: id }; return p; }); friend(w, ps, level); for (let i = 0; i < 180; i++) w.step(); w.drain(); const h = w.mem.hunt; if (!h) return { phase: 'ohne', minutes: 0, done: '', downs: 0, stuck: 'keine Jagd', xp: 0 };
  w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); for (const t of w.state.interactables.filter((q) => q.kind === 'hunt_track')) InteractableHandlers.get('hunt_track').use(w, t, ps[0]!);
  const all: Row = { phase: 'victory', minutes: 0, done: '', downs: 0, xp: 0 }; for (const roomId of [h.camp, h.hide]) {
    const r = w.map.rooms.find((q) => q.id === roomId)!, was = w.state.run.hunt!.step; w.heroes.forEach((p, i) => { put(w, p, r.x + i - 1.5, r.z + 3); p.hp = p.stats.maxHp; });
    const o = watch(w, ps, 7, () => { for (const p of ps) drive(w, p, { seed: p.id }); }, () => w.state.run.hunt!.step !== was && !w.mem.fights.some((f: { roomId: number; done: boolean }) => f.roomId === roomId && !f.done)); all.minutes = +(all.minutes + o.minutes).toFixed(1); all.downs += o.downs; all.done += `${o.phase === 'victory' ? '1' : '0'}`; all.xp = o.xp; if (o.phase !== 'victory') { all.phase = o.phase; break; }
  } return all;
}
/** Die Regel des Ortes: Wer im Dunkeln an einer Lampe oder im dichten Rauch an einem Blasebalg steht, benutzt sie. Allein tut es sonst der Begleiter. */
function useRule(w: World, p: Actor) {
  const id = w.mem.door?.id; if ((id !== 'archive' && id !== 'kiln') || !w.isAlive(p) || (id === 'archive' && lamps(w).some((i) => i.state === 1)) || (id === 'kiln' && currentOrder(w)?.kind !== 'hold')) return;
  const it = w.state.interactables.find((i) => i.data.door === id && i.state === 0 && (i.kind === 'firebowl' || i.kind === 'lever') && dist(i.x, i.z, p.x, p.z) < 2); if (!it) return; const inp = w.inputs.get(p.id)!; inp.mx = inp.mz = 0; inp.buttons = BTN.interact;
}
/** Der Kampf hinter einer vereisten Tür */
function door(id: DoorId, who: ClassId[], k: number): Row {
  const level = cap(FROST.level + 1), s = spec(DOORS[id].region, 1000 + k * 37), map = withDoor(bareLevel(s), id), room = annexOf(map); if (!room) return { phase: 'ohne', minutes: 0, done: '', downs: 0, stuck: 'keine Tür', xp: 0 };
  const w = new World(s, map); w.mem.spawned = Object.fromEntries(map.rooms.map((r) => [r.id, true])); const ps = who.map((c) => { const p = hero(w, c, level, gear); p.setup!.story = [...(p.setup!.story ?? []), 'boss_frost_nurse']; return p; }); friend(w, ps, level);
  const gate = w.state.interactables.find((i) => i.kind === 'ice_door' && !i.data.exit)!; for (const p of ps) put(w, p, gate.x + Math.sin(gate.rot) * 1.6, gate.z + Math.cos(gate.rot) * 1.6); w.drain(); use(w, gate, ps[0]!); const d = w.drain().find((e) => e.type === 'dialog'); if (d?.type === 'dialog') w.command(ps[0]!.id, { cmd: 'dialog', dialogId: d.dialog.id, option: 'enter' });
  return watch(w, ps, 9, () => { for (const p of ps) { drive(w, p, { seed: p.id }); useRule(w, p); } }, () => !!w.mem.door?.won);
}
function chain(home: number, who: ClassId[], k: number): Row { const r = climb({ party: who, home, seed: 1000 + k * 37, gear, level: cap(30), maxMin: 40 }); return { phase: r.height >= home ? 'victory' : r.phase, minutes: r.minutes, done: String(r.height), downs: r.downs, stuck: r.stuck, xp: 0 }; }

const JOBS: Record<string, [string, (who: ClassId[], k: number) => Row][]> = {
  gebiet: REGIONS.map((r) => [r, (who, k) => region(r, who, k)]), jagd: CAPTAIN_IDS.map((c) => [c, (who, k) => hunt(c, who, k)]), tuer: DOOR_IDS.map((d) => [d, (who, k) => door(d, who, k)]),
  kette: [10, 20].map((h) => [`bis${h}`, (who, k) => chain(h, who, k)]), morgen: EARLY_REGIONS.map((r) => [r, (who, k) => early(r, who, k)]),
};
let job = 0;
for (let k = from; k < from + n; k++) for (const c of cases) for (const [id, play] of JOBS[c]!) {
  if (only && !only.includes(id)) continue; for (const size of sizes) {
    if (job++ % parts !== part - 1) continue; const who = party(size, k), c0 = Date.now(), r = play(who, k);
    console.log([c, id, size, k, id, Date.now() - c0, who.join('+'), r.phase, r.minutes, r.done, r.downs, who.length, (r.stuck ?? '').replace(/,/g, ';'), r.xp].join(','));
  }
}
