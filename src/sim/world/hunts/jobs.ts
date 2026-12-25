/**
 * Aufträge vom Jagdbrett. Jeder ändert den ganzen Lauf für alle; belohnt wird, wer ihn trägt. Abgerechnet wird, wenn der Boss des Gebiets fällt oder die Jagd geschafft ist.
 * Haben zwei Spieler dieselbe Regel gewählt, gilt der strengere Auftrag für beide.
 */
import { exact } from '../../../core/exact';
import type { SoldierId } from '../../../contracts/ids';
import type { Actor, JobState, SimEvent } from '../../../contracts/sim';
import { HUNT_TIME, JOBS, huntNeed, jobById, jobFlag, jobPrice, type JobDef } from '../../../data/hunts/jobs';
import { pickOf } from '../../../data/hunts/quests';
import { HUNT, HUNTS_READY } from '../../../data/stages';
import { Rng, hash2 } from '../../../core/rng';
import { rollDrops } from '../../loot';
import { InteractableHandlers } from '../../registry';
import type { World } from '../../World';
import type { Carry } from '../carry';
import { dropResource, story, storyOf } from '../api';
import { fightIn, fightsOf, roomById, startFight } from '../encounters';
import { spotInside } from '../rescue';

const GATHER = 6, PATROL_EVERY = 75, ROOM_TIME = 40, ROOM_HEAL = 0.2;
interface Job { def: JobDef; s: JobState; /** eigener Merkzettel der Regel */ m: Record<string, any> }
const jobsOf = (w: World): Job[] => (w.mem.jobs ??= []);
const find = (w: World, rule: JobDef['rule']) => jobsOf(w).find((j) => j.def.rule === rule && j.s.state === 'open');
/** Was Kampf und Begegnungen beachten müssen: ein starker Gegner mehr je Kampf, keine Tränke. */
function impose(w: World) { w.mem.extraElites = find(w, 'elites') ? 1 : 0; w.mem.noPotions = !!find(w, 'dry'); }

export function initJobs(w: World) {
  if (!HUNTS_READY) return;
  for (const p of w.players) {
    const d = jobById(p.setup?.board?.job); if (!d || (d.region && d.region !== w.state.spec.regionId)) continue; const same = jobsOf(w).find((j) => j.def.rule === d.rule);
    if (!same) jobsOf(w).push({ def: d, s: { id: d.id, have: 0, need: need(w, d), state: 'open', by: [p.id], ...(d.rule === 'swift' ? { left: span(w, d) } : {}) }, m: {} });
    else { same.s.by.push(p.id); if (d.tier > same.def.tier) { same.def = d; same.s.id = d.id; same.s.need = need(w, d); if (d.rule === 'swift') same.s.left = span(w, d); } }
  }
  if (!jobsOf(w).length) return; resume(w); w.state.run.jobs = jobsOf(w).map((j) => j.s);
  impose(w); for (const j of jobsOf(w)) { for (const p of w.players) w.toast(p.id, `Auftrag: ${j.def.title}`, 'info'); if (j.s.state === 'open' && (j.def.rule === 'gather' || j.def.rule === 'pages')) scatter(w, j); }
}
/** Umzug der Mission (../carry): Stand je Regel abgeben und drüben wieder eintragen, sobald die Aufträge dort stehen */
const giveJobs = (w: World) => jobsOf(w).map((j) => ({ rule: j.def.rule, have: j.s.have, failed: j.s.state === 'failed', ...(j.s.left !== undefined ? { left: Math.round(j.s.left) } : null), taken: w.state.interactables.filter((i) => i.kind === 'hunt_find' && i.data.job === j.def.id && i.state === 2).map((i) => i.data.k as number) }));
export const jobCarry: Carry = {
  id: 'jobs', run: ['jobs'], mem: ['jobs', 'jobsBefore', 'extraElites', 'noPotions'],
  give: (w) => (w.state.run.jobs?.length ? { list: giveJobs(w) } : null), take(w, _a, raw) { if (Array.isArray(raw.list)) w.mem.jobsBefore = raw.list.slice(0, 8); },
};
function resume(w: World) {
  for (const r of (w.mem.jobsBefore ?? []) as unknown[]) {
    const o = (r && typeof r === 'object' ? r : {}) as Record<string, unknown>, j = jobsOf(w).find((x) => x.def.rule === o.rule); if (!j) continue;
    if (Number.isInteger(o.have)) j.s.have = Math.min(j.s.need, Math.max(0, o.have as number)); if (Array.isArray(o.taken)) j.m.taken = o.taken.slice(0, j.s.have); if (o.failed === true) j.s.state = 'failed'; if (j.s.left !== undefined && Number.isFinite(o.left)) j.s.left = Math.min(3600, Math.max(0, o.left as number));
  }
  w.mem.jobsBefore = undefined;
}
const onHunt = (w: World) => !!pickOf(w.state.spec.quest?.id);
/** Eine Jagd ist kürzer als ein ganzes Gebiet: weniger Gegner, dafür mehr Zeit für die Rätsel am Weg */
const need = (w: World, d: JobDef) => (d.rule === 'dry' || d.rule === 'swift' ? 1 : d.rule === 'standing' ? d.n + 1 : onHunt(w) ? huntNeed(d.rule, d.n) : d.n);
const span = (w: World, d: JobDef) => d.n + (onHunt(w) ? HUNT_TIME : 0);

