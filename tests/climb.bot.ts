/** Bot für die Kette hinauf: steigt, löst Bolzen, hält sich an Ringen fest und kehrt auf Wunsch am Rastplatz heim. */
import './helpers';
import type { ClassId } from '../src/contracts/ids';
import type { PlayerSetup, SimEvent } from '../src/contracts/sim';
import { CHAIN } from '../src/data/chain';
import { InteractableHandlers } from '../src/sim/registry';
import { World } from '../src/sim/World';
import { ringsOf } from '../src/sim/world/climb/pull';
import { angleTo, dist } from '../src/core/math';
import { hero, type BotOpts } from './ai.bot';
import { act } from './world.bot';
import { spec } from './helpers';

export interface Climb { w: World; height: number; minutes: number; phase: string; downs: number; stuck: string; /** Dauer je Glied in s */ pace: number[]; events: SimEvent[]; pulls: number; held: number; most: number; foes: string[][] }
export interface ClimbOpts { /** fertige Helden aus Spielständen, ersetzen Klasse, Level und Ausrüstung */ setups?: PlayerSetup[]; seed?: number; party?: ClassId[]; companion?: 'c_guardian' | 'c_healer' | null; /** Heimkehr ab dieser Höhe */ home?: number; gear?: number; level?: number; maxMin?: number; day?: string; burdens?: boolean; /** wählt am Rastplatz: Namen der Strecken → `way_<n>` */ pick?(names: string[]): string; /** hält sich fest */ hold?: boolean; /** Reaktion und Eigenheiten des Bots */ bot?: BotOpts; watch?(w: World, events: readonly SimEvent[]): void; /** steigt in dieser Welt weiter, etwa nach einem Umzug */ from?: { w: World; heroes: ReturnType<typeof hero>[] } }
export function climb(o: ClimbOpts = {}): Climb {
  const w = o.from?.w ?? new World({ ...spec('skychain', o.seed ?? 5), ...(o.day ? { climb: { day: o.day } } : {}) }), list = o.party ?? ['guardian'], heroes = o.from?.heroes ?? o.setups?.map((s) => w.addPlayer(structuredClone(s))) ?? list.map((c) => hero(w, c, o.level ?? CHAIN.level, o.gear ?? 1)), skip = new Set<number>(), out: Climb = { w, height: 0, minutes: 0, phase: '', downs: 0, stuck: '', pace: [], events: [], pulls: 0, held: 0, most: 0, foes: [] };
  if (!o.from && list.length === 1 && o.companion !== null) w.addCompanion(heroes[0]!.id, o.companion ?? (list[0] === 'guardian' ? 'c_healer' : 'c_guardian'), o.level ?? o.setups?.[0]!.level ?? CHAIN.level);
  w.mem.botClimbs = true; /* der Laufbot kehrt sonst am ersten Rastplatz heim */ let last = w.state.run.climb!.height, since = w.state.time, foes = new Set<string>();
  for (let i = 0; i < (o.maxMin ?? 30) * 3600 && w.state.run.phase === 'active'; i++) {
    const c = w.state.run.climb!;
    for (const h of heroes) {
      act(w, h, true, false, false, skip, o.bot); const inp = w.inputs.get(h.id)!;
      if (c.pull && (o.hold ?? true) && c.pull.at - w.state.time < 1.9 && w.isAlive(h)) { const r = ringsOf(w, w.mem.pullRoom).sort((a, b) => dist(a.x, a.z, h.x, h.z) - dist(b.x, b.z, h.x, h.z))[0]; if (r && dist(r.x, r.z, h.x, h.z) > 1.6) { const a = angleTo(h.x, h.z, r.x, r.z); inp.mx = Math.sin(a); inp.mz = Math.cos(a); inp.buttons = 0; } }
    }
    w.step(); const ev = w.drain(); for (const e of ev) {
      if (e.type === 'dialog') w.command(e.playerId, { cmd: 'dialog', dialogId: e.dialog.id, option: e.dialog.kind === 'boon' ? e.dialog.options[0]!.id : e.dialog.id.startsWith('burden') ? (o.burdens ? e.dialog.options[e.dialog.options.length - 1]!.id : o.pick ? o.pick(e.dialog.options.map((q) => q.label)) : 'way_0') : 'close' });
      if (e.type === 'downed' && heroes.some((h) => h.id === e.actorId)) out.downs++; if (e.type === 'fx' && e.fx === 'chain_yank') { out.pulls++; if (w.mem.pulled?.held) out.held++; } if (e.type === 'spawn') { const a = w.actor(e.actorId); if (a?.team === 'foes') foes.add(a.defId); }
    }
    out.events.push(...ev.filter((e) => e.type === 'bossIntro' || e.type === 'toast' || e.type === 'runEnd')); out.most = Math.max(out.most, w.state.run.enemiesLeft); o.watch?.(w, ev);
    if (c.height !== last) { out.pace.push(Math.round(w.state.time - since)); last = c.height; since = w.state.time; out.foes.push([...foes].sort()); foes = new Set(); }
    if (c.rest && o.home && c.height >= o.home) { for (const k of w.state.interactables) if (k.kind === 'chest' && k.state === 0 && heroes.some((h) => dist(h.x, h.z, k.x, k.z) < 14)) InteractableHandlers.get('chest').use(w, k, heroes[0]!); w.endRun(true); w.step(); break; } // erst die Truhe, dann heim
    if (w.state.time - since > 240) { out.stuck = `${w.state.run.objective} | Raum ${w.mem.climb.at} ${w.mem.climb.phase} ${w.mem.climb.task} | ${heroes.map((h) => `${h.x.toFixed(1)},${h.z.toFixed(1)}`).join(' ')} | Ziel ${JSON.stringify(w.state.run.goal)} | ${w.state.run.enemiesLeft} Gegner`; break; }
  }
  out.height = w.state.run.climb!.height; out.minutes = +(w.state.time / 60).toFixed(1); out.phase = w.state.run.phase; return out;
}
