import type { ClassId, EliteModId, EnemyId, Rarity, ResourceId } from '../../../contracts/ids';
import { DIFFICULTY_IDS } from '../../../contracts/ids';
import type { Actor, Interactable, PanelId } from '../../../contracts/sim';
import { exact } from '../../../core/exact';
import { met } from '../../../data/chapters/own';
import type { Wants } from '../../../data/chapters/own';
import { EliteMods, Enemies } from '../../../sim/registry';
import type { ItemInstance } from '../../../contracts/meta';
import { findBase } from '../../../data/items';
import { dropLevel, rollItem } from '../../../sim/loot';
import type { World } from '../../../sim/World';
import { giveXp, goldOf, offerBoons, story, storyOf } from '../../../sim/world/api';
import { startTalk } from '../../../sim/world/talk';
import { beginRest } from '../../scripting/rest';
import { stateOf } from '../../scripting/state';
import { type Cond, type Effect, flagOf } from '../../shape/kit/story';
import { forge } from '../gameplay';
import { setLock } from '../scene/play';
import { placeAt } from './place';
import { stock } from './stock';

/** Bedingungen und Wirkungen der Geschichte. Was hier geschieht, rechnet allein die Welt: allein im Browser, in der Gruppe auf dem Spielserver. */
/** Was andere Teile beisteuern: der laufende Auftrag und die Läden. So kennen sich die Dateien nicht im Kreis. */
export const desk: { /** laufender Schritt, '' = keiner */ stepNow(w: World): string; stepDone(w: World, step: string): boolean; skipTo(w: World, step: string): void; shop(w: World, playerId: number, shop: string, at?: Interactable): void } = { stepNow: () => '', stepDone: () => false, skipTo() {}, shop() {} };
const have = (w: World, p: Actor, what: string): number => (what === 'potion' ? p.potions : what === 'xp' ? w.lootOf(p.id).xp : what === 'gold' ? goldOf(w, p.id) : w.lootOf(p.id).resources[what as ResourceId] ?? 0);
export function holds(w: World, p: Actor, c: Cond): boolean {
  const not = 'not' in c && !!c.not, known = (f: string) => storyOf(w, p.id).has(f);
  switch (c.k) {
    case 'level': return p.level >= c.min; case 'party': return w.players.length >= c.min; case 'grade': return DIFFICULTY_IDS.indexOf(w.state.spec.difficulty) >= c.min; case 'has': return have(w, p, c.what) >= c.n; case 'class': return (p.defId === c.cls) !== not; case 'step': return desk.stepDone(w, c.step) !== not;
    default: return known(flagOf(c)!) !== not;
  }
}
export const all = (w: World, p: Actor, l: readonly Cond[] | undefined): boolean => !l?.length || l.every((c) => holds(w, p, c));
/** Dieselben Bedingungen, soweit sie am Spielstand hängen */
export const wantsOf = (l: readonly Cond[] = []): Wants => ({ has: l.flatMap((c) => (flagOf(c) && !('not' in c && c.not) ? [flagOf(c)!] : [])), not: l.flatMap((c) => (flagOf(c) && 'not' in c && c.not ? [flagOf(c)!] : [])), level: Math.max(0, ...l.map((c) => (c.k === 'level' ? c.min : 0))) });
export const meets = (w: World, p: Actor, l: Wants): boolean => met(l, (f) => storyOf(w, p.id).has(f), p.level);

