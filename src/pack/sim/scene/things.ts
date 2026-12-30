import type { Actor, Interactable, InteractableKind, LevelMap } from '../../../contracts/sim';
import type { World } from '../../../sim/World';
import { npcById } from '../../../data/npcs/book';
import { ask } from '../../../sim/world/api';
import { addEvent, allEvents, eventDef, type EventDef } from '../../../sim/world/events/registry';
import { RoomCtx, Stage } from '../../../sim/world/gen/stage';
import type { Value } from '../../shape/scene';
import type { Thing } from './place';
import { usesOf } from './place';
import { benchOf, finishBench, planOf, roomAt, seedOf } from './yard';

/** Benutzbares auf der Karte: eigene Objekte bauen, Dinge der Karte ändern, beides mit der laufenden Welt abgleichen. */
export type Use = LevelMap['interactables'][number];
/** Kennung der Ereignisse, deren Verhalten hier steht (Schalter, Schlüssel, Person) */ export const OWN = 'pack';
/** Bedingungen, die etwas geschlossen halten */ const LOCKS = new Set(['room', 'spawn', 'lever', 'key', 'script']);
export interface Lock { /** Tor oder Ding */ ref: string; opens: string; by: Value }
export const lockOf = (ref: string, p: Record<string, Value>): Lock | null => { const opens = String(p.opens ?? ''); return LOCKS.has(opens) ? { ref, opens, by: p[{ room: 'byRoom', spawn: 'bySpawn', lever: 'byLever', key: 'byKey' }[opens] ?? ''] ?? null } : null; };

const SAY: Record<string, string> = { chest: 'Truhe öffnen', shrine: 'Am Schrein beten', campfire: 'Am Feuer rasten', lever: 'Schalter umlegen', key: 'Aufheben', npc: 'Ansprechen', resource: 'Abbauen', lore: 'Aufzeichnung lesen', portal: 'Heimkehren' };
/** Die Requisiten sind mannshoch; als Schlüssel passen sie in eine Hand */ const SMALL: Record<string, number> = { sun_link: 0.35, chain_link: 0.35, eclipse_shard: 0.45, glass_orbs: 0.7, brass_lamp: 0.6, book_pile: 0.8 };
const say = (t: Thing): string => String(t.p.prompt || SAY[String(t.p.what)] || '');
export const eventsFor = (region: string): EventDef[] => allEvents().filter((e) => e.id !== OWN && (!e.regions || (e.regions as string[]).includes(region)));

/** Baut ein eigenes Ding in die Karte. Ereignisse stellt der Kartenbau mit all ihren Teilen auf. */
export function buildThing(map: LevelMap, t: Thing, rot: number): Use[] {
  const { p } = t, what = String(p.what), [x, , z] = t.at;
  if (what === 'event') {
    const def = eventsFor(map.regionId).find((e) => e.id === p.event), id = roomAt(map, x, z, true); if (!def || id < 0) return []; const c = benchOf(map, seedOf(t.id)), plan = planOf(map), had = new Set(c.interactables);
    def.place(new Stage(c, c.rng, x, z, rot, id), new RoomCtx(c, plan, plan.rooms.find((r) => r.id === id)!, c.rng)); finishBench(map, c); const own = map.interactables.filter((i) => !had.has(i)); map.interactables = map.interactables.filter((i) => had.has(i)); return own;
  }
  const put = (kind: InteractableKind, radius: number, hold: number, data: Record<string, unknown> = {}): Use[] => { const shut = !!lockOf(t.ref, p); return [{ kind, x, z, rot, radius, hold, state: 0, prompt: shut ? '' : say(t), roomId: roomAt(map, x, z), data: shut ? { ...data, sealed: OWN } : data }]; };
  switch (what) {
    case 'shrine': return put('shrine', 1, 0.8, { blessing: p.blessing }); case 'campfire': return put('campfire', 1.2, 1); case 'resource': return put('resource', 0.8, 1, { resource: p.resource, amount: Number(p.amount) }); case 'lore': return put('lore', 0.5, 0, { region: map.regionId, form: p.page }); case 'portal': return put('exit_portal', 1.1, 1);
    case 'breakable': return [{ kind: 'breakable', x, z, rot, radius: 0.4, hold: 0, state: 0, prompt: '', roomId: roomAt(map, x, z), data: { look: p.break } }];
    case 'lever': return put('lever', 0.9, 0.3, { event: OWN, own: 'lever', ref: t.ref, flip: p.flip }); case 'key': return put('beat', 0.8, 0.3, { event: OWN, own: 'key', ref: t.ref, look: p.look, scale: SMALL[String(p.look)] ?? 0.5, role: 'key', name: t.name ?? 'Schlüssel' }); case 'npc': return put('npc', 0.8, 0, { event: OWN, own: 'npc', ref: t.ref, npc: p.npc, text: p.text, name: t.name });
    default: return put('chest', 0.8, 0.6, { tier: Number(p.tier) });
  }
}

