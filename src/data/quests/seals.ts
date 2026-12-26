/**
 * Siegel brechen: drei abgesperrte Kämpfe in beliebiger Reihenfolge. Mit dem letzten Siegel öffnet sich ein Portal am anderen Ende, und der ganze Wald
 * setzt den Helden nach. Wer das Portal erreicht, hat es geschafft; kämpfen muss dabei niemand mehr.
 */
import { gathered } from '../../sim/world/together';
import type { MiniBossId } from '../../contracts/ids';
import type { MapRoom } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { giveXp, healOrb, startFight, type Spawn } from '../../sim/world/api';
import { inRoom } from '../../sim/world/encounters';
import { Regions } from '../../sim/registry';
import { aid, partyOf } from '../../sim/party';
import { addQuest, endRoom, finishQuest, markDone, markRooms, markThing, openExit, questOf, seekAim, textOf } from '../../sim/world/quests';
import { breather, crew } from './crew';
import { beatAt } from '../../sim/world/quests/beats';
import { putMark } from '../../sim/world/quests/mark';
import { banish, everyone, fx, stalk } from '../events/kit';

/** Abstand zwischen zwei Rudeln der Verfolger in Sekunden und wie viele höchstens zugleich jagen */
const PACK = 4.5, HUNTERS = 9;
/** Wer das nächste Siegel bewacht; # wird zu ersten, zweiten, dritten. So nennt die Auftragszeile in jeder Welle, wo man gerade kämpft. */
export const SEAL_OF: Record<string, string> = {
  woods_thorns: 'des # Dornensiegels', woods_roots: 'der # Wurzel',
  valtheris_seals: 'des # Torsiegels', valtheris_banners: 'des # Banners', valtheris_knights: 'der # Gruft', valtheris_court: 'des # Schuldbuchs',
  sanctum_bells: 'der # Glocke', sanctum_altars: 'des # Altars', sanctum_crystals: 'des # Kristalls', sanctum_organ: 'des # Blasebalgs',
  ash_links: 'des # Kettenglieds', ash_arsenal: 'des # Waffenständers', ash_vents: 'des # Schlots', ash_urns: 'der # Urne', ash_bricks: 'des # Ziegelofens',
  frost_pass: 'des # Schneewalls',
  cit_anchors: 'des # Bolzens', cit_crystals: 'des # Kristalls', cit_poison: 'des # Giftkrugs', cit_altars: 'des # Altars',
  doors_links: 'des # Haufens',
  cellar_crier: 'des # Aushangs', cellar_bats: 'der # Glocke', morning_looms: 'des # Webstuhls', morning_bells: 'der # Klingel',
  sands_marshal: 'der # Fahne', sands_chains: 'des # Kettenstücks', chain_frauke: 'des # Kettenschlosses',
  sea_bells: 'der # Glocke', sea_lures: 'der # Laterne',
};
const NTH = ['ersten', 'zweiten', 'dritten'];
addQuest('seals', {
  waves(w) { const q = questOf(w), of = SEAL_OF[q.id], n = NTH[q.done]; return of && n ? `Wächter ${of.replace('#', n)}` : null; },
  plan(marks) { for (const r of marks) r.lock = true; },
  place(s, m, n) { if (!m) return; putMark(s, { ...m, prompt: '' }, n); s.put('candles', -1.7, 0.7); s.put('candles', 1.7, 0.7); },
  setup() {},
  update(w, dt) {
    const q = questOf(w); if (q.complete) return;
    markRooms(w).forEach((r, n) => {
      const own = beatAt(w, n); if (own) { if (own.phase === 'done' && !q.marks[n]!.done) breakSeal(w, r, n); return; } // eigener Schutz: Mit dem Ablauf bricht das Siegel
      if (w.mem.spawned[r.id] || q.marks[n]!.done || !w.players.some((p) => w.isAlive(p) && inRoom(r, p, -2)) || !gathered(w, r)) return;
      const k = w.players.length > 3 ? 0.85 : 1 /* zu viert drängen sich in den verschlossenen Räumen zu viele */, chief = r.tags.find((t) => t.startsWith('mini:'))?.slice(5) as MiniBossId | undefined, waves: Spawn[][] = chief ? [crew(w, r.depth, 0.7 * k), [{ id: chief }]] : [crew(w, r.depth, 0.9 * k), crew(w, r.depth, 0.95 * k), ...(q.done ? [crew(w, r.depth, 0.8 * k, aid(w) < 0.9 ? 1 : partyOf(w).keyElites)] : [])];
      startFight(w, r.id, { kind: 'key', lock: true, waves, onWave: () => breather(w, r), onDone: () => breakSeal(w, r, n) });
    });
    if (w.mem.chase === undefined) return; const end = endRoom(w), hero = w.players.find((p) => w.isAlive(p) && inRoom(end, p, -2));
    if (hero) { const run = w.mem.chasers as number[] | undefined; banish(w, run ?? [], 'spirit'); everyone(w, (p) => giveXp(w, p.id, 60)); finishQuest(w, end, end.id); return; }
    if ((w.mem.chase -= dt) > 0) return; w.mem.chase = PACK; const list = (w.mem.chasers = ((w.mem.chasers ?? []) as number[]).filter((id) => { const a = w.actor(id); return !!a && !a.dead; })), pool = Regions.get(w.state.spec.regionId).enemies.slice(0, 2);
    for (const p of w.players) if (w.isAlive(p) && list.length < HUNTERS + w.players.length * 2) list.push(...stalk(w, p, w.rng.chance(0.4) ? 'shadeling' : w.rng.weighted(pool.map((e) => ({ w: e.w, v: e.id }))), w.players.length > 2 ? 1 : 2, 9));
  },
  finale: (w) => w.mem.chase !== undefined,
  aim(w) { return w.mem.chase === undefined ? seekAim(w, w.mem.here ?? -1) : { text: textOf(w)?.then ?? 'Lauft zum Portal', rooms: [endRoom(w).id] }; },
});
function breakSeal(w: World, r: MapRoom, n: number) {
  const q = questOf(w), at = markThing(w, n) ?? r, last = q.done + 1 >= q.need; fx(w, at, 'seal_break', 'arcane', 6); w.emit({ type: 'shake', x: at.x, z: at.z, power: 0.7 }); healOrb(w, r.x, r.z, last ? 0.5 : 0.3);
  markDone(w, n, last ? {} : { boon: 'Lohn des Kampfes' }); if (last) { const e = endRoom(w); openExit(w, e.x, e.z, e.id); w.mem.chase = 2.5; }
}