/** Fundstücke liegen in Räumen am Weg, Seiten in Nebenräumen, wo sonst nur Neugierige hinkommen. */
function scatter(w: World, j: Job) {
  const ok = w.map.rooms.filter((r) => r.type !== 'start' && r.type !== 'boss' && r.type !== 'elite' && r.type !== 'secret' && !r.tags.includes('annex') && !(onHunt(w) && r.tags.some((t) => t === 'mark:1' || t === 'mark:2' || t === 'end')) /* in Lager und Versteck wäre es zu spät */), side = ok.filter((r) => r.type !== 'combat' && r.type !== 'path' && r.links.length < 3), pages = j.def.rule === 'pages', n = pages ? j.def.n : GATHER, taken = (j.m.taken ?? []) as number[];
  /* eigener Zufall: Nach einem Umzug liegt alles an denselben Orten */ const rng = new Rng(hash2(w.state.spec.seed, 0x6a0b + JOBS.indexOf(j.def)));
  const pool = rng.shuffle(pages && side.length ? [...side] : [...ok]); if (pages && pool.length < n) pool.push(...rng.shuffle(ok.filter((r) => !pool.includes(r)))); if (!pool.length) return;
  for (let k = 0; k < n; k++) { const r = pool[k % pool.length]!, a = rng.range(0, Math.PI * 2), p = spotInside(w, r.id, { x: r.x + exact.sin(a) * r.r * 0.6, z: r.z + exact.cos(a) * r.r * 0.6 }, 0.5) /* ohne Abstand zu den Helden: Beim Umzug stehen sie woanders */, gone = taken.includes(k); w.addInteractable({ kind: 'hunt_find', x: p.x, z: p.z, rot: a, radius: 0.8, state: gone ? 2 : 0, prompt: gone ? '' : pages ? 'Seite aufheben' : 'Einsammeln', hold: 0.4, roomId: r.id, data: { rule: j.def.rule, job: j.def.id, k } }); }
}
InteractableHandlers.add('hunt_find', {
  canUse: (w, i) => i.state === 0 && !fightIn(w, i.roomId),
  use(w, i) { const j = find(w, i.data.rule); if (!j || i.state) return; i.state = 2; i.prompt = ''; w.emit({ type: 'fx', fx: 'harvest', x: i.x, z: i.z, r: 1, element: 'arcane' }); add(w, j, 1); },
});

function add(w: World, j: Job, n: number) { j.s.have += n; if (counts(j) && j.s.have === j.s.need) for (const p of w.players) w.toast(p.id, `${j.def.title}: geschafft. Jetzt noch ${!onHunt(w) ? 'der Boss' : w.state.spec.quest!.kind === 'captain' ? 'der Hauptmann' : 'der Weg ans Ziel'}!`, 'good'); }
/** Regeln, bei denen Erreichen gut ist; bei den übrigen zählt `have` Fehler. */
const counts = (j: Job) => j.def.rule === 'gather' || j.def.rule === 'pages' || j.def.rule === 'elites' || j.def.rule === 'patrol';
function fail(w: World, j: Job, why: string) { if (j.s.state !== 'open') return; j.s.state = 'failed'; for (const p of w.players) w.toast(p.id, `${j.def.title}: ${why}`, 'bad'); for (const i of w.state.interactables) if (i.kind === 'hunt_find' && i.data.job === j.def.id) { i.state = 2; i.prompt = ''; } }
function settle(w: World, j: Job, x: number, z: number) {
  if (j.s.state !== 'open') return; if (counts(j) && j.s.have < j.s.need) return fail(w, j, j.def.rule === 'pages' ? 'Es fehlen noch Seiten.' : 'Das hat nicht ganz gereicht.');
  j.s.state = 'done'; const more = j.def.rule === 'gather' && j.s.have >= GATHER ? 1.5 : 1;
  for (const id of j.s.by) {
    // Jeder bekommt den Lohn des Auftrags, den er selbst trägt.
    const p = w.actor(id), d = jobById(p?.setup?.board?.job) ?? j.def; if (!p) continue; const k = (storyOf(w, id).has(jobFlag(d.id)) ? HUNT.again : 1) * more;
    for (const [res, n] of Object.entries(jobPrice(d))) dropResource(w, id, res as 'gold', n * k, x, z); story(w, id, jobFlag(d.id)); w.toast(id, `Auftrag erfüllt: ${d.title}`, 'epic');
  }
}

