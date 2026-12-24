/**
 * Laufbahn durch die Kapitel: Ein Spielstand geht von Null an durch jeden Auftrag bis zum Boss, auf echten Karten und mit echten Spielstand-Aktionen.
 * `CLS=guardian SEED=1 TO=woods OUT=ziel.json npx vite-node tests/quests.career.ts`; `TO` = letztes Kapitel, `GEAR=0` lässt die Pausen in der Zuflucht aus.
 * `SAVE=stand` legt vor jedem Kapitel den Spielstand als `stand-<gebiet>.json` ab, `LOAD=stand-citadel.json` spielt von dort mit anderem Startwert weiter. `HURT=1` nennt zu jedem Sturz, wer ihn verursacht hat (`!` = schwerer Treffer, `~` = Schaden über Zeit).
 * Zeiten: `bot` ist die gespielte Zeit des Bots, `mensch` rechnet nach docs/FORTSCHRITT.md dazu, was er auslässt.
 */
import './helpers';
import { readFileSync, writeFileSync } from 'node:fs';
import { edge, manage } from './meta.sim';
import { learnTalents, PROLOG_MIN } from './meta.tempo';
import { playRun } from './world.bot';
import type { ClassId, RegionId } from '../src/contracts/ids';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import { questText } from '../src/data/chapters';
import { usePace } from '../src/data/pace';
import * as A from '../src/meta/actions';
import { chapterView } from '../src/meta/chapters';
import { seedIds, seedMeta } from '../src/meta/common';
import { newCharacter, newProfile } from '../src/meta/profile';
import { completeProlog } from '../src/meta/prolog';
import { buildSetup } from '../src/meta/setup';
import { Talents } from '../src/sim/registry';

/** Was ein Mensch zusätzlich braucht, in Minuten: je Ereignis oder Rätsel, je Segen samt Text, je Fund; dazu Suchen, Karte und Laden je Lauf und je Raum */
export const EXTRA = { event: 0.95, boon: 0.45, find: 0.09, run: 1, room: 0.12, slow: 1.08, hub: 4 };
/** Durchschnittlicher Spieler: reagiert nach einer Drittelsekunde, übersieht jede siebte Gefahr und zögert ein Drittel der Zeit. */
const NORMAL = { react: 0.33, alert: 0.86, slack: 0.33, guile: true };

