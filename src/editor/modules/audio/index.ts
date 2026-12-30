import './audio.css';
import type { Command } from '../../core/commands';
import type { Ctx, EditorModule, PanelView } from '../../core/module';
import { type NodeSource, type SceneNode, keyOf } from '../../core/scene';
import { LIMITS, SOUND_BUSES, type SoundBus } from '../../../pack/shape/sounds';
import { button, clear, h, iconButton } from '../../ui/dom';
import type { Heard, MusicForce } from './game';
import { heardTab, hush, logTab } from './heard';
import { hintsTab } from './hints';
import { type Hub, type Tab, hubOf } from './hub';
import { mixerTab } from './mixer';
import { musicTab } from './music';
import { BUS, STATES } from './names';
import { roomsTab } from './rooms';
import { editSound } from './section';
import { soundsTab } from './sounds';

const TABS: [Tab, string, string][] = [['sounds', 'Klänge', 'Anhören, einstellen, austauschen'], ['mixer', 'Mischpult', 'Busse mit Pegel, stumm und solo'], ['heard', 'Jetzt zu hören', 'Laufende Quellen, auch im Bild'], ['log', 'Protokoll', 'Welcher Klang kam wodurch'], ['music', 'Musik', 'Zustände, Schichten, Phasen'], ['rooms', 'Räume & Absenkung', 'Hall und Zurücktreten'], ['hints', 'Hinweise', 'Doppelte, sehr laute, unbenutzte Klänge']];
interface Page { frame(now: number): void; visible?(on: boolean): void; focus?(): void }

/** Audio Editor: Bestand, Mischpult, laufende Quellen, Protokoll, Musik, Räume. Alles greift an der echten Klangausgabe des laufenden Spiels an. */
export default { id: 'audio', title: 'Klang', setup(ctx) {
  const hub = hubOf(ctx), { game, scene } = ctx; let open: ((t: Tab) => void) | null = null; const show = (t: Tab) => { ctx.dock.open('audio'); open?.(t); };
  source(ctx, hub); const bus = { name: 'bus', type: 'string', options: SOUND_BUSES, strict: true } as const, ids = () => hub.rows.map((r) => r.id), known = (id: string) => { if (hub.rows.length && !hub.row(id)) throw new Error(`Den Klang „${id}“ gibt es nicht.`); return id; };
  const commands: Command[] = [
    { id: 'audio.play', title: 'Klang anhören', group: 'Klang', args: [{ name: 'klang', type: 'string', options: ids }], run: (id: string) => hub.need().play(known(id)) }, { id: 'audio.stop', title: 'Anhören beenden', group: 'Klang', run: () => hub.need().stop() },
    { id: 'audio.fire', title: 'Klang im Spiel auslösen', group: 'Klang', args: [{ name: 'klang', type: 'string', options: ids }, { name: 'x', type: 'number', optional: true }, { name: 'z', type: 'number', optional: true }], run: async (id: string, x?: number, z?: number) => { const why = await hub.need().fire(known(id), x !== undefined && z !== undefined ? { x, z } : null); if (why) throw new Error(`Nicht erklungen: ${why}`); } },
    { id: 'audio.edit', title: 'Klang bearbeiten', group: 'Klang', args: [{ name: 'klang', type: 'string', options: ids }], run: async (id: string) => { await hub.start(); show('sounds'); hub.select(known(id)); } },
    { id: 'audio.setVolume', title: 'Lautstärke eines Klangs setzen', group: 'Klang', args: [{ name: 'klang', type: 'string', options: ids }, { name: 'dB', type: 'number', min: LIMITS.db[0], max: LIMITS.db[1] }], run: (id: string, db: number) => editSound(ctx, known(id), `${hub.title(id)}: Lautstärke`, (e) => { e.db = db; }) },
    { id: 'audio.setBus', title: 'Pegel eines Busses setzen', group: 'Klang', args: [bus, { name: 'dB', type: 'number', min: LIMITS.busDb[0], max: LIMITS.busDb[1] }], run: (b: SoundBus, db: number) => hub.section.edit(`${BUS[b][0]}: Pegel`, (d) => { if (db) d.buses[b] = db; else delete d.buses[b]; }) },
    { id: 'audio.mute', title: 'Bus stummschalten oder freigeben', group: 'Klang', args: [bus], run: (b: SoundBus) => { if (!hub.mute.delete(b)) hub.mute.add(b); hub.trial(); hub.bus.emit('edit', undefined); } }, { id: 'audio.solo', title: 'Nur diesen Bus hören', group: 'Klang', args: [bus], run: (b: SoundBus) => { if (!hub.solo.delete(b)) hub.solo.add(b); hub.trial(); hub.bus.emit('edit', undefined); } },
    { id: 'audio.hush', title: 'Einzelnen Klang stummschalten oder freigeben', group: 'Klang', args: [{ name: 'klang', type: 'string', options: ids }], run: (id: string) => hush(hub, known(id)) },
    { id: 'audio.music', title: 'Musikzustand setzen', group: 'Klang', args: [{ name: 'zustand', type: 'string', optional: true, options: ['auto', ...STATES.map(([s]) => s)], strict: true }], run: (s?: string) => { const p = hub.need(); p.unlock(); p.force = !s || s === 'auto' ? {} : { state: s as MusicForce['state'] }; } },
    { id: 'audio.showSources', title: 'Klangquellen im Bild zeigen', group: 'Klang', key: 'Shift+K', args: [{ name: 'an', type: 'boolean', optional: true }], run: (on?: boolean) => { void hub.start(); const l = hub.need().looks; l.show(on ?? !l.on); if (l.on) hub.need().unlock(); } },
    { id: 'audio.unlock', title: 'Ton einschalten', group: 'Klang', run: () => hub.need().unlock() }, ...TABS.map(([t, name]): Command => ({ id: `audio.tab.${t}`, title: `Klang: ${name}`, group: 'Klang', run: () => show(t) })),
  ];
  ctx.menu('Ansicht/Klang', () => [{ label: 'Klangquellen im Bild zeigen', icon: 'audio', key: ctx.keys.of(ctx.commands.get('audio.showSources')!), checked: !!hub.part?.looks.on, run: () => void ctx.commands.run('audio.showSources').catch((e) => ctx.log('error', e.message)) }]);
  // Die Ansicht „Quellen im Bild“ übersteht das Neuladen des Spiels.
  let wanted = false; game.bus.on('gone', () => { wanted = !!hub.part?.looks.on; }); game.bus.on('ready', () => { if (wanted) hub.part?.looks.show(true); });
  return { commands, panels: [{ id: 'audio', title: 'Klang', icon: 'audio', group: 'create', home: 'bottom', tall: true, min: { w: 300, h: 180 }, mount(host, view) { open = panel(hub, host, view); view.tidy.add(() => { open = null; hub.part?.metering(false); }); void hub.start(); void scene; } }] };
} } satisfies EditorModule;

