/**
 * Dunkle Stunde: Drei Risse lassen die Finsternis herein. Mit jeder Minute steigt die Gefahr, Rudel suchen die Helden, und die Wächter der Risse werden stärker, der Lohn aber auch.
 * Nach dem ersten geschlossenen Riss ist der Auftrag erfüllt; am Start und an jedem geschlossenen Riss steht ein Portal. Wer bleibt, holt mehr.
 */
import { Enemies, Regions } from '../../sim/registry';
import type { World } from '../../sim/World';
import { giveXp, healOrb, spawnChest, startFight } from '../../sim/world/api';
import { roomById } from '../../sim/world/encounters';
import { addQuest, finishQuest, gift, markDone, openExit, questOf, seekAim, tell, textOf } from '../../sim/world/quests';
import { beatAt, beatHere } from '../../sim/world/quests/beats';
import { putMark } from '../../sim/world/quests/mark';
import { QUEST_USE } from '../../sim/world/quests/use';
import { aid } from '../../sim/party';
import { crew } from './crew';
import { banish, everyone, fx, stalk } from '../events/kit';

/** Sekunden je Gefahrenstufe, höchste Stufe */ const RISE = 75, MOST = 7; /** Allein und zu zweit: Wer langsam kämpft, stünde sonst am letzten Riss immer in der höchsten Gefahr */ const MOST_FEW = 5; /** Atempause nach einem besiegten Rudel, s */ const BREATH = 12;
interface Dark { t: number; pack: number; ids: number[]; busy: boolean; shut?: boolean }
const memo = (w: World): Dark => (w.mem.dark ??= { t: 0, pack: 25, ids: [], busy: false });
const most = (w: World) => (w.players.length < 3 ? MOST_FEW : MOST);
const danger = (w: World) => questOf(w).danger ?? 1;

