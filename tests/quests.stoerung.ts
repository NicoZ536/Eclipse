/**
 * Störlauf: Der Bot spielt Aufträge, und währenddessen geschieht zufällig, was sonst nur selten im falschen Augenblick passiert: Helden und Begleiter stürzen, die Verbindung reißt ab, jemand geht, jemand kommt dazu.
 * Gesucht werden Abstürze der Welt und Aufträge ohne Ende, nicht die Härte: Steht niemand mehr, hilft der Lauf dem ersten wieder auf.
 * `REGION=sanctum SEEDS=1,2 PARTY=2 PART=1/2 npx vite-node tests/quests.stoerung.ts` — PARTY=1 spielt allein mit Begleiter. Gemeldet werden nur Funde, am Ende die Zahl der Läufe.
 */
import './helpers';
import { spec } from './helpers';
import { CLASS_IDS, EXPEDITION_REGIONS, type RegionId } from '../src/contracts/ids';
import type { Actor, QuestSpec } from '../src/contracts/sim';
import { CHAPTERS, questsOf } from '../src/data/chapters';
import { usePace } from '../src/data/pace';
import { Rng } from '../src/core/rng';
import { World } from '../src/sim/World';
import { knockDown, reviveActor } from '../src/sim/combat/downed';
import { InteractableHandlers, Regions } from '../src/sim/registry';
import { MISSIONS, specOf } from './missions.rules';
import { siteOf } from '../src/sim/world/gen/sites';
import { hero } from './ai.bot';
import { act, hearth, helm, huntWay } from './world.bot';

