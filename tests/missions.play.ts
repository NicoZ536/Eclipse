/**
 * Spielzeit je Auftrag: Der Bot spielt jeden mit der Übung eines durchschnittlichen Spielers und rechnet auf Menschenzeit um (tests/human.ts).
 * `SEEDS=1,2 PART=1/4 OUT=teil1.json npx vite-node tests/missions.play.ts`; `REGION=woods` (Ort), `QUEST=ash_sled`, `OWN=1` nur mit eigenem Abschnitt.
 * `KIT=stand` spielt mit der Ausrüstung aus `stand-<klasse>-<kapitel>.json` (tests/quests.career.ts mit `SAVE=stand-<klasse>`), sonst mit Grundausrüstung; `CLS=guardian,shade` wählt die Klassen dazu.
 * `SUM=teil1.json,teil2.json MD=tabelle.md` fasst zusammen. Leer: längste gelaufene Strecke ohne Gegner, Fund, Ereignis oder Fortschritt, samt Umwegen des Bots; Last: längster Tragweg einer Last.
 */
import './helpers';
import { readFileSync, writeFileSync } from 'node:fs';
import { CLASS_IDS, type ClassId, type RegionId } from '../src/contracts/ids';
import { usePace } from '../src/data/pace';
import type { newProfile } from '../src/meta/profile';
import { buildSetup } from '../src/meta/setup';
import { humanMinutes, NORMAL } from './human';
import { CARRY, MISSIONS, specOf, type Rank } from './missions.rules';
import { playRun } from './world.bot';

/** Regel 8 in Minuten; der Vertrag nennt für Bosse keine eigene Zahl, dort gilt die der Geschichte */
const TIME: Record<Rank, [number, number]> = { free: [6, 9], story: [8, 12], boss: [8, 12] };
/** Auf der Karte misst sich Leerlauf etwas länger als im Grundriss: Der Bot weicht Hindernissen aus. */ const EMPTY = 50;
interface Row { id: string; region: string; kind: string; rank: Rank; own: boolean; seed: number; cls: string; phase: string; bot: number; human: number; walk: number; empty: number; carry: number; downs: number; stuck: string }
const env = process.env, list = (v?: string) => v?.split(',');
const classes = (list(env.CLS) ?? CLASS_IDS) as ClassId[];
if (env.SUM) sum(list(env.SUM)!.flatMap((f) => JSON.parse(readFileSync(f, 'utf8')) as Row[])); else play();

/** Held aus einem Spielstand zu Beginn dieses Kapitels, auf dem Level der gemessenen Laufbahnen */
function kit(cls: ClassId, chapter: RegionId, level: number) { const p = JSON.parse(readFileSync(`${env.KIT}-${cls}-${chapter}.json`, 'utf8')) as ReturnType<typeof newProfile>, c = p.characters[0]!; c.level = Math.max(c.level, level); return buildSetup(p, c); }

function play() {
  usePace(true); const [part, parts] = (env.PART ?? '1/1').split('/').map(Number) as [number, number], rows: Row[] = []; let job = 0;
  for (const seed of (env.SEEDS ?? '1,2').split(',').map(Number)) for (const [k, m] of MISSIONS.entries()) {
    if ((env.REGION && !list(env.REGION)!.includes(m.site.region)) || (env.QUEST && !list(env.QUEST)!.includes(m.id)) || (env.OWN && !m.own)) continue; if (job++ % parts !== part - 1) continue;
    const s = specOf(m, seed * 101), cls = classes[(k + seed) % classes.length]!, load = new Map<number, number>(); let walk = 0, idle = 0, empty = 0, carry = 0, x = NaN, z = NaN, done = 0;
    const r = playRun({ region: m.site.region, seed: s.seed, cls, companion: cls === 'guardian' ? 'c_healer' : 'c_guardian', level: m.level + 3 /* wie in den gemessenen Laufbahnen, siehe chapters.play.ts */, boost: Number(env.BOOST ?? 1), ...(env.KIT ? { setups: [kit(cls, m.chapter === 'hunts' ? 'frostcrown' : m.site.region, m.level + 1)] } : {}), bot: NORMAL, maxMin: 25, quest: s.quest, watch: (w, me, events) => {
      const step = Number.isNaN(x) ? 0 : Math.hypot(me.x - x, me.z - z), q = w.state.run.quest!; x = me.x; z = me.z; if (step > 3) { idle = 0; return; } walk += step; idle += step;
      if (q.done !== done || events.some((e) => e.type === 'hit' || e.type === 'boon' || e.type === 'pickup' || e.type === 'interact' || e.type === 'toast' /* Rast, Fundstück, Schalter, Meldung eines Ablaufs */ || (e.type === 'room' && e.what === 'cleared')) || w.nearest(me.x, me.z, 18, (a) => a.team === 'foes' && !!a.mem.alert)) { done = q.done; empty = Math.max(empty, idle); idle = 0; }
      const held = q.carrier === me.id ? w.state.interactables.find((i) => i.kind === 'quest' && i.data.by === me.id) : undefined; if (held) { const d = (load.get(held.id) ?? 0) + step; load.set(held.id, d); carry = Math.max(carry, d); }
    } }), h = humanMinutes(r);
    const row: Row = { id: m.id, region: m.site.region, kind: m.text.kind, rank: m.rank, own: !!m.own, seed, cls, phase: r.phase, bot: r.minutes, human: +h.min.toFixed(1), walk: Math.round(walk), empty: Math.round(Math.max(empty, idle)), carry: Math.round(carry), downs: r.downs, stuck: r.stuck };
    rows.push(row); console.log(Object.values(row).join(' | ')); if (env.OUT) writeFileSync(env.OUT, JSON.stringify(rows));
  }
}
function sum(rows: Row[]) {
  const mean = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0), out = ['| Auftrag | Ort | Art | Mensch (min) | Ziel | Bot (min) | Weg (m) | Leer (m) | Last (m) | Stürze | Siege | Auffällig |', '|---|---|---|---|---|---|---|---|---|---|---|---|'];
  for (const m of [...MISSIONS].sort((a, b) => a.site.region.localeCompare(b.site.region))) {
    const l = rows.filter((r) => r.id === m.id); if (!l.length) continue; const won = l.filter((r) => r.phase === 'victory'), time = mean(won.map((r) => r.human)), [lo, hi] = TIME[m.rank], empty = Math.max(...l.map((r) => r.empty)), carry = Math.max(...l.map((r) => r.carry)), odd: string[] = [];
    if (won.length && time < lo) odd.push('zu kurz'); if (time > hi) odd.push('zu lang'); if (empty > EMPTY) odd.push('Leerlauf'); if (carry > CARRY) odd.push('Tragweg'); if (l.some((r) => r.stuck)) odd.push('hängt fest'); if (won.length < l.length) odd.push(`${l.length - won.length}× verloren`);
    out.push(`| ${m.id}${l[0]!.own ? '' : ' (alt)'} | ${l[0]!.region} | ${m.text.kind} | ${won.length ? time.toFixed(1) : '–'} | ${lo}–${hi} | ${mean(won.map((r) => r.bot)).toFixed(1)} | ${Math.round(mean(l.map((r) => r.walk)))} | ${empty} | ${m.text.kind === 'salvage' ? carry : '–'} | ${mean(l.map((r) => r.downs)).toFixed(1)} | ${won.length}/${l.length} | ${odd.join(', ')} |`);
  }
  const text = `${out.join('\n')}\n`; if (env.MD) writeFileSync(env.MD, text); console.log(text);
}
