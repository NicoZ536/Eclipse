/** Lässt die Musik (reine Logik) einen ganzen Lauf der echten Simulation miterleben und schreibt mit, was sie wann tut. */
import { readFileSync } from 'node:fs';
import '../src/sim/content';
import type { GameSession } from '../src/contracts/app';
import type { BossId } from '../src/contracts/ids';
import { PIECES } from '../src/audio/manifest';
import { gridOf, type Unit } from '../src/audio/raster';
import { RoomMap } from '../src/audio/rooms';
import { Score, type ScoreState, type State } from '../src/audio/score';
import { Sensing, isFight } from '../src/audio/senses';
import type { Accent } from '../src/audio/accents';
import { playRun } from './world.bot';

export interface Change { /** Entscheidung */ t: number; /** Wirkung */ at: number; from: State; to: State }
export interface Heard { changes: Change[]; accents: (Accent & { asked: number })[]; /** Treffer, die Kampfmusik verlangen: Gegner in Hörweite, noch keine Kampfmusik */ calls: number[]; hits: number; /** Zeit je Zustand in s */ time: Partial<Record<State, number>>; bar: number; phase: string; rooms: { t: number; what: string }[]; bosses: { t: number; what: string }[]; sections: { t: number; section: number; jump: number; dip: boolean }[]; seconds: number; /** Rechenzeit je Bild in ms */ ms: number }
const measured = JSON.parse(readFileSync(new URL('../tools/audio/messwerte.json', import.meta.url), 'utf8')) as Record<string, number[]>;
/** Dauer eines Akzents in s */ export const lengthOf = (name: string) => measured[`music/${name}.mp3`]![0]!;
/** Uhr eines endlos laufenden Stücks: rechnet Marken unabhängig von track.ts nach */
class Reel {
  t0 = 0; piece = ''; section = 0; at(now: number) { const l = PIECES[this.piece]!.loops[this.section]!, first = l[1] / 48000, t = now - this.t0; return t < first ? t : l[0] / 48000 + ((t - first) % ((l[1] - l[0]) / 48000)); }
  mark = (now: number) => (unit: Unit, lead: number) => { const p = PIECES[this.piece]; if (!p?.loops.length) return null; const from = now + lead, l = p.loops[this.section]!, list = gridOf(p)[unit], pos = this.at(from); let best = Infinity; for (const m of list) { const s = m / 48000; if (s >= pos - 1e-6 && s < l[1] / 48000) best = Math.min(best, from + s - pos); else if (s >= l[0] / 48000) best = Math.min(best, from + l[1] / 48000 - pos + s - l[0] / 48000); } return best; };
}
export function listen(o: Parameters<typeof playRun>[0], fps = 60): Heard {
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, score = new Score(rnd, lengthOf), senses = new Sensing(), reel = new Reel(), out: Heard = { changes: [], accents: [], calls: [], hits: 0, time: {}, bar: 2, phase: '', rooms: [], bosses: [], sections: [], seconds: 0, ms: 0 };
  let rooms: RoomMap | null = null, g: GameSession | null = null, last: ScoreState | null = null, level = 0, spent = 0, frames = 0, tick = 0, hit = false;
  const r = playRun({ ...o, watch: (w, me, events) => {
    g ??= { localId: me.id, state: w.state, map: w.map } as unknown as GameSession; rooms ??= new RoomMap(w.map); const now = 10 + w.state.time;
    for (const e of events) { score.handle(e, g, now); if (e.type === 'hit' && isFight(e, w.state.actors)) { out.hits++; hit = true; } if (e.type === 'room') out.rooms.push({ t: now, what: e.what }); if (e.type === 'bossIntro' || e.type === 'bossPhase' || e.type === 'bossDown') out.bosses.push({ t: now, what: e.type }); }
    if (tick++ % (60 / fps)) return; const from = performance.now(); if (level && me.level > level) score.levelUp(w.state.spec.regionId, now); level = me.level; if (tick % 15 === 1) rooms.update(me.x, me.z);
    const s = senses.read(g, me, rooms.room); if (hit && s.foe <= 22 && last && !/fight|high|boss|after|end/.test(last.state)) out.calls.push(now); hit = false; const b = w.state.run.bossId ? w.state.actors.find((a) => a.id === w.state.run.bossId && !a.dead) : undefined, mark = reel.piece ? reel.mark(now) : undefined, piece = PIECES[w.state.spec.regionId]!, bar = gridOf(PIECES[reel.piece || w.state.spec.regionId]!).barTime; out.bar = Math.max(out.bar, gridOf(piece).barTime);
    const n = score.update({ screen: 'game', region: w.state.spec.regionId, phase: w.state.run.phase, boss: b?.boss ? { id: b.boss.id as BossId, phase: b.boss.phase } : null, danger: w.state.mood.danger, now, ended: false, ...s, secrets: w.state.run.secrets, mark, bar, once: piece.loops[0]![1] / 48000, ready: () => true }), a = score.take(now, mark);
    spent += performance.now() - from; frames++; if (a) out.accents.push({ ...a, asked: now });
    if (n.piece && PIECES[n.piece]?.loops.length && n.piece !== reel.piece && n.start !== Infinity) { reel.piece = n.piece; reel.section = n.section; reel.t0 = Math.max(now, n.start) - (n.section ? PIECES[n.piece]!.loops[n.section]![0] / 48000 : 0); }
    if (last?.state === 'boss' && n.state === 'boss' && n.section !== last.section) { out.sections.push({ t: now, section: n.section, jump: n.jump, dip: n.dip }); reel.section = n.section; reel.t0 = n.jump - PIECES[n.piece]!.loops[n.section]![0] / 48000; }
    if (last && n.state !== last.state) out.changes.push({ t: now, at: Math.max(n.at || now, now), from: last.state, to: n.state }); out.time[n.state] = (out.time[n.state] ?? 0) + 1 / fps; last = { ...n };
  } });
  out.phase = `${r.phase} ${r.stuck}`; out.seconds = r.w.state.time; out.ms = spent / frames; return out;
}
