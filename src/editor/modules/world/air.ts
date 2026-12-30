import type { Field } from '../../core/fields';
import type { Ctx, PanelView } from '../../core/module';
import type { Section } from '../../core/project';
import type { NodeSource, SceneNode } from '../../core/scene';
import { button, clear, h, iconButton } from '../../ui/dom';
import { selectInput } from '../../ui/controls';
import { fieldList } from '../../ui/fieldlist';
import { ENV_FIELDS, type EnvData, type EnvEdit, type EnvValue, MOODS, WEATHER, dayAt, envKeys, envOf, needsBuild } from '../../../pack/shape/environment';
import type { ScenePart } from '../scene/game';
import { OWN_SEED, sceneKey } from '../../../pack/shape/scene';
import { noScene } from './empty';
import { GROUNDS } from '../scene/names';
import type { Store } from '../scene/store';

/** Licht, Himmel, Nebel, Wetter. Alles steht im Projektabschnitt `environment`; das Bild folgt sofort, nur Bewuchs und Wetter brauchen den Nachbau der Umgebung. */
type Reach = 'region' | 'quest' | 'map';
export class Air {
  /** Ganzes Gebiet, nur dieser Auftrag oder nur diese Karte */ reach: Reach = 'region'; readonly moods = MOODS.map((m) => m.id); private built = '';
  constructor(readonly ctx: Ctx, readonly store: Store, readonly section: Section<EnvData>) {
    const sig = () => { const b = store.base; return b ? JSON.stringify(Object.entries(envOf(section.data, b.spec)).filter(([k]) => needsBuild(k)).sort()) : ''; }; section.watch(() => { const s = sig(); if (s !== this.built && ctx.game.kit?.world) { this.built = s; this.part.redraw.request(); } ctx.scene.changed('env:world'); }); ctx.game.on('world', () => { this.built = sig(); const b = this.store.base; if (!b) return; /* Eine eigene Karte hat ihr eigenes Wetter, sonst regnete es im ganzen Gebiet */ if (b.region === 'hub' || b.spec.seed <= OWN_SEED) this.reach = this.reach === 'quest' && b.spec.quest ? 'quest' : 'region'; else this.reach = 'map'; });
    ctx.scene.add(this.source());
  }
  private get part() { return this.ctx.game.need().part<ScenePart>('scene'); }
  private get key(): string { const { spec } = this.store.need(); return this.reach === 'region' ? spec.regionId : sceneKey(spec, this.reach === 'map'); }
  /** Wofür Änderungen gelten können */
  reaches(): { value: Reach; label: string }[] { const { spec, region } = this.store.need(); return region === 'hub' ? [{ value: 'region', label: 'Gilt in der Zuflucht' }] : [{ value: 'region', label: 'Gilt im ganzen Gebiet' }, ...(spec.quest ? [{ value: 'quest' as const, label: 'Gilt nur in diesem Auftrag' }] : []), { value: 'map', label: 'Gilt nur auf dieser Karte' }]; }
  now(): EnvEdit { const b = this.store.base; return b ? envOf(this.section.data, b.spec) : {}; }
  /** Wert, wie er gerade gilt: geändert oder aus der Farbwelt des Spiels */
  value(k: string): EnvValue { const v = this.now()[k]; if (v !== undefined) return v; const t = this.part.theme(true) as Record<string, unknown> & { grassCol?: string[]; water?: string[]; ground?: string[][] } | null; if (!t) return 0; const f = /^floor(\d+)(Lo|Hi)$/.exec(k); if (f) return t.ground?.[Number(f[1])]?.[f[2] === 'Lo' ? 0 : 1] ?? '#888888'; const rest: Record<string, EnvValue> = { grassLo: t.grassCol?.[0] ?? '#444444', grassHi: t.grassCol?.[1] ?? '#999999', waterLo: t.water?.[0] ?? '#3a526a', waterHi: t.water?.[1] ?? '#879fa8', sunEl: 50, sunAz: 0, shade: 1, shadeSoft: 2.2, weatherAmt: 1, weather: String((this.ctx.game.need().registry.Regions.get(this.store.need().region as never) as { weather: string }).weather), hour: 12 }; return k in t && t[k] !== undefined ? (t[k] as EnvValue) : rest[k] ?? 0; }
  set(label: string, v: EnvEdit, merge?: string) { const { key } = this, d = Object.fromEntries(Object.entries(v)); this.section.edit(label, (s) => { Object.assign((s.scenes[key] ??= {}), d); }, merge); }
  clear(keys: readonly string[]) { const all = envKeys(this.store.need().spec); this.section.edit('Wie im Spiel', (s) => { for (const q of all) { const e = s.scenes[q]; if (!e) continue; for (const k of keys) delete e[k]; if (!Object.keys(e).length) delete s.scenes[q]; } }); }
  reset() { this.clear([...Object.keys(this.now())]); }
  time(hour: number, live: boolean) { void live; this.set('Tageszeit', { ...dayAt(hour), hour }, 'hour'); }
  mood(id: string) { const m = MOODS.find((q) => q.id === id); if (!m) throw new Error(`Die Vorlage „${id}“ gibt es nicht. Möglich: ${this.moods.join(', ')}`); this.section.edit(`Stimmung: ${m.label}`, (s) => { s.scenes[this.key] = { ...m.v }; }); }
  fields(groups?: readonly string[]): Field[] {
    const own = (k: string) => this.now()[k] !== undefined, out: Field[] = [];
    for (const f of ENV_FIELDS) { if (groups && !groups.includes(f.group)) continue; const base = { key: f.key, label: `${f.label}${own(f.key) ? ' •' : ''}`, group: f.group, hint: `${f.hint ? `${f.hint}. ` : ''}${own(f.key) ? 'Geändert (Punkt)' : 'Wie im Spiel'}`, own: true }, set = (v: EnvValue) => this.set(f.label, { [f.key]: v }, f.key); if (f.type === 'number') out.push({ ...base, kind: 'number', min: f.min, max: f.max, step: f.step, unit: f.unit, slider: true, get: () => Number(this.value(f.key)), set }); else if (f.type === 'color') out.push({ ...base, kind: 'color', get: () => String(this.value(f.key)), set }); else out.push({ ...base, kind: 'select', options: f.options!.map(([value, label]) => ({ value, label })), get: () => String(this.value(f.key)), set }); }
    if (!groups) GROUNDS.forEach((name, i) => { for (const [s, label] of [['Lo', 'dunkel'], ['Hi', 'hell']] as const) { const k = `floor${i}${s}`; out.push({ kind: 'color', key: k, label: `${name} ${label}${own(k) ? ' •' : ''}`, group: 'Bodenfarben', own: true, get: () => String(this.value(k)), set: (v) => this.set(`${name} ${label}`, { [k]: v }, k) }); } }); return out;
  }
  /** Umgebung und Wetter als Objekte der Hierarchie */
  private source(): NodeSource {
    const node = (ref: string): SceneNode | null => { if (!this.store.base) return null; const n = Object.keys(this.now()).filter((k) => k !== 'hour').length; return ref === 'env:world' ? { ref, name: 'Licht und Himmel', branch: 'environment', parent: null, icon: 'light', note: n ? `${n} geändert` : undefined, tags: ['licht', 'nebel', 'himmel'] } : ref === 'env:weather' ? { ref, name: `Wetter: ${WEATHER.find(([w]) => w === this.value('weather'))?.[1] ?? 'wie im Spiel'}`, branch: 'effects', parent: null, icon: 'effect', tags: ['wetter'] } : ref === 'env:ground' ? { ref, name: 'Boden', branch: 'terrain', parent: null, icon: 'world', note: `${this.store.base.w} × ${this.store.base.h} m`, tags: ['gelände'] } : ref === 'env:camera' ? { ref, name: 'Spielkamera', branch: 'cameras', parent: null, icon: 'camera', note: this.ctx.game.kit?.view.free ? 'frei' : 'folgt der Figur', tags: ['kamera'] } : null; };
    const rig = () => (this.ctx.game.need().parts.rig as unknown as { zoom: number }); const open = (id: string) => () => void this.ctx.commands.run(id);
    return { id: 'env', list: () => ['env:world', 'env:weather', 'env:ground', 'env:camera'].map(node).filter((n): n is SceneNode => !!n), get: node, fields: (ref) => (ref === 'env:world' ? [...this.fields(['Sonne', 'Umgebungslicht', 'Nebel', 'Bild']), { kind: 'action', key: 'all', label: 'Alle Regler und Vorlagen', run: open('world.air') }] : ref === 'env:weather' ? [...this.fields(['Wetter', 'Bewuchs und Wasser']), { kind: 'action', key: 'all', label: 'Alle Regler und Vorlagen', run: open('world.air') }] : ref === 'env:camera' ? [{ kind: 'number', key: 'zoom', label: 'Abstand', hint: 'Zoom der Spielkamera, gilt bis zum nächsten Start', min: 0.5, max: 1.6, step: 0.05, unit: '×', slider: true, get: () => rig().zoom, set: (v: number) => { rig().zoom = v; } }, { kind: 'action', key: 'free', label: 'Freie Kamera ein- und ausschalten', run: open('view.toggleFree') }, { kind: 'action', key: 'make', label: 'Kamera aus dem jetzigen Blick erstellen', run: open('camera.fromView') }] : [{ kind: 'action', key: 'paint', label: 'Gelände bearbeiten', run: open('world.ground') }]) };
  }
}

