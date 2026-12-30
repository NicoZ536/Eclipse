/**
 * Verweise in Skripten. Im Skript stehen feste Angaben (`players`, `enemy:lost`, `gate@12,30`), im Lauf Kennungen der Welt (`a:12` Wesen, `t:7` Ding, `g:3` Tor).
 * Ein Objektwert ist immer eine Liste: Eine Aktion auf „alle Spieler“ und eine auf „den Auslöser“ sind damit dasselbe.
 */
import type { Actor, Gate, Interactable, LevelMap } from '../../contracts/sim';
import type { World } from '../../sim/World';
import type { Script, ScriptPlace } from '../shape/scripts';
import { type Thing, stageOf } from '../sim/scene/place';
import { isKept } from '../shape/things';
import { useOf } from '../sim/scene/things';

import { within } from '../sim/scene/play';

export type Ref = string;
export interface Spot { x: number; z: number; r: number }
/** Kennung eines Dings oder Tors, das ein Ort in der Welt hinterlassen hat: `skript/ort` → Kennung */
export interface Made { [key: string]: number }

/** Lage eines Orts auf dieser Karte. Ohne Bossarena gibt es keinen Ort mit diesem Bezug. */
export function spotOf(map: LevelMap, p: ScriptPlace): Spot | null {
  const at = p.base === 'start' ? map.spawn : p.base === 'boss' ? map.arena : { x: 0, z: 0 }; return at && { x: at.x + p.x, z: at.z + p.z, r: p.r ?? 1 };
}
/** Objekt des Szenen-Editors zu einer Angabe `scene:made:<Kennung>`; null = steht nicht auf dieser Karte */
export const sceneThing = (w: World, text: string): Thing | null => (text.startsWith('scene:') ? stageOf(w.map).things.find((t) => t.ref === text.slice(6)) ?? null : null);
/** Was davon in der Welt zu greifen ist: Tor, Benutzbares, die Gegner eines Spawnpunkts, wer in einem Bereich steht */
function sceneRefs(w: World, ref: string): Ref[] {
  const n = stageOf(w.map).gates.get(ref), g = n === undefined ? undefined : w.state.gates[n], u = useOf(w, ref), t = sceneThing(w, `scene:${ref}`); if (g) return [`g:${g.id}`]; if (u) return [`t:${u.id}`];
  if (t?.kind === 'spawn') return w.state.actors.filter((a) => a.mem.packSpawn === t.id && !a.dead).map((a) => `a:${a.id}`); return t?.kind === 'trigger' ? w.state.actors.filter((a) => !a.dead && within(t, a.x, a.z)).map((a) => `a:${a.id}`) : [];
}
const near = <T extends { x: number; z: number }>(l: readonly T[], x: number, z: number, max = Infinity): T | undefined => { let best: T | undefined, bd = max * max; for (const o of l) { const d = (o.x - x) ** 2 + (o.z - z) ** 2; if (d <= bd) { bd = d; best = o; } } return best; };
const point = (s: string): [number, number] | null => { const m = /^(-?[\d.]+),(-?[\d.]+)$/.exec(s); return m ? [Number(m[1]), Number(m[2])] : null; };