usePace(true); const env = process.env, [part, parts] = (env.PART ?? '1/1').split('/').map(Number) as [number, number], size = Number(env.PARTY ?? 1), want = env.QUEST?.split(','), errors = new Map<string, string>(); let job = 0, runs = 0, open = 0;
/** `FREI=1`: freie Expeditionen mit Ereignissen und einer Tür; sonst Aufträge und mit `JAGD=1` nur die Jagden */
interface Job { id: string; site: string; level: number; region: RegionId; seed: number; quest?: QuestSpec }
const seeds = (env.SEEDS ?? '1').split(',').map(Number), list: Job[] = [];
if (env.FREI) for (const region of EXPEDITION_REGIONS.filter((r) => r !== 'mistsea' /* die freie Seefahrt kennt nur playRun */)) for (const seed of seeds) list.push({ id: `frei_${region}`, site: region, level: Regions.get(region).level, region, seed: seed * 131 });
else if (env.JAGD) for (const m of MISSIONS.filter((q) => q.chapter === 'hunts' || q.id.startsWith('hunt_'))) for (const seed of seeds) { const q = specOf(m, seed * 131); list.push({ id: m.id, site: m.site.id, level: q.quest!.level, region: m.site.region, seed: q.seed, quest: q.quest! }); }
else for (const c of Object.values(CHAPTERS)) if (!env.REGION || env.REGION.split(',').includes(c.region)) for (const t of questsOf(c)) for (const seed of seeds) {
  const site = t.sites[seed % t.sites.length]!, level = c.stages.find((s) => s.story === t)?.level ?? (t === c.boss ? c.bossLevel : c.stages[1]!.level); list.push({ id: t.id, site, level, region: siteOf(site)!.region, seed: seed * 131, quest: { id: t.id, kind: t.kind, step: 'free', stage: 0, level, site, ...(t.foe ? { foe: t.foe } : {}) } });
}
/** Benutzt irgendetwas in der Nähe, woran der Laufbot vorbeigeht: Ereignisse, Händler, Rätsel. Heim geht es nur über den Bot. */
function meddle(w: World, rng: Rng) {
  const by = w.players.find((p) => w.isAlive(p) && !p.mem.absent); if (!by || w.players.some((p) => Object.values<{ playerId: number }>(w.mem.dialogs ?? {}).some((d) => d.playerId === p.id))) return;
  const near = w.state.interactables.filter((i) => i.prompt && !['exit_portal', 'boat', 'landing', 'tunnel', 'ice_door'].includes(i.kind) && Math.hypot(i.x - by.x, i.z - by.z) < 14), i = near.length ? rng.pick(near) : undefined, h = i && InteractableHandlers.find(i.kind); if (i && h && (h.canUse?.(w, i, by) ?? !!h.use)) h.use!(w, i, by);
}
for (const { id, site, level, region, seed, quest } of list) {
  if ((want && !want.includes(id)) || job++ % parts !== part - 1) continue; const rng = new Rng(seed * 7919 + job);
  const w = new World({ ...spec(region, seed), ...(quest ? { quest } : {}) }), skip = new Set<number>(), bowls = new Set<number>(); runs++;
  for (let i = 0; i < size; i++) hero(w, CLASS_IDS[(job + i) % 4]!, level + 4, 1.5); if (size === 1) w.addCompanion(w.players[0]!.id, 'c_healer', level); let next = 20, k = 0; const gone = new Map<Actor, number>();
  try {
    for (; k < 25 * 3600 && w.state.run.phase === 'active'; k++) {
      const T = w.state.time; for (const [a, until] of gone) if (T > until) { a.mem.absent = false; gone.delete(a); }
      if (T > next) { next = T + rng.range(4, 30); const a = rng.pick(w.heroes), roll = rng.next(); if (roll < 0.6) { if (!a.dead && !a.downed) knockDown(w, a); } else if (a.kind === 'player' && size > 1) { if (roll < 0.8) { a.mem.absent = true; gone.set(a, T + rng.range(2, 20)); } else if (roll < 0.9 && w.players.length > 1) w.playerLeft(a.id, 'c_healer'); else if (w.players.length < 4) w.join(structuredClone(w.players[0]!.setup!), w.players[0]!.id); } }
      if (w.players.every((p) => p.downed || p.dead || p.mem.absent) && !w.heroes.some((h) => h.kind === 'companion' && w.isAlive(h))) { const p = w.players[0]!; p.dead = false; p.downed = true; p.mem.absent = false; gone.delete(p); reviveActor(w, p, 0, 1); }
      const up = w.players.filter((p) => !p.mem.absent); huntWay(w, up); if (!helm(w, up)) for (const p of up) act(w, p, true, false, false, skip); up.forEach((p, i) => hearth(w, p, up.slice(0, i), bowls)); if (env.FREI && k % 90 === 0) meddle(w, rng); w.step();
      for (const e of w.drain()) if (e.type === 'dialog') w.command(e.playerId, { cmd: 'dialog', dialogId: e.dialog.id, option: e.dialog.kind === 'boon' ? e.dialog.options[0]!.id : env.FREI ? rng.pick(e.dialog.options.filter((o) => !o.disabled)).id : e.dialog.id.startsWith('door_') && !e.dialog.options[0]!.disabled ? 'enter' : 'close' });
    }
  } catch (e) { const at = (e as Error).stack!.split('\n').slice(1, 4).map((l) => l.trim().replace(/^at /, '').replace(/\/home.*?\/src/, 'src')).join(' < '), key = `${(e as Error).message} ${at}`; if (!errors.has(key)) { errors.set(key, id); console.log(`ABSTURZ ${id} ${site} Startwert ${seed}, ${Math.round(w.state.time)} s: ${key}`); } continue; }
  if (w.state.run.phase === 'active') { open++; const p = w.players[0]!; console.log(`OFFEN ${id} ${site} Startwert ${seed}: „${w.state.run.objective}“ ${w.state.run.quest?.done}/${w.state.run.quest?.need}, Held ${p.x.toFixed(1)}/${p.z.toFixed(1)}, Ziel ${JSON.stringify(w.state.run.goal)}`); }
}
console.log(`${runs} Läufe, ${errors.size} verschiedene Abstürze, ${open} ohne Ende`);