addQuest('dark', {
  place(s, mark, n) { putMark(s, mark ?? { look: 'rift', prompt: 'Riss schließen', hold: 2 }, n); s.put('skull_pile', 1.8, 0.7); s.put('candles', -1.7, 0.6); },
  setup(w) { const s = w.map.spawn, r = w.map.rooms.find((o) => o.type === 'start')!; openExit(w, s.x - 3, s.z + 2, r.id).prompt = 'Auftrag aufgeben'; questOf(w).danger = 1; },
  more: (w) => questOf(w).done < questOf(w).need,
  update(w, dt) {
    const q = questOf(w), m = memo(w); if (q.done >= q.need || !w.players.length) return; /* Zu dritt und mehr läuft die Uhr immer. Allein und zu zweit bleibt sie im Kampf um einen Riss fast stehen: Dort kann man nicht schneller machen, und wer wenig Schaden macht, stünde sonst beim ersten Riss schon in der höchsten Gefahr */ const few = w.players.length < 3; m.t += dt * (few && (m.busy || beatHere(w)) ? 0.25 : 1); const d = Math.min(most(w), 1 + Math.floor(m.t / RISE) + q.done);
    if (d > danger(w) && m.shut) q.danger = d; /* ein Riss ist gerade zugegangen, dazu steht schon genug da */ else if (d > danger(w)) { q.danger = d; tell(w, d >= most(w) ? 'Finsterer wird es nicht mehr. Holt, was ihr könnt, oder geht!' : d === 2 ? 'Es wird dunkler, und die Gegner werden stärker. Gefahr 2.' : `Es wird dunkler. Gefahr ${d}.`, 'bad'); w.emit({ type: 'shake', x: w.players[0]!.x, z: w.players[0]!.z, power: 0.3 }); }
    /* Allein und zu zweit gibt es nach jedem Rudel eine Atempause, sobald der Letzte liegt: Wo die Gegner viel aushalten (Zitadelle), kam sonst das nächste, bevor das alte besiegt war, und niemand kam mehr bis zum nächsten Riss */
    if (few && !m.busy && m.ids.some((id) => { const a = w.actor(id); return !!a && !a.dead; })) m.pack = Math.max(m.pack, BREATH);
    m.shut = false; w.state.mood.eclipse = Math.max(w.state.mood.eclipse, d * 0.1); if (m.busy || (few && beatHere(w)) /* der Ablauf bringt seine eigenen Gegner mit */ || (m.pack -= dt) > 0) return;
    m.pack = Math.max(15, 27 - 2 * d) / aid(w); m.ids = m.ids.filter((id) => { const a = w.actor(id); return !!a && !a.dead; }); const up = w.players.filter((p) => w.isAlive(p) && !p.mem.absent), p = up.length ? w.rng.pick(up) : null; if (!p || m.ids.length > w.players.length) return; // Erst wer die letzten fast los ist, bekommt neue: Sonst käme man allein nie bis zum nächsten Riss
    const pool = Regions.get(w.state.spec.regionId).enemies.filter((e) => e.w > 0 && !['support', 'bruiser', ...(few ? ['tank'] : [])].includes(Enemies.get(e.id).role) /* Heiler und Kolosse kommen nur mit den Trupps am Riss, für einen oder zwei Helden auch Schildträger: Sonst sammeln sie sich */); m.ids.push(...stalk(w, p, w.rng.chance(0.5) ? 'shadeling' : w.rng.weighted(pool.map((e) => ({ w: e.w, v: e.id }))), Math.min(5, 1 + Math.floor(d / 3) + Math.floor(w.players.length / 2)), 9));
  },
  // Umzug: Es wird nicht wieder hell.
  note: (w) => Math.min(99, Math.floor(memo(w).t / 5)),
  resume(w, _hero, note) { const m = memo(w), q = questOf(w); m.t = Math.min(note, 99) * 5; q.danger = Math.min(most(w), 1 + Math.floor(m.t / RISE) + q.done); },
  aim(w) { const q = questOf(w), s = seekAim(w, w.mem.here ?? -1); return { ...s, text: `${q.complete ? (textOf(w)?.then ?? 'Schließt weitere Risse oder kehrt heim') : (textOf(w)?.goal ?? 'Schließt die Risse')} (${q.done}/${q.need}) · Gefahr ${danger(w)}` }; },
});
QUEST_USE.dark = {
  use(w, i) {
    const m = memo(w), q = questOf(w), n = i.data.n as number, r = roomById(w, i.roomId)!, d = danger(w), k = (0.62 + d * 0.035) * (w.players.length > 1 ? 0.88 : 0.95); i.state = 1; i.prompt = ''; m.busy = true; fx(w, i, 'eclipse_burst', 'shadow', 5); w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.6 });
    startFight(w, r.id, { kind: 'ambush', waves: [...(beatAt(w, n) ? [] /* der Weg zum Riss war schon ein Kampf */ : [crew(w, r.depth, k)]), crew(w, r.depth, k, d > 3 ? 1 : 0), ...(d > 2 && !(w.players.length < 3 && beatAt(w, n)) ? [crew(w, r.depth, k * 0.9, 1)] : [])], onWave: () => healOrb(w, r.x, r.z, 0.2), onDone: () => {
      m.busy = false; m.shut = true; m.pack = 15; const last = q.done + 1 >= q.need, now = danger(w); fx(w, i, 'seal_break', 'arcane', 6); healOrb(w, r.x, r.z, 0.35); everyone(w, (p) => giveXp(w, p.id, 25 + 15 * now));
      if (last) { banish(w, m.ids, 'shadow'); markDone(w, n, { quiet: true }); q.complete = false; openExit(w, i.x + 2.6, i.z + 1.2, r.id); finishQuest(w, i, r.id); return; } // auch am letzten Riss steht ein Portal: Kein Rückweg
      spawnChest(w, r.id, i.x - 2.4, i.z + 1.2, now > 4 ? 3 : 2); markDone(w, n, { boon: 'Der Riss ist zu' }); openExit(w, i.x + 2.6, i.z + 1.2, r.id); if (!q.complete) { q.complete = true; for (const e of w.state.interactables) if (e.kind === 'exit_portal') e.prompt = 'Heimkehren'; gift(w, i); /* der Lohn von der Auftragskarte; wer alle schließt, bekommt ihn noch einmal */ tell(w, 'Das reicht für heute. Kehrt heim, oder bleibt und holt mehr!', 'good'); }
    } });
  },
};