/** Findet, worauf eine feste Angabe gerade zeigt. `by` ist der Auslöser des Ablaufs. */
export function resolve(w: World, script: Script, made: Made, by: Ref, text: string): Ref[] {
  if (/^[atg]:\d+$/.test(text)) return [text]; if (!text) return []; const foes = () => w.state.actors.filter((a) => a.team === 'foes' && !a.dead), ids = (l: readonly { id: number }[]) => l.map((a) => `a:${a.id}`), who = spotOfRef(w, by) ?? w.players[0], one = <T extends { id: number }>(o: T | undefined, k: string) => (o ? [`${k}:${o.id}`] : []);
  switch (text) {
    case 'trigger': return by ? [by] : []; case 'players': return ids(w.players); case 'companions': return ids(w.state.actors.filter((a) => a.kind === 'companion' && !a.dead)); case 'enemies': return ids(foes());
    case 'boss': return ids(foes().filter((a) => a.boss || a.midboss)); case 'near_enemy': return one(who && near(foes(), who.x, who.z), 'a'); case 'near_player': return one(who && near(w.players.filter((p) => w.isAlive(p) && `a:${p.id}` !== by), who.x, who.z) , 'a'); case 'near_gate': return one(who && near(w.state.gates, who.x, who.z), 'g'); case 'near_thing': return one(who && near(w.state.interactables.filter((i) => i.state !== 2 && !isKept(i.kind)), who.x, who.z), 't');
  }
  const cut = text.search(/[:@]/), head = text.slice(0, cut), rest = text.slice(cut + 1);
  if (head === 'enemy') { const l = foes().filter((a) => a.defId === rest); return ids(l); }
  if (head === 'place') { const id = made[`${script.id}/${rest}`], p = script.places.find((q) => q.id === rest); return id !== undefined && p ? [`${p.kind === 'gate' ? 'g' : 't'}:${id}`] : p ? inside(w, script, rest) : []; }
  if (head === 'scene') return sceneRefs(w, rest);
  if (head === 'gate') { const p = point(rest); return one(p ? near(w.state.gates, p[0], p[1], 4) : undefined, 'g'); }
  if (head === 'thing') { const [kind, pos] = rest.split('@'), p = point(pos ?? ''); return one(p ? near(w.state.interactables.filter((i) => i.kind === kind && !isKept(i.kind)), p[0], p[1], 4) : undefined, 't'); }
  return [];
}
/** Lebende Wesen in einem Bereich */
function inside(w: World, script: Script, placeId: string): Ref[] { const p = script.places.find((q) => q.id === placeId), s = p && spotOf(w.map, p); return s ? w.state.actors.filter((a) => !a.dead && (a.x - s.x) ** 2 + (a.z - s.z) ** 2 <= s.r * s.r).map((a) => `a:${a.id}`) : []; }

const numberOf = (r: Ref) => Number(r.slice(2));
export const actorOf = (w: World, r: Ref): Actor | undefined => (r.startsWith('a:') ? w.actor(numberOf(r)) : undefined);
export const thingOf = (w: World, r: Ref): Interactable | undefined => (r.startsWith('t:') ? w.state.interactables.find((i) => i.id === numberOf(r) && !isKept(i.kind)) : undefined);
export const gateOf = (w: World, r: Ref): Gate | undefined => (r.startsWith('g:') ? w.state.gates.find((g) => g.id === numberOf(r)) : undefined);
export const spotOfRef = (w: World, r: Ref): Spot | null => { const o = actorOf(w, r) ?? thingOf(w, r) ?? gateOf(w, r); return o ? { x: o.x, z: o.z, r: 'radius' in o ? o.radius : 1 } : null; };
/** Anzeigename für Fehlersuche und Texte */
export const nameOfRef = (w: World, r: Ref): string => { const a = actorOf(w, r); if (a) return a.name; const t = thingOf(w, r); if (t) return t.prompt || t.kind; return gateOf(w, r) ? 'Tor' : 'niemand'; };
/** Ein Ort: `place:<id>`, `@x,z` oder die Stelle eines Objekts */
export function resolveSpot(w: World, script: Script, made: Made, by: Ref, text: string): Spot | null {
  const at = text.startsWith('@') ? point(text.slice(1)) : null; if (at) return { x: at[0], z: at[1], r: 1 };
  if (text.startsWith('place:')) { const p = script.places.find((q) => q.id === text.slice(6)); return p ? spotOf(w.map, p) : null; }
  const t = sceneThing(w, text); if (t) return { x: t.at[0], z: t.at[2], r: Math.max(0.5, Math.max(t.size[0], t.size[2]) / 2) };
  if (text === 'start') return { ...w.map.spawn, r: 2 }; if (text === 'arena') return w.map.arena; if (text === 'goal') return w.state.run.goal && { ...w.state.run.goal, r: 2 };
  const r = resolve(w, script, made, by, text)[0]; return r ? spotOfRef(w, r) : null;
}