/** Trupp auf der Suche: erscheint im Raum des Vordersten, sobald dort Ruhe ist */
function patrol(w: World, j: Job, dt: number) {
  j.m.t = (j.m.t ?? PATROL_EVERY * 0.5) - dt; if (j.m.t > 0 || j.m.busy || w.mem.door || w.state.run.bossId || w.state.run.hunt?.step === 'chase' || w.state.run.hunted || fightsOf(w).some((f) => f.active && !f.done)) return;
  const p = w.players.filter((a) => w.isAlive(a)).map((a) => roomById(w, w.room(a.x, a.z))).find((r) => r && r.type !== 'start' && r.type !== 'boss' && r.type !== 'secret' && r.r >= 6 && !fightIn(w, r.id)); if (!p) return;
  const n = Math.min(6, 2 + w.players.length), l: SoldierId[] = w.rng.shuffle<SoldierId>(['sol_pike', 'sol_crossbow', 'sol_shield', 'war_hound', 'sol_hook', 'sol_drum']).slice(0, n); j.m.busy = true; const was = (w.mem.spawned as Record<number, boolean>)[p.id];
  for (const q of w.players) w.toast(q.id, 'Soldaten haben euch entdeckt!', 'bad');
  startFight(w, p.id, { kind: 'ambush', waves: [l.map((id) => ({ id }))], onDone: () => { j.m.busy = false; j.m.t = PATROL_EVERY; if (j.s.state === 'open') add(w, j, 1); } }); if (!was) delete (w.mem.spawned as Record<number, boolean>)[p.id]; // die Wache dieses Raums kommt trotzdem noch
}

const isHero = (a: Actor | null | undefined) => a?.kind === 'player';
/** Schlagfertige Fracht: Zwei Treffer im selben Augenblick sind ein Riss. */
const CRACK_GAP = 1.2;
function react(w: World, e: SimEvent) {
  for (const j of jobsOf(w)) {
    if (j.s.state !== 'open') continue; const r = j.def.rule;
    if (e.type === 'room' && e.what === 'cleared') {
      if (r === 'swift') j.s.left = (j.s.left ?? 0) + ROOM_TIME; else if (r === 'dry') for (const h of w.heroes) if (w.isAlive(h)) w.heal(null, h, h.stats.maxHp * ROOM_HEAL);
    } else if (e.type === 'downed' && isHero(w.actor(e.actorId))) {
      if (r === 'parcel') crack(w, j, 2); else if (r === 'standing') { j.s.have++; if (j.s.have >= j.s.need) fail(w, j, 'Es ist jemand zu Boden gegangen.'); }
    } else if (e.type === 'hit' && r === 'parcel' && e.heavy && !e.blocked && !e.dot && e.amount > 0 && isHero(w.actor(e.dstId)) && w.state.time > (j.m.next ?? 0)) { j.m.next = w.state.time + CRACK_GAP; crack(w, j, 1); }
    else if (e.type === 'death' && r === 'elites' && e.kind === 'enemy' && e.elite && !e.boss) { rollDrops(w, e.defId, e.x, e.z, 'elite'); add(w, j, 1); }
  }
}
function crack(w: World, j: Job, n: number) { j.s.have = Math.min(j.s.need, j.s.have + n); if (j.s.have >= j.s.need) return fail(w, j, 'Das Paket ist kaputt.'); if (j.s.need - j.s.have <= 2) for (const p of w.players) w.toast(p.id, `Das Paket hat Risse: ${j.s.have} von ${j.s.need}.`, 'bad'); }

export function updateJobs(w: World, dt: number) {
  const l = jobsOf(w); if (!l.length) return;
  if (w.mem.jobList !== w.events) { w.mem.jobList = w.events; w.mem.jobSeen = 0; } // drain() tauscht das Feld aus
  for (const end = w.events.length; w.mem.jobSeen < end; w.mem.jobSeen++) react(w, w.events[w.mem.jobSeen]!);
  for (const j of l) { if (j.s.state !== 'open') continue; if (j.def.rule === 'swift') { j.s.left = Math.max(0, (j.s.left ?? 0) - dt); if (!j.s.left) fail(w, j, 'Die Zeit ist um.'); } else if (j.def.rule === 'patrol') patrol(w, j, dt); }
  if ((w.mem.bossDown || w.state.run.hunted) && !w.mem.jobsPaid) { w.mem.jobsPaid = true; const b = (onHunt(w) ? w.players[0] : w.map.arena) ?? w.players[0] ?? w.map.spawn; for (const j of l) settle(w, j, b.x, b.z); impose(w); }
}
export { JOBS };