// ---- Dinge der Karte: Werte und Angaben (`data.tier`) liegen im Projekt flach nebeneinander
export function flat(i: Use): Record<string, Value> & { kind: string; x: number; z: number } { const { data, ...own } = i, out = { ...own } as unknown as Record<string, Value>; for (const [k, v] of Object.entries(data)) if (v === null || typeof v !== 'object') out[`data.${k}`] = v as Value; return out as never; }
export function changedUse(from: Use, c: Record<string, Value> | undefined): Use { const o = { ...from, data: { ...from.data } } as Use & Record<string, unknown>; for (const [k, v] of Object.entries(c ?? {})) if (k.startsWith('data.')) { if (v === null) delete o.data[k.slice(5)]; else o.data[k.slice(5)] = v; } else o[k] = v; return o; }

// ---- laufende Welt
const live = new WeakMap<World, Map<string, number>>();
/** Merkt sich, welches Ding der Welt zu welchem Eintrag gehört. Die Welt legt sie in der Reihenfolge der Karte an. */
export function bindUses(w: World): Map<string, number> { let m = live.get(w); if (m) return m; live.set(w, (m = new Map())); const refs = usesOf(w.map); w.map.interactables.forEach((q, n) => { const i = w.state.interactables[n]; if (refs[n] && i?.kind === q.kind) m.set(refs[n]!, i.id); }); return m; }
export function useOf(w: World, ref: string): Interactable | undefined { const id = live.get(w)?.get(ref); return id === undefined ? undefined : w.state.interactables.find((i) => i.id === id); }
/** Zu welchem Eintrag gehört dieses Ding der Welt? Teile eines Ereignisses gehören zu ihrem Objekt. */
export function refOfUse(w: World, id: number): string | null { for (const [ref, n] of live.get(w) ?? []) if (n === id) return ref.replace(/#\d+$/, ''); return null; }
export const freshId = (w: World): number => (w as unknown as { nextId: number }).nextId++;

const text = (i: Use, only: readonly (keyof Use)[]) => JSON.stringify(only.map((k) => i[k]));
export function syncUses(w: World, old: LevelMap, next: LevelMap, forget: (ref: string) => void): void {
  const ids = live.get(w) ?? new Map<string, number>(); live.set(w, ids); const was = new Map(usesOf(old).map((r, n) => [r, old.interactables[n]!])), now = new Map(usesOf(next).map((r, n) => [r, next.interactables[n]!])), out = (id: number | undefined) => { const k = w.state.interactables.findIndex((i) => i.id === id); if (k >= 0) w.state.interactables.splice(k, 1); };
  for (const ref of was.keys()) if (!now.has(ref)) { out(ids.get(ref)); ids.delete(ref); forget(ref); }
  for (const [ref, q] of now) {
    const from = was.get(ref), same = !!from && text(from, ['kind', 'data', 'state']) === text(q, ['kind', 'data', 'state']); if (same && text(from, ['x', 'z', 'rot', 'radius', 'hold', 'prompt', 'roomId']) === text(q, ['x', 'z', 'rot', 'radius', 'hold', 'prompt', 'roomId'])) continue;
    const i = useOf(w, ref); if (same) { if (!i) continue; /* aufgehoben oder verbraucht: bleibt fort */ const turned = i.rot !== q.rot; Object.assign(i, { x: q.x, z: q.z, rot: q.rot, radius: q.radius, hold: q.hold, roomId: q.roomId }); if (from.prompt !== q.prompt) i.prompt = q.prompt; /* Das Bild liest die Richtung nur beim Aufstellen */ if (turned) { i.id = freshId(w); ids.set(ref, i.id); } continue; }
    // Neuer Inhalt: Das Ding steht unbenutzt da
    out(i?.id); forget(ref); const data = { ...q.data }; if (data.gate !== undefined) { const g = w.state.gates[data.gate as number]; data.gate = g?.id; if (g) (w.mem.keepGate ??= {})[g.id] = true; } const o = { ...q, data, id: freshId(w), progress: 0 } as Interactable; w.state.interactables.push(o); ids.set(ref, o.id);
  }
}
/** Stellt ein Ding unbenutzt wieder hin, wie es die Karte vorsieht */
export function renewUse(w: World, ref: string): void { const n = usesOf(w.map).indexOf(ref), q = w.map.interactables[n]; if (!q) throw new Error('Das gibt es in der laufenden Szene nicht.'); const ids = live.get(w)!, old = useOf(w, ref), o = { ...q, data: { ...q.data, ...(old?.data.gate !== undefined ? { gate: old.data.gate } : {}) }, id: freshId(w), progress: 0 } as Interactable; w.state.interactables = [...w.state.interactables.filter((i) => i !== old), o]; ids.set(ref, o.id); if (w.mem.packKeys) delete w.mem.packKeys[ref]; }

// ---- Verhalten der eigenen Arten
const shut = (i: Interactable) => !!i.data.sealed;
if (!eventDef(OWN)) addEvent({
  id: OWN, name: 'Eigenes Objekt', room: 'event', weight: 0, /* Der Kartenbau zieht es nie */ regions: [], place() {},
  canUse: (_w, i) => !shut(i) && (i.data.own === 'npc' || (i.data.flip === 'both' ? i.state < 2 : i.state === 0)),
  use(w: World, i: Interactable, by: Actor) {
    if (i.data.own === 'npc') { const who = npcById(i.data.npc); ask(w, by.id, i, { title: i.data.name || who?.name || 'Gespräch', speaker: i.data.name || who?.name, ...(who ? { who: who.id } : {}), text: String(i.data.text || '…'), options: [{ id: 'close', label: 'Weiter', desc: '', tone: 'neutral' }] }); i.data.told = (i.data.told ?? 0) + 1; return; }
    if (i.data.own === 'key') { (w.mem.packKeys ??= {})[i.data.ref] = true; w.state.interactables = w.state.interactables.filter((o) => o !== i); for (const p of w.players) w.toast(p.id, `Gefunden: ${i.data.name}`, 'good'); w.emit({ type: 'fx', fx: 'harvest', x: i.x, z: i.z, r: 1, element: 'arcane' }); return; }
    i.state = i.state ? 0 : 1; if (i.data.flip !== 'both') i.prompt = ''; w.emit({ type: 'fx', fx: 'rune_on', x: i.x, z: i.z, r: 1.2, element: 'arcane' });
  },
});
/** Schließt eine Truhe oder einen Schalter auf oder zu */
export function sealUse(i: Interactable, on: boolean, prompt: string): boolean { if (shut(i) === on || (!on && i.data.sealed !== OWN)) return false; if (on) { i.data.sealed = OWN; i.prompt = ''; } else { delete i.data.sealed; i.prompt = prompt; } return true; }
export const promptOf = (t: Thing) => say(t);