usePace(true);
const env = process.env, cls = (env.CLS ?? 'guardian') as ClassId, seed = Number(env.SEED ?? 1), to = EXPEDITION_REGIONS.indexOf((env.TO ?? 'citadel') as 'woods'), log: Record<string, unknown>[] = [];
seedMeta(seed); seedIds(seed); const p = env.LOAD ? JSON.parse(readFileSync(env.LOAD, 'utf8')) as ReturnType<typeof newProfile> : newProfile(), c = p.characters[0] ?? newCharacter('Lauf', cls); if (!env.LOAD) { p.characters.push(c); p.activeCharacter = c.id; completeProlog(p, c); } const spec = Talents.all().find((t) => t.classId === cls)!.spec; let h = PROLOG_MIN / 60;
const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);
/** Woran Helden stürzen: Schaden der letzten sechs Sekunden davor je Gegner, in Prozent des Lebens; `all` über alle Läufe */
const all: Record<string, number> = {}, hurt = { log: [] as { t: number; who: string; p: number }[], falls: [] as string[], watch(w: any, a: any, events: any[]) {
  for (const e of events) {
    if (e.type === 'hit' && e.dstId === a.id && e.amount > 0) { const o = w.actor(e.srcId), who = `${o?.defId ?? '?'}${o?.elite?.length ? '+' : ''}/${e.element}${e.dot ? '~' : ''}${e.heavy ? '!' : ''}`, p = (100 * e.amount) / a.stats.maxHp; hurt.log.push({ t: w.state.time, who, p }); all[who] = (all[who] ?? 0) + p; }
    if (e.type === 'downed' && e.actorId === a.id) { const near = hurt.log.filter((h) => h.t > w.state.time - 6), by: Record<string, [number, number]> = {}; for (const h of near) { const b = (by[h.who] ??= [0, 0]); b[0] += h.p; b[1]++; } hurt.falls.push(`Sturz bei ${(w.state.run.time / 60).toFixed(1)} min: ` + Object.entries(by).sort((x, y) => y[1][0] - x[1][0]).map(([k, [v, n]]) => `${k} ${v.toFixed(0)}% (${n})`).join(', ') + ` | Gegner ${w.state.actors.filter((x: any) => x.team === 'foes' && !x.dead && x.mem.alert).length}`); }
  }
} };
const kept = new Set<number>();
for (let n = 1; n <= 160; n++) {
  if (env.GEAR !== '0') { manage(p, c); learnTalents(p, c, spec); }
  const at = EXPEDITION_REGIONS.findIndex((r) => !(chapterView(p, r)?.done ?? true)); if (at < 0 || at > to) break; if (env.SAVE && !kept.has(at)) { kept.add(at); writeFileSync(`${env.SAVE}-${EXPEDITION_REGIONS[at]}.json`, JSON.stringify(p)); } let region = EXPEDITION_REGIONS[at] as RegionId, wait = false;
  if (!A.canEnter(p, region, 'wanderer')) { region = EXPEDITION_REGIONS[at - 1]!; wait = true; } // Levelsperre: noch ein Lauf im Gebiet davor
  const v = chapterView(p, region)!, own = v.offers.filter((o) => !o.extra), q = wait ? undefined : (v.step?.due ? own[0] : own[n % own.length])!, e = edge(p, c, region, 'wanderer'), from = c.level;
  const place = q?.region ?? region, r = playRun({ region: place, seed: seed * 1000 + n, full: !q, setups: [buildSetup(p, c)], companion: cls === 'guardian' ? 'c_healer' : 'c_guardian', bot: NORMAL, maxMin: 30, watch: hurt.watch, ...(q ? { quest: q.spec } : {}) }), w = r.w, loot = w.lootOf(w.players[0]!.id), win = r.phase === 'victory';
  const s = A.applyRunResult(p, c, w.state.run, loot, win), rooms = w.state.run.discovered.length, events = w.map.rooms.filter((x) => (x.type === 'event' || x.type === 'puzzle') && w.state.run.discovered.includes(x.id)).length;
  const human = r.minutes * EXTRA.slow + events * EXTRA.event + r.boons * EXTRA.boon + loot.items.length * EXTRA.find + EXTRA.run + rooms * EXTRA.room; h += (human + EXTRA.hub) / 60;
  const row = { n, region, stage: v.stage, quest: q?.spec.id ?? 'frei', kind: q ? questText(q.spec.id)!.kind : '-', step: q?.spec.step ?? '-', site: q?.spec.site ?? '-', lvl: q?.spec.level ?? 0, from, level: c.level, win, stuck: r.stuck, downs: r.downs, bot: r.minutes, human: +human.toFixed(1), h: +h.toFixed(2), long: !!q?.spec.long, away: place !== region, rooms, events, boons: r.boons, xp: loot.xp, finds: loot.items.length, rare: s.itemsKept.filter((i) => !['common', 'uncommon'].includes(i.rarity)).length, gold: loot.resources.gold ?? 0, purse: p.resources.gold, buildings: sum(p.hub.buildings), dmg: +e.damage.toFixed(2), tough: +e.toughness.toFixed(2) };
  log.push(row); console.log([String(n).padStart(3), h.toFixed(1).padStart(5), row.quest.padEnd(20), row.kind.padEnd(7), row.site.padEnd(12), `L${row.from}→${row.level} (Ort ${row.lvl})`.padEnd(18), win ? 'Sieg' : `NEIN ${r.phase} ${r.stuck}`, `Bot ${row.bot} Mensch ${row.human}`, `Stürze ${r.downs}`, `R${rooms} E${events} S${r.boons}`, `XP ${row.xp}`, `Funde ${row.finds}/${row.rare}`, `Gold ${row.gold}/${row.purse}`, `Bau ${row.buildings}`, `St ${row.dmg}/${row.tough}`].join(' | '));
  if (env.WHY && r.minutes > 20) { const a = w.players[0]!; console.log(a.x, a.z, a.hp, w.state.run.objective, w.mem.here, JSON.stringify([w.state.run.goal, w.inputs.get(a.id), a.mem.botThing, a.mem.botHold, a.statuses.map((s) => s.id), a.downed, Object.keys(w.mem.dialogLines ?? {}), w.state.interactables.filter((i) => i.state === 0 && Math.hypot(i.x - a.x, i.z - a.z) < 25).map((i) => [i.id, i.kind, i.x, i.z, i.prompt, i.progress])]), JSON.stringify((w.mem.fights ?? []).map((f: any) => [f.roomId, f.kind, f.active, f.wave, f.waves.length, f.ids.map((i: number) => { const e = w.actor(i); return e && !e.dead ? [e.defId, Math.round(e.x), Math.round(e.z), !!e.mem.alert, Math.round(e.hp), e.elite] : 0; }).filter(Boolean)])), JSON.stringify(w.state.actors.filter((e) => !e.dead).map((e) => [e.defId, e.team, Math.round(e.x), Math.round(e.z), Math.round(e.hp), !!e.mem.alert]))); break; }
  if (env.HURT && hurt.falls.length) console.log('   ' + hurt.falls.join('\n   ')); hurt.falls = []; hurt.log = [];
  if (env.OUT) writeFileSync(env.OUT, JSON.stringify(log));
}
if (env.HURT) { const s = Object.values(all).reduce((a, b) => a + b, 0); console.log(`Schaden je Lauf ${(s / log.length).toFixed(0)} % des Lebens: ` + Object.entries(all).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k} ${((100 * v) / s).toFixed(0)}%`).join(', ')); }
