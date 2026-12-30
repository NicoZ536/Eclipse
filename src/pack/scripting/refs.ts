/**
 * Verweise in Skripten. Im Skript stehen feste Angaben (`players`, `enemy:lost`, `gate@12,30`), im Lauf Kennungen der Welt (`a:12` Wesen, `t:7` Ding, `g:3` Tor, `x:5` Exemplar).
 * Ein Objektwert ist immer eine Liste: Eine Aktion auf „alle Spieler“ und eine auf „den Auslöser“ sind damit dasselbe.
 */
import type { Actor, Gate, Interactable, LevelMap } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { cos, sin } from '../../core/exact';
import type { Part, Script, ScriptPlace } from '../shape/scripts';
import { type Thing, stageOf } from '../sim/scene/place';
import { isKept } from '../shape/things';
import { useOf } from '../sim/scene/things';

import { within } from '../sim/scene/play';
import { instanceOf, type Made, ofType, type Ref, scriptOf } from './state';

export type { Made, Ref };
export interface Spot { x: number; z: number; r: number }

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

/** Wer fragt: das Exemplar (Schlüssel) und wem es gehört. Für Skripte der Welt leer. */ export interface Asker { self: Ref; key: string }
const NOBODY: Asker = { self: '', key: '' };
/** Findet, worauf eine feste Angabe gerade zeigt. `by` ist der Auslöser des Ablaufs. */
export function resolve(w: World, script: Script, made: Made, by: Ref, text: string, me: Asker = NOBODY): Ref[] {
  if (/^[atgx]:\d+$/.test(text)) return [text]; if (!text) return []; if (text === 'self') return me.self ? [me.self] : []; if (text === 'owner') { const o = instanceOf(w, me.self)?.st.self ?? (actorOf(w, me.self)?.ownerId ? `a:${actorOf(w, me.self)!.ownerId}` : me.self); return o ? [o] : []; } const foes = () => w.state.actors.filter((a) => a.team === 'foes' && !a.dead), ids = (l: readonly { id: number }[]) => l.map((a) => `a:${a.id}`), who = spotOfRef(w, by) ?? w.players[0], one = <T extends { id: number }>(o: T | undefined, k: string) => (o ? [`${k}:${o.id}`] : []);
  switch (text) {
    case 'trigger': return by ? [by] : []; case 'players': return ids(w.players); case 'companions': return ids(w.state.actors.filter((a) => a.kind === 'companion' && !a.dead)); case 'enemies': return ids(foes());
    case 'boss': return ids(foes().filter((a) => a.boss || a.midboss)); case 'near_enemy': return one(who && near(foes(), who.x, who.z), 'a'); case 'near_player': return one(who && near(w.players.filter((p) => w.isAlive(p) && `a:${p.id}` !== by), who.x, who.z) , 'a'); case 'near_gate': return one(who && near(w.state.gates, who.x, who.z), 'g'); case 'near_thing': return one(who && near(w.state.interactables.filter((i) => i.state !== 2 && !isKept(i.kind)), who.x, who.z), 't');
  }
  if (text.startsWith('part:')) return partRefs(w, script, made, me, text.slice(5)); if (text.startsWith('type:')) return ofType(w, text.slice(5));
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

/** Bestandteil des eigenen Exemplars: das Ding, Tor oder Wesen, bei Zonen alle, die darin stehen */
function partRefs(w: World, script: Script, made: Made, me: Asker, id: string): Ref[] {
  const p = script.parts?.find((q) => q.id === id), n = made[`${me.key}/${id}`]; if (!p) return []; if (n !== undefined) return [`${p.kind === 'gate' ? 'g' : p.kind === 'creature' ? 'a' : 't'}:${n}`];
  const s = p.kind === 'zone' ? partSpot(w, me, p) : null; return s ? w.state.actors.filter((a) => !a.dead && (a.x - s.x) ** 2 + (a.z - s.z) ** 2 <= s.r * s.r).map((a) => `a:${a.id}`) : [];
}
/** Lage eines Bestandteils: zum Exemplar verschoben und mit ihm gedreht */
export function partSpot(w: World, me: Asker, p: Part): Spot | null {
  const at = placeOf(w, me.self); if (!at) return null; const a = (at.rot * Math.PI) / 180, s = sin(a), c = cos(a); return { x: at.x + p.x * c + p.z * s, z: at.z - p.x * s + p.z * c, r: p.r ?? 1 };
}
/** Ort und Drehung (Grad) eines Exemplars oder dessen, dem es gehört */
export function placeOf(w: World, r: Ref): { x: number; z: number; rot: number } | null {
  const i = instanceOf(w, r); if (i) return i.st.pos ?? (i.st.self && i.st.self !== r ? placeOf(w, i.st.self) : null);
  const a = actorOf(w, r); if (a) return { x: a.x, z: a.z, rot: (a.facing * 180) / Math.PI }; const o = thingOf(w, r) ?? gateOf(w, r); return o ? { x: o.x, z: o.z, rot: (o.rot * 180) / Math.PI } : null;
}

const numberOf = (r: Ref) => Number(r.slice(2));
export const actorOf = (w: World, r: Ref): Actor | undefined => (r.startsWith('a:') ? w.actor(numberOf(r)) : undefined);
export const thingOf = (w: World, r: Ref): Interactable | undefined => (r.startsWith('t:') ? w.state.interactables.find((i) => i.id === numberOf(r) && !isKept(i.kind)) : undefined);
export const gateOf = (w: World, r: Ref): Gate | undefined => (r.startsWith('g:') ? w.state.gates.find((g) => g.id === numberOf(r)) : undefined);
export const spotOfRef = (w: World, r: Ref): Spot | null => { const o = actorOf(w, r) ?? thingOf(w, r) ?? gateOf(w, r); if (o) return { x: o.x, z: o.z, r: 'radius' in o ? o.radius : 1 }; const p = r.startsWith('x:') ? placeOf(w, r) : null; return p && { x: p.x, z: p.z, r: 1 }; };
/** Anzeigename für Fehlersuche und Texte */
export const nameOfRef = (w: World, r: Ref): string => { const a = actorOf(w, r); if (a) return a.name; const t = thingOf(w, r); if (t) return t.prompt || t.kind; const i = instanceOf(w, r); if (i) return scriptOf(i.key, i.st)?.name ?? 'Exemplar'; return gateOf(w, r) ? 'Tor' : 'niemand'; };
/** Ein Ort: `place:<id>`, `@x,z` oder die Stelle eines Objekts */
export function resolveSpot(w: World, script: Script, made: Made, by: Ref, text: string, me: Asker = NOBODY): Spot | null {
  const at = text.startsWith('@') ? point(text.slice(1)) : null; if (at) return { x: at[0], z: at[1], r: 1 };
  if (text.startsWith('place:')) { const p = script.places.find((q) => q.id === text.slice(6)); return p ? spotOf(w.map, p) : null; }
  if (text.startsWith('part:')) { const p = script.parts?.find((q) => q.id === text.slice(5)); return p ? partSpot(w, me, p) : null; }
  const t = sceneThing(w, text); if (t) return { x: t.at[0], z: t.at[2], r: Math.max(0.5, Math.max(t.size[0], t.size[2]) / 2) };
  if (text === 'start') return { ...w.map.spawn, r: 2 }; if (text === 'arena') return w.map.arena; if (text === 'goal') return w.state.run.goal && { ...w.state.run.goal, r: 2 };
  const r = resolve(w, script, made, by, text, me)[0]; return r ? spotOfRef(w, r) : null;
}
/** Kennung des eigenen Bausteins, zu dem ein Exemplar gehört */
export const typeName = (w: World, r: Ref): string | undefined => { const i = instanceOf(w, r), o = i && scriptOf(i.key, i.st)?.owner; return o && 'id' in o ? o.id : undefined; };
