/** Proben für Testzustände: Der Bot spielt, dazwischen wird gesichert, weitergespielt, wiederhergestellt und dasselbe noch einmal gespielt. */
import './helpers';
import type { GameCommand, PlayerInput } from '../src/contracts/sim';
import type { ClassId, RegionId } from '../src/contracts/ids';
import type { World } from '../src/sim/World';
import { diff, pathText } from '../src/editor/core/diff';
import { type SimSnap, putMap, putSim, simPlain, simSum, takeMap, takeSim } from '../src/editor/modules/states/game/sim';
import { NO_NAMES, pack, sum } from '../src/editor/modules/states/game/graph';
import { Recorder, replay } from '../src/editor/modules/states/game/trace';
import { MISSIONS, specOf } from './missions.rules';
import { playRun } from './world.bot';

type Did = { c: [number, GameCommand] } | { i: [number, PlayerInput][] };
export interface Probe { region?: RegionId; quest?: string; seed?: number; cls?: ClassId; /** Schritte zwischen zwei Proben */ every?: number; /** so weit wird verglichen */ n?: number; minutes?: number; /** auch in einer frischen Welt aus JSON laden */ fresh?: boolean }
export interface Found { probes: number; /** Proben mit offenen Abläufen, also mitten im Kampf */ loose: number; faults: string[] }
/** Der Bot merkt sich Dinge an den Figuren (`bot…`, `shadeTo`) und fragt das Wegenetz. Beides ist kein Teil der Regeln und fehlt beim zweiten Mal. */
const forget = (w: World) => { for (const a of w.state.actors) for (const k in a.mem) if (k.startsWith('bot') || (k === 'shadeTo' && a.kind === 'player')) delete a.mem[k]; };
export const mapSum = (w: World) => sum(pack(w.map, NO_NAMES, {}).packed);
const act = (w: World, l: Did[]) => { for (const d of l) if ('c' in d) w.command(...d.c); else { w.inputs.clear(); for (const [id, i] of d.i) w.inputs.set(id, { ...i }); w.step(); w.drain(); } };
const apart = (a: SimSnap, b: SimSnap) => { const see = (s: SimSnap) => { const p = simPlain(s); delete p.events; delete p.inputs; return p; }; return diff(see(a), see(b)).slice(0, 4).map((d) => `${pathText(d.path)}: ${JSON.stringify(d.from)?.slice(0, 60)} / ${JSON.stringify(d.to)?.slice(0, 60)}`); };

export function probe(o: Probe): Found {
  if (o.quest && !MISSIONS.some((x) => x.id === o.quest)) throw new Error(`Den Auftrag ${o.quest} gibt es nicht.`); const m = o.quest ? MISSIONS.find((x) => x.id === o.quest) : null, s = m ? specOf(m, o.seed ?? 101) : null, every = o.every ?? 900, n = o.n ?? 200, out: Found = { probes: 0, loose: 0, faults: [] }; let snap: SimSnap | null = null, did: Did[] = [], steps = 0, t = 0, seen: World | null = null, map = '', quiet = false, rec: Recorder | null = null, fresh: { w: World } | null = null;
  const bad = (what: string, l: string[] = []) => void out.faults.push(`${o.quest ?? o.region}, Schritt ${t}: ${what} ${l.join(' | ')}`);
  playRun({ region: s?.regionId ?? o.region!, seed: o.seed ?? 101, ...(s ? { quest: s.quest, ...(s.door ? { door: s.door } : {}) } : { explore: true }), cls: o.cls, level: (s?.quest.level ?? 38) + 2, boost: 1.4, maxMin: o.minutes ?? 4, watch: (w) => {
    if (seen !== w) {
      seen = w; map = mapSum(w); rec = new Recorder(w); const step = w.step.bind(w), command = w.command.bind(w);
      w.command = (id, c) => { if (quiet) return command(id, c); did.push({ c: [id, structuredClone(c)] }); rec!.command(id, c, () => command(id, c)); };
      w.step = (dt) => { if (quiet) return step(dt); forget(w); did.push({ i: [...w.inputs].map(([k, v]) => [k, { ...v }]) }); steps++; rec!.before(); step(dt); rec!.after(); };
    }
    t++; if (!snap) { if (t % every) return; forget(w); snap = takeSim(w); if (simSum(takeSim(w)) !== simSum(snap)) bad('Sichern verändert die Welt'); if (snap.loose.length) out.loose++; did = []; steps = 0;
      if (o.fresh) {
        const trace = rec!.copy; if (!trace) return bad('kein Mitschnitt'); const { live: _l, loose: _o, ...plain } = snap, file = JSON.parse(JSON.stringify({ map: takeMap(w), sim: plain, trace })) as { map: ReturnType<typeof takeMap>; sim: typeof plain; trace: typeof trace };
        const g = replay(putMap(file.map), file.sim, file.trace); let r = g.next(); while (!r.done) r = g.next(); const twin = r.value.world, missing = putSim(twin, file.sim); if (missing.length) bad('Abläufe fehlen', missing); if (simSum(takeSim(twin)) !== simSum(snap)) bad('aus der Datei geladen weicht ab', apart(snap, takeSim(twin))); fresh = { w: twin };
      } return; }
    if (steps < n) return; quiet = true; try {
      forget(w); const first = takeSim(w), l = did; const again = () => { putSim(w, snap!); if (simSum(takeSim(w)) !== simSum(snap!)) bad('Laden trifft den Stand nicht'); act(w, l); forget(w); return takeSim(w); };
      const second = again(), d = apart(first, second); if (d.length) bad('Weiterspielen weicht ab', d); const third = again(); if (simSum(second) !== simSum(third)) bad('Zweites Laden weicht ab', apart(second, third));
      if (fresh) { act(fresh.w, l); forget(fresh.w); const f = takeSim(fresh.w); if (simSum(f) !== simSum(third)) bad('Weiterspielen in der frischen Welt weicht ab', apart(third, f)); fresh = null; } out.probes++;
    } finally { quiet = false; rec!.touched(); snap = null; did = []; }
  } }); if (seen && mapSum(seen) !== map) bad('Der Lauf verändert seine Karte'); return out;
}
