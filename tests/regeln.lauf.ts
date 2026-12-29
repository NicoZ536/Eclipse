/**
 * Fehlersuche Regeln (docs/befunde/fehler-regeln.md): jeder Auftrag mit jeder Klasse und zu viert, viele Startwerte. Eine Zeile JSON je Lauf.
 * `SEEDS=1-6 WHO=guardian,arcanist,shade,soulcaller,four PART=1/2 OUT=lauf.jsonl npx vite-node tests/regeln.lauf.ts`; `QUEST=ash_links`, `REGION=woods` (Ort), `CHAPTER=doors` wählen aus, `MATE=c_guardian` den Begleiter; `HOME1=1` geht in der Dunklen Stunde nach dem ersten Riss heim.
 * Vorhandene Zeilen in `OUT` werden nicht noch einmal gespielt. `SUM=a.jsonl,b.jsonl` fasst zusammen.
 * Neben Sieg und Zeit: `stuck` Bot hängt; `foes` Gegner, die trotz Ziel lange nicht von der Stelle kommen; `aim` Sekunden ohne Pfeil oder mit Pfeil auf Unerreichbares; `blank` Sekunden ohne Auftragszeile; `by` wer die Helden zu Fall brachte.
 */
import './helpers';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { CLASS_IDS, type ClassId } from '../src/contracts/ids';
import type { Actor } from '../src/contracts/sim';
import { dist } from '../src/core/math';
import { usePace } from '../src/data/pace';
import type { World } from '../src/sim/World';
import { humanMinutes, NORMAL } from './human';
import { MISSIONS, specOf } from './missions.rules';
import { playRun, way } from './world.bot';

export interface Line { id: string; who: string; seed: number; phase: string; bot: number; human: number; downs: number; deaths: number; stuck: string; foes: string[]; aim: string[]; blank: number; by: Record<string, number>; done: number; lines: string[]; tick: number; /** Lohn je Kopf: Erfahrung, Funde, Gold, übrige Vorräte */ xp?: number; items?: number; gold?: number; goods?: number }
const env = process.env, list = (v?: string) => v?.split(',').filter(Boolean);

/** Beobachtet einen Lauf und sammelt, was ein Spieler als Fehler sähe */
export function observer() {
  const still = new Map<number, { x: number; z: number; hp: number; t: number }>(), foes = new Set<string>(), aim = new Map<string, number>(), by: Record<string, number> = {}, lines: string[] = []; let blank = 0, gx = 0, gz = 0, turns: string[] = [], log: { t: number; who: string; id: number; p: number }[] = [];
  const watch = (w: World, _me: Actor, events: any[]) => {
    for (const e of events) {
      if (e.type === 'hit' && e.amount > 0) { const a = w.actor(e.dstId); if (a?.kind === 'player') { const s = w.actor(e.srcId); log.push({ t: w.state.time, id: a.id, who: s?.defId ?? `?${e.element}`, p: e.amount / a.stats.maxHp }); if (log.length > 400) log = log.slice(-200); } }
      if (e.type === 'downed' && w.actor(e.actorId)?.kind === 'player') { const sum: Record<string, number> = {}; for (const h of log) if (h.id === e.actorId && h.t > w.state.time - 6) sum[h.who] = (sum[h.who] ?? 0) + h.p; const top = Object.entries(sum).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '?'; by[top] = (by[top] ?? 0) + 1; }
    }
    const run = w.state.run; if (run.phase !== 'active' || w.state.tick % 60) return; const p = w.players.find((h) => w.isAlive(h)); if (!p) return;
    const line = run.objective.replace(/\d+ (s|%|m)\b/g, 'N $1'); if (!line) blank++; else if (!lines.includes(line)) lines.push(line);
    // Pfeil: immer da, solange der Auftrag läuft, und immer zu Fuß erreichbar
    const busy = !!w.nearest(p.x, p.z, 18, (a) => a.team === 'foes' && !!a.mem.alert), g = run.goal; let what = ''; if (!busy && !w.map.sea) { if (!g) what = `kein Pfeil bei „${run.objective}“`; else if (w.state.tick % 300 === 0 && !way(w, p, g, true)) what = `unerreichbar bei „${run.objective}“`; } if (what) aim.set(what, (aim.get(what) ?? 0) + 1);
    // Springt der Pfeil ohne Fortschritt zwischen denselben Stellen hin und her?
    const at = g && !busy ? `${line}|${Math.round(g.x)},${Math.round(g.z)}` : ''; if (at && at !== turns.at(-1) && Math.hypot(g!.x - gx, g!.z - gz) > 8 /* wandernde Schützlinge zählen nicht */) { gx = g!.x; gz = g!.z; if (turns.length && !turns[0]!.startsWith(`${line}|`)) turns = []; turns.push(at); if (turns.filter((o) => o === at).length === 4) aim.set(`Pfeil springt hin und her bei „${line}“`, 2); }
    for (const a of w.state.actors) {
      if (a.team !== 'foes' || a.dead || !a.mem.alert || a.boss || a.stats.moveSpeed <= 0) continue; const s = still.get(a.id), near = w.players.reduce((d, h) => (w.isAlive(h) ? Math.min(d, dist(a.x, a.z, h.x, h.z)) : d), Infinity);
      if (!s || dist(a.x, a.z, s.x, s.z) > 1 || a.hp !== s.hp || a.action || near < 3) { still.set(a.id, { x: a.x, z: a.z, hp: a.hp, t: w.state.time }); continue; }
      if (w.state.time - s.t > 25) foes.add(`${a.defId}@${a.x.toFixed(1)},${a.z.toFixed(1)} ${near.toFixed(0)}m ${a.mem.brain ?? ''}`);
    }
  };
  return { watch, foes, aim, by, lines, blank: () => blank };
}