function panel(hub: Hub, host: HTMLElement, view: PanelView): (t: Tab) => void {
  const pages = new Map<Tab, { el: HTMLElement; page: Page }>(), body = h('div.au-body'), tabs = h('nav.au-tabs', { role: 'tablist' }), sound = h('div.au-sound'); let now: Tab = 'sounds', state = '';
  const make = (t: Tab, el: HTMLElement): Page => { switch (t) { case 'sounds': return soundsTab(hub, el, view); case 'mixer': return mixerTab(hub, el); case 'heard': return heardTab(hub, el); case 'log': return logTab(hub, el); case 'music': return musicTab(hub, el); case 'rooms': return roomsTab(hub, el); case 'hints': return hintsTab(hub, el); } };
  const go = (t: Tab) => { pages.get(now)?.page.visible?.(false); now = t; let p = pages.get(t); if (!p) { const el = h('div.au-page', { 'data-tab-page': t }); body.append(el); pages.set(t, (p = { el, page: make(t, el) })); } for (const [k, x] of pages) x.el.hidden = k !== t; for (const b of tabs.children) { const on = (b as HTMLElement).dataset.go === t; b.setAttribute('aria-selected', String(on)); if (on) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } p.page.visible?.(true); };
  tabs.append(...TABS.map(([t, name, hint]) => h('button', { type: 'button', role: 'tab', title: hint, 'data-go': t, onclick: () => go(t) }, name)));
  // Ton an oder aus: Der Browser gibt ihn erst nach einem Klick frei.
  const tone = () => { const p = hub.part, s = !p ? 'lädt' : p.muted ? 'stumm' : p.running ? 'an' : 'aus'; if (s === state) return; state = s; clear(sound, s === 'an' ? iconButton('stop', 'Anhören beenden', () => hub.part?.stop()) : s === 'lädt' ? h('span.ed-dim', 'Das Spiel lädt …') : s === 'stumm' ? h('span.ed-dim', { title: 'Einstellungen des Spiels, Ton' }, 'Im Spiel stumm') : button('Ton einschalten', () => { hub.part?.unlock(); }, { icon: 'audio', primary: true, title: 'Der Browser spielt erst nach einem Klick' })); };
  host.classList.add('au'); host.append(h('div.au-top', tabs, sound), body); go('sounds'); tone(); view.onResize((w) => { host.classList.toggle('narrow', w < 640); host.classList.toggle('slim', w < 400); }); view.tidy.add(hub.bus.on('tab', go)); view.onVisible((on) => pages.get(now)?.page.visible?.(on));
  let run = 0; const loop = (t: number) => { run = requestAnimationFrame(loop); if (!view.visible || !host.isConnected) return; try { tone(); pages.get(now)?.page.frame(t); } catch (e) { console.error('Audio-Fenster', e); } }; run = requestAnimationFrame(loop); view.tidy.add(() => cancelAnimationFrame(run)); return go;
}

