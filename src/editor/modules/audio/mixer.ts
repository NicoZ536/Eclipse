import { LIMITS, SOUND_BUSES, type SoundBus, type SqueezeEdit } from '../../../pack/shape/sounds';
import { numberInput } from '../../ui/controls';
import { clear, h, iconButton } from '../../ui/dom';
import { fmt } from '../assets/directory';
import type { Hub } from './hub';
import { HUE } from './colours';
import { BUS, SQUEEZE } from './names';

const FLOOR = -60, scale = (v: number) => Math.max(0, Math.min(1, 1 + (20 * Math.log10(Math.max(v, 1e-6))) / -FLOOR));
/** Reiter „Mischpult“: die echten Busse mit Pegel, Regler, stumm und solo, dazu die drei Verdichter */
export function mixerTab(hub: Hub, host: HTMLElement) {
  const { ctx, section } = hub, strips = new Map<string, { rms: HTMLElement; peak: HTMLElement; text: HTMLElement; duck: HTMLElement; hold: number; at: number }>(), refresh: (() => void)[] = [];
  const db = (b: SoundBus) => section.data.buses[b] ?? 0, put = (b: SoundBus, v: number) => section.edit(`${BUS[b][0]}: Pegel`, (d) => { if (v) d.buses[b] = v; else delete d.buses[b]; }, `bus/${b}`);
  const meter = (key: string) => { const rms = h('i.au-rms'), peak = h('i.au-peak'), text = h('small.au-db', '–'), duck = h('small.au-duck'); strips.set(key, { rms, peak, text, duck, hold: 0, at: 0 }); if (HUE[key]) rms.style.background = HUE[key]!; return { bar: h('div.au-meter', { title: 'Hell: mittlerer Pegel, Strich: Spitze' }, rms, peak), text, duck }; };
  const strip = (b: SoundBus) => {
    const m = meter(b), range = h<HTMLInputElement>('input', { type: 'range', min: '-40', max: String(LIMITS.busDb[1]), step: '0.5', 'aria-label': `${BUS[b][0]}, Pegel` }), num = numberInput({ get: () => db(b), set: (v) => put(b, v), min: LIMITS.busDb[0], max: LIMITS.busDb[1], step: 0.5, unit: 'dB', label: BUS[b][0] }), show = () => { range.value = String(db(b)); num.refresh(); }; range.addEventListener('input', () => put(b, Number(range.value))); range.addEventListener('dblclick', () => put(b, 0)); show(); refresh.push(show);
    const mute = h('button.au-ms', { type: 'button', title: `${BUS[b][0]} stummschalten, nur zum Prüfen`, onclick: () => { if (!hub.mute.delete(b)) hub.mute.add(b); hub.trial(); for (const f of refresh) f(); } }, 'Stumm'), solo = h('button.au-ms.solo', { type: 'button', title: `Nur ${BUS[b][0]} hören, nur zum Prüfen`, onclick: () => { if (!hub.solo.delete(b)) hub.solo.add(b); hub.trial(); for (const f of refresh) f(); } }, 'Solo'); refresh.push(() => { mute.setAttribute('aria-pressed', String(hub.mute.has(b))); solo.setAttribute('aria-pressed', String(hub.solo.has(b))); });
    return h('div.au-strip', { 'data-bus': b }, h('span.au-bus', { title: BUS[b][1] }, h('i', { style: `background:${HUE[b]}` }), BUS[b][0]), m.bar, m.text, range, num.el, h('span.au-mss', mute, solo), m.duck);
  };
  const sq = SQUEEZE.map(([k, name, hint], i) => {
    const bar = h('i'), gr = h('small.au-db', '0 dB'), first = () => hub.part?.squeezeRest()[i], get = (f: keyof SqueezeEdit) => section.data.dynamics[k]?.[f] ?? first()?.[f] ?? { threshold: 0, ratio: 1, attack: 0, release: 0 }[f], put2 = (f: keyof SqueezeEdit, v: number) => section.edit(`${name}: Verdichter`, (d) => { d.dynamics[k] = { ...d.dynamics[k], [f]: v }; }, `dyn/${k}/${f}`);
    const field = (label: string, f: keyof SqueezeEdit, unit: string, step: number, tip: string) => { const n = numberInput({ get: () => (unit === 'ms' ? get(f)! * 1000 : get(f)!), set: (v) => put2(f, unit === 'ms' ? v / 1000 : v), min: unit === 'ms' ? 0 : LIMITS[f][0], max: unit === 'ms' ? 1000 : LIMITS[f][1], step, unit, label: `${name}, ${label}` }); refresh.push(n.refresh); const l = h('span.ed-lab', { title: tip }, label); n.handle(l); return h('label.au-sqf', l, n.el); };
    return { bar, gr, el: h('div.au-sq', h('div.ed-row', h('b', name), h('small.ed-dim', hint), h('span.ed-grow'), iconButton('undo', 'Wie im Spiel', () => section.edit(`${name}: wie im Spiel`, (d) => { delete d.dynamics[k]; }), { cls: 'small' })), h('div.au-meter.gr', { title: 'So viel nimmt er gerade weg' }, bar), gr, field('Schwelle', 'threshold', 'dB', 1, 'Ab diesem Pegel greift er ein'), field('Verhältnis', 'ratio', ': 1', 0.5, 'So stark drückt er darüber'), field('Einsatz', 'attack', 'ms', 1, 'Zeit, bis er zupackt'), field('Loslassen', 'release', 'ms', 5, 'Zeit, bis er wieder offen ist')) };
  });
  const master = meter('master'), load = h('span.ed-dim'), clearAll = h('button.ed-btn', { type: 'button', onclick: () => { hub.mute.clear(); hub.solo.clear(); hub.trial(); for (const f of refresh) f(); } }, 'Stumm und solo lösen');
  host.append(h('div.ed-scroll.au-mix', h('div.au-strip.master', h('span.au-bus', { title: 'Alles zusammen vor dem Begrenzer' }, 'Summe'), master.bar, master.text, h('span'), load, clearAll), ...SOUND_BUSES.map(strip), h('h4', 'Verdichter'), h('div.au-sqs', ...sq.map((s) => s.el)), h('p.ed-dim.pad', 'Pegel und Verdichter gehören zum Projekt. Stumm und solo gelten nur, solange der Editor offen ist. Doppelklick auf einen Regler stellt ihn auf 0.'))); for (const f of refresh) f(); hub.bus.on('edit', () => { for (const f of refresh) f(); }); clear(load);
  return { visible(on: boolean) { hub.part?.metering(on); }, frame(now: number) {
    const p = hub.part; if (!p?.running) return; p.metering(true); const m = p.meters(); for (const [k, s] of strips) { const [rms, peak] = m.bus[k as SoundBus] ?? [0, 0]; if (peak >= s.hold || now - s.at > 900) { s.hold = peak; s.at = now; s.text.textContent = peak > 0.001 ? fmt.db(20 * Math.log10(peak)) : 'still'; s.text.classList.toggle('hot', peak > 1); } s.rms.style.transform = `scaleX(${scale(rms)})`; s.peak.style.left = `${scale(s.hold) * 100}%`; const d = m.duck[k as SoundBus]; s.duck.textContent = d && d < -0.3 ? `abgesenkt um ${fmt.num(-d, 0)} dB` : ''; }
    sq.forEach((s, i) => { s.bar.style.transform = `scaleX(${Math.min(1, -m.squeeze[i]! / 18)})`; s.gr.textContent = m.squeeze[i]! < -0.1 ? fmt.db(m.squeeze[i]!) : 'offen'; }); load.textContent = `${p.density} Klänge/s`; load.title = `Ab ${p.budget.sounds} Klängen je Sekunde schweigt Beiwerk`;
  } };
}
