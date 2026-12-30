import { DUCKED, LIMITS, type RoomEdit } from '../../../pack/shape/sounds';
import type { RoomClass } from '../../../audio/rooms';
import type { Field } from '../../core/fields';
import { button, clear, h, iconButton } from '../../ui/dom';
import { fieldList } from '../../ui/fieldlist';
import { fmt } from '../assets/directory';
import type { Hub } from './hub';
import { BUS, DUCK, ROOM } from './names';

/** Reiter „Räume und Absenkung“: Nachhall anhören und ändern, Absenkungen auslösen und ändern */
export function roomsTab(hub: Hub, host: HTMLElement) {
  const { ctx, section } = hub, rooms = h('div.au-rooms'), ducks = h('div.au-ducks'), rf = fieldList(ctx.history, { scope: 'sounds' }), df = fieldList(ctx.history, { scope: 'sounds' }), rh = h('h4'), dh = h('h4'); let room = '', duck = 'danger', sig = '', last = 0;
  const nameOf = (id: string) => ROOM[id] ?? `Arena: ${hub.name(id.replace(/^arena_/, '')) ?? id.replace(/^arena_/, '')}`, fail = (e: unknown) => ctx.log('error', e instanceof Error ? e.message : String(e));
  const enter = async (id: string | null) => { try { await hub.need().enterHall(id as RoomClass | null); if (id) hub.need().clap(); draw(true); } catch (e) { fail(e); } };
  const editRoom = (key: keyof RoomEdit, v: number, base: number) => section.edit(`Hall ${nameOf(room)}`, (d) => { const r = { ...d.rooms[room], [key]: v }; if (v === base) delete r[key]; if (Object.keys(r).length) d.rooms[room] = r; else delete d.rooms[room]; }, `room/${room}/${key}`);
  const draw = (again = false) => {
    const p = hub.part; if (!p) return; const list = p.rooms(), all = p.ducks(); room ||= p.hall ?? p.room ?? 'platz'; const key = JSON.stringify([p.hall, p.room, room, duck, Object.keys(section.data.rooms), Object.keys(section.data.ducks)]); if (key === sig && !again) { rf.refresh(); df.refresh(); return; } sig = key;
    clear(rooms, ...list.map((r) => h('div.au-room', { class: `${room === r.id ? 'on' : ''}`, onclick: () => { room = r.id; draw(true); } }, iconButton('play', `${nameOf(r.id)}: hineinklatschen`, (e) => { e.stopPropagation(); room = r.id; void enter(r.id); }, { cls: 'small' }), h('span', nameOf(r.id)), h('small', p.hall === r.id ? 'gewählt' : p.room === r.id ? 'hier steht der Held' : `${fmt.num(r.rt, 1)} s`), section.data.rooms[r.id] ? h('i.au-dot', { title: 'Geändert' }) : null)));
    clear(rh, nameOf(room), h('span.ed-grow'), p.hall ? button('Hall wieder vom Ort bestimmen', () => void enter(null)) : null); const e = () => section.data.rooms[room] ?? {}, L = LIMITS, orig = list.find((r) => r.id === room);
    rf.set([{ kind: 'number', key: 'length', label: 'Nachhallzeit', hint: '1 = wie im Spiel', unit: '×', min: L.length[0], max: L.length[1], step: 0.05, slider: true, own: true, get: () => e().length ?? 1, set: (v) => editRoom('length', v, 1) }, { kind: 'number', key: 'pre', label: 'Erste Reflexion', hint: 'Je später, desto größer wirkt der Raum', unit: 'ms', min: 0, max: L.pre[1], step: 1, slider: true, own: true, get: () => e().pre ?? orig?.pre ?? 0, set: (v) => editRoom('pre', v, -1) }, { kind: 'number', key: 'db', label: 'Hallpegel', unit: 'dB', min: L.roomDb[0], max: L.roomDb[1], step: 0.5, slider: true, own: true, get: () => e().db ?? 0, set: (v) => editRoom('db', v, 0) }] satisfies Field[], nameOf(room));
    clear(ducks, ...all.map((d) => h('div.au-room', { class: duck === d.id ? 'on' : '', onclick: () => { duck = d.id; draw(true); } }, iconButton('play', `${DUCK[d.id] ?? d.id}: 1,5 Sekunden absenken`, (x) => { x.stopPropagation(); duck = d.id; try { hub.need().duck(d.id); } catch (y) { fail(y); } draw(true); }, { cls: 'small' }), h('span', DUCK[d.id] ?? d.id), h('small', d.hold === null ? 'bis es vorbei ist' : `${fmt.num(d.hold)} s`), section.data.ducks[d.id] ? h('i.au-dot', { title: 'Geändert' }) : null)));
    const row = () => hub.part?.ducks().find((d) => d.id === duck), put = (label: string, k: string, fn: (d: NonNullable<(typeof section.data.ducks)[string]>) => void) => section.edit(`${DUCK[duck] ?? duck}: ${label}`, (d) => { const x = structuredClone(d.ducks[duck] ?? {}); fn(x); d.ducks[duck] = x; }, `duck/${duck}/${k}`);
    clear(dh, DUCK[duck] ?? duck, h('span.ed-grow'), section.data.ducks[duck] ? button('Wie im Spiel', () => section.edit(`${DUCK[duck] ?? duck}: wie im Spiel`, (d) => { delete d.ducks[duck]; }), { icon: 'undo' }) : null);
    const open = row()?.hold === null; df.set([...DUCKED.map((b): Field => ({ kind: 'number', key: b, label: BUS[b][0], hint: `So weit tritt „${BUS[b][0]}“ zurück`, unit: 'dB', min: L.duckDb[0], max: 0, step: 0.5, slider: true, own: true, get: () => row()?.db[b] ?? 0, set: (v) => put(BUS[b][0], b, (x) => { x.db = { ...x.db, [b]: v }; }) })), ...(['in', 'hold', 'out'] as const).filter((k) => k !== 'hold' || !open).map((k): Field => ({ kind: 'number', key: k, label: { in: 'Einblenden', hold: 'Halten', out: 'Ausblenden' }[k], unit: 's', min: L.duckTime[0], max: L.duckTime[1], step: 0.01, own: true, get: () => row()?.[k] ?? 0, set: (v) => put('Zeiten', k, (x) => { x[k] = v; }) }))], DUCK[duck] ?? duck);
  };
  host.append(h('div.ed-scroll.au-cols', h('section', h('h4', 'Hallräume'), h('p.ed-dim', 'Das Dreieck klatscht in den Raum und behält ihn bei.'), rooms, rh, rf.el), h('section', h('h4', 'Absenkungen'), h('p.ed-dim', 'Wichtiges schafft sich Platz, indem anderes leiser wird. Das Dreieck löst es aus.'), ducks, dh, df.el))); draw(true); hub.bus.on('edit', () => draw()); hub.ctx.game.bus.on('ready', () => { sig = ''; });
  return { frame(t: number) { if (t - last < 300) return; last = t; draw(); } };
}