function play() {
  usePace(true); const [part, parts] = (env.PART ?? '1/1').split('/').map(Number) as [number, number], [from, to = from] = (env.SEEDS ?? '1').split('-').map(Number) as [number, number], who = list(env.WHO) ?? [...CLASS_IDS, 'four'], out = env.OUT, had = new Set(out && existsSync(out) ? readFileSync(out, 'utf8').split('\n').filter(Boolean).map((l) => { const r = JSON.parse(l) as Line; return `${r.id}|${r.who}|${r.seed}`; }) : []); let job = 0;
  for (let seed = from; seed <= to; seed++) for (const m of MISSIONS) for (const cls of who) {
    if ((env.REGION && !list(env.REGION)!.includes(m.site.region)) || (env.CHAPTER && !list(env.CHAPTER)!.includes(m.chapter)) || (env.QUEST && !list(env.QUEST)!.includes(m.id))) continue; if (job++ % parts !== part - 1 || had.has(`${m.id}|${cls}|${seed}`)) continue;
    const s = specOf(m, seed * 101), o = observer(), party = cls === 'four'; let row: Line;
    try {
      const r = playRun({ region: m.site.region, seed: s.seed, ...(party ? { party: [...CLASS_IDS] } : { cls: cls as ClassId }), companion: (env.MATE as never) ?? (cls === 'guardian' || cls === 'shade' ? 'c_healer' : 'c_guardian'), level: m.level + Number(env.AHEAD ?? 3), boost: Number(env.BOOST ?? 1), bot: { ...(env.EXPERT ? {} : NORMAL), orbs: !env.NOORBS, home: !!env.HOME1, stages: m.chapter === 'hunts' }, maxMin: 25, quest: s.quest, watch: o.watch as never });
      row = { id: m.id, who: cls, seed, phase: r.phase, bot: r.minutes, human: +humanMinutes(r).min.toFixed(1), downs: r.downs, deaths: r.deaths, stuck: r.stuck, foes: [...o.foes], aim: [...o.aim].filter(([, n]) => n > 1).map(([t, n]) => `${n}× ${t}`), blank: o.blank(), by: o.by, done: r.w.state.run.quest?.done ?? 0, lines: seed === 1 && cls === 'guardian' ? o.lines : [], tick: +r.tick.toFixed(3), ...((l) => ({ xp: l.xp, items: l.items.length, gold: l.resources.gold ?? 0, goods: Object.entries(l.resources).reduce((n, [k, v]) => n + (k === 'gold' ? 0 : v ?? 0), 0) }))(r.w.lootOf(r.w.players[0]!.id)) };
    } catch (e) { row = { id: m.id, who: cls, seed, phase: 'FEHLER', bot: 0, human: 0, downs: 0, deaths: 0, stuck: String((e as Error).stack).slice(0, 400), foes: [], aim: [], blank: 0, by: {}, done: 0, lines: [], tick: 0 }; }
    if (out) appendFileSync(out, `${JSON.stringify(row)}\n`); else console.log(JSON.stringify(row));
  }
}
function sum(rows: Line[]) {
  const who = [...new Set(rows.map((r) => r.who))]; console.log(`| Auftrag | ${who.join(' | ')} | Bot | Mensch | Auffällig |\n|---|${who.map(() => '---|').join('')}---|---|---|`);
  for (const m of MISSIONS) { const l = rows.filter((r) => r.id === m.id); if (!l.length) continue; const won = l.filter((r) => r.phase === 'victory'), mean = (k: 'bot' | 'human') => (won.reduce((a, r) => a + r[k], 0) / (won.length || 1)).toFixed(1), odd: string[] = [];
    for (const r of l) { if (r.stuck || !['victory', 'failed'].includes(r.phase)) odd.push(`${r.who}/${r.seed} ${r.phase} ${r.stuck}`); for (const f of r.foes) odd.push(`${r.who}/${r.seed} Gegner ${f}`); for (const f of r.aim) odd.push(`${r.who}/${r.seed} ${f}`); if (r.blank) odd.push(`${r.who}/${r.seed} ${r.blank} s ohne Zeile`); }
    console.log(`| ${m.id} | ${who.map((c) => { const q = l.filter((r) => r.who === c); return `${q.filter((r) => r.phase === 'victory').length}/${q.length}`; }).join(' | ')} | ${mean('bot')} | ${mean('human')} | ${odd.slice(0, 6).join('; ')}${odd.length > 6 ? ` … (${odd.length})` : ''} |`); }
}
if (env.SUM) sum(list(env.SUM)!.flatMap((f) => readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l) as Line))); else play();