/** Ein Fund für diesen Helden: eine bestimmte Grundform oder etwas Passendes. Die Kennung kommt aus dem Weltzufall, damit gleiche Läufe gleich bleiben. */
export function makeItem(w: World, p: Actor, rarity: Rarity = 'rare', base?: string): ItemInstance {
  if (!base || !findBase(base)) return rollItem(w, p, { min: rarity, fit: true }); const hex = () => Math.floor(w.rng.next() * 2 ** 32).toString(16).padStart(8, '0'); return { ...forge(w.rng, { baseId: base, rarity, level: dropLevel(w.mem.level as number, p.level), classId: p.defId as ClassId }), uid: `i${hex()}${hex()}` };
}
/** Film für alle: Das Bild zeigt ihn, in der Gruppe ruht die Welt so lange */
export function playFilm(w: World, film: string): void { w.emit({ type: 'script', what: 'film', name: film }); beginRest(w, stateOf(w), film); }
/** Gegner, die nicht zur Karte gehören: Fällt ein Boss darunter, gilt das Gebiet nicht als besiegt. */
export function bring(w: World, id: string, x: number, z: number, o: { elite?: string; name?: string; room?: number; alert?: boolean } = {}): Actor | null {
  if (!Enemies.find(id)) return null; const elite = (o.elite ?? '').split(',').filter((e) => EliteMods.find(e)) as EliteModId[], a = w.spawnEnemy(id as EnemyId, x, z, { level: w.mem.level as number, elite, look: 'emerge', roomId: o.room ?? -1 }); a.mem.visitor = true; if (o.name) a.name = o.name; if (o.alert) a.mem.alert = true; return a;
}
/** Führt Wirkungen aus. `by` hat sie ausgelöst; Lohn und Vorräte gehen an `who`, Meldungen, Klang und Film an alle. */
export function run(w: World, l: readonly Effect[] | undefined, by: Actor | undefined, o: { who?: readonly Actor[]; at?: Interactable } = {}): void {
  if (!l?.length) return; const who = o.who ?? (by ? [by] : w.players), hub = w.state.run.phase === 'hub';
  for (const e of l) switch (e.k) {
    case 'flag': for (const p of who) story(w, p.id, e.flag); break; case 'toast': for (const p of who) w.toast(p.id, e.text, e.tone); break;
    case 'give': for (const p of who) { if (e.what === 'potion') p.potions += e.n; else if (e.what === 'xp') { if (!hub) giveXp(w, p.id, e.n); } else if (!hub) { const r = w.lootOf(p.id).resources, k = e.what as ResourceId; r[k] = (r[k] ?? 0) + e.n; w.emit({ type: 'pickup', playerId: p.id, kind: 'resource', resource: k, amount: e.n }); } } break;
    case 'take': for (const p of who) { if (e.what === 'potion') p.potions = Math.max(0, p.potions - e.n); else if (e.what !== 'xp') { const r = w.lootOf(p.id).resources, k = e.what as ResourceId; r[k] = Math.max(0, (r[k] ?? 0) - e.n); } } break;
    case 'item': if (!hub) for (const p of who) w.spawnPickup({ kind: 'item', ownerId: p.id, amount: 1, item: makeItem(w, p, e.rarity as Rarity, e.base), x: p.x + w.rng.range(-0.8, 0.8), z: p.z + w.rng.range(-0.8, 0.8) }); break;
    case 'heal': for (const p of who) if (w.isAlive(p)) w.heal(null, p, (p.stats.maxHp * e.n) / 100); break; case 'boon': if (!hub) for (const p of who) offerBoons(w, p.id, { title: 'Ein Segen für euch' }); break;
    case 'foes': { const p = by ?? w.players[0]; if (hub || !p) break; for (let i = 0; i < e.n; i++) { const a = w.rng.range(0, Math.PI * 2), s = w.freeSpot(p.x + exact.sin(a) * 6, p.z + exact.cos(a) * 6, 0.6, p); bring(w, e.enemy, s.x, s.z, { elite: e.elite, alert: true }); } break; }
    case 'film': playFilm(w, e.film); break; case 'sound': w.emit({ type: 'script', what: 'sound', name: e.name }); break; case 'music': w.emit({ type: 'script', what: 'music', name: e.name }); break; case 'look': { const s = placeAt(w, e.place, by); if (s) w.emit({ type: 'script', what: 'camera', name: '', x: s.x, z: s.z, v: e.s }); break; }
    case 'shop': for (const p of who) desk.shop(w, p.id, e.shop, o.at); break; case 'talk': for (const p of who) startTalk(w, p.id, e.talk, speakerOf(e.talk)); break; case 'signal': stateOf(w).raised.push({ name: e.name, by: by ? `a:${by.id}` : '' }); break;
    case 'step': desk.skipTo(w, e.step); break; case 'end': w.endRun(e.won); break; case 'panel': if (hub) for (const p of who) w.emit({ type: 'panel', playerId: p.id, panel: e.panel as PanelId }); break; case 'gate': setLock(w, e.ref, e.how === 'close'); break;
  }
}
/** Bewohner, zu dem ein eigenes Gespräch gehört */ export const speakerOf = (talk: string): string | undefined => Object.keys(stock.dialogue.people).find((id) => stock.dialogue.people[id]!.talks.includes(talk));
