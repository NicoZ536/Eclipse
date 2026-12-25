/** Kurze Zeilen zu Jagd und Aufträgen. Reine Funktion. */
import type { RunState } from '../../contracts/sim';
import { burdenOf } from '../../data/chain';
import { routeOf } from '../../data/climb';
import { CAPTAINS } from '../../data/hunts/captains';
import { huntOnly } from '../../sim/world/quiet';
import { earlyLine } from '../../sim/world/early';
import { jobById } from '../../data/hunts/jobs';

export interface BoardLine { text: string; tone: 'open' | 'done' | 'failed' }
const time = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export function boardLines(run: Pick<RunState, 'phase' | 'hunt' | 'jobs' | 'climb' | 'early' | 'time'> & Partial<Pick<RunState, 'hunted' | 'bossDown' | 'quest'>>): BoardLine[] {
  if (run.phase !== 'active') return []; const out: BoardLine[] = [], h = run.hunt, c = run.climb;
  if (c) { out.push({ tone: 'open', text: `${c.height} ${c.height === 1 ? 'Glied' : 'Glieder'} hoch${c.day ? ', Kette des Tages' : ''}` }); if (c.route) out.push({ tone: 'open', text: `Strecke: ${routeOf(c.route).name}` }); if (c.burdens.length) out.push({ tone: 'open', text: `${c.burdens.length === 1 ? 'Last' : 'Lasten'}: ${c.burdens.map((b) => burdenOf(b).name).join(', ')}` }); }
  if (h && !run.quest /* der Auftrag nennt die Jagd schon selbst */) { const name = CAPTAINS[h.id].name.split(',')[0]!; out.push({ tone: h.step === 'done' ? 'done' : 'open', text: h.step === 'tracks' ? `${name}: Spur ${h.read + 1} von 2 suchen` : h.step === 'camp' ? `${name}: Lager stürmen` : h.step === 'chase' ? `${name}: hinterher!` : `${name}: Kettenglied geholt${huntOnly({ hunted: run.hunted, bossDown: !!run.bossDown, quest: run.quest }) ? ', Heimweg offen' : ''}` }); }
  for (const j of run.jobs ?? []) {
    const d = jobById(j.id); if (!d) continue; const r = d.rule, n = r === 'swift' ? time(j.left ?? 0) : r === 'dry' ? 'keine Tränke' : r === 'standing' ? (j.need - j.have > 1 ? 'einmal fallen erlaubt' : 'keiner darf fallen') : r === 'parcel' ? (j.have ? `${j.have} von ${j.need} Rissen` : 'noch heil') : `${Math.min(j.have, r === 'gather' ? 6 : j.need)} von ${j.need}`;
    out.push({ tone: j.state, text: j.state === 'failed' ? `${d.title}: nicht geschafft` : j.state === 'done' ? `${d.title}: erfüllt` : `${d.title}: ${n}` });
  }
  const dawn = earlyLine(run); if (dawn) out.push(dawn); return out;
}