/** Dauerquellen der laufenden Szene in der Hierarchie, unter „Klangquellen“ */
function source(ctx: Ctx, hub: Hub) {
  let list: Heard[] = [], sig = ''; const find = (ref: string) => list.find((x) => x.key === keyOf(ref)), node = (x: Heard): SceneNode => ({ ref: `klang:${x.key}`, name: hub.title(x.id), branch: 'audio', parent: null, icon: 'audio', note: x.silent ? 'wartet' : `${Math.round(x.dist)} m`, disabled: !!hub.part?.hush.has(x.id), tags: [x.id, x.bus] });
  let last = 0; ctx.game.on('frame', () => { const t = performance.now(); if (t - last < 500) return; last = t; list = (hub.part?.heard() ?? []).filter((x) => x.kind === 'loop' && x.at); const s = list.map((x) => `${x.key}${x.silent ? '-' : ''}`).join(); if (s !== sig) { sig = s; ctx.scene.changed(); } }); ctx.game.bus.on('gone', () => { list = []; sig = ''; ctx.scene.changed(); });
  const s: NodeSource = {
    id: 'klang', list: () => list.map(node), get: (ref) => { const x = find(ref); return x ? node(x) : null; }, bounds: (ref) => { const x = find(ref); return x?.at ? { center: { x: x.at.x, y: 0.6, z: x.at.z }, radius: 1 } : null; },
    fields: (ref) => { const x = find(ref); if (!x) return []; const e = () => hub.edit(x.id), L = LIMITS; return [
      { kind: 'text', key: 'id', label: 'Klang', group: 'Klangquelle', get: () => x.id }, { kind: 'text', key: 'bus', label: 'Bus', group: 'Klangquelle', get: () => BUS[x.bus][0] }, { kind: 'text', key: 'loud', label: 'Am Ohr', group: 'Klangquelle', get: () => { const n = find(ref); return !n || n.silent ? 'wartet' : `${(20 * Math.log10(Math.max(1e-3, n.loud))).toFixed(1).replace('.', ',')} dB in ${Math.round(n.dist)} m`; } },
      { kind: 'number', key: 'db', label: 'Lautstärke', hint: 'Gilt für jeden Ort mit diesem Klang', group: 'Klang', unit: 'dB', min: L.db[0], max: L.db[1], step: 0.5, slider: true, own: true, get: () => e().db ?? 0, set: (v) => editSound(ctx, x.id, `${hub.title(x.id)}: Lautstärke`, (d) => { d.db = v; }, 'db') }, { kind: 'number', key: 'range', label: 'Hörweite', group: 'Klang', unit: 'm', min: 1, max: L.range[1], step: 1, slider: true, own: true, get: () => e().range ?? x.range, set: (v) => editSound(ctx, x.id, `${hub.title(x.id)}: Hörweite`, (d) => { d.range = v; }, 'range') },
      { kind: 'action', key: 'edit', label: 'Im Audio-Fenster bearbeiten', group: 'Klang', run: () => void ctx.commands.run('audio.edit', x.id) }]; },
    setDisabled: (ref, on) => { const x = find(ref); if (!x) return; const go = (v: boolean) => { hush(hub, x.id, v); ctx.scene.changed(); }; ctx.history.do({ label: `${hub.title(x.id)} ${on ? 'stummschalten' : 'freigeben'}`, scope: 'audio', redo: () => go(on), undo: () => go(!on) }); },
    actions: (ref) => { const x = find(ref); return x ? [{ label: 'Allein anhören', run: () => hub.play(x.id) }, { label: 'Im Audio-Fenster bearbeiten', run: () => void ctx.commands.run('audio.edit', x.id) }] : []; },
  }; ctx.scene.add(s);
}