export function airTab(host: HTMLElement, view: PanelView, ctx: Ctx, air: Air): void {
  const closed = new Set(['Bodenfarben', 'Bewuchs und Wasser', 'Bild']), list = fieldList(ctx.history, { scope: 'environment', closed }), top = h('div.wo-how'), body = h('div.ed-scroll'), slide = h<HTMLInputElement>('input', { type: 'range', min: '0', max: '24', step: '0.1', 'aria-label': 'Tageszeit' }), clock = h('output.wo-clock'); let going = 0, sig = '';
  const text = () => { const t = air.now().hour; if (t === undefined) { clock.textContent = 'wie im Spiel'; return; } const m = Math.round(Number(t) * 60) % 1440; clock.textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')} Uhr`; slide.value = String(t); };
  const stop = () => { if (going) { clearInterval(going); going = 0; } play.setAttribute('aria-pressed', 'false'); }, play = iconButton('play', 'Einen Tag in 24 Sekunden durchlaufen lassen', () => { if (going) return stop(); play.setAttribute('aria-pressed', 'true'); going = window.setInterval(() => { if (!view.visible || !ctx.game.kit?.world) return stop(); air.time((Number(air.now().hour ?? 12) + 0.1) % 24, true); }, 100); }, { active: false });
  slide.addEventListener('input', () => { stop(); try { air.time(Number(slide.value), true); } catch (e) { ctx.log('error', (e as Error).message); } }); view.tidy.add(stop);
  const draw = () => {
    const b = air.store.base; if (!b) { clear(top); clear(body, noScene(ctx, 'Sobald eine Szene läuft, lassen sich Licht und Wetter einstellen.')); sig = ''; return; } text(); const n = Object.keys(air.now()).filter((k) => k !== 'hour'), s = `${b.id}/${n.join()}/${air.reach}`; if (s === sig) { list.refresh(); return; } const first = !sig; sig = s;
    clear(top, h('div.wo-moods', ...MOODS.map((m) => button(m.label, () => { stop(); air.mood(m.id); }))), h('div.ed-row.wo-day', h('span.ed-dim', 'Tageszeit'), slide, clock, play), h('div.ed-row', air.reaches().length > 1 ? selectInput(air.reaches(), () => air.reach, (v) => { air.reach = v as Reach; draw(); }, 'Geltungsbereich').el : h('span.ed-dim', air.reaches()[0]!.label), h('span.ed-grow'), button('Wie im Spiel', () => { stop(); air.reset(); }, { disabled: !n.length, title: 'Nimmt alle Änderungen an Licht und Wetter zurück' })));
    const at = body.scrollTop; list.set(air.fields()); if (first || !body.contains(list.el)) clear(body, list.el); body.scrollTop = at; list.refresh();
  };
  host.append(top, body); view.tidy.add(air.section.watch(() => { if (view.visible) draw(); })); view.tidy.add(ctx.game.on('world', () => { stop(); draw(); })); view.onVisible((on) => { if (on) draw(); }); draw();
}
